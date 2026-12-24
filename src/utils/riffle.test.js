import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SHUFFLE_MS, cutTo, toBack } from './riffle.js';

test('the card asked for comes to the top and the rest keep their order', () => {
  assert.deepEqual(cutTo([0, 1, 2], 2), [2, 0, 1]);
  assert.deepEqual(cutTo([1, 2, 0], 0), [0, 1, 2]);
});

test('only the cards over it leave, and they go under once they are clear', () => {
  assert.ok(SHUFFLE_MS <= 1000);
  const from = [0, 1, 2, 3];
  for (const i of [1, 2, 3]) {
    const to = cutTo(from, i);
    for (const { card, moves, layers } of toBack(from, to)) {
      assert.equal(moves.some(m => /translate\(103%/.test(m.transform)), card < i);
      assert.equal(moves[0].offset, 0);
      assert.equal(moves.at(-1).offset, 1);
      assert.equal(layers.at(-1).zIndex, 10 * (4 - to.indexOf(card)));
    }
  }
});
