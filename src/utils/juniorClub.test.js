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

test('a club he buys is in the next season review, once', async () => {
  const { boughtTiles } = await server.ssrLoadModule('/src/utils/recapTiles.js');
  const p = buyClub({ age: 34, league: 'NHL', team: 'BOS', stats: { earnings: 60000000, seasonsPlayed: 16 } }, 'KIT', 'OHL');
  const [tile, ...more] = boughtTiles(p);
  assert.equal(more.length, 0);
  assert.match(tile.line, /^You bought a majority stake in the Kitchener Rangers for \$/);
  assert.deepEqual(boughtTiles({ ...p, bought: null }), []);
});

test('nobody is traded or moved in college', async () => {
  const { arrivalIntro } = await server.ssrLoadModule('/src/utils/lore.js');
  for (let i = 0; i < 60; i++) for (const kind of ['star', 'problem', 'eager', 'reluctant', 'veteran', 'kid']) {
    const said = JSON.stringify(arrivalIntro({ name: `Man ${i}`, age: 20, pos: 'C' }, kind, { clubName: 'Michigan Wolverines', fromName: 'Boston College Eagles', league: 'NCAA' }));
    assert.doesNotMatch(said, /trade|moved him|signed|\bclub\b/i, said);
  }
});

test("his best friend's wedding is asked about once a summer at most, while they still play together", async () => {
  const { bestFriend } = await server.ssrLoadModule('/src/handlers/summer/storylines.js');
  const { clubKey } = await server.ssrLoadModule('/src/utils/clubs.js');
  const player = { team: 'BOS', league: 'NHL', duoId: 'm1', storylines: { franchiseDuo: 1, duoTeam: 'BOS' }, rooms: { [clubKey('BOS', 'NHL')]: { men: [{ id: 'm1', name: 'Marc Tremblay' }] } } };
  const run = (p, marks = {}) => { let ev = null; bestFriend({ mark: k => { marks[k] = true; }, marks, player: p, setActiveEvent: e => { ev = e; }, setPlayer() {}, setScreen() {} }); return ev; };
  const random = Math.random; Math.random = () => 0.1;
  try {
    const marks = {};
    const ev = run(player, marks);
    assert.match(ev.title, /BEST MAN/);
    assert.equal(ev.isOffseasonEvent, true);
    assert.equal(run(player, marks), null, 'the same summer');
    assert.equal(run({ ...player, team: 'TOR' }), null, 'moved on');
  } finally { Math.random = random; }
});
