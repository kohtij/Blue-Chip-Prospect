// WHERE A MOMENT HANDS ON TO.
//
// Once a moment or an event is over, the screen that comes next depends on
// when in the year it was played.
//
// It is handed what it reads from App (`app` in App.jsx) and returns the
// handler itself.
import { seasonYear } from '../utils/season';

export const proceedToNextScreen = ({
  advanceToOffseason, checkPlayoffs, generateOffers, generateTraining,
  handleTrain, openPreseason, pendingPlayoffs, pendingSeasonResult, playerRef,
  runPostSeasonFlow, seasonRecap, setActiveEvent, setMinigameContext,
  setPendingPlayoffs, setScreen, setSeasonRecap
}) => (currentEvent, currentMgContext, currentPlayer) => {
  const player = playerRef.current; // the live player, see setPlayer
  setActiveEvent(null);
  setMinigameContext('season');

  // The camp battle is played after the summer's training card has been
  // picked, so it hands back to the summer, which starts the season. The
  // preseason screen would deal the card hand a second time.
  if (currentMgContext === 'camp' && currentPlayer?.offseason) {
    advanceToOffseason(currentPlayer);
    return;
  }

  // 1. PRESEASON & TRAINING CAMP ALWAYS RETURN TO PRESEASON
  if (['preseason', 'training', 'camp'].includes(currentMgContext)) {
    openPreseason(currentPlayer);
    return;
  }

  // INJURY FOLLOW-UP: a devastating injury in a playoff year chains into the press box.
  if (currentEvent?.followUpEvent) {
    setActiveEvent(currentEvent.followUpEvent);
    setScreen('event');
    return;
  }

  // SIDELINED: the club plays on without the player, decided by a background
  // sim.
  //
  // The year is closed out before the bracket, not instead of it:
  // handleTrain finishes the season on the games he did play, files it to
  // his career, and routes on through the postseason itself, carrying the
  // fact that he is not in it.
  if (currentEvent?.playerSidelined) {
    if (currentPlayer.season) { handleTrain(null, currentPlayer); return; }
    if (pendingPlayoffs) {
      const pp = pendingPlayoffs;
      setPendingPlayoffs(null);
      checkPlayoffs(pp.lg, pp.team, pp.standings, { sidelined: true });
    } else {
      checkPlayoffs(currentPlayer.league, currentPlayer.team, seasonRecap?.standings || 16, { sidelined: true });
    }
    return;
  }

  if (currentEvent?.isTradeDeadlineEvent) {
     const recapToUse = seasonRecap || pendingSeasonResult?.recap;
     const tradeAction = currentEvent.choices?.find(c => c.action === 'ACCEPT_TRADE_DEADLINE');
     
     const didTrade = currentPlayer.team !== player.team;
     const newTeamMadePlayoffs = didTrade ? (tradeAction?.actionData?.madePlayoffs ?? recapToUse?.madePlayoffs ?? false) : (recapToUse?.madePlayoffs ?? false);
     const newTeamStandings = didTrade ? (tradeAction?.actionData?.teamStandings ?? recapToUse?.standings ?? 16) : (recapToUse?.standings ?? 16);
     
     if (recapToUse) {
         setSeasonRecap({
             ...recapToUse,
             madePlayoffs: newTeamMadePlayoffs,
             standings: newTeamStandings
         });
     }
     
     // The deadline sits about seventy per cent of the way through the year, so
     // whatever was just decided here governs the games that are left. Go back
     // into the season and play them, with the new club if there is one.
     if (currentPlayer.season) { handleTrain(null, currentPlayer); return; }

     runPostSeasonFlow(currentPlayer.age, currentPlayer.ovr, currentPlayer.league, currentPlayer.team, newTeamMadePlayoffs, seasonYear(currentPlayer), newTeamStandings);
     return;
  }
  
  // The nine-game verdict is the middle of the season, not the end of it. Go
  // back in and play out the games that are left, wherever the club has just
  // decided the player belongs.
  if (currentEvent?.isNineGameEvent) { handleTrain(null, currentPlayer); return; }
  // The debut is one game played at the top of the season; answering it drops
  // back into handleTrain, which picks the segment up and plays the rest.
  if (currentEvent?.isDebutEvent) { handleTrain(null, currentPlayer); return; }
  // Anything that happens inside the season (the leadership group in
  // December) parks the year on player.season before it shows, so answering
  // it goes straight back in to play the rest of the schedule.
  if (currentEvent?.isMidSeasonEvent) { handleTrain(null, currentPlayer); return; }

  if (currentEvent?.isPortalEvent) { advanceToOffseason(currentPlayer); return; }
  // The career-opening event. Straight to the first preseason.
  if (currentEvent?.isIntroEvent) {
     generateTraining(currentPlayer.pos, currentPlayer);
     setScreen('preseason');
     return;
  }

  if (currentEvent?.isOffseasonEvent) {
     // The European farewell opens its own market, with European clubs only.
     if (currentEvent.euroMarket) {
       if (generateOffers(false, currentPlayer.team, null, { europeOnly: true }) !== false) return;
       advanceToOffseason(currentPlayer);
       return;
     }
     const goesToFreeAgency = ['AMATEUR GRADUATION', 'RIGHTS EXPIRED', 'RIGHTS DEADLINE'].includes(currentEvent.title) && currentPlayer.league !== 'NHL';
     const marketOpened = goesToFreeAgency && generateOffers(false, currentPlayer.team) !== false;
     // An offseason beat resolving does not start the season. Go back in for the
     // next beat; training camp, at the end of the chain, is what finally hands
     // the player to the preseason screen. If the market declined to open, for
     // an amateur who should never have been routed here, the summer carries on
     // rather than leaving him stranded on an empty screen.
     if (!marketOpened) advanceToOffseason(currentPlayer);
     return;
  }
  
  if (currentMgContext === 'memcup') { setScreen('memorial-cup'); return; }

  if (['wjc', 'olympics', 'worlds'].includes(currentMgContext)) {
    // The World Juniors and the Olympics are played in the middle of the season,
    // so coming home from one means going back to your club for the rest of the
    // year. Only the World Championship, in May, finishes a season.
    if (currentPlayer.season) { handleTrain(null, currentPlayer); return; }

    if (pendingPlayoffs) {
      const pp = pendingPlayoffs;
      setPendingPlayoffs(null);
      checkPlayoffs(pp.lg, pp.team, pp.standings, { sidelined: !!pp.sidelined });
    } else if (seasonRecap?.madePlayoffs) {
      checkPlayoffs(currentPlayer.league, currentPlayer.team, seasonRecap.standings);
    } else setScreen('recap');
    return;
  }

  // A year still being played goes back to being played. Without this, an
  // event raised inside the season that doesn't say so would land on the line
  // below, which with no recap yet is the preseason screen, and in a first
  // season that is the archetype pick a second time.
  if (currentPlayer?.season) { handleTrain(null, currentPlayer); return; }

  if (!seasonRecap && !pendingPlayoffs) { openPreseason(currentPlayer); return; }

  let madePlayoffsFlag = seasonRecap?.madePlayoffs;
  if (currentEvent && currentEvent.madePlayoffs !== undefined) madePlayoffsFlag = currentEvent.madePlayoffs;

  if (pendingPlayoffs && currentEvent?.madePlayoffs !== false) {
    const pp = pendingPlayoffs;
    setPendingPlayoffs(null);
    checkPlayoffs(pp.lg, pp.team, pp.standings, { sidelined: !!pp.sidelined });
  } else if (madePlayoffsFlag) {
    const targetLg = currentEvent?.isDemotionEvent ? currentEvent.currentLg : currentPlayer.league;
    const targetTeam = currentEvent?.isDemotionEvent ? currentEvent.currentTeam : currentPlayer.team;
    checkPlayoffs(targetLg, targetTeam, seasonRecap?.standings || 16);
  } else setScreen('recap');
};
