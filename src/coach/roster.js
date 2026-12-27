// THE COACH'S ROSTER.
//
// A full lineup of twenty: four lines, three pairs and two goalies, the men
// the world has at his club (utils/world), so they were somewhere before he
// had them and go somewhere after. What the world doesn't know about them,
// what they think of him and who wears a letter, is kept here. The seven the
// stories are about are among them. Nobody picks a line: the engine's
// lineupOf follows the ratings.
import { ageBand, archetypeOf, floorOf, makeMan, ovrAt, peakFrom } from '../utils/roster';
import { coachedYear, joinWorld, lookFor, menAt, moveMan, oldTeammates, peerWorldId, playSeason, worldMan } from '../utils/world';
import { surnameOf } from '../data/names';
import { coachBonus, leaversOf, rosterStrength, teamRatings } from './engine';
import { clubRecord } from '../utils/leagueState';
import { getOpponentPool, nhlTeams } from '../data/teams';

const DEPTH = { C: 4, LW: 4, RW: 4, LD: 3, RD: 3, G: 2 };
const STEPS = (pos) => (pos === 'G' ? 2 : pos === 'LD' || pos === 'RD' ? 3 : 4);

const middleAge = (league) => {
  const band = ageBand(league);
  return Math.round((band.lo + band.hi) / 2 + (band.hi > 30 ? -2 : 0));
};

// The room's own pick: the C to the best senior skater, the two A's to the
// next two. The coach can name his own in the preseason (setLeaders).
export const naturalLeaders = (men) => {
  const skaters = men.filter(m => m.pos !== 'G' && !m.gone);
  const order = [...skaters].sort((a, b) => (b.age >= 25) - (a.age >= 25) || b.ovr - a.ovr);
  return { c: order[0]?.id || null, a: order.slice(1, 3).map(m => m.id) };
};

const giveTheC = (men) => {
  const { c, a } = naturalLeaders(men);
  return men.map(m => ({ ...m, captain: m.id === c, alt: a.includes(m.id) }));
};

const topUpAlts = (men) => {
  const have = men.filter(m => m.alt && !m.gone).map(m => m.id);
  if (have.length >= 2) return men;
  const next = [...men].filter(m => m.pos !== 'G' && !m.gone && !m.captain && !m.alt)
    .sort((a, b) => (b.age >= 25) - (a.age >= 25) || b.ovr - a.ovr).slice(0, 2 - have.length).map(m => m.id);
  return men.map(m => (next.includes(m.id) ? { ...m, alt: true } : m));
};

/**
 * The coach names his captain and two alternates. What it costs: a captain
 * stripped of the C loses a lot of trust in him and the room a little, a C
 * given to a man under 23 puts the veterans' noses out of joint, and each man
 * named gains some trust. Returns the men and the change to the room.
 */
export function setLeaders(men, { c, a = [] }) {
  const was = { c: men.find(m => m.captain)?.id || null, a: men.filter(m => m.alt).map(m => m.id) };
  let room = 0;
  const trustBy = {};
  const add = (id, d) => { if (id) trustBy[id] = (trustBy[id] || 0) + d; };
  if (c !== was.c) {
    add(was.c, -15); add(c, 10); room -= was.c ? 3 : 0;
    if ((men.find(m => m.id === c)?.age ?? 30) < 23) room -= 2;
  }
  for (const id of a) if (!was.a.includes(id) && id !== was.c) add(id, 5);
  for (const id of was.a) if (!a.includes(id) && id !== c) add(id, -5);
  const out = men.map(m => ({
    ...m, captain: m.id === c, alt: a.includes(m.id),
    ...(trustBy[m.id] ? { trust: Math.max(0, Math.min(100, (m.trust ?? 50) + trustBy[m.id])) } : {})
  }));
  return { men: out, room };
}

// A man of the world as the coach's list carries him: what the coach knows
// about him (was), and who he is this year.
const manOf = (m, was, old) => ({
  id: `w${m.id}`, archetype: archetypeOf(m.pos, m.id), trust: old ? Math.max(55, old.trust || 0) : 50, years: 0, gp: old?.gp || 0,
  captain: false, alt: false, ...(old ? { with: old.with } : {}), ...was,
  worldId: m.id, peerId: m.peerId || null, name: m.name, nat: m.nat, pos: m.pos, age: m.age, ovr: m.ovr, peak: m.peak, peakAge: m.peakAge,
  pick: m.pick || null, draftedBy: m.draftedBy || null, draftYear: m.draftYear || null, gripe: null, gone: false
});
const isFamily = (a, b) => a.bro === b.id || b.bro === a.id;

/**
 * The club's twenty for a season: everyone the summer left it (utils/market),
 * with what the coach knows about the ones he's had before. was is his last
 * room, at this club or the one he's come from. sure are the kids he brought
 * in, who make the team. Two men with the same surname are hard to tell apart
 * when he's handing out letters, so unless they're brothers one of them is
 * swapped for a man like him at another club, and so is a place left empty.
 */
export function clubRoster(player, { league, team, was = [], sure = [] }) {
  const old = oldTeammates(player);
  const known = new Map(was.filter(m => m.worldId).map(m => [m.worldId, m]));
  const first = (m) => (m.peerId ? 2 : sure.includes(m.id) ? 1 : 0);
  const all = menAt(player, league, team).sort((a, b) => first(b) - first(a) || b.ovr - a.ovr);
  const crew = Object.entries(DEPTH).flatMap(([pos, n]) => all.filter(m => m.pos === pos).slice(0, n)).sort((a, b) => first(b) - first(a));
  const sign = (pos, ovr, drop = null) => {
    const avoid = new Set(crew.map(m => surnameOf(m.name)));
    const f = lookFor(player, m => m.now?.league === league && m.now.team !== team)({ pos, ovr, avoid });
    if (!f) return drop;
    moveMan(player, f.past.worldId, { league, team });
    if (drop) moveMan(player, drop.id, f.past.from);
    return worldMan(player, f.past.worldId);
  };
  crew.forEach((m, i) => {
    if (crew.slice(0, i).some(x => surnameOf(x.name) === surnameOf(m.name) && !isFamily(x, m)) && !m.peerId) crew[i] = sign(m.pos, m.ovr, m);
  });
  for (const [pos, n] of Object.entries(DEPTH)) {
    for (let have = crew.filter(m => m.pos === pos); have.length < n; have = crew.filter(m => m.pos === pos)) {
      const m = sign(pos, Math.min(...have.map(x => x.ovr), floorOf(league) + 6));
      if (!m) break;
      crew.push(m);
    }
  }
  const men = crew.map(m => manOf(m, known.get(m.id)?.name === m.name ? known.get(m.id) : null, old.get(m.id)?.name === m.name ? old.get(m.id) : null));
  // The C stays with him, and an A who left is replaced by the room's next pick.
  return men.some(m => m.captain) ? topUpAlts(men) : giveTheC(men);
}

const inWorld = (player, m) => (m.peerId ? (player.peers || []).some(p => p.id === m.peerId && !p.retired) : !!worldMan(player, m.worldId, m.name));

/**
 * The room of a coach saved before the world knew his men, or whose world was
 * lost: they join it, and the men it had in their places go elsewhere.
 */
export function settleRoom(player, men, { league, team }) {
  const lost = men.filter(m => !m.gone && !inWorld(player, m));
  if (!lost.length) return men;
  const joined = new Map(joinWorld(player, lost, { league, team }).map(m => [m.id, { ...m, peerId: null }]));
  const out = men.map(m => joined.get(m.id) || m);
  const mine = new Set(out.map(m => m.worldId));
  for (const [pos, n] of Object.entries(DEPTH)) {
    const need = Math.max(0, n - out.filter(m => m.pos === pos && !m.gone).length);
    menAt(player, league, team).filter(m => m.pos === pos && !m.peerId && !mine.has(m.id)).sort((a, b) => b.ovr - a.ovr).slice(need).forEach(m => moveMan(player, m.id));
  }
  return out;
}

/**
 * His room for the season: who the summer left at the club, and the kids he
 * brought in. before is what the club's players added up to without them, on
 * rosterStrength's scale. left are the men who've gone since last season,
 * leftUnhappy the ones who asked to, and draftee a kid he backed who has made it.
 */
export function roomForSeason(player, coach, { league, team, year }) {
  const at = { league, team };
  const club = `${league}:${team}`;
  const stayed = coach.job.seasons > 0 && !!coach.men?.length;
  const was = stayed ? coach.men : (coach.men || []).map(m => ({ ...m, captain: false, alt: false }));
  const unhappy = leaversOf(was);
  let last = was;
  if (stayed && !was.some(m => inWorld(player, m))) {
    // Saved in the summer, before the world knew them: they're a year older.
    last = settleRoom(player, was.filter(m => !m.gone && !unhappy.includes(m.id)).map(m => ({ ...m, age: m.age + 1, ovr: ovrAt({ ...m, age: m.age + 1 }) }))
      .filter(m => m.age <= ageBand(league).hi && m.ovr >= floorOf(league)), at);
  }
  const before = rosterStrength(menAt(player, league, team).map(m => ({ ...m, trust: 50 })), league).raw;
  const mine = (coach.prospects || []).filter(p => p.club === club);
  const kids = mine.map(p => {
    const man = { ...p.man, trust: p.backed ? 62 : 50 };
    const known = worldMan(player, man.worldId, man.name);
    if (p.arrives == null || p.arrives > year) return man;
    if (known) { moveMan(player, known.id, at); return man; }
    const age = man.age + year - p.drafted;
    return joinWorld(player, [{ ...man, age, ovr: ovrAt({ ...man, age }) }], at)[0];
  });
  const sure = kids.filter((_, i) => mine[i].arrives != null && mine[i].arrives <= year).map(m => m.worldId);
  const men = clubRoster(player, { ...at, was: [...kids, ...last], sure });
  const has = (list, m) => list.some(x => x.id === m.id);
  const gone = stayed ? was.filter(m => !m.gone && !has(men, m)) : [];
  const made = mine.map((p, i) => men.some(m => kids[i].worldId && m.worldId === kids[i].worldId));
  return {
    men, menClub: club, before,
    // An NHL pick is his to follow until he makes it, or it's clear he won't.
    prospects: mine.filter((p, i) => !made[i] && (p.arrives == null ? year - p.drafted < 8 : p.arrives > year)),
    left: gone.map(({ name, pos, age, ovr }) => ({ name, pos, age, ovr })), leftUnhappy: gone.filter(m => unhappy.includes(m.id)),
    draftee: men.find(m => mine.some((p, i) => p.backed && made[i] && m.worldId === kids[i].worldId))
  };
}

/**
 * The season is over: the world plays its own (playSeason, for nextSummer),
 * and what he did for his men goes with them. dev is his Development with his
 * staff's: a man of 23 or under gets a little more ceiling each summer under a
 * coach above 50, a point on average at 75 and two at 100.
 */
export function endCoachedYear(player, coach, { league, team, dev, peers }) {
  const men = settleRoom(player, coach.men || [], { league, team });
  const unhappy = leaversOf(men);
  const out = new Set(men.filter(m => m.gone || unhappy.includes(m.id)).map(m => m.worldId));
  const played = playSeason(player);
  coachedYear(played, { league, team, lift: Math.max(0, (dev - 50) / 25), out });
  const others = getOpponentPool(league).filter(t => t.id !== team);
  return {
    men, played,
    peers: (peers || []).map(p => {
      if (!out.has(peerWorldId(p)) || p.season?.team !== team) return p;
      const to = others[Math.floor(Math.random() * others.length)].id;
      return { ...p, team: to, season: { ...p.season, team: to } };
    })
  };
}

const POS_WORD = { C: 'centre', LW: 'winger', RW: 'winger', LD: 'defenceman', RD: 'defenceman' };
const surnames = (men, but) => new Set(men.filter(m => m !== but).map(m => surnameOf(m.name)));

// One man for another, here and in the world.
function trade(player, men, out, made, { league, team, trust }) {
  const { from, ...man } = made;
  delete man.season;
  moveMan(player, man.worldId, { league, team });
  moveMan(player, out.worldId, from);
  const came = { ...man, id: `w${man.worldId}`, trust };
  return { men: men.map(m => (m.id === out.id ? came : m)), out, in: came, pos: POS_WORD[out.pos] };
}

/**
 * A deal the GM makes at the deadline without asking the coach. A club in
 * the race adds a veteran for one of its kids; one out of it moves a veteran
 * on for a younger man. Never the captain, a goalie, a classmate of his, or a
 * man the season's stories are about (keep), and never the best of the kids.
 */
export function deadlineDeal(player, men, { league, team, strength, buyer, keep = [] }) {
  const band = ageBand(league);
  const pool = men.filter(m => !m.gone && !m.captain && m.pos !== 'G' && m.worldId && !m.peerId && !keep.includes(m.id)).sort((a, b) => a.ovr - b.ovr);
  const out = buyer
    ? pool.slice(0, Math.ceil(pool.length / 2)).sort((a, b) => a.age - b.age)[0]
    : pool.filter(m => m.age >= 28).sort((a, b) => b.age - a.age)[0];
  if (!out) return null;
  const age = buyer ? Math.min(band.hi, middleAge(league) + 5) : band.fresh();
  const made = makeMan(0, {
    pos: out.pos, strength, slot: buyer ? 1 : STEPS(out.pos) - 1, size: STEPS(out.pos), league, age, avoid: surnames(men, out),
    find: lookFor(player, m => m.now?.league === league && m.now.team !== team && (buyer ? m.age >= Math.min(band.hi - 1, age - 2) : m.age <= age + 2))
  });
  return made.worldId ? trade(player, men, out, made, { league, team, trust: 50 }) : null;
}

/**
 * A kid called up from the farm when he asks the GM: an NHL club's own AHL
 * team's best, or somebody a little better than what he has from an ECHL club
 * for an AHL one. He takes the place of the weakest man at his position,
 * wherever that helps most. Null if nobody would.
 */
export function callUpKid(player, men, { league, team }) {
  const farm = league === 'NHL' ? nhlTeams.find(t => t.id === team)?.ahlId : null;
  let best = null;
  for (const pos of Object.keys(POS_WORD)) {
    const out = men.filter(m => m.pos === pos && !m.gone && !m.captain && !m.peerId).sort((a, b) => a.ovr - b.ovr)[0];
    if (!out) continue;
    const find = lookFor(player, m => m.age <= 25 && m.ovr > out.ovr && (farm ? m.now?.league === 'AHL' && m.now.team === farm : m.now?.league === 'ECHL'));
    const kid = find({ pos, ovr: farm ? 99 : out.ovr + 3, avoid: surnames(men, out) });
    if (kid && (!best || ovrAt(kid) - out.ovr > best.gain)) best = { out, kid, gain: ovrAt(kid) - out.ovr };
  }
  if (!best) return null;
  const made = makeMan(0, { pos: best.out.pos, strength: 0.5, slot: 0, size: 1, league, find: () => best.kid });
  return trade(player, men, best.out, made, { league, team, trust: 62 });
}

/** A graduate of his own academy, new to the world, in the place of the weakest skater. */
export function academyKid(player, men, { league, team, strength }) {
  const out = men.filter(m => !m.gone && !m.captain && !m.peerId && m.pos !== 'G').sort((a, b) => a.ovr - b.ovr)[0];
  if (!out) return null;
  const man = makeMan(0, { pos: out.pos, strength: strength + 0.05, slot: STEPS(out.pos) - 1, size: STEPS(out.pos), league, age: ageBand(league).fresh(), avoid: surnames(men, out) });
  // Always a little better than the man he replaces.
  if (man.ovr <= out.ovr) { man.peak = Math.min(99, peakFrom(out.ovr + 2, man.age, man.peakAge)); man.ovr = ovrAt(man); }
  const [kid] = joinWorld(player, [man], { league, team });
  if (out.worldId) moveMan(player, out.worldId);
  const came = { ...kid, id: `w${kid.worldId}`, trust: 62 };
  return { men: men.map(m => (m.id === out.id ? came : m)), out, in: came };
}

/** How good his team is, as the strip and the roster page show it: the season's own numbers once it's on, with what he adds. Null without a club. */
export function teamNow(player) {
  const { coach } = player, s = coach.season;
  const job = coach.review?.fired && ['offers', 'tv'].includes(coach.phase) ? null : coach.job;
  const ratings = s?.ratings || (job && (coach.men?.length ? rosterStrength(coach.men, job.league, coach.level) : teamRatings(clubRecord(player.leagueState, job.team, job.league).p, job.team)));
  return ratings ? { ...ratings, team: Math.round(ratings.team + (s?.sim ? Math.round(coachBonus(coach) * 500) / 10 : 0)) } : null;
}
