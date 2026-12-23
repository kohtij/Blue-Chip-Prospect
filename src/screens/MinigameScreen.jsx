import { useEffect, useRef, useState } from 'react';
import { useAppContext } from '../AppContext';
import { findMinigame } from '../data/minigames';
import { getStakes, momentLine, seasonMoment } from '../utils/stakes';
import { LEAGUE_CONFIG, getOpponentPool, getPrimaryRival } from '../data/teams';
import { matchKits } from '../utils/kits';
import { getFullTeamName } from '../utils/appHelpers';
import { withTeamArticle } from '../utils/format';
import { Brief } from '../components/minigame/Shell';
import { Sides } from '../components/rink/sides';

// The frame a live-play moment happens in.
//
// The games share one shell (components/minigame/Shell) and one ice
// (components/rink/Ice), so this is only the brief and the handover.

export default function MinigameScreen() {
  const {
    BreakawayGame, BreakoutGame, CreaseGame, DeflectionGame, FaceoffGame, FilmRoomGame,
    OneTimerGame, ScreenedShotGame, ShootoutGame, ShotBlockGame, ZoneBattleGame,
    OpenIceHitGame, DekeGame, ReboundGame,
    activeMinigame, handleInteractiveResult, minigameContext, minigameStarted,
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
    pool: (getOpponentPool(player.league) || []).map(t => t?.id || t),
    rival: getPrimaryRival(player.team, player.league)?.id || null
  }) : null));
  const stakes = moment ? { ...baseStakes, label: moment.label } : baseStakes;
  const matchup = moment ? {
    mine: player.team, opp: moment.opp, league: player.league,
    line: momentLine(moment.kind, ...[false, true].map(start => withTeamArticle(getFullTeamName(moment.opp, player.league), player.league, start)))
  } : null;

  // What the two sides wear, home or road. In a final it's the club across from
  // him, and at camp it's his own club in white, since it's a scrimmage.
  const [clubs] = useState(() => {
    const series = where === 'finals' ? playoffs?.bracket?.[playoffs.activeRoundIndex]?.find(m => m.isPlayerSeries) : null;
    const across = [series?.team1, series?.team2].map(t => t?.id).find(id => id && id !== player.team);
    const camp = where === 'camp';
    return matchKits(player.team, player.league, camp ? player.team : moment?.opp || across, camp || Math.random() < 0.5);
  });

  // The moment travels with the result, so the season recap says what was won,
  // where, and what it was worth, not just the outcome line.
  const done = (win) => handleInteractiveResult(win, mg.reward, mg.successMsg, mg.failMsg, {
    // gameId rides along so a result can mean something specific to the event
    // that produced it, rather than only paying out the generic reward block.
    gameId: mg?.id, title: mg?.title, setup: mg?.desc, stakes: stakes.label
  });
  const common = { player, difficulty: stakes.difficulty, onComplete: done, clubs };

  // When the game starts, scroll only as far as it takes to have the whole
  // game on screen. If it's already in view, nothing moves.
  const playRef = useRef(null);
  useEffect(() => {
    if (!minigameStarted || !playRef.current) return;
    const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    playRef.current.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }, [minigameStarted]);

  return (
    <div className="game-panel p-5 sm:p-8 mt-2 flex flex-col">
      {!minigameStarted ? (
        <Brief
          stakes={stakes}
          matchup={matchup}
          title={mg?.title}
          blurb={mg?.desc}
          read={mg?.read}
          stat={mg?.stat}
          onStart={() => setMinigameStarted(true)}
        />
      ) : (
        <div ref={playRef} className="w-full fade-up scroll-mt-3">
          <div className="flex items-center justify-center gap-3 mb-5">
            <span className="h-px flex-1 max-w-16 bg-[rgba(255,255,255,0.08)]" />
            <h2 className="text-base sm:text-lg font-black text-slate-400 sports-font tracking-[0.2em] uppercase text-center">
              {mg?.title}
            </h2>
            <span className="h-px flex-1 max-w-16 bg-[rgba(255,255,255,0.08)]" />
          </div>

          <Sides.Provider value={clubs}>
          {mg?.gameType === 'shootout' && <ShootoutGame {...common} />}
          {mg?.gameType === 'faceoff' && <FaceoffGame {...common} />}
          {mg?.gameType === 'crease' && <CreaseGame {...common} six={situation} />}
          {mg?.gameType === 'film' && <FilmRoomGame {...common} />}
          {mg?.gameType === 'deflect' && <DeflectionGame {...common} />}
          {mg?.gameType === 'block' && <ShotBlockGame {...common} />}
          {mg?.gameType === 'breakaway' && <BreakawayGame {...common} />}
          {mg?.gameType === 'onetimer' && <OneTimerGame {...common} />}
          {mg?.gameType === 'breakout' && <BreakoutGame {...common} />}
          {mg?.gameType === 'screened' && <ScreenedShotGame {...common} />}
          {mg?.gameType === 'zone_battle' && <ZoneBattleGame {...common} />}
          {mg?.gameType === 'hit' && <OpenIceHitGame {...common} />}
          {mg?.gameType === 'deke' && <DekeGame {...common} />}
          {mg?.gameType === 'rebound' && <ReboundGame {...common} />}
          </Sides.Provider>
        </div>
      )}
    </div>
  );
}
