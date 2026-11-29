// THE NCAA TOURNAMENT FIELD.
//
// Sixteen teams, single elimination. The six conference tournament winners
// get in automatically (Hockey East, the Big Ten, the NCHC, the ECAC, the
// CCHA and Atlantic Hockey America; independents have no tournament to win).
// The selection committee fills the other ten places from the NCAA Power
// Index, then seeds all sixteen by it and places them in four regionals of
// four. The regional winners make the Frozen Four.
//
// The NPI here keeps the real formula's proportions: a quarter winning
// percentage and three quarters strength of schedule, plus a small bonus for
// wins over good opponents. Home and road weighting and the 60/40 overtime
// split are below the resolution of a season simulated as a place in a table,
// so they're folded into the noise on each team's record.
//
// Everything is drawn from a generator seeded on the season and the player's
// finish, so the field is the same every time it is asked for in that season.
import { ncaaTeams } from '../data/teams';
import { teamStrengthOf } from './leagueState';

export const NCAA_AUTO_BID_CONFERENCES = ['Hockey East', 'Big Ten', 'NCHC', 'ECAC', 'CCHA', 'Atlantic Hockey America'];

// How hard each conference's schedule usually is, as an opponents' winning
// percentage. The NCHC and the Big Ten have taken most of the at-large places
// in recent tournaments; Atlantic Hockey America and the independents rarely
// get one.
const CONFERENCE_SCHEDULE = {
  NCHC: 0.58, 'Big Ten': 0.58, 'Hockey East': 0.55, ECAC: 0.51, CCHA: 0.47,
  'Atlantic Hockey America': 0.44, Independent: 0.36
};

// The four regionals, in the order the bracket is drawn. Overall seeds go to
// them so that the 1 seed would meet the 4 in one national semifinal and the
// 2 would meet the 3 in the other.
const REGIONALS = [
  { name: 'Northeast Regional', seeds: [1, 16, 8, 9] },
  { name: 'Midwest Regional', seeds: [4, 13, 5, 12] },
  { name: 'East Regional', seeds: [2, 15, 7, 10] },
  { name: 'West Regional', seeds: [3, 14, 6, 11] }
];

const hashString = (str) => {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};

const seededRandom = (seed) => {
  let a = seed | 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/**
 * Who makes the tournament, and how.
 *
 * `standing` is where the player's team finished in the national table. Every
 * other team is placed by its strength. Returns the field (with seeds, how
 * each team got in and its regional), each conference's tournament winner,
 * and where the player's team stands: in or out, its NPI rank, and the rank
 * of the last at-large team in.
 */
export function ncaaSelection({ leagueState, team, standing, salt = '', forceIn = false }) {
  const n = ncaaTeams.length;
  const others = ncaaTeams
    .filter(t => t.id !== team)
    .map(t => ({ t, s: teamStrengthOf(leagueState, t.id, 'NCAA') }))
    .sort((a, b) => (b.s - a.s) || (a.t.id < b.t.id ? -1 : 1))
    .map(o => o.t);
  const mine = ncaaTeams.find(t => t.id === team);
  const order = [...others];
  if (mine) order.splice(Math.max(0, Math.min(others.length, (standing || n) - 1)), 0, mine);

  const rng = seededRandom(hashString(`${salt}|${team}|${standing}`));
  const quality = new Map(order.map((t, i) => [t.id, 1 - i / Math.max(1, n - 1)]));

  // The record: better teams win more, with a few points of luck either way.
  const winPct = new Map(order.map(t => [t.id, Math.min(0.9, Math.max(0.15, 0.22 + 0.58 * quality.get(t.id) + (rng() - 0.5) * 0.08))]));

  // Two thirds of a college schedule is in conference, so a team's schedule
  // is mostly its conference's strength and the rest the national average.
  const byConf = new Map();
  for (const t of order) {
    const c = t.ncaaConf || 'Independent';
    if (!byConf.has(c)) byConf.set(c, []);
    byConf.get(c).push(t);
  }
  const average = (list) => list.length ? list.reduce((sum, x) => sum + x, 0) / list.length : 0.5;
  const nationalAverage = average(order.map(t => winPct.get(t.id)));
  // The conferences aren't equal, and the schedule is where that shows: the
  // NCHC and the Big Ten play each other hard all winter, Atlantic Hockey
  // America and the independents mostly don't. The prior is how strong a
  // conference's schedule is in a normal year, and the conference's own
  // records this season move it.
  const sos = new Map(order.map(t => {
    const conf = t.ncaaConf || 'Independent';
    const mates = (byConf.get(conf) || []).filter(x => x.id !== t.id);
    const confAverage = mates.length ? average(mates.map(x => winPct.get(x.id))) : nationalAverage;
    const prior = CONFERENCE_SCHEDULE[conf] ?? 0.45;
    return [t.id, 0.4 * prior + 0.35 * confAverage + 0.25 * nationalAverage];
  }));

  const npi = new Map(order.map(t => {
    const wp = winPct.get(t.id);
    const schedule = sos.get(t.id);
    // Quality wins: a good record against a hard schedule is worth a little more.
    const bonus = 0.04 * Math.max(0, wp - 0.5) * Math.max(0, schedule - 0.45) * 10;
    return [t.id, 0.25 * wp + 0.75 * schedule + bonus];
  }));
  const npiOrder = [...order].sort((a, b) => (npi.get(b.id) - npi.get(a.id)) || (a.id < b.id ? -1 : 1));
  const npiRank = new Map(npiOrder.map((t, i) => [t.id, i + 1]));

  // The conference tournaments. The regular-season leader is the favourite,
  // but a conference tournament is short and anyone in it can get hot.
  const champions = {};
  for (const conf of NCAA_AUTO_BID_CONFERENCES) {
    const members = byConf.get(conf) || [];
    if (!members.length) continue;
    const weights = members.map((_, rank) => Math.exp(-0.45 * rank));
    let roll = rng() * weights.reduce((sum, w) => sum + w, 0);
    let pick = members[members.length - 1];
    for (let i = 0; i < members.length; i++) { roll -= weights[i]; if (roll <= 0) { pick = members[i]; break; } }
    champions[conf] = pick.id;
  }
  const autoIds = new Set(Object.values(champions));
  let atLarge = npiOrder.filter(t => !autoIds.has(t.id)).slice(0, 16 - autoIds.size);
  // The bracket is built after the season has already said he's in. The
  // league moves on a year in between, which can nudge the table, so a caller
  // that knows he made it can ask for him to be kept: he takes the last
  // at-large place.
  if (forceIn && mine && !autoIds.has(team) && !atLarge.some(t => t.id === team)) {
    atLarge = [...atLarge.slice(0, -1), mine].sort((x, y) => npiRank.get(x.id) - npiRank.get(y.id));
  }
  const atLargeIds = new Set(atLarge.map(t => t.id));
  const lastAtLargeRank = atLarge.length ? npiRank.get(atLarge[atLarge.length - 1].id) : null;

  const field = npiOrder
    .filter(t => autoIds.has(t.id) || atLargeIds.has(t.id))
    .map((t, i) => ({
      id: t.id,
      seed: i + 1,
      conf: t.ncaaConf || 'Independent',
      bid: autoIds.has(t.id) ? 'auto' : 'at-large',
      npiRank: npiRank.get(t.id)
    }));
  for (const entry of field) {
    entry.regional = REGIONALS.find(r => r.seeds.includes(entry.seed))?.name || null;
  }

  const me = field.find(f => f.id === team) || null;
  const myConf = mine?.ncaaConf || 'Independent';
  return {
    field,
    champions,
    player: {
      in: !!me,
      bid: me?.bid || null,
      seed: me?.seed || null,
      regional: me?.regional || null,
      conf: myConf,
      confChampion: champions[myConf] || null,
      npiRank: npiRank.get(team) || null,
      lastAtLargeRank
    }
  };
}

/**
 * The first round in bracket order: each regional's two semifinals, with the
 * regionals in the order that sends the 1 and 4 seeds' winners into one
 * national semifinal and the 2 and 3 into the other. Each entry is
 * [higher seed, lower seed, regional name].
 */
export function ncaaFirstRound(field) {
  const bySeed = new Map(field.map(f => [f.seed, f]));
  const out = [];
  for (const r of REGIONALS) {
    const [a, b, c, d] = r.seeds;
    out.push([bySeed.get(a), bySeed.get(b), r.name]);
    out.push([bySeed.get(c), bySeed.get(d), r.name]);
  }
  return out;
}
