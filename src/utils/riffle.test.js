import { test } from 'node:test';
import assert from 'node:assert/strict';
import { RIFFLE_MS, cutTo, riffle } from './riffle.js';

// Every card of a pack brought to the top, for a pack of three, four and five.
const PACKS = [3, 4, 5].map(n => Array.from({ length: n }, (_, i) => cutTo(Array.from({ length: n }, (_, c) => c), i)));

test('the card asked for comes to the top and the rest keep their order', () => {
  assert.deepEqual(cutTo([0, 1, 2], 2), [2, 0, 1]);
  assert.deepEqual(cutTo([1, 2, 0], 0), [0, 1, 2]);
});

test('every riffle can be played, on both sizes, within a second', () => {
  assert.ok(RIFFLE_MS <= 1000);
  for (const packs of PACKS) for (const from of packs) for (const to of packs) for (const small of [true, false]) {
    if (from === to) continue;
    const cards = riffle(from, to, 760, small);
    assert.equal(cards.length, from.length);
    for (const { card, moves, layers } of cards) {
      for (const list of [moves, layers]) {
        assert.equal(list[0].offset, 0);
        assert.equal(list.at(-1).offset, 1);
        list.forEach((f, i) => assert.ok(!i || f.offset >= list[i - 1].offset, `${card} goes back in time`));
      }
      assert.ok(!/NaN/.test(JSON.stringify(moves)));
      assert.equal(layers.at(-1).zIndex, 10 * (from.length - to.indexOf(card)));
    }
  }
});
