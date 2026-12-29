// WHO WEARS THE LETTERS, AT EVERY CLUB IN THE WORLD.
//
// A captain and two alternates each. A man keeps his letter for as long as he
// stays at the club. When the captain goes, one of the alternates gets the C,
// and the best man old enough gets the A that comes free. Goalies don't wear one.
const senior = (a, b) => (b.age >= 25) - (a.age >= 25) || b.ovr - a.ovr;

/**
 * men are { id, pos, age, ovr, letter, at }, with at the club he's with, and
 * letter only where he has kept it. his is the player's own club, { at, letter },
 * which has one letter less to give. Returns a Map of id to 'C' or 'A'.
 */
export function handOutLetters(men, his = null) {
  const clubs = new Map();
  for (const m of men) {
    if (!m.at || m.pos === 'G') continue;
    if (clubs.has(m.at)) clubs.get(m.at).push(m); else clubs.set(m.at, [m]);
  }
  const out = new Map();
  for (const [at, list] of clubs) {
    list.sort(senior);
    const mine = his?.at === at ? his.letter : null;
    const alternates = list.filter(m => m.letter === 'A');
    const c = mine === 'C' ? null : list.find(m => m.letter === 'C') || alternates[0] || list[0];
    if (c) out.set(c.id, 'C');
    [...new Set([...alternates, ...list])].filter(m => m !== c).slice(0, mine === 'A' ? 1 : 2).forEach(m => out.set(m.id, 'A'));
  }
  return out;
}
