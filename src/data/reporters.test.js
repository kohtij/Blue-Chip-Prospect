import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { LEAGUE_CONFIG } = await server.ssrLoadModule('/src/data/teams.js');
const { pressRoom, reportersFor } = await server.ssrLoadModule('/src/data/reporters.js');
await server.close();

test('every league has a full press room, and the question sets the tone', () => {
  const hand = [{ tag: 'negative' }, { tag: 'positive' }, { tag: 'neutral' }];
  for (const league of Object.keys(LEAGUE_CONFIG)) {
    const room = pressRoom(league, hand);
    assert.equal(new Set(room.map(r => r.name)).size, 3, league);
    assert.ok(room.every(r => r.outlet), league);
    assert.notEqual(room[0].id, 'cocky');
    assert.ok(['humble', 'cocky'].includes(room[1].id));
  }
  assert.ok(reportersFor('LIIGA').some(r => r.name === 'Tommi Seppälä'));
  assert.equal(reportersFor('KHL')[0].outlet, 'Local Paper');
});
