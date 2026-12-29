// THE NUMBER ON HIS BACK.
//
// He keeps it from club to club until one of them has it in the rafters or a
// teammate already wears it, and once in a career somebody new may ask for
// his. player.number is what he wears now; player.numbers keeps what he wore
// at a club, for the banner at the end, wherever that's different.
import { retiredFor } from '../data/retiredNumbers';
import { isAmateurLeague } from '../data/teams';
import { clubKey } from './clubs';
import { hash } from './peers';
import { roomFor } from './roster';

const TOP = 98;

/** The number he wore at a club. */
export const numberAt = (player, team, league) => player.numbers?.[clubKey(team, league)] ?? player.number;

/** The player with a new number at the club he's at. The clubs he's been at keep the old one. */
export function withNumber(player, number) {
  const numbers = { ...player.numbers };
  (player.seasonHistory || []).forEach(s => {
    [s, ...(s.stints || [])].forEach(c => { if (c.team) numbers[clubKey(c.team, c.league || s.league)] ??= player.number; });
  });
  numbers[clubKey(player.team, player.league)] = number;
  return { ...player, number, numbers };
}

/** The nearest number to this one a club hasn't retired. */
export function freeNumber(number, team, league, not = []) {
  for (let d = 0; d < TOP; d++) for (const n of [number + d, number - d]) {
    if (n >= 1 && n <= TOP && !not.includes(n) && !retiredFor(n, team, league)) return n;
  }
  return number;
}

/** Three numbers like his old one that he can wear here: [{ n, why }]. */
export function numbersLike(old, team, league, not = []) {
  const ones = old < 10;
  const ideas = ones
    ? [[old * 11, `Your ${old}, Doubled`], [10 + old, `Your ${old}, With a 1 in Front`], [old * 10, `Your ${old}, With a 0 Behind`], [20 + old, `Your ${old}, With a 2 in Front`], [70 + old, `Your ${old}, With a 7 in Front`]]
    : [[Number([...String(old)].reverse().join('')), `Your ${old}, Turned Around`], [old % 10, `The ${old % 10} in Your ${old}`], [Math.floor(old / 10), `The ${Math.floor(old / 10)} in Your ${old}`], [old + 1, 'One Higher'], [old - 1, 'One Lower'], [(old + 10) % 99, 'Ten Higher']];
  const seen = new Set([old, ...not]);
  const out = [];
  for (const [n, why] of ideas) {
    if (n < 1 || n > TOP || seen.has(n) || retiredFor(n, team, league)) continue;
    seen.add(n); out.push({ n, why });
    if (out.length === 3) break;
  }
  return out;
}

const pick = (list, seed) => list[hash(seed) % list.length];

/**
 * What stands in the way of his number, if anything:
 * retired ({ by }), taken ({ man }), or a newcomer who wants it ({ man }).
 */
export function numberIssue(player) {
  const { number, team, league, seasonHistory: past = [] } = player;
  if (!number || !team) return null;
  const key = clubKey(team, league);
  const here = past.filter(s => s.team === team && s.league === league).length;
  const isNew = player.numbers?.[key] == null && !here;
  const by = isNew && retiredFor(number, team, league);
  if (by) return { kind: 'retired', by };
  // A junior or a student gets what's free: the haggling is for professionals.
  if (!past.length || isAmateurLeague(league)) return null;
  const men = (roomFor(player.rooms, team, league)?.men || []).filter(m => m.name);
  const farm = ['AHL', 'ECHL', 'SPHL'].includes(league);
  if (isNew) {
    const vets = men.filter(m => m.age >= 25);
    if (!farm && vets.length && hash(`${player.name}${key}number`) % 100 < 22) return { kind: 'taken', man: pick(vets, key + player.name) };
    return null;
  }
  if (player.numberAsked || farm || here < 2 || !men.length || hash(`${player.name}${past.length}ask`) % 100 >= 7) return null;
  // Somebody who came this summer.
  const vets = men.filter(m => m.age >= 27 && !m.years);
  return vets.length ? { kind: 'asked', man: pick(vets, `${past.length}${player.name}`) } : null;
}
