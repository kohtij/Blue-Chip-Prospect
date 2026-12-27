import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The country list needs Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { divisionOf, ladderFor, movesAfter, nationOf, TOP } = await vite.ssrLoadModule('/src/utils/iihf.js');
test.after(() => vite.close());

const player = { name: 'Test Player', nat: 'CAN' };
const sizes = (l) => l.map(ids => ids.length).join();

test('the 2027 divisions are the real ones', () => {
  assert.equal(divisionOf({ ...player, nat: 'LAT' }, 'worlds', 2027), TOP);
  assert.equal(divisionOf({ ...player, nat: 'FRA' }, 'worlds', 2027), 'Division I-A');
  assert.equal(divisionOf({ ...player, nat: 'DEN' }, 'wjc', 2027), 'Division I-A');
});

test('somebody goes down and up every year, nobody is lost, and it is the same every time', () => {
  for (const cup of ['worlds', 'wjc']) {
    const first = ladderFor(player, cup, 2027);
    for (let y = 2028; y < 2050; y++) {
      const l = ladderFor(player, cup, y);
      assert.equal(sizes(l), sizes(first));
      assert.equal(new Set(l.flat()).size, first.flat().length);
      assert.ok(l.flat().every(nationOf));
      assert.notDeepEqual([...l[0]].sort(), [...ladderFor(player, cup, y - 1)[0]].sort());
      assert.deepEqual(l, ladderFor(player, cup, y));
    }
  }
});

test('his own relegation and promotion stick', () => {
  const p = { ...player, nat: 'NOR' };
  const down = { ...p, iihf: { worlds: { 2027: movesAfter(p, 'worlds', 2027, { mine: 'down' }) } } };
  assert.equal(divisionOf(down, 'worlds', 2028), 'Division I-A');
  const up = { ...down, iihf: { worlds: { ...down.iihf.worlds, 2028: movesAfter(down, 'worlds', 2028, { mine: 'up' }) } } };
  assert.equal(divisionOf(up, 'worlds', 2029), TOP);
  const safe = movesAfter(p, 'worlds', 2027, { safe: ['UKR', 'KAZ'] });
  assert.ok(!safe[0][0].includes('UKR') && !safe[0][0].includes('NOR'));
});
