import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, Puck, MovingPuck, Stick, OPP_STICK, GoaliePads, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Pips, Verdict, Callout, ActionButton } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, toward, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// Rebound control.
//
// The other goalie games are about stopping the puck. This one is about what
// happens after. A low shot from the point can't be caught, only kicked, and
// their forward is already crashing the net to get to wherever it lands. Kick
// it to the corner he isn't going to, and the play's dead.
//
// He picks a corner as the shot comes, and now and then he cuts back to the
// other one halfway there, which is why you watch him instead of guessing.
// Three shots, and one rebound onto his stick ends it.

const NEEDED = 3;
const ME = [50, SLOT.screenRow + 1];
const PAD = [50, 59.5];
const CORNER = { [-1]: [11, SLOT.goalLine - 6], [1]: [89, SLOT.goalLine - 6] };
const HIS_START = [50, SLOT.highRow + 2];
// How long a rebound takes to play out: to the corner, or onto his stick and in.
const PLAY = 900;

// Where he is after a fraction of the shot's flight, heading for his first
// corner and, if he cuts, turning for the other one.
function crasherAt(cfg, p) {
  const turn = cfg.cutAt / 100;
  const first = along(HIS_START, CORNER[cfg.first], Math.min(p, cfg.cuts ? turn : 1) * 0.7);
  return cfg.cuts && p > turn ? along(first, CORNER[-cfg.first], ((p - turn) / (1 - turn)) * 0.75) : first;
}

// The next shot: who has it, where he'll shoot from, and what the forward does.
// from is where he and the puck are now, so nobody jumps back into place.
const nextShot = (was, from = null) => ({
  was, from,
  shooterX: SLOT.lanes[Math.floor(Math.random() * SLOT.lanes.length)],
  first: Math.random() < 0.5 ? -1 : 1,
  cuts: Math.random() < 0.35,
  cutAt: 30 + Math.random() * 22,
  wait: 900 + Math.random() * 800
});

export default function ReboundGame({ player, onComplete, difficulty = 0 }) {
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'rebound');

  // How long the shot takes to reach you, which is all the time there is to
  // read him. Reading the game buys a little more of it.
  const flightMs = Math.max(560, (650 + iq * 4) * lerpDifficulty(1.0, 0.72, difficulty));

  // One shot at a time: set, shot, then result. at is when the phase began, p0
  // how far the puck had come when you kicked, and kick the way you sent it.
  const [play, setPlay] = useState(() => ({ phase: 'set', at: performance.now(), cfg: nextShot(SLOT.lanes[2]), p0: 0, kick: 0, good: false }));
  const [saves, setSaves] = useState(0);
  const [line, setLine] = useState(null);
  const [status, setStatus] = useState('live');
  const [note, setNote] = useState(null);
  const now = useNow();

  const doneRef = useRef(false);
  const playRef = useRef(play);
  useEffect(() => { playRef.current = play; }, [play]);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);

  const finish = useCallback((win, why) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'won' : 'lost');
    setNote(why);
    setTimeout(() => onComplete(win), 1500 + PLAY);
  }, [onComplete]);

  const resolve = useCallback((side) => {
    const { phase, cfg, at } = playRef.current;
    if (phase !== 'shot' || doneRef.current) return;
    // Where he ends up. A man who's going to cut back ends up in the other
    // corner whether or not he's turned yet, so kicking it before you've seen
    // which way he's really going is a guess.
    const heLandsIn = cfg.cuts ? -cfg.first : cfg.first;
    const good = side !== null && side !== heLandsIn;
    to({ phase: 'result', p0: Math.min(1, (performance.now() - at) / flightMs), kick: side || 0, good });

    if (side === null) {
      finish(false, 'it came off your pads into the slot and he buried it');
    } else if (!good) {
      finish(false, cfg.cuts ? 'he cut back, and you kicked it right to him' : 'you kicked it right onto his stick');
    } else {
      setSaves(saves + 1);
      if (saves + 1 >= NEEDED) finish(true, 'three shots, three dead rebounds');
      else setLine(cfg.cuts ? 'He cut back, and you saw it. Dead rebound.' : 'Into the empty corner. Dead rebound.');
    }
  }, [saves, finish, flightMs, to]);

  // The point man winds up and shoots. If it reaches you before you've decided,
  // the pads decide for you, and the pads put it in the slot. A dead rebound
  // goes back to the point and they try again.
  const { phase, cfg } = play;
  const resolveRef = useRef(resolve);
  useEffect(() => { resolveRef.current = resolve; });
  useEffect(() => {
    if (doneRef.current) return undefined;
    const next = phase === 'set' ? [() => to({ phase: 'shot' }), cfg.wait]
      : phase === 'shot' ? [() => resolveRef.current(null), flightMs]
        : [() => {
          const lands = cfg.cuts ? -cfg.first : cfg.first;
          setLine(null);
          to({ phase: 'set', cfg: nextShot(cfg.shooterX, { him: along(crasherAt(cfg, playRef.current.p0), CORNER[lands], 0.72), puck: [50 - lands * 40, 65] }) });
        }, 1200];
    const t = setTimeout(next[0], next[1]);
    return () => clearTimeout(t);
  }, [phase, cfg, flightMs, to]);

  useGameKeys({ ArrowLeft: () => resolve(-1), a: () => resolve(-1), ArrowRight: () => resolve(1), d: () => resolve(1) }, status === 'live');

  const live = phase === 'shot';
  const over = phase === 'result';
  const t = over && calm() ? PLAY : Math.max(0, now - play.at);
  const { kick, good } = play;
  const p = live ? Math.min(1, t / flightMs) : over ? play.p0 : 0;

  // The point man walks the line with it, then draws back.
  const shooter = [phase === 'set' ? mix(cfg.was, cfg.shooterX, easeBoth(span(t, 60, 600))) : cfg.shooterX, SLOT.pointRow];
  const from = [shooter[0] + 2, shooter[1] + 6];
  const back = [shooter[0] + 10, shooter[1] - 3.5];
  const wind = phase === 'set' ? easeBoth(span(t, cfg.wait - 330, cfg.wait - 60)) : 0;
  const pointBlade = phase === 'set' ? along(from, back, wind) : along(back, [shooter[0] - 1, shooter[1] + 8.5], live ? easeOut(span(t, 0, 110)) : 1);

  let him = crasherAt(cfg, p);
  let hisStick = null;
  let me = ME; let left = 0; let right = 0; let give = 0;
  let puck = <Puck at={from} r={2} />;
  if (phase === 'set' && cfg.from) {
    him = along(cfg.from.him, HIS_START, easeBoth(span(t, 0, 750)));
    puck = <MovingPuck from={cfg.from.puck} to={from} k={easeOut(span(t, 0, 480))} r={2} />;
  } else if (live) puck = <MovingPuck from={from} to={PAD} k={p} r={2} />;
  else if (over) {
    // The puck finishes its trip, a pad goes out to meet it, and it goes where
    // you sent it.
    const side = kick || cfg.first;
    const there = kick ? Math.max(60, Math.min(170, (1 - p) * flightMs)) : 0;
    const start = along(from, PAD, p);
    const hit = kick ? [50 + kick * 7, 60.5] : PAD;
    const out = kick ? easeOut(span(t, 0, there + 60)) * (1 - easeBoth(span(t, 520, PLAY))) : 0;
    if (kick < 0) left = out; else right = out;
    me = [50 + kick * 2.4 * out, ME[1]];
    if (good) {
      him = along(him, CORNER[-kick], 0.72 * easeOut(span(t, 0, 620)));
      puck = t < there ? <MovingPuck from={start} to={hit} k={t / there} r={2} />
        : <MovingPuck from={hit} to={[50 + kick * 40, 65]} k={easeOut(span(t, there, there + 520))} r={2} />;
    } else {
      // Onto his stick, and he shoots before you're back.
      const meet = kick ? [50 + kick * 26, 63] : [50 + side * 3, 46];
      const body = [meet[0] + side * 6, meet[1] - (kick ? 4 : 5)];
      const got = there + 230; const shot = got + 90;
      const goal = [50 - side * 3.5, SLOT.goalLine + 3];
      him = along(him, body, easeOut(span(t, 0, got)));
      hisStick = t < got ? [toward(him, meet, 3.4), toward(him, meet, 7)]
        : [along(body, meet, 0.4), t < shot ? along(meet, [meet[0] + side * 4, meet[1] - 3], Math.sin(span(t, got, shot) * Math.PI)) : along(meet, goal, 0.2)];
      puck = t < there ? <MovingPuck from={start} to={hit} k={t / there} r={2} />
        : t < shot ? <MovingPuck from={hit} to={meet} k={easeOut(span(t, there, got))} r={2} />
          : <MovingPuck from={meet} to={goal} k={span(t, shot, shot + 120)} r={2} />;
      give = netGive(span(t, shot + 100, shot + 480));
      const late = easeOut(span(t, shot, shot + 200));
      if (late) me = [50 - side * 2 * late, ME[1]];
      if (side < 0) right = Math.max(right, late * 0.7); else left = Math.max(left, late * 0.7);
    }
  }
  const cutting = live && cfg.cuts && p * 100 > cfg.cutAt;
  const turnAt = along(HIS_START, CORNER[cfg.first], (cfg.cutAt / 100) * 0.7);
  const spray = cutting ? span(p * 100, cfg.cutAt, cfg.cutAt + 26) : 0;

  return (
    <Stage
      keys="Left and right arrows to kick it"
      hud={
        <Hud
          left={<Pips label="Dead rebounds" filled={saves} total={NEEDED} />}
          right={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            Low shot from the point
          </span>}
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={status !== 'live'}
          won={status === 'won'}
          word={status === 'won' ? 'NOTHING GIVEN' : 'REBOUND GOAL'}
          detail={note}
        />
      }
      caption={
        status !== 'live' ? null
          : line ? line
            : live ? 'Kick it to the corner he isn\'t going to.'
              : 'Watch the man crashing the net, not the shooter.'
      }
    >
      <Surface view={SLOT_VIEW}>
        <SlotSheet seams={false} give={give} />

        <Stick from={[shooter[0] + 3, shooter[1] + 2.5]} to={pointBlade} tone={OPP_STICK} />
        <Marker at={shooter} kind="opp" label="D" r="4.3" />

        {/* The ice he throws up when he turns. */}
        {spray > 0 && [0, 1, 2].map(i => (
          <line key={i} x1={turnAt[0] + cfg.first * (4 + i)} y1={turnAt[1] + 1 + i * 2}
                x2={turnAt[0] + cfg.first * (4 + i + 6 * easeOut(spray))} y2={turnAt[1] + 2.5 + i * 3}
                stroke="#e2e8f0" strokeWidth="0.8" strokeLinecap="round" opacity={1 - spray} />
        ))}

        {/* The forward crashing the net. */}
        {hisStick ? <Stick from={hisStick[0]} to={hisStick[1]} tone={OPP_STICK} />
          : <Stick from={[him[0] + 2, him[1] + 4]} to={[him[0] + Math.sign(him[0] - 50) * 2.5, him[1] + 8]} tone={OPP_STICK} />}
        {cutting && <circle cx={him[0]} cy={him[1]} r="7.2" fill="none" stroke="#F59E0B" strokeWidth="1" />}
        <Marker at={him} kind="opp" label="F" r="4.6" />

        <GoaliePads at={me} left={left} right={right} />
        <Marker at={me} kind="me" label="YOU" r="5" />
        {puck}
      </Surface>

      {cutting && <Callout text="Cutting back" tone="stop" y="12%" />}

      <div className="flex gap-2 p-3">
        {[{ side: -1, label: 'Kick it left' }, { side: 1, label: 'Kick it right' }].map(b => (
          <ActionButton
            key={b.side}
            wide
            onClick={() => resolve(b.side)}
            disabled={!live}
            state={over && kick === b.side ? (good ? 'right' : 'wrong') : 'idle'}
          >
            {b.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
