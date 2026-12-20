import { test } from 'node:test';
import assert from 'node:assert/strict';
import { clubPerksFrom, clubPerksHere, lastingGain } from './clubPerks.js';

test('development perks last at the club, roles become a floor, and both stop when he leaves', () => {
  const offer = { team: 'COL', league: 'NHL', perks: [{ name: 'Development coaches', ovr: 2 }, { name: 'Power-play role', ovr: 2 }, { name: 'Cup contender', ovr: 0 }] };
  const c = clubPerksFrom(offer);
  assert.deepEqual(c, { team: 'COL', league: 'NHL', dev: 2, floor: 0.9 });
  assert.equal(clubPerksFrom({ team: 'COL', perks: [{ name: 'Signing bonus', ovr: 0 }] }), null);
  assert.equal(clubPerksHere({ team: 'COL', league: 'NHL', clubPerks: c }), c);
  assert.equal(clubPerksHere({ team: 'TOR', league: 'NHL', clubPerks: c }), null);
  // Worth more to a young player, and still a quarter point a season at the top.
  assert.ok(lastingGain(68, 2) > lastingGain(88, 2));
  assert.equal(lastingGain(88, 2), 0.25);
  assert.equal(lastingGain(80, 0), 0);
});
