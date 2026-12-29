import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppContext } from '../AppContext';
import bench from '../art/bench.svg?raw';
import bike from '../art/bike.svg?raw';
import { projectDraftPick } from '../utils/draftScouting';
import { isPress } from '../utils/a11y';
import { calm } from '../utils/play';
import { isDefence } from '../utils/production';
import { Arrow, Art, Choice, Choices, Go, Lead, Onward, Page, Split, Stat, Steps, Title, Verdict } from '../home/kit';
import { BLUE } from '../home/look';
import { say } from '../home/words';
import { useSlide } from '../home/turn';

const SCOUTS = [
  { name: 'Old-School GM', trait: 'GRIT', wants: 'toughness', desc: 'Values toughness, physical play, and hard-nosed traditional hockey.' },
  { name: "Player's Coach", trait: 'TEAM', wants: 'a team player', desc: 'Values chemistry, system buy-in, and locker-room leadership.' },
  { name: 'Desperate Franchise', trait: 'STAR', wants: 'a star', desc: 'Values swagger, highlight-reel plays, and an impact right away.' }
];

// ==========================================
// POSITION-SPECIFIC INTERVIEW QUESTIONS
// ==========================================
const POSITION_QUESTIONS = {
  F: [
    {
      text: "You're down by 1 goal with 30 seconds left in a playoff game. What's your primary focus when you step on the ice?",
      answers: [
        { about: "the big hit", text: "Dump it in, lay a massive hit, and set a physical tone.", trait: "GRIT" },
        { about: "the system", text: "Stick to the system and cycle the puck to find the open man.", trait: "TEAM" },
        { about: "wanting the puck", text: "Demand the puck. I want it on my stick when the game is on the line.", trait: "STAR" }
      ]
    },
    {
      text: "Every forward has defensive flaws. How do you handle being benched for a missed backcheck?",
      answers: [
        { about: "blocking a shot", text: "Take it on the chin, go block a shot on my next shift, and earn my ice time back.", trait: "GRIT" },
        { about: "watching the video", text: "Ask the assistant coach for video breakdown so I don't make the same mistake twice.", trait: "TEAM" },
        { about: "scoring on the next shift", text: "I don't focus on the benching. I just go out and score on my next shift.", trait: "STAR" }
      ]
    }
  ],
  D: [
    {
      text: "An opposing power forward is driving hard down your wing on a 1-on-1. How do you defend it?",
      answers: [
        { about: "putting him through the glass", text: "Step up at the blue line and put him through the glass.", trait: "GRIT" },
        { about: "gap control", text: "Maintain strict gap control and force him wide into my partner's coverage.", trait: "TEAM" },
        { about: "the rush", text: "Poke the puck free and immediately start a 2-on-1 rush the other way.", trait: "STAR" }
      ]
    },
    {
      text: "You're logging 25+ minutes a night and your partner makes a costly giveaway. How do you react?",
      answers: [
        { about: "covering for your partner", text: "Grind it out and cover for him. Defencemen protect each other.", trait: "GRIT" },
        { about: "picking your partner up", text: "Tap his pads on the bench and tell him we get the next one back.", trait: "TEAM" },
        { about: "taking over", text: "Take over the next shift myself and carry the puck out of our zone.", trait: "STAR" }
      ]
    }
  ],
  G: [
    {
      text: "You just allowed a soft goal from centre ice in front of 20,000 hostile fans. How do you recover?",
      answers: [
        { about: "battling in the crease", text: "Battle harder in the crease. Make the next save as painful for them as possible.", trait: "GRIT" },
        { about: "your routine", text: "Reset my breathing, trust my technical routine, and focus on the next shot.", trait: "TEAM" },
        { about: "being the best player out there", text: "Wave it off. I know I'm the best player on this ice.", trait: "STAR" }
      ]
    },
    {
      text: "Our analytics team wants you to tweak your butterfly stance to match our tracking data. Are you receptive?",
      answers: [
        { about: "doing the dirty work", text: "I'll do whatever dirty work is necessary to stop pucks.", trait: "GRIT" },
        { about: "buying in", text: "Whatever the coaching staff needs from me, I'm all in.", trait: "TEAM" },
        { about: "your instincts", text: "I'll listen, but my natural instincts got me drafted for a reason.", trait: "STAR" }
      ]
    }
  ]
};

// Helper to keep Math.random() strictly outside the React component scope
const getRandomTarget = (exclude = -1) => {
  const possibleTargets = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter(n => n !== exclude);
  return possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
};

// The clocks count in tenths, over a bar that drains.
const TICK_MS = 100;
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];

const Clock = ({ ms, total, count, label }) => (
  <div>
    <div className="flex items-end justify-between">
      <Stat v={(Math.max(0, ms) / 1000).toFixed(1)} l="Seconds" size={`text-[56px] web:text-[92px] ${ms <= 2000 && ms < total ? 'text-bad' : ''}`} small="text-[15px] web:text-[19px]" />
      <Stat v={count} l={label} size="text-[56px] web:text-[92px]" small="text-[15px] web:text-[19px]" className="text-right" />
    </div>
    <div className="mt-3 web:mt-5 h-[18px] web:h-[26px] bg-[#C3CED9]"><div className="h-full bg-picked" style={{ width: `${Math.max(0, (ms / total) * 100)}%`, transition: `width ${TICK_MS}ms linear` }} /></div>
  </div>
);
// His projected pick, counted from where he was to where the week put him.
const ON_THE_WAY = 700;
function Moving({ from, to, children }) {
  const [at, setAt] = useState(() => (calm() ? to : from));
  useEffect(() => {
    if (from === to || calm()) return undefined;
    // Every pick on the way, or twenty-four of them where he moved further than that.
    const steps = Math.min(24, Math.abs(to - from)), each = Math.min(260, 1500 / steps);
    let n = 0, tick;
    const wait = setTimeout(() => {
      tick = setInterval(() => { n += 1; setAt(Math.round(from + (to - from) * n / steps)); if (n >= steps) clearInterval(tick); }, each);
    }, ON_THE_WAY);
    return () => { clearTimeout(wait); clearInterval(tick); };
  }, [from, to]);
  const way = at === from ? 0 : Math.sign(from - to);
  return <b className={`wide block text-[72px] web:text-[118px] leading-[.85] overflow-hidden transition-colors ${way > 0 ? 'text-good' : way < 0 ? 'text-bad' : ''}`}><span className="sr-only">{children(to)}</span><span key={at} aria-hidden="true" className={way ? 'pick-step block' : 'block'} style={{ '--way': `${way * 45}%` }}>{children(at)}</span></b>;
}

const BIG = 'press wide w-full min-h-[150px] web:min-h-[190px] !text-center text-[40px] web:text-[64px] leading-none select-none touch-manipulation';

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
  useSlide(combinePhase === 2 && !interviewData ? 1 : combinePhase);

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
    setBpResult({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: finalReps, unit: 'reps' });
  };

  // ==========================================
  // DEFENSE STATE: VO2 Max Button Mash
  // ==========================================
  const [vo2Active, setVo2Active] = useState(false);
  const [vo2Done, setVo2Done] = useState(!!savedTest);
  const [vo2Score, setVo2Score] = useState(0);
  const VO2_MS = 5000;
  const [vo2Ms, setVo2Ms] = useState(VO2_MS);
  const [vo2Result, setVo2Result] = useState(savedTest);

  const finishVo2 = useCallback((score) => {
    setVo2Done(true);
    let pts, msg;
    if (score >= 23) { pts = 2; msg = "Elite endurance! You barely broke a sweat."; }
    else if (score >= 16) { pts = 1; msg = "Solid motor. You can handle top-four minutes."; }
    else if (score >= 10) { pts = 0; msg = "Average cardio. Better hit the bike this summer."; }
    else { pts = -1; msg = "You gassed out completely. Scouts are concerned."; }
    setCombineScore(s => s + pts + prep);
    setVo2Result({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: score, unit: 'strokes' });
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

  const startVo2 = () => {
    setVo2Score(1); setVo2Ms(VO2_MS); setVo2Done(false); setVo2Active(true);
  };

  // ==========================================
  // GOALIE STATE: Reaction Light Board
  // ==========================================
  const [rxActive, setRxActive] = useState(false);
  const [rxDone, setRxDone] = useState(!!savedTest);
  const [rxScore, setRxScore] = useState(0);
  const RX_MS = 10000;
  const [rxMs, setRxMs] = useState(RX_MS);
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
    setRxResult({ pts: pts + prep, msg: prep ? `${msg} The summer at the prep gym showed.` : msg, finalScore: score, unit: 'hits' });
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

  const startRx = () => {
    setRxScore(0); setRxMs(RX_MS); setRxDone(false); setRxTarget(getRandomTarget(4)); setRxActive(true);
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

  const testName = posGroup === 'F' ? 'Bench Press' : posGroup === 'D' ? 'VO2 Max Bike' : 'Reaction Board';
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

  // The test ends on its own (the clock runs out, or the fifth rep or the
  // first miss), so the result stays up where the test was for a moment and
  // the interview follows by itself. That replaced a results screen with a
  // button on it, which had to sit out a cooldown so a mash didn't skip it.
  useEffect(() => {
    if (combinePhase !== 1 || !testDone) return undefined;
    const t = setTimeout(() => setCombinePhase(2), 1800);
    return () => clearTimeout(t);
  }, [combinePhase, testDone, setCombinePhase]);

  const steps = [
    { name: 'Testing', sub: testDone && testResult ? `${testResult.finalScore} ${testResult.unit.replace(/^./, c => c.toUpperCase())}` : testName },
    { name: 'Interview', sub: interviewResult ? (interviewResult.isMatch ? 'Good Fit' : 'Bad Fit') : interviewData ? interviewData.scout.name : 'The GMs' },
    { name: 'Verdict', sub: 'Draft Stock' }
  ];
  const top = <Steps steps={steps} at={combinePhase - 1} />;

  // The test ends on its own, so how it went stays up where the test was for a moment.
  const testOver = testDone && testResult && (
    <div role="status" className="mt-5 web:mt-7 px-5 py-6 web:px-9 web:py-9 text-white" style={{ background: testResult.pts > 0 ? '#0A7A3D' : testResult.pts < 0 ? '#C2122B' : '#46505C' }}>
      <b className="wide block text-[52px] web:text-[84px] leading-none">{testResult.finalScore} <span className="text-[26px] web:text-[40px]">{testResult.unit}</span></b>
      <p className="mt-2 text-[18px] web:text-[22px] leading-[1.35] font-semibold">{say(testResult.msg)}</p>
    </div>
  );

  if (combinePhase === 1) {
    const how = { F: 'Press Push while the bar is in the green.', D: 'Press Pedal as fast as you can for five seconds. The scouts want to see at least 16 strokes.', G: <><span className="web:hidden">Tap</span><span className="max-web:hidden">Click</span> each square as it lights up. You have ten seconds. The scouts want to see you get at least 12.<span className="max-web:hidden"> The keys 1 to 9 match the board, top row first.</span></> }[posGroup];
    const turns = vo2Score;
    return (
      <Page alone>
        {top}
        <Split look={BLUE} story={(
          <>
            <Title size={64} phone={38}>The Combine</Title>
            <Lead>Buffalo, a month before the draft. They test your body first, then sit you down to see how you think.</Lead>
            {posGroup === 'D' && <Art svg={bike} className="mx-auto mt-4 web:mt-9 w-[190px] h-[168px] web:w-[360px] web:h-[318px]" style={{ '--crank': `${turns * -180}deg`, '--level': `${turns * 180}deg`, '--wheel': `${turns * -300}deg` }} />}
            {posGroup === 'F' && <Art svg={bench} className="mx-auto mt-4 web:mt-9 w-[230px] h-[172px] web:w-[440px] web:h-[328px]" style={bpDone ? { '--y': bpFailed ? '108px' : '72px', '--tilt': bpFailed ? '3deg' : '0deg', '--ease': '500ms' } : bpActive ? { '--y': `${94 - bpPos * 0.5}px` } : undefined} />}
          </>
        )}>
          <h2 className="head text-[24px] web:text-[32px] leading-[1.1]">{testName}</h2>
          <p className="mt-1.5 web:mt-2.5 text-[17px] web:text-[20px] leading-[1.4] font-medium">{how}</p>
          {testOver || (posGroup === 'F' ? (
            <>
              <Stat v={`${bpReps} / 5`} l="Reps" className="mt-3 web:mt-5" size="text-[56px] web:text-[92px]" small="text-[15px] web:text-[19px]" />
              <div className="relative mt-3 web:mt-5 h-11 web:h-[60px] bg-[#C3CED9]" aria-hidden="true">
                <div className="absolute inset-y-0 left-[40%] right-[40%] bg-good" />
                <div className="absolute inset-y-0 w-3 -ml-1.5 bg-ink shadow-[0_0_0_3px_#fff]" style={{ left: `${bpPos}%` }} />
              </div>
              <p className="my-3 web:my-4 text-[16px] web:text-[18px] font-semibold">Every rep is tougher than the last.</p>
              <button type="button" data-play onClick={bpActive ? handlePush : startBenchPress} className={BIG}>{bpActive ? 'Push' : 'Start'}</button>
            </>
          ) : posGroup === 'D' ? (
            <div className="mt-3 web:mt-7">
              <Clock ms={vo2Ms} total={VO2_MS} count={vo2Score} label="Pedal Strokes" />
              <button type="button" data-play onClick={() => (vo2Active ? setVo2Score(s => s + 1) : startVo2())} className={`${BIG} mt-4 web:mt-5`}>Pedal</button>
            </div>
          ) : (
            <div className="mt-3 web:mt-5">
              <Clock ms={rxMs} total={RX_MS} count={rxScore} label="Hits" />
              <div className="relative mt-4 web:mt-6 mx-auto grid grid-cols-3 gap-2 w-full max-w-[330px] web:max-w-[400px] aspect-square select-none touch-manipulation">
                {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(idx => (
                  <button key={idx} type="button" disabled={!rxActive} onPointerDown={() => handleRxTap(idx)} onKeyDown={e => { if (isPress(e)) handleRxTap(idx); }}
                          aria-label={`Square ${idx + 1}${rxActive && idx === rxTarget ? ', lit' : ''}`} className={rxActive && idx === rxTarget ? 'bg-picked cursor-pointer' : 'bg-ink'} />
                ))}
                {!rxActive && <button type="button" data-play onClick={startRx} className="press wide absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 border-4 border-white !text-center w-[52%] h-[25%] text-[26px] web:text-[34px] leading-none">Start</button>}
              </div>
            </div>
          ))}
        </Split>
      </Page>
    );
  }

  if (combinePhase === 2 && interviewData) return (
    <Page alone>
      {top}
      <Split look={BLUE} story={(
        <>
          <p className="head text-[17px] web:text-[20px] leading-[1.2] mb-2">Across the Table</p>
          <Title size={62} phone={36}>{`The ${interviewData.scout.name}`}</Title>
          <Lead>{interviewData.scout.desc}</Lead>
        </>
      )}>
        <p className="head mb-4 web:mb-7 text-[22px] web:text-[32px] leading-[1.16]">{say(`"${interviewData.question.text}"`)}</p>
        <Choices>{interviewData.answers.map(ans => <Choice key={ans.text} className="[&_span]:!font-semibold" title={null} line={ans.text} onClick={() => handleAnswer(ans)} />)}</Choices>
      </Split>
    </Page>
  );

  if (combinePhase !== 3) return null;

  // The combine feeds the scouting file at its full -4..+8 resolution, and the
  // projection below is the real one: the same call the draft itself makes,
  // against where an average week would have left him.
  const verdict = combineScore > 0 && projectDraftPick(player, combineScore, false).pick === projectDraftPick(player, 0, false).pick ? 'A good week. You were already where the scouts had you, and you gave nobody a reason to move you.'
    : combineScore < 0 && projectDraftPick(player, combineScore, false).pick === projectDraftPick(player, 0, false).pick ? 'A poor week, but the scouts have watched you all year, and it didn’t move you on their boards.'
    : combineScore >= 6 ? 'You were the best player at the combine. TV analysts say teams are considering trading up for you.'
    : combineScore >= 3 ? 'An excellent week. Scouts are moving you up their boards.'
      : combineScore >= 1 ? 'A solid showing. You helped your draft stock.'
        : combineScore === 0 ? 'An average showing. Your on-ice tape will have to do the talking.'
          : combineScore >= -2 ? 'A poor week in testing. Some clubs have cooled on you.' : 'A disastrous week. You fell down draft boards all over the league.';
  const projected = projectDraftPick(player, combineScore, false), before = projectDraftPick(player, 0, false);
  const moved = before.pick - projected.pick, spots = Math.abs(moved);
  const pick = (n) => (n > 224 ? '-' : n);
  return (
    <Page alone>
      {top}
      <Split look={BLUE} story={(
        <>
          <Title size={63} phone={38}>{moved === 0 ? 'Right Where You Were' : `${COUNT[spots] || spots} ${spots === 1 ? 'Spot' : 'Spots'} ${moved > 0 ? 'Higher' : 'Lower'}`}</Title>
          <Lead>{verdict}</Lead>
        </>
      )}>
        <div className="flex items-center justify-around pb-5 web:pb-8 text-center">
          <div><b className="wide block text-[72px] web:text-[118px] leading-[.85] text-[#5E6E7E]">{pick(before.pick)}</b><span className="label block mt-3 text-[15px] web:text-[19px]">Before the Combine</span></div>
          <Arrow className="!w-10 !h-10 web:!w-16 web:!h-16" />
          <div><Moving from={before.pick} to={projected.pick}>{pick}</Moving><span className="label block mt-3 text-[15px] web:text-[19px]">{projected.pick > 224 ? 'Undrafted, Projected' : `Round ${projected.round}, Projected`}</span></div>
        </div>
        <div className="flex flex-col gap-2 web:gap-3">
          {testResult && <Verdict title={testName} line={`${testResult.finalScore} ${testResult.unit}`} word={testResult.pts > 0 ? 'Strong' : testResult.pts < 0 ? 'Weak' : 'Average'} good={testResult.pts > 0 ? true : testResult.pts < 0 ? false : null} />}
          {interviewResult && interviewData && (
            <Verdict title={`The ${say(interviewData.scout.name)}`} word={interviewResult.isMatch ? 'Good Fit' : 'Bad Fit'} good={interviewResult.isMatch}
                     line={interviewResult.answer.about && (interviewResult.isMatch ? `You talked about ${interviewResult.answer.about}, and it was what he wanted to hear.` : `You talked about ${interviewResult.answer.about}. He wanted ${interviewData.scout.wants}.`)} />
          )}
        </div>
        <Onward><Go onClick={() => { setScreenProgress(null); handleDraftDay(combineScore); setCombinePhase(1); setCombineScore(0); }}>On to the Draft</Go></Onward>
      </Split>
    </Page>
  );
}
