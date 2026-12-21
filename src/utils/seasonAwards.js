// THE SEASON'S AWARDS.
//
// Who wins what at the end of a season, in the league and from his own
// federation.
import { isDefence, paceOf, rateSeason, ZONE_PM_PER_SEASON, forwardDefence, drawComebackBar, drawCommunityBar, drawRoomBar } from './production';
import { awardsFor } from '../data/leagueAwards';
import { LEAGUE_CONFIG, getOpponentPool, leagueLevel, isAmateurLeague, nhlAndAhl, chlLeagues } from '../data/teams';
import { careerAwardList } from './awardList';
import { gamesInLeague } from './careerStats';

export function isRookieSeason(player) {
  const earlier = (player.seasonHistory || []).map(s => gamesInLeague(s, player.league));
  const myLevel = leagueLevel(player.league);
  const provenElsewhere = !isAmateurLeague(player.league) && (player.seasonHistory || []).some(s =>
    (s.stints?.length ? s.stints : [{ league: s.league, games: s.games }]).some(st =>
      st.league && st.league !== player.league && !isAmateurLeague(st.league)
        && leagueLevel(st.league) <= myLevel && (st.games || 0) > 25));
  return !earlier.some(n => n > 25) && earlier.filter(n => n > 6).length < 2
    && (player.age || 0) < 26 && !provenElsewhere;
}

// THE ROOKIE RACE, WHEN IT WASN'T HIM.
//
// The rookie award was decided on his line alone, so a first NHL season that
// didn't win it never said who did. The winner is a classmate in the NHL when
// one had the better rookie year, and otherwise a first-year from outside his
// class, whose year has to beat both. `makeName` comes from the caller (the
// room's name lists) so this file stays free of the roster.
export function rookieRace({ player, peers = [], g = 0, a = 0, games = 0, awards = [], makeName, teams = [] }) {
  if (player.league !== 'NHL' || !isRookieSeason(player)) return null;
  const trophy = awardsFor('NHL').rookie;
  if (awards.some(x => String(x) === trophy)) return null;
  const mine = g + a;
  const mate = (peers || [])
    .filter(p => !p.retired && p.season?.league === 'NHL' && (p.season.gp || 0) >= 40 && p.pos !== 'G')
    .sort((x, y) => (y.season.pts || 0) - (x.season.pts || 0))[0];
  let w;
  if (mate && (mate.season.pts || 0) > mine) {
    w = { name: mate.name, nat: mate.nat, pos: mate.pos, team: mate.season.team || mate.team, pts: mate.season.pts, gp: mate.season.gp, classmate: true };
  } else {
    // Calder winners score about 55 to 75 points, and this one beat him.
    const pts = Math.round(Math.max(mine + 4 + Math.random() * 9, 52 + Math.random() * 20));
    const gp = 74 + Math.floor(Math.random() * 9);
    const pool = teams.filter(t => t !== player.team);
    const who = makeName ? makeName() : { name: 'A first-year forward', nat: player.nat };
    w = { name: who.name, nat: who.nat, pos: Math.random() < 0.7 ? 'C' : 'RW', team: pool[Math.floor(Math.random() * pool.length)] || null, pts, gp, classmate: false };
  }
  return { trophy, winner: w, mine, games, goalie: player.pos === 'G' };
}

export function _computeAwards({ player, rating, g, a, saves, shots, games, standings, bar, gBar = null, dBar = null, pm = 0, blk = null, toi = null, fot = 0, fow = 0, pim = 0, ozPct = null }) {
  const awards = [];
  const pts = g + a;

  // A trophy has to be won against somebody.
  //
  // `bar` is what it actually took this year, either the best of the player's
  // own draft class or a figure drawn from that league's history. Some years
  // 101 wins it and some years 130 does not.
  const field = bar || { total: 9999, goals: 9999 };
  const wonScoring = pts >= field.total;
  const wonGoals = g >= (field.goals ?? 9999);
  // The MVP is not always the scoring champion, but he has to be at least his
  // equal, so the Hart's bar sits above the Art Ross's. The best player of the
  // last decade has five scoring titles and three MVPs.
  const mvpPace = pts >= field.total * 1.04;
  const isGoalie = player.pos === 'G';
  const isDefense = isDefence(player.pos);
  const svPct = saves / (shots || 1);
  const careerHighGoals = player.stats?.careerHighGoals || 0;

  // Every league, from one table, rather than a switch with a case for five
  // of the twenty. See data/leagueAwards.js for what each one calls its
  // trophies and why some of them are named and some are not.
  const trophy = awardsFor(player.league);
  // How many games this league plays. The workload bars below scale with it,
  // so a college player on a 34-game schedule, or anyone in a 50-game European
  // league, can qualify for these trophies.
  const sched = LEAGUE_CONFIG[player.league]?.games || 82;

  if (standings === 1) awards.push(trophy.regular);

  // The goalie bars move with the league, because a .915 is a good year in the
  // NHL and an ordinary one in a low-event European league.
  const pace = paceOf(player.league);
  const goalieMin = Math.round(sched * 0.45);

  if (isGoalie) {
    // The Vezina is run as a race.
    //
    // Every skater trophy here is won against `bar`, a figure drawn fresh each
    // season and beaten by a classmate often enough to matter. `gBar` is the
    // goalie half of that contest, and it moves, so there's always a field to
    // lose the Vezina and the MVP to.
    const lead = gBar ? gBar.sv : pace.svStar;
    if (svPct >= lead && games >= goalieMin) awards.push(trophy.goalie);
    // A goalie taking the MVP outright is a once-a-generation event: three
    // times in the last forty years. Leading the league is not enough, he has
    // to leave it behind, and over a full starter's workload.
    if (svPct >= lead + 0.016 && games >= Math.round(sched * 0.62)) awards.push(trophy.mvp);
  } else if (isDefense) {
    // How the Norris is decided.
    //
    // It goes on the graded season, the same two halves rateSeason uses, so a
    // ninety-point year and a plus-thirty year at twenty-four minutes a night
    // can both win it.
    //
    // It is decided against a field rather than a fixed bar, as the Vezina is.
    // With a fixed bar all the variance comes from the player, and no
    // threshold matches the curve of the Art Ross.
    const dGrade = rateSeason({ league: player.league, pos: player.pos, games, g, a, pm, blk, toi });
    if (dBar && dGrade >= dBar.grade) awards.push(trophy.dman);
    // And the MVP, which a defenceman wins roughly once a generation, needs
    // the season to be both the best defensive year in the league and a
    // scoring year most forwards would be happy with. Nobody on the blue line
    // has won it since Chris Pronger.
    if (dGrade >= 9.97 && pts >= field.total * 0.95) awards.push(trophy.mvp);
    // The USHL's scoring award is its Forward of the Year, which a defenceman
    // can't win however many points he puts up. He gets the scoring title
    // itself instead.
    if (wonScoring) awards.push(/forward of the year/i.test(trophy.scoring) ? `${player.league} Scoring Champion` : trophy.scoring);
    if (wonGoals) awards.push(trophy.goals);
  } else {
    if (mvpPace) awards.push(trophy.mvp);
    if (wonScoring) awards.push(trophy.scoring);
    if (wonGoals) awards.push(trophy.goals);
  }

  // ==========================================================================
  // THE SEVEN THAT WERE MISSING
  //
  // The game handed out six trophies: an MVP, a scoring title, a goals title,
  // a best defenceman, a best goalie and a rookie. Five of those are won by
  // outscoring people, which meant a shutdown centre, a captain who held a
  // room together and a man who came back from a year that ended in October
  // had nothing they could ever win. Every one below is decided on something
  // the game already simulates and nothing new had to be invented for them,
  // which is the test of whether an award belongs in a game at all.
  //
  // Each is guarded on its own key, because most leagues do not give them out
  // and inventing a Liiga sportsmanship trophy would be worse than silence.
  // ==========================================================================
  const rel = player.relationships || {};
  const teammates = rel.teammates ?? 50;
  const media = rel.media ?? 50;
  const wearsALetter = !!player.isCaptain || !!player.alternateGiven;
  const fullish = games >= Math.round(sched * 0.65);

  // THE PLAYERS' AWARD.
  //
  // The Hart is the writers and this is the room, so it cannot simply be the
  // Hart under another name. The bar for the season is a shade under the MVP's
  // and the second half of it is whether his teammates would actually vote for
  // him, which is a thing the game has tracked all along and never used for
  // anything but dressing-room events. A great player the room has no time for
  // wins the Hart and loses this, and that is the whole point of there being
  // two of them.
  if (trophy.players && fullish && teammates >= 68) {
    const outstanding = isGoalie
      ? svPct >= (gBar ? gBar.sv : pace.svStar) + 0.006
      : isDefense
        ? rateSeason({ league: player.league, pos: player.pos, games, g, a, pm, blk, toi }) >= 9.70
        : pts >= field.total * 0.98;
    if (outstanding) awards.push(trophy.players);
  }

  // THE BEST DEFENSIVE FORWARD.
  //
  // A forward's defending counts here: the shots he blocked, the goals he was
  // on the ice for either way, and the draws he took if he's a centre.
  // defensiveHalf is the same function that grades a defenceman, fed a
  // forward's numbers, with the draws added for a centre because winning them
  // is most of what a defensive centre is for. He still has to be a hockey
  // player: the award has never gone to somebody who could not also play.
  if (trophy.defensiveFwd && !isGoalie && !isDefense && fullish) {
    // Voters know who was sent out for the defensive-zone draws. The cost of
    // those starts to his plus-minus is handed back before he is judged, and a
    // coach who trusted him with the hardest ones is worth a little on top.
    const zoneBack = ozPct == null ? 0 : ((50 - ozPct) * ZONE_PM_PER_SEASON) / 82;
    const zoneCredit = ozPct == null ? 0 : Math.max(0, 50 - ozPct) * 0.004;
    const twoWay = zoneCredit + forwardDefence({
      pmPerGame: (pm || 0) / games + zoneBack, toi,
      blkPerGame: blk == null ? null : blk / games,
      foPct: fot > 0 ? fow / fot : null
    });
    // He still has to be a hockey player. The award has never gone to
    // somebody who could not also play, and without this a fourth-line centre
    // who wins his draws would take it off a sixty-point two-way forward.
    if (twoWay >= 0.70 && pts >= field.total * 0.45) awards.push(trophy.defensiveFwd);
  }

  // SKILL WITHOUT THE PENALTY BOX.
  //
  // This award is the one thing in the game that reads penalty minutes, which
  // also gives the Playmaker archetype something it wins and the Power Forward
  // something he gives up.
  if (trophy.sportsman && !isGoalie && fullish
      && pts >= field.total * 0.68 && pim / games <= 0.33) {
    awards.push(trophy.sportsman);
  }

  // THE GOALIE ON THE SIDE THAT CONCEDED FEWEST.
  //
  // A team award in real life, so it goes on where the club finished as much
  // as on how he played, and it is the one trophy here a good goalie on a bad
  // team cannot win however well he plays. That is the honest shape of it.
  if (trophy.teamGoalie && isGoalie && games >= goalieMin
      && standings <= 2 && svPct >= pace.svStar - 0.006) {
    awards.push(trophy.teamGoalie);
  }

  // COMING BACK.
  //
  // Awarded on what happened last season rather than this one: a year that
  // ended early, followed by a full one. The game already parks a shortened
  // season in the history when an injury finishes it, so this needed nothing
  // except somebody to read it.
  if (trophy.perseverance) {
    const prior = (player.seasonHistory || []).filter(s => (s.games || 0) > 0);
    const lastYear = prior[prior.length - 1];
    const cutShort = !!lastYear && !!lastYear.injuryEnded && (lastYear.games || 0) <= 40;
    // Coming back is the condition, playing well is the case, and somebody
    // else in the league came back too.
    if (cutShort && !careerAwardList(player).includes(trophy.perseverance)
        && games >= Math.round(sched * 0.72) && rating >= drawComebackBar()) {
      awards.push(trophy.perseverance);
    }
  }

  // LEADERSHIP, TWICE, FOR TWO DIFFERENT THINGS.
  //
  // One is what he does away from the rink, which this game measures as what
  // the city thinks of him: the charity nights, the hospital visits, the
  // events he could have skipped for a training session and did not. The other
  // is the room and the result, which is the captain of a side that finished
  // near the top with the players behind him.
  //
  // The community award is for work he did, so it needs some: a hospital
  // visit, a gala, a day with the Cup at the children's ward, this season.
  // Being famous and polite to reporters isn't enough. It also goes to a man
  // once. In thirty-eight years of the King Clancy only Henrik Sedin has won
  // it twice, and the second was shared with his brother; the Messier and the
  // Masterton have never had a repeat winner at all.
  const wonBefore = (key) => !!trophy[key] && careerAwardList(player).includes(trophy[key]);
  const goodWorks = (player.communityWork || 0) - (player.communityCounted || 0);
  if (trophy.community && wearsALetter && fullish && goodWorks >= 1 && !wonBefore('community')
      && media >= 65 && (player.fanStatus || 0) >= drawCommunityBar()) {
    awards.push(trophy.community);
  }
  // On a team near the top of its own league: the top quarter, which is a fair
  // standard in a thirty-two-team league and in a twelve-team one.
  const teamCount = (getOpponentPool(player.league) || []).length || 32;
  if (trophy.leadership && player.isCaptain && fullish && !wonBefore('leadership')
      && standings <= Math.ceil(teamCount / 4) && teammates >= drawRoomBar()) {
    awards.push(trophy.leadership);
  }

  // A rookie is in his first real season in this league, the way the Calder
  // counts it: no earlier season with more than 25 games in it, and not two
  // with more than six. In the NHL he also has to be under 26.
  //
  // And a rookie is new to the pro game, not just new to the league. The AHL's
  // rule is the model: a man with a full season in the NHL or a top European
  // league behind him isn't a rookie in Hershey, and the SHL handed its rookie
  // award to a 37-year-old coming home from a career abroad. Under 26
  // everywhere, the NHL's cutoff, and no earlier full season in a pro league
  // at least as strong as this one.
  if (isRookieSeason(player)) {
    // ONE ROOKIE AWARD, THREE POSITIONS, ONE STANDARD.
    //
    // The bars are set so a first-year of a given standard wins it at the same
    // rate whether he's a forward, a defenceman or a goalie.
    const rookiePace = isGoalie
      ? (svPct >= (gBar ? gBar.sv : pace.svStar) - 0.020 && games >= goalieMin)
      : isDefense
        ? rateSeason({ league: player.league, pos: player.pos, games, g, a, pm, blk, toi }) >= 7.50
        : pts >= field.total * 0.60;
    if (rookiePace) awards.push(trophy.rookie);
  }

  // The one record the game tracks by name.
  if (player.league === 'NHL' && g > 92) {
    if (careerHighGoals > 92) {
      if (g > careerHighGoals) awards.push(`\u{1F451} BROKE OWN GOAL RECORD (${g})`);
    } else {
      awards.push(`\u{1F451} BROKE GRETZKY'S GOAL RECORD (${g})`);
    }
  }

  // The All-Star Game happens in January and is played on its own screen, so
  // selection for it is not an end-of-season honour. Awarding it from the
  // final rating meant a player could finish the year holding an "NHL
  // All-Star" trophy for a game that never appeared in his season. The flag is
  // set when the game is played, and cleared at season end.
  //
  // There's no NHL First All-Star Team. It would sit beside the Hart and the
  // Art Ross as one more line for the same great season.
  if (player.storylines?.allStarSelected && nhlAndAhl.includes(player.league)) {
    awards.push(player.league === 'NHL' ? 'NHL All-Star' : 'AHL All-Star');
  }

  if (rating >= 8.5) {
    if (player.league === 'NHL') {
      // Nothing extra: see above.
    } else if (chlLeagues.includes(player.league)) {
      awards.push(`${player.league} 1st All-Star Team`);
    } else if (player.league === 'NCAA') {
      awards.push('1st Team All-American');
    } else if (player.league && player.league !== 'AHL') {
      awards.push(`${player.league} All-Star`);
    }
  }

  return awards;
}

// A COUNTRY'S PLAYER OF THE YEAR.
//
// Sweden, Czechia and Slovakia each name one, and it's for a national of that
// country wherever he plays, which in practice means the NHL: every Guldpucken
// since Swedes in the NHL became eligible in 2015, and every Zlatá hokejka in
// the last decade, went to an NHL player. A European league's MVP can still
// take it in a year when nobody back home in the NHL had a big one, which is
// likelier for Slovakia, with a handful of NHL regulars, than for Sweden.
//
// In the NHL he wins it with one of the league's big trophies, or with a
// scoring year his countrymen don't match. `share` is that year as a share of
// what won the scoring title, and it's highest where the most of them are:
// Sweden has a dozen first-liners in the league, Slovakia a couple. A
// defenceman's line is lower, and a goalie needs the Vezina or the Hart.
const NATIONAL_AWARDS = {
  // Guldpucken is for Swedes in the SHL or the NHL, and nowhere else.
  SWE: { name: 'Guldpucken (Swedish Player of the Year)', share: 0.82, euroChance: 0.10, onlyIn: 'SHL' },
  CZE: { name: 'Zlatá hokejka (Czech Player of the Year)', share: 0.76, euroChance: 0.15 },
  SVK: { name: 'Hokejista roka (Slovak Player of the Year)', share: 0.58, euroChance: 0.40 }
};
export function nationalAward({ nat, pos, league, awards = [], games = 0, pts = 0, bar = null }) {
  const award = NATIONAL_AWARDS[nat];
  if (!award || !league || isAmateurLeague(league)) return null;
  const sched = LEAGUE_CONFIG[league]?.games || 82;
  if (games < Math.round(sched * 0.65)) return null;
  const t = awardsFor(league);
  const won = (key) => !!t[key] && awards.includes(t[key]);
  if (league === 'NHL') {
    const major = ['mvp', 'scoring', 'goals', 'dman', 'goalie', 'players'].some(won);
    if (major) return award.name;
    if (pos === 'G' || !bar?.total) return null;
    const line = award.share * (isDefence(pos) ? 0.6 : 1);
    return pts >= bar.total * line ? award.name : null;
  }
  // Outside the NHL, only the MVP of a top European league is in the
  // conversation, and only in a year the NHL contingent leaves it open.
  if (award.onlyIn && league !== award.onlyIn) return null;
  if (leagueLevel(league) <= 8 && league !== 'AHL' && won('mvp') && Math.random() < award.euroChance) return award.name;
  return null;
}
