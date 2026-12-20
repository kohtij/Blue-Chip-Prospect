// International duty, played as one run on one screen.
//
// The screen never leaves: the ladder across the top fills in as you climb,
// the matchup sits under it, and the only thing you ever do is pick a play out
// of your own book while the pool gets smaller.

import { useState, useMemo, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import { useAppContext } from '../AppContext';
import { getPlaybook, PICK_PROMPT, viewFor } from '../data/intlPlaybook';
import { getMinigamePool } from '../data/minigames';
import { getStakes } from '../utils/stakes';
import { isDefence } from '../utils/production';
import {
  prepareRound, resolvePick, advanceRun, commitRun, sitsOut, resolveSat, groupTable
} from '../utils/intlRun';
import PlayCard from '../components/PlayCard';
import { intlTweets } from '../data/intlTweets';

const GAME_TYPE_TO_KEY = {
  breakaway: 'breakaway', faceoff: 'faceoff', deflect: 'deflection', shootout: 'shootout',
  onetimer: 'onetimer', crease: 'crease', block: 'shotblock', breakout: 'breakout',
  screened: 'screened', zone_battle: 'zone_battle', hit: 'hit', deke: 'deke', rebound: 'rebound'
};

const MEDAL_STYLE = {
  Gold:   { icon: '🥇', box: 'border-[#F59E0B]/60 bg-[#F59E0B]/10', text: 'text-[#F59E0B]' },
  Silver: { icon: '🥈', box: 'border-slate-300/50 bg-slate-300/10',  text: 'text-slate-200' },
  Bronze: { icon: '🥉', box: 'border-[#b45309]/60 bg-[#b45309]/10',  text: 'text-[#d97706]' }
};

const WORD = ['no', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven'];

const TITLE = { wjc: 'WORLD JUNIORS', olympics: 'WINTER OLYMPICS', worlds: 'WORLD CHAMPIONSHIP' };

// The run, as a line of games with the result written under each one.
//
// This replaces two separate progress bars that said the same thing twice. A
// game is a node on the line: filled and green behind you, open ahead of you,
// ringed and live for the one you are about to play, with the scoreline under
// the ones that have been played so there is no need for a second list to see
// how the tournament has gone.
function RunLine({ run }) {
  return (
    <div className="flex w-full items-start mt-3 mb-1 px-0.5">
      {run.rounds.map((r, i) => {
        const entry = run.road.find(e => e.key === r.key);
        const lost = entry && !entry.won;
        const won = entry && entry.won;
        const now = i === run.index && !run.finish;
        const last = i === run.rounds.length - 1;

        const dot = lost ? 'bg-[#ef4444] border-[#ef4444]'
          : won ? 'bg-[#22E748] border-[#22E748]'
            : now ? 'bg-[#101319] border-[#F59E0B] ring-2 ring-[#F59E0B]/30'
              : 'bg-[#101319] border-[rgba(255,255,255,0.18)]';

        return (
          <div key={r.key} className="flex-1 min-w-0 flex flex-col items-center relative">
            {/* the line between this game and the next */}
            {!last && (
              <span className={`absolute top-[5px] left-1/2 w-full h-[2px] ${
                won ? 'bg-[#22E748]/60' : lost ? 'bg-[#ef4444]/50' : 'bg-[rgba(255,255,255,0.10)]'
              }`} />
            )}
            <span className={`relative z-10 w-3 h-3 rounded-full border-2 transition-all ${dot} ${
              now ? 'animate-pulse' : ''
            } ${entry?.sat ? 'opacity-50' : ''}`} />
            <span className={`mt-1.5 text-[7px] sm:text-[9px] font-black uppercase tracking-widest break-words max-w-full leading-tight ${
              lost ? 'text-[#ef4444]' : won ? 'text-[#22E748]' : now ? 'text-[#F59E0B]' : 'text-[#7f899b]'
            }`}>
              {r.short}
            </span>
            <span className={`text-[7px] sm:text-[8px] font-bold sports-font tracking-wider leading-none mt-0.5 ${
              lost ? 'text-[#ef4444]' : 'text-[#8c96a8]'
            }`}>
              {entry ? entry.score : now ? 'LIVE' : '·'}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Flag({ nation, className = 'w-5 h-3.5' }) {
  if (!nation?.img) return <span className={`${className} inline-block rounded-[1px] bg-[#151a22]`} />;
  return <img src={nation.img} alt="" className={`${className} object-cover rounded-[1px] shrink-0`} />;
}

// THE GROUP TABLE.
//
// The group as it stands, everybody's games included, in the order the IIHF
// ranks it. The places that go through, and the one that goes down, are shaded
// rows, explained by a legend right under the table. Your own row is a deeper
// shade of whatever zone it's in, or blue when it's in none. Beside the game on
// a wide screen there's only room for games played and points, so the other
// columns show on a phone, where the table has the full width.
const ZONE_ROW = { through: 'bg-[#22E748]/[0.07]', promo: 'bg-[#22E748]/[0.07]', bye: 'bg-[#22E748]/[0.07]', releg: 'bg-[#ef4444]/[0.08]' };
const ZONE_ME = { through: 'bg-[#22E748]/[0.16]', promo: 'bg-[#22E748]/[0.16]', bye: 'bg-[#22E748]/[0.16]', releg: 'bg-[#ef4444]/[0.18]' };
const ZONE_KEY = { through: 'bg-[#22E748]', promo: 'bg-[#22E748]', bye: 'bg-[#22E748]', releg: 'bg-[#ef4444]' };
const WIDE_ONLY = ['W', 'OTW', 'OTL', 'L', 'GD'];
function GroupTable({ run, nations }) {
  const rows = groupTable(run);
  if (!rows.length) return null;
  const last = rows.length;
  const cols = ['GP', 'W', 'OTW', 'OTL', 'L', 'GD', 'PTS'];
  const narrow = (c) => WIDE_ONLY.includes(c) ? 'sm:hidden' : '';
  // Which rows are shaded: the places that go through (or skip ahead), and
  // the one that plays to stay up.
  const zoneOf = (i) => run.isOlympics ? (i === 0 ? 'bye' : null)
    : run.isTopDiv ? (i < 3 ? 'through' : i === last - 1 ? 'releg' : null)
      : (i === 0 ? 'promo' : i === last - 1 ? 'releg' : null);
  const legend = run.isOlympics ? [['bye', 'Skips the qualification playoff']]
    : run.isTopDiv ? [['through', 'Through'], ['releg', 'Relegation game']]
      : [['promo', 'Plays for promotion'], ['releg', 'Plays to stay up']];
  return (
    <div>
      <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#8c96a8] mb-1 px-1">Group Standings</p>
      <div className="rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden bg-[#0a0d12]">
        <table className="w-full text-[11px] sm:text-xs">
          <thead>
            <tr className="text-[9px] sm:text-[10px] font-black text-[#8c96a8] border-b border-[rgba(255,255,255,0.06)]">
              <th className="w-6 py-1.5 pl-2 text-left font-black">#</th>
              <th className="py-1.5 text-left font-black">Nation</th>
              {cols.map(c => <th key={c} className={`${c === 'PTS' ? 'w-9 sm:w-10' : 'w-7 sm:w-8'} py-1.5 px-0.5 text-center font-black last:pr-2 ${narrow(c)}`}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const me = r.id === run.group.meId;
              const gd = r.gf - r.ga;
              const nation = (nations || []).find(n => n.id === r.id);
              return (
                <tr key={r.id} className={`${me ? (ZONE_ME[zoneOf(i)] || 'bg-[#3b82f6]/[0.12]') : (ZONE_ROW[zoneOf(i)] || '')} border-b border-[rgba(255,255,255,0.04)] last:border-0`}>
                  <td className="py-2 pl-2 text-[#8c96a8] number-font font-black">{i + 1}</td>
                  <td className="py-2 pr-1">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <Flag nation={nation} className="w-4 h-3" />
                      <span className={`break-words ${me ? 'text-white font-black' : 'text-slate-300 font-medium'}`}>{nation?.name || r.name || r.id}</span>
                    </span>
                  </td>
                  {[r.gp, r.w, r.otw, r.otl, r.l, gd > 0 ? `+${gd}` : gd, r.pts].map((v, k) => (
                    <td key={k} className={`py-2 px-0.5 text-center number-font tabular-nums last:pr-2 ${narrow(cols[k])} ${
                      k === 6 ? (me ? 'text-white font-black' : 'text-slate-200 font-black') : 'text-slate-400'}`}>{v}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {/* What the shading means. */}
      <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5 px-1">
        {legend.map(([z, label]) => (
          <span key={z} className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">
            <span className={`w-1.5 h-1.5 rounded-full ${ZONE_KEY[z]}`} />{label}
          </span>
        ))}
      </div>
    </div>
  );
}

export default function IntlTournamentScreen() {
  const {
    BreakawayGame, BreakoutGame, CreaseGame, DeflectionGame, FaceoffGame, ShootoutGame,
    ShotBlockGame, OneTimerGame, ZoneBattleGame, ScreenedShotGame,
    OpenIceHitGame, DekeGame, ReboundGame,
    activeEvent, minigameContext, player, proceedToNextScreen, safeNationalities,
    setPlayer, setSeasonEvents, unlockAchievement, screenProgress, setScreenProgress
  } = useAppContext();

  // WHERE THE TOURNAMENT HAD GOT TO. Saved with the career (see
  // screenProgress in App), so a reload comes back to the same game with the
  // same board and the same results, instead of starting the tournament
  // again and rolling it fresh. Tied to this tournament by its year and name.
  const runKey = `${player.intlRun?.year}-${player.intlRun?.tournamentName}-${minigameContext}`;
  const saved = screenProgress?.kind === 'intl' && screenProgress.key === runKey ? screenProgress.data : null;

  const [run, setRun] = useState(() => saved?.run || player.intlRun);
  // The round in front of you: its options and which one they are sitting on.
  const [board, setBoard] = useState(() => saved?.board || prepareRound(player.intlRun, player));
  const [picked, setPicked] = useState(saved?.picked || null);     // the play just chosen
  const [outcome, setOutcome] = useState(saved?.outcome || null);   // resolved result for this game
  const [lastChance, setLastChance] = useState(saved?.lastChance || null); // minigame key while rescuing
  const [done, setDone] = useState(saved?.done || null);         // tournament summary

  useEffect(() => {
    // The finished summary carries the committed player for the way out; the
    // save has that player already, so it isn't written twice.
    const doneForSave = done ? { ...done, committedPlayer: undefined } : null;
    setScreenProgress({ kind: 'intl', key: runKey, data: { run, board, picked, outcome, lastChance, done: doneForSave } });
  }, [runKey, run, board, picked, outcome, lastChance, done, setScreenProgress]);
  const lockRef = useRef(false);

  const nat = (safeNationalities || []).find(n => n.id === player.nat);
  const countryName = nat?.sentenceName || nat?.name || 'your country';
  const book = useMemo(() => getPlaybook(player.pos), [player.pos]);
  const round = board?.round;
  const stakes = getStakes(minigameContext, round?.kind === 'knockout' ? 'SEMIFINAL' : null, round?.opponent?.tier);

  // The one ability on the screen: a timeout to get the scouting report. It is
  // the captain's call, so it is gated on the room trusting you, and it is gone
  // once the final starts, when there is nothing left to learn.
  const canTimeout =
    !run.timeoutUsed && !outcome && !done &&
    round && round.key !== 'FINAL' && round.key !== 'DECIDER' &&
    ((player.relationships?.teammates ?? 50) >= 75 || player.isCaptain || player.isAlternate);

  const finishTournament = useCallback((finishedRun) => {
    const { updatedPlayer, summary } = commitRun({
      run: finishedRun, player, safeNationalities, unlockAchievement
    });
    setPlayer(updatedPlayer);
    setSeasonEvents?.(prev => [...prev, {
      feedback: `${finishedRun.year} ${finishedRun.tournamentName}: ${summary.detail}`,
      effect: { fanStatus: summary.fanDelta, ovr: summary.ovrDelta }
    }]);
    // Keep the committed player here: leaving the tournament hands it to
    // proceedToNextScreen, and the copy in context is a render behind.
    setDone({ ...summary, run: finishedRun, committedPlayer: updatedPlayer });
  }, [player, safeNationalities, setPlayer, setSeasonEvents, unlockAchievement]);

  // Settle the game once the result is known, including a rescued knockout.
  const settle = useCallback((playId, rescued, rescueKind = null) => {
    const res = resolvePick(run, player, { playId, scoutedIds: board.scoutedIds, rescued, rescueKind });
    const advanced = advanceRun(res.nextRun, { survived: res.survived });
    // What the reporters said about it, written once, when the game ends.
    const tweets = intlTweets({
      player, entry: res.entry, countryName,
      tourney: run.tournamentName || 'tournament', totals: res.nextRun.stats
    });
    setOutcome({ ...res, advanced, tweets });
    setRun(res.nextRun);
  }, [run, player, board, countryName]);

  const handlePick = (play) => {
    if (lockRef.current || outcome) return;
    lockRef.current = true;
    setPicked(play);

    const wasRead = board.scoutedIds.includes(play.id);
    // Read in a group game costs a bad night and nothing more. Read in a
    // knockout puts the whole tournament on one more moment, played as the
    // position's own minigame: a goaltender faces the breakaway, a centre takes
    // the draw, a defenceman gets in the lane. There is one of those per
    // tournament, so spending it in the quarter-final leaves the final with no
    // net under you.
    const isDecider = ['FINAL', 'BRONZE', 'DECIDER', 'RELEG'].includes(round.key);
    if (wasRead && round.kind === 'knockout' && !run.escapeUsed && !isDecider) {
      const pool = [...new Set(
        (getMinigamePool(player.pos) || []).map(m => GAME_TYPE_TO_KEY[m.gameType]).filter(Boolean)
      )];
      setLastChance(pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'zone_battle');
      lockRef.current = false;
      return;
    }
    settle(play.id, null);
    lockRef.current = false;
  };

  // A game he's out of the lineup for. Nothing to pick: he watches it.
  const sitting = !!round && !outcome && !lastChance && !done && sitsOut(run, round);

  // When a last-chance game starts, scroll as far as it takes to have all of
  // it on screen, the same as the season minigames do. The tournament draws
  // its own games and never got that, so the one-timer's button could sit
  // below the fold while the puck was already on its way.
  const lastChanceRef = useRef(null);
  useEffect(() => {
    if (!lastChance || !lastChanceRef.current) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    lastChanceRef.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [lastChance]);
  const medalGame = ['FINAL', 'BRONZE'].includes(round?.key);
  const deciderGame = ['DECIDER', 'RELEG'].includes(round?.key);
  const stageRule = !round || round.kind === 'group' ? null
    : deciderGame ? "Get read and it's over, and there's no escape in one of these."
      : medalGame ? "A medal game. Get read and it's over, and there's no escape in one of these."
        : run?.escapeUsed
          ? "Get read and you're out, and your escape is already spent."
          : "Get read and you're out, unless you spend your one escape.";

  // Every press swaps one block for another of a different height: the board
  // for the result, the result for the next board. When the new one starts
  // above the top of the screen, bring its top back to where the eye is, once
  // and without animation, instead of leaving the player halfway down a card
  // they can't see the start of. Below that, nothing is moved.
  const matchupRef = useRef(null);
  const doneRef = useRef(null);
  useLayoutEffect(() => {
    const el = done ? doneRef.current : matchupRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top;
    if (top < 0) window.scrollBy({ top: top - 12, behavior: 'auto' });
  }, [outcome, board, done]);

  const handleWatch = () => {
    if (lockRef.current || outcome) return;
    lockRef.current = true;
    const res = resolveSat(run);
    const advanced = advanceRun(res.nextRun, { survived: res.survived });
    setOutcome({ ...res, advanced });
    setRun(res.nextRun);
    lockRef.current = false;
  };
  const isG = player.pos === 'G';

  const handleLastChance = (isWin) => {
    if (lockRef.current) return;
    lockRef.current = true;
    const kind = lastChance;
    setLastChance(null);
    settle(picked.id, isWin, kind);
    lockRef.current = false;
  };

  const handleContinue = () => {
    const next = outcome.advanced;
    setOutcome(null);
    setPicked(null);
    if (next.finish) { finishTournament(next); return; }
    setRun(next);
    setBoard(prepareRound(next, player));
  };

  const handleLeave = () => {
    setScreenProgress(null);
    proceedToNextScreen(activeEvent, minigameContext, done.committedPlayer || player);
  };

  // The timeout buys you one name off the board: the staff come back with one
  // of the plays they are sitting on, not all of them.
  const useTimeout = () => {
    setRun(r => ({ ...r, timeoutUsed: true }));
    setBoard(b => ({ ...b, flagged: b.flagged || b.scoutedIds[0] }));
  };

  const mgProps = { player, difficulty: stakes.difficulty, onComplete: handleLastChance };

  // Where he stands on this roster. A tag beside the title for as long as it's
  // true, so it never takes space from the game.
  const depthTag = run.depth && !run.promoted
    ? (isG ? 'Backup goalie' : `Extra ${isDefence(player.pos) ? 'defenceman' : 'forward'}`)
    : null;

  // THE LINE UNDER THE MATCHUP. Every game has one, so the matchup is the same
  // height every time and nothing under it moves. Being named a captain, or
  // being the extra man, is said here once. A knockout says what getting read
  // costs, and that is the only place your escape is mentioned: it does nothing
  // in a group game.
  const note = run.letterIsNew
    ? [run.letter === 'C' ? 'Named captain' : 'Named an alternate',
      run.letter === 'C'
        ? `The federation has given you the C. You lead ${countryName} at this tournament.`
        : `The federation has given you an A. You're part of the leadership group for ${countryName}.`]
    : run.depth && !run.promoted && run.road.length === 0 && !outcome
      ? [isG ? 'The backup goalie' : 'The extra man', isG
        ? `You made the team as ${countryName}${countryName.endsWith('s') ? "'" : "'s"} backup. The starter has the net, and you'll get at least one group game.`
        : `You made the team as the extra ${isDefence(player.pos) ? 'defenceman' : 'forward'}, so you'll sit out some of the group games.`]
      : stageRule
        ? [deciderGame || medalGame ? 'No escape' : run.escapeUsed ? 'Escape spent' : 'Your escape', stageRule]
        : ['Points', '3 for a win, 2 for a win in overtime, 1 for a loss in overtime, none for a loss in regulation.'];

  // What comes after this result: the last line of the road.
  const nextRound = outcome && !outcome.advanced.finish ? outcome.advanced.rounds[outcome.advanced.index] : null;

  // THE ONE BUTTON. Watch, next game, or the timeout while you pick: always in
  // the same place. On a wide screen that's under the plays; on a phone it's
  // pinned to the bottom of the screen, where the thumb is.
  const actionLabel = outcome ? (outcome.advanced.finish ? 'See how it ended' : 'Next game')
    : sitting ? 'Watch the game' : run.timeoutUsed ? 'Timeout spent' : 'Call a timeout';
  const actionPrimary = !!outcome || sitting;
  const actionOff = !actionPrimary && !canTimeout;
  const actionButton = (
    <button onClick={outcome ? handleContinue : sitting ? handleWatch : useTimeout} disabled={actionOff}
      className={`w-full py-3.5 rounded-xl sports-font tracking-widest uppercase ${
        actionPrimary ? 'btn-primary cursor-pointer'
          : actionOff ? 'bg-[#151a22] border border-[rgba(255,255,255,0.06)] text-[#7f899b] font-black'
            : 'btn-secondary cursor-pointer'}`}>
      {actionLabel}
    </button>
  );

  // THE STRIP (wide screens). What is happening tonight and the button, in one
  // band between the matchup and the two columns, so the button is on screen
  // the moment the game loads and the plays start level with the table. It
  // keeps one height, so nothing under it moves from one state to the next.
  const scoutedLine = board.scoutedIds.length === 1
    ? 'One of these nine is in their pre-scout. Pick it and the night is gone.'
    : `${WORD[board.scoutedIds.length] || board.scoutedIds.length} of these nine are in their pre-scout.`;
  const outcomeLine = outcome ? (outcome.sat
    ? (outcome.survived
      ? (isG ? 'The starter got it done, and you watched it from the end of the bench.' : 'They won it without you. You watched from the press box.')
      : outcome.advanced.finish
        ? (isG ? 'You watched from the bench as the tournament ended.' : 'You watched from the press box as the tournament ended.')
        : (isG ? "They lost. The coach found you after the game to tell you that you're starting in the next one." : "They lost, and you're back in the lineup for the next one."))
    : outcome.clean
      ? `${picked.name} worked. They had no answer for it all night.`
      : outcome.entry.rescued
        ? `They had ${picked.name.toLowerCase()} scouted and took it away, but you dragged the game out of the fire to get the win.`
        : `They had ${picked.name.toLowerCase()} scouted. Every time you moved up the ice, they had two skaters anticipating the play.`)
    + (outcome.earnedSpot && !outcome.advanced.finish ? (isG
      ? ' The coaches liked what they saw, and the net is yours for the next one.'
      : ` ${outcome.entry.line.g + outcome.entry.line.a} points tonight, and the coach told you after the game that you're in the lineup for the next one.`) : '')
    : '';
  const scratchedTitle = isG ? "You're the backup tonight" : "You're scratched tonight";
  const scratchedLine = isG
    ? (round?.kind === 'knockout'
      ? 'The starter has the net for the knockout games. You open the door at the end of the bench and wait for your chance.'
      : 'The coaches went with the starter. You get a group game of your own, and a loss here would be your way in.')
    : "You're the extra man on this roster, and tonight you watch from the press box. If they lose, you're the first one back in.";
  const strip = (
    <div className={`hidden sm:flex items-center justify-between gap-4 min-h-[92px] rounded-xl border px-4 py-3 ${
      outcome ? (outcome.survived ? 'border-[#22E748]/35 bg-[#22E748]/[0.06]' : 'border-[#ef4444]/35 bg-[#ef4444]/[0.06]')
        : 'border-[#3F6CF5]/35 bg-[#3F6CF5]/[0.07]'}`}>
      <div className="min-w-0">
        <p className={`text-sm font-black uppercase tracking-widest sports-font ${
          outcome ? (outcome.survived ? 'text-[#22E748]' : 'text-[#ef4444]') : 'text-white'}`}>
          {outcome ? `${outcome.entry.score} ${outcome.survived ? 'Win' : 'Loss'}` : sitting ? scratchedTitle : (PICK_PROMPT[player.pos] || 'Pick the play.')}
        </p>
        <p className="text-xs text-slate-300 font-sans mt-1 leading-snug">
          {outcome ? outcomeLine : sitting ? scratchedLine : scoutedLine}
        </p>
      </div>
      <div className="w-[210px] shrink-0">{actionButton}</div>
    </div>
  );
  // What the lines on the plays mean, because a diagram with four kinds of
  // arrow on it needs saying once. Kept over the plays in every state on a
  // wide screen, so they sit at the same height whether you can pick or not.
  const legend = (
    <div className="flex items-center justify-center sm:justify-end gap-3 flex-wrap text-[8px] sm:text-[9px] font-black uppercase tracking-widest">
      <span className="flex items-center gap-1 text-[#22E748]"><span className="w-4 h-[2px] bg-[#22E748] inline-block rounded" />Skating</span>
      <span className="flex items-center gap-1 text-[#60a5fa]"><span className="w-4 border-t-2 border-dashed border-[#60a5fa] inline-block" />Pass</span>
      <span className="flex items-center gap-1 text-[#fbbf24]"><span className="inline-block">∿∿</span>Shot</span>
    </div>
  );

  // The nine plays, faded behind the card when there's nothing to pick, so the
  // game side of the screen keeps the same shape from one game to the next.
  const cards = (live) => (
    <div className="grid grid-cols-3 gap-2 sm:gap-2.5">
      {board.options.map(play => (
        <PlayCard
          key={play.id}
          play={play}
          disabled={!live}
          state={
            (run.seesFavourite && run.favourite === play.id) ? 'favourite'
              : board.flagged === play.id ? 'flagged'
                : run.usedPlays.includes(play.id) ? 'tape'
                  : 'open'
          }
          onPick={handlePick}
          myLabel={player.pos}
          view={viewFor(player.pos)}
        />
      ))}
    </div>
  );

  return (
    <div className="game-panel p-4 sm:p-7 mt-2 max-sm:!overflow-visible">
      {/* HEADER */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <Flag nation={nat} className="w-8 h-6 sm:w-10 sm:h-7" />
          <div className="min-w-0">
            <h2 className="text-xl sm:text-3xl font-black text-white sports-font tracking-tighter uppercase leading-none break-words">
              {TITLE[minigameContext] || 'WORLD CHAMPIONSHIP'}
            </h2>
            <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-[#8c96a8] mt-1 break-words">
              {nat?.name || countryName} · {run.division} · {run.year}
            </p>
            {/* The federation names its own leaders, and it is not the club's
                letter: it is who has been here before and can play. */}
            <div className="flex flex-wrap gap-1.5 mt-1.5">
            {depthTag && (
              <span className="inline-flex items-center text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border text-slate-400 border-[rgba(255,255,255,0.12)]">
                {depthTag}
              </span>
            )}
            {run.letter && (
              <span className={`inline-flex items-center gap-1 text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded border ${
                run.letter === 'C'
                  ? 'text-[#F59E0B] border-[#F59E0B]/40 bg-[#F59E0B]/10'
                  : 'text-[#3b82f6] border-[#3b82f6]/40 bg-[#3b82f6]/10'
              }`}>
                {run.letter === 'C' ? 'Captain of the national team' : 'Alternate captain'}
              </span>
            )}
            </div>
          </div>
        </div>
        {run.points > 0 && (
          <div className="text-right shrink-0">
            <p className="text-lg sm:text-2xl font-black sports-font text-white leading-none">{run.points}</p>
            <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">pts</p>
          </div>
        )}
      </div>
      <RunLine run={run} />

      {done ? (
        <div ref={doneRef} className="max-w-xl mx-auto mt-6 fade-up text-center scroll-mt-3">
          <div className={`rounded-2xl border-2 p-6 sm:p-8 ${
            done.medal ? MEDAL_STYLE[done.medal].box : 'border-[rgba(255,255,255,0.1)] bg-[#101319]'
          }`}>
            {done.medal && <div className="text-5xl mb-3">{MEDAL_STYLE[done.medal].icon}</div>}
            <h3 className={`text-2xl sm:text-4xl font-black sports-font uppercase tracking-tighter mb-3 ${
              done.medal ? MEDAL_STYLE[done.medal].text : 'text-white'
            }`}>
              {done.headline}
            </h3>
            <p className="text-sm sm:text-base text-slate-300 font-sans leading-relaxed mb-5">{done.detail}</p>

            <div className="flex justify-center gap-2 flex-wrap text-[10px] sm:text-xs font-black sports-font tracking-widest">
              <span className="px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.1)] text-slate-300">
                {done.stats.games} GP
              </span>
              {player.pos === 'G' ? (
                /* A save percentage says how he played and a goals average
                   says what it cost, and a short tournament is decided on the
                   second one: three goals against across five games wins a
                   gold medal and .915 does not tell you that happened. */
                <span className="px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.1)] text-slate-300">
                  {done.stats.shots ? (done.stats.saves / done.stats.shots).toFixed(3).replace('0.', '.') : '.000'} SV%
                  {done.stats.games > 0 && ` · ${(((done.stats.shots || 0) - (done.stats.saves || 0)) / done.stats.games).toFixed(2)} GAA`}
                  {done.stats.sho > 0 && ` · ${done.stats.sho} SO`}
                </span>
              ) : isDefence(player.pos) ? (
                /* A goalie's tournament was reported in his own numbers and a
                   defenceman's in a forward's. The run simulates his plus-minus
                   game by game and it was never shown to him anywhere. */
                <span className="px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.1)] text-slate-300">
                  {done.stats.g + done.stats.a} PTS · {done.stats.blk || 0} BLK
                </span>
              ) : (
                <span className="px-3 py-1.5 rounded-lg border border-[rgba(255,255,255,0.1)] text-slate-300">
                  {done.stats.g}G {done.stats.a}A · {done.stats.g + done.stats.a} PTS
                </span>
              )}
              <span className={`px-3 py-1.5 rounded-lg border ${
                done.fanDelta >= 0
                  ? 'text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30'
                  : 'text-[#ef4444] bg-[#ef4444]/10 border-[#ef4444]/30'
              }`}>
                {done.fanDelta > 0 ? '+' : ''}{done.fanDelta} FANS
              </span>
              {done.ovrDelta > 0 && (
                <span className="px-3 py-1.5 rounded-lg border text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30">
                  +{done.ovrDelta} OVR
                </span>
              )}
            </div>
          </div>
          <button onClick={handleLeave} className="btn-primary w-full py-4 rounded-xl mt-5 sports-font tracking-widest text-base sm:text-lg cursor-pointer">
            LEAVE THE TOURNAMENT
          </button>
        </div>
      ) : (
        <>
          {/* THE MATCHUP */}
          <div ref={matchupRef} className="bg-[#101319] border border-[rgba(255,255,255,0.065)] rounded-xl px-4 py-3 mt-3 mb-4 sm:mb-5 scroll-mt-3">
            <div className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] text-[#3b82f6] mb-1">
                  {round?.label}
                </p>
                <div className="flex items-center gap-2 min-w-0">
                  <Flag nation={nat} />
                  <span className="text-sm sm:text-lg font-black text-white sports-font uppercase break-words">
                    {nat?.id || player.nat}
                  </span>
                  <span className="text-[10px] font-black text-[#7f899b] uppercase">vs</span>
                  <Flag nation={round?.opponent} />
                  <span className="text-sm sm:text-lg font-black text-slate-300 sports-font uppercase break-words">
                    {round?.opponent?.name || round?.opponent?.id}
                  </span>
                </div>
              </div>
              <span className={`shrink-0 text-[8px] sm:text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded border ${
                round?.kind === 'knockout'
                  ? 'text-[#ef4444] bg-[#ef4444]/10 border-[#ef4444]/30'
                  : 'text-slate-400 bg-[#151a22] border-[rgba(255,255,255,0.08)]'
              }`}>
                {round?.kind === 'knockout' ? 'Win or go home' : 'Group'}
              </span>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-3 mt-2.5 pt-2.5 border-t border-[rgba(255,255,255,0.06)]">
              <span className="shrink-0 text-[9px] font-black uppercase tracking-[0.18em] text-slate-400">{note[0]}</span>
              <span className="text-[11px] sm:text-xs text-slate-300 font-sans leading-snug">{note[1]}</span>
            </div>
          </div>

          {lastChance ? (
            /* LAST CHANCE. The one moment gets the whole width. */
            <div className="max-w-2xl mx-auto fade-up">
              <div className="text-center mb-4">
                <p className="text-sm sm:text-base font-black uppercase tracking-widest text-[#ef4444] sports-font">
                  They read it
                </p>
                <p className="text-xs sm:text-sm text-slate-400 font-sans mt-1">
                  {round.label} and your play went nowhere. One moment left to save the tournament.
                </p>
              </div>
              <div ref={lastChanceRef} className="bg-[#101319] border border-[#ef4444]/40 p-4 sm:p-6 rounded-xl shadow-2xl scroll-mt-3">
                {lastChance === 'breakaway' && <BreakawayGame {...mgProps} />}
                {lastChance === 'faceoff' && <FaceoffGame {...mgProps} />}
                {lastChance === 'deflection' && <DeflectionGame {...mgProps} />}
                {lastChance === 'shootout' && <ShootoutGame {...mgProps} />}
                {lastChance === 'onetimer' && <OneTimerGame {...mgProps} />}
                {lastChance === 'crease' && <CreaseGame {...mgProps} />}
                {lastChance === 'shotblock' && <ShotBlockGame {...mgProps} />}
                {lastChance === 'breakout' && <BreakoutGame {...mgProps} />}
                {lastChance === 'screened' && <ScreenedShotGame {...mgProps} />}
                {lastChance === 'zone_battle' && <ZoneBattleGame {...mgProps} />}
                {lastChance === 'hit' && <OpenIceHitGame {...mgProps} />}
                {lastChance === 'deke' && <DekeGame {...mgProps} />}
                {lastChance === 'rebound' && <ReboundGame {...mgProps} />}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
            {strip}
            <div className="flex flex-col gap-5 sm:grid sm:grid-cols-[minmax(0,232px)_minmax(0,1fr)] sm:gap-6 sm:items-start">
              {/* THE GAME: the plays, or the card for a game you watched or
                  just played, with the button under it. */}
              <div className="sm:col-start-2 sm:row-start-1 min-w-0 flex flex-col gap-3">
                {!outcome && !sitting ? (
                  <>
                    <div className="text-center sm:text-left flex flex-col gap-2">
                      <div className="sm:hidden">
                        <p className="text-sm font-black uppercase tracking-widest text-white sports-font">
                          {PICK_PROMPT[player.pos] || 'Pick the play.'}
                        </p>
                        <p className="text-[11px] text-[#8c96a8] font-sans mt-1.5">{scoutedLine}</p>
                      </div>
                      {run.seesFavourite && (
                        <p className="text-[10px] sm:text-[11px] text-[#38bdf8] font-sans">
                          This group has run one of these plays a thousand times together. It doesn't matter if the other team knows it's coming.
                        </p>
                      )}
                      {legend}
                    </div>

                    {cards(true)}
                  </>
                ) : (
                  <>
                    <div className="hidden sm:block">{legend}</div>
                    <div className="grid">
                      <div className="hidden sm:block [grid-area:1/1] opacity-[0.18] grayscale pointer-events-none" aria-hidden="true" inert>
                        {cards(false)}
                      </div>
                      <div className="[grid-area:1/1] self-center sm:self-start sm:px-6 text-center fade-up">
                        {outcome ? (
                          <div className="rounded-xl bg-[#0a0d12]">
                            <div className={`rounded-xl border-2 p-5 sm:p-6 ${
                              outcome.survived ? 'border-[#22E748]/50 bg-[#22E748]/[0.06]' : 'border-[#ef4444]/50 bg-[#ef4444]/[0.06]'
                            }`}>
                              <p className={`sm:hidden text-xl font-black sports-font uppercase tracking-tighter ${
                                outcome.survived ? 'text-[#22E748]' : 'text-[#ef4444]'
                              }`}>
                                {outcome.entry.score} {outcome.survived ? 'WIN' : 'LOSS'}
                              </p>
                              <p className="sm:hidden text-xs text-slate-300 font-sans mt-2 leading-relaxed">{outcomeLine}</p>
                              <div className="flex justify-center gap-2 flex-wrap mt-4 sm:mt-0 text-[10px] font-black sports-font tracking-widest">
                                {outcome.sat ? (
                                  <span className="px-2.5 py-1 rounded border border-[rgba(255,255,255,0.1)] text-slate-400">
                                    Didn't play
                                  </span>
                                ) : player.pos === 'G' ? (
                                  <span className="px-2.5 py-1 rounded border border-[rgba(255,255,255,0.1)] text-slate-300">
                                    {outcome.entry.line.saves}/{outcome.entry.line.shots} SAVES
                                    {' · '}{Math.max(0, (outcome.entry.line.shots || 0) - (outcome.entry.line.saves || 0))} GA
                                  </span>
                                ) : isDefence(player.pos) ? (
                                  <span className="px-2.5 py-1 rounded border border-[rgba(255,255,255,0.1)] text-slate-300">
                                    {outcome.entry.line.g}G {outcome.entry.line.a}A · {outcome.entry.line.blk || 0} BLK
                                  </span>
                                ) : (
                                  <span className="px-2.5 py-1 rounded border border-[rgba(255,255,255,0.1)] text-slate-300">
                                    {outcome.entry.line.g}G {outcome.entry.line.a}A
                                  </span>
                                )}
                                {outcome.entry.line?.soWinner && (
                                  <span className="px-2.5 py-1 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 text-[#F59E0B]">
                                    SHOOTOUT WINNER
                                  </span>
                                )}
                                {outcome.entry.pts > 0 && (
                                  <span className="px-2.5 py-1 rounded border border-[#22E748]/30 bg-[#22E748]/10 text-[#22E748]">
                                    +{outcome.entry.pts} PTS
                                  </span>
                                )}
                              </div>
                            </div>
                            {/* WHAT THEY'RE SAYING. The reporters' posts on the game, his
                                night first. Left-aligned like a feed, because that's what
                                it is. */}
                            {!outcome.sat && outcome.tweets?.length > 0 && (
                              <div className="mt-3 flex flex-col gap-2 text-left">
                                {outcome.tweets.map((t, i) => (
                                  <div key={i} className="flex gap-3 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#101319] p-3">
                                    <div className="w-8 h-8 shrink-0 rounded-full bg-[rgba(255,255,255,0.08)] flex items-center justify-center text-[11px] font-black text-slate-300 sports-font">
                                      {t.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-xs leading-tight">
                                        <span className="font-bold text-white">{t.name}</span>{' '}
                                        <span className="text-[#8c96a8] break-all">{t.handle}</span>
                                      </p>
                                      <p className="text-xs sm:text-sm text-slate-300 font-sans mt-1 leading-snug break-words">{t.text}</p>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}

                          </div>
                        ) : (
                          <div className="sm:hidden rounded-xl bg-[#0a0d12]">
                            <div className="rounded-xl border border-[rgba(255,255,255,0.1)] bg-[#101319] p-5">
                              <p className="text-lg font-black sports-font uppercase tracking-tight text-slate-200">{scratchedTitle}</p>
                              <p className="text-xs text-slate-400 font-sans mt-2 leading-relaxed">{scratchedLine}</p>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}
                {!outcome && !sitting && (
                  <p className="text-[10px] text-[#8c96a8] font-sans leading-snug -mt-1">
                    The timeout shows you one play they've scouted. It needs 75 teammate trust or a letter, and it's one per tournament, never in the final.
                  </p>
                )}
              </div>

              {/* THE TOURNAMENT: the group, the road and the rules. Never
                  moves on a wide screen, because nothing above it changes size. */}
              <div className="sm:col-start-1 sm:row-start-1 min-w-0 flex flex-col gap-4">
                {run.group && <GroupTable run={run} nations={safeNationalities} />}
                {/* THE ROAD. A row a game: the opponent, the play you ran (or the
                    press box) under it in grey, and the result. Tonight's game,
                    or the next one after a result, closes the list. */}
                {(() => {
                  const ahead = outcome ? nextRound : round;
                  if (!run.road.length && !ahead) return null;
                  const cell = 'grid grid-cols-[2.75rem_minmax(0,1fr)_auto] items-center gap-2 px-2.5 py-2';
                  return (
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8] mb-1">The road</p>
                      <div className="rounded-lg border border-[rgba(255,255,255,0.065)] bg-[#0a0d12] overflow-hidden text-left">
                        {run.road.map((r, i) => {
                          const play = book.find(x => x.id === r.playId);
                          return (
                            <div key={`${r.key}-${i}`} className={`${cell} ${i ? 'border-t border-[rgba(255,255,255,0.065)]' : ''}`}>
                              <span className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">{r.short}</span>
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 min-w-0">
                                  <Flag nation={r.opponent} className="w-4 h-3 shrink-0" />
                                  <span className="break-words min-w-0">{r.opponent?.name || r.opponent?.id}</span>
                                </div>
                                {(play || r.sat) && (
                                  <p className="text-[11px] text-[#8c96a8] font-sans mt-0.5">{play ? play.name : isG ? 'On the bench' : 'Press box'}</p>
                                )}
                              </div>
                              <span className="text-xs font-black sports-font whitespace-nowrap text-slate-200">
                                <span className={r.won ? 'text-[#22E748]' : 'text-[#ef4444]'}>{r.won ? 'W' : 'L'}</span> {r.score}
                              </span>
                            </div>
                          );
                        })}
                        {ahead && (
                          <div className={`${cell} ${run.road.length ? 'border-t border-[rgba(255,255,255,0.065)]' : ''}`}>
                            <span className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">{ahead.short}</span>
                            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300 min-w-0">
                              {ahead.opponent && <Flag nation={ahead.opponent} className="w-4 h-3 shrink-0" />}
                              <span className="break-words min-w-0">{ahead.opponent ? (ahead.opponent.name || ahead.opponent.id) : ahead.label}</span>
                            </div>
                            <span className={`text-[9px] font-black uppercase tracking-widest ${outcome ? 'text-[#8c96a8]' : 'text-[#F59E0B]'}`}>{outcome ? 'Next' : 'Tonight'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div>
                  <p className="text-[9px] font-black uppercase tracking-[0.18em] text-[#8c96a8] mb-1 px-1">How It Works</p>
                  <p className="text-[11px] text-slate-400 font-sans leading-snug px-1">
                    Every game is one read: pick a play, and hope their video staff hasn't already picked it apart. Every play you run gets watched, and they look there first next time.
                  </p>
                </div>
              </div>
            </div>
            </div>
          )}

          {/* On a phone, the same button pinned to the bottom of the screen. */}
          {!lastChance && (
            <div className="sm:hidden sticky bottom-0 z-30 -mx-4 mt-4 -mb-4 px-4 pt-6 pb-[max(1rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[#040505] via-[#040505]/95 to-transparent">
              {actionButton}
            </div>
          )}
        </>
      )}
    </div>
  );
}
