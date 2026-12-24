import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, Puck, Stick, Surface } from './rink/Ice';
import { SLOT, SLOT_MOUTH, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Pips, Verdict, Clock, ActionButton } from './minigame/Shell';
import { PLAY_MS, along, easeBoth, easeOut, mix, netGive, span, usePlay } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// Blocking the shot, from the slot.
//
// You are standing in the slot with your own net behind you and the point man
// walking the blue line with the puck. He drags it into one of three lanes and
// lets it go, and you get in front of it or you screen your own goalie. Three
// in a row and the shift is over.
//
// The clock in the corner drains as the puck comes, and it runs out when the
// puck gets to where you'd have stopped it.

const NEEDED = 3;
// The lane centres come from SLOT now, so the shooting lanes, the seams the
// sheet paints between them and the markers this game stands in them cannot
// drift apart.
const LANES = [
  { id: 0, label: 'Strong side', x: SLOT.lanes[0] },
  { id: 1, label: 'Through the middle', x: SLOT.lanes[1] },
  { id: 2, label: 'Weak side', x: SLOT.lanes[2] }
];

// I meet the shot on this row. The lanes close in on the net, so the spot that
// stops a shot from out wide is only a couple of strides off the middle.
const ROW = 46;
const RELEASE = SLOT.pointRow + 6;
const spotX = (lane) => mix(LANES[lane].x, SLOT_MOUTH[0], (ROW - RELEASE) / (SLOT_MOUTH[1] - RELEASE));
// I wait between two of them, in nobody's way: no lane is covered until I go.
const REST = (spotX(0) + spotX(1)) / 2;
// How much of the time is him dragging it over and winding up.
const WIND = 0.16;
// Where a blocked puck ends up. The last one goes back over the blue line.
const OFF = [[4, 66], [94, 30], [96, 66]];
const OUT = [30, -8];

export default function ShotBlockGame({ player, onComplete, difficulty = 0 }) {
  const skating = getActiveStat(player, 'skating') + momentEdge(player, 'block');

  const [phase, setPhase] = useState('settle');  // settle, winding, live, result
  const [lane, setLane] = useState(null);
  const [picked, setPicked] = useState(null);
  const [blocks, setBlocks] = useState(0);
  const [status, setStatus] = useState('live');
  const [note, setNote] = useState(null);

  const doneRef = useRef(false);
  const timerRef = useRef(null);
  // How long this shot takes to get to me, and how far it had come when I went.
  const [windowMs, setWindowMs] = useState(1000);
  const [cut, setCut] = useState(0);

  const finish = useCallback((win, why, delay = 1500 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'held' : 'beaten');
    setNote(why);
    if (timerRef.current) clearTimeout(timerRef.current);
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  // One shot: he loads it up, then it comes.
  useEffect(() => {
    if (phase !== 'settle' || doneRef.current) return;

    timerRef.current = setTimeout(() => {
      if (doneRef.current) return;
      const next = Math.floor(Math.random() * LANES.length);
      // Floored so the lane is always reachable, however big the game.
      const window = Math.max(
        MIN_REACTION_MS + 60,
        (650 + skating * 5) * lerpDifficulty(1.0, 0.70, difficulty)
      );
      setLane(next);
      setPicked(null);
      setWindowMs(window);
      setPhase('live');
    }, 500 + Math.random() * 900);

    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [phase, skating, difficulty]);

  // Never get across and it goes in.
  useEffect(() => {
    if (phase !== 'live') return;
    const late = setTimeout(() => {
      setCut(1);
      setPhase('result');
      finish(false, 'you never got across and it went through clean');
    }, windowMs);
    return () => clearTimeout(late);
  }, [phase, windowMs, finish]);

  // The shot on its way, for the picture and the clock.
  const shot = usePlay(phase === 'live' && `shot-${blocks}`, windowMs, true);
  const flown = (ms) => span(ms / windowMs, WIND, 1);

  const commit = (id) => {
    if (phase !== 'live' || doneRef.current) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setPicked(id);
    setCut(flown(shot));

    if (id === lane) {
      const made = blocks + 1;
      setBlocks(made);
      setPhase('result');
      if (made >= NEEDED) {
        finish(true, 'three blocked and the puck is out of the zone');
      } else {
        setNote('Blocked. He\'s loading up another one.');
        setTimeout(() => { if (!doneRef.current) { setPhase('settle'); setNote(null); } }, PLAY_MS);
      }
    } else {
      setPhase('result');
      finish(false, 'you dropped into the wrong lane and screened your own goalie');
    }
  };

  // Left, up and right (or 1, 2, 3) for the strong side, the middle and the
  // weak side.
  useGameKeys({ ArrowLeft: () => commit(0), '1': () => commit(0), ArrowUp: () => commit(1), '2': () => commit(1),
    ArrowRight: () => commit(2), '3': () => commit(2) }, status === 'live');

  const hitLane = picked === lane;
  const live = phase === 'live';
  const over = phase === 'result';

  // THE SHOT, PLAYED OUT. t is the time since I went, or since it got past me.
  const t = usePlay(over && `end-${blocks}-${status}`, 900);
  const set = usePlay(phase === 'settle' && `set-${blocks}`, 1400);
  const feet = Math.sin(usePlay('feet', Infinity) / 420) * 5;
  const wind = live ? span(shot / windowMs, 0, WIND) : 0;

  // Him: he walks the middle of the line, steps into the lane, and lets go.
  const laneX = lane === null ? 50 : LANES[lane].x;
  const his = [phase === 'settle' ? mix(laneX, 50 + feet, lane === null ? 1 : easeBoth(span(set, 60, 480)))
    : live ? mix(50 + feet, laneX, easeOut(wind)) : laneX, SLOT.pointRow];
  const swing = over ? 1 : flown(shot) > 0 ? easeOut(span(shot, WIND * windowMs, WIND * windowMs + 140)) : 0;
  const back = live ? easeOut(wind) * (1 - swing) : 0;
  const hisBlade = [his[0] + 1.5 + back * 7.5 - swing * 5, RELEASE - 1 - back * 8 + swing * 1.5];

  // Me: across and down on the ice in the lane I picked, and back again.
  const from = picked === null ? REST : spotX(picked);
  const down = picked === null ? 0 : over ? easeOut(span(t, 0, 130)) : phase === 'settle' ? 1 - easeBoth(span(set, 0, 320)) : 0;
  const thud = over && hitLane ? span(t, 90, 420) : 0;
  const me = [mix(REST, from, down), ROW + (thud > 0 && thud < 1 ? Math.sin(thud * Math.PI) * 1.4 : 0)];
  const lean = Math.sign(from - REST);
  const side = mix(1, lean || 1, down);

  // The puck: on his stick, down the lane, and then off me or into the net.
  const start = [laneX, RELEASE];
  const spot = lane === null ? start : [spotX(lane), ROW - 5];
  const at = along(start, spot, over ? cut : flown(shot));
  const NET = [50 + (laneX < 50 ? 4 : -4), SLOT.goalLine + 2.6];
  const THERE = 250;
  const away = blocks >= NEEDED ? OUT : OFF[lane ?? 1];
  const puck = phase === 'settle' ? along([lane === 0 ? 104 : -4, 13], [his[0], RELEASE], lane === null ? 1 : easeOut(span(set, 160, 520)))
    : live ? (flown(shot) > 0 ? at : [his[0], RELEASE])
      : hitLane ? (t < 90 ? along(at, spot, t / 90) : along(spot, away, easeOut(span(t, 90, 640))))
        : along(at, NET, span(t, 0, THERE));
  const flying = live ? flown(shot) > 0 : over && (hitLane ? t < 420 : t < THERE);
  const tail = live || (over && !hitLane) ? along(start, puck, 0.72) : t < 90 ? along(at, puck, 0.5) : along(spot, puck, 0.6);
  const goal = over && !hitLane;
  const goalie = [50 + (lane === null || phase === 'settle' ? 0 : Math.sign(laneX - 50) * 2.6 * easeOut(live ? flown(shot) : 1)), SLOT.goalLine - 4];
  const paint = !over ? '245,158,11' : hitLane ? '34,231,72' : '239,68,68';

  return (
    <Stage
      keys="Left, up or right arrow (or 1, 2, 3) to drop into a lane"
      hud={
        <Hud
          left={<Pips label="Blocked" filled={blocks} total={NEEDED} />}
          right={phase === 'live'
            ? <Clock msLeft={windowMs - shot} msTotal={windowMs} urgentAt={windowMs * 0.4} />
            : <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
                Defensive slot
              </span>}
        />
      }
      verdict={
        <Verdict
          after={PLAY_MS}
          show={status !== 'live'}
          won={status === 'held'}
          word={status === 'held' ? 'ATE THEM ALL' : 'BEATEN'}
          detail={note}
        />
      }
      caption={note && status === 'live' ? note : 'He\'s at the point. Pick the lane and get in front of it.'}
    >
      <Surface view={SLOT_VIEW}>
        <SlotSheet seams={false} give={goal ? netGive(span(t, THERE, THERE + 420)) : 0} />

        {/* The three spots I can get to. */}
        {LANES.map(l => (
          <circle key={l.id} cx={spotX(l.id)} cy={ROW} r="5.8" fill="none" stroke="rgba(255,255,255,0.16)"
                  strokeWidth="0.6" strokeDasharray="1.8 2" />
        ))}

        {/* The lane he's shooting down. */}
        {(live || over) && lane !== null && (
          <polygon points={`${laneX - 3.4},${RELEASE} ${laneX + 3.4},${RELEASE} ${SLOT_MOUTH[0] + 2.4},${SLOT.goalLine} ${SLOT_MOUTH[0] - 2.4},${SLOT.goalLine}`}
                   fill={`rgba(${paint},0.16)`} stroke={`rgba(${paint},0.4)`} strokeWidth="0.5" strokeLinejoin="round" />
        )}

        {/* My goalie, following the shot across. */}
        <Marker at={goalie} kind="mate" label="G" r="3.3" />

        {/* The point man, with the puck on his stick. */}
        <Stick from={[his[0] + 2, his[1] + 2]} to={hisBlade} width={1.2} />
        <Marker at={his} kind="opp" label="D" r="4.6" />

        {/* Me: the snow off my skates, my stick flat on the ice, and the shot
            hitting me. */}
        {down > 0.05 && lean !== 0 && over && [-2.6, 0, 2.6].map(dy => (
          <line key={dy} x1={me[0] - lean * 7} y1={me[1] + 2 + dy} x2={me[0] - lean * (7 + 7 * (1 - span(t, 60, 380)))} y2={me[1] + 2 + dy * 1.3}
                stroke="rgba(226,232,240,0.5)" strokeWidth="0.8" strokeLinecap="round" opacity={1 - span(t, 200, 400)} />
        ))}
        <Stick from={[me[0] + side * 3, me[1] + 1]} to={[me[0] + side * mix(6, 11, down), me[1] - mix(6, 1, down)]} width={1.2} />
        <g transform={`translate(${me[0]} ${me[1]}) scale(${1 + down * 0.05} ${1 - down * 0.03})`}>
          <Marker at={[0, 0]} kind="me" label="YOU" r="5.2" />
        </g>
        {thud > 0 && thud < 1 && (
          <circle cx={spot[0]} cy={spot[1]} r={2 + thud * 8} fill="none" stroke="#22E748" strokeWidth={1.6 * (1 - thud)} />
        )}

        <g opacity={over && hitLane ? 1 - span(t, 480, 640) : 1}>
          {flying && <line x1={tail[0]} y1={tail[1]} x2={puck[0]} y2={puck[1]} stroke="rgba(255,255,255,0.35)" strokeWidth="2.6" strokeLinecap="round" />}
          <Puck at={puck} r="2.1" />
        </g>
      </Surface>

      <div className="flex gap-2 p-3">
        {LANES.map(l => (
          <ActionButton
            key={l.id}
            wide
            onClick={() => commit(l.id)}
            disabled={phase !== 'live'}
            state={
              phase === 'result' && l.id === lane ? (hitLane ? 'right' : 'spent')
                : phase === 'result' && l.id === picked ? 'wrong'
                  : phase === 'live' ? 'idle' : 'spent'
            }
          >
            {l.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
