import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { handOutLetters } from './letters.js';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = (f) => vite.ssrLoadModule(`/src/utils/${f}.js`);
const [W, R, P] = await Promise.all(['world', 'roster', 'peers'].map(load));
test.after(() => vite.close());

test('a captain keeps the C, and an alternate takes over when he goes', () => {
  const club = (men) => men.map(([id, age, ovr, letter, pos = 'C']) => ({ id, age, ovr, letter, pos, at: 'NHL:MTL' }));
  const first = handOutLetters(club([[1, 30, 80], [2, 28, 85], [3, 21, 90], [4, 33, 70], [5, 31, 88, null, 'G']]));
  assert.deepEqual([...first], [[2, 'C'], [1, 'A'], [4, 'A']]);
  const next = handOutLetters(club([[1, 31, 78, 'A'], [3, 22, 91], [4, 34, 69, 'A'], [6, 29, 89]]));
  assert.equal(next.get(1), 'C');
  assert.equal(next.get(4), 'A');
  assert.equal(next.get(6), 'A');
  const his = handOutLetters(club([[1, 31, 78], [6, 29, 89]]), { at: 'NHL:MTL', letter: 'C' });
  assert.ok(![...his.values()].includes('C'));
});

test('each club picks its captain its own way, and not always its best man', () => {
  const picks = (team) => {
    let best = 0;
    for (let k = 0; k < 200; k++) {
      const men = Array.from({ length: 18 }, (_, i) => ({ id: `${k}-${i}`, pos: 'C', age: 22 + (i * 5 + k) % 14, ovr: 86 - i, at: `NHL:${team}` }));
      const c = men.find(m => handOutLetters(men).get(m.id) === 'C');
      assert.ok(c.ovr > 74, 'he plays every night');
      if (men.filter(m => m.ovr > c.ovr).length < 2) best += 1;
    }
    return best / 200;
  };
  const [stars, veterans, room] = ['TOR', 'BOS', 'VAN'].map(picks);
  assert.ok(stars > 0.7 && veterans < 0.5 && room < 0.5, JSON.stringify({ stars, veterans, room }));
});

test('every NHL club has a captain and two alternates each year, and the ones who retire are written down', () => {
  let p = {
    age: 20, pos: 'C', name: 'Test Player', team: 'MTL', league: 'NHL', draftTeam: 'MTL', draftPick: 1, draftYear: 2026,
    peers: P.createDraftClass(16, 28, 'C', {}), leagueState: {}, rooms: {}, stats: { seasonsPlayed: 0 }, world: W.newWorld()
  };
  p = { ...p, rooms: R.ensureClub(p, { teamId: 'MTL', league: 'NHL', find: W.signer(p) }).rooms };
  let gone = 0; let captains = 0;
  for (let year = 0; year < 10; year++) {
    const peers = P.advancePeers(p.peers);
    p = { ...p, isCaptain: year > 6, peers, ...W.nextSummer(W.playSeason(p), p, peers, { state: p.leagueState }), age: p.age + 1, stats: { seasonsPlayed: year + 1 } };
    p = { ...p, rooms: R.summerAtClubs(p, { find: W.signer(p) }).rooms };
    for (const team of ['BOS', 'MTL', 'VAN', 'UTA']) {
      const { c, a } = W.lettersAt(p, 'NHL', team);
      assert.ok(c?.name && a.length === 2, `${team}, year ${year}: ${JSON.stringify({ c, a })}`);
      assert.equal(new Set([c, ...a].map(m => m.id ?? 'you')).size, 3);
      assert.ok([c, ...a].every(m => m.you || m.pos !== 'G'));
      if (team === 'MTL') {
        assert.equal(!!c.you, year > 6);
        const room = R.captainOf(p.rooms['NHL:MTL'] || Object.values(p.rooms)[0]);
        if (!c.you && room?.worldId) assert.equal(c.name, room.name);
      }
    }
    const list = W.retiredThisSummer(p);
    assert.ok(list.every(m => m.name && !W.worldMan(p, m.id, m.name)));
    gone += list.filter(m => m.league === 'NHL').length;
    captains += list.filter(m => m.letter === 'C').length;
  }
  assert.ok(gone > 50, `${gone} NHL men retired in ten years`);
  assert.ok(captains > 20, `${captains} captains retired in ten years`);
});

test('a captain who retires in his story is gone from the whole world', () => {
  let p = { age: 20, pos: 'C', name: 'Test Player', team: 'MTL', league: 'NHL', draftTeam: 'MTL', peers: [], leagueState: {}, rooms: {}, stats: { seasonsPlayed: 0 }, world: W.newWorld() };
  p = { ...p, rooms: R.ensureClub(p, { teamId: 'MTL', league: 'NHL', find: W.signer(p) }).rooms };
  const old = R.captainOf(Object.values(p.rooms)[0]);
  W.retireMan(p, old.worldId);
  assert.equal(W.worldMan(p, old.worldId), null);
  assert.deepEqual(W.retiredThisSummer(p).filter(m => m.id === old.worldId).map(m => [m.name, m.letter, m.team]), [[old.name, 'C', 'MTL']]);
});
