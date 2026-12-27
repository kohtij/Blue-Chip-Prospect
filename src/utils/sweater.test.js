import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { freeNumber, numberAt, numberIssue, numbersLike, withNumber } = await vite.ssrLoadModule('/src/utils/sweater.js');
test.after(() => vite.close());

const past = [{ team: 'KIT', league: 'OHL' }];
const base = { name: 'Antonio Ferreira', number: 8, team: 'DAL', league: 'NHL', seasonHistory: past };

test('a retired number stops him, and only at that club', () => {
  assert.equal(numberIssue(base).kind, 'retired');
  assert.equal(numberIssue({ ...base, team: 'TOR' }), null);
});
test('a junior is stopped too, from his first camp, and never asked for his number', () => {
  const junior = { ...base, number: 87, team: 'HAL', league: 'QMJHL', seasonHistory: [] };
  assert.deepEqual(numberIssue(junior), { kind: 'retired', by: 'Crosby' });
  assert.equal(numberIssue(withNumber(junior, 78)), null);
  assert.equal(numberIssue({ ...junior, number: 20 }), null);
  assert.equal(numberIssue({ ...junior, seasonHistory: [{ team: 'HAL', league: 'QMJHL' }] }), null);
});
test('a new number is his from then on, and the old club keeps the old one', () => {
  const p = withNumber(base, 88);
  assert.equal(p.number, 88);
  assert.equal(numberAt(p, 'KIT', 'OHL'), 8);
  assert.equal(numberAt(p, 'DAL', 'NHL'), 88);
  assert.equal(numberIssue(p), null);
});
test('suggestions are wearable', () => {
  assert.deepEqual(numbersLike(8, 'DAL', 'NHL').map(x => x.n), [88, 18, 80]);
  for (const { n } of numbersLike(17, 'TOR', 'NHL')) assert.ok(n >= 1 && n <= 98 && ![17, 7, 1].includes(n));
  assert.notEqual(freeNumber(9, 'TOR', 'NHL'), 9);
});
