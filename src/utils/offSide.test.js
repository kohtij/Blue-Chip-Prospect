import { test } from 'node:test';
import assert from 'node:assert/strict';
import { offSideMove, offSideEvent } from './offSide.js';

test('the coach moves him to the other side, a centre to his forehand wing', () => {
  assert.deepEqual(offSideMove('LW', 'L'), { to: 'RW', fit: 'offwing' });
  assert.deepEqual(offSideMove('LW', 'R'), { to: 'RW', fit: 'natural' });
  assert.deepEqual(offSideMove('RD', 'R'), { to: 'LD', fit: 'backhand' });
  assert.deepEqual(offSideMove('RD', 'L'), { to: 'LD', fit: 'natural' });
  assert.deepEqual(offSideMove('C', 'R'), { to: 'RW', fit: 'centre' });
});

test('his natural side is the easy one and a defenceman on his backhand the hard one', () => {
  const odds = (pos, hand) => offSideEvent({ pos }, hand).choices[0].successChance;
  assert.ok(odds('LW', 'R') > odds('LW', 'L'));
  assert.ok(odds('LW', 'L') > odds('RD', 'R'));
});

test('no event for a goalie, and the injured men are named when there are any', () => {
  assert.equal(offSideEvent({ pos: 'G' }, 'L'), null);
  assert.match(offSideEvent({ pos: 'LD' }, 'L', ['Ann Example']).desc, /^Ann Example is hurt/);
  assert.match(offSideEvent({ pos: 'LD' }, 'L').title, /RIGHT SIDE/);
});
