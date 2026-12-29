import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const [K, I, T, D] = await Promise.all(['utils/kits', 'utils/intlRun', 'data/teams', 'data/jerseys'].map(f => vite.ssrLoadModule(`/src/${f}.js`)));
test.after(() => vite.close());

test('every country has its crest and both its jerseys, and no game is played in two that look the same', () => {
  const all = [...T.nationalities, ...T.RIVAL_NATIONS];
  for (const { id } of all) {
    const j = D.JERSEYS[id];
    assert.match(j?.crest || '', /^\/img\/(wiki|crests)\/.+\.(svg|png|gif)$/, id);
    for (const home of [true, false]) assert.ok(fs.existsSync(`public${D.jerseyOf(id, home)}`), D.jerseyOf(id, home));
    assert.match(j.ink, /^#[0-9A-F]{6}$/i, id);
    for (const set of [j.home, j.away]) assert.ok(set.length === 6 && set.every((c, i) => (i === 1 && c === null) || /^#[0-9A-F]{6}$/i.test(c)), id);
  }
  for (const a of all) for (const b of all) {
    if (a.id === b.id) continue;
    const { mine, theirs } = K.nationKits(a, b);
    const far = Math.hypot(...[1, 3, 5].map(i => parseInt(mine.body.slice(i, i + 2), 16) - parseInt(theirs.body.slice(i, i + 2), 16)));
    assert.ok(far > 120, `${a.id} and ${b.id}`);
  }
});

test('the national team rates him apart from his club', () => {
  const p = { relationships: { teammates: 95 }, seasonHistory: [] };
  assert.equal(I.nationalTrust(p), 50);
  assert.equal(I.nationalTrust(p, { road: [{ won: true }, { won: true }, { won: false }] }), 56);
  assert.equal(I.nationalTrust({ ...p, nationalTrust: 72 }), 72);
  assert.equal(I.nationalTrust({ seasonHistory: [{ intl: [{}, { letter: 'A' }] }] }), 65);
});
