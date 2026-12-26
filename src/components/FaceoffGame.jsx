import { useCallback, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { shootsOf } from '../utils/peers';
import { DotSheet, Linesman, Marker, Puck, Stick, Surface } from './rink/Ice';
import { DOT_VIEW } from './rink/geometry';
import { Stage, Hud, Verdict, ActionButton } from './minigame/Shell';
import Press from './minigame/Press';
import { PLAY_MS, along, easeOut, mix, span, usePlay } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// The draw.
//
// Two men over the dot, the linesman beside it with the puck, and three of mine
// to win it to. Theirs cover two of the three and keep switching until he lets
// go of it. The puck lands, and I send it to the one who's open: the wrong man
// is a turnover, too slow and his stick gets there first, and jumping the drop
// gets me warned once and thrown out of the circle the second time.

const FALL = 320;   // from the linesman to the ice
const DOT = [50, 40];
const HELD = [50, 35];
// Mine, and theirs: standing in the lane to each of them, or a stride off it.
const MEN = [
  { label: 'Left wing', at: [14, 52], cover: [24.5, 48.5], off: [17, 34], to: 'to your left wing' },
  { label: 'Back to\u00a0D', at: [50, 73], cover: [42, 67.5], off: [38, 58], to: 'back to your D' },
  { label: 'Right wing', at: [86, 52], cover: [75.5, 48.5], off: [83, 34], to: 'to your right wing' }
];
// Every one of mine has a stick. The open one slaps the ice with his, and it rings out in green.
function Tap({ at, side, on, beat }) {
  const p = (beat / 600) % 1;
  const k = on ? Math.max(0, Math.sin(p * 2 * Math.PI)) : 0.35;
  const d = side || 1;
  const tip = [at[0] - d * (side ? 11.5 : -10), at[1] - (side ? 4.4 : 3) - k * 5];
  const blade = [tip[0] - d * (side ? 1.4 : -1.4), at[1] - (side ? 4 : 2.6)];
  return (
    <g fill="none" stroke={on ? '#14120E' : '#A9B7C4'} strokeLinecap="round" strokeLinejoin="round">
      {on && [0, 0.3].map(late => {
        const q = Math.min(1, Math.max(0, (((p + 0.5) % 1) - late) / 0.7));
        return q > 0 && <ellipse key={late} cx={blade[0]} cy={blade[1]} rx={2 + q * 7} ry={(2 + q * 7) * 0.7} stroke="#0B8A43" strokeWidth="1.3" opacity={1 - q} />;
      })}
      <path d={`M ${at[0] - d * (side ? 3 : -3)} ${at[1] - 1.4} L ${tip[0]} ${tip[1]} l ${-d * (side ? 2.8 : -2.8)} 0.8`} strokeWidth={on ? 2.1 : 1.3} />
    </g>
  );
}
const pick3 = () => Math.floor(Math.random() * 3);

export default function FaceoffGame({ player, onComplete, difficulty = 0 }) {
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'faceoff');
  // A defensive zone draw is on one of the two dots. On the dot on his stick
  // side (a right shot on the right dot) he pulls it back on his forehand,
  // and he has a fraction longer to get there.
  const [dot] = useState(() => (Math.random() < 0.5 ? 'left' : 'right'));
  const strong = (dot === 'right') === (shootsOf(player) === 'R');

  const [phase, setPhase] = useState('set');   // set, fall, live, done
  const [open, setOpen] = useState(() => { const i = pick3(); return { now: i, was: i, n: 0 }; });
  const [outcome, setOutcome] = useState(null);
  const [warned, setWarned] = useState(false);

  const doneRef = useRef(false);

  const finish = useCallback((won, result, delay = 1500 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setOutcome(result);
    setPhase('done');
    setTimeout(() => onComplete(won), delay);
  }, [onComplete]);
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });

  // The opposing centre is quicker in a big game, but never quicker than a
  // person can answer.
  const theirs = Math.max(
    MIN_REACTION_MS,
    (740 + iq * 2 + (strong ? 30 : -25)) * lerpDifficulty(1.15, 0.80, difficulty)
  );

  useEffect(() => {
    if (phase === 'set') {
      // A linesman holds it as long as he feels like holding it, and they
      // change who they're covering until just before he lets it go.
      const wait = 1800 + Math.random() * 3000;
      const timers = [setTimeout(() => setPhase('fall'), wait)];
      for (let at = 650; at < wait - 260; at += 500 + Math.random() * 500) {
        timers.push(setTimeout(() => setOpen(o => ({ now: (o.now + 1 + Math.floor(Math.random() * 2)) % 3, was: o.now, n: o.n + 1 })), at));
      }
      return () => timers.forEach(clearTimeout);
    }
    if (phase === 'fall') {
      const land = setTimeout(() => setPhase('live'), FALL);
      return () => clearTimeout(land);
    }
    if (phase === 'live') {
      const late = setTimeout(() => finishRef.current(false, { kind: 'lost', note: 'his stick got there first' }), theirs);
      return () => clearTimeout(late);
    }
    return undefined;
  }, [phase, theirs]);

  const clock = usePlay(phase === 'live' && 'clock', theirs, true);
  const strike = (i) => {
    if (doneRef.current) return;
    if (phase !== 'live') {
      if (!warned) setWarned(true);
      else finish(false, { kind: 'tossed', note: 'thrown out of the circle for the second violation' });
      return;
    }
    if (i === open.now) finish(true, { kind: 'won', pick: i, note: `${Math.round(clock)} ms, ${MEN[i].to}` });
    else finish(false, { kind: 'lost', pick: i, note: 'right to the man covering him' });
  };

  // Left, down and right (or 1, 2, 3) for the three men.
  useGameKeys({ ArrowLeft: () => strike(0), '1': () => strike(0), ArrowDown: () => strike(1), '2': () => strike(1),
    ArrowRight: () => strike(2), '3': () => strike(2) }, phase !== 'done');

  const live = phase === 'live';
  const done = phase === 'done';
  const won = outcome?.kind === 'won';
  const tossed = outcome?.kind === 'tossed';
  const pick = outcome?.pick;

  // THE DRAW, PLAYED OUT. One clock for the drop, one for the sticks going in,
  // one for where it ends up.
  const fall = usePlay(phase === 'fall' && 'fall', FALL, true);
  const landed = usePlay((live || (done && !tossed)) && 'landed', 420, true);
  const t = usePlay(done && !tossed && 'end');
  const shift = usePlay(`cover-${open.n}`, 220, true) / 220;
  const beat = usePlay('feet', Infinity, true);
  const feet = Math.sin(beat / 130) * 0.5;

  const down = live || (done && !tossed);
  const lift = down ? 0 : 1 - (fall / FALL) ** 2;
  const reach = down ? easeOut(span(landed, 0, 120)) : 0;
  const pull = easeOut(span(t, 0, 220));
  const mine = pick === undefined ? 0 : pull;     // I got a stick on it
  const his = done && !tossed && pick === undefined ? pull : 0;
  const side = (pick ?? 1) - 1;

  const end = won ? MEN[pick].at : pick !== undefined ? MEN[pick].cover : [62, -5];
  const go = done && !tossed ? easeOut(span(t, 60, 420)) : 0;
  const puck = down ? along(DOT, end, go) : [HELD[0], mix(DOT[1], HELD[1], lift)];
  const tail = along(DOT, end, go * 0.6);

  const step = down ? easeOut(span(landed, 0, 380)) : 0;
  const twitch = phase === 'set' ? feet : 0;

  return (
    <Stage
      keys="Left, down or right arrow (or 1, 2, 3) to win it left, back or right"
      hud={
        <Hud
          left={<span className="hi-say">
            {`${dot === 'left' ? 'Left' : 'Right'} dot, your ${strong ? 'strong side' : 'backhand side'}`}
          </span>}
          right={
            <span className="hi-say">
              {warned && !done ? 'Warned once' : ' '}
            </span>
          }
        />
      }
      verdict={
        <Verdict
          after={tossed ? 0 : PLAY_MS}
          show={done}
          won={won}
          word={won ? 'WON THE DRAW' : tossed ? 'TOSSED' : 'LOST THE DRAW'}
          detail={outcome?.note}
        />
      }
      caption={
        done ? null
          : warned
            ? 'Too early. Once more and the linesman throws you out.'
            : 'Your open teammate is tapping his stick.'
      }
    >
      <Surface view={DOT_VIEW}>
        <DotSheet />

        {/* The lanes to my three men, the open one in green. */}
        {MEN.map((m, i) => {
          const from = along(DOT, m.at, 0.16);
          const to = along(DOT, m.at, i === open.now ? 0.8 : 0.5);
          return (
            <line key={m.label} x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} strokeDasharray="3 3" strokeLinecap="round"
                  stroke={i === open.now ? "#5E6E7E" : "#9FB2C4"} strokeWidth={i === open.now ? 1.5 : 0.8} />
          );
        })}

        {/* My three. Tapping one is the same as his button. */}
        {MEN.map((m, i) => (
          <Press as="g" key={m.label} onPress={() => strike(i)} className={done ? '' : 'cursor-pointer'}>
            <circle cx={m.at[0]} cy={m.at[1]} r="8" fill="transparent" />
            <Tap at={m.at} side={i - 1} on={i === open.now && !done} beat={beat} />
            <g opacity={done || i === open.now ? 1 : 0.4}><Marker at={m.at} kind="mate" label={i === 1 ? 'D' : 'W'} r={i === open.now && !done ? 5.4 : 4.2} /></g>
          </Press>
        ))}

        {/* Theirs, stepping into two lanes and out of the third. */}
        {MEN.map((m, i) => (
          <Marker key={m.label} at={along(m.off, m.cover, mix(i === open.was && open.n ? 0 : i === open.now ? 0 : 1, i === open.now ? 0 : 1, easeOut(shift)))}
                  kind="opp" label="W" r="4.2" />
        ))}

        {/* The shadow the puck drops onto. */}
        {!down && <circle cx={DOT[0] + 0.5} cy={DOT[1] + 0.6 + lift * 1.6} r={2.4 - lift * 0.5} fill="rgba(20,40,60,0.3)" />}

        {/* He steps back out of the way once it's down. */}
        <Linesman at={[mix(36, 29, step), mix(36.5, 28, step)]} />

        {/* The two centres. */}
        <Stick from={[47, 24]} to={[mix(53.5, 51.4, reach) + his * 6 - twitch, mix(34.5, 37.5, reach) - his * 9]} width={1.7} />
        <Stick from={[53, 56]} to={[mix(46.5, 48.6, reach) + mine * side * 9 - (side ? 0 : mine * 6) + twitch, mix(45.5, 42.5, reach) + mine * (side ? 3 : 9)]} width={1.7} />
        <Marker at={[50, mix(20, 23, reach) - his * 1.5]} kind="opp" label="C" r="5.8" />
        <Marker at={[50, mix(60, 57, reach) + mine * 1.5]} kind="me" label="YOU" r="5.8" />

        {live && landed < 420 && (
          <circle cx={DOT[0]} cy={DOT[1]} r={4 + 14 * span(landed, 0, 420)} fill="none" stroke="#0B8A43" strokeWidth="1.2" opacity={1 - span(landed, 0, 420)} />
        )}
        {go > 0 && go < 1 && (
          <line x1={tail[0]} y1={tail[1]} x2={puck[0]} y2={puck[1]} stroke="rgba(20,18,14,0.25)" strokeWidth="3" strokeLinecap="round" />
        )}
        <Puck at={puck} r={2.4 + lift * 2} />
      </Surface>

      <div className="hi-btns">
        {MEN.map((m, i) => (
          <ActionButton
            key={m.label}
            wide
            onClick={() => strike(i)}
            disabled={done}
            state={!done ? 'idle' : tossed ? 'spent' : i === open.now ? 'right' : i === pick ? 'wrong' : 'spent'}
          >
            {m.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
