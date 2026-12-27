import { useCallback, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, Puck, MovingPuck, Stick, Burst, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Verdict, ActionButton } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, toward, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// The breakout.
//
// You're in front of your own net with the puck. Two forecheckers are closing
// and your winger keeps changing lanes to lose the man on him. You don't know
// which lane he'll come open in until he cuts there and nobody goes with him.
// Hit him a beat early or a beat late and it's a turnover in the worst place on
// the ice. Hit him when he's open and you're out of the zone.

const LANES = [
  { id: 0, label: 'Left wall', x: SLOT.lanes[0] },
  { id: 1, label: 'Up the middle', x: SLOT.lanes[1] },
  { id: 2, label: 'Right wall', x: SLOT.lanes[2] }
];
// Up at the hash marks with it, well clear of your own goalie.
const ME = [50, 53];
const BLADE = [57.5, 51];
// How long the pass takes to play out.
const PLAY = 900;
const X = LANES.map(l => l.x);

// One to three cuts, each to another lane. He comes open late in the last one.
const cutTime = (a, b) => (Math.abs(a - b) > 1 ? 560 : 420);
function drawRoute() {
  const cuts = [{ lane: Math.floor(Math.random() * 3), from: null, at: 0 }];
  let at = 650 + Math.random() * 550;
  for (let n = 1 + Math.floor(Math.random() * 3); n > 0; n--) {
    const from = cuts[cuts.length - 1].lane;
    const lane = from === 1 ? (Math.random() < 0.5 ? 0 : 2) : Math.random() < 0.65 ? 1 : 2 - from;
    cuts.push({ lane, from, at });
    at += 650 + Math.random() * 450;
  }
  const last = cuts[cuts.length - 1];
  return { cuts, open: last.at + cutTime(last.from, last.lane) * 0.65 };
}
const cutAt = (cuts, ms) => cuts.reduce((n, c, i) => (ms >= c.at ? i : n), 0);

// Where the two of them stand with him in a lane, left man first: the near one
// tight to him, the other holding the far side.
function coverage(cut, from, close) {
  const near = cut.lane === 1 ? (from ?? 0) : 1;
  return [0, 1, 2].filter(i => i !== cut.lane).map(i => ({
    x: mix(X[i], X[cut.lane], i === near ? 0.62 : 0.12), y: (i === near ? 33 : 24) + close * 6, home: X[i], near: i === near
  }));
}

export default function BreakoutGame({ player, onComplete, difficulty = 0 }) {
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'breakout');

  // read, open, then result. at is when it began, and shaken is how long he'd
  // been working when it did.
  const [play, setPlay] = useState(() => ({ phase: 'read', at: performance.now(), how: null, picked: null, wasOpen: false, shaken: 0 }));
  const [route] = useState(drawRoute);
  const [note, setNote] = useState(null);
  const now = useNow();

  const doneRef = useRef(false);
  const playRef = useRef(play);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);

  // Hockey IQ is how long the lane stays open to you.
  const window = Math.max(
    MIN_REACTION_MS + 80,
    (320 + iq * 6) * lerpDifficulty(1.0, 0.68, difficulty)
  ) + 130;   // and a fraction more, since he has a lane to find as well

  const finish = useCallback((how, why, picked = null) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const { phase, at, shaken } = playRef.current;
    to({ phase: 'result', how, picked, wasOpen: phase === 'open', shaken: shaken + performance.now() - at });
    setNote(why);
    setTimeout(() => onComplete(how === 'clean'), 1600 + PLAY);
  }, [onComplete, to]);

  useEffect(() => {
    const wait = route.open;
    let shut;
    const open = setTimeout(() => {
      if (doneRef.current) return;
      to({ phase: 'open', shaken: wait });
      shut = setTimeout(() => finish('late', 'the lane shut before you moved it and they pinned you in'), window);
    }, wait);
    return () => { clearTimeout(open); clearTimeout(shut); };
  }, [window, finish, to, route]);

  const pass = (id) => {
    if (id !== lane) finish('given', 'straight onto a forechecker’s stick', id);
    else if (playRef.current.phase === 'read') finish('early', 'you moved it before he was there and it died on the wall', id);
    else finish('clean', 'tape to tape, and the zone is behind you', id);
  };

  const { phase, how, picked } = play;
  const isOpen = phase === 'open';
  const over = phase === 'result';
  const right = how === 'clean';

  // Left, up and right (or 1, 2, 3) for the left wall, the middle and the
  // right wall.
  useGameKeys({ ArrowLeft: () => pass(0), '1': () => pass(0), ArrowUp: () => pass(1), '2': () => pass(1),
    ArrowRight: () => pass(2), '3': () => pass(2) }, !over);

  const t = over && calm() ? PLAY : Math.max(0, now - play.at);
  // How long he's been at it, and the cut he's on. Once you've passed he finishes
  // the one he's making.
  const worked = play.shaken + t;
  const cut = route.cuts[cutAt(route.cuts, over ? play.shaken : worked)];
  const { lane, from } = cut;
  const k = from === null ? 1 : easeBoth(span(worked, cut.at, cut.at + cutTime(from, lane)));
  const wall = Math.sign(X[lane] - 50);
  const side = from === null ? wall || -1 : mix(Math.sign(X[from] - 50) || -1, wall || -1, k);   // his stick is on the inside
  const others = [0, 1, 2].filter(i => i !== lane);
  const near = lane === 1 ? (from ?? 0) : 1;

  // They go with him, a step behind, until the cut they don't follow.
  const free = isOpen || play.wasOpen ? easeOut(span(worked, route.open, route.open + 260)) : 0;
  let him = [mix(from === null ? X[lane] : X[from], X[lane], k) + Math.sin(worked / 260) * 1.6 * (1 - free),
    mix(26 + Math.sin(worked / 260) * 2, SLOT.openRow, free) + Math.sin(k * Math.PI) * 3];
  const close = 1 - Math.exp(-worked / 2600);
  const lag = from === null ? 1 : easeBoth(span(worked, cut.at + 110, cut.at + 110 + cutTime(from, lane)));
  const cover = coverage(cut, from, close);
  const was = from === null ? cover : coverage(route.cuts[route.cuts.indexOf(cut) - 1], route.cuts[route.cuts.indexOf(cut) - 1].from, close);
  const foes = {};
  others.forEach((i, n) => {
    const m = cover[n];
    const x = mix(m.x, m.home, free * (m.near ? 1 : 0.6));
    foes[i] = [mix(was[n].x, x, lag) + Math.sin(worked / 330 + n) * 1.2, mix(was[n].y, m.y, lag) + free * 2 + (isOpen ? 2 * span(t, 0, window) : 0)];
  });

  let me = [50 + (over ? 0 : Math.sin(now / 480) * 0.9), ME[1]];
  const rest = [me[0] + 7.4 + (over ? 0 : Math.sin(now / 110) * 0.9), 50.6];
  let puck = <Puck at={rest} r={2} />;
  let myBlade = rest; let myHands = [me[0] + 4, me[1] - 2.4];
  let hisBlade = [him[0] - side * 4.8, him[1] + (isOpen ? 5.4 : 6.4)];
  let give = 0; let burst = null; let goalie = [50 + (over ? 0 : Math.sin(now / 700) * 0.6), 66];
  const reach = {};    // a forechecker whose stick is on something
  if (over && picked !== null) {
    const f = foes[picked];
    const aim = how === 'given' ? [f[0] + (50 - f[0]) * 0.1, f[1] + 7.2] : how === 'clean' ? [him[0] - side * 5, 27] : [X[lane] + wall * 13, 21];
    myHands = toward(me, aim, 4.6); myBlade = along(BLADE, aim, 0.12 * easeOut(span(t, 0, 130)));
    const there = how === 'given' ? 210 : how === 'clean' ? 230 : 260;
    puck = <MovingPuck from={BLADE} to={aim} k={span(t, 0, there)} r={2} />;
    if (how === 'clean') {
      // On his tape, and he takes it out of the zone.
      const up = easeBoth(span(t, there + 20, 820));
      him = [him[0], mix(SLOT.openRow, -9, up)];
      hisBlade = aim;
      if (t >= there) { hisBlade = [aim[0] + Math.sin(t / 60) * 0.7, mix(27, -8, up)]; puck = <Puck at={hisBlade} r={2} />; }
      others.forEach(i => { foes[i] = along(foes[i], [mix(foes[i][0], X[lane], 0.45), foes[i][1] - 9], easeBoth(span(t, 180, 850))); });
    } else if (how === 'given') {
      // He has it in front of your net.
      const shot = 520; const goal = [50 + (picked === 2 ? -4 : 4), SLOT.goalLine + 3];
      foes[picked] = along(f, [mix(f[0], 50, 0.35), 49], easeBoth(span(t, there, shot)));
      const g = foes[picked]; const b = [g[0] + (50 - g[0]) * 0.1 + (picked === 1 ? 3 : 0), g[1] + 7.2];
      const held = along(aim, b, span(t, there, there + 60));
      reach[picked] = t < there ? aim : t < shot ? held : along(b, goal, 0.2);
      if (t >= shot) puck = <MovingPuck from={b} to={goal} k={span(t, shot, shot + 130)} r={2} />;
      else if (t >= there) puck = <Puck at={held} r={2} />;
      give = netGive(span(t, shot + 110, shot + 480));
      me = along(me, [picked === 1 ? 40 : 50 - (picked - 1) * 5, 56], easeOut(span(t, 200, 600)));
      goalie = [50 + (picked === 2 ? 3 : -3) * easeOut(span(t, there, shot)), goalie[1]];
    } else {
      // Nobody there yet. It comes off the boards and they get to it first.
      const dead = [aim[0] - wall * 5, 25];
      foes[near] = along(foes[near], [dead[0] - wall * 9 + (wall ? 0 : 8), dead[1] - 7], easeBoth(span(t, 160, 700)));
      const g = foes[near];
      reach[near] = along([g[0] + wall * 4, g[1] + 7], dead, span(t, 480, 700));
      if (t >= there) puck = <MovingPuck from={aim} to={dead} k={easeOut(span(t, there, 560))} r={2} />;
      him = [him[0] - wall * 2, him[1] + 5 * easeBoth(span(t, 200, 700))];
      hisBlade = [him[0] - side * 4.8, him[1] + 6.4];
      burst = <Burst at={aim} k={span(t, there, there + 260)} size={0.5} />;
    }
  } else if (over) {
    // The lane shuts, the nearest man finishes his check, and it's theirs.
    const f = foes[near]; const q = Math.sign(f[0] - 50) || 1; const T = 250;
    foes[near] = along(f, [50 + q * 7.4, 46], span(t, 0, T) ** 1.4);
    me = along(me, [50 - q * 5.5, 56], easeOut(span(t, T, 560)));
    myHands = [me[0] + 4, me[1] - 2.4]; myBlade = t < T ? rest : [me[0] + 7, me[1] - 6];
    if (t >= T) puck = <MovingPuck from={rest} to={[50 + q * 27, 42]} k={easeOut(span(t, T, 760))} r={2} />;
    const far = others.find(i => i !== near);
    foes[far] = along(foes[far], [50 + q * 27, 36], easeBoth(span(t, 200, 800)));
    burst = <Burst at={[50 + q * 3.6, 49]} k={span(t, T, T + 380)} />;
  }

  return (
    <Stage
      keys={'Left, up and right arrows, or 1,\u00a02\u00a0and\u00a03'}
      hud={
        <Hud
          left={null}
          right={
            <span className="hi-say">
              {over ? null : isOpen ? 'Open' : 'Covered'}
            </span>
          }
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={over}
          won={right}
          word={right ? 'CLEAN EXIT' : 'TURNOVER'}
          detail={note}
        />
      }
      caption={
        over ? null
          : isOpen ? 'He\'s open now. Move it.'
            : 'Your winger is changing lanes to get open.'
      }
    >
      <Surface view={SLOT_VIEW}>
        {/* The sheet is our own end: the net below us, the ice running away. */}
        <SlotSheet give={give} />

        {isOpen && (
          <g fill="none" strokeLinecap="round">
            <path d={`M ${along(BLADE, him, 0.12).join(' ')} L ${along(BLADE, him, 0.8).join(' ')}`} stroke="#5E6E7E" strokeWidth="1.3" strokeDasharray="3 3" />
            {[0, 0.5].map(late => {
              const q = (t / 700 + late) % 1;
              return <ellipse key={late} cx={hisBlade[0]} cy={hisBlade[1]} rx={2 + q * 7} ry={(2 + q * 7) * 0.7} stroke="#0B8A43" strokeWidth="1.3" opacity={1 - q} />;
            })}
          </g>
        )}

        {others.map(i => {
          const g = foes[i]; const s = g[0] > 50 ? -1 : 1;
          return (
            <g key={i}>
              <Stick from={reach[i] ? toward(g, reach[i], 3.8) : [g[0] + s * 2, g[1] + 3.6]}
                     to={reach[i] || [g[0] + s * 4.4 + (over ? 0 : Math.sin(now / 150 + i)), g[1] + 8]} />
              <Marker at={g} kind="opp" label="F" r="4.3" />
            </g>
          );
        })}

        {/* The winger. He's only a target once he's open. */}
        <g opacity={phase === 'read' ? 0.5 : 1}>
          <Stick from={toward(him, hisBlade, 3.4)} to={hisBlade} />
          <Marker at={him} kind="mate" label="W" r={isOpen ? 5.2 : 4.3} />
        </g>

        <Marker at={goalie} kind="mate" label="G" r="3.3" />
        <Stick from={myHands} to={myBlade} />
        <Marker at={me} kind="me" label="YOU" r="5.2" />
        {puck}
        {burst}
      </Surface>

      <div className="hi-btns">
        {LANES.map(l => (
          <ActionButton
            key={l.id}
            wide
            onClick={() => pass(l.id)}
            disabled={over}
            state={over ? (l.id === picked ? (right ? 'right' : 'wrong') : 'spent') : 'idle'}
          >
            {l.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
