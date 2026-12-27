// COUNTING A CAREER.
//
// Which total a season counts toward, games in a league, NHL seasons, a
// year made of several stints, and the milestones a season crosses.
import { isAmateurLeague } from '../data/teams';
import { surnameOf } from '../data/names';
import { getFullTeamName } from './appHelpers';
import { withTeamArticle } from './format';

// WHICH CAREER TOTAL A SEASON COUNTS TOWARD.
//
// Four buckets: junior and college ('chl', shown as pre-NHL), the AHL, the
// NHL, and every other pro league ('pro'), so a season in the ECHL, the KHL or
// Czechia doesn't count as NHL games. A teenager in the SHL or Liiga is a
// draft prospect playing up, so his games count with the junior ones, where
// the draft looks for them; at twenty he's a pro like anyone else in those
// leagues.
export const statBucketOf = (lg, age = 20) =>
  lg === 'NHL' ? 'nhl'
    : lg === 'AHL' ? 'ahl'
      : isAmateurLeague(lg) || (['SHL', 'LIIGA'].includes(lg) && age < 20) ? 'chl'
        : 'pro';

/** Games one season of the history spent in a given league, split seasons included. */
export const gamesInLeague = (season, lg) => {
  if (!season) return 0;
  if (Array.isArray(season.stints) && season.stints.length) {
    return season.stints.filter(st => st.league === lg).reduce((n, st) => n + (st.games || 0), 0);
  }
  return season.league === lg ? (season.games || 0) : 0;
};

/** Seasons in which he was a real part of an NHL roster: twenty games or more. */
export const nhlSeasonsOf = (p, min = 20) =>
  (p?.seasonHistory || []).filter(s => gamesInLeague(s, 'NHL') >= min).length;
// One season line from the stints played so far.
//
// A season is played in segments now (a World Juniors break, the All-Star break,
// the deadline, then the rest), and each segment is stored as a stint. Two places
// wanted to show "your season so far" and each totted the stints up its own way,
// so the trade deadline screen reported the games actually played while the
// dashboard still showed last season's finished line. The two disagreed by a
// whole year. Both read this now.
//
// Returns the same shape a seasonHistory entry uses, so it can stand in for one.
export function summariseStints(stints) {
  if (!Array.isArray(stints) || stints.length === 0) return null;

  const tot = stints.reduce((acc, s) => ({
    games: acc.games + (s.games || 0),
    goals: acc.goals + (s.g || s.goals || 0),
    assists: acc.assists + (s.a || s.assists || 0),
    plusMinus: acc.plusMinus + (s.pm || s.plusMinus || 0),
    saves: acc.saves + (s.saves || 0),
    shots: acc.shots + (s.shots || 0),
    shutouts: acc.shutouts + (s.sho || s.shutouts || 0),
    // A goalie's record, which is the first thing a goalie is quoted by: the
    // trade deadline screen leads its goalie tiles with W-L-OTL and reads them
    // from here.
    wins: acc.wins + (s.wins || 0),
    losses: acc.losses + (s.losses || 0),
    otl: acc.otl + (s.otl || 0),
    // Ice time is an average, so it has to be weighted by the games in each stint.
    toiGames: acc.toiGames + ((s.avgToi || 0) * (s.games || 0)),
    blocks: acc.blocks + (s.blk || 0),
    sog: acc.sog + (s.sog || 0),
    fot: acc.fot + (s.fot || 0),
    fow: acc.fow + (s.fow || 0),
    pim: acc.pim + (s.pim || 0),
    ppGames: acc.ppGames + ((s.ppToi || 0) * (s.games || 0)),
    ozGames: acc.ozGames + (s.ozPct != null ? s.ozPct * (s.games || 0) : 0),
    ozN: acc.ozN + (s.ozPct != null ? (s.games || 0) : 0)
  }), { games: 0, goals: 0, assists: 0, plusMinus: 0, saves: 0, shots: 0, shutouts: 0, wins: 0, losses: 0, otl: 0, toiGames: 0, ppGames: 0, blocks: 0, sog: 0, fot: 0, fow: 0, pim: 0, ozGames: 0, ozN: 0 });

  const last = stints[stints.length - 1];
  return {
    games: tot.games, goals: tot.goals, assists: tot.assists, plusMinus: tot.plusMinus,
    blocks: tot.blocks, sog: tot.sog, fot: tot.fot, fow: tot.fow, pim: tot.pim,
    saves: tot.saves, shots: tot.shots, shutouts: tot.shutouts,
    wins: tot.wins, losses: tot.losses, otl: tot.otl,
    avgToi: tot.games > 0 ? tot.toiGames / tot.games : 0,
    ppToi: tot.games > 0 ? tot.ppGames / tot.games : 0,
    ozPct: tot.ozN > 0 ? Math.round(tot.ozGames / tot.ozN) : null,
    team: last?.team, league: last?.league, standings: last?.standings,
    inProgress: true
  };
}

// MILESTONES.
//
// The game had none. A career could pass its hundredth goal, its thousandth
// point and its thousandth game without a single line anywhere saying so, and
// those are the nights a career is actually remembered by: the ones where the
// play stops, they fish the puck out and hand it to you.
//
// Worked out by comparing the career total before the season with the total
// after it, so nothing has to be tracked game by game and nothing can fire
// twice. Only the top league counts, because a hundred goals in the American
// League is not the number anybody means.
const GOAL_MARKS   = [1, 50, 100, 200, 300, 400, 500, 600, 700, 800];
const POINT_MARKS  = [100, 250, 500, 750, 1000, 1250, 1500, 1750, 2000];
const GAME_MARKS   = [1, 100, 250, 500, 750, 1000, 1250, 1500];
const ASSIST_MARKS = [250, 500, 750, 1000, 1250];
const WIN_MARKS    = [1, 50, 100, 200, 300, 400, 500, 600];
const SHO_MARKS    = [1, 10, 25, 50, 75, 100];

const crossed = (marks, before, after) => marks.filter(m => before < m && after >= m);

/**
 * What this season passed on the way through. Returns the lines in the order
 * they would have happened, biggest last, so the row ends on the best of them.
 */
export function careerMilestones(before = {}, after = {}, pos = 'C') {
  const out = [];
  const n = (v) => v || 0;

  for (const m of crossed(GAME_MARKS, n(before.games), n(after.games))) {
    out.push(m === 1
      ? 'You played your first NHL game.'
      : `You played your ${m.toLocaleString()}th NHL game.`);
  }

  if (pos === 'G') {
    for (const m of crossed(WIN_MARKS, n(before.wins), n(after.wins))) {
      out.push(m === 1 ? 'You won your first NHL game.' : `You won your ${m}th NHL game.`);
    }
    for (const m of crossed(SHO_MARKS, n(before.shutouts), n(after.shutouts))) {
      out.push(m === 1 ? 'You recorded your first NHL shutout.' : `You recorded your ${m}th NHL shutout.`);
    }
    return out;
  }

  for (const m of crossed(GOAL_MARKS, n(before.goals), n(after.goals))) {
    out.push(m === 1
      ? 'You scored your first NHL goal. The veteran got the puck back for you. You\'ll remember this moment for the rest of your life.'
      : `You scored your ${m}th NHL goal.`);
  }
  for (const m of crossed(ASSIST_MARKS, n(before.assists), n(after.assists))) {
    out.push(`You recorded your ${m.toLocaleString()}th NHL assist.`);
  }
  const ptsBefore = n(before.goals) + n(before.assists);
  const ptsAfter = n(after.goals) + n(after.assists);
  for (const m of crossed(POINT_MARKS, ptsBefore, ptsAfter)) {
    out.push(`You reached ${m.toLocaleString()} career NHL points.`);
  }
  return out;
}

/** What's said on the night of his thousandth NHL game: his own career, read off his seasons. */
export function thousandGames(player) {
  const nhl = (player.seasonHistory || []).filter(s => gamesInLeague(s, 'NHL') > 0);
  const first = nhl[0]?.stints?.find(s => s.league === 'NHL')?.team || nhl[0]?.team || player.team;
  const clubs = new Set(nhl.flatMap(s => (s.stints?.length ? s.stints.filter(x => x.league === 'NHL').map(x => x.team) : [s.team]))).size;
  const t = player.stats?.nhl || {}, cups = nhl.filter(s => s.titleWon).length;
  const n = (v) => (v || 0).toLocaleString('en-US');
  const did = player.pos === 'G' ? `${n(t.wins)} wins and ${n(t.shutouts)} shutouts` : `${n(t.goals)} goals and ${n((t.goals || 0) + (t.assists || 0))} points`;
  const where = clubs > 1 ? `for ${clubs} clubs` : 'and never for anybody else';
  return [
    `Tonight is your 1,000th game in the NHL. When you came out for the warm-up, every man on the team was wearing ${player.number ? `number ${player.number}` : 'your number'} with ${surnameOf(player.name)} on the back. Nobody would say whose idea it was.`,
    `You played your first NHL game for ${withTeamArticle(getFullTeamName(first, 'NHL'), 'NHL')}${nhl[0]?.year ? ` in the ${nhl[0].year}-${String((nhl[0].year + 1) % 100).padStart(2, '0')} season` : ''}. You've played ${nhl.length} seasons since then ${where}. It comes to ${did}${cups ? `, and ${cups > 1 ? `${cups} Stanley Cups` : 'a Stanley Cup'}` : ''}.`,
    "Your family is at centre ice with the Silver Stick. The scoreboard is showing a clip of your first shift, and the bench is laughing at your haircut. Then somebody hands you a microphone."
  ].join('\n');
}
