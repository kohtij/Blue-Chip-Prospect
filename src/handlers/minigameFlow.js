// THE MOMENTS.
//
// Picking the moment that fits where the career is, playing it, and paying
// out what the result was worth.
//
// Each one is handed what it reads from App (`app` in App.jsx) and returns
// the handler itself.
import { FO_EDGE_CAP } from '../utils/production';
import { applyOvrDelta, fanGain, recomputeOvr } from '../utils/gameHelpers';
import { applyStakesToReward, getStakes } from '../utils/stakes';
import { findMinigame, getMinigamePool } from '../data/minigames';
import { getWinsNeeded } from '../utils/appHelpers';
import { seasonYear } from '../utils/season';
import { playCard } from './handleGridClick';

export const triggerMinigame = ({
  minigameLockedRef, playerRef, proceedToNextScreen, setActiveMinigame,
  setMinigameContext, setMinigameStarted, setScreen
}) => (context = 'season', explicitId = null) => {
  const player = playerRef.current; // the live player, see setPlayer
  minigameLockedRef.current = false;
  // The random pick comes from what fits this moment, so a camp battle never
  // turns up in a final. An explicit id (the camp event asks for its own
  // battle) only has to fit the position.
  const pool = getMinigamePool(player.pos, context) || [];

  // A game that belongs to one moment is played in that moment, whatever the
  // caller said, so a camp battle sent here as 'season' still hands back to
  // the preseason when it ends.
  const askedFor = explicitId ? findMinigame(explicitId) : null;
  if (askedFor?.contexts?.length === 1) context = askedFor.contexts[0];
  
  if (explicitId) {
      const asked = findMinigame(explicitId);
      const isValidForPos = !!asked && (!asked.pos || asked.pos.includes(player.pos));
      if (isValidForPos) {
          setActiveMinigame(explicitId);
      } else {
          const pick = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)] : null;
          if (pick) setActiveMinigame(pick.id);
          else {
              setTimeout(() => proceedToNextScreen(null, context, player), 0);
              return;
          }
      }
  } else {
      if (pool.length === 0) {
          setTimeout(() => proceedToNextScreen(null, context, player), 0);
          return;
      }
      const pick = pool[Math.floor(Math.random() * pool.length)];
      setActiveMinigame(pick.id);
  }
  setMinigameContext(context);
  setMinigameStarted(false);
  setScreen('minigame');
};

// The Memorial Cup goes on the season it was won, as a new history list:
// changing the old one in place would change the player React already has.
export const withMemorialCup = (p) => {
  const hist = p.seasonHistory || [];
  if (!hist.length) return p;
  const last = hist[hist.length - 1];
  const year = last.year || seasonYear(p);
  return { ...p, seasonHistory: [...hist.slice(0, -1), { ...last, awards: [...(last.awards || []), `${year} Memorial Cup`] }] };
};

export const handleMinigameChoice = ({
  activeEvent, memCup, minigameContext, minigameLockedRef, playerRef,
  proceedToNextScreen, setMemCup, setPlayer, setSeasonEvents,
  unlockAchievement
}) => (successChance, successMsg, failMsg, reward) => {
  const player = playerRef.current; // the live player, see setPlayer
  if (minigameLockedRef.current) return;
  minigameLockedRef.current = true;
  
  const isPlayerSuccess = Math.random() < successChance;
  const isRisky = reward?.isRisky !== false; 
  
  let isWin; 
  let msg = isPlayerSuccess ? successMsg : failMsg;

  if (isRisky) {
      isWin = isPlayerSuccess;
  } else {
      const baseOdds = reward?.baseTeamChance || 0.50;
      isWin = Math.random() < (baseOdds + (isPlayerSuccess ? 0.15 : -0.15));
      
      if (isPlayerSuccess && !isWin) {
          msg = successMsg + " You did your part, and the team lost anyway.";
      } else if (!isPlayerSuccess && isWin) {
          msg = failMsg + " Your teammates bailed you out and won it anyway.";
      }
  }

  if (minigameContext === 'memcup') {
    if (isWin) {
      setMemCup(prev => ({ ...prev, status: prev.round === 0 ? 'semi_won' : 'won', lastFeedback: msg }));
      if (memCup.round === 1) {
        setPlayer(p => withMemorialCup({ ...p, stats: { ...p.stats, memCupBoost: 50, titles: (p.stats.titles || 0) + 1 } }));
        unlockAchievement('mem_cup');
      }
    } else {
      setMemCup(prev => ({ ...prev, status: 'lost', lastFeedback: msg }));
    }
    proceedToNextScreen(activeEvent, minigameContext, playerRef.current);
    return; 
  }

  // International duty does not come through here. The tournament
  // screen runs its own last-chance minigames and commits the whole run
  // itself, so a result arriving here from one of them would be settled twice.
  if (['wjc', 'olympics', 'worlds'].includes(minigameContext)) return;

  const payout = reward || { win: { fanStatus: 5 }, loss: { fanStatus: -2 } };
  const outcome = isWin ? (payout.win || {}) : (payout.loss || {});

  const withOvr = applyOvrDelta(player, outcome.ovr || 0);
  const updatedPlayer = {
    ...withOvr,
    fanStatus: fanGain(withOvr.fanStatus, outcome.fanStatus || 0),
    ovr: recomputeOvr(withOvr),
    stats: { 
        ...withOvr.stats, 
        earnings: (withOvr.stats?.earnings || 0) + (outcome.money || 0),
        careerEarnings: (withOvr.stats?.careerEarnings || withOvr.stats?.earnings || 0) + (outcome.money || 0)
    },
    relationships: {
      coach: Math.min(100, Math.max(0, (withOvr.relationships?.coach ?? 50) + (outcome.rel?.coach ?? 0))),
      teammates: Math.min(100, Math.max(0, (withOvr.relationships?.teammates ?? 50) + (outcome.rel?.teammates ?? 0))),
      media: Math.min(100, Math.max(0, (withOvr.relationships?.media ?? 50) + (outcome.rel?.media ?? 0)))
    }
  };

  setPlayer(updatedPlayer);
  setSeasonEvents(prev => {
    // THE INTRO EVENT IS NOT A THING THAT HAPPENED THIS SEASON.
    //
    // The chosen-one reveal fires at creation, before a game has been
    // played, so its feedback stays out of the season log and the first
    // recap doesn't tell him what he was told on the way in.
    if (activeEvent?.isIntroEvent) return prev;
    if (prev.length > 0 && prev[prev.length - 1].feedback === msg) return prev;
    return [...prev, { feedback: msg, effect: { fanStatus: outcome.fanStatus || 0, ovr: outcome.ovr || 0, money: outcome.money || 0 } }];
  });
  proceedToNextScreen(activeEvent, minigameContext, updatedPlayer);
};

export const handleInteractiveResult = ({
  activeEvent, memCup, playoffs, minigameContext, minigameLockedRef, playerRef,
  proceedToNextScreen, setMemCup, setMinigameContext, setPlayer, setPlayoffs,
  setScreen, setSeasonEvents, unlockAchievement
}) => (isWin, reward, successMsg, failMsg, moment = null) => {
  const player = playerRef.current; // the live player, see setPlayer
 if (minigameLockedRef.current) return;
 minigameLockedRef.current = true;

  // What the moment was worth: a shootout in a gold medal game pays more
  // than one in a meaningless February game.
  const stakes = getStakes(minigameContext);
  const payout = applyStakesToReward(
    isWin ? (reward?.win || {}) : (reward?.loss || {}),
    stakes.rewardMulti
  );
  const msg = isWin ? successMsg : failMsg;

  const withOvr = applyOvrDelta(player, payout.ovr || 0);
  let updatedPlayer = {
    ...withOvr, 
    fanStatus: fanGain(withOvr.fanStatus || 0, payout.fanStatus || 0), 
    ovr: recomputeOvr(withOvr),
    stats: { 
        ...withOvr.stats, 
        earnings: (withOvr.stats?.earnings || 0) + (payout.money || 0),
        careerEarnings: (withOvr.stats?.careerEarnings || withOvr.stats?.earnings || 0) + (payout.money || 0)
    },
    relationships: {
      coach: Math.min(100, Math.max(0, (withOvr.relationships?.coach ?? 50) + (payout.rel?.coach ?? 0))),
      teammates: Math.min(100, Math.max(0, (withOvr.relationships?.teammates ?? 50) + (payout.rel?.teammates ?? 0))),
      media: Math.min(100, Math.max(0, (withOvr.relationships?.media ?? 50) + (payout.rel?.media ?? 0)))
    },
    // WINNING A DRAW IS WORTH SOMETHING AFTER THE SCREEN CLOSES.
    //
    // The faceoff minigame moves a centre's faceoff number: a sixth of a
    // percentage point on his draws each time, permanently, up to the cap in
    // production.js.
    faceoffEdge: Math.min(
      FO_EDGE_CAP,
      (withOvr.faceoffEdge || 0) + (isWin && moment?.gameId === 'faceoff_draw' ? 1 : 0)
    )
  };
  
  // THE FINALS.
  // A final played as a series: the shift was played off a card, and the
  // result turns that card over as a W or an L.
  const finIdx = (playoffs?.bracket?.length || 0) - 1;
  const finPIdx = finIdx >= 0 ? playoffs.bracket[finIdx].findIndex(m => m.isPlayerSeries) : -1;
  const shiftMatch = finPIdx >= 0 ? playoffs.bracket[finIdx][finPIdx] : null;
  if (minigameContext === 'finals' && shiftMatch?.pendingShift != null) {
    setMinigameContext('season');
    const game = shiftMatch.wins1 + shiftMatch.wins2 + 1;
    const decided = isWin || shiftMatch.wins2 + 1 >= getWinsNeeded(playoffs.currentLg || player.league, finIdx);
    // Winning the Cup adds 30 more when the card is played, so a win is 100 in all.
    const fan = isWin ? 70 : decided ? -25 : 0;
    updatedPlayer.fanStatus = fanGain(updatedPlayer.fanStatus || 0, fan);
    setPlayer(updatedPlayer);
    playCard({ get player() { return playerRef.current; }, playoffs, setPlayer, setPlayoffs, unlockAchievement },
      finIdx, finPIdx, shiftMatch.pendingShift, isWin);
    const finalMsg = isWin ? `Your shift in Game ${game} won the championship.`
      : decided ? `They scored late in Game ${game}, and the season was over.`
        : `They scored late in Game ${game}. The series goes on.`;
    setSeasonEvents(prev => [...prev, { ...(moment || {}), feedback: finalMsg, effect: { fanStatus: isWin ? 100 : fan, ovr: 0, money: 0 } }]);
    setScreen('playoffs');
    return;
  }

  // A one-game final: the shift is the whole game.
  if (minigameContext === 'finals') {
    // 1. Immediately reset context so it never leaks into offseason or camp minigames
    setMinigameContext('season');

    // 2. Safely read and update the bracket only if it actually exists
    setPlayoffs(prev => {
      if (!prev?.bracket || prev.bracket.length === 0) return prev;
      
      const finalRound = prev.bracket.length - 1;
      if (!prev.bracket[finalRound]) return prev;

      const rWN = getWinsNeeded(prev.currentLg || player.league, finalRound);
      const newBracket = [...prev.bracket];
      const roundMatches = [...(newBracket[finalRound] || [])];
      const pIndex = roundMatches.findIndex(m => m.isPlayerSeries);

      if (pIndex >= 0) {
          const m = { ...roundMatches[pIndex] };
          const pIsT1 = m.team1 === player.team || m.team1?.id === player.team;
          if (isWin) {
              m.wins1 = pIsT1 ? rWN : rWN - 1;
              m.wins2 = pIsT1 ? rWN - 1 : rWN;
              m.status = 'won';
          } else {
              m.wins1 = pIsT1 ? rWN - 1 : rWN;
              m.wins2 = pIsT1 ? rWN : rWN - 1;
              m.status = 'lost';
          }
          roundMatches[pIndex] = m;
          newBracket[finalRound] = roundMatches;
      }
      return { ...prev, bracket: newBracket, overallStatus: isWin ? 'won_cup' : 'eliminated' };
    });

    updatedPlayer.fanStatus = fanGain(updatedPlayer.fanStatus || 0, isWin ? 100 : -25);

    setPlayer(updatedPlayer);
    const finalMsg = isWin ? "Your last shift of the season won the championship." : "They scored in the last minute, and the season was over.";
    setSeasonEvents(prev => {
      if (prev.length > 0 && prev[prev.length - 1].feedback === finalMsg) return prev;
      return [...prev, { ...(moment || {}), feedback: finalMsg, effect: { fanStatus: isWin ? 100 : -25, ovr: 0, money: 0 } }];
    });
    setScreen('playoffs');
    return;
  }

  if (minigameContext === 'memcup') {
      if (isWin && memCup.round === 1) {
          updatedPlayer.fanStatus = fanGain(updatedPlayer.fanStatus || 0, 50);
          updatedPlayer.stats = { ...updatedPlayer.stats, memCupBoost: 50, titles: (updatedPlayer.stats.titles || 0) + 1 };
          updatedPlayer = withMemorialCup(updatedPlayer);
          unlockAchievement('mem_cup');
      }
      setMemCup(prev => ({ ...prev, status: isWin ? (prev.round === 0 ? 'semi_won' : 'won') : 'lost', lastFeedback: msg }));
      
      setPlayer(updatedPlayer);
      setSeasonEvents(prevEvents => [...prevEvents, { ...(moment || {}), feedback: msg, effect: { fanStatus: payout.fanStatus || 0, ovr: payout.ovr || 0, money: payout.money || 0 } }]);
      proceedToNextScreen(activeEvent, minigameContext, updatedPlayer);
      return; 
  }

  // International duty does not come through here. The tournament
  // screen runs its own last-chance minigames and commits the whole run
  // itself, so a result arriving here from one of them would be settled twice.
  if (['wjc', 'olympics', 'worlds'].includes(minigameContext)) return;

  setPlayer(updatedPlayer);
  setSeasonEvents(prev => {
    if (prev.length > 0 && prev[prev.length - 1].feedback === msg) return prev;
    return [...prev, { ...(moment || {}), feedback: msg, effect: { fanStatus: payout.fanStatus || 0, ovr: payout.ovr || 0, money: payout.money || 0 } }];
  });
  proceedToNextScreen(activeEvent, minigameContext, updatedPlayer);
};
