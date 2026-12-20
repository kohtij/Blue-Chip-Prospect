import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LEGACY_BUYS, buildOn, legacyLine, legacySummer, owns } from './legacyBuys.js';

test('a legacy buy is paid once, kept for good, and keeps paying out', () => {
  const rich = { stats: { earnings: 100000000 } };
  const p = buildOn(rich, 'rink', 2040);
  assert.ok(owns(p, 'rink'));
  assert.equal(p.stats.earnings, 100000000 - LEGACY_BUYS.find(b => b.id === 'rink').cost);
  assert.equal(buildOn(p, 'rink', 2041), p, 'the same thing twice');
  assert.equal(buildOn({ stats: { earnings: 1000 } }, 'academy', 2040).built, undefined, 'too poor');
  // The rink's following every summer, and a drafted kid once it's had time.
  const early = legacySummer(p, 2041, { rand: () => 0 });
  assert.equal(early.fans, 10);
  assert.equal(early.lines.length, 0);
  const later = legacySummer(p, 2046, { rand: () => 0 });
  assert.equal(later.legacy.rinkKids, 1);
  assert.match(later.lines[0], /first round/);
  const coach = legacySummer(p, 2046, { coach: true, rand: () => 0 });
  assert.equal(coach.rep, 5);
  assert.equal(coach.fans, 0);
  assert.equal(legacyLine({ ...p, legacy: later.legacy }), 'Rink in his name, 1 kid drafted');
  assert.equal(legacyLine({}), null);
});
