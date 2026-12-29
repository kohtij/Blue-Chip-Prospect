import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { findMinigame } from '../data/minigames';
import { getStakes, momentLine, seasonMoment } from '../utils/stakes';
import { LEAGUE_CONFIG, getOpponentPool, getPrimaryRival } from '../data/teams';
import { matchKits } from '../utils/kits';
import { getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { withTeamArticle } from '../utils/format';
import LivePlay from '../components/minigame/LivePlay';
import { title } from '../components/minigame/frame';
import { clubLook, crestOn } from '../utils/clubLook';

// The frame a live-play moment happens in.
//
// The games share one shell (components/minigame/Shell) and one ice
// (components/rink/Ice), so this is only the words and the handover.

export default function MinigameScreen() {
  const {
    activeMinigame, handleInteractiveResult, memCup, minigameContext, minigameStarted,
    player, playoffs, seasonRecap, setMinigameStarted
  } = useAppContext();

  // A game with more than one situation (six on five) draws the one it's in, and
  // that brings its own words.
  const base = findMinigame(activeMinigame, player.pos);
  const [roll] = useState(() => Math.random());
  const situation = base?.situations?.[Math.floor(roll * base.situations.length)];
  const mg = situation ? { ...base, ...situation } : base;

  // What this moment is worth and how hard it should be. Every game reads its
  // challenge off the player's ratings, so meeting him with a sterner opponent
  // is what makes a final bite for all of them at once.
  // A game that only belongs to one moment (the camp battles) is graded as
  // that moment, whatever context the event that sent you here was in.
  const where = mg?.contexts?.length === 1 ? mg.contexts[0] : minigameContext;
  const baseStakes = getStakes(where, player.intlRound, player.intlOppTier);
  // A regular-season moment is a game in the last week, and the final table
  // says what it's for and who it's against (utils/stakes). Drawn once.
  const [moment] = useState(() => (where === 'season' ? seasonMoment({
    league: player.league, team: player.team, standings: seasonRecap?.standings,
    spots: LEAGUE_CONFIG?.[player.league]?.playoffSpots,
    pool: getOpponentPool(player.league) || [], div: seasonRecap?.groupPlaces?.div,
    rival: getPrimaryRival(player.team, player.league)?.id || null
  }) : null));
  // Every league has a final of its own, and only the NHL's is for the Stanley Cup.
  const stakes = moment ? { ...baseStakes, label: moment.label }
    : where === 'finals' ? { ...baseStakes, label: getPlayoffTitles(playoffs?.currentLg || player.league).final } : baseStakes;
  const matchup = moment ? {
    line: momentLine(moment.kind, ...[false, true].map(start => withTeamArticle(getFullTeamName(moment.opp, player.league), player.league, start)), moment.race)
  } : null;

  // What the two sides wear, home or road. In a final it's the club across from
  // him, and at camp it's his own club in white, since it's a scrimmage.
  const [{ clubs, opp }] = useState(() => {
    const series = where === 'finals' ? playoffs?.bracket?.[playoffs.activeRoundIndex]?.find(m => m.isPlayerSeries) : null;
    const across = [series?.team1, series?.team2].map(t => t?.id).find(id => id && id !== player.team);
    const camp = where === 'camp';
    const them = moment?.opp || across;
    return {
      clubs: matchKits(player.team, player.league, camp ? player.team : them, camp || Math.random() < 0.5),
      opp: where === 'memcup' ? memCup?.opp : them && { team: them, league: player.league }
    };
  });

  // The moment travels with the result, so the season recap says what was won,
  // where, and what it was worth, not just the outcome line.
  const done = (win) => handleInteractiveResult(win, mg.reward, mg.successMsg, mg.failMsg, {
    // gameId rides along so a result can mean something specific to the event
    // that produced it, rather than only paying out the generic reward block.
    gameId: mg?.id, title: mg?.title, setup: mg?.desc, stakes: stakes.label
  });
  if (!mg) return null;
  const club = clubLook(player.team, player.league);
  return (
    <LivePlay
      type={mg.gameType}
      clubs={clubs}
      difficulty={stakes.difficulty}
      six={situation}
      name={mg.title}
      story={mg.read}
      lead={matchup?.line}
      when={title(stakes.label.toLowerCase())}
      versus={opp && { name: getFullTeamName(opp.team, opp.league), crest: crestOn(opp.team, opp.league, club.fg === '#FFFFFF') }}
      club={club}
      started={minigameStarted}
      onStart={() => setMinigameStarted(true)}
      onComplete={done}
    />
  );
}
