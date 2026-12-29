// International duty, played as one run on one screen: the game in front of you
// and the plays to pick from, with the group and the road so far beside them.

import { useState, useMemo, useRef, useCallback, useEffect, useLayoutEffect } from 'react';
import { useAppContext } from '../AppContext';
import medal from '../art/medal.svg?raw';
import { getPlaybook, PICK_PROMPT, viewFor } from '../data/intlPlaybook';
import { nightLine } from '../data/intlLines';
import { getMinigamePool, interactiveMinigames } from '../data/minigames';
import LivePlay from '../components/minigame/LivePlay';
import { title } from '../components/minigame/frame';
import { Art, Band, Go, Page, Press, Stat, Tag, Title } from '../home/kit';
import { BLUE, ground } from '../home/look';
import { say, signed, titled } from '../home/words';
import { useSlide } from '../home/turn';
import { nationLook } from '../utils/clubLook';
import { nationKits } from '../utils/kits';
import { Sides } from '../components/rink/sides';
import { DIVISIONS, nationOf } from '../utils/iihf';
import { flagFor } from '../utils/peers';
import { getStakes } from '../utils/stakes';
import { isDefence } from '../utils/production';
import {
  nationalTrust, prepareRound, resolvePick, advanceRun, commitRun, sitsOut, resolveSat, groupTable
} from '../utils/intlRun';
import PlayCard from '../components/PlayCard';
import { LetterScreen } from './ArrivalScreen';

const GAME_TYPE_TO_KEY = {
  breakaway: 'breakaway', faceoff: 'faceoff', deflect: 'deflection', shootout: 'shootout',
  onetimer: 'onetimer', crease: 'crease', block: 'shotblock', breakout: 'breakout',
  screened: 'screened', zone_battle: 'zone_battle', hit: 'hit', deke: 'deke', rebound: 'rebound'
};

const MEDAL = {
  Gold: { '--rim': '#E3A008', '--metal': '#FFCB3D', '--star': '#B87900' },
  Silver: { '--rim': '#8E9BA8', '--metal': '#DCE3E9', '--star': '#66727F' },
  Bronze: { '--rim': '#8A4B1F', '--metal': '#D08A4F', '--star': '#6E3A16' }
};
const WORD = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];
const TITLE = { wjc: 'World Juniors', olympics: 'Winter Olympics', worlds: 'World Championship' };
const short = (s) => (s.length > 3 ? s.charAt(0) + s.slice(1).toLowerCase() : s);
const DARK = '#0E318F';

function Flag({ nation, className = 'w-7 h-5' }) {
  if (!nation?.img) return <span className={`${className} inline-block shrink-0 bg-[#8E9BA8]`} />;
  return <img src={nation.img} alt="" className={`${className} object-cover shrink-0`} />;
}

/** The group as it stands, everybody's games included, in the order the IIHF ranks it. A place that leads somewhere has its number in colour. */
function GroupTable({ run }) {
  const rows = groupTable(run);
  if (!rows.length) return null;
  const last = rows.length - 1;
  const zoneOf = (i) => (run.isOlympics ? i === 0 && 'up' : run.isTopDiv ? (i < 3 ? 'up' : i === last && 'down') : (i === 0 ? 'up' : i === last && 'down'));
  const legend = run.isOlympics ? [['up', 'Skips the qualification playoff']]
    : run.isTopDiv ? [['up', 'Through'], ['down', 'Relegation game']]
      : [['up', 'Plays for promotion'], ['down', 'Plays to stay up']];
  const tone = { up: '#0A7A3D', down: '#C2122B' };
  return (
    <section className="mb-6">
      <h2 className="head text-[21px] web:text-[24px] leading-[1.1] mb-2.5">The Group</h2>
      <div className="flex text-[14px] font-semibold pr-3 pb-1" aria-hidden="true"><span className="flex-1">Nation</span><span className="w-[34px] text-right">GP</span><span className="w-[42px] text-right">PTS</span></div>
      <ol className="list-none flex flex-col gap-[3px]">
        {rows.map((r, i) => {
          const nation = nationOf(r.id), me = r.id === run.group.meId;
          return (
            <li key={r.id} className={`flex items-stretch min-h-10 pr-3 text-[16px] web:text-[17px] leading-[1.15] ${me ? 'bg-white text-ink font-extrabold' : 'font-semibold'}`} style={me ? undefined : { background: DARK }}>
              <b className="w-[34px] shrink-0 mr-2.5 flex items-center justify-center text-white" style={{ background: tone[zoneOf(i)] || '#46505C' }}>{i + 1}</b>
              <span className="flex-1 min-w-0 flex items-center gap-[9px] py-1"><Flag nation={nation} />{nation?.name || r.name || r.id}</span>
              <span className="w-[34px] flex items-center justify-end font-medium">{r.gp}</span><b className="head w-[42px] flex items-center justify-end text-[21px]">{r.pts}</b>
            </li>
          );
        })}
      </ol>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[14px] font-semibold">
        {legend.map(([z, label]) => <span key={z} className="flex items-center gap-[7px]"><span aria-hidden="true" className="w-3.5 h-3.5" style={{ background: tone[z] }} />{label}</span>)}
      </p>
    </section>
  );
}

const STOP = 'w-[60px] shrink-0 self-center text-center text-[14px]';

/** Every game so far: the opponent, the play you ran under it and the score. Tonight's game closes the list. */
function Road({ run, book, ahead, next, goalie }) {
  if (!run.road.length && !ahead) return null;
  return (
    <section className="mb-6">
      <h2 className="head text-[21px] web:text-[24px] leading-[1.1] mb-2.5">Your Road</h2>
      <ol className="list-none flex flex-col gap-[3px]">
        {run.road.map((r, i) => {
          const play = book.find(x => x.id === r.playId), [score, extra] = String(r.score).split(' ');
          return (
            <li key={`${r.key}-${i}`} className="flex items-stretch min-h-[50px]" style={{ background: DARK }}>
              <b className={STOP}>{short(r.short)}</b><Flag nation={r.opponent} className="w-7 h-5 self-center" />
              <span className="flex-1 min-w-0 mx-[9px] py-1 self-center text-[16px] leading-[1.2] font-bold">{r.opponent?.name || r.opponent?.id}{(play || r.sat) && <span className="block text-[14px] font-medium">{play ? titled(play.name) : goalie ? 'On the Bench' : 'Press Box'}</span>}</span>
              <b className="head w-[58px] shrink-0 flex flex-col items-center justify-center text-[19px] leading-[1.05]" style={{ background: r.won ? '#0A7A3D' : '#C2122B' }}><span className="sr-only">{r.won ? 'Won' : 'Lost'}</span>{score}{extra && <span className="text-[13px]">{extra}</span>}</b>
            </li>
          );
        })}
        {ahead && (
          <li className="flex items-center min-h-[50px] pr-3 py-1 bg-white text-ink">
            <b className={STOP}>{short(ahead.short)}</b>{ahead.opponent && <Flag nation={ahead.opponent} />}
            <span className="flex-1 min-w-0 ml-[9px] text-[16px] leading-[1.2] font-bold">{ahead.opponent ? (ahead.opponent.name || ahead.opponent.id) : titled(ahead.label)}<span className="block text-[14px] font-medium">{next ? 'Next' : 'Tonight'}</span></span>
          </li>
        )}
      </ol>
    </section>
  );
}

export default function IntlTournamentScreen() {
  const {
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

  const trust = nationalTrust(player, run);

  // The one ability on the screen: a timeout to get the scouting report. It is
  // the captain's call, so it is gated on the room trusting you, and it is gone
  // once the final starts, when there is nothing left to learn.
  const canTimeout =
    !run.timeoutUsed && !outcome && !done &&
    round && round.key !== 'FINAL' && round.key !== 'DECIDER' &&
    (trust >= 75 || !!run.letter);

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
    setOutcome({ ...res, advanced });
    setRun(res.nextRun);
  }, [run, player, board]);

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

  const medalGame = ['FINAL', 'BRONZE'].includes(round?.key);
  const deciderGame = ['DECIDER', 'RELEG'].includes(round?.key);
  const stageRule = !round || round.kind === 'group' ? null
    : deciderGame ? "Pick a scouted play and it's over. There's no overtime to save you in this one."
      : medalGame ? "A medal game. Pick a scouted play and it's over. There's no overtime to save you in this one."
        : run?.escapeUsed
          ? "Pick a scouted play and you're out. You've already had your overtime."
          : "Pick a scouted play and the game goes to overtime. That can only happen once in the tournament. After that, you're out.";

  // The next game is another screen, and so are the letter, the last chance and
  // how it ended. A result only comes in where the board was.
  const boardRef = useRef(null);
  const at = [round?.key, !!lastChance, !!done, !!run.letterIsNew].join();
  const was = useRef(at);
  useSlide(`${at}|${!!outcome}`, () => {
    const whole = was.current !== at;
    was.current = at;
    return whole ? document.getElementById('main') : boardRef.current;
  });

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

  const [onIce, setOnIce] = useState(false);
  const handleLastChance = (isWin) => {
    if (lockRef.current) return;
    lockRef.current = true;
    const kind = lastChance;
    setLastChance(null);
    setOnIce(false);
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

  const clubs = nationKits({ id: player.nat, flag: flagFor(player.nat) }, { id: round?.opponent?.id, flag: round?.opponent?.img });

  // Where he stands on this roster, in the line under the title: the extra man,
  // until a night off the bench gets him in for good.
  const depthTag = run.depth && run.promoted ? (isG ? 'Starting goalie' : 'In the lineup')
    : run.depth ? (isG ? 'Backup goalie' : `Extra ${isDefence(player.pos) ? 'defenceman' : 'forward'}`)
    : null;


  // Being the extra man is said once, on the first game. A letter has a page of its own before it.
  const note = run.depth && !run.promoted && run.road.length === 0 && !outcome
      ? [isG ? 'The Backup Goalie' : 'The Extra Man', isG
        ? `You made the team as ${countryName}${countryName.endsWith('s') ? "'" : "'s"} backup. The starter has the net, and you'll get at least one group game.`
        : `You made the team as the extra ${isDefence(player.pos) ? 'defenceman' : 'forward'}, so you'll sit out some of the group games.`]
      : null;

  // What comes after this result: the last line of the road.
  const nextRound = outcome && !outcome.advanced.finish ? outcome.advanced.rounds[outcome.advanced.index] : null;
  const scoutedLine = board.scoutedIds.length === 1
    ? `They've scouted one of these nine plays.${stageRule ? '' : ' Pick it and you lose.'}`
    : `They've scouted ${WORD[board.scoutedIds.length] || board.scoutedIds.length} of these nine plays.`;
  const outcomeLine = outcome ? (outcome.sat
    ? (outcome.survived
      ? (isG ? 'The starter got it done, and you watched it from the end of the bench.' : 'They won it without you. You watched from the press box.')
      : outcome.advanced.finish
        ? (isG ? 'You watched from the bench as the tournament ended.' : 'You watched from the press box as the tournament ended.')
        : (isG ? "They lost. The coach found you after the game to tell you that you're starting in the next one." : "They lost, and you're back in the lineup for the next one."))
    : nightLine({ goalie: isG, clean: outcome.clean, rescued: outcome.entry.rescued, play: picked.name, at: run.year + player.name.length + run.road.length }))
    + (outcome.earnedSpot && !outcome.advanced.finish ? (isG
      ? ' The coaches liked what they saw, and the net is yours for the next one.'
      : ` ${outcome.entry.line.g + outcome.entry.line.a} points tonight, and you're in the lineup for the next one.`) : '')
    : '';
  const scratchedTitle = isG ? "You're the Backup Tonight" : "You're Scratched Tonight";
  const scratchedLine = isG
    ? (round?.kind === 'knockout'
      ? 'The starter has the net for the knockout games. You open the door at the end of the bench and wait for your chance.'
      : 'The coaches went with the starter. You get a group game of your own, and a loss here would be your way in.')
    : "You're the extra man on this roster, and tonight you watch from the press box. If they lose, you're the first one back in.";
  const look = nationLook(player.nat, flagFor(player.nat));

  if (run.letterIsNew && !run.road.length && !outcome && !done) return (
    <LetterScreen player={player} letter={run.letter} country={{ name: countryName, look }} next="Start the Tournament"
                  onDone={() => { setRun(r => ({ ...r, letterIsNew: false })); window.scrollTo(0, 0); }} />
  );

  // LAST CHANCE. They read the play, and one moment is left to save it.
  if (lastChance && !done) {
    const type = Object.keys(GAME_TYPE_TO_KEY).find(k => GAME_TYPE_TO_KEY[k] === lastChance);
    const game = interactiveMinigames.find(m => m.gameType === type);
    return (
      <LivePlay
        type={type}
        clubs={clubs}
        difficulty={stakes.difficulty}
        name={game.title}
        story={game.read}
        lead={`${round.label}, and your play went nowhere. You have one moment left to save the tournament.`}
        when={`${title(round.label.toLowerCase())}, They Read It`}
        club={nationLook(player.nat, flagFor(player.nat))}
        versus={round.opponent && { name: round.opponent.name || round.opponent.id, crest: round.opponent.img }}
        started={onIce}
        onStart={() => setOnIce(true)}
        onComplete={handleLastChance}
      />
    );
  }

  if (done) {
    const s = done.stats;
    const cells = isG
      ? [{ v: s.games, l: 'Games' }, { v: s.shots ? (s.saves / s.shots).toFixed(3).slice(1) : '.000', l: 'Save %' },
        { v: s.games > 0 ? (((s.shots || 0) - (s.saves || 0)) / s.games).toFixed(2) : '0.00', l: 'GAA' }, { v: s.sho || 0, l: 'Shutouts' }]
      : [{ v: s.games, l: 'Games' }, { v: s.g, l: 'Goals' }, { v: s.a, l: 'Assists' }, { v: s.g + s.a, l: 'Points' }, { v: s.pm ? signed(s.pm) : 0, l: '+/-' },
        isDefence(player.pos) && { v: s.blk || 0, l: 'Blocks' }, { v: s.sog || 0, l: 'Shots' }].filter(Boolean);
    const all = [...cells, { v: signed(done.fanDelta) || 0, l: 'Fans', bad: done.fanDelta < 0 }, done.ovrDelta > 0 && { v: `+${done.ovrDelta}`, l: 'OVR' }].filter(Boolean);
    return (
      <Page alone>
        <div ref={doneRef} className="web:flex-1 web:flex web:justify-center">
          <div className="web:flex web:w-full web:max-w-[1280px] web:min-h-[560px]">
            <section className="bleed-left bg-white shrink-0 web:w-[520px] flex justify-center overflow-hidden" style={{ '--ground': '#fff' }}>
              {done.medal
                ? <Art svg={medal} className="w-[215px] h-[280px] web:w-[408px] web:h-[530px]" style={{ ...MEDAL[done.medal], '--a': look.bg, '--b': look.deep.bg }} />
                : <span className="py-9 web:self-center"><Flag nation={nat} className="w-[230px] h-[154px] web:w-[380px] web:h-[254px] shadow-[0_0_0_1px_#D5DFEE]" /></span>}
            </section>
            <section className="bleed-right flex-1 min-w-0 px-4 py-6 web:px-12 web:py-10 flex flex-col justify-center" style={ground(look)}>
              <Title size={86} phone={40}>{done.medal ? `${done.medal} for ${countryName}` : titled(done.headline)}</Title>
              <p className="head mt-3 web:mt-5 text-[17px] web:text-[20px] leading-[1.2]">{TITLE[minigameContext] || 'World Championship'}, {run.year}</p>
              <p className="mt-2 text-[17px] web:text-[21px] leading-[1.45] font-medium">{say(done.detail)}</p>
              {done.moves && (
                <dl className="mt-4 web:mt-5 flex flex-wrap gap-x-8 gap-y-3">
                  {[[`Down to ${DIVISIONS[done.movesAt + 1]}`, done.moves[0]], [done.movesAt ? 'Up to Division I-A' : 'Up to the Top Division', done.moves[1]]].map(([l, ids]) => (
                    <div key={l}>
                      <dt className="label text-[14px] web:text-[16px] leading-[1.2]">{l}</dt>
                      <dd className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1">{ids.map(id => <span key={id} className="flex items-center gap-2 text-[16px] web:text-[18px] font-extrabold"><Flag nation={nationOf(id)} />{nationOf(id)?.name}</span>)}</dd>
                    </div>
                  ))}
                </dl>
              )}
              <ol className="list-none mt-5 web:mt-7 grid gap-1 web:gap-1.5" style={{ gridTemplateColumns: `repeat(${run.road.length}, minmax(0, 1fr))` }}>
                {run.road.map((r, i) => {
                  const [score, extra] = String(r.score).split(' ');
                  return (
                    <li key={`${r.key}-${i}`} className="py-2.5 web:py-3 text-center" style={ground(look.deep)}>
                      <span className="block text-[14px] web:text-[16px] leading-[1.15] font-bold">{short(r.short)}</span><span className="flex justify-center my-1.5"><Flag nation={r.opponent} className="w-[30px] h-[21px] web:w-[42px] web:h-[30px]" /></span>
                      <b className="head text-[18px] web:text-[25px] leading-none">{score}</b>{extra && <span className="block text-[13px] web:text-[14px] font-bold">{extra}</span>}
                      <span className="sr-only">{`${r.won ? 'Won' : 'Lost'} against ${r.opponent?.name || r.opponent?.id}`}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          </div>
        </div>
        <Band inner="py-5 web:py-0 web:min-h-[180px] web:flex web:items-center web:gap-10">
          <div className="flex-1 grid grid-cols-4 gap-y-4 web:flex web:justify-between">{all.map(c => <Stat key={c.l} v={c.v} l={c.l} size={`text-[26px] web:text-[42px] ${c.bad ? 'text-bad' : ''}`} />)}</div>
          <Go onClick={handleLeave} className="max-web:mt-5 web:!w-[410px] web:!min-h-[104px] max-web:!text-[20px] web:!text-[22px] web:!pl-7 shrink-0">Leave the Tournament</Go>
        </Band>
      </Page>
    );
  }

  const live = !outcome && !sitting;
  const line = outcome?.entry?.line || {};
  const cells = !outcome || outcome.sat ? [] : isG
    ? [[line.saves || 0, 'Saves'], [Math.max(0, (line.shots || 0) - (line.saves || 0)), 'Goals Against'], [line.shots ? (line.saves / line.shots).toFixed(3).replace(/^0/, '') : '.000', 'Save %']]
    : [[line.g || 0, 'Goals'], [line.a || 0, 'Assists'], [line.pm ? signed(line.pm) : 0, '+/-'], [line.sog || 0, 'Shots'], ...(isDefence(player.pos) ? [[line.blk || 0, 'Blocks']] : [])];
  const roleLine = [`${TITLE[minigameContext] || 'World Championship'}, ${run.year}`, depthTag].filter(Boolean).join(', ');
  const heading = titled(/^(group|game)/i.test(round?.label || '') ? round.label : `The ${String(round?.label || '').replace(/^the /i, '')}`);
  return (
    <Page>
      <div className="web:flex-1 web:flex web:justify-center w-full">
        <div ref={matchupRef} className="scroll-mt-3 w-full web:max-w-[1280px] web:flex web:flex-row-reverse">
          <div className="flex-1 min-w-0 web:flex web:flex-col">
          <header className="px-4 py-5 web:px-10 web:pt-7 web:pb-0 max-web:bg-blue max-web:text-white flex flex-col-reverse web:flex-row web:items-start web:justify-between gap-4">
            <div className="min-w-0 web:flex-1">
              <Title size={40} phone={34} className={heading.length > 18 ? 'max-web:whitespace-nowrap' : 'whitespace-nowrap'}>{heading}</Title>
              <p className="head mt-1.5 web:mt-2.5 text-[17px] web:text-[19px] leading-[1.2]">{roleLine}</p>
            </div>
            <div className="flex items-center gap-3 web:gap-[18px] shrink-0">
              <Flag nation={nat} className="w-[84px] h-[60px]" /><b className="head text-[17px] web:text-[24px]">vs.</b><Flag nation={round?.opponent} className="w-[84px] h-[60px]" />
              <span className="sr-only">{`${nat?.name || countryName} against ${round?.opponent?.name || round?.opponent?.id}`}</span>
            </div>
          </header>

          <div ref={boardRef} className="web:flex-1 px-4 py-4 web:px-10 web:pt-4 web:pb-6 min-w-0 web:flex web:flex-col">
            {live ? (
              <>
                <div className="flex flex-col-reverse web:flex-row web:items-start web:justify-between gap-3 web:gap-8">
                  <div className="web:max-w-[640px] text-[16px] web:text-[18px] leading-[1.42] font-medium">
                    {note && <p className="mb-2"><b className="head">{note[0]}.</b> {say(note[1])}</p>}
                    <p>{say(`${PICK_PROMPT[player.pos] || 'Pick the play.'} ${scoutedLine}${stageRule ? ` ${stageRule}` : ''}`)}</p>
                    {run.seesFavourite && <p className="mt-1.5">{say("This group has run one of these plays a thousand times together. It doesn't matter if the other team knows it's coming.")}</p>}
                  </div>
                  {round?.kind === 'knockout' && <span className="shrink-0"><Tag bg="#C2122B">Win or Go Home</Tag></span>}
                </div>
                <Sides.Provider value={clubs}>
                  <div className="mt-4 web:mt-5 grid grid-cols-3 gap-2 web:gap-3">
                    {board.options.map(play => (
                      <PlayCard key={play.id} play={play} onPick={handlePick} view={viewFor(player.pos)} wears={clubs.mine}
                                state={(run.seesFavourite && run.favourite === play.id) ? 'favourite' : board.flagged === play.id ? 'flagged' : run.usedPlays.includes(play.id) ? 'tape' : 'open'} />
                    ))}
                  </div>
                </Sides.Provider>
                <div className="mt-4 web:mt-5 flex flex-col web:flex-row web:items-center gap-3 web:gap-4">
                  {canTimeout && <Press onClick={useTimeout} className="web:!text-[19px] web:min-h-[56px] web:!px-7 shrink-0">Call a Timeout</Press>}
                  <div className="text-[16px] leading-[1.4] font-medium"><p>{say(canTimeout ? "It shows you one play they've scouted. One per tournament, never in the final."
                    : run.timeoutUsed ? 'Your timeout is spent. You get one per tournament.' : `A timeout shows you one play they've scouted. It takes a letter, or a relationship rating of 75 with your national team. You're at ${trust}. You can't call one in the final.`)}</p>
                    {board.options.some(o => run.usedPlays.includes(o.id)) && <p className="mt-1.5">{say("You can use a play again, but they're more likely to have scouted it, so they know what's coming.")}</p>}</div>
                  <p className="flex gap-3 web:gap-3.5 web:shrink-0 web:ml-auto text-[15px] font-bold [&_svg]:w-6" aria-label="What the lines mean">
                  <span className="flex items-center gap-2"><i aria-hidden="true" className="w-[18px] h-[18px] rounded-full border-[3px] border-good p-[2px] [background-clip:content-box] bg-bad" />You</span>
                  <span className="flex items-center gap-2"><svg viewBox="0 0 30 8" className="w-[30px] h-2" aria-hidden="true"><path d="M0 4H30" stroke="#0A7A3D" strokeWidth="3" /></svg>Skating</span>
                  <span className="flex items-center gap-2"><svg viewBox="0 0 30 8" className="w-[30px] h-2" aria-hidden="true"><path d="M0 4H30" stroke="#1D5FD0" strokeWidth="3" strokeDasharray="6 4" /></svg>Pass</span>
                  <span className="flex items-center gap-2"><svg viewBox="0 0 30 8" className="w-[30px] h-2" aria-hidden="true"><path d="M0 4Q4 -2 8 4T16 4T24 4T30 4" fill="none" stroke="#C76A00" strokeWidth="2.6" /></svg>Shot</span>
                </p>
                </div>
              </>
            ) : (
              <div className="bg-white px-4 py-6 web:px-10 web:py-10 web:flex-1 flex flex-col justify-between gap-7" role="status">
                <div>
                  {outcome ? (
                    <p className="flex items-center gap-4 web:gap-6">
                      <b className="wide text-[60px] web:text-[120px] leading-[.9] whitespace-nowrap">{String(outcome.entry.score).split(' ')[0]}</b>
                      <span><b className="head block px-3 py-1.5 web:px-4 web:py-2 text-[20px] web:text-[28px] leading-[1.1] text-white w-fit" style={{ background: outcome.survived ? '#0A7A3D' : '#C2122B' }}>{outcome.survived ? 'Win' : 'Loss'}</b>
                        <span className="head block mt-1.5 text-[15px] web:text-[18px] leading-[1.2]">{[String(outcome.entry.score).split(' ')[1]?.replace('OT', 'Overtime').replace('SO', 'Shootout'), outcome.entry.pts > 0 && `${outcome.entry.pts} group points`].filter(Boolean).join(', ')}</span></span>
                    </p>
                  ) : <h2 className="wide text-[32px] web:text-[52px] leading-[1]">{say(scratchedTitle)}</h2>}
                  <p className="mt-5 web:mt-8 max-w-[640px] text-[17px] web:text-[21px] leading-[1.45] font-medium">{say(outcome ? outcomeLine : scratchedLine)}{line.soWinner ? ' You scored the shootout winner.' : ''}</p>
                  {cells.length > 0 && <div className="mt-6 web:mt-9 flex flex-wrap gap-x-6 gap-y-3 web:gap-x-12">{cells.map(([v, l]) => <Stat key={l} v={v} l={l} />)}</div>}
                </div>
                <Go onClick={outcome ? handleContinue : handleWatch}>{!outcome ? 'Watch the Game' : outcome.advanced.finish ? 'See How It Ended' : 'Next Game'}</Go>
              </div>
            )}
          </div>
          </div>

          <aside data-still className="bleed-left bg-blue text-white px-4 py-6 web:w-[400px] web:shrink-0 web:px-10 web:py-7" style={{ '--ground': BLUE.bg }}>
            {run.group && <GroupTable run={run} />}
            <Road run={run} book={book} goalie={isG} next={!!outcome} ahead={outcome ? nextRound : round} />
            {/* By the knockouts he knows how it works, and the road needs the room. */}
            {run.road.length < 3 && (
              <div>
                <h2 className="head text-[21px] web:text-[24px] leading-[1.1] mb-2">How It Works</h2>
                <p className="text-[16px] leading-[1.42] font-medium">{say("Every game is one read: pick a play and hope their video staff hasn't already seen it. Stronger countries have scouted more of yours, and a play you've run is the first one they look for.")}</p>
                {run.group && <p className="mt-3 text-[16px] leading-[1.42] font-medium">A win is 3 points, or 2 in overtime. An overtime loss is 1.</p>}
              </div>
            )}
          </aside>
        </div>
      </div>
    </Page>
  );
}
