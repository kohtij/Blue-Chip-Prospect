import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { BlueLineSheet, Marker, Puck, MovingPuck, Stick, OPP_STICK, Burst, Surface } from './rink/Ice';
import { bez, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Pips, Verdict, ActionButton } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, span, toward, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// The open-ice hit.
//
// Every other skater game asks when to do something. This one also asks
// whether to do it at all. A man carrying the puck at your blue line with his
// eyes on it is there to be hit; the same man with his head up has seen you,
// and the big hit is exactly what he wants you to try, because he steps round
// it and he's in alone. So on every rush you watch his head first and the
// distance second.
//
// Four rushes, three needed. Hit a man with his head down while he's in reach,
// or hold your ground on a man who's looked up. Anything else is a rush lost:
// too early and he skates round you, too late and it's interference. It was
// two of three, which a coin flip on each rush won half the time.

const RUSHES = 4;
const NEEDED = 3;
// How long a rush takes to play out once it's settled, and the wait before the
// next man.
const PLAY = 950;
const NEXT = 1500;

// You, just inside your own line, and where he comes in and goes by.
const ME = [50, 52];
const START_Y = 1;
const END_Y = 68;
const LANES = [17, 50, 83];

const HOW = {
  clean: [true, 'Shoulder to chest, and he never saw it.'],
  home: [true, 'You stayed home, and he had nowhere to go.'],
  seen: [false, 'He saw you coming, stepped round you, and he was in alone.'],
  early: [false, 'You went too early, and he skated round you.'],
  late: [false, 'Late, and from the side. Two minutes for interference.'],
  by: [false, 'His head was down the whole way and you let him by.']
};

const nextMan = () => {
  const x = LANES[Math.floor(Math.random() * LANES.length)];
  const side = x < 50 ? -1 : x > 50 ? 1 : (Math.random() < 0.5 ? -1 : 1);
  // Some of them look up, and they look up before they're in reach, so a
  // player who watches has time to see it.
  return { x, side, passX: 50 + side * 9, headUp: Math.random() < 0.45, liftAt: 0.15 + Math.random() * 0.17, wait: 700 + Math.random() * 900 };
};

// Where he is, p of the way through his rush: the line the rules go by.
const path = (c, p) => [mix(c.x, c.passX, p), mix(START_Y, END_Y, p)];
// How he's drawn: a man who's seen you drifts wide of you.
const drawnAt = (c, p) => {
  const [x, y] = path(c, p);
  return [c.headUp ? x + c.side * 9 * easeBoth(span(p, 0.5, 0.95)) : x, y];
};
// Three won, or too many lost to get there.
const isSettled = (all) => {
  const won = all.filter(Boolean).length;
  return won >= NEEDED || won + RUSHES - all.length < NEEDED;
};
const gapTo = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export default function OpenIceHitGame({ player, onComplete, difficulty = 0 }) {
  const phys = getActiveStat(player, 'physicality') + momentEdge(player, 'hit');

  // How far away a hit still lands. A bigger man covers more ice when he steps
  // into it.
  const reach = 15 + phys * 0.06;
  // How long he takes to go by. Quicker in a big game.
  const rushMs = 1380 / lerpDifficulty(1.0, 1.4, difficulty);

  // gap, coming, then result. at is when it began, man is who's coming, and
  // how and p0 are how the rush ended and how far through it he was.
  const [play, setPlay] = useState(() => ({ phase: 'gap', at: performance.now(), man: nextMan(), how: null, p0: 0 }));
  const [results, setResults] = useState([]);    // true or false per rush
  const now = useNow();

  const playRef = useRef(play);
  const timerRef = useRef(null);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  // One rush settled: score it, then either the next man or the verdict.
  const settle = useCallback((how) => {
    const { phase, at } = playRef.current;
    if (phase !== 'coming') return;
    to({ phase: 'result', how, p0: Math.min(1, (performance.now() - at) / rushMs) });
    const all = [...results, HOW[how][0]];
    setResults(all);
    if (isSettled(all)) setTimeout(() => onComplete(all.filter(Boolean).length >= NEEDED), 1500 + PLAY);
    else timerRef.current = setTimeout(() => to({ phase: 'gap', man: nextMan(), how: null }), NEXT);
  }, [results, rushMs, onComplete, to]);

  // He lines up, then he comes, and at the end of it he's by you.
  const { phase, man, how, p0 } = play;
  useEffect(() => {
    if (phase === 'result') return undefined;
    const t = setTimeout(() => {
      if (phase === 'gap') to({ phase: 'coming' });
      else settle(man.headUp ? 'home' : 'by');
    }, phase === 'gap' ? man.wait : rushMs);
    return () => clearTimeout(t);
  }, [phase, man, rushMs, settle, to]);

  const hit = () => {
    const { phase: ph, at, man: c } = playRef.current;
    if (ph !== 'coming') return;
    const p = (performance.now() - at) / rushMs;
    const where = path(c, p);
    settle(where[1] > ME[1] + 2 ? 'late' : gapTo(where, ME) > reach ? 'early' : c.headUp && p >= c.liftAt ? 'seen' : 'clean');
  };

  const over = phase === 'result';
  const won = results.filter(Boolean).length;
  const done = isSettled(results);
  useGameKeys({ ' ': hit, Enter: hit }, !done);

  // --- the drawing ---------------------------------------------------------
  const d = man.side;
  const live = phase === 'coming';
  const t = over && calm() ? PLAY : Math.max(0, now - play.at);
  const p = live ? Math.min(1, t / rushMs) : p0;
  const headUp = man.headUp && (live ? p >= man.liftAt : over);
  const dribble = Math.sin(now / 70) * 1.7;
  // He comes in from up the ice just before he starts his rush.
  let him = phase === 'gap' ? [man.x, mix(-8, START_Y, easeOut(span(t, man.wait - 420, man.wait)))] : drawnAt(man, p);
  let me = live && headUp ? [50 + d * 3 * easeBoth(span(p, 0.6, 1)), 52 + 3 * easeBoth(span(p, 0.6, 1))] : ME;
  let blade = [him[0] + dribble, him[1] + 6.6];
  let hisStick = null; let mine = null; let puck = null; let burst = null;
  let turn = 0; let fade = 1; let jolt = 0;
  if (over && (how === 'clean' || how === 'late')) {
    // You step into him. He goes down, and the puck runs loose.
    const T = 130;
    const meet = drawnAt(man, p0 + T / rushMs);
    const spot = toward(meet, ME, 9.8);
    const k = easeOut(span(t, T, 700));
    me = t < T ? along(ME, spot, (t / T) ** 2) : along(spot, toward(spot, meet, 3.4), easeOut(span(t, T, 420)));
    him = t < T ? drawnAt(man, p0 + t / rushMs) : along(meet, toward(meet, spot, how === 'late' ? -12 : -18), k);
    turn = -d * 115 * k; fade = 1 - 0.45 * k;
    jolt = t < T ? 0 : (1 - span(t, T, 330)) * Math.sin((t - T) / 14) * 0.9;
    const lost = [meet[0] + 1, meet[1] + 6.6];
    blade = [him[0] + 1, him[1] + 6.6];
    puck = t < T ? <Puck at={blade} r={1.9} /> : <MovingPuck from={lost} to={[lost[0] + d * 27, lost[1] + 9]} k={easeOut(span(t, T, 800))} />;
    if (t >= T) hisStick = [along([meet[0] + 3, meet[1] + 2], [meet[0] + d * 17, meet[1] + 7], k), along(lost, [meet[0] + d * 22, meet[1] + 1], k)];
    mine = [toward(me, meet, 5.2), toward(me, meet, 5.2)];
    burst = <Burst at={along(meet, spot, 0.53)} k={span(t, T, 520)} />;
  } else if (over && (how === 'early' || how === 'seen')) {
    // You leave your feet for where he was, and he goes round you.
    const a = drawnAt(man, p0);
    const w = how === 'early' && man.x === 50 ? d : (Math.sign(a[0] - 50) || d);
    me = along(ME, toward(ME, a, Math.min(11, gapTo(a, ME) - 4)), easeOut(span(t, 0, 240)));
    him = bez(a, [50 + w * 15, 94], [50 + w * 31, 48], span(t, 0, mix(560, 880, span(60 - a[1], 0, 55))) ** 1.15);
    blade = [him[0] + dribble * 0.8, him[1] + 6.4];
    mine = [toward(me, a, 4), toward(me, a, 9 + 3 * easeOut(span(t, 0, 200)))];
  } else if (over && how === 'home') {
    // He runs out of ice. Your stick is on the puck and it's off the boards.
    const a = drawnAt(man, 1);
    const b = [a[0], Math.min(70, a[1] + 3)];
    him = along(a, [50 + d * 33, 67], easeOut(span(t, 0, 620)));
    me = along([50 + d * 3, 55], [50 + d * 10, 60], easeOut(span(t, 0, 260)));
    puck = t < 130 ? <Puck at={b} r={1.9} /> : <MovingPuck from={b} to={[50 + d * 44, 50]} k={easeOut(span(t, 130, 720))} />;
    hisStick = [[him[0] + d, him[1] + 2], [him[0] + d * 6, him[1] - 3]];
    mine = [[me[0] + d * 4, me[1] + 2], along([me[0] + d * 8, me[1] + 3], b, easeOut(span(t, 40, 150)) * (1 - span(t, 260, 600)))];
    burst = <Burst at={b} k={span(t, 130, 420)} />;
  } else if (over) {
    // By you, and down the ice.
    const a = path(man, 1);
    him = [a[0] - d * 3 * span(t, 0, 500), a[1] + t * 0.055];
    blade = [him[0] + dribble, him[1] + 6.6];
    me = along(ME, [50 + d * 4, 57], easeOut(span(t, 60, 420)));
    mine = [[me[0] + d * 3, me[1] + 3], [me[0] + d * 6, me[1] + 9]];
  }
  const onIce = him[1] > -5;
  const where = path(man, p);
  const inReach = live && gapTo(where, ME) <= reach && where[1] <= ME[1] + 2;
  // The words go beside him in the middle of the ice, where there's room on
  // the side away from you, and over or under him near the boards.
  const beside = him[0] > 35 && him[0] < 65 ? (him[0] < 50 ? -9 : 9) : 0;

  return (
    <Stage
      keys="Space or Enter to hit"
      hud={
        <Hud
          left={<Pips label="Won" filled={won} total={RUSHES} />}
          right={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            Rush {Math.min(RUSHES, results.length + (over ? 0 : 1))} of {RUSHES}
          </span>}
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={done}
          won={won >= NEEDED}
          word={won >= NEEDED ? 'LIGHTS OUT' : 'BEATEN'}
          detail={`${won} of ${results.length} rushes won`}
        />
      }
      caption={over ? HOW[how][1] : 'Hit him if his head stays down. If he looks up, hold your ground and let him come to you.'}
    >
      <Surface view={SLOT_VIEW}>
        <BlueLineSheet />
        <g transform={`translate(${jolt} ${jolt * 0.6})`}>
          {/* How far a hit reaches. It lights green when he's in it with his
              head down, and red when he's in it having seen you. */}
          <circle cx={ME[0]} cy={ME[1]} r={reach} opacity={over ? 0.35 : 1}
                  fill={inReach ? (headUp ? 'rgba(239,68,68,0.06)' : 'rgba(34,231,72,0.06)') : 'none'}
                  stroke={inReach ? (headUp ? 'rgba(239,68,68,0.6)' : 'rgba(34,231,72,0.55)') : 'rgba(255,255,255,0.14)'}
                  strokeWidth="0.7" strokeDasharray="2.4 2.4" />

          {/* Where he's looking: at the puck, or straight at you. */}
          {live && (headUp
            ? <line x1={him[0]} y1={him[1]} x2={me[0]} y2={me[1]} stroke="#ef4444" strokeWidth="0.9" strokeDasharray="1.8 1.6" />
            : <line x1={him[0]} y1={him[1] + 4.6} x2={him[0] + 0.6} y2={him[1] + 5.6} stroke="rgba(255,255,255,0.5)" strokeWidth="0.9" />)}

          {onIce && (
            <>
              <Stick from={hisStick ? hisStick[0] : [him[0] + 2.6, him[1] + 3.4]} to={hisStick ? hisStick[1] : blade} tone={OPP_STICK} />
              {live && headUp && <circle cx={him[0]} cy={him[1]} r="7.4" fill="rgba(239,68,68,0.12)" stroke="#ef4444" strokeWidth="1.3" />}
              <g transform={`translate(${him[0]} ${him[1]}) rotate(${turn})`} opacity={fade}>
                <Marker at={[0, 0]} kind="opp" label="F" r="4.6" />
              </g>
            </>
          )}

          <Stick from={mine ? mine[0] : [me[0] + 3, me[1] - 4]} to={mine ? mine[1] : [me[0] - 1.5 + Math.sin(now / 240) * 0.8, me[1] - 9]} />
          <Marker at={me} kind="me" label="YOU" r="5.2" />
          {puck || (onIce && <Puck at={blade} r={1.9} />)}
          {burst}

          {live && (
            <text x={him[0] + beside} y={beside ? him[1] + 1.2 : him[1] > 14 ? him[1] - 8.6 : him[1] + 13}
                  textAnchor={beside < 0 ? 'end' : beside ? 'start' : 'middle'} fontSize="3.4" fontWeight="900" letterSpacing="0.3"
                  fill={headUp ? '#f87171' : '#22E748'} style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
              {headUp ? 'HEAD UP' : 'HEAD DOWN'}
            </text>
          )}
        </g>
      </Surface>

      <div className="flex p-3">
        <ActionButton
          wide
          onClick={hit}
          disabled={!live}
          state={over ? (HOW[how][0] ? 'right' : 'wrong') : headUp ? 'warn' : 'idle'}
        >
          {headUp && live ? "Hit him, he's seen you" : 'Hit him'}
        </ActionButton>
      </div>
    </Stage>
  );
}
