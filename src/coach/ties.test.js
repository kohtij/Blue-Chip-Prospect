import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const [T, E, D, W, R] = await Promise.all(['/src/coach/ties.js', '/src/coach/engine.js', '/src/data/teams.js', '/src/utils/world.js', '/src/utils/roster.js'].map(f => vite.ssrLoadModule(f)));
test.after(() => vite.close());

const clubsOf = (lg) => D.getOpponentPool(lg).map((t, i) => ({ id: t.id, p: i / 40 }));
const fresh = { ovr: 50, reputation: 60, history: [], job: null };
const man = (over = {}) => ({ name: 'Test Man', nat: 'CAN', teamsPlayedFor: [], rooms: {}, stats: { seasonsPlayed: 0 }, world: W.newWorld(), peers: [], leagueState: {}, ...over });
const call = (player, coach = fresh, legend = false) => {
  const t = T.tiesFor({ player, coach, clubsOf, legend });
  return { ...t, offers: T.withTies(player, coach, E.jobOffers({ reputation: coach.reputation, ovr: 50, clubsByLeague: t.clubsByLeague, known: t.known, leagues: t.leagues, exclude: coach.job?.team })) };
};

test('a first job is in North America for a North American, and can be at home for a European', () => {
  for (let i = 0; i < 60; i++) {
    for (const nat of ['CAN', 'USA']) {
      const { offers } = call(man({ nat }));
      assert.equal(offers.length, 3);
      assert.ok(offers.every(o => ['ECHL', 'USHL', 'SPHL'].includes(o.league)), offers.map(o => o.league).join());
    }
    assert.ok(call(man({ nat: 'SWE' })).offers.some(o => ['ALLSV', 'J20'].includes(o.league)));
    assert.ok(call(man({ nat: 'CZE' })).offers.some(o => o.league === 'CZECH'));
    // Anywhere without a league of its own still gets three calls.
    assert.equal(call(man({ nat: 'KAZ' })).offers.length, 3);
  }
});

test('an old club calls first, even a junior one a rung above him', () => {
  for (let i = 0; i < 30; i++) {
    const { offers } = call(man({ teamsPlayedFor: ['OHL:LDN', 'NHL:BOS'] }));
    const old = offers.filter(o => o.old);
    assert.deepEqual(old.map(o => `${o.league}:${o.team}`), ['OHL:LDN'], 'the NHL club waits until his name is big enough');
  }
  // Later on his old NHL clubs call too, about every other summer.
  const nhl = Array.from({ length: 200 }, () => call(man({ teamsPlayedFor: ['NHL:BOS'] }), { ...fresh, reputation: 800, history: [{}], job: { team: 'TOR', league: 'NHL' } }).offers.some(o => o.old)).filter(Boolean).length;
  assert.ok(nhl > 70 && nhl < 150, `${nhl} of 200`);
});

test('a Hall of Famer gets one good bench on day one, and only then', () => {
  for (let i = 0; i < 30; i++) {
    const { offers } = call(man(), fresh, true);
    assert.equal(offers.filter(o => o.hall && o.league === 'AHL').length, 1);
    assert.equal(offers.filter(o => o.league === 'AHL').length, 1);
    assert.equal(call(man({ nat: 'SWE' }), fresh, true).offers.filter(o => o.hall && o.league === 'SHL').length, 1);
    assert.ok(!call(man(), { ...fresh, history: [{}], job: { team: 'X', league: 'ECHL' } }, true).offers.some(o => o.hall));
  }
});

test('an old teammate who runs a club calls, and one he never got on with does not', () => {
  const [a, b] = D.getOpponentPool('ECHL').map(t => t.id);
  const gms = { [`ECHL:${a}`]: { name: 'Friend', trust: 60, with: { team: 'BOS', league: 'NHL' } }, [`ECHL:${b}`]: { name: 'Foe', trust: 40, with: { team: 'BOS', league: 'NHL' } } };
  for (let i = 0; i < 60; i++) {
    const { offers, cold } = call(man(), { ...fresh, gms });
    assert.equal(offers.find(o => o.team === a && o.league === 'ECHL')?.gm?.name, 'Friend');
    assert.ok(!offers.some(o => o.team === b && o.league === 'ECHL'));
    assert.deepEqual([cold.name, cold.league, cold.team], ['Foe', 'ECHL', b]);
  }
  const { gms: more, hired } = T.hireFriend({ gms, friends: [{ name: 'Friend', trust: 60, with: {} }, { name: 'New', trust: 55, with: {} }], clubsByLeague: { ECHL: clubsOf('ECHL') } });
  assert.equal(hired.name, 'New', 'nobody runs two clubs');
  assert.equal(Object.keys(more).length, 3);
});

test('the junior club he owns has a bench for him, and is never a surprise offer', () => {
  const owner = man({ club: { team: 'LDN', league: 'OHL' }, teamsPlayedFor: ['OHL:LDN'] });
  assert.deepEqual([T.ownBench(owner, fresh).own, T.ownBench(owner, fresh).trait], [true, 'own']);
  assert.equal(T.ownBench(owner, { ...fresh, job: { own: true } }), null);
  assert.equal(T.ownBench(man(), fresh), null);
  for (let i = 0; i < 30; i++) assert.ok(!call(owner, { ...fresh, reputation: 130 }).offers.some(o => o.team === 'LDN' && o.league === 'OHL'));
});

test('an old coach can run a club too, and an old NHL teammate can buy one', () => {
  const p = man({ teamsPlayedFor: ['OHL:LDN', 'NHL:BOS'], storylines: { metCoaches: ['OHL:LDN:Junior Coach', 'NHL:BOS:Pro Coach', 'NHL:TOR:Never His'] } });
  // A career from before they were kept: the coaches he met at clubs he played for.
  assert.deepEqual(T.coachFriends(p).map(c => c.name), ['Junior Coach', 'Pro Coach']);
  const filed = R.fileCoach(R.fileCoach([], { name: 'A' }, 70, { team: 'BOS', league: 'NHL' }), { name: 'A' }, 30, { team: 'BOS', league: 'NHL' });
  assert.deepEqual(filed.map(c => c.trust), [30], 'how they stood at the end is what counts');
  assert.deepEqual(T.coachFriends({ ...p, oldCoaches: filed }).map(c => c.name), ['A']);
  const lists = { NHL: clubsOf('NHL'), OHL: clubsOf('OHL'), NCAA: clubsOf('NCAA') };
  const mate = { name: 'Mate', trust: 60, with: { team: 'BOS', league: 'NHL' } };
  const hires = (f) => Array.from({ length: 200 }, () => T.hireFriend({ friends: [f], clubsByLeague: lists }).hired);
  assert.ok(hires(T.coachFriends(p)[0]).every(h => h.league !== 'NHL' && !h.owns), 'his junior coach never lands in the NHL');
  const mates = hires(mate);
  assert.ok(mates.some(h => h.owns) && mates.every(h => !h.owns || h.league === 'OHL'));
  assert.equal(E.startingBars('patient', 'tactician', 'OHL', { gm: { owns: true } }).owner - E.startingBars('patient', 'tactician', 'OHL').owner, 20);
});
