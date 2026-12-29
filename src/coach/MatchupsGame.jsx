import { useContext, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { Burst, Disc, MovingPuck, Puck } from '../components/rink/Ice';
import { Sides } from '../components/rink/sides';
import { Clock, Hud, Pips, Stage, Verdict, Cap } from '../components/minigame/Shell';
import { title } from '../components/minigame/frame';
import Press from '../components/minigame/Press';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import BenchRink from './BenchRink';
import { GATE, THEIR_GATE } from './benchMoves';
import { LINES, makeMatchups } from './minigameLogic';

// The matchups.
//
// Their line comes over the boards and he sends one of his three, picked off
// the bench he's standing behind. Two right out of three wins (minigameLogic,
// makeMatchups). A line has a badge, the same for both clubs, and keeps it on
// the bench and on the ice. The colours only ever say which club it is.

const PLAY = 1500;
const NEXT = 350;
const BADGE = {
  scorers: 'M 0 -5 L 1.4 -1.7 L 5 -1.5 L 2.2 0.7 L 3.1 4.2 L 0 2.2 L -3.1 4.2 L -2.2 0.7 L -5 -1.5 L -1.4 -1.7 Z',
  checkers: 'M 0 -5 L 4.3 -3.5 V 0.3 Q 4.3 3.5 0 5.2 Q -4.3 3.5 -4.3 0.3 V -3.5 Z',
  fourth: 'M -1.40 -5.69 L 4.27 -1.26 L 5.12 1.56 L 2.18 1.42 L 1.00 0.49 L -3.07 5.69 L -5.12 4.09 L -1.05 -1.11 L -3.50 -3.02 Z'
};
const JOB = { scorers: 'Scorers', checkers: 'Shutdown', fourth: 'Grinders' };
const NUMBERS = { scorers: [19, 88, 9], checkers: [22, 11, 37], fourth: [46, 58, 73] };

const THEIR_SPOTS = [[112, 28], [107, 50], [112, 72]];
const SPOTS = [[88, 28], [93, 50], [88, 72]];

function Skater({ at, kind, of, tired }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <Disc of={of} r={5.8} />
      <path d={BADGE[kind]} fill={of.ink} transform="scale(0.72)" />
      {tired && <circle r="5.8" fill="#F5F9FC" opacity="0.5" />}
    </g>
  );
}

// One of yours from behind, sat on the bench.
function Back({ of, at, scale = 1, tired, number }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${scale})`}>
      <path d="M -12.6 14 L -13.4 -9 Q -13.2 -17.4 -6 -18.6 L 6 -18.6 Q 13.2 -17.4 13.4 -9 L 12.6 14 Z" fill={of.body} stroke={of.line} strokeWidth="0.7" />
      <path d="M -13.3 -8 Q -13.2 -17.4 -6 -18.6 L 6 -18.6 Q 13.2 -17.4 13.3 -8 Q 0 -13.6 -13.3 -8 Z" fill={of.trim} />
      <path d="M -6 -21 Q -6.6 -31.5 0 -31.7 Q 6.6 -31.5 6 -21 Q 0 -17.6 -6 -21 Z" fill={of.helmet} stroke={of.line} strokeWidth="0.7" />
      <path d="M -5.6 -22.4 Q 0 -19.4 5.6 -22.4" fill="none" stroke="#14120E" strokeWidth="1.4" />
      <text y="5.6" textAnchor="middle" fontSize="14" fontWeight="900" fill={of.ink} letterSpacing="-0.5">{number}</text>
      {tired && <path d="M -13.6 14 V -9 Q -13.2 -17.4 -7 -19 V -26 Q -6 -32 0 -32 Q 6 -32 7 -26 V -19 Q 13.2 -17.4 13.6 -9 V 14 Z" fill="#1b2536" opacity="0.5" />}
    </g>
  );
}

const Badge = ({ kind, className, fill = '#fff' }) => <svg viewBox="-6.2 -6.4 12.4 12.4" className={className} aria-hidden="true"><path d={BADGE[kind]} fill={fill} /></svg>;

export default function MatchupsGame({ onComplete, difficulty }) {
  const { mine, theirs } = useContext(Sides);
  const [rounds] = useState(() => makeMatchups(Math.random));
  const [n, setN] = useState(0);
  const [marks, setMarks] = useState([]);
  const [began, setBegan] = useState(() => performance.now());
  const [sent, setSent] = useState(null);     // the line he sent (i, or -1), and when
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const now = useNow();
  const ms = decisionMs(difficulty, 9000, 6000);
  const r = rounds[n];
  const done = marks.length >= rounds.length;

  const choose = (i) => {
    if (sent) return;
    const right = r.yours[i]?.kind === r.answer;
    const next = [...marks, right];
    setSent({ i, right, at: performance.now() });
    setMarks(next);
    timer.current = setTimeout(() => {
      if (next.length >= rounds.length) { onComplete(next.filter(Boolean).length >= 2); return; }
      setSent(null); setBegan(performance.now()); setN(next.length);
    }, next.length >= rounds.length ? PLAY + 1500 : PLAY + NEXT);
  };
  const left = useCountdown(ms, sent ? null : `shift${n}`, () => choose(-1));
  useGameKeys({ '1': () => choose(0), '2': () => choose(1), '3': () => choose(2) }, !sent);

  // --- the drawing ---------------------------------------------------------
  const still = calm();
  const t = !sent ? 0 : still ? PLAY : Math.max(0, now - sent.at);
  const line = sent ? r.yours[sent.i] : null;
  let opp = THEIR_SPOTS.map((p, j) => {
    const gate = [THEIR_GATE[0] - 5 + j * 5, THEIR_GATE[1]];
    const k = sent || still ? 1 : span(now - began, 120 + j * 110, 900 + j * 110);
    return k < 0.35 ? along([113 + j * 5, 107], gate, easeOut(k / 0.35)) : along(gate, [p[0], p[1] + (sent ? 0 : Math.sin(now / 260 + j) * 0.7)], easeBoth((k - 0.35) / 0.65));
  });
  let trio = []; let puck = null; let burst = null; let give = [0, 0]; let beaten = [0, 0];
  let cam = 32;
  if (sent) {
    const go = easeBoth(span(t, 640, 1180));
    trio = line ? SPOTS.map((p, j) => {
      const gate = [GATE[0] - 5 + j * 5, GATE[1]];
      const k = span(t, j * 70, 520 + j * 70);
      return k < 0.3 ? along([77 + j * 5, 107], gate, easeOut(k / 0.3)) : along(gate, p, easeBoth((k - 0.3) / 0.7));
    }) : [];
    cam = mix(32, sent.right ? 64 : 0, easeBoth(span(t, 640, 1300)));
    // Whoever wins it takes the shift the other way, and only your scorers and
    // theirs finish. Your checkers and your grinders keep it down there.
    const goal = !sent.right || line.kind === 'scorers';
    const [shot, end] = sent.right ? [[181.4, 43.4], goal ? [190, 50.6] : [186, 46]] : [[21.6, 47.4], [10.2, 50.6]];
    if (sent.right) {
      trio = trio.map((p, j) => along(p, [[165, 31], [176, 42], [165, 68]][j], go));
      opp = opp.map((p, j) => along(p, [[179, 20], [177, 59], [181, 74]][j], easeBoth(span(t, 700, 1300))));
    } else {
      trio = trio.map((p, j) => along(p, [[52, 30], [46, 56], [54, 72]][j], go * (line.tired ? 0.45 : 0.75)));
      opp = opp.map((p, j) => along(p, [[34, 30], [27, 46], [36, 70]][j], go));
    }
    const lead = sent.right ? trio[1] : opp[1];
    const blade = [lead[0] + (sent.right ? 5.4 : -5.4), lead[1] + 1.4];
    puck = t > 1180 ? <MovingPuck from={shot} to={end} k={span(t, 1180, 1270)} r={2} /> : <Puck at={along([100, 50], blade, span(t, 520, 640))} r={2} />;
    if (goal) {
      const k = span(t, 1260, PLAY + 60);
      const pulled = easeOut(span(t, 1180, 1290));
      give = sent.right ? [0, netGive(k)] : [netGive(k), 0];
      beaten = sent.right ? [0, pulled] : [pulled, 0];
      burst = <Burst at={sent.right ? [190, 50] : [11, 50]} k={k} />;
    }
  }
  const good = marks.filter(Boolean).length;
  const won = good >= 2;

  return (
    <Stage
      above={<div className="hi-theirs"><svg viewBox="-6.2 -6.2 12.4 12.4" aria-hidden="true"><Skater at={[0, 0]} kind={r.theirs} of={theirs} /></svg><span><b>{title(LINES[r.theirs].theirs)}</b>{JOB[r.theirs]}, over the boards</span></div>}
      hud={<Hud left={<Pips label="Matchups won" filled={good} total={rounds.length} marks={marks} />}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      caption={sent ? (sent.right ? 'The right line for it.' : `${LINES[r.answer].yours} was the call.`) : 'Pick the line that goes over the boards.'}>
      
      <div className="hi-over">
        <BenchRink cam={cam} now={now} benches={false} gate={[74, 91]} open={!!line} give={give} beaten={beaten}
                   say={sent && !done ? { good: sent.right, text: sent.right ? 'GOOD MATCH' : line ? 'MISMATCH' : 'NOBODY WENT' } : null}>
          {trio.map((at, j) => <Skater key={j} at={at} kind={line.kind} of={mine} tired={line.tired} />)}
          {opp.map((at, j) => <Skater key={j} at={at} kind={r.theirs} of={theirs} />)}
          {puck || <Puck at={[100, 50]} r={2} />}
          {burst}
        </BenchRink>
        <Verdict show={done} won={won} word={won ? 'OUTCOACHED THEM' : 'OUTMATCHED'} detail={`${good} of ${rounds.length} matchups right`} after={PLAY} />
      </div>
      <div className="hi-cards">
        {r.yours.map((y, i) => {
          const gone = sent?.i === i;
          const frame = !sent ? '' : y.kind === r.answer ? 'right' : gone ? 'wrong' : 'spent';
          return (
            <Press key={y.kind} onPress={() => choose(i)} disabled={!!sent}
                    aria-label={`${LINES[y.kind].yours}, ${JOB[y.kind].toLowerCase()}, ${y.tired ? 'just came off' : 'fresh legs'}`}
                    className={`hi-card ${frame}`}>
              <svg viewBox="0 0 90 58" className="block w-full" aria-hidden="true">
                <rect width="90" height="58" fill="#1b2536" />
                <rect width="90" height="16" fill="#1b2a44" />
                <rect y="15" width="90" height="2.4" fill="#d9a520" />
                {[0, 2, 1].map(j => {
                  const k = gone ? span(t, j * 70, 330 + j * 70) : 0;
                  if (k >= 1) return null;
                  const breath = still ? 0 : Math.sin(now / (y.tired ? 150 : 420) + j * 2 + i) * (y.tired ? 1 : 0.4);
                  return <Back key={j} of={mine} at={[17 + j * 28, 43 + (y.tired ? 4.5 : 0) + breath - 62 * easeOut(k)]} scale={1 - 0.25 * k} tired={y.tired} number={NUMBERS[y.kind][j]} />;
                })}
                <rect y="52" width="90" height="6" fill="#243044" />
                <rect y="52" width="90" height="1" fill="#52627c" />
              </svg>
              <span className="hi-cardline"><Badge kind={y.kind} fill="currentColor" className="hi-badge" /><b>{JOB[y.kind]}</b><Cap k={String(i + 1)} /></span>
              <span className="hi-legs"><i className={y.tired ? 'bad' : ''} />{y.tired ? 'Just came off' : 'Fresh legs'}</span>
            </Press>
          );
        })}
      </div>
    </Stage>
  );
}
