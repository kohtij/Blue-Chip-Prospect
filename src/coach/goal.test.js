import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The team lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { goalGroup, goalNow, goalTarget } = await vite.ssrLoadModule('/src/coach/goal.js');
const { getOpponentPool } = await vite.ssrLoadModule('/src/data/teams.js');
test.after(() => vite.close());

test('an owner looks at the division in the NHL, the conference in the OHL and the whole table in the SHL', () => {
  assert.equal(goalGroup('NHL', 'TOR').name, 'Atlantic Division');
  assert.equal(goalGroup('NHL', 'TOR').size, 8);
  assert.match(goalGroup('OHL', 'LDN').name, /^(Eastern|Western) Conference$/);
  assert.equal(goalGroup('SHL', 'FBK'), null);
});

test('a place in the league becomes a place in the division, and a miss counts for more than one league place', () => {
  const goal = goalGroup('NHL', 'TOR');
  const others = getOpponentPool('NHL').filter(t => t.id !== 'TOR');
  const mine = others.filter(t => t.div === 'Atlantic'), rest = others.filter(t => t.div !== 'Atlantic');
  const rows = [mine[0], rest[0], mine[1], { id: 'TOR' }, ...rest.slice(1), ...mine.slice(2)].map((t, i) => ({ id: t.id, place: i + 1 }));
  assert.equal(goalTarget(goal, { league: 'NHL', team: 'TOR', rows, place: 4 }), 3);
  const now = goalNow({ goal, league: 'NHL', team: 'TOR', target: 1, size: 32 }, rows);
  assert.equal(now.place, 3);
  assert.equal(now.gap, 3);
});
