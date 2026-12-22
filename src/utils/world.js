// THE WORLD: EVERY DRAFT PROSPECT, AND THE CAREERS THEY GO ON TO HAVE.
//
// The game followed a draft class of twenty-eight and made up everyone else on
// draft night. Now each year group is a year group: fifteen hundred kids who
// play real junior seasons at sixteen and seventeen, go through the draft at
// eighteen, and are in it again at nineteen and twenty if nobody called. His
// class is still kept on the player (peers), and stands among them.
//
// After the draft they turn pro: the NHL, its farm clubs, the league at home,
// until they aren't good enough for any of them. The rooms he plays in are
// filled from here (signer), so a man picked behind him can turn up beside him
// ten years on. A room has the last word on the men in it: while a man is in
// one, that's where the world has him playing.
//
// It lives here, in memory, and in the big store (utils/store). The player
// carries a pointer, { id, season }, and a world that doesn't match it isn't
// his: the store keeps last summer's too, for a tab closed between the two
// saves, and with neither a new one is built for his age.
import { brotherName, drawName, surnameOf } from '../data/names';
import { getOpponentPool, juniorLeagues, LEAGUE_COUNTRY, nhlTeams } from '../data/teams';
import { draftOrder } from './leagueState';
import { gaussianNoise } from './production';
import { FIRST_SEASON } from './season';
import {
  drawDraftPos, draftRoute, drawPeak, GOALIE_DRAFT_DISCOUNT, LAST_PICK, leagueFor, ovrAt, peerBoardScore, playPeerSeason, prospectNation
} from './peers';
import { get, put } from './store';
import { pack, unpack } from './worldFormat';

const GROUP = 1500;
// The class of twenty-eight sits on one pick in eight, so the rest of the
// drafted part of a year group is seven in eight of it.
const DRAFTED = LAST_PICK - 28;
// What a scout takes off a prospect for each year he's been passed over, in
// board points. Set so about one pick in ten is a second look, late.
const OVERAGE = 1;
// How often a prospect has an older brother in the game, or a twin.
const BROTHER = 0.05;
const TWIN = 0.004;
// The board marks a goalie down (GOALIE_DRAFT_DISCOUNT) and reads his season
// lower than a skater's. Handed back here, so goalies go about where real
// drafts take them (DRAFT_POS_MIX).
const GOALIE_LEAN = 6.5;
// Ids up to here belong to the class (pr0 to pr27 are 1 to 28).
const FIRST_ID = 100;
/** His own brother's id, in the few careers that have one. */
export const BROTHER_ID = 99;
export const peerWorldId = (peer) => Number(String(peer.id).slice(2)) + 1;

const NO_CAREER = { gp: 0, g: 0, a: 0 };
const eighth = (v) => Math.round(v * 8) / 8;

// The world as it is, and as it was a season ago.
let world = null;
let previous = null;

const other = (league, not) => {
  const pool = (getOpponentPool(league) || []).filter(t => t.id !== not);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
};
// The league a pro goes home to. A North American who isn't good enough for
// the AHL plays in the ECHL.
const HOME = { SWE: 'SHL', DEN: 'SHL', FIN: 'LIIGA', RUS: 'KHL', CZE: 'CZECH', SVK: 'SLOVAK', SUI: 'SWISS', GER: 'DEL' };
const orgOf = (at) => at && nhlTeams.find(t => (at.league === 'NHL' ? t.id : at.league === 'AHL' ? t.ahlId : null) === at.team);

/**
 * Where a man plays this season, or null for the junior club he comes from.
 * left is a club he's just gone from, so he doesn't turn up there again.
 */
function placeOf(m, left = null) {
  const at = m.season;
  const tier = leagueFor(ovrAt(m), m.age);
  if (tier === 'JR' || (!m.pick && m.age <= 20) || (m.juniorLeague === 'NCAA' && m.age <= 21 && tier !== 'NHL')) return null;
  const home = HOME[m.nat] || 'ECHL';
  // Good enough for the AHL is good enough for a top league at home, and most
  // Europeans no NHL club drafted stay there. A few of the drafted go back.
  const league = tier === 'NHL' ? 'NHL'
    : tier === 'AHL' ? (HOME[m.nat] && m.id % 10 < (m.pick ? 3 : 8) ? home : 'AHL')
      : home;
  if (at?.league === league && !left && Math.random() > 0.1) return { league, team: at.team };
  // Up and down between a club and its farm team, and first of all to the
  // club that drafted him.
  const org = left ? null : orgOf(at) || (nhlTeams.find(t => t.id === m.draftedBy) ?? null);
  if (org && at?.league !== league && (league === 'NHL' || league === 'AHL')) return { league, team: league === 'NHL' ? org.id : org.ahlId };
  return { league, team: other(league, at?.league === league ? at.team : null) };
}

const play = (m, place = null) => {
  const next = playPeerSeason({ ...m, place, prospect: true, career: NO_CAREER, team: null });
  if (next.retired) return null;
  const s = next.season;
  return {
    ...m, ovr: next.ovr,
    // Only what's saved, rounded the way it's saved, so he's the same man
    // after a reload.
    season: {
      league: s.league, team: s.team, gp: s.gp, g: s.g, a: s.a, pts: s.pts, sho: s.sho, wins: s.wins, losses: s.losses, otl: s.otl,
      saves: s.saves, shots: s.shots, pm: s.pm, avgToi: eighth(s.avgToi)
    }
  };
};

/**
 * A year group at sixteen. slots is how many of them are of a quality to be
 * drafted; weights evens out the positions his class has too many of.
 */
function newGroup(w, { slots = LAST_PICK, weights = null, classmates = [] } = {}) {
  const taken = new Set([...w.men, ...classmates].map(m => m.name));
  // Who could be the older brother: anyone up to five years ahead. Talent runs
  // in families, so a real prospect's brother is one too.
  const elders = {};
  const older = (m) => m.age > 16 && m.age <= 21 && (elders[`${m.nat}${m.peak >= 62}`] ||= []).push(m);
  w.men.forEach(older);
  classmates.forEach(p => older({ ...p, id: peerWorldId(p) }));
  const out = [];
  for (let k = 1; k <= GROUP; k++) {
    let nat = prospectNation();
    let route = draftRoute(nat);
    let name = null; let bro = null;
    // How good he'll be: the drafted part of the group is spread the way the
    // class is, and the long tail behind it slips away under the last pick.
    // The class has one or two men at the very top and this has a dozen, so
    // the best of them is drawn a little lower to land where the class's does.
    const deep = k > slots;
    let peak = deep ? Math.max(50, Math.round(51 + gaussianNoise() * 1.5)) : drawPeak(k - 1, slots) - (k <= slots * 0.05 ? 4 : k <= slots * 0.15 ? 1 : 0);
    const u = Math.random();
    const twin = u < TWIN ? out.at(-1) : null;
    const kin = elders[`${nat}${!deep}`];
    const elder = !twin && u < TWIN + BROTHER && kin ? kin[Math.floor(Math.random() * kin.length)] : null;
    if (twin || elder) {
      const b = twin || elder;
      name = brotherName(b.name, b.nat, taken);
      if (name) {
        nat = b.nat; bro = b.id;
        // Mostly his own, some of it the family's. Often he follows him to his club.
        peak = Math.round(peak * 0.75 + b.peak * 0.25);
        if (twin || Math.random() < 0.5) route = { juniorTeam: b.juniorTeam, juniorLeague: b.juniorLeague };
      }
    }
    name ||= drawName(nat, { league: route.juniorLeague, avoid: taken });
    taken.add(name);
    const pos = drawDraftPos(Math.random(), Math.min(LAST_PICK, Math.ceil(k * LAST_PICK / slots)), weights);
    const m = {
      id: w.nextId++, bro, name, nat, pos, age: 16, peak,
      peakAge: 24 + Math.round(gaussianNoise() * 2), scoutBias: eighth(Math.max(-15, Math.min(15, gaussianNoise() * (deep ? 1.5 : k <= slots * 0.15 ? 2.4 : 3.4) + (pos === 'G' ? GOALIE_LEAN - (k <= slots / 7 ? 3 : 0) : 0)))),
      ...route, pick: null, draftedBy: null, draftYear: null, season: null, ovr: 0
    };
    m.ovr = ovrAt(m);
    out.push(m);
  }
  w.men = [...w.men, ...out];
}

// The men already in the pros when it starts: what's left of the last nineteen
// drafts, each man at the age he's reached.
function addVeterans(w, youngest = 19) {
  const taken = new Set(w.men.map(m => m.name));
  for (let age = youngest; age <= 37; age++) {
    for (let k = 1; k <= LAST_PICK; k++) {
      const nat = prospectNation();
      const route = draftRoute(nat);
      const m = {
        id: w.nextId++, bro: null, name: null, nat, pos: drawDraftPos(Math.random(), k), age, peak: drawPeak(k - 1, LAST_PICK),
        peakAge: 24 + Math.round(gaussianNoise() * 2), scoutBias: 0, ...route,
        pick: k, draftedBy: other('NHL', null), draftYear: yearOf(w) - (age - 18), season: null, ovr: 0
      };
      m.ovr = ovrAt(m);
      if (leagueFor(m.ovr, age) === 'RETIRE') continue;
      m.name = drawName(nat, { league: route.juniorLeague, avoid: taken });
      taken.add(m.name);
      w.men.push(m);
    }
  }
}

// His brother, if he has one: a man of the world like any other, with his
// surname. How good he can get is kept on the career (family.peak), because
// what he does for his brother changes it.
function addBrother(w, player) {
  const f = player.family;
  if (f?.kind !== 'brother' || w.men.some(m => m.id === BROTHER_ID)) return;
  const age = (player.age || 16) + f.gap;
  const m = {
    id: BROTHER_ID, bro: null, name: f.name, nat: f.nat, pos: f.pos, age, peak: f.peak, peakAge: 25, scoutBias: 0,
    juniorLeague: f.league, juniorTeam: f.team, pick: null, draftedBy: null, draftYear: null, season: null, ovr: 0
  };
  m.ovr = ovrAt(m);
  // Old enough to have been through a draft: about where his ability goes.
  if (age > 18) {
    const pick = Math.max(1, Math.round((90 - f.peak) * 7 + gaussianNoise() * 10));
    if (pick <= LAST_PICK) Object.assign(m, { pick, draftedBy: other('NHL', null), draftYear: yearOf(w) - (age - 18) });
  }
  w.men = [...w.men, age >= 16 ? play(m) || m : m];
}

/** What a prospect of the world is worth to a scout, passed-over years counted. */
export const worldScore = (m) => peerBoardScore(m) - Math.max(0, m.age - 18) * OVERAGE;

const eligible = (m) => m.age >= 18 && m.age <= 20 && !m.pick;

// The June draft that follows a season, by the year it's held.
const yearOf = (w) => FIRST_SEASON + w.season;

// A draft he isn't in: the board, in order, to the clubs in order.
function quietDraft(w, leagueState) {
  const order = draftOrder(leagueState, nhlTeams || []);
  const value = (m) => worldScore(m) - (m.pos === 'G' ? GOALIE_DRAFT_DISCOUNT : 0) + gaussianNoise() * 2;
  const board = w.men.filter(eligible).map(m => [value(m), m]).sort((a, b) => b[0] - a[0]).slice(0, LAST_PICK);
  callPicks(w, new Map(board.map(([, m], i) => [m.id, { pick: i + 1, draftedBy: order[i % order.length] || null }])));
}

function callPicks(w, calls) {
  w.men = w.men.map(m => (calls.has(m.id) ? { ...m, ...calls.get(m.id), draftYear: yearOf(w) } : m));
  w.drafted = true;
}

const classAge = (peers, player) => (peers || []).find(p => !p.retired)?.age ?? player?.age ?? 16;

// A year passes. The June draft, if nobody has run it. Everyone still waiting
// plays a season a year older, and the next sixteen-year-olds come in. Then
// the draft again, straight away, in the years his own class is too young
// for it. The one his class is in is his night (utils/draftNight).
function pass(w, { player, peers = player.peers, age, group = {} }) {
  const { leagueState, rooms, family } = player;
  if (!w.drafted) quietDraft(w, leagueState);
  // Who's in a room he knows, and who left one last summer. Matched by name
  // as well, in case this isn't the world the room was filled from.
  const inRoom = new Map(); const gone = new Map();
  for (const r of Object.values(rooms || {})) {
    for (const m of r?.men || []) if (m.worldId) inRoom.set(m.worldId, { name: m.name, place: { league: r.league, team: r.teamId } });
    for (const m of r?.leftLastSummer || []) if (m.worldId) gone.set(m.worldId, m);
  }
  w.men = w.men.flatMap(was => {
    const m = { ...was, age: was.age + 1 };
    if (m.id === BROTHER_ID && family) m.peak = family.peak;
    if (m.age < 16) return [m];
    const room = inRoom.get(m.id);
    const left = gone.get(m.id)?.name === m.name ? gone.get(m.id) : null;
    if (room?.name !== m.name && left?.retired) return [];
    const place = room?.name === m.name ? room.place : placeOf(m, left);
    // The ECHL doesn't pay enough to stay in it for long.
    if (place?.league === 'ECHL' && !room && Math.random() < 0.2) return [];
    const next = play(m, place);
    return next ? [next] : [];
  });
  newGroup(w, { ...group, classmates: peers });
  w.season += 1;
  w.drafted = false;
  if (age < 18 || !beforeDraft(player)) quietDraft(w, leagueState);
}

// A world for a player who has none, built backwards from the age of his
// class: two older groups, his own, and the ones behind it.
function build(player, id, season) {
  const { peers = [] } = player;
  const age = Math.max(16, classAge(peers, player));
  const w = { id, season: season - (age - 14), drafted: true, nextId: FIRST_ID, men: [] };
  addVeterans(w);
  newGroup(w, { classmates: peers });
  for (let g = age + 1; g >= 16; g--) {
    pass(w, { player, age: g, group: g === age ? { slots: DRAFTED, weights: classWeights(peers) } : {} });
  }
  // The last draft was held with the season's own group still too young.
  if (age >= 18 && beforeDraft(player)) { w.men = w.men.map(m => (m.draftYear === yearOf(w) ? { ...m, pick: null, draftedBy: null, draftYear: null } : m)); w.drafted = false; }
  addBrother(w, player);
  return w;
}

// The positions his class has too many of, so his year comes out at a real
// draft's mix.
const MIX = { C: 0.255, LW: 0.15, RW: 0.15, LD: 0.166, RD: 0.166, G: 0.113 };
const classWeights = (peers) => Object.fromEntries(Object.entries(MIX).map(([pos, share]) =>
  [pos, Math.max(0.25, (LAST_PICK * share - peers.filter(p => p.pos === pos).length) / (DRAFTED * share))]));

// A career from before the world has no pointer until it's opened or its next
// season ends, and gets by on this.
const pointer = (player) => player.world || { id: 'old', season: player.stats?.seasonsPlayed || 0 };
const isHis = (w, player) => !!w && w.id === pointer(player).id && w.season === pointer(player).season;

/** The world this player lives in, built on the spot if he has none. */
export function worldFor(player) {
  if (isHis(world, player)) return world;
  if (isHis(previous, player)) return previous;
  previous = null;
  const t = performance.now();
  world = build(player, pointer(player).id, pointer(player).season);
  since('built', t);
  file(world);
  return world;
}

// How long the slow parts took on this device, in milliseconds. Shown in the
// footer when the address ends in ?timing.
export const worldTimes = {};
const since = (what, t) => { worldTimes[what] = Math.round(performance.now() - t); };

const slot = (season) => `world:${((season % 2) + 2) % 2}`;
// Once the screen he's waiting for is up, since packing takes a moment too.
const file = (w) => { setTimeout(() => put(slot(w.season), pack(w)), 50); };

/** The pointer a career carries to its world. */
export const newWorld = (seasonsPlayed = 0) => ({ id: Date.now().toString(36), season: seasonsPlayed });

/** Whether a career still has a draft ahead of it. */
export const beforeDraft = (player) => !player?.draftTeam && !player?.rights && (player?.age || 0) <= 21 && !player?.coach;

// In 3.7 the world stopped at his draft and had nobody older in it. It gets
// its pros, and plays the seasons it missed.
function catchUp(w, player) {
  const now = player.stats?.seasonsPlayed || 0;
  const oldest = Math.max(...w.men.map(m => m.age));
  if (oldest < 30) addVeterans(w, Math.max(19, oldest + 1));
  while (w.season < now) pass(w, { player, age: 18 + now - w.season });
}

/** Reads a saved career's world back in, before the career opens. Returns its pointer. */
export async function openWorld(player) {
  if (!player?.world || player.coach || isHis(world, player)) return player?.world;
  const t = performance.now();
  const buf = await get(slot(player.world.season));
  const missed = () => ({ ...player.world, season: player.stats?.seasonsPlayed || 0 });
  if (!buf) return missed();
  try {
    const w = unpack(buf);
    if (!isHis(w, player)) return missed();
    // The night was filed and the career wasn't: it hasn't happened to him.
    if (w.drafted && beforeDraft(player) && classAge(player.peers, player) >= 18 && !(player.passedOver || []).includes(yearOf(w))) {
      w.men = w.men.map(m => (m.draftYear === yearOf(w) ? { ...m, pick: null, draftedBy: null, draftYear: null } : m));
      w.drafted = false;
    }
    const saved = w.season;
    catchUp(w, player);
    world = w; previous = null;
    since('opened', t);
    if (w.season !== saved) file(w);
    return { id: w.id, season: w.season };
  } catch { return missed(); /* a world this version can't read: a new one is built */ }
}

/** A season has ended: the world plays its own. Returns the new pointer. */
export function advanceWorld(player, peers) {
  const now = worldFor(player);
  const t = performance.now();
  const next = { ...now };
  pass(next, { player, peers, age: classAge(peers, player) });
  previous = now; world = next;
  since('season', t);
  file(next);
  return { id: next.id, season: next.season };
}

/** His draft night, written onto the prospects who were called. */
export function recordNight(player, picks) {
  const w = { ...worldFor(player) };
  callPicks(w, new Map(picks.filter(p => p.worldId).map(p => [p.worldId, { pick: p.pick, draftedBy: p.team }])));
  world = w;
  file(w);
}

// The deepest the board is ever read: seven rounds, and enough past them for
// a list that starts where his does.
const DEEP = 420;
const fields = new WeakMap();
/**
 * The prospects in his draft, best first: his own year until it's eligible,
 * then everyone who can be called that June.
 */
export function prospectsFor(player) {
  const w = worldFor(player);
  const age = classAge(player.peers, player);
  const hit = fields.get(w);
  if (hit?.age === age && hit.men === w.men) return hit.list;
  const list = w.men.filter(m => (age < 18 ? m.age === age : eligible(m)))
    .map(m => ({ ...m, score: worldScore(m) }))
    .sort((a, b) => b.score - a.score).slice(0, DEEP);
  fields.set(w, { age, men: w.men, list });
  return list;
}

/**
 * A prospect's older brother or twin, for the lines under the boards, or null.
 * name guards against a world that isn't the one the board was drawn from.
 */
export function brotherOf(player, worldId, name) {
  const w = [world, previous].find(x => isHis(x, player));
  const m = w?.men.find(x => x.id === worldId);
  if (!m?.bro || m.name !== name) return null;
  const peer = m.bro < FIRST_ID ? (player.peers || []).find(p => peerWorldId(p) === m.bro) : null;
  const b = peer || w.men.find(x => x.id === m.bro);
  if (!b) return null;
  return {
    name: b.name, twin: !peer && b.age === m.age, classmate: !!peer, pick: b.pick, draftedBy: b.draftedBy, draftYear: b.draftYear,
    team: b.season?.team ?? b.juniorTeam, league: b.season?.league ?? b.juniorLeague
  };
}

/** The man in the world with this id, or null if it isn't him any more. */
export const worldMan = (player, id, name) => {
  const m = [world, previous].find(x => isHis(x, player))?.men.find(x => x.id === id);
  return m && (!name || m.name === name) ? m : null;
};

// How close a man has to be to the one a room is looking for.
const NEAR = { ovr: 2, age: 4 };
/**
 * Who a club can put in its room (makeMan in utils/roster asks). Somebody
 * already there first, then somebody he's crossed paths with: an old teammate,
 * or a man from his own draft picked near him.
 */
export function signer(player) {
  const w = worldFor(player);
  const rooms = Object.values(player.rooms || {});
  const taken = new Set([BROTHER_ID, ...rooms.flatMap(r => (r?.men || []).map(m => m.worldId))]);
  const old = new Map();
  for (const r of rooms) for (const m of [...(r?.alumni || []), ...(r?.leftLastSummer || [])]) {
    if (m.worldId && (m.gp || 0) > (old.get(m.worldId)?.gp || 0)) old.set(m.worldId, { gp: m.gp, trust: m.trust, name: m.name, with: { team: r.teamId, league: r.league } });
  }
  const nearHim = (m) => player.draftPick && m.draftYear === player.draftYear && Math.abs(m.pick - player.draftPick) <= 20;
  return ({ pos, ovr, age, league, teamId, nat, avoid, oldest, worst }) => {
    const junior = juniorLeagues.includes(league) || league === 'NCAA';
    const local = !!LEAGUE_COUNTRY[league];
    let best = null; let least = Infinity;
    for (const m of w.men) {
      if (m.pos !== pos || taken.has(m.id) || Math.abs(m.ovr - ovr) > NEAR.ovr || m.ovr < worst || m.age > oldest || Math.abs(m.age - age) > NEAR.age) continue;
      // Juniors stay in their league, and a European club wants its own country.
      if (junior ? m.season?.league !== league : m.age < 19 || (local && m.nat !== nat)) continue;
      if (avoid?.has(surnameOf(m.name))) continue;
      const here = m.season?.team === teamId && m.season?.league === league;
      const cost = Math.abs(m.ovr - ovr) + Math.abs(m.age - age) / 2 + (here ? 0 : 3) - (old.get(m.id)?.name === m.name ? 4 : nearHim(m) ? 3 : 0) + Math.random() * 2;
      if (cost < least) { least = cost; best = m; }
    }
    if (!best) return null;
    taken.add(best.id);
    const us = old.get(best.id)?.name === best.name ? old.get(best.id) : null;
    return {
      name: best.name, nat: best.nat, age: best.age, peak: best.peak, peakAge: best.peakAge,
      past: {
        worldId: best.id, pick: best.pick, draftedBy: best.draftedBy, draftYear: best.draftYear,
        ...(us ? { gp: us.gp, trust: Math.max(55, us.trust || 0), with: us.with } : {})
      }
    };
  };
}
