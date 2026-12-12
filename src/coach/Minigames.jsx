// THE COACH'S MINIGAMES.
//
// Four tests of what a coach knows, drawn on the same ice and in the same
// frame as the player career's games (components/rink, components/minigame):
//
//   film        the film room, with a coach's clips: read their system, call the counter
//   challenge   the coach's challenge: scrub the replay, then challenge or let it stand
//   whiteboard  a timeout: read their coverage and draw up the play that beats it
//   linechange  change on the fly: send the next line out when the puck is deep
//
// Each takes onComplete(won) and a difficulty from 0 to 1, as the player
// career's games do.
import { useEffect, useRef, useState } from 'react';
import FilmRoomGame from '../components/FilmRoomGame';
import { FullSheet, Marker, Move, Puck, Surface, ZoneSheet } from '../components/rink/Ice';
import { MID, ZONE_VIEW } from '../components/rink/geometry';
import { FRAMES, PUCK_R, SHIFTS, SKATER_R, changeVerdict, makeEntry, makePlays, playAt, GAME_TITLES } from './minigameLogic';
import { ActionButton, Clock, Hud, Pips, Stage, StakesChip, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { TITLE_LG } from '../utils/ui';

// ── The film room, a coach's clips ──────────────────────────────────────────
//
// Opposition in red, his own players in blue. The right answer is the one a
// coaching staff would teach.
const FILM = [
  {
    frame: 'Their power play sets up in a 1-3-1, and their best shooter sits on the far flank',
    question: 'What do you tell your penalty killers?',
    diagram: {
      opp: [{ at: [40, 39], label: 'D' }, { at: [62, 14], label: 'W' }, { at: [62, 64], label: 'W' }, { at: [68, 39], label: 'C' }, { at: [84, 39], label: 'F' }],
      mates: [{ at: [52, 30], label: 'F' }, { at: [52, 48], label: 'F' }, { at: [76, 30], label: 'D' }, { at: [76, 48], label: 'D' }],
      moves: [{ type: 'pass', from: [40, 39], to: [62, 64], curve: [50, 56] }],
      puck: [40, 39]
    },
    options: [
      { text: 'Take away the pass to the far flank', isCorrect: true },
      { text: 'Send both forwards at the point man', isCorrect: false },
      { text: 'Collapse all four in front of the net', isCorrect: false }
    ]
  },
  {
    frame: 'Late in the third, you lead by one, and they have six attackers on the ice',
    question: 'Your defenceman has the puck behind your net. What is the call?',
    diagram: {
      opp: [{ at: [44, 22], label: 'D' }, { at: [44, 56], label: 'D' }, { at: [66, 16], label: 'F' }, { at: [66, 62], label: 'F' }, { at: [76, 39], label: 'F' }, { at: [84, 28], label: 'F' }],
      mates: [{ at: [94, 39], label: 'D' }, { at: [80, 50], label: 'D' }, { at: [60, 39], label: 'C' }],
      moves: [{ type: 'pass', from: [94, 39], to: [36, 6], curve: [70, 2] }],
      puck: [94, 39]
    },
    options: [
      { text: 'Get it out off the glass and change', isCorrect: true },
      { text: 'Shoot for the empty net from behind your own goal', isCorrect: false },
      { text: 'Hold onto it and try to break out up the middle', isCorrect: false }
    ]
  },
  {
    frame: 'They forecheck two men hard on your defencemen every time you go back for the puck',
    question: 'Which breakout do you call?',
    diagram: {
      opp: [{ at: [86, 26], label: 'F' }, { at: [80, 50], label: 'F' }, { at: [56, 39], label: 'F' }],
      mates: [{ at: [94, 30], label: 'D' }, { at: [94, 50], label: 'D' }, { at: [66, 8], label: 'W' }, { at: [66, 70], label: 'W' }],
      moves: [{ type: 'pass', from: [94, 30], to: [94, 50], curve: [99, 40] }],
      puck: [94, 30]
    },
    options: [
      { text: 'Reverse it behind the net to your partner and go up the far side', isCorrect: true },
      { text: 'A long stretch pass to the far blue line', isCorrect: false },
      { text: 'Have the defenceman skate it out through the middle', isCorrect: false }
    ]
  },
  {
    frame: 'They sit back in a 1-3-1 trap and wait for you at their blue line',
    question: 'How do you get through the neutral zone?',
    diagram: {
      opp: [{ at: [40, 39], label: 'F' }, { at: [52, 16], label: 'F' }, { at: [52, 39], label: 'D' }, { at: [52, 62], label: 'F' }, { at: [74, 39], label: 'D' }],
      mates: [{ at: [26, 24], label: 'C' }, { at: [26, 54], label: 'W' }],
      moves: [{ type: 'pass', from: [26, 24], to: [80, 10], curve: [54, 2] }],
      puck: [26, 24]
    },
    options: [
      { text: 'Chip it in behind them and send two men after it', isCorrect: true },
      { text: 'Carry it straight up the middle', isCorrect: false },
      { text: 'Make short passes through the middle until it opens', isCorrect: false }
    ]
  },
  {
    frame: 'Their goalie drops into the butterfly early on every shot from distance',
    question: 'What do you tell your shooters?',
    diagram: {
      opp: [{ at: [87, 39], label: 'G' }, { at: [72, 30], label: 'D' }, { at: [72, 50], label: 'D' }],
      mates: [{ at: [56, 20], label: 'W' }, { at: [60, 52], label: 'C' }],
      moves: [{ type: 'shot', from: [56, 20], to: [89, 34], curve: [72, 24] }],
      puck: [56, 20]
    },
    options: [
      { text: 'Shoot high, over his pads', isCorrect: true },
      { text: 'Shoot low along the ice', isCorrect: false },
      { text: 'Carry it all the way to the crease before shooting', isCorrect: false }
    ]
  },
  {
    frame: 'Three-on-three overtime, and your forward has the puck at their blue line with nobody open',
    question: 'What does he do?',
    diagram: {
      opp: [{ at: [40, 30], label: 'F' }, { at: [52, 48], label: 'F' }, { at: [74, 39], label: 'D' }],
      mates: [{ at: [33, 39], label: 'F' }, { at: [24, 60], label: 'F' }, { at: [24, 16], label: 'D' }],
      moves: [{ type: 'carry', from: [33, 39], to: [24, 30], curve: [26, 40] }],
      puck: [33, 39]
    },
    options: [
      { text: 'Curl back and regroup, keeping the puck', isCorrect: true },
      { text: 'Dump it in and go for a change', isCorrect: false },
      { text: 'Shoot from the blue line anyway', isCorrect: false }
    ]
  },
  {
    frame: "Their defencemen pinch down the boards every time you try to clear the zone",
    question: 'What do your wingers do with the puck on the boards?',
    diagram: {
      opp: [{ at: [44, 14], label: 'D' }, { at: [56, 44], label: 'F' }, { at: [70, 30], label: 'F' }],
      mates: [{ at: [52, 8], label: 'W' }, { at: [64, 52], label: 'C' }],
      moves: [{ type: 'skate', from: [44, 14], to: [50, 9], curve: [46, 10] }, { type: 'pass', from: [52, 8], to: [26, 20], curve: [38, 6] }],
      puck: [52, 8]
    },
    options: [
      { text: 'Chip it past the pinching defenceman and go', isCorrect: true },
      { text: 'Hold it on the wall and wait for help', isCorrect: false },
      { text: 'Ice it every time', isCorrect: false }
    ]
  }
];

const FILM_COPY = {
  three: 'Three from three. The room watched you take their system apart, and they believe in the plan.',
  two: 'You found what mattered, and the players went out knowing what to do.',
  fail: "You didn't find much on the tape, and the players could tell.",
  leave: 'BACK TO THE BENCH',
  late: "Too slow. The players are waiting, and you moved on."
};

function FilmGame({ onComplete, difficulty }) {
  // A coach's clips carry a longer question and longer answers, so they get
  // more time on the tape than a player's.
  return <FilmRoomGame onComplete={onComplete} difficulty={difficulty} pool={FILM} copy={FILM_COPY} clipTime={[15000, 12000]} />;
}

// ── The coach's challenge ───────────────────────────────────────────────────
//
// A zone entry, frame by frame, zoomed in on the blue line. It's offside if
// the attacker is all the way over the line before the puck is. He scrubs the
// replay, then challenges or lets it stand.

// The attacker seen from above, skating left to right: his two skates, the
// back one ending where the rule looks (SKATER_R behind his centre), a small
// body over them, and an arrow for the way he's going.
function Skater({ x, y }) {
  const back = x - SKATER_R;
  const front = x + SKATER_R;
  return (
    <g>
      <path d={`M ${front + 0.5} ${y} H ${front + 2.6} M ${front + 1.9} ${y - 0.7} L ${front + 2.6} ${y} L ${front + 1.9} ${y + 0.7}`}
            stroke="#fca5a5" strokeWidth="0.3" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.8" />
      <line x1={back} y1={y + 0.75} x2={back + 1.7} y2={y + 0.75} stroke="#f8fafc" strokeWidth="0.45" strokeLinecap="round" />
      <line x1={front - 1.7} y1={y - 0.75} x2={front} y2={y - 0.75} stroke="#f8fafc" strokeWidth="0.45" strokeLinecap="round" />
      <circle cx={x} cy={y} r={0.95} fill="#ef4444" stroke="#7f1d1d" strokeWidth="0.15" />
    </g>
  );
}

function ChallengeGame({ onComplete, difficulty }) {
  const [entry] = useState(() => makeEntry(Math.random, Math.random() < 0.5, 0.9 - difficulty * 0.5));
  // Close to the middle of the frame, so the view can stay zoomed in.
  const y = MID + (entry.y - MID) * 0.25;
  const [frame, setFrame] = useState(0);
  const [call, setCall] = useState(null);
  const ms = decisionMs(difficulty, 14000, 10000);
  const decide = (challenge) => {
    if (call) return;
    const right = challenge === entry.offside;
    setCall({ challenge, right });
    setTimeout(() => onComplete(right), 1600);
  };
  const left = useCountdown(ms, call ? null : 'challenge', () => decide(false));
  const step = (d) => () => setFrame(f => Math.max(0, Math.min(FRAMES - 1, f + d)));
  useGameKeys({ ArrowLeft: step(-1), ArrowRight: step(1), c: () => decide(true), l: () => decide(false) }, !call);
  const word = !call ? null : call.right ? (call.challenge ? 'OVERTURNED' : 'GOOD CALL') : (call.challenge ? 'GOAL STANDS' : 'IT WAS OFFSIDE');
  return (
    <Stage
      hud={<Hud left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">Frame {frame + 1} of {FRAMES}</span>}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      verdict={<Verdict show={!!call} won={call?.right} word={word} detail={call && !call.right && call.challenge ? 'Two minutes for delay of game' : null} />}
      caption="He skates left to right. Offside: both his skates, the white lines, over the blue line before the puck is all the way across it."
      keys="Left and right arrows scrub the replay. C challenges, L lets it stand.">
      <Surface view="23 29 22 20">
        <ZoneSheet />
        <Puck at={[entry.puck[frame], y + 3.2]} r={PUCK_R} />
        <Skater x={entry.skater[frame]} y={y} />
      </Surface>
      <div className="p-3 sm:p-4 flex flex-col gap-3">
        <input type="range" min={0} max={FRAMES - 1} value={frame} onChange={e => setFrame(Number(e.target.value))} disabled={!!call}
               aria-label="Replay frame" className="w-full accent-[#22E748] cursor-pointer" />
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

// ── The timeout whiteboard ──────────────────────────────────────────────────
//
// Their coverage on the board, cheating one way. Three plays, each attacking a
// different spot; the one that goes where they've left space works.

const SPOTS = {
  far: { label: 'The far flank', target: [64, 66], shooter: [64, 66] },
  slot: { label: 'The slot', target: [72, 39], shooter: [72, 39] },
  point: { label: 'The point', target: [40, 22], shooter: [40, 22] }
};
// Where their five stand, leaving the open spot open.
const COVER = {
  far: [[64, 18], [74, 32], [76, 46], [46, 30], [86, 39]],
  slot: [[60, 16], [60, 62], [44, 30], [44, 50], [86, 39]],
  point: [[66, 18], [66, 60], [74, 39], [56, 40], [86, 39]]
};
const CARRIER = [52, 52];
const PLAYS = ['far', 'slot', 'point'];

function Play({ open, spot, cover, small }) {
  const s = SPOTS[spot];
  return (
    <Surface view={ZONE_VIEW} className={small ? 'max-h-none' : ''}>
      <ZoneSheet />
      {s && <Move move={{ type: 'pass', from: CARRIER, to: s.target, curve: [(CARRIER[0] + s.target[0]) / 2, (CARRIER[1] + s.target[1]) / 2 + 6] }} stops={[s.target]} />}
      {s && <Move move={{ type: 'shot', from: s.shooter, to: [89, 38] }} />}
      {cover && COVER[open].map((at, i) => <Marker key={i} at={at} label={i === 4 ? 'G' : ''} kind="opp" r={3.4} />)}
      <Marker at={CARRIER} label="C" kind="mate" r={3.4} />
      {s && <Marker at={s.target} label="" kind="mate" r={3.4} />}
      <Puck at={[CARRIER[0] + 3, CARRIER[1] + 2.5]} r={1.4} />
    </Surface>
  );
}

function WhiteboardGame({ onComplete, difficulty }) {
  const [open] = useState(() => PLAYS[Math.floor(Math.random() * PLAYS.length)]);
  const [order] = useState(() => [...PLAYS].sort(() => Math.random() - 0.5));
  const [pick, setPick] = useState(null);
  const ms = decisionMs(difficulty, 12000, 8000);
  const choose = (spot) => {
    if (pick) return;
    setPick(spot);
    setTimeout(() => onComplete(spot === open), 1800);
  };
  const left = useCountdown(ms, pick ? null : 'board', () => choose('none'));
  useGameKeys({ a: () => choose(order[0]), b: () => choose(order[1]), c: () => choose(order[2]), '1': () => choose(order[0]), '2': () => choose(order[1]), '3': () => choose(order[2]) }, !pick);
  const won = pick === open;
  return (
    <Stage
      hud={<Hud left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">Their coverage</span>}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      verdict={<Verdict show={!!pick} won={won} word={won ? 'SCORES' : pick === 'none' ? 'TIME' : 'BROKEN UP'} detail={won ? 'They left it open' : `${SPOTS[open].label} was open`} />}
      caption="Their five in red. Pick the play that goes where they've left room."
      keys="A, B and C pick a play.">
      <Play open={open} spot={pick && pick !== 'none' ? pick : null} cover />
      <div className="p-3 sm:p-4 grid grid-cols-3 gap-2">
        {order.map((spot, i) => (
          <button key={spot} type="button" onClick={() => choose(spot)} disabled={!!pick}
                  className={`rounded-xl border overflow-hidden text-left transition-all ${pick === spot ? (won ? 'border-[#22E748]' : 'border-[#ef4444]') : pick && spot === open ? 'border-[#22E748]/50' : 'border-[rgba(255,255,255,0.1)] hover:border-[#22E748]/60'} ${pick ? 'cursor-default' : 'cursor-pointer'}`}>
            <Play open={open} spot={spot} small />
            <span className="block px-2 py-1.5 text-[10px] sm:text-xs font-black uppercase tracking-[0.12em] text-slate-300 break-words">
              <span className="opacity-60 mr-1">{'ABC'[i]}</span>{SPOTS[spot].label}
            </span>
          </button>
        ))}
      </div>
    </Stage>
  );
}

// ── Change on the fly ───────────────────────────────────────────────────────
//
// Each shift plays out on the full sheet: your man carries it up, and either
// dumps it in, carries it in and cycles, or gets picked off. Change only once
// the puck is dumped in past their blue line and before their defenceman gets
// to it (minigameLogic has the rules). There's no zone painted on the ice:
// reading the play is the game.

function LineChangeGame({ onComplete, difficulty }) {
  const [plays] = useState(() => makePlays(Math.random, difficulty));
  const [n, setN] = useState(0);
  const [t, setT] = useState(0);
  const [marks, setMarks] = useState([]);
  const [flash, setFlash] = useState(null);
  const [done, setDone] = useState(false);
  const tRef = useRef(0);
  const play = plays[n];

  const settle = (right, text) => {
    setFlash({ right, text });
    const next = [...marks, right];
    setMarks(next);
    setTimeout(() => {
      setFlash(null);
      if (n + 1 >= SHIFTS) { setDone(true); setTimeout(() => onComplete(next.filter(Boolean).length >= SHIFTS - 1), 1400); return; }
      tRef.current = 0; setT(0); setN(n + 1);
    }, 1100);
  };

  useEffect(() => {
    if (done || flash || !play) return undefined;
    let raf;
    const began = performance.now() - tRef.current;
    const tick = (now) => {
      const nt = now - began;
      tRef.current = nt; setT(nt);
      if (nt >= play.total) { settle(false, 'Too late, tired legs'); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // settle closes over this shift's state, which the deps already cover.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, done, flash]);

  const change = () => {
    if (done || flash) return;
    const v = changeVerdict(play, tRef.current);
    settle(v.right, v.text);
  };
  useGameKeys({ ' ': change, Enter: change }, !done && !flash);
  const won = marks.filter(Boolean).length >= SHIFTS - 1;
  const at = play ? playAt(play, Math.min(t, play.total)) : null;

  return (
    <Stage
      hud={<Hud left={<Pips label="Clean changes" filled={marks.filter(Boolean).length} total={SHIFTS} />}
                right={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">Shift {Math.min(n + 1, SHIFTS)} of {SHIFTS}</span>} />}
      verdict={<Verdict show={done} won={won} word={won ? 'FRESH LEGS' : 'CAUGHT OUT'} detail={`${marks.filter(Boolean).length} of ${SHIFTS} changes right`} />}
      caption={flash ? flash.text : 'Blue is yours, red is theirs. Change once it\'s dumped in deep, before their D gets there.'}
      keys="Space or Enter makes the change.">
      <Surface view="0 0 200 100">
        <FullSheet />
        <text x="164" y="8" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="rgba(255,255,255,0.28)" letterSpacing="0.5">THEIR END</text>
        {at && (
          <>
            <Marker at={at.d} label="D" kind="opp" r={3.8} />
            {at.thief && <Marker at={at.thief} label="F" kind="opp" r={3.6} />}
            {at.carrier && <Marker at={at.carrier} label="F" kind="mate" r={3.6} />}
            <Puck at={at.puck} r={2.1} glow />
          </>
        )}
        {flash && <text x="100" y="18" textAnchor="middle" fontSize="8" fontWeight="900" fill={flash.right ? '#22E748' : '#ef4444'}>{flash.right ? 'GOOD CHANGE' : 'WRONG TIME'}</text>}
      </Surface>
      <div className="p-3 sm:p-4 flex">
        <ActionButton wide onClick={change} disabled={done || !!flash}>Change</ActionButton>
      </div>
    </Stage>
  );
}

// ── Before each game: what it is and what it's worth ────────────────────────

// Which attribute a win raises (engine MINIGAME_ATTR), as the brief names it.
const WIN_ATTR = { film: 'Tactics', challenge: 'Game Management', whiteboard: 'Tactics', linechange: 'Game Management' };

const COACH_GAMES = {
  film: { title: GAME_TITLES.film, blurb: 'Three clips of what they like to do, and the players are waiting to hear the plan.', read: 'Read each clip and make the call a coaching staff would make.', component: FilmGame },
  challenge: { title: GAME_TITLES.challenge, blurb: 'They just scored, and your video coach thinks the zone entry was offside.', read: "It's offside if the attacker has both skates over your blue line before the puck is all the way across it. He skates left to right, and his skates are the two white lines under him. Scrub to the frame where the puck crosses and check his back skate. A wrong challenge costs you a penalty.", component: ChallengeGame },
  whiteboard: { title: GAME_TITLES.whiteboard, blurb: "You've used your timeout, and you have thirty seconds to draw up a play.", read: "Read where their coverage is cheating, and go where they've left room.", component: WhiteboardGame },
  linechange: { title: GAME_TITLES.linechange, blurb: "You're protecting a lead, and every shift has to end with fresh legs coming on.", read: "Change once your man has dumped the puck in past their blue line, and before their defenceman gets to it. Not while your man still has it, even deep in their end, and not when they've picked it off and are coming back. Get two of the three right.", component: LineChangeGame }
};

/** A game's brief, then the game. */
export function CoachMinigame({ kind, stakes = 'Regular season', difficulty = 0.3, title, blurb, reward, onComplete, brief = null }) {
  const [started, setStarted] = useState(false);
  const g = COACH_GAMES[kind];
  const Game = g.component;
  // A screen with its own way of introducing the game (the playoffs, drawn
  // as the Memorial Cup) passes brief, and gets the game's words to use.
  if (!started && brief) return brief({ start: () => setStarted(true), title: title || g.title, blurb: blurb || g.blurb, read: g.read, reward: reward || WIN_ATTR[kind] });
  if (!started) {
    return (
      <div className="flex flex-col items-center text-center py-4 sm:py-8 fade-up">
        <StakesChip label={stakes} difficulty={difficulty} />
        <h2 className={`${TITLE_LG} mt-5`}>{title || g.title}</h2>
        <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">{blurb || g.blurb}</p>
        <p className="mt-3 text-sm text-slate-500 max-w-xl leading-relaxed">{g.read}</p>
        <p className="mt-5 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-slate-500">
          A win adds <span className="text-[#22E748]">+1 {reward || WIN_ATTR[kind]}</span>
        </p>
        <button type="button" data-play onClick={() => setStarted(true)}
                className="mt-7 btn-primary py-4 px-10 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-[0.18em] transition-transform hover:scale-[1.03]">
          START
        </button>
      </div>
    );
  }
  return <div data-minigame={kind}><Game onComplete={onComplete} difficulty={difficulty} /></div>;
}
