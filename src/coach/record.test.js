import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COACH_TYPES, canCoach, makeCoachRecord } from './record.js';
import { ARCHETYPES } from './data.js';

test('a new coach record', () => {
  assert.deepEqual(makeCoachRecord({ fanStatus: 0, year: 2040 }),
    {
      ovr: 50, reputation: 20, since: 2040, seasons: 0, archetype: null, job: null, history: [],
      room: 55, owner: 60, press: 50, phase: 'archetype', offers: [], season: null, seen: {}, review: null
    });
});

test('fan status gives a small head start', () => {
  assert.equal(makeCoachRecord({ fanStatus: 1000, year: 2040 }).reputation, 120);
  assert.equal(makeCoachRecord({ year: 2040 }).reputation, 20);
});

test('the creation screen lists the kinds of coach there are', () => {
  assert.deepEqual(COACH_TYPES.map(t => [t.id, t.name]), ARCHETYPES.map(a => [a.id, a.name]));
  assert.equal(makeCoachRecord({ year: 2026, archetype: 'developer' }).archetype, 'developer');
});

test('the bench opens at 25', () => {
  assert.equal(canCoach({ age: 24 }), false);
  assert.equal(canCoach({ age: 25 }), true);
  assert.equal(canCoach(null), false);
});
