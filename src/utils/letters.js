// WHO WEARS THE LETTERS, AT EVERY CLUB IN THE WORLD.
//
// A captain and two alternates each. A man keeps his letter for as long as he
// stays at the club, whatever is left of his game. When the captain goes, one
// of the alternates gets the C, and somebody else the A that comes free.
// Goalies don't wear one.
const TASTES = ['stars', 'veterans', 'room'];
/** Which way this club leans when it hands out the C (see captainMaterial in roster). */
export const captainTaste = (team) => TASTES[[...String(team || '')].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7) % 3];

// How much the locker room follows a man, 0 to 1. It's who he is, so it never changes, and it has nothing to do with how good he is.
const respect = (m) => ([...String(m.worldId ?? m.id)].reduce((h, ch) => Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0, 2166136261) >>> 8) % 1000 / 1000;

/**
 * The skaters of a club in the order it would give them a letter. It's somebody
 * who plays every night and has been around, and after that it's up to the club:
 * its best player, the one who has been there longest, or the one they follow.
 */
export function letterOrder(men, team) {
  const taste = captainTaste(team);
  const list = men.filter(m => m.pos !== 'G').sort((a, b) => b.ovr - a.ovr);
  const plays = new Set(list.slice(0, Math.ceil(list.length * 2 / 3)));
  const ready = (m) => plays.has(m) && m.age >= (taste === 'stars' ? 21 : 25);
  const worth = (m) => m.ovr + respect(m) * { stars: 4, veterans: 10, room: 30 }[taste] + (taste === 'veterans' ? (m.age + (m.years || 0)) * 1.5 : 0);
  return list.sort((a, b) => ready(b) - ready(a) || worth(b) - worth(a));
}

/**
 * men are { id, pos, age, ovr, letter, at }, with at the club he's with
 * ("NHL:MTL"), and letter only where he has kept it. his is the player's own
 * club, { at, letter }, which has one letter less to give. Returns a Map of id
 * to 'C' or 'A'.
 */
export function handOutLetters(men, his = null) {
  const clubs = new Map();
  for (const m of men) {
    if (!m.at || m.pos === 'G') continue;
    if (clubs.has(m.at)) clubs.get(m.at).push(m); else clubs.set(m.at, [m]);
  }
  const out = new Map();
  for (const [at, all] of clubs) {
    const list = letterOrder(all, at.split(':').pop());
    const mine = his?.at === at ? his.letter : null;
    const alternates = list.filter(m => m.letter === 'A');
    const c = mine === 'C' ? null : list.find(m => m.letter === 'C') || alternates[0] || list[0];
    if (c) out.set(c.id, 'C');
    [...new Set([...alternates, ...list])].filter(m => m !== c).slice(0, mine === 'A' ? 1 : 2).forEach(m => out.set(m.id, 'A'));
  }
  return out;
}
