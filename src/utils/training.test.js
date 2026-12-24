import { test } from 'node:test';
import assert from 'node:assert/strict';
import { archetypeCards, suitsPlayer } from '../data/archetypes.js';
import { goalieTrainingPool, skaterTrainingPool } from '../data/economy.js';

test('every kind of player has Common training cards that suit him, and never the whole pool', () => {
  for (const pos of ['C', 'RD', 'G']) {
    const pool = (pos === 'G' ? goalieTrainingPool : skaterTrainingPool).filter(c => c.rarity === 'Common');
    for (const { archetype } of archetypeCards(pos)) {
      const n = pool.filter(c => suitsPlayer(c, { pos, archetype, shooting: 60, skating: 70, physicality: 70, hockeyIQ: 70, stamina: 70 })).length;
      assert.ok(n >= 2 && n < pool.length, `${archetype}: ${n}`);
    }
  }
  const card = (effect) => ({ effect });
  assert.ok(suitsPlayer(card({ shooting: 3 }), { pos: 'C', archetype: 'Sniper' }));
  assert.ok(!suitsPlayer(card({ skating: 3 }), { pos: 'C', archetype: 'Sniper' }));
  assert.ok(suitsPlayer(goalieTrainingPool.find(c => c.name === 'Rebound Control'), { pos: 'G', archetype: 'Rebound Control' }));
  // An all-rounder has no best rating, so what suits him is his lowest.
  assert.ok(suitsPlayer(card({ stamina: 3 }), { pos: 'C', archetype: 'Two-Way', shooting: 70, skating: 70, physicality: 70, hockeyIQ: 70, stamina: 55 }));
  assert.ok(!suitsPlayer(card({ shooting: 3 }), { pos: 'C', archetype: null }));
});
