import { gaussianNoise } from './production';
import { clubKey } from './clubs';

// HOW GOOD EVERY CLUB IS, NOW AND LATER.
//
// Every club in every league carries three numbers from one season to the
// next:
//
//   p  how good it is now, its present roster
//   f  how good it's going to be, its prospects and young players
//   a  how old its core is
//
// They move together the way a club's fortunes do. A bad club finishes near
// the bottom, picks high or gives its kids the minutes, and its future fills
// up; its veterans are sold off and the core gets younger. A few summers
// later the kids are the present, and the club is good. A good club spends its
// future to win now, its core ages, and the present goes with it. That's the
// contention cycle, and it runs for every club whether or not the player ever
// goes near it. See advanceLeagueState.
//
// A season is recorded once it's played (utils/leagueYear.js): the final
// table, the playoffs and the NHL draft order. The club numbers move on a year
// afterwards, reading that record, so the draft that follows a last-place
// finish is the one that rebuilds the club. An NHL club's future is its
// front office's prospect pool (utils/frontOffice.js), which takes in the
// picks the club owns; every other club's is worked out here.

const MEAN = 0.5;

// An NHL club is remembered by its bare id, as it always was. Every other
// club by its league as well, since forty-odd ids are shared: VAN is the
// Canucks and the Vancouver Giants.
export const stateKey = (teamId, league) => (!league || league === 'NHL' ? teamId : clubKey(teamId, league));

// A club with no entry yet gets one derived from its own id rather than from
// chance, so the same league looks the same until a season is actually
// played. Cheap string hash, uniform enough for this.
const unit = (s) => {
  let h = 2166136261;
  for (let i = 0; i < String(s).length; i++) {
    h ^= String(s).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
};
// COLLEGE PEDIGREE.
//
// A college program's money, rink and name decide how good it tends to be,
// year in and year out: Denver, Boston College or Michigan can have a down
// year, but they don't stay down. Each program here has the level its club
// drifts back to and starts near, where every other club drifts back to the
// middle. Programs not listed sit at the middle too.
const NCAA_PEDIGREE = {
  DU: 0.74, BC: 0.73, BU: 0.72, UMICH: 0.73, MINN: 0.73, UND: 0.72, WIS: 0.68, MSU: 0.7, QU: 0.7,
  UMD: 0.66, WMU: 0.65, ND: 0.64, PROV: 0.62, MSUM: 0.62, SCSU: 0.61, COR: 0.62, UMASS: 0.62,
  MAINE: 0.59, HAR: 0.58, UML: 0.58, PSU: 0.58, NU: 0.56, OSU: 0.56, CC: 0.55, CLK: 0.55,
  UCONN: 0.52, MTU: 0.52, UNH: 0.5, OMA: 0.5, COLG: 0.5,
  BSU: 0.47, RIT: 0.45, NMU: 0.45, BGSU: 0.45, RPI: 0.45, SLU: 0.45, UNI: 0.45, YALE: 0.45, MER: 0.45,
  AIC: 0.42, LSSU: 0.42, FSU: 0.42, DAR: 0.42, PRI: 0.42, UVM: 0.4, MIA: 0.4, AFA: 0.4, HC: 0.4,
  RMU: 0.4, AUG: 0.4, STT: 0.4, BRN: 0.38, ARMY: 0.38, BEN: 0.38, CAN: 0.38, MERC: 0.38, SHU: 0.38,
  UAF: 0.38, NIAE: 0.36, LIND: 0.32, UAA: 0.3, STO: 0.3
};
const PEDIGREE = Object.fromEntries(Object.entries(NCAA_PEDIGREE).map(([id, v]) => [clubKey(id, 'NCAA'), v]));
const meanFor = (key) => PEDIGREE[key] ?? MEAN;

// Pulled toward the middle, or toward a program's own level: most clubs are
// ordinary, a few are not.
const seedFor = (key) => (PEDIGREE[key] !== undefined
  ? PEDIGREE[key] + (unit(key) - 0.5) * 0.3
  : 0.5 + (unit(key) - 0.5) * 0.7);

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/** A club's three numbers, seeded from its id the first time it's asked for. */
export function clubRecord(state, teamId, league) {
  const key = stateKey(teamId, league);
  let v = state?.[key];
  // Older saves kept every club under its bare id.
  if (v === undefined && key !== teamId) v = state?.[teamId];
  if (v && typeof v === 'object') return v;
  const p = typeof v === 'number' ? v : seedFor(key);
  // A club that's bad today tends to have the better prospects, and a good
  // one the older core, so a new league already sits somewhere in the cycle.
  const f = clamp(0.5 + (0.5 - p) * 0.5 + (unit(`${key}|future`) - 0.5) * 0.5, 0.05, 0.95);
  const a = clamp(27.5 + (p - 0.5) * 6 + (unit(`${key}|age`) - 0.5) * 3, 23, 33);
  return { p, f, a };
}

export function teamStrengthOf(state, teamId, league) {
  if (!teamId) return 0.5;
  return clubRecord(state, teamId, league).p;
}

/**
 * One year passes, for every club in clubs ([{ id, league }]) and any the save
 * already knows. season is the record of the year just played (see
 * closeLeagueYear): where each club finished, and the NHL draft order and the
 * picks traded in it. futures is each NHL club's future as its prospect pool
 * now stands, by id, and nudges what its summer on the cap did to its present
 * (see utils/capSheets.js).
 *
 * Everywhere but the NHL the future fills from the bottom of the table, where
 * a club that isn't winning plays its kids. The present keeps most of what it
 * was, takes in the future, and is pulled by the age of the core: young and
 * getting better, or old and getting worse. A club in its window trades
 * prospects for help now: in the NHL, the picks it traded away, and elsewhere
 * now and then.
 */
export function advanceLeagueState(state, clubs = [], season = null, futures = {}, nudges = {}) {
  const next = { ...(state || {}) };

  // Where each club finished this season, from 0 (first) to 1 (last).
  const placed = new Map();
  for (const [league, rec] of Object.entries(season || {})) {
    const table = rec?.table || [];
    table.forEach((id, i) => placed.set(stateKey(id, league), table.length > 1 ? i / (table.length - 1) : 0.5));
  }
  // What the NHL draft gave each club: 1 for the first pick, 0 for the last.
  const drafted = new Map();
  const order = season?.NHL?.draft?.order || [];
  order.forEach((id, i) => drafted.set(id, order.length > 1 ? 1 - i / (order.length - 1) : 0.5));
  // A pick traded for a veteran makes the club that sent it a little better
  // now, and the one that took it a little worse.
  const dealt = new Map();
  for (const t of season?.NHL?.draft?.traded || []) {
    dealt.set(t.from, (dealt.get(t.from) || 0) + (t.round === 1 ? 0.02 : 0.01));
    dealt.set(t.to, (dealt.get(t.to) || 0) - 0.01);
  }

  const keys = new Map(clubs.map(c => [stateKey(c.id, c.league), c]));
  for (const k of Object.keys(next)) if (!keys.has(k)) keys.set(k, { id: k, league: null });

  for (const [key, c] of keys) {
    let { p, f, a } = clubRecord(state, c.id, c.league);
    const youth = drafted.has(key) ? 0.15 + 0.7 * drafted.get(key)
      : placed.has(key) ? 0.3 + 0.4 * placed.get(key)
        : 0.5;
    const pooled = futures[key];
    // In the window: prospects and picks go out, help comes in.
    if (pooled !== undefined) p += (dealt.get(key) || 0) + (nudges[key] || 0);
    else if (p > 0.66 && f > 0.3 && Math.random() < 0.5) { p += 0.02; f -= 0.05; }
    const ageing = clamp(-0.016 * (a - 27.5), -0.06, 0.04);
    const mean = meanFor(key);
    const p2 = mean + (p - mean) * 0.8 + 0.34 * (f - 0.5) + ageing + gaussianNoise() * 0.06;
    // A big program recruits like one, whatever last season was.
    const f2 = pooled !== undefined ? pooled : 0.6 * f + 0.4 * youth + (mean - MEAN) * 0.1 + gaussianNoise() * 0.05;
    // The kids coming through make the core younger, and a bad club sells
    // its veterans. A club can only stay old or young for so long.
    const a2 = a + 1 - 2.5 * (f - 0.1) - (p < 0.3 ? 0.5 : 0) + (27.5 - a) * 0.1;
    next[key] = {
      p: Number(clamp(p2, 0.03, 0.97).toFixed(4)),
      f: Number(clamp(f2, 0.03, 0.97).toFixed(4)),
      a: Number(clamp(a2, 23, 33).toFixed(2))
    };
  }
  return next;
}

/**
 * Where a club is in the cycle: contender, window closing, on the rise,
 * middling or rebuilding.
 */
export function clubPhase({ p, f, a }) {
  if (p >= 0.63) return f < 0.38 || a >= 29.5 ? 'closing' : 'contender';
  if (p <= 0.37) return f >= 0.58 ? 'rising' : 'rebuilding';
  if (f >= 0.62) return 'rising';
  if (a >= 29.5 && f < 0.4) return 'closing';
  return 'middling';
}

/**
 * A one-line read on where a club is heading, for the recap and the trade
 * screens. Nothing uses the number directly, they use this.
 */
export function clubOutlook(strength) {
  if (strength >= 0.80) return { label: 'Contender', tone: 'text-[#22E748]' };
  if (strength >= 0.62) return { label: 'In the hunt', tone: 'text-sky-300' };
  if (strength >= 0.40) return { label: 'Middling', tone: 'text-slate-400' };
  if (strength >= 0.22) return { label: 'Struggling', tone: 'text-[#F59E0B]' };
  return { label: 'Rebuilding', tone: 'text-[#ef4444]' };
}

/** The same read, with where the club is in its cycle as well as how good it is. */
export function clubOutlookOf(state, teamId, league) {
  const rec = clubRecord(state, teamId, league);
  const phase = clubPhase(rec);
  if (phase === 'contender') return { label: 'Contender', tone: 'text-[#22E748]' };
  if (phase === 'closing') return { label: 'Window closing', tone: 'text-[#F59E0B]' };
  if (phase === 'rising') return { label: 'On the rise', tone: 'text-sky-300' };
  if (phase === 'rebuilding') return rec.p < 0.25 ? { label: 'Rebuilding', tone: 'text-[#ef4444]' } : { label: 'Struggling', tone: 'text-[#F59E0B]' };
  return rec.p >= 0.55 ? { label: 'In the hunt', tone: 'text-sky-300' } : { label: 'Middling', tone: 'text-slate-400' };
}

/**
 *
 * The whole league, in order, as it is projected to finish.
 *
 * A table is the only way to guarantee two clubs can't both be projected to
 * finish eleventh: every club is ranked against every other club once, and a
 * position is a position.
 *
 * Deterministic for a given league state, so the same save shows the same
 * table everywhere it is read.
 *
 */
export function projectedTable(state, teams = [], league) {
  return [...teams]
    .map(t => ({ id: t.id ?? t, strength: teamStrengthOf(state, t.id ?? t, league) }))
    // Ties broken on the id rather than at random, so the order is stable
    // between the offer screen, the draft order and anything else that asks.
    .sort((a, b) => (b.strength - a.strength) || (a.id < b.id ? -1 : 1))
    .map((row, i) => ({ ...row, place: i + 1 }));
}

/** Where one club sits in that table. */
export function placeIn(table, teamId) {
  const row = (table || []).find(r => r.id === teamId);
  return row ? row.place : null;
}

/**
 * Draft order: worst finishers pick first. A projection, for drafts that
 * haven't been played yet; the one that has comes from the season's record.
 */
export function draftOrder(state, teams = []) {
  return projectedTable(state, teams).map(r => r.id).reverse();
}
