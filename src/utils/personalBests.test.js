import { test } from 'node:test';
import assert from 'node:assert/strict';
import { personalBests } from './personalBests.js';

const value = (bests) => Object.fromEntries(bests.map(b => [b.id, b.value]));

test('the bests are the NHL only, whoever has them', () => {
  const skater = { pos: 'C', seasonHistory: [
    { year: 2028, team: 'OSH', league: 'OHL', games: 60, goals: 70, assists: 80, titleWon: true },
    // Half a year in the AHL, then called up.
    { year: 2030, team: 'TOR', league: 'NHL', games: 80, goals: 40, assists: 40, stints: [
      { team: 'TOR_AHL', league: 'AHL', games: 40, g: 25, a: 25 }, { team: 'TOR', league: 'NHL', games: 40, g: 15, a: 15 }] },
    { year: 2031, team: 'TOR', league: 'NHL', games: 82, goals: 30, assists: 50, titleWon: true, titleLeague: 'NHL' }
  ] };
  const goalie = { pos: 'G', seasonHistory: [
    { year: 2040, team: 'BOS', league: 'NHL', games: 10, saves: 99, shots: 100 },
    { year: 2041, team: 'BOS', league: 'NHL', games: 50, saves: 1380, shots: 1500 }
  ] };
  const coach = { coach: { history: [{ year: 2050, league: 'NHL', w: 50, champion: true }, { year: 2049, league: 'ECHL', w: 60, champion: true }] } };
  const bests = personalBests([{ name: 'A', player: skater, coach }, { name: 'B', player: goalie }]);
  assert.deepEqual(value(bests), { seasonPoints: 80, seasonGoals: 30, cups: 2, oneClub: 2, points: 110, games: 122, savePct: 0.92, coachWins: 50 });
  assert.deepEqual(bests.find(b => b.id === 'seasonPoints'), { id: 'seasonPoints', value: 80, name: 'A', year: 2031 });
});

test('with nothing to go on, every best is empty', () => {
  assert.ok(personalBests([{ name: 'C', player: null, coach: null }]).every(b => b.value === 0));
  assert.equal(personalBests([]).length, 8);
});
