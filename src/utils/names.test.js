import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NAMES, drawName, surnameOf } from '../data/names.js';

test('every country has enough names, none twice', () => {
  for (const [nat, { first, last }] of Object.entries(NAMES)) {
    assert.ok(first.length >= 25 && last.length >= 35, `${nat} is too short`);
    assert.equal(new Set(first).size, first.length, `${nat} repeats a first name`);
    assert.equal(new Set(last).size, last.length, `${nat} repeats a surname`);
  }
});

test('a full room never shares a surname', () => {
  for (let n = 0; n < 500; n++) {
    const taken = new Set();
    for (let i = 0; i < 25; i++) {
      const last = surnameOf(drawName('CAN', { league: 'QMJHL', avoid: taken }));
      assert.ok(!taken.has(last), last);
      taken.add(last);
    }
  }
});
