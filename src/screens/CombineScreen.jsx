import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppContext } from '../AppContext';
import { projectDraftPick } from '../utils/draftScouting';
import { isPress } from '../utils/a11y';
import { CHOICE_ROW, TITLE_LG } from '../utils/ui';
import { isDefence } from '../utils/production';

const SCOUTS = [
  { name: "Old-School GM", trait: "GRIT", color: "text-[#ef4444]", bg: "bg-[#ef4444]/10", border: "border-[#ef4444]/30", desc: "Values toughness, physical play, and hard-nosed traditional hockey." },
  { name: "Player's Coach", trait: "TEAM", color: "text-[#3b82f6]", bg: "bg-[#3b82f6]/10", border: "border-[#3b82f6]/30", desc: "Values chemistry, system buy-in, and locker-room leadership." },
  { name: "Desperate Franchise", trait: "STAR", color: "text-[#c084fc]", bg: "bg-[#c084fc]/10", border: "border-[#c084fc]/30", desc: "Values swagger, highlight reel plays, and immediate game-breaking impact." }
];

// ==========================================
// POSITION-SPECIFIC INTERVIEW QUESTIONS
// ==========================================
const POSITION_QUESTIONS = {
  F: [
    {
      text: "You're down by 1 goal with 30 seconds left in a playoff game. What's your primary focus when you step on the ice?",
      answers: [
        { text: "Dump it in, lay a massive hit, and set a physical tone.", trait: "GRIT" },
        { text: "Stick to the system and cycle the puck to find the open man.", trait: "TEAM" },
        { text: "Demand the puck. I want it on my stick when the game is on the line.", trait: "STAR" }
      ]
    },
    {
      text: "Every forward has defensive flaws. How do you handle being benched for a missed backcheck?",
      answers: [
        { text: "Take it on the chin, go block a shot on my next shift, and earn my ice time back.", trait: "GRIT" },
        { text: "Ask the assistant coach for video breakdown so I don't make the same mistake twice.", trait: "TEAM" },
        { text: "I don't focus on the benching. I just go out and score on my next shift.", trait: "STAR" }
      ]
    }
  ],
  D: [
    {
      text: "An opposing power forward is driving hard down your wing on a 1-on-1. How do you defend it?",
      answers: [
        { text: "Step up at the blue line and put him through the glass.", trait: "GRIT" },
        { text: "Maintain strict gap control and force him wide into my partner's coverage.", trait: "TEAM" },
        { text: "Poke the puck free and immediately start a 2-on-1 rush the other way.", trait: "STAR" }
      ]
    },
    {
      text: "You're logging 25+ minutes a night and your partner makes a costly giveaway. How do you react?",
      answers: [
        { text: "Grind it out and cover for him. Defensemen protect each other.", trait: "GRIT" },
        { text: "Tap his pads on the bench and tell him we get the next one back.", trait: "TEAM" },
        { text: "Take over the next shift myself and carry the puck out of our zone.", trait: "STAR" }
      ]
    }
  ],
  G: [
    {
      text: "You just allowed a soft goal from center ice in front of 20,000 hostile fans. How do you recover?",
      answers: [
        { text: "Battle harder in the crease. Make the next save as painful for them as possible.", trait: "GRIT" },
        { text: "Reset my breathing, trust my technical routine, and focus on the next shot.", trait: "TEAM" },
        { text: "Wave it off. I know I'm the best player on this ice.", trait: "STAR" }
      ]
    },
    {
      text: "Our analytics team wants you to tweak your butterfly stance to match our tracking data. Are you receptive?",
      answers: [
        { text: "I'll do whatever dirty work is necessary to stop pucks.", trait: "GRIT" },
        { text: "Whatever the coaching staff needs from me, I'm 100% bought in.", trait: "TEAM" },
        { text: "I'll listen, but my natural instincts got me drafted for a reason.", trait: "STAR" }
      ]
    }
  ]
};

// Helper to keep Math.random() strictly outside the React component scope
const getRandomTarget = (exclude = -1) => {
  const possibleTargets = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(n => n !== exclude);
  return possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
};

// The combine's shared furniture, laid out the way a minigame brief is: a
// kicker, a white title, a line of explanation, one green button.
const PANEL = 'game-panel p-6 sm:p-10 mt-2 flex flex-col items-center text-center';
const PLAY_BTN = 'mx-auto rounded-xl border-2 border-[rgba(255,255,255,0.16)] bg-[#101319] text-white font-black sports-font uppercase tracking-[0.16em] transition-colors cursor-pointer select-none hover:border-[#3F6CF5]/70 active:bg-[#3F6CF5]/15 active:border-[#3F6CF5]';
const START_BTN = 'btn-primary py-4 px-10 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-[0.18em]';

const Readout = ({ items }) => (
  <div className="flex justify-center gap-10 mb-6">
    {items.map(([label, value]) => (
      <div key={label} className="flex flex-col items-center">
        <span className="number-font font-black text-white tabular-nums leading-none text-3xl sm:text-4xl">{value}</span>
        <span className="mt-1.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#8c96a8]">{label}</span>
      </div>
    ))}
  </div>
);

// The clock for the two timed tests. It counted down in whole seconds as one
// more number beside the score, so nothing told you the test had started, how
// much of it was left, or that it was nearly over. Now it's tenths of a second
// over a bar that drains, and both turn red for the last two seconds, the same
// as the shot clock in the minigames. The count sits beside it.
const TICK_MS = 100;
// THE BIKE.
//
// The NHL combine's VO2 max test is ridden on a stationary bike, and the game
// showed nothing but a button. This draws the bike side-on, with the crank and
// the flywheel turning a little with every press, so mashing the button reads
// as pedalling. Nothing here changes the scoring.
const ExerciseBike = ({ strokes = 0, active = false }) => {
  const crank = strokes * 40;
  const wheel = strokes * 95;
  // A plain angle around a fixed point. Written as the SVG attribute
  // rotate(a x y), some browsers blended it as a turn plus a slide and the
  // parts swung about the corner of the picture between presses.
  const turn = (deg, x, y) => ({
    transform: `rotate(${deg}deg)`, transformOrigin: `${x}px ${y}px`, transformBox: 'view-box',
    transition: 'transform 140ms ease-out'
  });
  const ink = 'rgba(255,255,255,0.78)';
  const dim = 'rgba(255,255,255,0.28)';
  return (
    <svg viewBox="0 0 220 150" className="w-full max-w-[260px] mx-auto mb-5" aria-hidden="true">
      {/* floor */}
      <line x1="12" y1="138" x2="208" y2="138" stroke={dim} strokeWidth="2" strokeLinecap="round" />
      {/* base feet */}
      <line x1="30" y1="136" x2="78" y2="136" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      <line x1="138" y1="136" x2="192" y2="136" stroke={ink} strokeWidth="6" strokeLinecap="round" />
      {/* frame: rear post to seat, down tube to crank, front fork to the bars */}
      <path d="M54 136 L74 62" stroke={ink} strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M74 62 L112 104" stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M160 136 L150 52" stroke={ink} strokeWidth="6" strokeLinecap="round" fill="none" />
      <path d="M112 104 L156 100" stroke={ink} strokeWidth="5" strokeLinecap="round" fill="none" />
      {/* seat and handlebars */}
      <path d="M58 58 L90 58" stroke={ink} strokeWidth="7" strokeLinecap="round" />
      <path d="M150 52 L176 44 L182 52" stroke={ink} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {/* console on the bars, lit while the test runs */}
      <rect x="138" y="36" width="20" height="12" rx="2" fill={active ? '#22E748' : '#1f2734'} opacity={active ? 0.85 : 1} />
      {/* flywheel */}
      <g style={turn(wheel, 160, 104)}>
        <circle cx="160" cy="104" r="26" fill="#101319" stroke={ink} strokeWidth="5" />
        <line x1="160" y1="80" x2="160" y2="128" stroke={dim} strokeWidth="3" />
        <line x1="136" y1="104" x2="184" y2="104" stroke={dim} strokeWidth="3" />
      </g>
      <circle cx="160" cy="104" r="5" fill={ink} />
      {/* chain from crank to flywheel */}
      <path d="M112 96 L158 80 M112 112 L158 128" stroke={dim} strokeWidth="2" />
      {/* crank and pedals */}
      <g style={turn(crank, 112, 104)}>
        <line x1="112" y1="104" x2="112" y2="82" stroke="#22E748" strokeWidth="5" strokeLinecap="round" />
        <line x1="112" y1="104" x2="112" y2="126" stroke="#22E748" strokeWidth="5" strokeLinecap="round" />
        <rect x="103" y="78" width="18" height="6" rx="2" fill="#22E748" />
        <rect x="103" y="124" width="18" height="6" rx="2" fill="#22E748" />
      </g>
      <circle cx="112" cy="104" r="8" fill="#101319" stroke={ink} strokeWidth="4" />
    </svg>
  );
};

const CombineClock = ({ msLeft, msTotal, countLabel, count }) => {
  const pct = Math.max(0, Math.min(100, (msLeft / msTotal) * 100));
  const urgent = msLeft <= 2000 && msLeft < msTotal;
  return (
    <div className="w-full max-w-sm mx-auto mb-7">
      <div className="flex items-end justify-between">
        <div className="flex flex-col items-start">
          <span className={`number-font font-black tabular-nums leading-none text-5xl sm:text-6xl transition-colors ${urgent ? 'text-[#ef4444]' : 'text-white'}`}>
            {(Math.max(0, msLeft) / 1000).toFixed(1)}
          </span>
          <span className="mt-1.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#8c96a8]">Seconds</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="number-font font-black tabular-nums leading-none text-5xl sm:text-6xl text-white">{count}</span>
          <span className="mt-1.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#8c96a8]">{countLabel}</span>
        </div>
      </div>
      <div className="mt-4 h-2.5 rounded-full bg-[rgba(255,255,255,0.08)] overflow-hidden">
        <div
          className={`h-full rounded-full transition-colors ${urgent ? 'bg-[#ef4444]' : 'bg-[#3F6CF5]'}`}
          style={{ width: `${pct}%`, transition: `width ${TICK_MS}ms linear` }}
        />
      </div>
    </div>
  );
};

// Three, two, one, in the space where the test is about to appear. Starting
// the clock the moment the button was pressed cost the first half second to
// moving a thumb from one button to another.
const LeadIn = ({ n, size = 'h-32' }) => (
  <div className={`${size} flex flex-col items-center justify-center select-none`} aria-live="assertive">
    <span key={n} className="pop-in number-font font-black text-white tabular-nums leading-none text-7xl sm:text-8xl">{n}</span>
    <span className="mt-2 text-[10px] sm:text-xs font-black uppercase tracking-[0.18em] text-[#8c96a8]">Get ready</span>
  </div>
);

const Row = ({ label, children }) => (
  <div className="flex justify-between items-baseline gap-4 py-3 border-t border-[rgba(255,255,255,0.06)] first:border-t-0">
    <span className="text-[10px] sm:text-xs font-black text-[#8c96a8] uppercase tracking-[0.18em] text-left">{label}</span>
    {children}
  </div>
);


export default function CombineScreen() {
  const { combinePhase, combineScore, handleDraftDay, player, setCombinePhase, setCombineScore,
    screenProgress, setScreenProgress } = useAppContext();

  // WHERE THE WEEK HAD GOT TO. The phase and the running score were already
  // saved; the test's result, the scout and the answer are saved with them
  // (see screenProgress in App). A reload after the test comes back with the
  // test done, rather than letting him take it again on top of the score it
  // already added. Tied to the draft year.
  const combineKey = `combine-${player.stats?.seasonsPlayed || 0}-${player.age || 0}`;
  const saved = screenProgress?.kind === 'combine' && screenProgress.key === combineKey ? screenProgress.data : null;
  const savedTest = saved?.test || null;

  const [interviewData, setInterviewData] = useState(saved?.interviewData || null);
  const [interviewResult, setInterviewResult] = useState(saved?.interviewResult || null);

  const posGroup = player.pos === 'G' ? 'G' : isDefence(player.pos) ? 'D' : 'F';
  // A summer at a combine-prep gym is worth a point on the test. See utils/staff.
  const prep = player.preDraft ? 1 : 0;

  // ==========================================
  // FORWARD STATE: Bench Press
  // ==========================================
  const [bpActive, setBpActive] = useState(false);
  const [bpDone, setBpDone] = useState(!!savedTest);
  const [bpReps, setBpReps] = useState(0);
  const [bpPos, setBpPos] = useState(5);
  const [bpFailed, setBpFailed] = useState(false);
  const [bpResult, setBpResult] = useState(savedTest);
  const dirRef = useRef(1);
  const speed = 1.5 + (bpReps * 0.8);

  useEffect(() => {
    if (bpActive && !bpFailed && !bpDone) {
      const interval = setInterval(() => {
        setBpPos(p => {
          let next = p + (speed * dirRef.current);
          if (next >= 95) { next = 95; dirRef.current = -1; }
          if (next <= 5) { next = 5; dirRef.current = 1; }
          return next;
        });
      }, 20); 
      return () => clearInterval(interval);
    }
  }, [bpActive, bpFailed, bpDone, speed]);

  const startBenchPress = () => {
    setBpActive(true); setBpReps(0); setBpPos(5); dirRef.current = 1; setBpFailed(false); setBpDone(false);
  };

  const handlePush = () => {
    if (!bpActive || bpFailed || bpDone) return;
    if (bpPos >= 40 && bpPos <= 60) {
      const newReps = bpReps + 1;
      if (newReps >= 5) finishBp(newReps, false);
      else setBpReps(newReps);
    } else {
      finishBp(bpReps, true);
    }
  };

  const finishBp = (finalReps, failed) => {
    setBpActive(false); setBpDone(true); setBpFailed(failed);
    let pts, msg;
    if (finalReps >= 5) { pts = 2; msg = "Elite strength! 5 perfect reps."; }
    else if (finalReps >= 3) { pts = 1; msg = "Solid showing. You have pro-level power."; }
    else if (finalReps >= 1) { pts = 0; msg = "Average strength. Nothing special."; }
    else { pts = -1; msg = "You completely missed the lift. An embarrassing showing."; }
    setCombineScore(s => s + pts + prep);
    setBpResult({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: finalReps, unit: 'REPS' });
  };

  // ==========================================
  // DEFENSE STATE: VO2 Max Button Mash
  // ==========================================
  const [vo2Active, setVo2Active] = useState(false);
  const [vo2Done, setVo2Done] = useState(!!savedTest);
  const [vo2Score, setVo2Score] = useState(0);
  const VO2_MS = 5000;
  const [vo2Ms, setVo2Ms] = useState(VO2_MS);
  const [vo2Lead, setVo2Lead] = useState(0);
  const [vo2Result, setVo2Result] = useState(savedTest);

  const finishVo2 = useCallback((score) => {
    setVo2Done(true);
    let pts, msg;
    if (score >= 23) { pts = 2; msg = "Elite endurance! You barely broke a sweat."; }
    else if (score >= 16) { pts = 1; msg = "Solid motor. You can handle top-four minutes."; }
    else if (score >= 10) { pts = 0; msg = "Average cardio. Better hit the bike this summer."; }
    else { pts = -1; msg = "You gassed out completely. Scouts are concerned."; }
    setCombineScore(s => s + pts + prep);
    setVo2Result({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: score, unit: 'PEDAL STROKES' });
  }, [setCombineScore, prep]);

  // EFFECT 1: Pure timer tick (uninterrupted by button mashing)
  useEffect(() => {
    let interval;
    if (vo2Active) {
      interval = setInterval(() => setVo2Ms(t => Math.max(0, t - TICK_MS)), TICK_MS);
    }
    return () => clearInterval(interval);
  }, [vo2Active]);

  // EFFECT 2: Check for game over
  useEffect(() => {
    if (vo2Active && vo2Ms <= 0) {
      setTimeout(() => {
        setVo2Active(false);
        finishVo2(vo2Score);
      }, 0);
    }
  }, [vo2Active, vo2Ms, vo2Score, finishVo2]);

  // The lead-in: 3, 2, 1, then the clock starts.
  useEffect(() => {
    if (vo2Lead <= 0) return undefined;
    const t = setTimeout(() => {
      if (vo2Lead === 1) { setVo2Lead(0); setVo2Active(true); }
      else setVo2Lead(vo2Lead - 1);
    }, 700);
    return () => clearTimeout(t);
  }, [vo2Lead]);

  const startVo2 = () => {
    setVo2Score(0); setVo2Ms(VO2_MS); setVo2Done(false); setVo2Lead(3);
  };

  // ==========================================
  // GOALIE STATE: Reaction Light Board
  // ==========================================
  const [rxActive, setRxActive] = useState(false);
  const [rxDone, setRxDone] = useState(!!savedTest);
  const [rxScore, setRxScore] = useState(0);
  const RX_MS = 10000;
  const [rxMs, setRxMs] = useState(RX_MS);
  const [rxLead, setRxLead] = useState(0);
  const [rxTarget, setRxTarget] = useState(-1);
  const [rxResult, setRxResult] = useState(savedTest);

  const finishRx = useCallback((score) => {
    setRxDone(true);
    let pts, msg;
    if (score >= 18) { pts = 2; msg = "Lightning reflexes. The scouts were all writing at once."; }
    else if (score >= 12) { pts = 1; msg = "Great quickness and eye tracking."; }
    else if (score >= 7) { pts = 0; msg = "Average reaction time for a prospect."; }
    else { pts = -1; msg = "Slow reads. The puck beats you cleanly."; }
    setCombineScore(s => s + pts + prep);
    setRxResult({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: score, unit: 'HITS' });
  }, [setCombineScore, prep]);

  // EFFECT 1: Pure timer tick (uninterrupted by target clicking)
  useEffect(() => {
    let interval;
    if (rxActive) {
      interval = setInterval(() => setRxMs(t => Math.max(0, t - TICK_MS)), TICK_MS);
    }
    return () => clearInterval(interval);
  }, [rxActive]);

  // EFFECT 2: Check for game over
  useEffect(() => {
    if (rxActive && rxMs <= 0) {
      setTimeout(() => {
        setRxActive(false);
        finishRx(rxScore);
      }, 0);
    }
  }, [rxActive, rxMs, rxScore, finishRx]);

  useEffect(() => {
    if (rxLead <= 0) return undefined;
    const t = setTimeout(() => {
      if (rxLead === 1) { setRxLead(0); setRxActive(true); setRxTarget(getRandomTarget()); }
      else setRxLead(rxLead - 1);
    }, 700);
    return () => clearTimeout(t);
  }, [rxLead]);

  const startRx = () => {
    setRxScore(0); setRxMs(RX_MS); setRxDone(false); setRxLead(3);
  };

  // The board by keyboard: the number keys 1 to 9 laid out like the grid, top
  // row first, so it can be played without a mouse or a finger. Held in a ref
  // so the listener always calls the current version of the tap.
  const rxTapRef = useRef(null);
  useEffect(() => {
    if (!rxActive) return undefined;
    const onKey = (e) => {
      if (e.repeat || !/^[1-9]$/.test(e.key)) return;
      e.preventDefault();
      rxTapRef.current?.(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [rxActive]);

  const handleRxTap = (idx) => {
    if (!rxActive) return;
    if (idx === rxTarget) {
      setRxScore(s => s + 1);
      setRxTarget(getRandomTarget(rxTarget));
    }
  };
  useEffect(() => { rxTapRef.current = handleRxTap; });

  // Position-aware interview initialization
  useEffect(() => {
     if (combinePhase === 2 && !interviewData) {
         const scout = SCOUTS[Math.floor(Math.random() * SCOUTS.length)];
         const questionPool = POSITION_QUESTIONS[posGroup] || POSITION_QUESTIONS.F;
         const q = questionPool[Math.floor(Math.random() * questionPool.length)];
         
         const shuffledAnswers = [...q.answers].sort(() => 0.5 - Math.random());
         setTimeout(() => {
             setInterviewData({ scout, question: q, answers: shuffledAnswers });
         }, 0);
     }
  }, [combinePhase, interviewData, posGroup]);

  // Answering goes straight to the verdict, which reports the fit in its own
  // breakdown.
  const handleAnswer = (ans) => {
     const isMatch = ans.trait === interviewData.scout.trait;
     setCombineScore(s => s + (isMatch ? 2 : -1));
     setInterviewResult({ answer: ans, isMatch });
     setCombinePhase(3);
  };

  const testName = posGroup === 'F' ? 'Bench press' : posGroup === 'D' ? 'VO2 max bike' : 'Reaction board';
  const testResult = posGroup === 'F' ? bpResult : posGroup === 'D' ? vo2Result : rxResult;
  const testDone = posGroup === 'F' ? bpDone : posGroup === 'D' ? vo2Done : rxDone;

  // Only a finished test is saved: one cut off halfway starts again, and its
  // points were never added.
  useEffect(() => {
    setScreenProgress({
      kind: 'combine', key: combineKey,
      data: { test: testDone ? testResult : null, interviewData, interviewResult }
    });
  }, [combineKey, testDone, testResult, interviewData, interviewResult, setScreenProgress]);
  const toneOf = (pts) => pts > 0 ? 'text-[#22E748]' : pts < 0 ? 'text-[#ef4444]' : 'text-slate-300';

  // The test ends on its own (the clock runs out, or the fifth rep or the
  // first miss), so the result stays up where the test was for a moment and
  // the interview follows by itself. That replaced a results screen with a
  // button on it, which had to sit out a cooldown so a mash didn't skip it.
  useEffect(() => {
    if (combinePhase !== 1 || !testDone) return undefined;
    const t = setTimeout(() => setCombinePhase(2), 1800);
    return () => clearTimeout(t);
  }, [combinePhase, testDone, setCombinePhase]);

  // THE MARQUEE AND THE THREE STEPS.
  //
  // Laid out the way the All-Star weekend is: one header with the week's three
  // steps under it and where he is in it lit up. The steps only say what each
  // part is; how each went is in the verdict.
  const steps = [
    { label: 'Testing', what: testName },
    { label: 'Interview', what: interviewData ? interviewData.scout.name : 'The GMs' },
    { label: 'Verdict', what: 'Draft stock' }
  ];
  const marquee = (
    <>
      <div className="mb-6 flex flex-col items-center">
        <span className="text-[11px] sm:text-xs font-black uppercase tracking-[0.22em] text-[#9FB4FF]">Buffalo, a month before the draft</span>
        <h2 className={`mt-2 ${TITLE_LG}`}>NHL Draft Combine</h2>
        <p className="mt-3 text-sm sm:text-base text-slate-300 max-w-xl" style={{ textWrap: 'balance' }}>
          Your last chance to impress the GMs before draft day. They test your body first, then sit you down to understand how you think.
        </p>
      </div>
      <ol className="w-full max-w-3xl grid grid-cols-3 gap-2 sm:gap-3 mb-7">
        {steps.map((st, i) => {
          const on = combinePhase === i + 1;
          return (
            <li key={st.label} aria-current={on ? 'step' : undefined}
                className={`rounded-xl border px-2 py-3 text-center transition-colors ${on
                  ? 'border-[#3F6CF5]/70 bg-[#3F6CF5]/[0.08]'
                  : 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12]'}`}>
              <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] ${on ? 'text-[#9FB4FF]' : 'text-[#8c96a8]'}`}>
                {st.label}
              </p>
              <p className={`mt-1 text-xs sm:text-sm font-black sports-font uppercase leading-tight ${on ? 'text-white' : 'text-slate-400'}`}>{st.what}</p>
            </li>
          );
        })}
      </ol>
    </>
  );

  // What the test area shows once the test is over, before the interview
  // takes its place.
  const testOver = testDone && testResult && (
    <div className="pop-in w-full max-w-md mx-auto rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0d1016] p-6" aria-live="polite">
      <div className="flex items-end justify-center gap-2">
        <span className="number-font font-black text-white tabular-nums leading-none text-5xl">{testResult.finalScore}</span>
        <span className="pb-1 text-xs font-black uppercase tracking-[0.18em] text-[#8c96a8]">{testResult.unit}</span>
      </div>
      <p className={`mt-3 text-sm sm:text-base font-black uppercase tracking-[0.12em] ${toneOf(testResult.pts)}`}>{testResult.msg}</p>
    </div>
  );

  const body = (() => {

          // STEP 1: PHYSICAL TESTING
          if (combinePhase === 1) {

             if (testDone) return testOver;

             // FORWARD: BENCH PRESS
             if (posGroup === 'F') {
               return (
                 <>
                   <p className="mb-6 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
                     Press <strong className="text-white">PUSH</strong> while the bar is inside the green band. Every rep is tougher than the last.
                   </p>
                   <Readout items={[['Reps', `${bpReps} / 5`]]} />
                   <div className="w-full max-w-md mx-auto h-10 bg-[#0d1016] rounded-full relative overflow-hidden border border-[rgba(255,255,255,0.1)] mb-8">
                      <div className="absolute top-0 bottom-0 left-[40%] right-[40%] bg-[#22E748]/25 border-l-2 border-r-2 border-[#22E748]"></div>
                      <div
                        className="absolute top-0 bottom-0 w-2 bg-white rounded-full"
                        style={{ left: `${bpPos}%`, transform: 'translateX(-50%)' }}
                      ></div>
                   </div>
                   {!bpActive ? (
                      <button onClick={startBenchPress} className={START_BTN}>Start the test</button>
                   ) : (
                      <button onClick={handlePush} className={`${PLAY_BTN} w-48 h-20 sm:w-56 text-3xl`}>Push</button>
                   )}
                 </>
               );
             }

             // DEFENSE: VO2 MAX
             if (posGroup === 'D') {
                return (
                  <>
                   <p className="mb-6 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
                     Press <strong className="text-white">PEDAL</strong> as fast as you can until the timer runs out.
                   </p>
                   <ExerciseBike strokes={vo2Score} active={vo2Active} />
                   <CombineClock msLeft={vo2Ms} msTotal={VO2_MS} countLabel="Pedal strokes" count={vo2Score} />
                   {vo2Lead > 0 ? (
                      <LeadIn n={vo2Lead} />
                   ) : !vo2Active ? (
                      <button onClick={startVo2} className={START_BTN}>Start the test</button>
                   ) : (
                      <button onClick={() => setVo2Score(s => s + 1)} className={`${PLAY_BTN} w-48 h-32 sm:w-56 text-4xl active:scale-95`}>Pedal</button>
                   )}
                 </>
                );
             }

             // GOALIE: REACTION BOARD
             return (
               <>
                <p className="mb-6 text-sm sm:text-base text-slate-300 max-w-lg leading-relaxed">
                  Tap each square as it lights up, before the time runs out. On a keyboard, the keys 1 to 9 match the grid, top row first.
                </p>
                <CombineClock msLeft={rxMs} msTotal={RX_MS} countLabel="Hits" count={rxScore} />
                {rxLead > 0 ? (
                   <LeadIn n={rxLead} size="h-64 sm:h-80" />
                ) : !rxActive ? (
                   <button onClick={startRx} className={START_BTN}>Start the test</button>
                ) : (
                   <div className="grid grid-cols-3 gap-2 sm:gap-3 w-64 h-64 sm:w-80 sm:h-80 mx-auto select-none">
                     {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(idx => (
                       <button
                         key={idx}
                         onPointerDown={() => handleRxTap(idx)}
                         onKeyDown={e => { if (isPress(e)) handleRxTap(idx); }}
                         aria-label={`Square ${idx + 1}${idx === rxTarget ? ', lit' : ''}`}
                         className={`rounded-lg transition-colors duration-75 border ${idx === rxTarget ? 'bg-[#22E748] border-[#22E748] cursor-pointer' : 'bg-[#101319] border-[rgba(255,255,255,0.08)] cursor-default'}`}
                       ></button>
                     ))}
                   </div>
                )}
              </>
             );
          }

          // STEP 2: THE INTERVIEW
          if (combinePhase === 2 && interviewData) {
             return (
               <div className="w-full max-w-xl flex flex-col items-center animate-fade-in">
                 <div className="w-full bg-[#0d1016] border border-[rgba(255,255,255,0.08)] p-5 rounded-xl text-left">
                    <p className="text-[10px] font-black text-[#8c96a8] uppercase tracking-[0.18em] mb-1.5">Interviewing with</p>
                    <h3 className={`text-lg sm:text-xl font-black uppercase sports-font ${interviewData.scout.color} mb-1`}>{interviewData.scout.name}</h3>
                    <p className="text-xs sm:text-sm text-slate-400">{interviewData.scout.desc}</p>
                 </div>
                 <p className="mt-6 mb-6 w-full text-lg sm:text-xl text-white leading-relaxed">"{interviewData.question.text}"</p>
                 <div className="flex flex-col gap-3 w-full">
                   {interviewData.answers.map((ans, idx) => (
                     <button key={idx} onClick={() => handleAnswer(ans)} className={CHOICE_ROW}>
                       <span className="text-sm sm:text-base text-slate-200">"{ans.text}"</span>
                     </button>
                   ))}
                 </div>
               </div>
             );
          }

          // STEP 3: THE VERDICT
          if (combinePhase === 3) {
             // The combine feeds the scouting file at its full -4..+8
             // resolution, and the projection below is the real one: the same
             // call the draft itself makes.
             let verdict, boostColor;
             if (combineScore >= 6) { verdict = "You were the best player at the Combine. TV analysts say teams are considering trading up for you."; boostColor = "text-[#22E748]"; }
             else if (combineScore >= 3) { verdict = "An excellent week. Scouts are moving you up their boards."; boostColor = "text-[#22E748]"; }
             else if (combineScore >= 1) { verdict = "A solid Combine showing. You helped your draft stock."; boostColor = "text-[#22E748]"; }
             else if (combineScore === 0) { verdict = "Average showing. Your on-ice tape will have to do the talking."; boostColor = "text-slate-300"; }
             else if (combineScore >= -2) { verdict = "A poor week in testing. Some clubs have cooled on you."; boostColor = "text-[#F59E0B]"; }
             else { verdict = "A disastrous Combine. You fell down multiple draft boards."; boostColor = "text-[#ef4444]"; }

             // Where this leaves you, against where an average week would have.
             const projected = projectDraftPick(player, combineScore, false);
             const neutral = projectDraftPick(player, 0, false);
             const moved = neutral.pick - projected.pick;

             return (
               <div className="w-full max-w-xl flex flex-col items-center animate-fade-in">
                 <p className="text-base sm:text-lg text-slate-300 leading-relaxed">{verdict}</p>
                 <div className="mt-6 w-full bg-[#0d1016] border border-[rgba(255,255,255,0.08)] rounded-xl px-5 py-2">
                    {testResult && (
                      <Row label={testName}>
                        <span className={`number-font text-xl sm:text-2xl font-black ${toneOf(testResult.pts)}`}>{testResult.finalScore} {testResult.unit.toLowerCase()}</span>
                      </Row>
                    )}
                    {interviewResult && interviewData && (
                      <Row label={interviewData.scout.name}>
                        <span className={`number-font text-xl sm:text-2xl font-black ${interviewResult.isMatch ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
                          {interviewResult.isMatch ? 'Good fit' : 'Bad fit'}
                        </span>
                      </Row>
                    )}
                    {/* "Up 29" didn't say up from what. It's the number of draft
                        spots this week moved him against an average combine,
                        so it says that, and where an average combine would
                        have left him. */}
                    <Row label="Draft stock">
                      <span className="flex flex-col items-end text-right">
                        <span className={`number-font text-xl sm:text-2xl font-black ${boostColor}`}>
                          {moved > 0 ? `${moved} ${moved === 1 ? 'spot' : 'spots'} higher`
                            : moved < 0 ? `${-moved} ${moved === -1 ? 'spot' : 'spots'} lower`
                              : 'No change'}
                        </span>
                        <span className="mt-0.5 text-[11px] sm:text-xs font-semibold text-[#8c96a8]">
                          {moved === 0
                            ? 'vs. an average Combine'
                            : neutral.pick > 224
                              ? 'An average Combine would have left you undrafted'
                              : `An average Combine would have left you at #${neutral.pick}`}
                        </span>
                      </span>
                    </Row>
                    <Row label="Projected pick">
                      <span className="number-font text-xl sm:text-2xl font-black text-white">{projected.pick > 224 ? 'Undrafted' : `Round ${projected.round}, #${projected.pick}`}</span>
                    </Row>
                 </div>
                 <button
                   onClick={() => {
                     setScreenProgress(null);
                     handleDraftDay(combineScore);
                     setCombinePhase(1);
                     setCombineScore(0);
                   }}
                   className={`mt-7 ${START_BTN}`}
                 >
                   On to the Draft
                 </button>
               </div>
             );
          }

          return null;
  })();

  return (
    <div className={PANEL}>
      {marquee}
      {body}
    </div>
  );
}