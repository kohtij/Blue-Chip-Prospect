import { test } from 'node:test';
import assert from 'node:assert/strict';
import { along, easeBoth, easeOut, mix, netGive, span } from './play.js';

test('a move starts where it starts and ends where it ends', () => {
  assert.equal(span(-5, 0, 100), 0);
  assert.equal(span(50, 0, 100), 0.5);
  assert.equal(span(500, 0, 100), 1);
  for (const ease of [easeOut, easeBoth]) {
    assert.equal(ease(0), 0);
    assert.equal(ease(1), 1);
    for (let k = 0; k < 1; k += 0.05) assert.ok(ease(k + 0.05) >= ease(k));
  }
  assert.deepEqual(along([0, 10], [10, 30], 0.5), [5, 20]);
  assert.equal(mix(2, 4, 1), 4);
});

test('a net is at rest before the puck and after it', () => {
  assert.equal(netGive(0), 0);
  assert.equal(netGive(1), 0);
  assert.ok(netGive(0.15) > 0.5);
});
