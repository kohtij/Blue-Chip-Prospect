// THE COACH'S PLAYOFF BRACKET.
//
// The same draw as the player's (utils/playoffBracket): conferences,
// divisions and the NHL's wild cards, play-in byes where a league has them.
// It's kept as club ids on the season (playoffs.draw), with the winners of
// each round filled in as the rounds are played, so his opponent is always
// the club that came through the other side of his part of the bracket, and
// every other series is played out on the clubs' strengths.
import { bracketFormat, seedBracket } from '../utils/playoffBracket.js';
import { getOpponentPool, getTeamData } from '../data/teams.js';

/**
 * The draw off the final table (ids, best first). null when he isn't in it,
 * or the league has no bracket the game can draw. Seeds and labels are kept
 * per club for the screens.
 */
function seedAll(league, tableIds) {
  const fmt = bracketFormat(league);
  if (!fmt.spots || !fmt.rounds.length) return null;
  const pool = getOpponentPool(league) || [];
  const order = tableIds.map(id => pool.find(t => t.id === id) || { id });
  // Seeded as the table stands, nobody forced in.
  return seedBracket({ ...fmt, order, teamId: null, playerTeam: null });
}

/** The clubs in playoff places as the table stands, or null for a league the game can't draw. */
export function fieldOf(league, tableIds) {
  const seeding = seedAll(league, tableIds);
  if (!seeding) return null;
  return [...seeding.firstRound.flat(), ...(seeding.byeRound || []).flatMap(s => [s.team1, s.team2])].map(t => t?.id).filter(id => id && id !== 'TBD');
}

export function drawBracket(league, tableIds, team) {
  const seeding = seedAll(league, tableIds);
  if (!seeding) return null;
  const seeds = {};
  const note = (t) => { if (t?.id && t.id !== 'TBD') seeds[t.id] = { seed: t.seed, label: t.seedLabel || null }; };
  seeding.firstRound.forEach(([a, b]) => { note(a); note(b); });
  (seeding.byeRound || []).forEach(slot => { note(slot.team1); note(slot.team2); });
  if (!seeds[team]) return null;
  return {
    r0: seeding.firstRound.map(([a, b]) => [a.id, b.id]),
    bye: seeding.byeRound ? seeding.byeRound.map(s => ({ t1: s.team1.id, t2: s.feed != null ? null : s.team2.id, feed: s.feed ?? null })) : null,
    seeds,
    won: {}
  };
}

/** The series of round r, as pairs of ids, from the draw and the rounds before it. */
export function pairsFor(draw, r) {
  if (r === 0) return draw.r0;
  if (r === 1 && draw.bye) return draw.bye.map(s => [s.t1, s.feed != null ? draw.won[0]?.[s.feed] : s.t2]);
  const prev = draw.won[r - 1] || [];
  return Array.from({ length: Math.floor(prev.length / 2) }, (_, k) => [prev[2 * k], prev[2 * k + 1]]);
}

/** Where he starts: the round after the play-in if he had a bye. */
export const startRound = (draw, team) => (draw.bye && draw.bye.some(s => s.t1 === team || s.t2 === team) ? 1 : 0);

/** His opponent in round r, or null if he isn't in it. */
export function opponentIn(draw, r, team) {
  const pair = pairsFor(draw, r).find(p => p.includes(team));
  return pair ? pair.find(id => id !== team) || null : null;
}

// One series off two strengths, on the season's scale (per, from scaleOf).
function series(a, b, strengths, per, bestOf, rand) {
  const q = Math.min(0.8, Math.max(0.2, 0.5 + ((strengths[a] ?? 0.5) - (strengths[b] ?? 0.5)) * per));
  const need = Math.ceil((bestOf || 7) / 2);
  let w1 = 0, w2 = 0;
  while (w1 < need && w2 < need) { if (rand() < q) w1++; else w2++; }
  return { winner: w1 > w2 ? a : b, score: w1 > w2 ? `${w1}-${w2}` : `${w2}-${w1}` };
}

/**
 * Round r played out. His series ends as it did (mine: { team, won }); every
 * other one is played on strength. Returns the draw with the round's winners
 * and each series' result (for "Around the league").
 */
export function playRound(draw, r, { strengths, per, bestOf, mine = null, rand = Math.random }) {
  const results = pairsFor(draw, r).map(([a, b]) => {
    if (mine && (a === mine.team || b === mine.team)) {
      const other = a === mine.team ? b : a;
      return { a, b, winner: mine.won ? mine.team : other, score: mine.score || null, mine: true };
    }
    if (!a || !b) return { a, b, winner: a || b, score: null };
    return { a, b, ...series(a, b, strengths, per, bestOf, rand) };
  });
  return {
    ...draw,
    won: { ...draw.won, [r]: results.map(x => x.winner) },
    results: { ...(draw.results || {}), [r]: results }
  };
}

/** Every round from r on played out on strength alone, so the spring has a champion. */
export function playOut(draw, r, opts) {
  let d = draw;
  for (let k = r; k < opts.rounds.length; k++) {
    if (!pairsFor(d, k).length) break;
    d = playRound(d, k, { ...opts, bestOf: opts.rounds[k].bestOf, mine: null });
  }
  return d;
}

/**
 * The draw as components/PlayoffBracket reads one: a list of rounds, each a
 * list of series with both clubs and their wins. rounds is the league's, round
 * the one he's in, and series how his own stands ({ wins, losses }). Another
 * series has no score until it's over.
 */
export function asBracket(draw, { rounds, round, league, team, series }) {
  const club = (id) => (id ? { ...(getTeamData(id, league) || { id, name: id }), seed: draw.seeds?.[id]?.seed, seedLabel: draw.seeds?.[id]?.label || null } : { id: 'TBD', name: 'TBD' });
  return rounds.map(({ teams, bestOf }, r) => {
    const drawn = r === 0 || (r === 1 && draw.bye) || draw.won[r - 1];
    const pairs = drawn ? pairsFor(draw, r) : [];
    return Array.from({ length: teams / 2 }, (_, k) => {
      const [a, b] = pairs[k] || [];
      const done = draw.results?.[r]?.[k];
      const m = { team1: club(a), team2: club(b), wins1: null, wins2: null, ...(r === 1 && draw.bye?.[k].feed != null ? { feed: draw.bye[k].feed } : {}) };
      if (r === round && (a === team || b === team) && series) return { ...m, wins1: a === team ? series.wins : series.losses, wins2: a === team ? series.losses : series.wins };
      if (!done?.winner) return m;
      const [hi, lo] = done.score ? done.score.split('-').map(Number) : [Math.ceil((bestOf || 7) / 2), 0];
      return { ...m, wins1: done.winner === a ? hi : lo, wins2: done.winner === a ? lo : hi };
    });
  });
}
