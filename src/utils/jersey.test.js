import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const [J, K, T, D] = await Promise.all(['utils/jersey', 'utils/kits', 'data/teams', 'data/clubJerseys'].map(f => vite.ssrLoadModule(`/src/${f}.js`)));
test.after(() => vite.close());

test('every jersey in the list belongs to a club in that league, and draws home and away with a crest that exists', () => {
  for (const [league, clubs] of Object.entries(D.CLUB_JERSEYS)) for (const id of Object.keys(clubs)) {
    assert.ok(T.getOpponentPool(league).some(t => t.id === id), `${league} ${id}`);
    for (const home of [true, false]) {
      const j = J.clubJersey(id, league, home), svg = decodeURIComponent(j.art);
      assert.doesNotMatch(svg, /NaN|undefined/, `${league} ${id}`);
      for (const c of [j.body, j.arms, j.trim, j.second, j.letter.fill, j.number.fill]) assert.match(c, /^#[0-9A-F]{6}$/i, `${league} ${id}`);
      // A crest on the chest, or something written there.
      if (j.patch) assert.ok(j.patch.src.startsWith('/img/gh/') || fs.existsSync(`public${decodeURIComponent(j.patch.src)}`), j.patch.src);
      else assert.match(clubs[id][home ? 'home' : 'away'].x || '', /arc|dia|word|flag/, `${league} ${id}`);
    }
  }
});

test('no two clubs in a league meet in jerseys that look the same', () => {
  const far = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.slice(i, i + 2), 16) - parseInt(b.slice(i, i + 2), 16)));
  for (const league of Object.keys(D.CLUB_JERSEYS)) {
    const all = T.getOpponentPool(league).map(t => t.id);
    for (const a of all) for (const b of all) if (a !== b) for (const home of [true, false]) {
      const { mine, theirs } = K.matchKits(a, league, b, home);
      assert.ok(far(mine.body, theirs.body) > 90, `${league} ${a} ${mine.body} ${b} ${theirs.body}`);
    }
  }
});

test('a club that is not in the list still has a sweater', () => {
  assert.equal(J.clubJersey('KRE', 'DEL', true), null);
  assert.match(K.clubKit('KRE', 'DEL', true).body, /^#/);
});
