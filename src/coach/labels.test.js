import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHETYPES, OFFER_TRAITS, PERKS, SYSTEMS, boss } from './data.js';
import { METRIC, perkChips, systemChips, targetChips, tileEffects } from './labels.js';

// Every number on a perk or flaw says what it's a number of.
const check = (chips, where) => {
  for (const c of chips || []) assert.match(c.effect || '', METRIC, `${where}: ${c.name} "${c.effect}"`);
};

test('every perk and flaw is a signed number with its unit', () => {
  for (const a of ARCHETYPES) { check(a.perks, a.id); check(a.flaws, a.id); }
  for (const t of OFFER_TRAITS) { check(t.perks, t.id); check(t.flaws, t.id); }
  for (const p of PERKS) check(perkChips(p).perks, p.id);
  const ratings = { forwards: 70, defence: 60, goaltending: 50 };
  for (const sys of SYSTEMS) for (const arch of ['tactician', 'players', 'benchboss']) {
    const c = systemChips(sys, ratings, arch);
    check(c.perks, sys.id); check(c.flaws, sys.id);
  }
  for (const kind of ['accept', 'promise', 'patience']) {
    const c = targetChips(kind, 2);
    check(c.perks, kind); check(c.flaws, kind);
  }
});

test('an NCAA job answers to the athletic director, every other job to the owner', () => {
  assert.equal(boss("The owner's target", 'NCAA'), "The athletic director's target");
  assert.equal(boss('Owner, from day one', 'NCAA'), 'Athletic Director, from day one');
  assert.equal(boss('+12 OWNER', 'NCAA'), '+12 AD');
  assert.equal(boss('The GM wants him playing.', 'NCAA'), 'The athletic director wants him playing.');
  assert.equal(boss("The owner's target", 'QMJHL'), "The owner's target");
});

test('a preseason tile shows two effects at most, a cost among them when there is one', () => {
  const ratings = { forwards: 70, defence: 60, goaltending: 50 };
  const all = [...PERKS.map(perkChips), ...SYSTEMS.map(x => systemChips(x, ratings, 'tactician')), targetChips('promise', 2, 'NHL'), targetChips('patience', 2)];
  for (const c of all) {
    const t = tileEffects(c);
    assert.equal(t.length, Math.min(2, (c.perks?.length || 0) + (c.flaws?.length || 0)));
    for (const [n, unit] of t) { assert.match(n, /^[+-]\d+(\.\d+)?%?$/); assert.match(unit, /^[A-Z]{3,6}$/); }
    if (c.flaws?.length) assert.ok(t.some(([, , flaw]) => flaw));
  }
  assert.deepEqual(tileEffects(perkChips(PERKS.find(p => p.id === 'video'))), [['+12%', 'ODDS', false]]);
});
