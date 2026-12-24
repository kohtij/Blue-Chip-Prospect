import { test } from 'node:test';
import assert from 'node:assert/strict';
import { againstUs, playShootout, shootersOf } from './shootout.js';
import { drawMoment } from './engine.js';
import { MOMENTS } from './data.js';

const seeded = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const POS = ['C', 'C', 'C', 'C', 'LW', 'LW', 'LW', 'LW', 'RW', 'RW', 'RW', 'RW', 'LD', 'LD', 'LD', 'RD', 'RD', 'RD', 'G', 'G'];
const KIND = { C: 'Playmaker', LW: 'Sniper', RW: 'Power Forward', LD: 'Shutdown', RD: 'Puck-Mover', G: null };
const room = (n = 0) => POS.map((pos, i) => ({ id: `w${n}${i}`, name: `Man Number ${i}`, pos, archetype: KIND[pos], age: 19 + (i * 7) % 15, ovr: 78 - (i % 6) * 3, trust: 50 }));

test('he picks from six real shooters, near the rate real ones score at', () => {
  let sum = 0, n = 0;
  for (let k = 0; k < 200; k++) {
    const six = shootersOf(room(k), { seed: k });
    assert.equal(new Set(six.map(m => m.id)).size, 6);
    assert.ok(six.every(m => m.pos !== 'G' && m.chance >= 12 && m.chance <= 50));
    assert.ok(six.filter(m => m.mood === 'eager').length <= 1 && six.filter(m => m.mood === 'first').length <= 1);
    assert.deepEqual(shootersOf(room(k), { seed: k }), six, 'the same six after a reload');
    six.slice(0, 3).forEach(m => { sum += m.chance; n++; });
  }
  assert.ok(sum / n > 32 && sum / n < 44, `the best three score ${sum / n}%`);
  assert.ok(!shootersOf(room().map((m, i) => (i ? m : { ...m, gone: true }))).some(m => m.id === 'w00'), 'a man who left the club stays home');
});

test('it is close to even with a good three, follows the rules, and everyone it touches has a view', () => {
  const rand = seeded(5);
  let best = 0, worst = 0;
  const N = 4000;
  for (let k = 0; k < N; k++) {
    const six = shootersOf(room(k), { seed: k });
    const theirs = againstUs(room(k));
    const r = playShootout({ six, order: six.slice(0, 3).map(m => m.id), theirs, rand });
    if (r.won) best++;
    if (playShootout({ six, order: six.slice(3).map(m => m.id), theirs, rand }).won) worst++;
    assert.notEqual(r.us, r.them);
    assert.equal(r.shots.filter(s => s.scored).length, r.us);
    assert.ok(r.shots.length >= 3 && r.shots.length <= 9 && r.text);
    assert.equal(r.effects.edge, r.won ? 1 : -1);
    for (const s of r.shots) assert.equal(s.scored === null, s.view === 0);
    if (r.sat) assert.ok(!r.shots.some(s => s.id === r.sat.id) && r.effects.trust[r.sat.id] === -3);
  }
  assert.ok(best / N > 0.48 && best / N < 0.62, `won ${best / N}`);
  assert.ok(best > worst, 'the choice matters');
  console.log(`best three ${(100 * best / N).toFixed(0)}%, last three ${(100 * worst / N).toFixed(0)}%`);
});

test('no shootout and no three-on-three in the playoffs', () => {
  const rand = seeded(9);
  for (let i = 0; i < 400; i++) {
    const id = drawMoment(rand, [], true);
    assert.ok(!MOMENTS.find(m => m.id === id).regular, id);
  }
});
