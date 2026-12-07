// THE COACH'S ROSTER.
//
// A full lineup of twenty: four lines, three pairs and two goalies, made from
// the same men the player career's rooms are made of (utils/roster), so they
// have names, ages and ratings that grow and fade the same way. The seven
// the stories are about are among them. Nobody picks a line: the engine's
// lineupOf follows the ratings.
import { advanceRoom, ageBand, makeMan, ovrAt } from '../utils/roster';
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

const giveTheC = (men) => {
  const skaters = men.filter(m => m.pos !== 'G' && !m.gone);
  const senior = skaters.filter(m => m.age >= 25);
  const cap = [...(senior.length ? senior : skaters)].sort((a, b) => b.ovr - a.ovr)[0];
  return men.map(m => ({ ...m, captain: !!cap && m.id === cap.id }));
};

// Two men with the same name in one room would be confusing, and rare in real
// life, so a newcomer who shares a name gets a new one from the same draw.
function uniqueNames(men, league, known = []) {
  // The men he already knows keep their names.
  const taken = new Set(men.filter(m => known.includes(m.id)).map(m => m.name));
  return men.map((m, i) => {
    if (known.includes(m.id)) return m;
    let out = m;
    for (let k = 0; k < 10 && taken.has(out.name); k++) {
      const fresh = makeMan(`n${i}${k}`, { pos: m.pos, strength: 0.5, slot: 0, size: 4, league });
      out = { ...m, name: fresh.name, nat: fresh.nat };
    }
    taken.add(out.name);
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
export function summerRoster({ men, seed, league, strength, prospects = [], year }) {
  const unhappy = leaversOf(men);
  const keep = men.filter(m => !m.gone && !unhappy.includes(m.id));
  const r = advanceRoom({ men: keep, seed }, { strength, league });
  const ready = prospects.filter(p => p.arrives <= year);
  const arrivals = ready.map(p => {
    const grown = { ...p.man, age: p.man.age + (year - p.drafted) };
    return { ...grown, ovr: ovrAt(grown), trust: p.backed ? 62 : 50 };
  });
  const filled = refillRoster([...r.men, ...arrivals], { league, strength, seed: r.seed });
  const signed = signings(filled.men, { league, strength, seed: filled.seed });
  const fresh = uniqueNames(signed.men.map(m => (m.gripe ? { ...m, gripe: null } : m)), league, men.map(m => m.id));
  return {
    // The C stays where advanceRoom left it, and goes to the best senior man if nobody has it.
    men: fresh.some(m => m.captain && !m.gone) ? fresh : giveTheC(fresh),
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
