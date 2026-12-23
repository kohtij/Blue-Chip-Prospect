import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = (f) => vite.ssrLoadModule(`/src/utils/${f}.js`);
const [W, R, P] = await Promise.all(['world', 'roster', 'peers'].map(load));
const T = await vite.ssrLoadModule('/src/data/teams.js');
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
    const season = W.playSeason(p);
    const led = W.leadersOf(season, league).scorer;
    W.settleSeason(season, league, { total: 100, sv: 0.93 });
    p = { ...p, peers, ...W.nextSummer(season, p, peers, { state: p.leagueState }), age: p.age + 1, stats: { seasonsPlayed: year + 1 } };
    if (W.worldMan(p, led.id)) assert.equal(W.worldMan(p, led.id).season.pts, 100);
    p = { ...p, rooms: R.summerAtClubs(p, { find: W.signer(p) }).rooms };
    // The best men play in the NHL, or the KHL for a Russian.
    const lost = W.playSeason(p).now.men.filter(m => m.ovr >= 78 && m.now && !T.isAmateurLeague(m.now.league) && !['NHL', 'KHL'].includes(m.now.league));
    assert.deepEqual(lost.map(m => `${m.ovr} ${m.now.league}`), []);
    for (const m of Object.values(p.rooms).flatMap(r => r.men)) {
      men++;
      if (!m.worldId) continue;
      real++;
      const w = W.worldMan(p, m.worldId, m.name);
      assert.ok(w, `${m.name} is in a room and not in the world`);
      assert.deepEqual([w.age, w.ovr], [m.age, m.ovr]);
      const room = Object.values(p.rooms).find(r => r.men.includes(m));
      assert.deepEqual(w.now, { league: room.league, team: room.teamId });
    }
  }
  // Every place is filled, by his classmates or by the world.
  const nhl = W.signer({ ...p, rooms: {} });
  for (const { id } of T.nhlTeams) for (const pos of ['C', 'LW', 'RW', 'LD', 'RD', 'G']) assert.ok(nhl({ pos, ovr: 70, league: 'NHL', teamId: id }), `${id} has a ${pos}`);
  assert.ok(real / men > 0.95, `${real} of ${men} men in the rooms are real`);
  const brother = W.worldMan(p, W.BROTHER_ID);
  assert.equal(brother.name, 'Nils van der Testing');
  assert.equal(brother.age, 27);
  assert.equal(brother.season.league, 'NHL');
});
