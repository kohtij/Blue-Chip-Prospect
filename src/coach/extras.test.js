import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COACH_STAFF, PRESS, PROGRAMS, afterSeries, benchName, benchOf, fireBench, intlOffer, nemesisOf, playIntl, pressAfter, specialTeams, specialTeamsSeason, staffBill, staffEffects, staffFee } from './extras.js';

const seeded = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

test('staff cost a share of his salary, never less than the floor, and add up', () => {
  assert.equal(staffFee('pp', 2500000), 150000);
  assert.equal(staffFee('video', 100000), 30000);
  assert.equal(staffBill(['pp', 'pk'], 2500000), 300000);
  const e = staffEffects(COACH_STAFF.map(s => s.id));
  assert.deepEqual(e, { pp: 2.5, pk: 2.5, strength: 0.008, ease: 0.15, dev: 15 });
});

test('the right setup for the room gives better special teams, and staff help', () => {
  const ratings = { team: 75, forwards: 86, defence: 64, goaltending: 70 };
  const good = specialTeams({ pp: 'umbrella', pk: 'pressure', ratings });
  const bad = specialTeams({ pp: 'overload', pk: 'diamond', ratings });
  assert.ok(good.pp > bad.pp && good.pk > bad.pk && good.boost > bad.boost);
  const staffed = specialTeams({ pp: 'umbrella', pk: 'pressure', ratings, staff: ['pp', 'pk'] });
  assert.ok(staffed.pp > good.pp && staffed.pk > good.pk);
  for (let n = 0; n < 50; n++) {
    const s = specialTeamsSeason(good, seeded(n));
    assert.ok(Math.abs(s.pp - good.pp) <= 1.5 && Math.abs(s.pk - good.pk) <= 1.5);
  }
});

test('the press only comes after a big move, and asks the right kind of question', () => {
  assert.equal(pressAfter({ before: 10, after: 9, rand: () => 0.5 }), null);
  assert.equal(pressAfter({ before: 10, after: 6, rand: () => 0.5 }).kind, 'surge');
  assert.equal(pressAfter({ before: 6, after: 10, rand: () => 0.5 }).kind, 'slump');
  for (const list of Object.values(PRESS)) for (const q of list) assert.equal(q.a.length, 3);
});

test('only a real program calls, and a stronger team wins more medals', () => {
  assert.equal(intlOffer({ reputation: 900, nat: 'XXX', rand: () => 0 }), null);
  assert.equal(intlOffer({ reputation: 600, nat: 'CAN', rand: () => 0 }).kind, 'worlds');
  assert.equal(intlOffer({ reputation: 300, nat: 'CAN', rand: () => 0 }).kind, 'wjc');
  assert.equal(intlOffer({ reputation: 100, nat: 'CAN', rand: () => 0 }), null);
  const golds = (nat) => Array.from({ length: 400 }, (_, n) => playIntl({ nat, rand: seeded(n) })).filter(r => r.medal === 'gold').length;
  assert.ok(golds('CAN') > golds('NOR'));
  assert.ok(Object.keys(PROGRAMS).length >= 8);
});

test('a bench keeps its name until the club fires him, and a nemesis needs two series', () => {
  assert.equal(benchOf({}, 'NHL', 'TOR').name, benchName('NHL', 'TOR', 0));
  const b = fireBench({}, 'NHL', 'TOR', 2030);
  assert.equal(benchOf(b, 'NHL', 'TOR').since, 2030);
  assert.notEqual(benchOf(b, 'NHL', 'TOR').name, benchOf({}, 'NHL', 'TOR').name);
  let h = afterSeries({}, 'A B', false);
  assert.equal(nemesisOf(h), null);
  h = afterSeries(h, 'A B', false);
  assert.equal(nemesisOf(h).name, 'A B');
});

test('the setup built on the roster\'s best part wins in a weak league too', () => {
  const ratings = { team: 52, forwards: 58, defence: 47, goaltending: 50 };
  const pp = ['umbrella', 'overload', 'netfront'].map(id => specialTeams({ pp: id, pk: 'box', ratings }).pp);
  assert.equal(Math.max(...pp), pp[0]);
});
