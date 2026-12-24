import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The leagues load the way the game loads them, so Vite resolves the paths.
const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { buyClub, clubOnOffer } = await server.ssrLoadModule('/src/utils/juniorClub.js');
test.after(() => server.close());

test('an owner calls once, late in a career, about a club he can pay for', () => {
  const p = { age: 34, league: 'NHL', team: 'BOS', stats: { earnings: 60000000, seasonsPlayed: 16 }, teamsPlayedFor: ['OHL:KIT', 'NHL:BOS'] };
  const club = clubOnOffer(p);
  assert.ok(club && club.price <= 60000000);
  assert.equal(clubOnOffer({ ...p, age: 28 }), null, 'too young');
  assert.equal(clubOnOffer({ ...p, stats: { ...p.stats, earnings: 1000000 } }), null, "can't pay");
  assert.equal(clubOnOffer({ ...p, clubOffered: true }), null, 'asked before');
  assert.equal(clubOnOffer(buyClub(p, club.team, club.league)), null, 'owns one');
});
