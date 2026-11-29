import { nhlTeams } from '../data/teams';
import { capFor, elcSalaryFor, leagueMinimumFor } from './season';
import { clubRecord } from './leagueState';
import { gaussianNoise, isDefence } from './production';

// THE CAP, CLUB BY CLUB.
//
// Every NHL club carries a cap sheet. Not 23 named contracts: the deals that
// decide a club's summer, each with a size, a term, an age and whether it's
// still an entry-level deal, and for everybody else one average salary per
// position. That's enough to say what a club has spent, what it has left, and
// what's coming.
//
// The deals come in three sizes, as a share of the cap, because that's how
// general managers talk about them:
//
//   superstar  11 to 14 per cent, on eight years
//   star        8 to 10.5 per cent
//   core        4.5 to 7.5 per cent
//
// A club has three stars at most, counting superstars, and plenty have none.
// A star is born cheap: a top pick, or a kid who breaks out, on an entry-level
// deal. When it ends he's paid what he is, and a club that drafted well for
// five years finds itself with three of those raises in one summer. That's
// where the cap bites: a contender can't keep everyone, a free agent goes
// where there's room, and a club over the cap has to move a contract to a club
// with space. All of it moves the clubs' present a little (see
// advanceLeagueState), and the player feels it in every offer, extension and
// deadline call he gets.
//
// sheets = { [teamId]: { deals: [{ g, tier, aav, years, age, elc }],
//                        depth: { F, D, G }, budget } }
// A sheet is always for the season about to be played, so it's advanced when
// a season ends (closeSeason), before the summer reads it.

/** The roster a cap sheet pays: forwards, defencemen and goalies. */
export const ROSTER = { F: 13, D: 7, G: 2 };
export const STAR_LIMIT = 3;
// The most deals a sheet carries by name. Past that a club's next core player
// is somebody else's, or a depth salary.
const DEAL_LIMIT = 12;

const TIERS = {
  superstar: { lo: 0.11, hi: 0.14, years: [7, 8] },
  star: { lo: 0.08, hi: 0.105, years: [5, 8] },
  core: { lo: 0.045, hi: 0.075, years: [2, 6] }
};
const STARS = ['superstar', 'star'];
const isStar = (d) => STARS.includes(d.tier);

// Where the money goes by position, roughly as it does across the league.
const POS_MIX = {
  superstar: { F: 0.66, D: 0.24, G: 0.10 },
  star: { F: 0.6, D: 0.27, G: 0.13 },
  core: { F: 0.55, D: 0.33, G: 0.12 }
};

// What losing, or landing, a deal of each size does to a club's present.
const SWING = { superstar: 0.04, star: 0.025, core: 0.012 };

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const between = (lo, hi) => lo + Math.random() * (hi - lo);
const intBetween = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
const roundK = (n) => Math.round(n / 25000) * 25000;

const unit = (s) => {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i++) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
};

const groupOf = (pos) => (pos === 'G' ? 'G' : isDefence(pos) || pos === 'D' ? 'D' : 'F');
const pickGroup = (tier) => {
  const mix = POS_MIX[tier];
  const r = Math.random();
  return r < mix.F ? 'F' : r < mix.F + mix.D ? 'D' : 'G';
};

/** What a deal of this size costs against a given season's cap. */
const priceFor = (tier, year, age = 27) => {
  const t = TIERS[tier];
  const old = age >= 32 ? 0.85 : age >= 30 ? 0.93 : 1;
  return roundK(capFor(year) * between(t.lo, t.hi) * old);
};

const termFor = (tier, age) => {
  const [lo, hi] = TIERS[tier].years;
  const max = age >= 34 ? 1 : age >= 32 ? 3 : age >= 30 ? 5 : 8;
  return clamp(intBetween(lo, hi), 1, max);
};

const signDeal = (tier, g, age, year) => ({
  g, tier, age, elc: false, aav: priceFor(tier, year, age), years: termFor(tier, age)
});

const elcDeal = (tier, g, age, year, years) => ({
  g, tier, age, elc: true, aav: elcSalaryFor(year), years
});

// The player's own contract, when he's on this club's books.
const mineOn = (player, teamId, year) => (player && player.league === 'NHL' && player.team === teamId
  && (player.contract?.years || 0) > 0 && player.contract?.salary
  ? { g: groupOf(player.pos), aav: player.contract.salary, star: player.contract.salary >= capFor(year) * 0.08 }
  : null);

/** What a club pays its depth at each position, all of it. */
function depthSpend(sheet, extra = null) {
  return Object.keys(ROSTER).reduce((n, g) => {
    const used = sheet.deals.filter(d => d.g === g).length + (extra?.g === g ? 1 : 0);
    return n + Math.max(0, ROSTER[g] - used) * (sheet.depth?.[g] || 0);
  }, 0);
}

/** What a club has committed for the season its sheet is for. */
export function spendOf(sheet, extra = null) {
  if (!sheet) return 0;
  return sheet.deals.reduce((n, d) => n + d.aav, 0) + depthSpend(sheet, extra) + (extra?.aav || 0);
}

/**
 * How much a club has left under the cap this season. player is counted on
 * the books of the club he's signed with.
 */
export function capRoom(sheets, teamId, year, player = null) {
  const sheet = sheets?.[teamId];
  if (!sheet) return null;
  return capFor(year) - spendOf(sheet, mineOn(player, teamId, year));
}

/**
 * What a club will have left next season, as it looks today: the deals that
 * run past this one, the entry-level deals that end and have to be paid, and
 * depth at next season's prices. The player himself isn't counted, because
 * he's the one asking.
 */
export function roomNextSeason(sheets, teamId, year) {
  const sheet = sheets?.[teamId];
  if (!sheet) return null;
  const next = year + 1;
  const growth = capFor(next) / capFor(year);
  const deals = sheet.deals.flatMap(d => {
    if (d.years >= 2) return [d];
    if (d.elc) return [{ ...d, aav: capFor(next) * (TIERS[d.tier].lo + TIERS[d.tier].hi) / 2 }];
    return [];
  });
  const kept = { ...sheet, deals, depth: Object.fromEntries(Object.entries(sheet.depth || {}).map(([g, v]) => [g, v * growth])) };
  return capFor(next) - spendOf(kept);
}

/**
 * Whether a club can pay a salary this season. A club short of the room can
 * still make it by moving a contract, its biggest one that isn't a star's or
 * an entry-level deal, and clearing says so. It gets about half of that back
 * in room, since the club taking the contract sends some salary the other
 * way. Saves from before the cap was kept have no sheets, and every club fits.
 *
 * next: the room as it looks for next season instead (see roomNextSeason).
 */
export function capFit(sheets, teamId, year, salary, { player = null, next = false } = {}) {
  const sheet = sheets?.[teamId];
  if (!sheet) return { fits: true, room: null, clearing: false, most: Infinity };
  const room = next ? roomNextSeason(sheets, teamId, year) : capRoom(sheets, teamId, year, player);
  const movable = sheet.deals.filter(d => !d.elc && !isStar(d) && (!next || d.years >= 2)).map(d => d.aav);
  const most = room + (movable.length ? Math.max(...movable) * 0.5 : 0);
  return { fits: salary <= most, room, clearing: salary > room && salary <= most, most };
}

// Depth fills what the deals leave of the club's budget, and is never under
// the minimum or more than a middle-six salary.
function fillDepth(sheet, year, extra = null) {
  const cap = capFor(year);
  const target = cap * sheet.budget;
  const dealSpend = sheet.deals.reduce((n, d) => n + d.aav, 0) + (extra?.aav || 0);
  const slots = {};
  for (const g of Object.keys(ROSTER)) {
    slots[g] = Math.max(0, ROSTER[g] - sheet.deals.filter(d => d.g === g).length - (extra?.g === g ? 1 : 0));
  }
  const total = Object.values(slots).reduce((n, v) => n + v, 0) || 1;
  const avg = (target - dealSpend) / total;
  const floor = Math.max(leagueMinimumFor(year) * 1.15, cap * 0.016);
  // A backup goalie costs a little less than a depth skater.
  const depth = {
    F: roundK(clamp(avg, floor, cap * 0.04)),
    D: roundK(clamp(avg, floor, cap * 0.04)),
    G: roundK(clamp(avg * 0.75, floor, cap * 0.03))
  };
  return { ...sheet, depth };
}

function makeSheet(teamId, leagueState, year) {
  const { p } = clubRecord(leagueState, teamId, 'NHL');
  const stars = clamp(Math.round(0.5 + 3.5 * (p - 0.3) + gaussianNoise() * 0.6), 0, STAR_LIMIT);
  const deals = [];
  for (let i = 0; i < stars; i++) {
    const tier = Math.random() < 0.4 ? 'superstar' : 'star';
    const age = intBetween(20, 32);
    const g = pickGroup(tier);
    if (age <= 21 && Math.random() < 0.7) deals.push(elcDeal(tier, g, age, year, intBetween(1, 3)));
    else deals.push({ ...signDeal(tier, g, age, year), years: intBetween(1, TIERS[tier].years[1]) });
  }
  const cores = clamp(8 - stars + intBetween(-1, 1), 4, 7);
  for (let i = 0; i < cores; i++) {
    const age = intBetween(21, 33);
    const g = pickGroup('core');
    if (age <= 22 && Math.random() < 0.5) deals.push(elcDeal('core', g, age, year, intBetween(1, 2)));
    else deals.push({ ...signDeal('core', g, age, year), years: intBetween(1, 5) });
  }
  // Most clubs spend to the cap. A few owners don't.
  const budget = Number((0.995 - Math.pow(unit(`${teamId}|budget`), 2) * 0.12).toFixed(3));
  return fillDepth({ deals, depth: {}, budget }, year);
}

/** Every NHL club has a cap sheet. Ones missing from an older save are drawn now. */
export function ensureCapSheets(sheets, leagueState, year) {
  const next = { ...(sheets || {}) };
  for (const t of nhlTeams || []) if (!next[t.id]) next[t.id] = makeSheet(t.id, leagueState, year);
  return next;
}

// A first-round pick that turns out to be a star, by where he went.
const DRAFTED_STAR = [
  { upTo: 1, superstar: 0.35, star: 0.3 },
  { upTo: 3, superstar: 0.15, star: 0.3 },
  { upTo: 10, superstar: 0.04, star: 0.12 },
  { upTo: 32, superstar: 0, star: 0.02 }
];

// How many core deals a club carries, give or take. Fewer when the stars
// leave it no room, and that's the squeeze.
const CORE_TARGET = [6, 9];
// What a star on the books is worth to a club's present, a year, against a
// club with the usual number of them.
const STAR_EDGE = 0.008;

/**
 * A season ends and the next one's books are drawn up, for every club.
 *
 * year is the season the sheets are now for. draft is the NHL draft that
 * follows the season just played, with its traded picks; leagueState is the
 * clubs as they were. mine is the player as the season ended.
 *
 * Returns the sheets, how much each club's present moves, by id, and what
 * happened, for the news: [{ team, kind, tier, other }].
 */
export function advanceCapSheets(sheets, { year, leagueState, draft, mine = null }) {
  const prev = year - 1;
  const growth = capFor(year) / capFor(prev);
  const nudge = {};
  const moves = [];
  const bump = (id, v) => { nudge[id] = (nudge[id] || 0) + v; };
  const market = [];
  const next = {};

  // The player, if he's under contract with a club next season.
  const minePos = mine && mine.league === 'NHL' && (mine.contract?.years || 0) >= 2
    ? { team: mine.team, g: groupOf(mine.pos), aav: mine.contract.salary || 0, star: (mine.contract.salary || 0) >= capFor(year) * 0.08 }
    : null;
  const mineFor = (id) => (minePos && minePos.team === id ? minePos : null);

  // Who owns each first-round pick.
  const owner = new Map();
  (draft?.order || []).forEach((id, i) => {
    const deal = (draft.traded || []).find(t => t.from === id && t.round === 1);
    owner.set(i + 1, deal ? deal.to : id);
  });

  for (const [id, sheet] of Object.entries(sheets || {})) {
    const deals = [];
    for (const d0 of sheet.deals) {
      const d = { ...d0, years: d0.years - 1, age: d0.age + 1 };
      if (d.years > 0) { deals.push(d); continue; }
      // An entry-level deal ends and he's paid what he is, and now and then
      // he turns out better than anybody thought.
      if (d.elc) {
        const tier = d.tier === 'star' && Math.random() < 0.2 ? 'superstar' : d.tier;
        deals.push(signDeal(tier, d.g, d.age, year));
        moves.push({ team: id, kind: 'raise', tier });
        continue;
      }
      // Old enough to go home, or to Europe.
      if (d.age >= 35 || (d.age >= 33 && Math.random() < 0.4)) continue;
      // Most clubs keep the players they want. An older one signs for less.
      if ((isStar(d) || sheet.deals.length < DEAL_LIMIT) && Math.random() < (isStar(d) ? 0.7 : 0.55)) {
        const fading = d.age >= (d.tier === 'superstar' ? 32 : 30);
        const tier = fading ? (d.tier === 'superstar' ? 'star' : d.tier === 'star' ? 'core' : null) : d.tier;
        if (tier) deals.push(signDeal(tier, d.g, d.age, year));
        continue;
      }
      market.push({ ...d, from: id });
    }
    next[id] = { ...sheet, deals, depth: Object.fromEntries(Object.entries(sheet.depth || {}).map(([g, v]) => [g, roundK(v * growth)])) };
  }

  // NEW STARS, ON ENTRY-LEVEL DEALS. A top pick who's ready, or a kid from a
  // deep pool of prospects who breaks out.
  const starSlots = (id) => STAR_LIMIT - next[id].deals.filter(isStar).length - (mineFor(id)?.star ? 1 : 0);
  for (const [pick, id] of owner) {
    if (!next[id] || starSlots(id) <= 0) continue;
    const odds = DRAFTED_STAR.find(o => pick <= o.upTo);
    const r = Math.random();
    const tier = r < odds.superstar ? 'superstar' : r < odds.superstar + odds.star ? 'star' : null;
    if (tier) {
      next[id].deals.push(elcDeal(tier, pickGroup(tier), 19, year, 3));
      moves.push({ team: id, kind: 'drafted', tier });
    }
  }
  for (const id of Object.keys(next)) {
    const { f } = clubRecord(leagueState, id, 'NHL');
    if (starSlots(id) > 0 && Math.random() < 0.04 * f) {
      next[id].deals.push(elcDeal('star', pickGroup('star'), 21, year, intBetween(1, 2)));
    } else if (next[id].deals.length < DEAL_LIMIT - 1 && Math.random() < 0.25 * f) {
      next[id].deals.push(elcDeal('core', pickGroup('core'), 21, year, intBetween(1, 2)));
    }
  }

  // What a club can still put into a deal: its budget, less the deals it has
  // and a depth salary for every other spot. The depth itself is filled last,
  // with whatever's over.
  const left = (id) => {
    const sheet = next[id];
    const base = { ...sheet, depth: { F: capFor(year) * 0.013, D: capFor(year) * 0.013, G: capFor(year) * 0.011 } };
    return capFor(year) * sheet.budget - spendOf(base, mineFor(id));
  };

  // FREE AGENCY. The biggest names first, and each goes where there's room,
  // and where he can win.
  const tierRank = { superstar: 0, star: 1, core: 2 };
  for (const fa of market.sort((x, y) => tierRank[x.tier] - tierRank[y.tier])) {
    const deal = signDeal(fa.tier, fa.g, fa.age, year);
    const bidders = Object.keys(next).filter(id => left(id) >= deal.aav && next[id].deals.length < DEAL_LIMIT
      && (!isStar(deal) || starSlots(id) > 0));
    if (!bidders.length) {
      bump(fa.from, -SWING[fa.tier]);
      moves.push({ team: fa.from, kind: 'left', tier: fa.tier });
      continue;
    }
    const weight = (id) => (left(id) / capFor(year)) * Math.pow(0.4 + clubRecord(leagueState, id, 'NHL').p, 2) * (id === fa.from ? 2 : 1);
    const total = bidders.reduce((n, id) => n + weight(id), 0);
    let roll = Math.random() * total;
    let to = bidders[bidders.length - 1];
    for (const id of bidders) { roll -= weight(id); if (roll <= 0) { to = id; break; } }
    next[to].deals.push(deal);
    if (to !== fa.from) {
      bump(fa.from, -SWING[fa.tier]);
      bump(to, SWING[fa.tier]);
      moves.push({ team: fa.from, kind: 'left', tier: fa.tier, other: to });
      moves.push({ team: to, kind: 'signed', tier: fa.tier, other: fa.from });
    }
  }

  // THE MIDDLE OF THE ROSTER. A depth player who has earned a raise gets one,
  // or the club signs somebody, as long as it has the money.
  for (const id of Object.keys(next)) {
    const want = intBetween(CORE_TARGET[0], CORE_TARGET[1]);
    while (next[id].deals.filter(d => !isStar(d)).length < want && next[id].deals.length < DEAL_LIMIT) {
      const deal = signDeal('core', pickGroup('core'), intBetween(23, 29), year);
      if (left(id) < deal.aav) break;
      next[id].deals.push(deal);
    }
  }

  // A club's stars are most of what makes it good, against the league's
  // usual number of them.
  const starCount = Object.fromEntries(Object.keys(next).map(id => [id, STAR_LIMIT - starSlots(id)]));
  const usual = Object.values(starCount).reduce((n, v) => n + v, 0) / (Object.keys(next).length || 1);
  for (const id of Object.keys(next)) bump(id, STAR_EDGE * (starCount[id] - usual));

  // OVER THE CAP. Depth goes to the minimum first, and then a contract has to
  // go to a club with the room to take it.
  const overBy = (id) => spendOf(next[id], mineFor(id)) - capFor(year) * Math.min(1, next[id].budget + 0.005);
  for (const id of Object.keys(next)) {
    next[id] = fillDepth(next[id], year, mineFor(id));
    let over = overBy(id);
    while (over > 0) {
      const movable = next[id].deals.filter(d => !d.elc).sort((x, y) => x.aav - y.aav);
      const out = movable.find(d => d.aav >= over) || movable[movable.length - 1];
      if (!out) break;
      const takers = Object.keys(next).filter(t => t !== id && left(t) >= out.aav && (!isStar(out) || starSlots(t) > 0));
      next[id].deals = next[id].deals.filter(d => d !== out);
      if (takers.length) {
        const to = takers.sort((x, y) => left(y) - left(x))[0];
        next[to].deals.push(out);
        bump(to, SWING[out.tier] * 0.8);
        moves.push({ team: to, kind: 'took', tier: out.tier, other: id });
      }
      bump(id, -SWING[out.tier] * 0.8);
      moves.push({ team: id, kind: 'casualty', tier: out.tier, other: takers.length ? takers[0] : null });
      next[id] = fillDepth(next[id], year, mineFor(id));
      over = overBy(id);
    }
  }
  for (const id of Object.keys(next)) next[id] = fillDepth(next[id], year, mineFor(id));

  return { sheets: next, nudge, moves };
}
