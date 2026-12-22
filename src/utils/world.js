// THE WORLD, STAGE ONE: EVERY DRAFT PROSPECT.
//
// The game followed a draft class of twenty-eight and made up everyone else on
// draft night. Now each year group is a year group: fifteen hundred kids who
// play real junior seasons at sixteen and seventeen, go through the draft at
// eighteen, and are in it again at nineteen and twenty if nobody called. His
// class is still kept on the player (peers), and stands among them.
//
// It runs while he can still be drafted. Careers after the draft are stage
// two; until then a drafted man keeps his last junior season and his pick.
//
// It lives here, in memory, and in the big store (utils/store). The player
// carries a pointer, { id, season }, and a world that doesn't match it isn't
// his: the store keeps last summer's too, for a tab closed between the two
// saves, and with neither a new one is built for his age.
import { brotherName, drawName } from '../data/names';
import { nhlTeams } from '../data/teams';
import { draftOrder } from './leagueState';
import { gaussianNoise } from './production';
import { FIRST_SEASON } from './season';
import {
  drawDraftPos, draftRoute, drawPeak, GOALIE_DRAFT_DISCOUNT, LAST_PICK, ovrAt, peerBoardScore, playPeerSeason, prospectNation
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
export const peerWorldId = (peer) => Number(String(peer.id).slice(2)) + 1;

const NO_CAREER = { gp: 0, g: 0, a: 0 };
const eighth = (v) => Math.round(v * 8) / 8;

// The world as it is, and as it was a season ago.
let world = null;
let previous = null;

const play = (m) => {
  const next = playPeerSeason({ ...m, prospect: true, career: NO_CAREER, team: null });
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
function pass(w, { leagueState, peers, age, group = {} }) {
  if (!w.drafted) quietDraft(w, leagueState);
  w.men = w.men.flatMap(m => {
    if (m.pick) return [{ ...m, age: m.age + 1 }];
    const next = m.age < 20 ? play({ ...m, age: m.age + 1 }) : null;
    return next ? [next] : [];
  });
  newGroup(w, { ...group, classmates: peers });
  w.season += 1;
  w.drafted = false;
  if (age < 18) quietDraft(w, leagueState);
}

// A world for a player who has none, built backwards from the age of his
// class: two older groups, his own, and the ones behind it.
function build(player, id, season) {
  const { peers = [], leagueState } = player;
  const age = Math.max(16, classAge(peers, player));
  const w = { id, season: season - (age - 14), drafted: true, nextId: FIRST_ID, men: [] };
  newGroup(w, { classmates: peers });
  for (let g = age + 1; g >= 16; g--) {
    pass(w, { leagueState, peers, age: g, group: g === age ? { slots: DRAFTED, weights: classWeights(peers) } : {} });
  }
  // The last draft was held with the season's own group still too young.
  if (age >= 18) { w.men = w.men.map(m => (m.draftYear === yearOf(w) ? { ...m, pick: null, draftedBy: null, draftYear: null } : m)); w.drafted = false; }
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

/** Whether a career still has a draft ahead of it, which is when the world runs. */
export const beforeDraft = (player) => !player?.draftTeam && !player?.rights && (player?.age || 0) <= 21 && !player?.coach;

/** Reads a saved career's world back in, before the career opens. */
export async function openWorld(player) {
  if (!player?.world || isHis(world, player)) return;
  const t = performance.now();
  const buf = await get(slot(player.world.season));
  if (!buf) return;
  try {
    const w = unpack(buf);
    if (!isHis(w, player)) return;
    // The night was filed and the career wasn't: it hasn't happened to him.
    if (w.drafted && classAge(player.peers, player) >= 18 && !(player.passedOver || []).includes(yearOf(w))) {
      w.men = w.men.map(m => (m.draftYear === yearOf(w) ? { ...m, pick: null, draftedBy: null, draftYear: null } : m));
      w.drafted = false;
    }
    world = w; previous = null;
    since('opened', t);
  } catch { /* a world this version can't read: a new one is built */ }
}

/** A season has ended: the world plays its own. Returns the new pointer. */
export function advanceWorld(player, peers) {
  const now = worldFor(player);
  const t = performance.now();
  const next = { ...now };
  pass(next, { leagueState: player.leagueState, peers, age: classAge(peers, player) });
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
