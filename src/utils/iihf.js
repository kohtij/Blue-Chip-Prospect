// WHO PLAYS IN WHICH DIVISION, YEAR BY YEAR.
//
// The World Championship and the World Juniors each have their own ladder. It
// starts where the real one stands for 2027, and every spring somebody goes
// down and somebody comes up: two of each at the Worlds, one at the World
// Juniors, as the IIHF does it. The years he plays are written on him
// (player.iihf, by commitRun), and any other year is worked out from his name
// and the year, so it comes out the same every time it's asked for.
import { inIihfEvents, nationalities, RIVAL_NATIONS } from '../data/teams';
import { hash } from './peers';

export const TOP = 'Top Division', ONE_A = 'Division I-A', ONE_B = 'Division I-B';
export const DIVISIONS = [TOP, ONE_A, ONE_B];
const FIRST = 2027;
const START = {
  worlds: [
    ['SUI', 'CAN', 'USA', 'FIN', 'SWE', 'CZE', 'GER', 'SVK', 'LAT', 'DEN', 'NOR', 'AUT', 'SVN', 'HUN', 'KAZ', 'UKR'],
    ['ITA', 'GBR', 'FRA', 'POL', 'LTU', 'EST'],
    ['JPN', 'KOR', 'CHN', 'AUS', 'ROU', 'NED']
  ],
  wjc: [
    ['SWE', 'CZE', 'CAN', 'FIN', 'USA', 'SUI', 'LAT', 'SVK', 'GER', 'NOR'],
    ['AUT', 'DEN', 'HUN', 'KAZ', 'SVN', 'UKR'],
    ['FRA', 'ITA', 'GBR', 'POL', 'EST', 'LTU', 'JPN', 'KOR', 'CHN', 'AUS']
  ]
};
/** How many change places between the top two divisions. Below that it's one. */
const swaps = (cup, level) => (cup === 'worlds' && level === 0 ? 2 : 1);

const ALL = [...nationalities, ...RIVAL_NATIONS];
export const nationOf = (id) => ALL.find(n => n.id === id) || null;
/**
 * How good they are, on the scale of the ranking. The ranking rewards who has
 * been winning in May, when half the best Canadians and Americans are still in
 * the playoffs, so it seeds the draw and this decides the games.
 */
const POWER = { CAN: 1, USA: 3, FIN: 3.5, SWE: 4.5, SUI: 5.5, CZE: 6.5, GER: 8, SVK: 9 };
export const powerOf = (n) => POWER[n?.id] ?? n?.iihfRank ?? null;
const cupOf = (context) => (context === 'wjc' ? 'wjc' : 'worlds');

/** Who goes down out of the top two divisions and who comes up into them, [[down, up], [down, up]], when nobody says otherwise. */
function drawMoves(ladder, cup, luck, { skip = [] } = {}) {
  // The ranking, and enough luck that the last two in it don't always go.
  const form = (id) => (nationOf(id)?.iihfRank ?? 30) + (luck(id) - 0.5) * 7;
  const worst = (ids, n) => ids.filter(id => !skip.includes(id)).sort((a, b) => form(b) - form(a)).slice(0, n);
  const best = (ids, n) => ids.filter(id => !skip.includes(id)).sort((a, b) => form(a) - form(b)).slice(0, n);
  return [0, 1].map(level => [worst(ladder[level], swaps(cup, level)), best(ladder[level + 1], swaps(cup, level))]);
}
const apply = (ladder, moves) => {
  const next = ladder.map(ids => [...ids]);
  moves.forEach(([down, up], level) => {
    next[level] = [...next[level].filter(id => !down.includes(id)), ...up];
    next[level + 1] = [...next[level + 1].filter(id => !up.includes(id)), ...down];
  });
  return next;
};

/** The three divisions for this tournament in this year, as lists of ids. */
export function ladderFor(player, context, year) {
  const cup = cupOf(context);
  const written = player?.iihf?.[cup] || {};
  let ladder = START[cup];
  for (let y = FIRST; y < year; y++) {
    const luck = (id) => (hash(`${player?.name}${cup}${y}${id}`) % 1000) / 1000;
    ladder = apply(ladder, written[y] || drawMoves(ladder, cup, luck));
  }
  // Russia and Belarus are on no ladder, and a career from before 4.2 has only
  // his own country's division on it.
  const old = cup === 'wjc' ? player?.natDivU20 : player?.natDiv;
  const me = player?.nat, at = DIVISIONS.indexOf(old);
  if (old && !player?.iihf?.[cup] && at >= 0 && inIihfEvents(me) && !ladder[at].includes(me)) {
    ladder = ladder.map((ids, i) => (i === at ? [...ids, me] : ids.filter(id => id !== me)));
  }
  return ladder;
}

export function divisionOf(player, context, year) {
  const at = ladderFor(player, context, year).findIndex(ids => ids.includes(player?.nat));
  return DIVISIONS[at] || ONE_B;
}

/**
 * What a tournament he played did to the ladder. mine is 'up', 'down' or null
 * for his own country, beaten is who lost the game to stay up to him, and safe are countries that can't have gone down, because
 * they got out of his group.
 */
export function movesAfter(player, context, year, { mine = null, beaten = null, safe = [] } = {}) {
  const cup = cupOf(context), me = player.nat;
  const ladder = ladderFor(player, context, year);
  const at = ladder.findIndex(ids => ids.includes(me));
  const moves = drawMoves(ladder, cup, Math.random, { skip: [me, ...safe] });
  const goesDown = mine === 'down' ? me : ladder[at]?.includes(beaten) ? beaten : null;
  if (goesDown && at < 2) moves[at][0] = [goesDown, ...moves[at][0].filter(id => id !== goesDown)].slice(0, swaps(cup, at));
  if (mine === 'up' && at > 0) moves[at - 1][1] = [me, ...moves[at - 1][1]].slice(0, swaps(cup, at - 1));
  return moves;
}
