import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COACH_TIERS, coachingRecords, fileCoachingCareer, signatureClub, coachingSummary, coachingTier, trophyCase } from './legacy.js';

test('a coaching career adds up across clubs and seasons', () => {
  const coach = {
    ovr: 58, awards: [{ year: 2041, name: 'Jack Adams Award', league: 'NHL' }],
    history: [
      { year: 2040, team: 'A', league: 'ECHL', place: 9, size: 30, target: 12, w: 40, l: 25, otl: 7, roundsWon: 1, champion: false },
      { year: 2041, team: 'B', league: 'NHL', place: 3, size: 32, target: 10, w: 50, l: 24, otl: 10, roundsWon: 4, champion: true },
      { year: 2042, team: 'B', league: 'NHL', place: 20, size: 32, target: 8, w: 30, l: 40, otl: 14, roundsWon: 0, champion: false }
    ]
  };
  const s = coachingSummary(coach);
  assert.deepEqual({ ...s, best: s.best.year }, { seasons: 3, clubs: 2, w: 120, l: 89, otl: 31, titles: 1, rounds: 5, awards: 1, best: 2041 });
});

test('a coach with no finished season has nothing to add up', () => {
  assert.deepEqual(coachingSummary({ history: [] }), { seasons: 0, clubs: 0, w: 0, l: 0, otl: 0, titles: 0, rounds: 0, awards: 0, best: null });
});

const career = () => ({
  ovr: 71, awards: [{ year: 2045, name: 'Jack Adams Award', league: 'NHL' }],
  history: [
    { year: 2040, team: 'A', league: 'ECHL', place: 1, size: 30, target: 9, w: 48, l: 18, otl: 6, roundsWon: 4, champion: true, cup: 'Kelly Cup', ovr: 53 },
    { year: 2041, team: 'A', league: 'ECHL', place: 4, size: 30, target: 3, w: 41, l: 24, otl: 7, roundsWon: 1, champion: false, ovr: 55 },
    { year: 2044, team: 'TOR', league: 'NHL', place: 6, size: 32, target: 10, w: 47, l: 25, otl: 10, roundsWon: 2, champion: false, ovr: 66 },
    { year: 2045, team: 'TOR', league: 'NHL', place: 1, size: 32, target: 8, w: 55, l: 20, otl: 7, roundsWon: 4, champion: true, cup: 'Stanley Cup', ovr: 70 },
    { year: 2046, team: 'TOR', league: 'NHL', place: 30, size: 32, target: 4, w: 25, l: 45, otl: 8, roundsWon: 0, champion: false, fired: true, ovr: 71 }
  ]
});

test('the trophy case: cups by name, first-place trophies, and his awards', () => {
  const t = trophyCase(career());
  assert.deepEqual(t.map(x => [x.name, x.kind, x.years]), [
    ['Stanley Cup', 'cup', [2045]],
    ['Kelly Cup', 'cup', [2040]],
    ['Jack Adams Award', 'major', [2045]],
    ["Presidents' Trophy", 'major', [2045]],
    ['Brabham Cup', 'minor', [2040]]
  ]);
});

test('his own records, and the NHL marks he is measured against', () => {
  const r = coachingRecords(career());
  assert.deepEqual(r.mostWins, { w: 55, year: 2045, team: 'TOR', league: 'NHL' });
  assert.deepEqual(r.biggestBeat, { delta: 8, year: 2040, team: 'A', league: 'ECHL' });
  assert.deepEqual(r.longestSpell, { seasons: 3, team: 'TOR', league: 'NHL' });
  assert.equal(r.seriesWon, 11);
  assert.deepEqual(r.nhl, { games: 242, wins: 127, cups: 1 });
});

test('a coaching career earns a tier, more for more', () => {
  const big = coachingTier(career());
  const small = coachingTier({ history: [career().history[1]], awards: [] });
  assert.ok(big.score > small.score);
  assert.ok(COACH_TIERS.some(t => t.name === big.name));
  assert.equal(coachingTier({ history: [], awards: [] }).name, COACH_TIERS[0].name);
});

test('a Stanley Cup makes a Proven Winner at least, and three make a Hall of Famer', () => {
  const cup = { league: 'NHL', w: 40, l: 30, otl: 12, roundsWon: 4, champion: true, place: 9, target: 9, size: 32 };
  assert.equal(coachingTier({ history: [cup], awards: [] }).name, 'Proven Winner');
  assert.equal(coachingTier({ history: [cup, cup, cup], awards: [] }).name, 'Hall of Famer');
});

test('the club he is remembered at is where he won, not just where he stayed longest', () => {
  const quiet = Array.from({ length: 10 }, (_, i) => ({ year: 2030 + i, league: 'NHL', team: 'ARI', roundsWon: i % 3 ? 0 : 1 }));
  const cups = Array.from({ length: 4 }, (_, i) => ({ year: 2040 + i, league: 'NHL', team: 'NYI', roundsWon: i ? 4 : 1, champion: !!i }));
  assert.deepEqual(signatureClub([...quiet, ...cups]), { league: 'NHL', team: 'NYI', seasons: 4, titles: 3 });
  // With nothing won anywhere, the longest stay still wins.
  const a = Array.from({ length: 6 }, (_, i) => ({ year: 2030 + i, league: 'AHL', team: 'HER' }));
  const b = Array.from({ length: 2 }, (_, i) => ({ year: 2036 + i, league: 'AHL', team: 'PRO' }));
  assert.equal(signatureClub([...a, ...b]).team, 'HER');
  assert.equal(signatureClub([]), null);
});

test('a coach is added to his playing career, and one who never played gets his own entry', () => {
  let kept = JSON.stringify([{ id: 1, name: 'Old Pro' }]);
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: { getItem: () => kept, setItem: (_, v) => { kept = v; } } });
  assert.equal(fileCoachingCareer({ ...career(), hallId: 1 }, 'Old Pro'), 1);
  assert.equal(fileCoachingCareer(career(), 'Nobody'), null);
  const id = fileCoachingCareer(career(), 'Old Pro', null, { team: 'Toronto', logo: 'TOR', league: 'NHL' });
  const list = JSON.parse(kept);
  assert.equal(list.length, 2);
  assert.deepEqual([list[0].id, list[0].coachOnly, list[0].team, list[0].coaching.seasons], [id, true, 'Toronto', 5]);
  assert.equal(list[1].coaching.seasons, 5);
  delete globalThis.localStorage;
});
