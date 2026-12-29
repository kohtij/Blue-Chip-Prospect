// THE WORLD: EVERY MAN AT EVERY CLUB, FROM SIXTEEN TO THE END.
//
// The game followed a draft class of twenty-eight and made up everyone else as
// it needed them. Now each year group is a year group: 450 kids the
// scouts write about, who play real junior seasons, go through the draft at
// eighteen, and are in it again at nineteen and twenty if nobody called. His
// class is still kept on the player (peers), and stands among them.
//
// Every summer all the clubs in the game are filled from them and from the men
// already in the pros (utils/market), and what a club's players add up to is
// how good it is. The rooms he plays in are read off his club's twenty
// (signer), so a man picked behind him can turn up beside him ten years on,
// and the man who leads his league in scoring is somebody at one of its clubs.
//
// It lives here, in memory, and in the big store (utils/store). The player
// carries a pointer, { id, season }, and a world that doesn't match it isn't
// his: the store keeps last summer's too, for a tab closed between the two
// saves, and with neither a new one is built for his age.
import { brotherName, drawName, surnameOf } from '../data/names';
import { countryProLeagues, getOpponentPool, isAmateurLeague, LEAGUE_COUNTRY, nhlAndAhl, nhlTeams } from '../data/teams';
import { draftOrder } from './leagueState';
import { clubKey } from './clubs';
import { handOutLetters } from './letters';
import { BROTHER_ID, clubNow, summerMarket } from './market';
import { gaussianNoise, isDefence, rateSeason } from './production';
import { FIRST_SEASON } from './season';
import {
  drawDraftPos, draftRoute, drawPeak, GOALIE_DRAFT_DISCOUNT, juniorPlacement, LAST_PICK, leagueFor, ovrAt, peerBoardScore, playPeerSeason, prospectNation
} from './peers';
import { get, put } from './store';
import { pack, unpack } from './worldFormat';

const GROUP = 450;
// The class of twenty-eight sits on one pick in eight, so the rest of the
// drafted part of a year group is seven in eight of it.
const DRAFTED = LAST_PICK - 28;
// What a scout takes off a prospect for each year he's been passed over, in
// board points. Set so about one pick in ten is a second look, late.
const OVERAGE = 1;
// How often a prospect has an older brother in the game, or a twin.
const BROTHER = 0.05;
const TWIN = 0.004;
// And how often a real prospect's father played in the NHL, before the game
// starts keeping track of who did.
const SON = 0.012;
// The board marks a goalie down (GOALIE_DRAFT_DISCOUNT) and reads his season
// lower than a skater's. Handed back here, so goalies go about where real
// drafts take them (DRAFT_POS_MIX).
const GOALIE_LEAN = 6.5;
// Ids up to here belong to the class (pr0 to pr27 are 1 to 28).
const FIRST_ID = 100;
export { BROTHER_ID };
export const peerWorldId = (peer) => Number(String(peer.id).slice(2)) + 1;

// What becomes of a draft pick: some never get where the scouts had them going,
// and a few go past it. Settled as he turns pro, and set so the NHL's twenty
// men a club are as good as its rooms have always been.
const turnsOut = (peak) => Math.max(50, Math.min(95, Math.round(peak + gaussianNoise() * 5 - 6)));

const NO_CAREER = { gp: 0, g: 0, a: 0 };
const eighth = (v) => Math.round(v * 8) / 8;

// The world as it is, and as it was a season ago.
let world = null;
let previous = null;

const other = (league, not) => {
  const pool = (getOpponentPool(league) || []).filter(t => t.id !== not);
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].id : null;
};
// He plays a season for the club he's with. A prospect whose club the game has
// no youth team for plays where his route says.
const play = (m) => {
  const place = m.now?.team ? clubNow(m.now) : null;
  const next = playPeerSeason({ ...m, place, prospect: true, career: NO_CAREER, team: null });
  if (next.retired) return null;
  const s = next.season;
  return {
    ...m, ovr: next.ovr, nhl: (m.nhl || 0) + (s.league === 'NHL' ? 1 : 0),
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
  // Sons of men who played in this world and are old enough now.
  const due = (w.sons || []).filter(d => d.season <= w.season);
  w.sons = (w.sons || []).filter(d => d.season > w.season);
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
    let dad = null;
    if (!name && !deep) {
      const real = Math.random() < due.length / (slots - k + 1) ? due.shift() : null;
      const f = real && w.dads[real.dad];
      name = f ? brotherName(f.name, f.nat, taken) : null;
      if (name) {
        dad = real.dad; nat = f.nat; route = draftRoute(nat);
        peak = Math.round(peak * 0.75 + f.peak * 0.25);
      }
    }
    name ||= drawName(nat, { league: route.juniorLeague, avoid: taken });
    if (!dad && !bro && !deep && Math.random() < SON) {
      const his = brotherName(name, nat, taken);
      if (his) { dad = w.nextDad++; w.dads[dad] = { name: his, nat, peak, nhl: 2 + Math.floor(Math.random() * 14), team: other('NHL', null) }; }
    }
    taken.add(name);
    const pos = drawDraftPos(Math.random(), Math.min(LAST_PICK, Math.ceil(k * LAST_PICK / slots)), weights);
    const m = {
      id: w.nextId++, bro, dad, name, nat, pos, age: 16, peak,
      peakAge: 24 + Math.round(gaussianNoise() * 2), scoutBias: eighth(Math.max(-15, Math.min(15, gaussianNoise() * (deep ? 1.5 : k <= slots * 0.15 ? 2.4 : 3.4) + (pos === 'G' ? GOALIE_LEAN - (k <= slots / 7 ? 3 : 0) : 0)))),
      ...route, pick: null, draftedBy: null, draftYear: null, season: null, ovr: 0, nhl: 0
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
        id: w.nextId++, bro: null, name: null, nat, pos: drawDraftPos(Math.random(), k), age, peak: turnsOut(drawPeak(k - 1, LAST_PICK)),
        peakAge: 24 + Math.round(gaussianNoise() * 2), scoutBias: 0, ...route,
        pick: k, draftedBy: other('NHL', null), draftYear: yearOf(w) - (age - 18), season: null, ovr: 0, nhl: 0
      };
      m.ovr = ovrAt(m);
      if (leagueFor(m.ovr, age) === 'RETIRE') continue;
      if (m.ovr >= 71) m.nhl = Math.max(1, age - 21 - Math.floor(Math.random() * 3));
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
    juniorLeague: f.league, juniorTeam: f.team, pick: null, draftedBy: null, draftYear: null, season: null, ovr: 0, nhl: 0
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

// A local kid a club took on without a scout ever seeing him has no route.
const eligible = (m) => m.age >= 18 && m.age <= 20 && !m.pick && !!m.juniorLeague;

// The June draft that follows a season, by the year it's held.
const yearOf = (w) => FIRST_SEASON + w.season;

// A draft he isn't in: the board, in order, to the clubs in order.
function quietDraft(w, leagueState, order = draftOrder(leagueState, nhlTeams || [])) {
  const value = (m) => worldScore(m) - (m.pos === 'G' ? GOALIE_DRAFT_DISCOUNT : 0) + gaussianNoise() * 2;
  const board = w.men.filter(eligible).map(m => [value(m), m]).sort((a, b) => b[0] - a[0]).slice(0, LAST_PICK);
  callPicks(w, new Map(board.map(([, m], i) => [m.id, { pick: i + 1, draftedBy: order[i % order.length] || null }])));
}

// A man who's ready goes straight to the club that called him.
function callPicks(w, calls) {
  w.men = w.men.map(m => {
    const call = calls.get(m.id);
    if (!call) return m;
    const now = leagueFor(m.ovr, m.age) === 'NHL' && call.draftedBy ? { now: { league: 'NHL', team: call.draftedBy } } : null;
    return { ...m, ...call, ...now, draftYear: yearOf(w) };
  });
  w.drafted = true;
}

// This June's draft hasn't happened after all.
function uncall(w) {
  w.men = w.men.map(m => (m.draftYear !== yearOf(w) ? m
    : { ...m, pick: null, draftedBy: null, draftYear: null, now: m.now?.league === 'NHL' ? { league: m.juniorLeague, team: m.juniorTeam } : m.now }));
  w.drafted = false;
}

// ── The letters, and the men who call it a career (utils/letters) ───────────

const where = (at) => { const c = clubNow(at); return c?.team ? `${c.league}:${c.team}` : null; };
// Everybody who can wear one: the world's men, and his draft class at the clubs they play for.
const lettered = (w, peers) => [
  ...w.men.map(m => ({ id: m.id, pos: m.pos, age: m.age, ovr: m.ovr, letter: m.letter, at: where(m.now) })),
  ...(peers || []).filter(p => !p.retired && p.season).map(p => {
    const id = peerWorldId(p), at = where(p.season), had = w.classLetters?.[id];
    return { id, pos: p.pos, age: p.age, ovr: p.ovr, at, letter: had?.at === at ? had.letter : null };
  })
];
const withLetter = (m, letter) => { const n = { ...m, letter }; if (!letter) delete n.letter; return n; };

// His own club is told by the men he sees: his room when he plays, his roster when he coaches.
function ownClub(player) {
  if (player?.coach?.job && player.coach.men?.length) {
    const { job, men } = player.coach;
    return { at: where(job), letter: null, men: men.filter(m => m.worldId && !m.gone).map(m => ({ id: m.worldId, letter: m.captain ? 'C' : m.alt ? 'A' : null })), all: true };
  }
  if (!player?.team || player.coach) return null;
  const c = (player.rooms?.[clubKey(player.team, player.league)]?.men || []).find(m => m.captain && m.pos !== 'G');
  return { at: where({ league: player.league, team: player.team }), letter: player.isCaptain ? 'C' : player.isAlternate ? 'A' : null, men: c?.worldId && !player.isCaptain ? [{ id: c.worldId, letter: 'C' }] : [] };
}

function giveLetters(w, player, peers = player?.peers) {
  const his = ownClub(player);
  const list = lettered(w, peers);
  if (his) {
    const known = new Map(his.men.map(m => [m.id, m.letter]));
    for (const m of list) {
      if (m.at !== his.at) continue;
      if (known.has(m.id)) m.letter = known.get(m.id);
      // Only one of them is the captain, and it's the one he knows.
      else if (his.all) m.letter = null;
      else if (known.size && m.letter === 'C') m.letter = 'A';
    }
  }
  const got = handOutLetters(list, his);
  w.men = w.men.map(m => ((got.get(m.id) || undefined) === m.letter ? m : withLetter(m, got.get(m.id))));
  w.classLetters = Object.fromEntries(list.filter(m => m.id < BROTHER_ID && got.has(m.id)).map(m => [m.id, { letter: got.get(m.id), at: m.at }]));
}

// A man's career is over. The ones with a name are kept for good, everybody else until next summer.
// A junior or a college player who goes no further never had one.
function callsItACareer(w, m) {
  const at = clubNow(m.now) || clubNow(m.season) || {}, { season } = w;
  if (!at.team || isAmateurLeague(at.league)) return;
  w.retired = [...(w.retired || []), { season, id: m.id, name: m.name, nat: m.nat, pos: m.pos, age: m.age, nhl: m.nhl || 0, league: at.league, team: at.team, letter: m.letter || null }];
}
const remembered = (r, season) => r.season === season || r.nhl >= 4;

const classAge = (peers, player) => (peers || []).find(p => !p.retired)?.age ?? player?.age ?? 16;

// A season: everyone a year older and playing for the club he's with. The June
// draft before it is held first, if nobody has run it.
function playYear(w, { player }) {
  if (!w.drafted) quietDraft(w, player.leagueState);
  w.retired = (w.retired || []).filter(r => remembered(r, w.season + 1));
  giveLetters(w, player);
  const done = [];
  w.men = w.men.flatMap(was => {
    const m = { ...was, age: was.age + 1 };
    if (m.id === BROTHER_ID) m.peak = player.family?.peak ?? m.peak;
    else if (m.age === 20 && m.pick) m.peak = turnsOut(m.peak);
    if (m.age < 16) return [m];
    const next = play(m);
    if (!next && m.now?.team) done.push(m);
    return next ? [next] : [];
  });
  w.season += 1;
  done.forEach(m => callsItACareer(w, m));
  w.drafted = false;
}

// A summer: the next sixteen-year-olds come in, the draft is held if it's one
// his own class is too young for (the one it's in is his night, see
// utils/draftNight), and every club fills up again. Returns how good that
// left them all (utils/market).
function summer(w, { player, peers = player.peers, state = player.leagueState, order, age, group = {}, first = false }) {
  newGroup(w, { ...group, classmates: peers });
  if (age < 18 || !beforeDraft(player)) quietDraft(w, state, order);
  const before = w.men;
  const after = summerMarket(w, { state, player, peers, first });
  w.men = after.men; w.nextId = after.nextId;
  // A man who's had a career and is done can have a son in the game one day.
  const still = new Set(w.men.map(m => m.id));
  const was = new Map(before.map(m => [m.id, m.now]));
  for (const m of before) if (!still.has(m.id) && m.now?.team && m.age >= 20) callsItACareer(w, m);
  for (const p of peers || []) if (p.justRetired) {
    const id = peerWorldId(p);
    callsItACareer(w, { ...p, id, nhl: p.career?.seasons, now: (player.peers || []).find(x => x.id === p.id)?.season, letter: w.classLetters?.[id]?.letter });
  }
  // A letter stays at the club it was given at.
  w.men = w.men.map(m => (m.letter && where(was.get(m.id)) !== where(m.now) ? withLetter(m) : m));
  giveLetters(w, player, peers);
  for (const m of before) {
    if (m.nhl < 4 || m.age < 33 || still.has(m.id) || Math.random() > 0.08) continue;
    w.dads[w.nextDad] = { name: m.name, nat: m.nat, peak: m.peak, nhl: m.nhl, team: m.season?.league === 'NHL' ? m.season.team : m.draftedBy };
    w.sons.push({ season: w.season + 2 + Math.floor(Math.random() * 11), dad: w.nextDad++ });
  }
  return after.state;
}

// A world for a player who has none, built backwards from the age of his
// class: two older groups, his own, and the ones behind it. The clubs fill up
// once, at the end.
function build(player, id, season) {
  const { peers = [] } = player;
  const age = Math.max(16, classAge(peers, player));
  const w = { id, season: season - (age - 14), drafted: true, nextId: FIRST_ID, men: [], dads: {}, sons: [], nextDad: 1 };
  newGroup(w, { classmates: peers });
  for (let g = age + 1; g >= 16; g--) {
    playYear(w, { player });
    const group = g === age ? { slots: DRAFTED, weights: classWeights(peers) } : {};
    if (g > 16) { newGroup(w, { ...group, classmates: peers }); quietDraft(w, player.leagueState); continue; }
    // The year groups just played through are up to two years older than his.
    addVeterans(w, Math.max(19, age + 3));
    addBrother(w, player);
    summer(w, { player, age, group, first: true });
  }
  return w;
}

// The positions his class has too many of, so his year comes out at a real
// draft's mix.
const MIX = { C: 0.255, LW: 0.15, RW: 0.15, LD: 0.166, RD: 0.166, G: 0.113 };
const classWeights = (peers) => Object.fromEntries(Object.entries(MIX).map(([pos, share]) =>
  [pos, Math.max(0.25, (LAST_PICK * share - peers.filter(p => p.pos === pos).length) / (DRAFTED * share))]));

/** How many seasons a career has been through, the ones he's coached included. */
export const seasonsOf = (player) => (player.stats?.seasonsPlayed || 0) + (player.coach?.seasons || 0);

// A career from before the world has no pointer until it's opened or its next
// season ends, and gets by on this.
const pointer = (player) => player.world || { id: 'old', season: seasonsOf(player) };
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
// A summer can change a dozen men one by one: it's written once.
const due = new Set();
const file = (w) => {
  if (due.has(w)) return;
  due.add(w);
  setTimeout(() => { due.delete(w); put(slot(w.season), pack(w)); }, 50);
};

/** The pointer a career carries to its world. */
export const newWorld = (seasonsPlayed = 0) => ({ id: Date.now().toString(36), season: seasonsPlayed });

/** Whether a career still has a draft ahead of it. */
export const beforeDraft = (player) => !player?.draftTeam && !player?.rights && (player?.age || 0) <= 21 && !player?.coach;

// Before 3.9 only the men in his rooms had clubs that meant anything. Every
// club fills up around them, and the world plays the seasons it missed.
function catchUp(w, player) {
  const now = seasonsOf(player);
  if (!w.dads) {
    Object.assign(w, { dads: {}, sons: [], nextDad: 1 });
    const oldest = Math.max(...w.men.map(m => m.age));
    if (oldest < 30) addVeterans(w, Math.max(19, oldest + 1));
    const rooms = Object.values(player.rooms || {});
    const stay = new Map(rooms.flatMap(r => (r?.men || []).filter(m => m.worldId).map(m => [m.worldId, { name: m.name, now: { league: r.league, team: r.teamId } }])));
    w.men = w.men.map(m => (stay.get(m.id)?.name === m.name ? { ...m, now: stay.get(m.id).now } : m));
    const { men, nextId } = summerMarket(w, { state: player.leagueState, player, peers: player.peers, first: true, stay });
    w.men = men; w.nextId = nextId;
  }
  while (w.season < now) { playYear(w, { player }); summer(w, { player, age: 18 + now - w.season }); }
}

/** Reads a saved career's world back in, before the career opens. Returns its pointer. */
export async function openWorld(player) {
  if (!player?.world || isHis(world, player)) return player?.world;
  const t = performance.now();
  const buf = await get(slot(player.world.season));
  const missed = () => ({ ...player.world, season: seasonsOf(player) });
  if (!buf) return missed();
  try {
    const w = unpack(buf);
    if (!isHis(w, player)) return missed();
    // The night was filed and the career wasn't: it hasn't happened to him.
    if (w.drafted && beforeDraft(player) && classAge(player.peers, player) >= 18 && !(player.passedOver || []).includes(yearOf(w))) uncall(w);
    const saved = w.season; const old = !w.dads || !w.retired;
    catchUp(w, player);
    if (!w.retired) { w.retired = []; giveLetters(w, player); }
    world = w; previous = null;
    since('opened', t);
    if (old || w.season !== saved) file(w);
    return { id: w.id, season: w.season };
  } catch { return missed(); /* a world this version can't read: a new one is built */ }
}

/** A season has ended: the world plays its own. nextSummer finishes the year. */
export function playSeason(player) {
  const now = worldFor(player);
  const t = performance.now();
  const next = { ...now, dads: { ...now.dads }, sons: [...now.sons] };
  playYear(next, { player });
  return { now, next, t };
}

const svOf = (m) => m.season.saves / m.season.shots;
const topOf = (men, value) => men.reduce((b, m) => (!b || value(m) > value(b) ? m : b), null);
/** The league's best over the season just played: its scorer, its goalie, its defenceman and its best rookie. */
export function leadersOf({ next }, league) {
  const men = next.men.filter(m => m.season?.league === league);
  const skaters = men.filter(m => m.pos !== 'G');
  const grade = (m) => rateSeason({ league, pos: m.pos, games: m.season.gp, g: m.season.g, a: m.season.a, pm: m.season.pm, toi: m.season.avgToi });
  return {
    scorer: topOf(skaters, m => m.season.pts),
    goalie: topOf(men.filter(m => m.pos === 'G' && m.season.shots), svOf),
    dman: topOf(men.filter(m => isDefence(m.pos)), grade),
    rookie: topOf(skaters.filter(m => m.nhl === 1 && m.age <= 26), m => m.season.pts)
  };
}

/**
 * What it took to lead the league this year (scoringBar and goalieBar in
 * utils/peers), written onto the men who played in it: a high-scoring year is
 * one for everybody.
 */
export function settleSeason({ next }, league, { total, sv }) {
  const { scorer, goalie } = leadersOf({ next }, league);
  const k = scorer?.season.pts ? total / scorer.season.pts : 1;
  next.men = next.men.map(m => {
    const s = m.season;
    if (s?.league !== league) return m;
    if (m.pos === 'G') return { ...m, season: { ...s, saves: m === goalie ? Math.round(s.shots * sv) : Math.min(s.saves, Math.round(s.shots * sv)) } };
    const pts = Math.round(s.pts * k); const g = Math.round(s.g * k);
    return { ...m, season: { ...s, g, a: pts - g, pts } };
  });
}

/**
 * The summer after it. state is how good every club set out to be, order the
 * June draft's. Returns the new pointer, and the state as the players left it.
 */
export function nextSummer({ now, next, t }, player, peers, { state, order }) {
  const made = summer(next, { player, peers, state, order, age: classAge(peers, player) });
  delete next.wont;
  previous = now; world = next;
  since('season', t);
  file(next);
  return { world: { id: next.id, season: next.season }, leagueState: made };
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
    team: (b.now ?? b.season)?.team ?? b.juniorTeam, league: (b.now ?? b.season)?.league ?? b.juniorLeague
  };
}

/** A man's father, if he played in the NHL: his name, how many seasons, and his last club there. */
export function fatherOf(player, worldId, name) {
  const w = [world, previous].find(x => isHis(x, player));
  const m = w?.men.find(x => x.id === worldId);
  return m?.dad && m.name === name ? w.dads[m.dad] || null : null;
}

/** The man in the world with this id, or null if it isn't him any more. */
export const worldMan = (player, id, name) => {
  const m = [world, previous].find(x => isHis(x, player))?.men.find(x => x.id === id);
  return m && (!name || m.name === name) ? m : null;
};

/**
 * Who wears the letters at a club: { c, a: [..] }, each { id, name, pos, age },
 * or you: true for the player himself.
 */
export function lettersAt(player, league, team) {
  const w = worldFor(player), at = where({ league, team }), his = ownClub(player);
  const mine = his?.at === at ? his : null;
  const known = new Map((mine?.men || []).map(m => [m.id, m.letter]));
  const taken = mine && (known.size || mine.letter === 'C');
  const wears = lettered(w, player.peers).filter(m => m.at === at)
    .map(m => ({ ...m, letter: known.has(m.id) ? known.get(m.id) : mine?.all ? null : taken && m.letter ? 'A' : m.letter }))
    .filter(m => m.letter);
  const named = ({ id, pos, age }) => ({ id, pos, age, name: (w.men.find(m => m.id === id) || (player.peers || []).find(p => peerWorldId(p) === id))?.name });
  const you = { you: true, name: player.name, pos: player.pos, age: player.age };
  const c = mine?.letter === 'C' ? you : wears.filter(m => m.letter === 'C').map(named)[0] || null;
  return { c, a: [...(mine?.letter === 'A' ? [you] : []), ...wears.filter(m => m.letter === 'A').map(named)].slice(0, 2) };
}

/** Everybody who called it a career this summer, in every league: { name, pos, age, nhl seasons, league, team, letter }. */
export function retiredThisSummer(player) {
  const w = [world, previous].find(x => isHis(x, player));
  return (w?.retired || []).filter(r => r.season === w.season);
}

/** A man who retires in a story of the player's own: he's out of the game everywhere, and his C goes to somebody else. */
export function retireMan(player, id) {
  const w = worldFor(player);
  const m = w.men.find(x => x.id === id);
  if (!m) return;
  callsItACareer(w, { ...m, letter: 'C' });
  w.men = w.men.filter(x => x !== m);
  giveLetters(w, player);
  file(w);
}

/** A trade outside the summer: he's with this club from now on, or with another one in his league. */
export function moveMan(player, id, to = null) {
  const w = worldFor(player);
  w.men = w.men.map(m => {
    if (m.id !== id) return m;
    const now = to || { league: m.now.league, team: other(m.now.league, m.now.team) };
    // A junior who changes clubs stays with the new one next summer too.
    return { ...withLetter(m), now, ...(isAmateurLeague(now.league) ? { juniorLeague: now.league, juniorTeam: now.team } : {}) };
  });
  file(w);
}

const farmOf = (nhlTeam) => nhlTeams.find(t => t.id === nhlTeam)?.ahlId;

// ── For the man behind the bench (coach/roster) ─────────────────────────────

/** Everyone at a club, his own draft class included. */
export function menAt(player, league, team) {
  const w = worldFor(player);
  const mates = (player.peers || []).filter(p => !p.retired && p.season && clubNow(p.season).league === league && p.season.team === team);
  return [...mates.map(p => ({ ...p, id: peerWorldId(p), peerId: p.id })), ...rosterOf(w, league, team)];
}

/** People the world hasn't met yet, now with a club. Returns them with their ids in it. */
export function joinWorld(player, men, { league, team }) {
  const w = worldFor(player);
  const youth = isAmateurLeague(league);
  const made = men.map(m => ({ ...m, worldId: w.nextId++ }));
  w.men = [...w.men, ...made.map(m => ({
    id: m.worldId, bro: null, dad: null, name: m.name, nat: m.nat, pos: m.pos, age: m.age, ovr: m.ovr, peak: m.peak, peakAge: m.peakAge,
    scoutBias: youth && m.pos === 'G' ? GOALIE_LEAN : 0, juniorLeague: youth ? league : null, juniorTeam: youth ? team : null,
    pick: null, draftedBy: null, draftYear: null, season: null, nhl: 0, now: { league, team }
  }))];
  file(w);
  return made;
}

/** Everyone the NHL draft called this June, in order. */
export function calledThisJune(player) {
  const w = worldFor(player);
  return w.men.filter(m => m.pick && m.draftYear === yearOf(w)).sort((a, b) => a.pick - b.pick);
}

/** His club takes this man with its pick, and the man it had goes where he would have. */
export function swapPicks(player, id, pick) {
  const w = worldFor(player);
  const called = calledThisJune(player);
  const him = called.find(m => m.id === id); const had = called.find(m => m.pick === pick);
  if (!him || !had || him === had) return;
  // One who's turned pro already does it with the other club, or its farm team.
  const takes = (m, spot) => ({
    ...m, pick: spot.pick, draftedBy: spot.draftedBy,
    ...(nhlAndAhl.includes(m.now?.league) ? { now: { league: m.now.league, team: m.now.league === 'NHL' ? spot.draftedBy : farmOf(spot.draftedBy) } } : {})
  });
  w.men = w.men.map(m => (m === him ? takes(m, had) : m === had ? takes(m, him) : m));
  file(w);
}

/**
 * What a year with this coach did, between the season and the summer: his men
 * of 23 and under have a little more in them (lift), and the ones who've had
 * enough of him (out) are somebody else's.
 */
export function coachedYear({ next }, { league, team, lift, out }) {
  // The summer market reads this, so none of them signs straight back.
  next.wont = { league, team, out };
  next.men = next.men.map(m => {
    if (out.has(m.id)) return { ...m, now: { league, team: other(league, team) } };
    if (!lift || m.age > 23 || m.now?.team !== team || m.now.league !== league) return m;
    // A lift of 0.6 is a point for six men in ten.
    const grown = { ...m, peak: Math.min(99, m.peak + Math.floor(lift + Math.random())) };
    return { ...grown, ovr: ovrAt(grown) };
  });
}

/** Whoever ok says can be had, nearest to what a club is looking for: a find for makeMan (utils/roster). */
export function lookFor(player, ok) {
  const { men } = worldFor(player);
  return ({ pos, ovr, avoid }) => {
    const cost = (m) => Math.max(m.ovr - ovr, (ovr - m.ovr) * 2) + (avoid?.has(surnameOf(m.name)) ? 50 : 0);
    const best = topOf(men.filter(m => m.pos === pos && ok(m)), m => -cost(m));
    return best && { ...asFound(best), past: { ...asFound(best).past, from: best.now || juniorPlacement(best), season: best.season } };
  };
}

// A man of the world the way a room carries him.
const asFound = (m) => ({
  name: m.name, nat: m.nat, age: m.age, peak: m.peak, peakAge: m.peakAge,
  past: { worldId: m.id, pick: m.pick, draftedBy: m.draftedBy, draftYear: m.draftYear }
});

const rosters = new WeakMap();
const rosterOf = (w, league, team) => {
  if (!rosters.has(w.men)) {
    const by = new Map();
    for (const m of w.men) {
      const key = m.now ? `${m.now.league}:${m.now.team}` : '';
      if (by.has(key)) by.get(key).push(m); else by.set(key, [m]);
    }
    rosters.set(w.men, by);
  }
  // A club that's gone up or down since then has its men under its old league.
  const under = [league, ...countryProLeagues(LEAGUE_COUNTRY[league])].find(lg => rosters.get(w.men).has(`${lg}:${team}`));
  return under ? rosters.get(w.men).get(`${under}:${team}`) : [];
};
/**
 * The men he's shared a room with and doesn't any more, by their id in the
 * world. A coach's playing days are over, so for him that's everyone.
 */
export function oldTeammates(player) {
  const old = new Map();
  for (const r of Object.values(player.rooms || {})) for (const m of [...(r?.alumni || []), ...(r?.leftLastSummer || []), ...(player.coach ? r?.men || [] : [])]) {
    if (m.worldId && (m.gp || 0) > (old.get(m.worldId)?.gp || 0)) old.set(m.worldId, { gp: m.gp, trust: m.trust, name: m.name, with: { team: r.teamId, league: r.league } });
  }
  return old;
}

/**
 * Who's in a club's room (makeMan and advanceRoom in utils/roster ask): the
 * man at that position nearest to what the room is looking for, and first of
 * all somebody he's crossed paths with, an old teammate or a man from his own
 * draft picked near him.
 */
export function signer(player) {
  const w = worldFor(player);
  const rooms = Object.values(player.rooms || {});
  const taken = new Set([BROTHER_ID, ...rooms.flatMap(r => (r?.men || []).map(m => m.worldId))]);
  const old = oldTeammates(player);
  const nearHim = (m) => player.draftPick && m.draftYear === player.draftYear && Math.abs(m.pick - player.draftPick) <= 20;
  const find = ({ pos, ovr, league, teamId, avoid }) => {
    // Better than it asked for comes easier than worse.
    const cost = (m) => Math.max(m.ovr - ovr, (ovr - m.ovr) * 2) - (old.get(m.id)?.name === m.name ? 6 : nearHim(m) ? 4 : 0) + (avoid?.has(surnameOf(m.name)) ? 50 : 0);
    const best = topOf(rosterOf(w, league, teamId).filter(m => m.pos === pos && !taken.has(m.id)), m => -cost(m));
    if (!best) return null;
    taken.add(best.id);
    const us = old.get(best.id)?.name === best.name ? old.get(best.id) : null;
    const found = asFound(best);
    return us ? { ...found, past: { ...found.past, gp: us.gp, trust: Math.max(55, us.trust || 0), with: us.with } } : found;
  };
  // What became of a man in a room: whether he's still there, or finished, and
  // how good he'll get, which can change. Null for one the world doesn't know.
  find.fate = (m, league, teamId) => {
    if (!m.worldId || m.worldId >= w.nextId) return null;
    const him = w.men.find(x => x.id === m.worldId);
    if (him && him.name !== m.name) return null;
    return { here: him?.now?.team === teamId && clubNow(him.now).league === clubNow({ league, team: teamId }).league, done: !him, peak: him?.peak };
  };
  return find;
}
