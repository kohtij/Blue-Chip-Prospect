import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { advanceRoom, captainOf, captainRetires, makeRoom, readyForTheC } = await server.ssrLoadModule('/src/utils/roster.js');
const { letters } = await server.ssrLoadModule('/src/handlers/summer/letters.js');
const { conferenceTournament, ncaaSelection } = await server.ssrLoadModule('/src/utils/ncaaTournament.js');
const { ncaaTeams } = await server.ssrLoadModule('/src/data/teams.js');
const { penaltyMinutes } = await server.ssrLoadModule('/src/utils/production.js');
await server.close();

/** What a star is offered in September: 'C', 'A' or nothing. */
function offered(player) {
  let event = null;
  letters({ done: 0, enterStage() {}, LETTER: 3, player, setActiveEvent: e => { event = e; }, setPlayer() {}, setScreen() {} });
  return !event ? null : /CAPTAINCY/.test(event.title) ? 'C' : 'A';
}

test('nobody gets the C while the captain is still there', () => {
  const room = makeRoom({ teamId: 'TOR', league: 'NHL', playerAge: 24, strength: 0.5 });
  const season = { team: 'TOR', league: 'NHL', games: 80, rating: 9 };
  const star = { name: 'A Star', pos: 'C', age: 24, ovr: 95, team: 'TOR', league: 'NHL', relationships: { coach: 80, teammates: 80 }, seasonHistory: [season, season], rooms: { 'NHL:TOR': room, 'TOR:NHL': room } };
  const key = Object.keys(star.rooms);
  const tally = (p, n = 300) => { const t = { C: 0, A: 0 }; for (let i = 0; i < n; i++) { const o = offered(p); if (o) t[o] += 1; } return t; };
  const now = tally(star);
  assert.equal(now.C, 0);
  assert.ok(now.A > 200, 'the best player wears an A meanwhile');
  const open = { ...room, captainLeft: 'Old Captain' };
  const rooms = Object.fromEntries(key.map(k => [k, open]));
  assert.ok(tally({ ...star, rooms, isAlternate: true }).C > 200, 'and gets the C when it comes free');
  assert.ok(tally({ ...star, rooms }).C < 40, 'hardly ever without having worn an A');
  assert.equal(readyForTheC({ seasonHistory: [{ isAlternate: true }] }), true);
});

test('a room says whose C came free, and never goes without one', () => {
  let room = makeRoom({ teamId: 'TOR', league: 'NHL', playerAge: 26, strength: 0.5 });
  for (let i = 0; i < 30; i++) {
    const was = captainOf(room);
    room = advanceRoom(room, { league: 'NHL' });
    assert.equal(room.men.filter(m => m.captain).length, 1);
    assert.equal(captainOf(room).id === was.id, room.men.some(m => m.id === was.id), 'he keeps it until he leaves');
    assert.equal(room.captainLeft, captainOf(room).id === was.id ? null : was.name);
  }
  const after = captainRetires(room);
  assert.ok(!after.men.some(m => m.id === captainOf(room).id));
  assert.ok(captainOf(after));
});

test('a conference tournament has one winner, and a road that agrees with it', () => {
  for (let i = 0; i < 200; i++) {
    const team = ncaaTeams[i % ncaaTeams.length];
    const { player: me } = ncaaSelection({ leagueState: null, team: team.id, standing: 1 + (i * 7) % 62, salt: String(i) });
    if (me.conf === 'Independent') { assert.equal(me.road, null); continue; }
    const lost = me.road.filter(g => !g.bye && !g.won);
    assert.equal(lost.length === 0, me.confChampion === team.id);
    if (!lost.length) assert.equal(me.bid, 'auto');
    assert.ok(me.road.every(g => g.bye || (g.score[0] > g.score[1]) === g.won));
    assert.equal(me.field.length, 16);
  }
  const { champion } = conferenceTournament([{ id: 'a' }, { id: 'b' }], 'a', () => 0);
  assert.equal(champion, 'a');
});

test('nobody has one penalty minute, or three', () => {
  for (let i = 0; i < 2000; i++) assert.ok(![1, 3].includes(penaltyMinutes({ pos: 'C', games: 1 + (i % 9), physicality: 40 + (i % 50) })));
});
