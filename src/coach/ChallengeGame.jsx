import { useContext, useEffect, useState } from 'react';
import { Surface } from '../components/rink/Ice';
import { BLUE_LINE } from '../components/rink/geometry';
import { Sides } from '../components/rink/sides';
import { ActionButton, Clock, Hud, Stage, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { calm, easeBoth, mix, span, useNow } from '../utils/play';
import { FRAMES, SKATER_R, makeEntry } from './minigameLogic';

// The coach's challenge.
//
// The blue line camera, frame by frame. It's offside if the attacker has both
// skates over the line while the puck is still on it (minigameLogic,
// makeEntry). The replay runs once, he scrubs it, then he challenges or lets
// it stand, and it goes to the frame that settles it.

const STEP = 260;     // a frame, while the replay runs on its own
const PLAY = 1500;    // from the call to the word
// Feet along the ice to the picture, which starts just outside the line.
const X = (ft) => (ft - 23) * 4.4;
const EDGE = X(BLUE_LINE);
// The frame before the puck is all the way in.
const KEY = 3;

const CROWD = Array.from({ length: 90 }, (_, i) => ({ x: (i * 37) % 101, y: 2 + ((i * 13) % 17), r: 1.5 + (i % 3) * 0.4, fill: ['#1f2937', '#273449', '#33261f', '#1b2a33', '#3a2630'][i % 5] }));

// A leg side on: the boot on its blade, and his club's sock going up out of the picture.
function Leg({ of, x, y, hip, near = false }) {
  const ankle = [x + 2.6, y - 6.6];
  const knee = [x + 9.4, y - 25];
  const up = (k) => `${mix(ankle[0], knee[0], k)} ${mix(ankle[1], knee[1], k)}`;
  return (
    <g>
      <path d={`M ${knee[0]} ${knee[1]} L ${hip} ${y - 46}`} stroke={near ? '#1d2532' : '#141a24'} strokeWidth="11" strokeLinecap="round" />
      <path d={`M ${up(0)} L ${up(1)}`} stroke={of.line} strokeWidth="7.2" strokeLinecap="round" />
      <path d={`M ${up(0)} L ${up(1)}`} stroke={of.body} strokeWidth="6.6" strokeLinecap="round" />
      <path d={`M ${up(0.42)} L ${up(0.62)}`} stroke={of.trim} strokeWidth="6.6" />
      {!near && <path d={`M ${up(0)} L ${up(1)}`} stroke="rgba(0,0,0,0.3)" strokeWidth="6.6" strokeLinecap="round" />}
      <path d={`M ${x + 1.8} ${y - 1.4} V ${y} M ${x + 6.8} ${y - 1.4} V ${y}`} stroke="#e5e7eb" strokeWidth="1.5" />
      <path d={`M ${x + 0.4} ${y - 1.3} L ${x + 0.2} ${y - 5} Q ${x - 0.2} ${y - 8} ${x + 1} ${y - 8.6} L ${x + 4.6} ${y - 8.2} Q ${x + 4.8} ${y - 5.2} ${x + 7.6} ${y - 4.2} Q ${x + 8.8} ${y - 3.6} ${x + 8.5} ${y - 1.3} Z`}
            fill="#16181d" stroke="#3f4650" strokeWidth="0.4" />
      <path d={`M ${x} ${y} H ${x + 8.6}`} stroke="#64748b" strokeWidth="1" />
    </g>
  );
}

function Tag({ y, ink, children }) {
  return (
    <g>
      <rect x="52" y={y} width="45" height="5.4" rx="1.4" fill="rgba(10,13,18,0.92)" />
      <text x="74.5" y={y + 3.9} textAnchor="middle" fontSize="3.3" fontWeight="800" fill={ink}>{children}</text>
    </g>
  );
}

export default function ChallengeGame({ onComplete, difficulty }) {
  const { theirs } = useContext(Sides);
  const [entry] = useState(() => makeEntry(Math.random, Math.random() < 0.5, 0.9 - difficulty * 0.5));
  const [began] = useState(() => performance.now());
  // picked is the frame he's scrubbed to, and null while the replay runs.
  const [picked, setPicked] = useState(() => (calm() ? 0 : null));
  const [call, setCall] = useState(null);
  const now = useNow();
  const shown = picked ?? Math.min(FRAMES - 1, Math.max(0, Math.floor((now - began) / STEP)));

  const ms = decisionMs(difficulty, 14000, 10000);
  const decide = (challenge) => {
    if (!call) setCall({ challenge, right: challenge === entry.offside, was: shown, at: performance.now() });
  };
  useEffect(() => {
    if (!call) return undefined;
    const t = setTimeout(() => onComplete(call.right), PLAY + 1500);
    return () => clearTimeout(t);
    // The result is settled by the call. A new onComplete doesn't change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call]);
  const left = useCountdown(ms, call ? null : 'challenge', () => decide(false));
  const step = (d) => () => setPicked(Math.max(0, Math.min(FRAMES - 1, shown + d)));
  useGameKeys({ ArrowLeft: step(-1), ArrowRight: step(1), c: () => decide(true), l: () => decide(false) }, !call);

  // --- the drawing ---------------------------------------------------------
  const t = !call ? 0 : calm() ? PLAY : Math.max(0, now - call.at);
  // The call made, it runs to the frame that settles it and holds there. Whole
  // frames only: between two of them the call can look like the other one.
  const f = call ? Math.round(mix(call.was, KEY, span(t, 0, 320))) : shown;
  const px = X(entry.puck[f]);
  const heel = X(entry.skater[f] - SKATER_R);
  const toe = X(entry.skater[f] + SKATER_R);
  const hip = (heel + toe) / 2 + 3;
  const swing = f % 2 ? 1.6 : -1.6;
  const over = heel > EDGE;
  const zoom = 1 + 0.32 * easeBoth(span(t, 330, 800));
  const mark = easeBoth(span(t, 420, 700));
  const word = !call ? null : call.right ? (call.challenge ? 'OVERTURNED' : 'GOOD CALL') : (call.challenge ? 'GOAL STANDS' : 'IT WAS OFFSIDE');

  return (
    <Stage
      hud={<Hud left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8] tabular-nums">Frame {f + 1} of {FRAMES}</span>}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      caption="Offside if both skates are past the blue line while the puck is still on it."
      keys="Left and right arrows scrub the replay. C challenges, L lets it stand.">
      <div className="relative">
        <Surface view="0 0 100 66">
          <defs>
            <linearGradient id="challenge-ice" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#bccadb" /><stop offset="1" stopColor="#e4ebf3" /></linearGradient>
          </defs>
          <g transform={`translate(${EDGE} 46) scale(${zoom}) translate(${-EDGE} -46)`}>
            <rect x="-20" y="-20" width="140" height="40" fill="#0d1118" />
            {CROWD.map((c, i) => <circle key={i} cx={c.x} cy={c.y} r={c.r} fill={c.fill} />)}
            <rect x="-20" y="20" width="140" height="15" fill="#e6ebf2" />
            <rect x="-20" y="19.2" width="140" height="1.2" fill="#8fa1b8" />
            <rect x="-20" y="32.6" width="140" height="2.6" fill="#d9a520" />
            <rect x="-20" y="35" width="140" height="60" fill="url(#challenge-ice)" />
            <rect x={EDGE - 10} y="20.4" width="10" height="12.2" fill="#2b5fc4" />
            <rect x={EDGE - 10} y="35.2" width="10" height="60" fill="#2b5fc4" opacity="0.92" />
            <path d={`M ${EDGE} 35.2 V 95`} stroke="#facc15" strokeWidth="0.7" opacity={0.35 + 0.65 * mark} />
            <ellipse cx={heel + 7} cy="51.4" rx="12" ry="1.5" fill="rgba(30,41,59,0.28)" />
            <Leg of={theirs} x={heel} y={47.5} hip={hip + swing} />
            <Leg of={theirs} x={toe - 8.6} y={50.5} hip={hip - swing} near />
            <path d={`M ${heel} 40 V 53`} stroke={over ? '#dc2626' : '#15803d'} strokeWidth="0.8" strokeDasharray="1.4 1" opacity={mark} />
            <path d={`M ${px - 4.6} 58.6 L ${px - 10.5} 58.2 L ${px - 36} 6`} fill="none" stroke="#8a6a3c" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d={`M ${px - 4.6} 58.6 L ${px - 10.2} 58.3`} stroke="#111827" strokeWidth="2.4" strokeLinecap="round" />
            <g transform={`translate(${px} 58)`}>
              <ellipse cy="1.5" rx="4.4" ry="1.3" fill="rgba(30,41,59,0.3)" />
              <path d="M -3.96 -0.7 V 0.9 A 3.96 1.3 0 0 0 3.96 0.9 V -0.7 Z" fill="#05070a" />
              <ellipse cy="-0.7" rx="3.96" ry="1.3" fill="#1f2630" />
            </g>
          </g>
          <g opacity={mark}>
            <Tag y={3} ink={over ? '#fca5a5' : '#86efac'}>{over ? 'Both skates over' : 'Back skate on the line'}</Tag>
            <Tag y={10} ink="#fde68a">Puck still on the line</Tag>
          </g>
          <rect x="3" y="3" width="21" height="6" rx="1.6" fill="rgba(10,13,18,0.85)" />
          <circle cx="6.4" cy="6" r="1.1" fill="#ef4444" />
          <text x="9" y="7.2" fontSize="3.3" fontWeight="900" fill="#fff">REPLAY</text>
        </Surface>
        <Verdict show={!!call} won={call?.right} word={word} after={PLAY}
                 detail={!call ? null : !call.right && call.challenge ? 'Two minutes for delay of game' : entry.offside ? 'He was in before the puck' : 'The puck beat him in'} />
      </div>
      <div className="p-3 sm:p-4 flex flex-col gap-2">
        <div className="flex gap-1.5">
          {Array.from({ length: FRAMES }, (_, i) => (
            <button key={i} type="button" onClick={() => setPicked(i)} disabled={!!call} aria-label={`Frame ${i + 1}`} aria-current={i === f}
                    className={`flex-1 h-8 flex items-center ${call ? 'cursor-default' : 'cursor-pointer'}`}>
              <span className={`w-full h-2.5 rounded-full ${i === f ? 'bg-[#3F6CF5]' : i < f ? 'bg-[#3F6CF5]/40' : 'bg-[rgba(255,255,255,0.14)]'}`} />
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <ActionButton wide onClick={step(-1)} disabled={!!call}>Back</ActionButton>
          <ActionButton wide onClick={step(1)} disabled={!!call}>Forward</ActionButton>
        </div>
        <div className="flex gap-2">
          <ActionButton wide state={call?.challenge === true ? (call.right ? 'right' : 'wrong') : 'warn'} onClick={() => decide(true)} disabled={!!call}>Challenge</ActionButton>
          <ActionButton wide state={call?.challenge === false ? (call.right ? 'right' : 'wrong') : 'idle'} onClick={() => decide(false)} disabled={!!call}>Let it stand</ActionButton>
        </div>
      </div>
    </Stage>
  );
}
