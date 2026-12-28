// OWNING A JUNIOR CLUB.
//
// A majority stake in a real CHL or USHL club, priced so that only an
// established player can buy one. A CHL club is worth somewhere around $15M to
// $70M by its market (London has been put at CA$23M, the Calgary Hitmen near
// $69M); a USHL club less. The stake is 51% of that, paid in one go.
//
// What it does: the club goes on playing its seasons in the world, and each
// summer he hears how it went, banks its profit or covers its loss, and decides
// whether to spend to win or build slowly. Spending pushes its strength up for
// next season and costs more; building costs little and fills its future. The
// stake's value follows the club's strength, and it can be sold in any summer.
// Each season he owns it counts as community work in the city and brings a
// few fans. It never touches his own ratings. One club at a time.
import { getOpponentPool, isAmateurLeague } from '../data/teams';
import { clubKey, clubOf } from './clubs';
import { clubRecord } from './leagueState';
import { seasonYear } from './season';
import { getFullTeamName } from './appHelpers';
import { ordinal } from './gameHelpers';
import { leagueLabel } from '../data/euroLeagues';
import { fanGain } from './fame';

export const CLUB_LEAGUES = ['OHL', 'WHL', 'QMJHL', 'USHL'];
const BASE = { OHL: 32000000, WHL: 34000000, QMJHL: 24000000, USHL: 20000000 };
export const STAKE = 0.51;
// What a season of each plan costs to run, on top of the club's own budget.
export const PLANS = {
  win: { label: 'Spend to win', cost: 1200000 },
  build: { label: 'Build slowly', cost: 300000 }
};

// A number from 0 to 1 that's always the same for the same words.
const unit = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 1000) / 1000;
};
// The club's market, fixed for good: a big city or a small one, from 0.6 to 1.6.
const market = (team, league) => 0.6 + unit(`${league}:${team}:market`);
const CHL = ['OHL', 'WHL', 'QMJHL'];

/** What the whole club is worth this summer. */
export function clubValue(p, team, league) {
  const { p: strength } = clubRecord(p?.leagueState, team, league);
  const years = Math.max(0, seasonYear(p) - 2026);
  const v = (BASE[league] || 20000000) * market(team, league) * (0.8 + 0.4 * strength) * Math.pow(1.03, years);
  return Math.round(v / 100000) * 100000;
}

export const stakePrice = (p, team, league) => Math.round(clubValue(p, team, league) * STAKE / 100000) * 100000;

/**
 * The clubs whose owners will sell this summer: every junior club he played
 * for, then two more, the same two all summer.
 */
// Clubs nobody can buy a piece of: the US National Team Development Program
// plays in the USHL, but USA Hockey runs it.
const NOT_FOR_SALE = ['NTDP'];

export function clubsForSale(p) {
  if (p?.club) return [];
  const own = (p?.teamsPlayedFor || []).map(clubOf).filter(c => CLUB_LEAGUES.includes(c.league) && !NOT_FOR_SALE.includes(c.team));
  const all = CLUB_LEAGUES.flatMap(league => (getOpponentPool(league) || []).map(t => ({ team: t.id, league })))
    .filter(c => !NOT_FOR_SALE.includes(c.team));
  const year = seasonYear(p);
  const pick = (n) => all[(year * 7919 + n * 104729) % all.length];
  const list = [...own];
  for (let n = 1; list.length < own.length + 2 && n < 20; n++) {
    const c = pick(n);
    if (c && !list.some(x => x.team === c.team && x.league === c.league)) list.push(c);
  }
  return list.map(c => ({ ...c, name: getFullTeamName(c.team, c.league), price: stakePrice(p, c.team, c.league), mine: own.some(o => o.team === c.team && o.league === c.league) }));
}

/**
 * The club an owner rings him about, once, from 32 on: one he can pay for,
 * with his own old clubs first. Null when there's nothing to offer.
 */
export function clubOnOffer(p) {
  if ((p?.age || 0) < 32 || p.club || p.clubOffered || p.pastClubs?.length || isAmateurLeague(p.league)) return null;
  const bank = p.stats?.earnings || 0;
  return clubsForSale(p).find(c => c.price <= bank) || null;
}

export function buyClub(p, team, league) {
  const price = stakePrice(p, team, league);
  if (p?.club || (p?.stats?.earnings || 0) < price) return p;
  return {
    ...p,
    stats: { ...p.stats, earnings: p.stats.earnings - price },
    // For the next season review (recapTiles boughtTiles).
    bought: [...(p.bought || []), { team, league, cost: price }],
    // The season already on the books was played before he owned it.
    club: { team, league, since: seasonYear(p), paid: price, plan: 'build', planPaid: 0, reported: p.leagueHistory?.latest ?? null, seasons: 0, titles: 0, best: null, profit: 0 }
  };
}

/** Sell the stake at what it's worth now. The record of it is kept for the retirement screen. */
export function sellClub(p) {
  const c = p?.club;
  if (!c) return p;
  const value = stakePrice(p, c.team, c.league);
  return {
    ...p,
    stats: { ...p.stats, earnings: (p.stats?.earnings || 0) + value },
    club: null,
    pastClubs: [...(p.pastClubs || []), { ...c, until: seasonYear(p), soldFor: value }]
  };
}

/**
 * The summer report on last season: where it finished, whether it won the
 * league, and what the season made or lost. Returns { player, report }, or
 * null when there's no finished season to report on yet.
 */
export function clubSummer(p) {
  const c = p?.club;
  if (!c) return null;
  const seasons = p.leagueHistory?.seasons || {};
  const year = p.leagueHistory?.latest;
  const rec = seasons[year]?.[c.league];
  if (!rec || c.reported === year) return null;
  const table = rec.table || [];
  const at = table.indexOf(c.team);
  const finish = at >= 0 ? at + 1 : null;
  const size = table.length || 1;
  const champion = rec.champion === c.team;
  const { p: strength, f: future } = clubRecord(p.leagueState, c.team, c.league);
  // A CHL champion goes on to the Memorial Cup against the other two league
  // champions and a host, and a strong one wins it more often.
  const memCup = champion && CHL.includes(c.league) && unit(`${c.team}:${year}:memcup`) < 0.15 + 0.3 * strength;
  // How many of his players went in the NHL draft: more from a club with a
  // deep pipeline, fewer from the USHL.
  const drafted = Math.max(0, Math.round(future * 3 + unit(`${c.team}:${year}:draft`) * 1.6 - (c.league === 'USHL' ? 1 : 0.5)));
  // Revenue follows the market and how the club did. The plan was paid when
  // he chose it, so the season's result takes it off but the bank doesn't again.
  const value = clubValue(p, c.team, c.league);
  const placed = finish ? 1 - (finish - 1) / Math.max(1, size - 1) : 0.5;
  // A bottom club runs at a loss before any plan; a top one makes a few
  // percent of its value, more with a title or a Memorial Cup.
  const revenue = Math.round(value * 0.04 * (1.5 * placed - 0.25 + (champion ? 0.3 : 0) + (memCup ? 0.2 : 0)) / 10000) * 10000;
  const pnl = revenue - (c.planPaid || 0);
  const club = {
    ...c, reported: year, planPaid: 0, seasons: c.seasons + 1, titles: c.titles + (champion ? 1 : 0),
    memCups: (c.memCups || 0) + (memCup ? 1 : 0), drafted: (c.drafted || 0) + drafted,
    best: finish && (!c.best || finish < c.best) ? finish : c.best, profit: c.profit + pnl
  };
  return {
    // The club is his in the city too: a season of its community nights and
    // a few more fans. See the King Clancy in seasonAwards.
    player: { ...p, club, stats: { ...p.stats, earnings: Math.max(0, (p.stats?.earnings || 0) + revenue) },
      communityWork: (p.communityWork || 0) + 1, fanStatus: fanGain(p.fanStatus, 10) },
    report: { finish, size, champion, memCup, drafted, pnl, value: Math.round(value * STAKE / 100000) * 100000, name: getFullTeamName(c.team, c.league) }
  };
}

/** What the plan does to the club for the season ahead. Applied when it's chosen. */
export function ownerPush(state, club) {
  if (!club) return state;
  const key = clubKey(club.team, club.league);
  const rec = clubRecord(state, club.team, club.league);
  const next = club.plan === 'win'
    ? { ...rec, p: Math.min(0.97, rec.p + 0.06), f: Math.max(0.03, rec.f - 0.03) }
    : { ...rec, f: Math.min(0.97, rec.f + 0.06) };
  return { ...state, [key]: next };
}

/** One line for the retirement screen, for the club he owns or last owned. */
export function ownershipLine(p) {
  const c = p?.club || (p?.pastClubs || []).slice(-1)[0];
  if (!c) return null;
  const name = getFullTeamName(c.team, c.league);
  const until = p?.club ? 'present' : c.until;
  const bits = [];
  if (c.titles) bits.push(`${c.titles} ${leagueLabel(c.league)} ${c.titles === 1 ? 'title' : 'titles'}`);
  else if (c.best) bits.push(`best finish ${ordinal(c.best)}`);
  if (c.memCups) bits.push(`${c.memCups} Memorial ${c.memCups === 1 ? 'Cup' : 'Cups'}`);
  if (c.drafted) bits.push(`${c.drafted} ${c.drafted === 1 ? 'player' : 'players'} drafted`);
  return `Majority owner, ${name}, ${c.since} to ${until}${bits.length ? `: ${bits.join(', ')}` : ''}`;
}
