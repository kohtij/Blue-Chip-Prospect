// THE COACH'S ROSTER.
//
// A full lineup of twenty: four lines, three pairs and two goalies, made from
// the same men the player career's rooms are made of (utils/roster), so they
// have names, ages and ratings that grow and fade the same way. The seven
// the stories are about are among them. Nobody picks a line: the engine's
// lineupOf follows the ratings.
import { advanceRoom, ageBand, makeMan, nameForRoom, ovrAt } from '../utils/roster';
import { surnameOf } from '../data/names';
import { gaussianNoise } from '../utils/production';
import { leaversOf, lineupOf, rosterStrength } from './engine';

// Line by line, so the order of the list is roughly the order of the lineup.
const PLAN = [
  ['C', 0], ['LW', 0], ['RW', 0], ['LD', 0], ['RD', 0], ['G', 0],
  ['C', 1], ['LW', 1], ['RW', 1], ['LD', 1], ['RD', 1], ['G', 1],
  ['C', 2], ['LW', 2], ['RW', 2], ['LD', 2], ['RD', 2],
  ['C', 3], ['LW', 3], ['RW', 3]
];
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

// Two men with the same surname in one room are hard to tell apart when he's
// handing out letters, so a newcomer who shares one gets a new name.
function uniqueNames(men, league, known = [], reserved = []) {
  // The men he already knows keep their names, and nobody takes a drafted kid's (reserved).
  const taken = new Set(men.filter(m => known.includes(m.id)).concat(reserved).map(m => surnameOf(m.name)));
  return men.map((m) => {
    if (known.includes(m.id)) return m;
    const out = taken.has(surnameOf(m.name)) ? { ...m, ...nameForRoom(league, taken) } : m;
    taken.add(surnameOf(out.name));
    return out;
  });
}

/** A club's roster the first time he walks in, drawn at its strength. */
export function makeRoster({ league, strength }) {
  const band = ageBand(league);
  const mid = middleAge(league);
  const men = PLAN.map(([pos, line], i) => makeMan(`c${i}`, {
    pos, strength, slot: line, size: STEPS(pos), league,
    age: Math.max(band.lo, Math.min(band.hi, Math.round(mid + gaussianNoise() * band.spread)))
  }));
  return { men: giveTheC(uniqueNames(men, league)), seed: PLAN.length };
}

/** Fills any position short of its depth with a young man at the bottom of the lineup. */
export function refillRoster(men, { league, strength, seed }) {
  const band = ageBand(league);
  const out = [...men];
  let next = seed;
  for (const [pos, need] of Object.entries(DEPTH)) {
    let have = out.filter(m => m.pos === pos && !m.gone).length;
    while (have < need) {
      next += 1;
      out.push(makeMan(`c${next}`, { pos, strength, slot: STEPS(pos) - 1, size: STEPS(pos), league, age: band.fresh() }));
      have += 1;
    }
  }
  return { men: out, seed: next };
}

/**
 * The club stays as good as the world says it is. Men who leave are replaced
 * from below, so a pro roster left alone slides, and a junior one whose kids
 * all grow up gets too good. Up to three times a summer, the weakest man in
 * the lineup makes way for a signing, or the best one moves on to a bigger
 * club and a kid comes up in his place.
 */
function signings(men, { league, strength, seed }) {
  const band = ageBand(league);
  let out = men;
  let next = seed;
  const moved = [];
  for (let k = 0; k < 3; k++) {
    const p = rosterStrength(out, league).p;
    const short = p < strength - 0.01;
    if (!short && p <= strength + 0.03) break;
    const lineup = lineupOf(out);
    // A backup goalie doesn't change how strong the team is.
    const counts = out.filter(m => !m.gone && !m.captain && lineup[m.id] && !(m.pos === 'G' && lineup[m.id].line > 0)).sort((a, b) => a.ovr - b.ovr);
    const out1 = short ? counts[0] : counts.at(-1);
    if (!out1) break;
    next += 1;
    const man = short
      ? makeMan(`c${next}`, { pos: out1.pos, strength, slot: out1.pos === 'G' ? 0 : 1, size: STEPS(out1.pos), league, age: middleAge(league) })
      : makeMan(`c${next}`, { pos: out1.pos, strength, slot: STEPS(out1.pos) - 1, size: STEPS(out1.pos), league, age: band.fresh() });
    out = out.map(m => (m.id === out1.id ? man : m));
    moved.push(out1.name);
  }
  return { men: out, seed: next, moved };
}

/**
 * A summer at the club: everyone a year older and some moved on (advanceRoom),
 * the men who gave up on him gone at their own request, a drafted kid who's
 * ready arriving, and the holes filled from below.
 */
export function summerRoster({ men, seed, league, strength, prospects = [], year, dev = 50 }) {
  const unhappy = leaversOf(men);
  const keep = men.filter(m => !m.gone && !unhappy.includes(m.id));
  const aged = advanceRoom({ men: keep, seed }, { strength, league });
  // His Development: each summer a man of 23 or under gets a little more
  // ceiling under a coach above 50 (a point at 65, two at 95).
  const lift = Math.max(0, Math.round((dev - 50) / 30));
  const r = !lift ? aged : { ...aged, men: aged.men.map(m => {
    if (m.age > 23 || m.gone) return m;
    const grown = { ...m, peak: Math.min(99, m.peak + lift) };
    return { ...grown, ovr: ovrAt(grown) };
  }) };
  const ready = prospects.filter(p => p.arrives <= year);
  const arrivals = ready.map(p => {
    const grown = { ...p.man, age: p.man.age + (year - p.drafted) };
    return { ...grown, ovr: ovrAt(grown), trust: p.backed ? 62 : 50 };
  });
  const filled = refillRoster([...r.men, ...arrivals], { league, strength, seed: r.seed });
  const signed = signings(filled.men, { league, strength, seed: filled.seed });
  const fresh = uniqueNames(signed.men.map(m => (m.gripe ? { ...m, gripe: null } : m)), league, [...men, ...arrivals].map(m => m.id), prospects.map(p => p.man));
  return {
    // The C stays where advanceRoom left it, and goes to the best senior man if nobody has it.
    // The C stays with him; an A who left is replaced by the room's next pick.
    men: fresh.some(m => m.captain && !m.gone) ? topUpAlts(fresh) : giveTheC(fresh),
    seed: signed.seed,
    left: [...(r.leftLastSummer || []).map(m => m.name), ...men.filter(m => unhappy.includes(m.id)).map(m => m.name), ...signed.moved],
    leftUnhappy: men.filter(m => unhappy.includes(m.id)),
    arrivals,
    prospects: prospects.filter(p => p.arrives > year)
  };
}

const POS_WORD = { C: 'centre', LW: 'winger', RW: 'winger', LD: 'defenceman', RD: 'defenceman' };

/**
 * A deal the GM makes at the deadline without asking the coach. A club in
 * the race adds a veteran for one of its kids; one out of it moves a veteran
 * on for a younger man. Never the captain, a goalie, or a man the season's
 * stories are about (keep).
 */
export function deadlineDeal(men, { league, strength, seed, buyer, keep = [] }) {
  const band = ageBand(league);
  const pool = men.filter(m => !m.gone && !m.captain && m.pos !== 'G' && !keep.includes(m.id));
  const out1 = buyer
    ? [...pool].sort((a, b) => a.age - b.age)[0]
    : [...pool].filter(m => m.age >= 28).sort((a, b) => b.age - a.age)[0];
  if (!out1) return null;
  const man = {
    ...makeMan(`c${seed + 1}`, {
      pos: out1.pos, strength, slot: buyer ? 1 : STEPS(out1.pos) - 1, size: STEPS(out1.pos), league,
      age: buyer ? Math.min(band.hi, middleAge(league) + 5) : band.fresh()
    }),
    trust: 50
  };
  const next = uniqueNames(men.map(m => (m.id === out1.id ? man : m)), league, men.filter(m => m.id !== out1.id).map(m => m.id));
  const added = next.find(m => m.id === man.id);
  return { men: next, seed: seed + 1, out: out1, in: added, pos: POS_WORD[out1.pos] };
}

/**
 * A kid called up from the farm when he asks the GM: he takes the place of
 * the weakest skater, and he's a little better than him already.
 */
export function callUpKid(men, { league, strength, seed }) {
  const out1 = men.filter(m => !m.gone && !m.captain && m.pos !== 'G').sort((a, b) => a.ovr - b.ovr)[0];
  if (!out1) return null;
  const man = {
    ...makeMan(`k${seed + 1}`, { pos: out1.pos, strength: strength + 0.05, slot: STEPS(out1.pos) - 1, size: STEPS(out1.pos), league, age: ageBand(league).fresh() }),
    trust: 62
  };
  if (man.ovr <= out1.ovr) { man.ovr = out1.ovr + 2; man.peak = Math.max(man.peak || 0, man.ovr + 6); }
  const next = uniqueNames(men.map(m => (m.id === out1.id ? man : m)), league, men.filter(m => m.id !== out1.id).map(m => m.id));
  return { men: next, seed: seed + 1, out: out1, in: next.find(m => m.id === man.id) };
}
