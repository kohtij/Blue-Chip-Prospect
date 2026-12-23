// THE COACH'S MINIGAMES.
//
// Six tests of what a coach knows, drawn on the same ice and in the same
// frame as the player career's games (components/rink, components/minigame):
//
//   film        the film room, with a coach's clips: read their system, call the counter
//   challenge   the coach's challenge: scrub the replay, then challenge or let it stand (ChallengeGame)
//   whiteboard  a timeout: read their coverage and draw up the play that beats it (TimeoutGame)
//   linechange  change on the fly: send the next line out when the puck is deep
//   pullgoalie  pull the goalie: get the extra man on at the right moment
//   matchups    the matchups: send the right line out against theirs
//
// Each takes onComplete(won) and a difficulty from 0 to 1, as the player
// career's games do.
import { useEffect, useRef, useState } from 'react';
import FilmRoomGame from '../components/FilmRoomGame';
import { COACH_CLIPS } from '../data/filmClips';
import { FullSheet, Marker, Puck, Surface } from '../components/rink/Ice';
import ChallengeGame from './ChallengeGame';
import TimeoutGame from './TimeoutGame';
import { LINES, PULL_LATE, PULL_START, SHIFTS, changeVerdict, makeMatchups, makePlays, makePossessions, playAt, possessionAt, pullVerdict, GAME_TITLES } from './minigameLogic';
import { ActionButton, Clock, Hud, Pips, Stage, StakesChip, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { TITLE_LG } from '../utils/ui';

// ── The film room, a coach's clips ──────────────────────────────────────────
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
  return <FilmRoomGame onComplete={onComplete} difficulty={difficulty} pool={COACH_CLIPS} copy={FILM_COPY} clipTime={[15000, 12000]} />;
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
                right={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">Shift {Math.min(n + 1, SHIFTS)} of {SHIFTS}</span>} />}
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

// ── Pull the goalie ─────────────────────────────────────────────────────────
//
// The clock runs down from 2:30 at about six times real speed, and the puck
// goes end to end. One press pulls the goalie (minigameLogic, pullVerdict).
const clockText = (c) => `${Math.floor(Math.max(0, c) / 60)}:${String(Math.floor(Math.max(0, c) % 60)).padStart(2, '0')}`;

function PullGoalieGame({ onComplete, difficulty }) {
  const [segs] = useState(() => makePossessions(Math.random, difficulty));
  const msPerSec = 170 - difficulty * 40;
  const [clock, setClock] = useState(PULL_START);
  const [call, setCall] = useState(null);
  const clockRef = useRef(PULL_START);
  const decide = (c) => {
    if (call) return;
    const v = pullVerdict(segs, c);
    setCall(v);
    setTimeout(() => onComplete(v.right), 1800);
  };
  useEffect(() => {
    if (call) return undefined;
    let raf;
    const began = performance.now();
    const tick = (now) => {
      const c = PULL_START - (now - began) / msPerSec;
      clockRef.current = c; setClock(c);
      if (c < PULL_LATE) { decide(c); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // decide reads this game's state, which never changes once it starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call]);
  const pull = () => decide(clockRef.current);
  useGameKeys({ ' ': pull, Enter: pull }, !call);
  const at = possessionAt(segs, Math.max(0.01, clock));
  const ours = at.who === 'us';
  return (
    <Stage
      hud={<Hud left={<span className="number-font text-lg sm:text-xl font-black text-white tabular-nums">{clockText(clock)}<span className="ml-2 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">Down one</span></span>}
                right={<span className={`text-[10px] sm:text-[11px] font-black uppercase tracking-[0.16em] ${ours ? 'text-[#60a5fa]' : 'text-[#ef4444]'}`}>{ours ? 'Your puck' : 'Their puck'}</span>} />}
      verdict={<Verdict show={!!call} won={call?.right} word={call?.right ? 'TIED IT UP' : 'EMPTY NET'} detail={call?.text} />}
      caption="Pull him when you have the puck in their end, with under two minutes left. Wait past a minute and it's too late."
      keys="Space or Enter pulls the goalie.">
      <Surface view="0 0 200 100">
        <FullSheet />
        <text x="164" y="8" textAnchor="middle" fontSize="4.5" fontWeight="900" fill="rgba(255,255,255,0.28)" letterSpacing="0.5">THEIR END</text>
        {/* The carrier trails the puck the way his team is going. */}
        <Marker at={[at.puck[0] + (ours ? -6 : 6), at.puck[1]]} label="F" kind={ours ? 'mate' : 'opp'} r={3.6} />
        <Puck at={at.puck} r={2.1} glow />
      </Surface>
      <div className="p-3 sm:p-4 flex">
        <ActionButton wide onClick={pull} disabled={!!call}>Pull the Goalie</ActionButton>
      </div>
    </Stage>
  );
}

// ── The matchups ────────────────────────────────────────────────────────────
//
// Their line comes over the boards and he sends one of his three. Two right
// out of three wins (minigameLogic, makeMatchups).
function MatchupsGame({ onComplete, difficulty }) {
  const [rounds] = useState(() => makeMatchups(Math.random));
  const [n, setN] = useState(0);
  const [marks, setMarks] = useState([]);
  const [sent, setSent] = useState(null);
  const [done, setDone] = useState(false);
  const ms = decisionMs(difficulty, 9000, 6000);
  const r = rounds[n];
  const choose = (kind) => {
    if (sent || done) return;
    const right = kind === r.answer;
    const next = [...marks, right];
    setSent({ kind, right }); setMarks(next);
    setTimeout(() => {
      setSent(null);
      if (n + 1 >= rounds.length) { setDone(true); setTimeout(() => onComplete(next.filter(Boolean).length >= 2), 1400); return; }
      setN(n + 1);
    }, 1400);
  };
  const left = useCountdown(ms, sent || done ? null : `shift${n}`, () => choose(null));
  useGameKeys({ '1': () => choose(r.yours[0].kind), '2': () => choose(r.yours[1].kind), '3': () => choose(r.yours[2].kind) }, !sent && !done);
  const won = marks.filter(Boolean).length >= 2;
  return (
    <Stage
      hud={<Hud left={<Pips label="Matchups won" filled={marks.filter(Boolean).length} total={rounds.length} />}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      verdict={<Verdict show={done} won={won} word={won ? 'OUTCOACHED THEM' : 'OUTMATCHED'} detail={`${marks.filter(Boolean).length} of ${rounds.length} matchups right`} />}
      caption={sent ? (sent.right ? 'The right line for it.' : `${LINES[r.answer].yours} was the call.`) : 'Your checkers against their scorers, your scorers against their weakest, and never a tired line.'}
      keys="1, 2 or 3 sends a line.">
      <div className="p-3 sm:p-4 flex flex-col gap-3">
        <div className="rounded-xl border border-[#ef4444]/40 bg-[#ef4444]/[0.07] px-4 py-3 text-left">
          <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">Over the boards · Shift {n + 1} of {rounds.length}</p>
          <p className="mt-1 text-lg sm:text-xl font-black text-white">{LINES[r.theirs].theirs}</p>
          <p className="text-[11px] sm:text-xs font-bold text-[#fca5a5]">{LINES[r.theirs].line}</p>
        </div>
        <div className="grid gap-2 sm:grid-cols-3">
          {r.yours.map((y, i) => (
            <ActionButton key={y.kind} onClick={() => choose(y.kind)} disabled={!!sent || done}
              state={sent ? (y.kind === r.answer ? 'right' : y.kind === sent.kind ? 'wrong' : 'idle') : 'idle'}>
              <span className="block">{i + 1}. {LINES[y.kind].yours}</span>
              <span className={`block mt-0.5 text-[10px] font-bold normal-case tracking-normal ${y.tired ? 'text-[#ef4444]' : 'text-slate-400'}`}>{y.tired ? 'Tired, just came off' : LINES[y.kind].line}</span>
            </ActionButton>
          ))}
        </div>
      </div>
    </Stage>
  );
}

// ── Before each game: what it is and what it's worth ────────────────────────

// Which attribute a win raises (engine MINIGAME_ATTR), as the brief names it.
const WIN_ATTR = { film: 'Tactics', challenge: 'Game Management', whiteboard: 'Tactics', linechange: 'Game Management', pullgoalie: 'Game Management', matchups: 'Tactics' };

const COACH_GAMES = {
  film: { title: GAME_TITLES.film, blurb: 'Three clips of what they like to do, and the players are waiting to hear the plan.', read: 'Read each clip and make the call a coaching staff would make.', component: FilmGame },
  challenge: { title: GAME_TITLES.challenge, blurb: 'They just scored, and your video coach thinks the zone entry was offside.', read: "It's offside if the attacker has both skates past your blue line while the puck is still on it. He skates left to right. Scrub to the last frame with the puck on the line and check his back skate. A wrong challenge costs you a penalty.", component: ChallengeGame },
  whiteboard: { title: GAME_TITLES.whiteboard, blurb: "You've used your timeout, and you have thirty seconds to draw up a play.", read: "Their coverage is cheating one way, and one of your three has been left alone. Pick the play that finds him.", component: TimeoutGame },
  linechange: { title: GAME_TITLES.linechange, blurb: "You're protecting a lead, and every shift has to end with fresh legs coming on.", read: "Change once your man has dumped the puck in past their blue line, and before their defenceman gets to it. Not while your man still has it, even deep in their end, and not when they've picked it off and are coming back. Get two of the three right.", component: LineChangeGame },
  pullgoalie: { title: GAME_TITLES.pullgoalie, blurb: 'Down a goal with two and a half minutes left, and the extra attacker is your last card.', read: "Pull him when you have the puck in their end with between two minutes and one minute left. Not when they have it, and not in your own end. Too early and they have all the time in the world to score into the empty net. Wait past a minute and it's too late.", component: PullGoalieGame },
  matchups: { title: GAME_TITLES.matchups, blurb: "They have the last change tonight, and you're chasing the matchups every time they change.", read: 'Your checking line goes out against their top line, your fourth line against their checkers, and your top line against their fourth line. Never send a line that just came off. Get two of the three right.', component: MatchupsGame }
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
        <p className="mt-3 text-sm text-[#8c96a8] max-w-xl leading-relaxed">{g.read}</p>
        <p className="mt-5 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#8c96a8]">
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
