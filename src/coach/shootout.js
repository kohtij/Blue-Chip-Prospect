// THE SHOOTOUT.
//
// The coach names three of his six best shooters, in order. Each has his own
// chance, from what he's rated against the rest of the room and the kind of
// player he is, near the third of attempts that go in for real. Three rounds,
// then one at a time until somebody wins. What a man makes of it goes into his
// view of the coach, and so does being left on the bench.
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const here = (men) => men.filter(m => !m.gone);
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const HANDS = { Sniper: 7, Playmaker: 4, 'Power Forward': -2, 'Puck-Mover': 0, 'Two-Way': -1, Shutdown: -8 };

const GOAL = ['Beat him low on the glove side', 'Went to his backhand and lifted it in', 'Picked the corner, blocker side', 'Froze him and slid it between his pads', 'Waited until the goalie was down, then tucked it in'];
const MISS = ['Hit the post', 'Stopped by the left pad', 'Lost the puck on the last move', 'Shot it over the net', 'The glove got there first'];

// The same answer for the same man on the same night, so a reload changes nothing.
const roll = (id, seed) => {
  let h = 2166136261;
  for (const ch of `${id}:${seed}`) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return (h >>> 0) % 100;
};

/**
 * The six he can choose from, best chance first: { id, name, pos, ovr,
 * archetype, chance, mood }. mood is hot (scored on his last two, and his
 * chance has it in already), eager (he takes it badly if he's left out) or
 * first (he's never taken one, so scoring means more). bonus is the coach's
 * own help in bench calls.
 */
export function shootersOf(men = [], { seed = 0, bonus = 0 } = {}) {
  const skaters = here(men).filter(m => m.pos !== 'G');
  const mean = skaters.reduce((t, m) => t + m.ovr, 0) / (skaters.length || 1);
  const rated = skaters.map(m => {
    const hot = roll(m.id, seed) < 12;
    return { id: m.id, name: m.name, pos: m.pos, ovr: m.ovr, archetype: m.archetype, age: m.age, hot,
      chance: Math.round(clamp(26 + (m.ovr - mean) * 1.1 + (HANDS[m.archetype] || 0) + (hot ? 6 : 0) + bonus * 60, 12, 50)) };
  }).sort((a, b) => b.chance - a.chance || b.ovr - a.ovr).slice(0, 6);
  // One man who'd hate to watch, never one who's new to it, and at most one kid.
  const kid = rated.filter(m => m.age <= 21 && !m.hot).sort((a, b) => a.age - b.age || a.chance - b.chance)[0];
  const eager = rated.filter(m => m !== kid && !m.hot).sort((a, b) => roll(a.id, `${seed}e`) - roll(b.id, `${seed}e`))[0];
  return rated.map(m => ({ ...m, mood: m.hot ? 'hot' : m === eager ? 'eager' : m === kid ? 'first' : null }));
}

export const MOODS = {
  hot: { text: 'Scored on his last two', good: true },
  eager: { text: 'Hates sitting these out' },
  first: { text: 'Never taken one' }
};

/** How often the other club's shooters score: less on a goalie who's better than the room in front of him. */
export function againstUs(men = []) {
  const skaters = here(men).filter(m => m.pos !== 'G');
  const mean = skaters.reduce((t, m) => t + m.ovr, 0) / (skaters.length || 1);
  const goalie = Math.max(...here(men).filter(m => m.pos === 'G').map(m => m.ovr), 0) || mean;
  return clamp(35 - (goalie - mean) * 0.4, 27, 41) / 100;
}

/**
 * Plays it out. six from shootersOf, order the three ids, in order, theirs
 * from againstUs. Returns { won, us, them, shots, sat, text, effects }: a shot
 * is { id, name, scored, line, view }, scored null when it was over before his
 * turn, and sat is the man who took it badly.
 */
export function playShootout({ six, order, theirs, rand = Math.random }) {
  const first = order.map(id => six.find(m => m.id === id));
  const rest = six.filter(m => !order.includes(m.id));
  const shots = [];
  let us = 0, them = 0, round = 0, ours = true, over = false;
  while (!over) {
    round++;
    const m = round <= 3 ? first[round - 1] : rest[(round - 4) % rest.length];
    const scored = rand() * 100 < m.chance;
    us += scored;
    shots.push({ id: m.id, name: m.name, scored, line: pick(scored ? GOAL : MISS, rand), view: scored ? (m.mood === 'first' ? 6 : 3) : -1 });
    // You shoot first. It stops as soon as one side can't catch up.
    const left = Math.max(0, 3 - round);
    ours = true;
    over = round <= 3 && (us - them > left + 1 || them - us > left);
    if (over) break;
    ours = false;
    // Nobody shoots all night: the ninth round always settles it.
    them += round >= 9 ? !scored : rand() < theirs;
    over = Math.abs(us - them) > left;
  }
  const won = us > them;
  const last = shots.at(-1);
  if (won && last.scored) { last.line = 'Won it'; last.view += 1; }
  for (const m of first.slice(round)) shots.push({ id: m.id, name: m.name, scored: null, line: 'It was over before his turn', view: 0 });
  const eager = rest.find(m => m.mood === 'eager');
  // One who got his turn in the extra rounds has nothing to sulk about.
  const sat = eager && !shots.some(s => s.id === eager.id) ? { id: eager.id, name: eager.name, view: -3 } : null;
  const surname = last.name.split(' ').slice(1).join(' ') || last.name;
  const text = [
    round > 3 ? `It took ${['four', 'five', 'six', 'seven', 'eight', 'nine'][round - 4]} rounds.` : null,
    won ? (last.scored ? `${surname} got the goal that won it.` : 'Your goalie stopped the last one, and that was the game.')
      : ours ? 'Your last shot stayed out, and that was the game.' : 'They scored on the last one, and that was the game.'
  ].filter(Boolean).join(' ');
  const trust = Object.fromEntries([...shots.filter(s => s.view), ...(sat ? [sat] : [])].map(s => [s.id, s.view]));
  return { won, us, them, shots, sat, text, effects: { edge: won ? 1 : -1, trust } };
}
