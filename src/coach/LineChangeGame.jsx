import { useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Disc, MovingPuck, Marker, Puck } from '../components/rink/Ice';
import { Sides } from '../components/rink/sides';
import { ActionButton, Hud, Pips, Stage, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { along, calm, easeBoth, easeOut, mix, netGive, span, toward, useNow } from '../utils/play';
import BenchRink from './BenchRink';
import { camFor, comingOff, goingOn, keep, sizeAt, waiting } from './benchMoves';
import { SHIFTS, changeVerdict, makePlays, playAt } from './minigameLogic';

// Change on the fly.
//
// Your line carries it up, and either dumps it in, carries it in and cycles,
// or gets picked off, and their legs go the whole time. Change only once the
// puck is dumped in past their blue line and before their defenceman gets to
// it (minigameLogic has the rules). There's no zone painted on the ice: reading
// the play is the game.

const PLAY = 1450;    // a change played out
const SHOT = 1010;    // when they shoot, on a bad one
const legInk = (k) => (k > 0.5 ? '#e2e8f0' : k > 0.22 ? '#fbbf24' : '#f87171');

// One of yours, with a ring round him that empties as his legs go.
function Man({ at, legs, fresh = false }) {
  const { mine } = useContext(Sides);
  const r = sizeAt(at[1]);
  const ring = mix(6.4, 0, span(at[1], 94, 105));
  const a = Math.max(0.001, Math.min(0.999, legs)) * Math.PI * 2;
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <Disc of={mine} r={r} tired={fresh || legs > 0.5 ? 0 : legs > 0.22 ? 0.5 : 1} />
      {ring > 1 && (
        <path d={`M 0 ${-ring} A ${ring} ${ring} 0 ${legs > 0.5 ? 1 : 0} 1 ${Math.sin(a) * ring} ${-Math.cos(a) * ring}`}
              fill="none" stroke={fresh ? '#fff' : legInk(legs)} strokeWidth="1.3" strokeLinecap="round" />
      )}
      {at[1] < 98 && <text y="1.9" textAnchor="middle" fontSize="5.4" fontWeight="900" fill={mine.ink}>F</text>}
    </g>
  );
}

export default function LineChangeGame({ onComplete, difficulty }) {
  const [plays] = useState(() => makePlays(Math.random, difficulty));
  const [n, setN] = useState(0);
  const [marks, setMarks] = useState([]);
  // live, or the end of a shift: v is what the change was, at p0 ms into it.
  const [state, setState] = useState(() => ({ at: performance.now(), v: null, p0: 0 }));
  const stateRef = useRef(state);
  const to = useCallback((v, p0) => { stateRef.current = { at: performance.now(), v, p0 }; setState(stateRef.current); }, []);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const now = useNow();
  const play = plays[n];
  const { v } = state;

  const settle = (verdict, p0) => {
    if (stateRef.current.v) return;
    to(verdict, p0);
    const next = [...marks, verdict.right];
    setMarks(next);
    timer.current = setTimeout(() => {
      if (next.length >= SHIFTS) { onComplete(next.filter(Boolean).length >= SHIFTS - 1); return; }
      setN(next.length);
      to(null, 0);
    }, next.length >= SHIFTS ? PLAY + 1500 : PLAY + 350);
  };
  useEffect(() => {
    if (v) return undefined;
    const t = setTimeout(() => settle({ right: false, text: 'Too late, tired legs', tired: true }, play.total), play.total);
    return () => clearTimeout(t);
    // settle closes over this shift's state, which the deps already cover.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, v]);
  const change = () => {
    const p = performance.now() - stateRef.current.at;
    settle(changeVerdict(play, p), p);
  };
  useGameKeys({ ' ': change, Enter: change }, !v);

  // --- the drawing ---------------------------------------------------------
  const t = v && calm() ? PLAY : Math.max(0, now - state.at);
  const shift = v ? state.p0 : t;
  const on = playAt(play, Math.min(shift, play.total - 1));
  const legs = v?.tired ? 0.02 : Math.max(0.02, 1 - shift / (play.total * 1.02));
  const sway = (i) => [Math.sin(now / 300 + i * 2) * 1.2, Math.cos(now / 340 + i * 3) * 1.2];
  const [cx, cy] = on.carrier;
  let mine = [on.carrier, ...[[-9, -24], [-13, 21]].map(([dx, dy], i) => { const [x, y] = keep([cx + dx, cy + dy]); const s = sway(i + 1); return [x + s[0], y + s[1]]; })];
  let fresh = [0, 1, 2].map(waiting).map(([x, y]) => [x, y + (v ? 0 : Math.sin(now / 170 + x) * 0.5)]);
  let { d, thief } = on;
  let puck = <Puck at={on.puck} r={2.3} />;
  let puckX = on.puck[0];
  let extra = null; let give = 0; let beaten = 0;

  if (!v && on.kind === 'dump') puck = <MovingPuck from={play.seg.find(g => g.kind === 'dump').from} to={on.puck} k={0.999} r={2.3} />;
  if (v && !v.tired) {
    mine = mine.map((p, i) => comingOff(p, span(t, i * 60, 860 + i * 40), i));
    const spots = v.right ? [[101, 28], [108, 48], [101, 70]] : [[72, 72], [83, 63], [94, 75]];
    fresh = spots.map((p, i) => goingOn(p, span(t, 150 + i * 90, (v.right ? 1100 : 1350) + i * 60), i));
  }
  if (v?.right) {
    // Their man goes back for it, turns, and there's a fresh line waiting.
    const there = play.total - state.p0;
    const still = playAt(play, Math.min(state.p0 + t, play.total - 1));
    const spot = play.seg.at(-1).to;
    const q = easeBoth(span(t, there, Math.max(there + 300, PLAY)));
    d = t > there ? along(spot, [176, mix(spot[1], 50, 0.35)], q) : still.d;
    const at = t > there ? [d[0] + 4 - 8 * q, d[1] + 1] : still.puck;
    puck = <Puck at={at} r={2.3} />; puckX = at[0];
  } else if (v) {
    // They have it, and there's nobody back.
    const p = on.puck;
    const lead = thief || keep([p[0] + 9, p[1] - 6]);
    thief = along(along(lead, toward(p, lead, 3.8), easeOut(span(t, 60, 330))), [31, 45], easeBoth(span(t, 240, SHOT)));
    extra = along([Math.min(190, p[0] + 20), p[1] > 50 ? p[1] - 26 : p[1] + 26], [35, 64], easeBoth(span(t, 60, SHOT)));
    d = along(on.d, [150, 50], easeBoth(span(t, 0, PLAY)));
    const blade = [thief[0] - 4.4, thief[1] + 1.8];
    const at = t < 240 ? along(p, blade, span(t, 60, 330)) : blade;
    puck = t < SHOT ? <Puck at={at} r={2.3} /> : <MovingPuck from={[26.6, 46.8]} to={[10.5, 50.8]} k={span(t, SHOT, SHOT + 110)} r={2.3} />;
    puckX = t < SHOT ? at[0] : 26;
    give = netGive(span(t, SHOT + 100, SHOT + 440)); beaten = easeOut(span(t, SHOT, SHOT + 120));
    if (v.tired) mine = mine.map(q => along(q, [q[0] - 34, q[1]], easeBoth(span(t, 0, PLAY))));
  }
  const good = marks.filter(Boolean).length;
  const done = marks.length >= SHIFTS;
  const won = good >= SHIFTS - 1;

  return (
    <Stage
      hud={<Hud left={<Pips label="Clean changes" filled={good} total={SHIFTS} />}
                right={<span className="flex items-center gap-2 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">Legs
                  <span className="relative w-20 sm:w-24 h-2 rounded-full bg-[rgba(255,255,255,0.1)] overflow-hidden">
                    <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${legs * 100}%`, background: legInk(legs) }} />
                  </span></span>} />}
      verdict={<Verdict show={done} won={won} word={won ? 'FRESH LEGS' : 'CAUGHT OUT'} detail={`${good} of ${SHIFTS} changes right`} after={PLAY} />}
      caption={v ? v.text : 'Change once it\'s dumped in deep, before their defenceman gets there.'}
      keys="Space or Enter makes the change.">
      <BenchRink cam={camFor(puckX)} now={now} gate={[65, 97]} open={!!v && !v.tired} give={[give, 0]} beaten={[beaten, 0]}
                 say={v && !done ? { good: v.right, text: v.right ? 'GOOD CHANGE' : 'WRONG TIME' } : null}>
        {mine.map((at, i) => <Man key={i} at={at} legs={legs} />)}
        {fresh.map((at, i) => <Man key={i} at={at} legs={1} fresh />)}
        <Marker at={d} label="D" kind="opp" r={5} />
        {thief && <Marker at={thief} label="F" kind="opp" r={5} />}
        {extra && <Marker at={extra} label="F" kind="opp" r={5} />}
        {puck}
      </BenchRink>
      <div className="p-3 sm:p-4 flex">
        <ActionButton wide onClick={change} disabled={!!v} state={v ? (v.right ? 'right' : 'wrong') : 'idle'}>Change</ActionButton>
      </div>
    </Stage>
  );
}
