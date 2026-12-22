import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = (f) => vite.ssrLoadModule(`/src/utils/${f}.js`);
const [W, R, P] = await Promise.all(['world', 'roster', 'peers'].map(load));
test.after(() => vite.close());

test('rooms and the world tell the same story about a man, year after year', () => {
  let p = {
    age: 16, pos: 'C', peers: P.createDraftClass(16, 28, 'C', {}), leagueState: {}, rooms: {}, stats: { seasonsPlayed: 0 }, world: W.newWorld(),
    family: { kind: 'brother', gap: -3, name: 'Nils van der Testing', nat: 'SWE', pos: 'LW', peak: 84, league: 'J20', team: 'FBK' }
  };
  let real = 0; let men = 0;
  for (let year = 0; year < 14; year++) {
    const [league, team] = year < 2 ? ['OHL', 'LDN'] : year < 8 ? ['NHL', 'MTL'] : ['NHL', 'BOS'];
    if (year === 2) p = { ...p, draftTeam: 'MTL', draftPick: 40, draftYear: 2028 };
    p = { ...p, team, league };
    p = { ...p, rooms: R.ensureClub(p, { teamId: team, league, find: W.signer(p) }).rooms };
    const peers = P.advancePeers(p.peers);
    p = { ...p, peers, world: W.advanceWorld(p, peers), age: p.age + 1, stats: { seasonsPlayed: year + 1 } };
    p = { ...p, rooms: R.summerAtClubs(p, { find: W.signer(p) }).rooms };
    for (const m of Object.values(p.rooms).flatMap(r => r.men)) {
      men++;
      if (!m.worldId) continue;
      real++;
      const w = W.worldMan(p, m.worldId, m.name);
      assert.ok(w, `${m.name} is in a room and not in the world`);
      assert.deepEqual([w.age, w.ovr], [m.age, m.ovr]);
    }
  }
  assert.ok(real / men > 0.85, `${real} of ${men} men in the rooms are real`);
  const brother = W.worldMan(p, W.BROTHER_ID);
  assert.equal(brother.name, 'Nils van der Testing');
  assert.equal(brother.age, 27);
  assert.equal(brother.season.league, 'NHL');
});
