import { nhlTeams, chlLeagues } from '../data/teams';
import { clubRecord, teamStrengthOf } from './leagueState';
import { gaussianNoise, isDefence } from './production';
import { staffName } from './staffNames';

// THE FRONT OFFICES.
//
// Real clubs don't all draft off one board. Each has a general manager with
// his own habits, a prospect pool that is deep in some places and bare in
// others, and a pick that may not even be his any more, because a club chasing
// a Cup trades its future for help now.
//
// So every NHL club gets a front office: an owner, the general manager who
// answers to him, and a prospect pool by position. All three are kept for the
// whole career. Nothing is redrawn from scratch: a pool loses the prospects who
// graduate or wash out and gains the picks the club owns (advancePools, when
// each season ends), and a general manager keeps his habits until the owner
// replaces him (advanceFrontOffices, in the summer).
//
// The pool is the club's future. What the league's clubs carry as their future
// (utils/leagueState.js) is, for an NHL club, read off this pool: poolValue.

// Made up, and from one country at a time: mostly Canadians and Americans,
// now and then a Swede, a Finn or a Czech, the way NHL front offices are.
// See utils/staffNames.js.
const GM_NATIONS = { CAN: 64, USA: 26, SWE: 4, FIN: 3, CZE: 3 };
const weightedNat = () => {
  const total = Object.values(GM_NATIONS).reduce((n, w) => n + w, 0);
  let r = Math.random() * total;
  for (const [k, w] of Object.entries(GM_NATIONS)) { r -= w; if (r <= 0) return k; }
  return 'CAN';
};

const pickOf = (arr) => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

/** The four groups a prospect pool is kept in. */
export const POOL_GROUPS = ['C', 'W', 'D', 'G'];
export const poolGroup = (pos) =>
  pos === 'G' ? 'G' : isDefence(pos) || pos === 'D' ? 'D' : pos === 'C' ? 'C' : 'W';

/** Where a prospect came up through, as general managers sort them. */
export const routeOf = (league) =>
  chlLeagues.includes(league) ? 'CHL'
    : ['NCAA', 'USHL', 'BCHL', 'NTDP'].includes(league) ? 'NCAA'
      : league ? 'EUR' : null;

const LEANS = ['C', 'W', 'D'];
const NATIONS = ['CAN', 'USA', 'SWE', 'FIN', 'RUS', 'CZE'];

/**
 * A general manager, with the habits he brings to the job.
 *
 * Most men lean one way or two and are neutral on the rest. Very few have an
 * opinion about everything, and nobody here is a caricature: a lean moves a
 * player a few spots up a list, it doesn't put a third-rounder in the top ten.
 */
export function makeGM({ year = 2026, avoid = [] } = {}) {
  const { name, nat } = staffName(weightedNat(), avoid);
  const r = () => Math.random();
  return {
    name,
    nat,
    since: year,
    // A position he can't get enough of.
    likes: r() < 0.55 ? pickOf(LEANS) : null,
    // Most general managers won't spend a first on a goalie. A few will, and a
    // few won't take one before the third round under any circumstances.
    goalies: r() < 0.16 ? 'early' : r() < 0.2 ? 'late' : 'normal',
    // A country his scouting staff knows better than anybody's.
    // A European in the job usually knows his own country best.
    nation: (nat !== 'CAN' && nat !== 'USA' && r() < 0.6) ? nat : r() < 0.3 ? pickOf(NATIONS) : null,
    // A development path he trusts.
    route: r() < 0.4 ? pickOf(['CHL', 'NCAA', 'EUR']) : null,
    // Ceiling or floor.
    risk: r() < 0.3 ? 'upside' : r() < 0.43 ? 'safe' : null,
    // How readily he moves picks for players who help now.
    dealer: Number((0.2 + r() * 0.8).toFixed(2))
  };
}

/** The club's future, one number from its pool. Goalies count for less. */
export const poolValue = (pool) =>
  0.3 * (pool?.C ?? 0.5) + 0.3 * (pool?.W ?? 0.5) + 0.3 * (pool?.D ?? 0.5) + 0.1 * (pool?.G ?? 0.5);

function makeOffice(future, year, avoid) {
  // Opened around the future the club already has, deeper in some places than
  // others.
  const pool = {};
  for (const g of POOL_GROUPS) pool[g] = Number(clamp(future + (Math.random() - 0.5) * 0.3, 0.05, 0.95).toFixed(2));
  return {
    owner: { patience: Number((0.3 + Math.random() * 0.6).toFixed(2)) },
    gm: { ...makeGM({ year: year - Math.floor(Math.random() * 7), avoid }) },
    pool,
    badYears: 0
  };
}

/** Every NHL club has an office. Ones missing from an older save are opened now. */
export function ensureFrontOffices(office, leagueState, year = 2026) {
  const next = { ...(office || {}) };
  const names = Object.values(next).map(o => o?.gm?.name).filter(Boolean);
  for (const t of nhlTeams || []) {
    if (next[t.id]) continue;
    next[t.id] = makeOffice(clubRecord(leagueState, t.id, 'NHL').f, year, names);
    names.push(next[t.id].gm.name);
  }
  return next;
}

// How the pools move when a season ends. About a quarter of a pool moves on
// every year, graduated or washed out. The late rounds, which every club keeps,
// put a little back in. The first two rounds are where a pool is made: the
// higher the pick, the more it adds, and a club that traded its pick away gets
// nothing for it while the club that took it gets the lot. A deep group gains
// less from a pick than a bare one, since the kids in it are fighting each
// other for the same spots.
const KEPT = 0.74;
const LATE_ROUNDS = 0.021;
// Goalies are mostly taken after the second round, so the late rounds keep
// that part of a pool going on their own.
const LATE_GOALIES = 0.07;
const POOL_NOISE = 0.05;
const FIRST = { min: 0.02, slot: 0.62 };
const SECOND = { min: 0.02, slot: 0.14 };
const DEPTH = 1.2;

// Where a pick goes: the position the general manager likes, or the one his
// cupboard is barest at, the same things he drafts for (see draftNight).
function groupFor(gm, pool, skip) {
  const open = POOL_GROUPS.filter(g => g !== 'G' && g !== skip);
  const thinnest = open.sort((a, b) => pool[a] - pool[b])[0];
  const roll = Math.random();
  if (gm?.likes && gm.likes !== skip && roll < 0.4) return gm.likes;
  if (roll < 0.8) return thinnest;
  return pickOf(POOL_GROUPS.filter(g => g !== skip));
}

/**
 * A season ends in every front office: its pool loses what graduates and
 * gains the picks the club owns in the draft that follows. draft is the
 * season's NHL draft record: { standard, order, traded }.
 */
export function advancePools(office, draft) {
  const n = (draft?.order || []).length;
  const owned = {};
  const traded = draft?.traded || [];
  [draft?.order || [], draft?.standard || []].forEach((list, r) => {
    list.forEach((id, i) => {
      const deal = traded.find(t => t.from === id && t.round === r + 1);
      const owner = deal ? deal.to : id;
      (owned[owner] ||= []).push({ round: r + 1, value: n > 1 ? 1 - i / (n - 1) : 0.5 });
    });
  });
  const next = {};
  for (const [id, o] of Object.entries(office || {})) {
    const pool = {};
    for (const g of POOL_GROUPS) pool[g] = (o.pool?.[g] ?? 0.5) * KEPT + LATE_ROUNDS + (g === 'G' ? LATE_GOALIES : 0) + gaussianNoise() * POOL_NOISE;
    let last = null;
    for (const pk of (owned[id] || []).sort((a, b) => b.value - a.value)) {
      const g = groupFor(o.gm, pool, last);
      const k = pk.round === 1 ? FIRST : SECOND;
      pool[g] += (k.min + k.slot * pk.value) * Math.max(0.2, DEPTH - pool[g]);
      last = g;
    }
    for (const g of POOL_GROUPS) pool[g] = Number(clamp(pool[g], 0.05, 0.95).toFixed(2));
    next[id] = { ...o, pool };
  }
  return next;
}

/**
 * A summer passes in every front office. The owner looks at the season and
 * decides whether his general manager keeps his job.
 *
 * Returns the offices and a list of the changes, for the news.
 */
export function advanceFrontOffices(office, leagueState, year) {
  const next = {};
  const changes = [];
  const names = Object.values(office || {}).map(o => o?.gm?.name).filter(Boolean);

  for (const [id, o] of Object.entries(office || {})) {
    const strength = teamStrengthOf(leagueState, id);
    // Owners read the standings. A bad year adds to the count, a good one
    // clears it, and an average one takes a little off.
    const badYears = strength < 0.4 ? (o.badYears || 0) + 1
      : strength >= 0.55 ? 0
        : Math.max(0, (o.badYears || 0) - 0.5);
    const tenure = year - (o.gm?.since ?? year);
    const patience = o.owner?.patience ?? 0.6;
    const fireChance = tenure < 2 ? 0
      : clamp(0.05 + badYears * 0.14 * (1.4 - patience), 0, 0.6);
    // Men who have been in the chair a long time leave on their own too.
    const leaveChance = tenure >= 8 ? 0.05 : 0;

    let gm = o.gm;
    const fate = Math.random();
    if (fate < fireChance || fate > 1 - leaveChance) {
      const fired = fate < fireChance;
      gm = makeGM({ year, avoid: names });
      names.push(gm.name);
      changes.push({ teamId: id, out: o.gm?.name, in: gm.name, fired, tenure });
    }

    next[id] = { ...o, gm, badYears: gm === o.gm ? badYears : 0 };
  }
  return { office: next, changes };
}

/**
 * A prospect taken on draft night, in his new club's pool for the rest of the
 * night, so a club that has just taken a centre looks elsewhere next time. The
 * pools themselves took in the picks when the season ended (advancePools).
 */
export function addToPool(office, teamId, pos, round) {
  const o = office?.[teamId];
  if (!o) return office;
  const g = poolGroup(pos);
  const gain = round === 1 ? 0.1 : round === 2 ? 0.06 : 0.03;
  return {
    ...office,
    [teamId]: { ...o, pool: { ...o.pool, [g]: Number(clamp((o.pool?.[g] ?? 0.5) + gain, 0.05, 0.95).toFixed(2)) } }
  };
}
