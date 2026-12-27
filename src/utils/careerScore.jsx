import { forwardCareerGrade, rateSeason, isDefence } from './production';
import { nhlFarmLeagues, chlLeagues } from '../data/teams';

// The NHL part of one season. A year split between the NHL and the AHL is one
// history entry, filed under whichever league it ended in with the whole
// year's totals, so reading it by its league gave forty NHL games and thirty
// AHL ones either all to the NHL or none of them. The stints say which games
// were where.
const nhlPart = (s) => {
  if (Array.isArray(s.stints) && s.stints.length) {
    const st = s.stints.filter(x => x.league === 'NHL');
    if (!st.length) return null;
    const sum = (k) => st.reduce((n, x) => n + (x[k] || 0), 0);
    const games = sum('games');
    return {
      games, goals: sum('g'), assists: sum('a'), plusMinus: sum('pm'), blocks: sum('blk'),
      saves: sum('saves'), shots: sum('shots'),
      avgToi: games > 0 ? st.reduce((n, x) => n + (x.avgToi || 0) * (x.games || 0), 0) / games : 0
    };
  }
  return s.league === 'NHL' ? s : null;
};

/**
 * Minutes a night across an NHL career.
 *
 * Banked as a running total from now on, but a career saved before that was
 * being kept has none, so it is rebuilt from the seasons themselves. Failing
 * both, null, and the grade falls back to the middle of the ice-time range
 * rather than to zero, which would read every old defenceman as buried.
 */
const nhlCareerToi = (player) => {
  const banked = player.stats?.nhl?.toiGames || 0;
  const gp = player.stats?.nhl?.games || 0;
  if (banked > 0 && gp > 0) return banked / gp;

  const nhlYears = (player.seasonHistory || []).map(nhlPart).filter(s => s && (s.games || 0) > 0);
  const mins = nhlYears.reduce((n, s) => n + (s.avgToi || 0) * s.games, 0);
  const games = nhlYears.reduce((n, s) => n + s.games, 0);
  return games > 0 && mins > 0 ? mins / games : null;
};

// What a medal is worth: the event, its name in the breakdown, then gold, silver and bronze.
const MEDALS = [['Olympics', 'Olympic', 250, 120, 80], ['World Championship', 'World Championship', 100, 50, 30], ['World Juniors', 'World Juniors', 100, 50, 30]];

export function computeCareerScore(player) {
  let score = 0;
  const breakdown = [];

  const addPoints = (points, label) => {
    if (points === 0) return;
    score += points;
    breakdown.push({ label, points });
  };

  const history = player.seasonHistory || [];

  // A career's trophies live in two places and this only ever read one of them.
  // stats.awards holds the Stanley Cups and the international medals; every
  // season award the game hands out, the Hart, the Conn Smythe, the Vezina, the
  // Norris, the Art Ross, the Rocket, the Calder and every All-Star Team, is
  // written onto that season's history entry and never copied up.
  //
  // The two lists aren't disjoint, though. A cup and a medal are written to
  // both ("2032 Calder Cup" on the season and on the career list), so reading
  // both counted every championship and every medal twice: two Calder Cups for
  // one, four Olympic golds for two. Each trophy is kept once, by its year and
  // its name, however the two lists happen to word it.
  const keyOf = (a) => {
    const str = String(a).toLowerCase();
    const year = (str.match(/\b(?:19|20)\d{2}\b/) || [''])[0];
    const words = str.replace(/\b(?:19|20)\d{2}\b/g, '').match(/[a-z]+/g) || [];
    return `${year}:${[...new Set(words)].sort().join(' ')}`;
  };
  const seen = new Set();
  const awards = [
    ...(player.stats?.awards || []),
    ...history.flatMap(s => s.awards || [])
  ].filter(a => {
    // The NHL First All-Star Team isn't in the game; older saves can still
    // carry it, and it doesn't score.
    if (/1st team all-star/i.test(String(a))) return false;
    const k = keyOf(a);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  const teams = player.teamsPlayedFor || [];

  // 1. AWARDS & CHAMPIONSHIPS
  const countMatch = (str) => awards.filter(a => a.includes(str)).length;

  // "Hart Trophy" for one, "Hart Trophy ×2" for more.
  const times = (k, name) => (k === 1 ? name : `${name} ×${k}`);

  const hart = countMatch('Hart');
  const smythe = countMatch('Conn Smythe');
  const vezina = countMatch('Vezina');
  const norris = countMatch('Norris');
  const ross = countMatch('Art Ross');
  const rocket = countMatch('Maurice Richard');
  const calder = countMatch('Calder Trophy');
  const allStar = countMatch('All-Star');
  const stanleyCup = countMatch('Stanley Cup');
  const calderCup = countMatch('Calder Cup');
  const memCup = countMatch('Memorial Cup');
  const ncaaTitle = countMatch('National Championship');
  const minorAwards = countMatch('Player of the Year') + countMatch('Red Tilson') + countMatch('All-American');

  if (hart > 0) addPoints(hart * 400, times(hart, 'Hart Trophy'));
  if (smythe > 0) addPoints(smythe * 400, times(smythe, 'Conn Smythe Trophy'));
  if (vezina > 0) addPoints(vezina * 300, times(vezina, 'Vezina Trophy'));
  if (norris > 0) addPoints(norris * 300, times(norris, 'Norris Trophy'));
  if (ross > 0) addPoints(ross * 300, times(ross, 'Art Ross Trophy'));
  if (rocket > 0) addPoints(rocket * 300, times(rocket, 'Maurice "Rocket" Richard Trophy'));
  if (calder > 0) addPoints(calder * 200, times(calder, 'Calder Trophy'));
  if (allStar > 0) addPoints(allStar * 75, times(allStar, 'All-Star Team'));
  if (stanleyCup > 0) addPoints(stanleyCup * 600, times(stanleyCup, 'Stanley Cup'));
  if (calderCup > 0) addPoints(calderCup * 100, times(calderCup, 'Calder Cup'));
  if (memCup > 0) addPoints(memCup * 100, times(memCup, 'Memorial Cup'));
  if (ncaaTitle > 0) addPoints(ncaaTitle * 100, times(ncaaTitle, 'NCAA Title'));

  // BACK TO BACK.
  //
  // A title won the year after another is worth more than the same title on
  // its own: each one in an unbroken run after the first adds a third of a
  // title again. Three Stanley Cups in a row add two of these.
  const streakBonus = (name, worth) => {
    const years = [...new Set(awards.filter(a => a.includes(name))
      .map(a => Number((String(a).match(/\b(?:19|20)\d{2}\b/) || [0])[0])).filter(Boolean))].sort((a, b) => a - b);
    return years.filter((y, i) => i > 0 && years[i - 1] === y - 1).length * worth;
  };
  const repeats = streakBonus('Stanley Cup', 200) + streakBonus('Calder Cup', 35) + streakBonus('Memorial Cup', 35);
  if (repeats > 0) addPoints(repeats, 'Back-to-back championships');
  for (const [event, name, gold, silver, bronze] of MEDALS) {
    for (const [metal, worth] of [['Gold', gold], ['Silver', silver], ['Bronze', bronze]]) {
      const won = awards.filter(a => a.includes(metal) && a.includes(event)).length;
      if (won > 0) addPoints(won * worth, times(won, `${name} ${metal}`));
    }
  }
  // A club's trophies more than his own, so they're worth little.
  const jennings = countMatch('Jennings'), presidents = countMatch("Presidents' Trophy");
  if (jennings > 0) addPoints(jennings * 50, times(jennings, 'William M. Jennings Trophy'));
  if (presidents > 0) addPoints(presidents * 25, times(presidents, "Presidents' Trophy"));
  if (minorAwards > 0) addPoints(minorAwards * 50, times(minorAwards, 'Junior or College Award'));

  // 2. LONGEVITY & SEASONAL MILESTONES
  let nhlSeasons = 0, otherSeasons = 0, hundredPtSeasons = 0, fiftyGoalSeasons = 0, demotions = 0;
  let prevLg = null;

  history.forEach(s => {
    const nhl = nhlPart(s);
    if (nhl && (nhl.games || 0) > 0) nhlSeasons++;
    else otherSeasons++;

    // NHL goals and points only. A fifty-goal year counted thirty in the NHL
    // and twenty in the AHL as fifty.
    const pts = nhl ? (nhl.goals || 0) + (nhl.assists || 0) : 0;
    if (pts >= 100) hundredPtSeasons++;
    if (nhl && (nhl.goals || 0) >= 50) fiftyGoalSeasons++;

    if (prevLg === 'NHL' && [...nhlFarmLeagues, ...chlLeagues].includes(s.league)) demotions++;
    prevLg = s.league;
  });

  const n = (k, one, many) => (k === 1 ? `One ${one}` : `${k} ${many}`);

  // AN NHL SEASON IS WORTH WHAT HE DID IN IT.
  //
  // Every NHL season was a flat 75, so twenty years of turning up came to
  // fifteen hundred points on their own, most of the way to Franchise
  // Cornerstone before he'd done anything. Each season now counts by its own
  // grade, the same rateSeason grade the recap gives it: an ordinary season
  // (5.0) is worth about forty, a very good one (7.0) about eighty-five, a
  // Hart-type year (9.0) about a hundred and thirty. A season of under twenty
  // games is a cup of coffee and worth five.
  const seasonValue = (s) => {
    if ((s.games || 0) < 20) return 5;
    const grade = rateSeason({
      league: 'NHL', pos: player.pos, games: s.games, g: s.goals || 0, a: s.assists || 0,
      pm: s.plusMinus || 0, blk: s.blocks ?? null, saves: s.saves || 0, shots: s.shots || 0, toi: null
    });
    return Math.round(18 + Math.max(0, grade - 4) * 22);
  };
  const nhlSeasonPoints = history.map(nhlPart).filter(s => s && (s.games || 0) > 0).reduce((a, s) => a + seasonValue(s), 0);
  if (nhlSeasons > 0) addPoints(nhlSeasonPoints, n(nhlSeasons, 'NHL season', 'NHL seasons'));
  if (otherSeasons > 0) addPoints(otherSeasons * 10, n(otherSeasons, 'season outside the NHL', 'seasons outside the NHL'));
  if (hundredPtSeasons > 0) addPoints(hundredPtSeasons * 150, n(hundredPtSeasons, '100-point season', '100-point seasons'));
  if (fiftyGoalSeasons > 0) addPoints(fiftyGoalSeasons * 150, n(fiftyGoalSeasons, '50-goal season', '50-goal seasons'));

  // 3. CAREER MILESTONES
  const nhlGames = player.stats?.nhl?.games || 0;
  const nhlGoals = player.stats?.nhl?.goals || 0;
  // Kept light: the seasons above already count the games.
  if (nhlGames >= 1000) addPoints(250, '1,000 NHL games');
  else if (nhlGames >= 500) addPoints(100, '500 NHL games');
  if (nhlGoals >= 500) addPoints(400, '500 NHL goals');

  // 3b. WHAT KIND OF PLAYER HE ACTUALLY WAS
  //
  // Everything above this is a counting stat, so the score could only ever go
  // up with time on the clock: twenty years of forty-point seasons out-scored
  // ten years of being the best player in the league, and the top tier was
  // reachable by turning up for long enough. Rate is the other half of a
  // career, so it is scored here and it gates the top two tiers below.
  const isGoalieScore = player.pos === 'G';
  const isDefenceScore = isDefence(player.pos);
  const nhl = player.stats?.nhl || {};
  const nhlPts = (nhl.goals || 0) + (nhl.assists || 0);
  const nhlGp = nhl.games || 0;
  const svPct = (nhl.shots || 0) > 0 ? (nhl.saves || 0) / nhl.shots : 0;

  // A DEFENCE CAREER IS NOT A THIN FORWARD CAREER.
  //
  // The rate test above was points per game for every skater, with a softer
  // bar for a defenceman, which marks him generously at the wrong job rather
  // than fairly at his own. Measured on it, a nine-hundred-game shutdown
  // number one at 0.30 a game and plus a hundred and eighty cleared no bar at
  // all, took no rate points, and could not reach either of the top two tiers
  // however long he played: the Hall of Fame gate asked him for 0.48 a game.
  //
  // He is graded on the career the way a season is graded, through rateSeason
  // itself, so the two halves are weighted the way they are everywhere else.
  // On that scale an ordinary number four comes out 4.8, a solid top pair 5.8,
  // that shutdown number one 6.7, a two-way number one 7.2 and a Makar 8.8.
  const careerToi = nhlCareerToi(player);
  const dGrade = (isDefenceScore && nhlGp >= 100)
    ? rateSeason({
        league: 'NHL', pos: player.pos, games: nhlGp,
        g: nhl.goals || 0, a: nhl.assists || 0, pm: nhl.plusMinus || 0,
        blk: nhl.blocks || null, toi: careerToi
      })
    : 0;

  // The forward equivalent, for the same reason: see forwardCareerGrade.
  const fGrade = (!isDefenceScore && !isGoalieScore && nhlGp >= 100)
    ? forwardCareerGrade({
        games: nhlGp, goals: nhl.goals || 0, points: nhlPts, sog: nhl.sog || 0,
        pm: nhl.plusMinus || 0, blk: nhl.blocks ?? null, toi: careerToi,
        fot: nhl.fot || 0, fow: nhl.fow || 0
      })
    : 0;

  if (isDefenceScore && nhlGp >= 100) {
    const reason = `${dGrade.toFixed(1)} two-way career grade`;
    if (dGrade >= 7.9) addPoints(600, reason);
    else if (dGrade >= 7.2) addPoints(400, reason);
    else if (dGrade >= 6.2) addPoints(200, reason);
    else if (dGrade >= 5.4) addPoints(75, reason);
  } else if (!isGoalieScore && nhlGp >= 100) {
    const reason = `${fGrade.toFixed(1)} career grade`;
    if (fGrade >= 7.9) addPoints(600, reason);
    else if (fGrade >= 7.2) addPoints(400, reason);
    else if (fGrade >= 6.2) addPoints(200, reason);
    else if (fGrade >= 5.4) addPoints(75, reason);
  } else if (isGoalieScore && nhlGp >= 100) {
    if (svPct >= 0.925) addPoints(600, `${svPct.toFixed(3).replace('0.', '.')} career save percentage`);
    else if (svPct >= 0.918) addPoints(400, `${svPct.toFixed(3).replace('0.', '.')} career save percentage`);
    else if (svPct >= 0.910) addPoints(200, `${svPct.toFixed(3).replace('0.', '.')} career save percentage`);
  }

  // 4. MODIFIERS
  if (player.isGenerational) addPoints(250, 'Generational talent');
  if (teams.length >= 5) addPoints(150, 'Played for five or more clubs');
  if (nhlSeasons >= 10 && teams.length <= 2) addPoints(150, 'Ten NHL seasons with one organization');
  if (demotions > 0) addPoints(demotions * -25, demotions === 1 ? 'Sent down from the NHL' : `Sent down from the NHL ${demotions} times`);

  // 5. CALCULATE TIER
  //
  // The top two tiers are not for sale by the year. A generational player was
  // better than everyone else while he played, so the rate has to say so: a
  // point a game for a forward, two thirds of that from the back end, .925 in
  // a net. A player who piled up a huge total without ever being that is a
  // Franchise Cornerstone, which is not an insult.
  const enoughNhl = nhlGp >= 400;
  // Measured across eleven hundred games of each archetype, on the three-part
  // defensive half: an ordinary number four comes out 4.8 and a solid top pair
  // 5.7, so neither gate is cheap; a pure shutdown number one lands 6.2 to 6.5
  // and a two-way number one 7.0, which is what the Hall of Fame gate is for;
  // the top gate wants an elite offensive defenceman at 7.4 or a Makar at 8.1.
  // A forward is gated on the same two numbers as a defenceman now, because
  // both are marked out of ten on the same scale. It was points per game, so
  // a four-hundred-goal power forward could not reach either gate.
  const iconRate = isGoalieScore ? svPct >= 0.925 : isDefenceScore ? dGrade >= 7.3 : fGrade >= 7.3;
  // The Hall also inducts winners: every Stanley Cup past the second lowers the
  // rate it asks for, as it did for Kevin Lowe's six. A fourth Cup brings a
  // skater's bar from 6.1 to 5.7, never below 5.5.
  const winnerEase = Math.max(0, stanleyCup - 2);
  const fameRate = isGoalieScore
    ? svPct >= Math.max(0.905, 0.915 - 0.004 * winnerEase)
    : (isDefenceScore ? dGrade : fGrade) >= Math.max(5.5, 6.1 - 0.2 * winnerEase);

  let tier = "Minor Leaguer";
  let color = "text-slate-400";

  if (score >= 4500 && enoughNhl && iconRate) { tier = "Generational Icon"; color = "text-[#F59E0B]"; }
  else if (score >= 3000 && nhlGp >= 250 && fameRate) { tier = "Hall of Famer"; color = "text-[#c084fc]"; }
  else if (score >= 1800) { tier = "Franchise Cornerstone"; color = "text-[#3b82f6]"; }
  else if (score >= 1000) { tier = "Solid Pro"; color = "text-[#22E748]"; }
  else if (score >= 400) { tier = "Journeyman"; color = "text-slate-300"; }

  breakdown.sort((a, b) => b.points - a.points);

  return { total: score, tier, color, breakdown: breakdown.slice(0, 6) };
}
// THE HALL OF FAME.
//
// No vote is played out. The career score already decides the tier, and the
// two top tiers are the Hall of Fame; what the score adds is how long he
// waits. A player is eligible three years after his last season. The clearest
// cases go in the first year they can, and a career that only just cleared the
// bar waits a few years on the ballot before the call comes. A strong career
// that missed the bar spends its years on the ballot and is never called.
export function hallOfFame(score, lastSeasonYear) {
  if (!score) return null;
  const eligible = (lastSeasonYear || 2026) + 4;
  const inducted = score.tier === 'Generational Icon' || score.tier === 'Hall of Famer';
  if (inducted) {
    const wait = score.tier === 'Generational Icon' || score.total >= 3800
      ? 0
      : Math.min(6, Math.ceil((3800 - score.total) / 200));
    return {
      inducted: true,
      classYear: eligible + wait,
      ballot: wait === 0 ? 'First Ballot' : wait === 1 ? 'Second year on the ballot' : `${wait + 1} years on the ballot`
    };
  }
  if (score.tier === 'Franchise Cornerstone' && score.total >= 2400) {
    return { inducted: false, nearMiss: true, eligible };
  }
  return null;
}

/**
 * A classmate's career score, on the player's scale.
 *
 * The draft class at retirement is ranked by career score, so every classmate
 * needs one. They don't have a season-by-season history or named trophies, so
 * this is the same sum built from what a classmate does keep: NHL seasons and
 * the seasons outside it, 100-point and 50-goal years, the game and goal
 * milestones, the career grade measured exactly as the player's is, and his
 * titles, trophies and All-Star nods at the player's weights. A trophy counts
 * 300, which is what most of the NHL's individual awards are worth above.
 *
 * A class from an older save has no NHL record of its own. Its seasons are
 * split by guessing the first four were spent outside the NHL, which is about
 * where a drafted player is at twenty-two.
 */
export function peerCareerScore(peer) {
  const c = peer?.career || {};
  const n = c.nhl || null;
  const nhlSeasons = n ? n.seasons : Math.max(0, (c.seasons || 0) - 4);
  const other = Math.max(0, (c.seasons || 0) - nhlSeasons);
  const nh = n || c;
  const gp = nh.gp || 0, g = nh.g || 0, pts = g + (nh.a || 0);
  const toi = gp > 0 && nh.toiGames ? nh.toiGames / gp : null;
  // A classmate's seasons are valued like the player's, each by how good it
  // was. He keeps no season-by-season record, so every NHL season is taken at
  // the grade of his NHL career as a whole.
  const careerGrade = gp <= 0 ? 4 : peer.pos === 'G'
    ? rateSeason({ league: 'NHL', pos: 'G', games: gp, saves: nh.saves || 0, shots: nh.shots || 0 })
    : rateSeason({ league: 'NHL', pos: peer.pos, games: gp, g, a: nh.a || 0, pm: nh.pm || 0, blk: nh.blk ?? null, toi });
  const perSeason = gp / Math.max(1, nhlSeasons) < 20 ? 5 : Math.round(18 + Math.max(0, careerGrade - 4) * 22);
  let s = nhlSeasons * perSeason + other * 10 + (n?.hundred || 0) * 150 + (n?.fifty || 0) * 150;
  if (gp >= 1000) s += 250; else if (gp >= 500) s += 100;
  if (g >= 500) s += 400;

  if (peer.pos === 'G') {
    const sv = (nh.shots || 0) > 0 ? (nh.saves || 0) / nh.shots : 0;
    if (gp >= 100) s += sv >= 0.925 ? 600 : sv >= 0.918 ? 400 : sv >= 0.910 ? 200 : 0;
  } else if (gp >= 100) {
    const grade = isDefence(peer.pos)
      ? rateSeason({ league: 'NHL', pos: peer.pos, games: gp, g, a: nh.a || 0, pm: nh.pm || 0, blk: nh.blk || null, toi })
      : forwardCareerGrade({ games: gp, goals: g, points: pts, sog: nh.sog || 0, pm: nh.pm || 0, blk: nh.blk ?? null, toi, fot: nh.fot || 0, fow: nh.fow || 0 });
    s += grade >= 7.9 ? 600 : grade >= 7.2 ? 400 : grade >= 6.2 ? 200 : grade >= 5.4 ? 75 : 0;
  }

  s += (c.titles || 0) * 600 + (c.trophies || 0) * 300 + (c.allStars || 0) * 75;
  return Math.round(s);
}
