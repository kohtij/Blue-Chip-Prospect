import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bannersOf, retiredFor } from './retiredNumbers.js';
import { delTeams, getOpponentPool, nhlTeams } from './teams.js';

test('a number a club has retired says whose it was', () => {
  assert.equal(retiredFor(8, 'DAL', 'NHL'), 'Goldsworthy');
  assert.equal(retiredFor('8', 'DAL', 'NHL'), 'Goldsworthy');
  assert.equal(retiredFor(88, 'DAL', 'NHL'), null);
  assert.equal(bannersOf('TBL', 'NHL')[1].name, 'St. Louis');
});

test('a number the whole league has retired is retired everywhere in it', () => {
  assert.equal(retiredFor(99, 'WPG', 'NHL'), 'Gretzky');
  assert.equal(retiredFor(80, 'BRE', 'DEL'), 'Robert Müller');
  assert.equal(retiredFor(99, 'BRE', 'DEL'), null);
  assert.equal(retiredFor(87, 'HAL', 'QMJHL'), 'Crosby');
});

test('a club without a list stops nobody', () => {
  assert.equal(retiredFor(8, 'PBO', 'OHL'), null);
  assert.deepEqual(bannersOf('UTA', 'NHL'), []);
});

test('every list belongs to a club in the game and runs from low to high', () => {
  for (const [league, teams, some] of [['NHL', nhlTeams, 29], ['AHL', getOpponentPool('AHL'), 14], ['OHL', getOpponentPool('OHL'), 15], ['WHL', getOpponentPool('WHL'), 15], ['QMJHL', getOpponentPool('QMJHL'), 16], ['DEL', delTeams, 12]]) {
    const lists = teams.map(t => bannersOf(t.id, league)).filter(l => l.length);
    assert.ok(lists.length >= some, league);
    for (const l of lists) assert.ok(l.every((b, i) => b.number >= 1 && b.number <= 99 && b.name && (!i || b.number >= l[i - 1].number)));
  }
});
