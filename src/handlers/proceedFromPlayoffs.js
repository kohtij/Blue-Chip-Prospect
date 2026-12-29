// AFTER THE PLAYOFFS.
//
// The run is added up and written onto the season, and the career moves on to
// whatever comes next: the Memorial Cup, the recap or the summer.
//
// It is handed what it reads from App (`app` in App.jsx) and returns the
// handler itself.
import { LEAGUE_CONFIG, chlLeagues, getPlayoffRounds, getPrimaryRival } from '../data/teams';
import { awardsFor } from '../data/leagueAwards';
import { getFullTeamName, getPlayoffTitles, getWinsNeeded } from '../utils/appHelpers';
import { isDefence } from '../utils/production';
import { leagueLabel } from '../utils/peers';
import { lastTitle, recordTitle } from '../utils/titles';
import { bracketResult, recordPlayoffResult } from '../utils/leagueYear';
import { seasonYear } from '../utils/season';
import { statBucketOf } from '../utils/gameHelpers';

export const proceedFromPlayoffs = ({
  playerRef, playoffs, seasonRecap, setMemCup, setPlayer, setScreen,
  setSeasonRecap
}) => () => {
  const player = playerRef.current; // the live player, see setPlayer
  let totalWins = 0;
  let playoffGames = 0;
  
  // Series won, as well as games. How far the club went is the one thing some
  // of the game asks about a spring, and a count of wins and games can't tell
  // a sweep of two rounds from a seven-game first-round loss.
  let roundsWon = 0;
  (playoffs.bracket || []).forEach(r => {
     const pm = r.find(m => m.isPlayerSeries);
     if (pm) {
       totalWins += pm.wins1;
       playoffGames += (pm.wins1 || 0) + (pm.wins2 || 0);
       if (pm.status === 'won') roundsWon++;
     }
  });
  // THE BRONZE GAME.
  //
  // Some leagues play one more game after the semifinals, between the two
  // clubs that lost them: the Liiga and the Finnish juniors give out bronze
  // medals that way. A semifinal loss there isn't the end of the season.
  // It's played out here as one game against the other semifinal's loser.
  const bronze = (() => {
    if (!LEAGUE_CONFIG[playoffs.currentLg]?.bronzeGame) return null;
    const br = playoffs.bracket || [];
    const sfIdx = br.length - 2;
    if (sfIdx < 0) return null;
    const mine = (br[sfIdx] || []).find(m => m.isPlayerSeries);
    if (!mine || mine.status !== 'lost') return null;
    const other = (br[sfIdx] || []).find(m => !m.isPlayerSeries);
    const wn = getWinsNeeded(playoffs.currentLg, sfIdx);
    const opp = other ? (other.wins1 >= wn ? other.team2 : other.team1) : null;
    return { oppId: opp?.id || opp || null, won: Math.random() < 0.5 };
  })();
  if (bronze) {
    playoffGames += 1;
    if (bronze.won) totalWins += 1;
  }

  // An injured player sat the run out, so they earn no playoff stats of their own.
  // The team result still counts.
  if (playoffs.playerSidelined) playoffGames = 0;

  let pG = 0, pA = 0, pSaves = 0, pShots = 0, pSho = 0, pBlk = 0, pSog = 0, pPm = 0;
  if (playoffGames > 0) {
      const impact = player.ovr >= 85 ? 1.1 : player.ovr >= 75 ? 0.75 : 0.45;
      if (player.pos === 'G') {
          const savePct = Math.min(0.940, Math.max(0.880, 0.900 + ((player.ovr - 70) * 0.001) + (Math.random() * 0.02 - 0.01)));
          pShots = playoffGames * (26 + Math.floor(Math.random() * 8));
          pSaves = Math.floor(pShots * savePct);
          pSho = Math.max(0, Math.floor((savePct - 0.900) * 50) + Math.floor(Math.random() * 2));
      } else {
          const chemistryMod = (player.relationships?.teammates ?? 50) > 75 ? 1.15 : 1.0;
          const ppg = impact * (0.8 + Math.random() * 0.4) * chemistryMod;
          const points = Math.floor(playoffGames * ppg);
          const goalRatio = isDefence(player.pos) ? 0.25 : 0.45;
          pG = Math.floor(points * goalRatio);
          pA = points - pG;
          // Blocks and shots at the rate he had all year, a little up on it:
          // everyone gets in front of one in the spring. Plus-minus goes with
          // how the club did and what he scored himself.
          const year = seasonRecap || {};
          const rate = (v) => ((v || 0) / Math.max(1, year.games || 0)) * playoffGames;
          pBlk = Math.round(rate(year.blk) * (1.05 + Math.random() * 0.25));
          pSog = Math.max(pG, Math.round(rate(year.sog) * (0.9 + Math.random() * 0.25)));
          pPm = Math.round((2 * totalWins - playoffGames) * 0.6 + points * 0.2 + rate(year.pm) * 0.4 + Math.random() * 4 - 2);
      }
  }

  const finalRound = playoffs.bracket ? playoffs.bracket[playoffs.bracket.length - 1] : null;
  const finalMatch = finalRound ? finalRound[0] : null;
  let champion = null;
  if (finalMatch) {
    const finalWN = getWinsNeeded(playoffs.currentLg, playoffs.bracket.length - 1);
    if (finalMatch.wins1 >= finalWN) champion = finalMatch.team1;
    else if (finalMatch.wins2 >= finalWN) champion = finalMatch.team2;
  }

  const isCupWon = playoffs.overallStatus === 'won_cup';

  // Who you went through, and who put you out, so the recap can name the
  // series a player would actually remember.
  const myPoId = playoffs.currentTeamId;
  const poRounds = getPlayoffRounds(playoffs.currentLg) || [];
  const rivalPo = getPrimaryRival(player.team, player.league);
  const rivalPoId = rivalPo?.id || null;

  const myPoMatches = (playoffs.bracket || []).map((round, rIdx) => {
    const m = (round || []).find(x => x.isPlayerSeries);
    if (!m) return null;
    const meIsT1 = (m.team1?.id || m.team1) === myPoId;
    const oppId = meIsT1 ? (m.team2?.id || m.team2) : (m.team1?.id || m.team1);
    return { rIdx, oppId, status: m.status, games: (m.wins1 || 0) + (m.wins2 || 0), won: meIsT1 ? m.wins1 : m.wins2, roundName: poRounds[rIdx]?.name || `Round ${rIdx + 1}` };
  }).filter(Boolean);

  const poLoss = myPoMatches.find(x => x.status === 'lost') || null;
  const beatRival = myPoMatches.find(x => x.status === 'won' && rivalPoId && x.oppId === rivalPoId) || null;

  // THE PLAYOFF MVP.
  //
  // It goes to the best player on the side that won, which is what the run
  // itself says: a skater better than a point a game through four rounds, or a
  // goalie who stole it. Run off the postseason alone, because that is the
  // whole idea of the award. Worked out here rather than inside the state
  // updates below so the recap screen and the achievement both see it.
  const poTrophy = awardsFor(playoffs.currentLg).playoffMvp;
  const poPpg = playoffGames > 0 ? (pG + pA) / playoffGames : 0;
  const poSv = pShots > 0 ? pSaves / pShots : 0;
  const smytheEarned = !!(isCupWon && poTrophy && playoffGames >= 12 && (
    player.pos === 'G' ? (poSv >= 0.928 || pSho >= 3) : poPpg >= 1.05
  ));

  setSeasonRecap(r => ({
     ...(r || {}),
     awards: Array.from(new Set([...((r || {}).awards || []), ...(smytheEarned ? [poTrophy] : [])])),
     playoffWins: totalWins, playoffGames, playoffG: pG, playoffA: pA, playoffBlk: pBlk, playoffSog: pSog, playoffPm: pPm, playoffSaves: pSaves,
     playoffShots: pShots, playoffSho: pSho, titleWon: isCupWon ? 1 : 0, titleLeague: playoffs.currentLg, confTitleWon: playoffs.confTitleWon || false,
     confName: playoffs.playerConf === 'East' ? 'Eastern Conference' : playoffs.playerConf === 'West' ? 'Western Conference' : `${playoffs.playerConf} Conference`,
     leagueChampion: champion,
     // How long his city had waited for this one, before it goes in the ledger.
     cupWait: isCupWon && playoffs.currentLg === 'NHL' ? lastTitle(player.titleLedger, myPoId, seasonYear(player)) : null,
     eliminatedByName: poLoss ? getFullTeamName(poLoss.oppId, playoffs.currentLg) : null,
     eliminatedRound: poLoss ? poLoss.roundName : null,
     eliminatedBy: poLoss?.oppId || null, lostIn: poLoss?.games || null, sweptOut: !!poLoss && !poLoss.won,
     // A one-game round can't be a sweep, so the recap says it differently.
     eliminatedInOneGame: !!(poLoss && (poRounds[poLoss.rIdx]?.gamesPerMatchup || 7) === 1),
     lostToRival: !!(poLoss && rivalPoId && poLoss.oppId === rivalPoId),
     beatRivalRound: beatRival ? beatRival.roundName : null,
     beatRivalId: beatRival?.oppId || null,
     beatRivalName: beatRival ? getFullTeamName(beatRival.oppId, playoffs.currentLg) : null,
     bronzeGame: bronze ? { won: bronze.won, oppName: bronze.oppId ? getFullTeamName(bronze.oppId, playoffs.currentLg) : null } : null
  }));
  
  setPlayer(p => {
      const lg = playoffs.currentLg;
      // Same rule as the regular season (see statBucketOf), so a KHL or ECHL
      // playoff run isn't banked as NHL playoff games.
      const statBucket = statBucketOf(lg, p.age - 1);
      const poBucket = statBucket + 'Playoffs'; 
      
      const newHistory = [...(p.seasonHistory || [])];
      const currentYearString = `${seasonYear(p)}`;
      // Saved under the league's own trophy.
      const cupName = getPlayoffTitles(lg).cupName;
      // A cup is recorded once per season. A season entry can only hold one
      // championship, so the season's own award list is the test, and the
      // career list is checked for this year's label too.
      const lastIdx = newHistory.length - 1;
      const histAwards = lastIdx >= 0 ? (newHistory[lastIdx].awards || []) : [];
      const cupLabel = `${currentYearString} ${cupName}`;
      const cupInSeason = histAwards.some(a => String(a).includes(cupName));
      const cupInCareer = (p.stats?.awards || []).some(a => String(a).includes(cupName) && String(a).startsWith(currentYearString));
      const alreadyAwarded = isCupWon && (cupInSeason || cupInCareer);

      const smytheLabel = `${currentYearString} ${poTrophy}`;
      const bronzeLabel = bronze?.won ? `${currentYearString} ${leagueLabel(lg)} Bronze Medal` : null;
      const smytheNew = smytheEarned
        && !histAwards.some(x => String(x).includes(poTrophy))
        && !(p.stats?.awards || []).some(x => String(x).includes(poTrophy) && String(x).startsWith(currentYearString));

      if (lastIdx >= 0) {
          newHistory[lastIdx] = { 
              ...newHistory[lastIdx], 
              titleWon: isCupWon || newHistory[lastIdx].titleWon, 
              // Which league the title was in. A split season is filed under
              // the league it ended in, which isn't always the one whose
              // playoffs he played.
              ...(isCupWon ? { titleLeague: lg } : {}),
              playoffGames,
              playoffRounds: roundsWon,
              playoffGoals: pG,
              playoffAssists: pA,
              playoffBlocks: pBlk, playoffSog: pSog, playoffPlusMinus: pPm,
              // A goalie's playoffs, so the season-by-season table on the
              // retirement screen has something to show for a goalie who has
              // just won a cup.
              playoffSaves: pSaves,
              playoffShots: pShots,
              playoffShutouts: pSho,
              isCaptain: p.isCaptain,
              isAlternate: p.isAlternate,
              // Deduped on the way out, so a season never lists the same cup
              // twice.
              awards: Array.from(new Set([
                ...histAwards,
                ...(isCupWon && !alreadyAwarded ? [cupLabel] : []),
                ...(smytheNew ? [smytheLabel] : []),
                ...(bronzeLabel ? [bronzeLabel] : [])
              ]))
          };
      }
      
      const seasonGoals = seasonRecap?.g || 0;
      const currentHigh = p.stats?.careerHighGoals || 0;

      // Who won it, written into the save's own record of the league, so
      // the hometown-savior storyline can say what a city has actually
      // been waiting for instead of reciting "50 years" at everybody.
      const champTeam = isCupWon ? playoffs.currentTeamId : champion;

      return { 
         ...p, seasonHistory: newHistory,
         titleLedger: recordTitle(p.titleLedger, champTeam, Number(currentYearString)),
         // What actually happened replaces the playoffs played out in the
         // background when the season ended, and the NHL draft follows it.
         leagueHistory: recordPlayoffResult(p.leagueHistory, playoffs.currentLg,
           bracketResult(playoffs.bracket, r => getWinsNeeded(playoffs.currentLg, r))),
         stats: {
            ...p.stats, 
            titles: isCupWon && !alreadyAwarded ? (p.stats.titles || 0) + 1 : (p.stats.titles || 0),
            awards: Array.from(new Set([
               ...(p.stats.awards || []),
               ...(isCupWon && !alreadyAwarded ? [cupLabel] : []),
               ...(smytheNew ? [smytheLabel] : []),
               ...(bronzeLabel ? [bronzeLabel] : [])
            ])),
            careerHighGoals: Math.max(currentHigh, seasonGoals), 
            [poBucket]: {
               games: (p.stats[poBucket]?.games || 0) + playoffGames, goals: (p.stats[poBucket]?.goals || 0) + pG,
               assists: (p.stats[poBucket]?.assists || 0) + pA, saves: (p.stats[poBucket]?.saves || 0) + pSaves,
               shots: (p.stats[poBucket]?.shots || 0) + pShots, shutouts: (p.stats[poBucket]?.shutouts || 0) + pSho,
               blocks: (p.stats[poBucket]?.blocks || 0) + pBlk, sog: (p.stats[poBucket]?.sog || 0) + pSog,
               plusMinus: (p.stats[poBucket]?.plusMinus || 0) + pPm
            }
         }
      };
  });
  
  if (isCupWon && chlLeagues.includes(player.league)) {
    setMemCup({ round: 0, status: 'playing' });
    setScreen('memorial-cup');
  } else setScreen('recap');
};
