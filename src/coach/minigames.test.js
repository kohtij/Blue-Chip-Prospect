import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLUE_LINE } from '../components/rink/geometry.js';
import { FRAMES, PUCK_R, RETRIEVED, SHIFTS, SKATER_R, ZONE_IN, goodChange, makeEntry, makeShifts } from './minigameLogic.js';

const seeded = (n) => { let a = n * 2654435761 >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

test('a replay is offside exactly when the attacker is fully over the line before the puck', () => {
  for (let n = 0; n < 100; n++) {
    const want = n % 2 === 0;
    const e = makeEntry(seeded(n), want, 0.4);
    const seen = e.skater.some((x, i) => x - SKATER_R > BLUE_LINE && e.puck[i] - PUCK_R <= BLUE_LINE);
    assert.equal(e.offside, want, `entry ${n}`);
    assert.equal(seen, want, `entry ${n} as drawn`);
    assert.equal(e.puck.length, FRAMES);
  }
});

test('a change is right only when the puck is deep in their end and they have not picked it off', () => {
  assert.ok(goodChange({ turnover: false }, ZONE_IN + 5));
  assert.ok(!goodChange({ turnover: false }, ZONE_IN - 5));
  assert.ok(!goodChange({ turnover: false }, RETRIEVED + 5));
  assert.ok(!goodChange({ turnover: true }, ZONE_IN + 5));
});

test('every set of shifts has a turnover to read, and never only turnovers', () => {
  for (let n = 0; n < 100; n++) {
    const s = makeShifts(seeded(n));
    assert.equal(s.length, SHIFTS);
    assert.ok(s.some(x => x.turnover) && s.some(x => !x.turnover));
  }
});
