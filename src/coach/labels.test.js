import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ARCHETYPES, OFFER_TRAITS, PERKS, SYSTEMS } from './data.js';
import { METRIC, perkChips, systemChips, targetChips } from './labels.js';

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
