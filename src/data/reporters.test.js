import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { LEAGUE_CONFIG, nhlTeams } = await server.ssrLoadModule('/src/data/teams.js');
const { beatOf, pressRoom, reportersFor } = await server.ssrLoadModule('/src/data/reporters.js');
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

test("every NHL club has its own beat writers in the room", () => {
  const hand = [{ tag: 'negative' }, { tag: 'positive' }, { tag: 'neutral' }];
  for (const { id } of nhlTeams) {
    const beat = beatOf('NHL', id);
    assert.ok(beat.length >= 1 && beat.length <= 2, id);
    const room = pressRoom('NHL', hand, id);
    assert.equal(new Set(room.map(r => r.name)).size, 3, id);
    assert.ok(beat.every(b => room.some(r => r.name === b.name)), id);
  }
  assert.equal(beatOf('AHL', 'TOR').length, 0);
});
