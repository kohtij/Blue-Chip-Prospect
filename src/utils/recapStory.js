// THE SEASON REVIEW'S WORDS: how the year ended, and why each trophy was his.
import { awardsFor } from '../data/leagueAwards';
import { amateurLeagues, getPlayoffRounds, getPrimaryRival, LEAGUE_CONFIG } from '../data/teams';
import { championsOf, getFullTeamName, getPlayoffTitles } from './appHelpers';
import { formatLeagueName, leagueWithArticle, ordinal, withTeamArticle } from './gameHelpers';
import { FIRST_SEASON, seasonYear } from './season';

// Leagues that don't count toward a player's pro season number.
const AMATEUR_LEAGUES = amateurLeagues;

/** Minutes as a clock, which is how ice time is read everywhere in hockey. */
export const clock = (mins) => {
  const v = mins || 0;
  return `${Math.floor(v)}:${Math.floor((v % 1) * 60).toString().padStart(2, '0')}`;
};

// WHY HE WON IT.
//
// The recap listed trophy names and nothing else, which is fine for a scoring
// title and no help at all for the Lady Byng: it's decided on penalty
// minutes, and nowhere in the game showed his. Each award is matched back to
// the rule that hands it out (see _computeAwards in gameHelpers) and given the
// numbers that won it.
export function awardReason(award, r, player, leagues) {
  const kinds = leagues.map(lg => awardsFor(lg)).filter(Boolean);
  const key = kinds.map(t => Object.keys(t).find(k => t[k] === award)).find(Boolean);
  const gp = r.games || 0;
  const pts = (r.g || 0) + (r.a || 0);
  const sv = r.shots ? (r.saves / r.shots).toFixed(3).replace('0.', '.') : null;
  const pm = `${(r.pm || 0) > 0 ? '+' : ''}${r.pm || 0}`;
  const fo = r.fot > 0 ? `${((r.fow / r.fot) * 100).toFixed(1)}% on draws` : null;
  switch (key) {
    case 'scoring': return `${pts} points, the most in the league.`;
    case 'goals': return `${r.g || 0} goals, the most in the league.`;
    case 'mvp': return player.pos === 'G'
      ? `Voted the player most valuable to your team by the league's writers: a ${sv} save percentage over ${gp} games${r.standings ? ` for a club that finished ${ordinal(r.standings)}` : ''}.`
      : `Voted the player most valuable to your team by the league's writers: ${pts} points in ${gp} games${r.standings ? ` for a club that finished ${ordinal(r.standings)}` : ''}.`;
    case 'dman': return `${pts} points, ${r.blk || 0} blocked shots and ${pm} at ${clock(r.avgToi)} a night: the best all-round year by a defenceman.`;
    case 'goalie': return `A ${sv} save percentage over ${gp} games, the best among the league's starters.`;
    case 'rookie': return player.pos === 'G' ? `A ${sv} save percentage in your first season.` : `${pts} points in ${gp} games in your first season.`;
    case 'players': return player.pos === 'G'
      ? `Voted by the players. A ${sv} save percentage over ${gp} games, and the room thinks the world of you.`
      : `Voted by the players. ${pts} points, and the room thinks the world of you.`;
    case 'defensiveFwd': return [`${pm}`, `${r.blk || 0} blocked shots`, fo, r.ozPct != null ? `${100 - r.ozPct}% of your shifts started in your own end` : null].filter(Boolean).join(', ') + ', and you still put up ' + pts + ' points.';
    case 'sportsman': return `${pts} points with only ${r.pim || 0} penalty minutes in ${gp} games.`;
    case 'teamGoalie': return `Your club allowed the fewest goals in the league, and you stopped ${sv} of what came at you.`;
    case 'perseverance': return 'A full season and a good one, a year after an injury ended the last one early.';
    case 'community': return 'For the charity nights and hospital visits, and the city noticed.';
    case 'leadership': return `You captained a club that finished ${r.standings ? ordinal(r.standings) : 'the season'}, and the whole room was behind you.`;
    case 'regular': return `Your club finished first in the league.`;
    case 'playoffMvp': return player.pos === 'G'
      ? `You stopped ${(r.playoffSaves / (r.playoffShots || 1)).toFixed(3).replace('0.', '.')} of the shots you faced over ${r.playoffGames} playoff games and won the title. You were voted the best player of the playoffs.`
      : `You had ${(r.playoffG || 0) + (r.playoffA || 0)} points in ${r.playoffGames} playoff games and won the title. You were voted the best player of the playoffs.`;
  }
  const did = player.pos === 'G' ? `a ${sv} save percentage over ${gp} games` : `${r.g || 0} goals and ${pts} points in ${gp} games`;
  if (/^(NHL|AHL) All-Star$/.test(award)) return `You were picked for the All-Star Game in the middle of the season, and you finished the year with ${did}.`;
  if (/1st Team All-American/.test(award)) return `You were named one of the six best players in college hockey, with ${did}.`;
  if (/1st All-Star Team|All-Star$/.test(award)) return `You were named one of the six best players in the league at the end of the season, with ${did}.`;
  const country = String(award).match(/\((\w+) Player of the Year\)$/)?.[1];
  if (country) return `The best ${country} player of the year, in any league. They gave it to you for ${did}.`;
  return `You won it with ${did}.`;
}

/** Whether his club had never won the Cup, or not for twenty years, before he did. */
export const longWait = (r) => !!r?.cupWait && (r.cupWait.never || r.cupWait.gap >= 20);

/** How the year ended: { title, ending, text }, with what the tiles need to know about it. */
export function recapStory({ player, playoffs, seasonRecap, isJunior }) {
  // The league the title was won in is the one the playoffs were played
  // in. The player's own league can have moved since: a call-up at
  // the end of the year turned a Calder Cup into a Stanley Cup here.
  const titleLg = (seasonRecap?.titleWon === 1 && playoffs?.currentLg) || player.league;
  const titles = getPlayoffTitles(titleLg);


  let narrative;
  let narrativeTitle;
  // The drawing the title goes with, see screens/RecapScreen.
  let ending = 'title';

  const madePlayoffsForNarrative = seasonRecap?.madePlayoffs || false;
  // The NCAA tournament is picked, not reached by a place in a table,
  // so the recap says how he got in or why he didn't.
  const ncaa = player.league === 'NCAA' ? seasonRecap?.ncaa : null;
  const ncaaChamp = ncaa?.confChampion ? withTeamArticle(getFullTeamName(ncaa.confChampion, 'NCAA'), 'NCAA', true) : null;
  const ncaaInLine = !ncaa?.in ? null
    : ncaa.bid === 'auto'
      ? `You won the ${ncaa.conf} tournament, and its winner goes straight into the NCAA tournament.`
      : `You were ${ordinal(ncaa.npiRank)} in the national ranking, and that was high enough for one of the ten places the committee gives out.`;
  const ncaaMissLine = !ncaa || ncaa.in ? null
    : `Missed the NCAA tournament. ${ncaa.conf === 'Independent'
        ? 'As an independent there was no conference tournament to win'
        : `${ncaaChamp || 'Another team'} won the ${ncaa.conf} tournament`}. You were ${ordinal(ncaa.npiRank)} in the national ranking, which also counts how strong your opponents were${ncaa.lastAtLargeRank ? `. The committee’s last place went to the team ranked ${ordinal(ncaa.lastAtLargeRank)}` : ', and that was too low for the committee'}.`;
  const pw = seasonRecap?.playoffWins || 0;
  const hasHardware = seasonRecap?.awards && seasonRecap.awards.length > 0;
  // The wins a title takes, read off the bracket the playoffs were
  // simulated from, since rounds and series lengths differ by league.
  // The league the playoffs were played in, which a move since can
  // have taken him out of.
  const poLg = (seasonRecap?.madePlayoffs && playoffs?.currentLg) || player.league;
  const maxWins = (getPlayoffRounds(poLg) || [])
    .reduce((sum, r) => sum + Math.ceil((r.gamesPerMatchup || 7) / 2), 0) || 16;
  const standings = seasonRecap?.standings || 16;
  // "A great regular season" and "squeaked in" were the top four and
  // thirteenth or lower, which is the NHL's sixteen. In an eight-team
  // playoff nobody could squeak in at all. A quarter of the field each.
  const spots = LEAGUE_CONFIG[poLg]?.playoffSpots || 16;
  const band = Math.max(2, Math.round(spots / 4));
  const topSeed = standings <= band;
  const lastIn = standings > spots - band;

  const NUMBERS = { 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven' };
  // How long he lasted in the round that ended it. A round of fewer games is a sweep sooner.
  const outIn = seasonRecap?.sweptOut ? ['Swept', 'swept'] : NUMBERS[seasonRecap?.lostIn] ? [`Out in ${NUMBERS[seasonRecap.lostIn]}`, `out-${seasonRecap.lostIn}`] : ['Knocked Out', 'exit'];

  // Was `seasonsPlayed - 2`, which assumed every player spends exactly two
  // years as an amateur. Four NCAA years opened the pro career at "PRO
  // SEASON 2", and a two-year junior path opened it at "PRO SEASON 0".
  // Counting the history instead works for any route to the pros.
  const proSeasonNumber = Math.max(
    1,
    (player.seasonHistory || []).filter(s => s.league && !AMATEUR_LEAGUES.includes(s.league)).length
  );

  const rivalObj = getPrimaryRival ? getPrimaryRival(player.team, player.league) : null;
  const rivalName = rivalObj ? (rivalObj.name || rivalObj.id) : null;
  const rivalWonTitle = rivalObj && seasonRecap?.leagueChampion?.id === rivalObj.id;

  // How many championships this makes in a row, counting back through
  // the seasons immediately before this one. A repeat is the rarest
  // thing in the sport and it gets told as one.
  //
  // A repeat means the same club winning the same trophy again. A
  // Calder Cup one year and a Stanley Cup the next is not back-to-
  // back.
  const streak = (() => {
    const hist = player.seasonHistory || [];
    // The season being recapped may already be written; skip it once.
    const thisYear = Math.max(FIRST_SEASON, seasonYear(player) - 1);
    const written = hist.length > 0 && hist[hist.length - 1].year === thisYear;
    const now = written ? hist[hist.length - 1] : { league: player.league, team: player.team };
    let n = 1;
    for (let i = hist.length - (written ? 2 : 1); i >= 0; i--) {
      const s = hist[i];
      if (s.titleWon && s.league === now.league && s.team === now.team) n += 1; else break;
    }
    return n;
  })();

  if (seasonRecap?.titleWon === 1 && streak >= 2) {
     const cupName = titleLg === 'NHL' ? 'the Stanley Cup' : `the ${titles?.cupName || 'championship'}`;
     if (streak === 2) {
         narrativeTitle = 'Back-to-Back Champions';
         narrative = `Twice. Winning ${cupName} once can be a good year and a hot goaltender; winning it again is the challenge nobody manages. This team doesn't have to argue about it any more.`;
     } else if (streak === 3) {
         narrativeTitle = 'Three in a Row';
         narrative = `Three straight. There are franchises decades old that have never won a Cup even once, and you have done it three years running. People have started using the word dynasty without smirking.`;
     } else {
         narrativeTitle = `${streak} Straight`;
         narrative = `${streak} in a row. Whatever the rest of the league is building, it's being built to beat you, and it isn't working. Nobody argues about the word dynasty any more.`;
     }
  } else if (seasonRecap?.titleWon === 1) {
     const lifted = player.isCaptain ? 'You wore the C, so you were the first one to lift it.' : 'It came down the line from the captain, and then it was in your hands.';
     if (longWait(seasonRecap)) {
         const { never, year, gap } = seasonRecap.cupWait;
         const club = withTeamArticle(getFullTeamName(playoffs?.currentTeamId || player.team, 'NHL'), 'NHL', true);
         narrativeTitle = 'The Wait Is Over';
         narrative = never
           ? `${club} had never won the Stanley Cup until this spring. Yours is the first team to do it, and they'll be saying all of your names in that city for as long as there's hockey there. ${lifted}`
           : `${club} hadn't won the Stanley Cup since ${year}. That's ${gap} years. People left pucks and scarves on their grandparents' graves the next morning, and the parade had to move to a wider street. ${lifted}`;
     } else if (titleLg === 'NHL') {
         narrativeTitle = 'Stanley Cup Champions';
         narrative = player.isCaptain
           ? 'Your name goes on the Stanley Cup. You wore the C, so you were the first one to lift it.'
           : 'Your name goes on the Stanley Cup. It came down the line from the captain, and then it was in your hands.';
     } else if (isJunior) {
         if (seasonRecap?.memCupStatus === 'won') {
             narrativeTitle = 'Memorial Cup Champions';
             narrative = `You won ${leagueWithArticle(player.league)} and then the Memorial Cup. Nobody in junior hockey was better this year.`;
    } else if (seasonRecap?.memCupStatus === 'lost') {
                 narrativeTitle = `${formatLeagueName(player.league)} Champions`;
                 narrative = `You won the ${titles?.cupName || 'Championship'} and took your team to the Memorial Cup. You came up just short there, and nobody can take the league title off you.`;
             } else {
                 narrativeTitle = `${formatLeagueName(player.league)} Champions`;
                 narrative = `You won the ${titles?.cupName || 'championship'}, and the whole town turned out to see it.`;
             }
         } else {
             narrativeTitle = titles?.cupName ? championsOf(titles.cupName) : 'Champions';
             narrative = `You won the ${titles?.cupName || 'championship'}, and you skated it around the ice in front of a full building.`;
         }
  } else if (madePlayoffsForNarrative) {
      if (pw === maxWins - 1) {
          narrativeTitle = 'One Win Short';
          ending = 'short';
          narrative = 'One win from the title. Nobody said a word on the bus home.';
      } else if (pw >= maxWins / 2) {
          [narrativeTitle, ending] = outIn;
          narrative = 'You ran out of gas at the end.';
      } else if (pw === 0 && seasonRecap?.eliminatedInOneGame) {
          narrativeTitle = 'One and Done';
          ending = 'one';
          narrative = topSeed
            ? 'One game, after the regular season you had. The papers haven\'t been kind.'
            : 'One game, and the season was over. You were outmatched from puck drop.';
      } else if (pw === 0) {
          narrativeTitle = 'Swept';
          ending = 'swept';
          narrative = topSeed 
            ? 'Swept, after the regular season you had. The papers haven\'t been kind.' 
            : 'Swept out of the first round. You were outmatched from puck drop.';
      } else {
          [narrativeTitle, ending] = outIn;
          if (topSeed) {
              narrative = 'A great regular season, and then an early exit nobody saw coming.';
          } else if (lastIn) {
              narrative = 'You squeaked into the playoffs, and the run ended early.';
          } else {
              narrative = 'A solid regular season, and an early exit.';
          }
      }

      if (rivalWonTitle) {
          narrative += ` And your arch-rivals, ${withTeamArticle(rivalName, player.league)}, lifted the trophy.`;
      } else if (hasHardware && pw > 0 && pw < maxWins - 1) {
          narrative += " You were brilliant, and it wasn't enough.";
      }
  } else {
      narrativeTitle = 'Missed the Cut';
      ending = 'missed';
      narrative = 'A disappointing year, and there\'s work to do in the summer.';
      if (rivalWonTitle) {
          narrative = `You missed the playoffs, and your arch-rivals, ${withTeamArticle(rivalName, player.league)}, won it all.`;
      } else if (hasHardware) {
          narrative = 'You had a great year, and the team around you didn\'t.';
      }
  }

  return {
    title: narrativeTitle, ending, text: narrative, streak, titleLg, titles, ncaaInLine, ncaaMissLine,
    made: madePlayoffsForNarrative, season: AMATEUR_LEAGUES.includes(player.league) ? null : proSeasonNumber
  };
}
