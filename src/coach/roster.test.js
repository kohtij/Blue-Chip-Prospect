import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const load = (f) => vite.ssrLoadModule(`/src/${f}.js`);
const [R, D, W, P, N] = await Promise.all(['coach/roster', 'coach/draft', 'utils/world', 'utils/peers', 'data/names'].map(load));
test.after(() => vite.close());

const start = (league, team, more) => {
  const peers = P.createDraftClass(16, 28, 'C', {});
  return {
    age: 30, pos: 'C', team, league, peers, leagueState: {}, rooms: {}, stats: { seasonsPlayed: 0 }, world: W.newWorld(),
    coach: { since: 2026, seasons: 0, men: [], prospects: [], job: { league, team, seasons: 0 }, ...more }
  };
};
const summerOf = (p, league, team, dev = 50) => {
  const y = R.endCoachedYear(p, p.coach, { league, team, dev, peers: P.advancePeers(p.peers) });
  const made = W.nextSummer(y.played, p, y.peers, { state: p.leagueState });
  return { ...p, ...made, peers: y.peers, age: p.age + 1, coach: { ...p.coach, men: y.men, seasons: p.coach.seasons + 1, job: { ...p.coach.job, seasons: p.coach.job.seasons + 1 } } };
};
const room = (p, league, team) => {
  const r = R.roomForSeason(p, p.coach, { league, team, year: 2026 + p.coach.seasons });
  return [{ ...p, coach: { ...p.coach, men: r.men, prospects: r.prospects } }, r];
};

test("a coach's men are the club's men in the world, twenty of them, every season", () => {
  for (const [league, team] of [['NHL', 'MTL'], ['OHL', 'LDN'], ['SHL', 'FBK']]) {
    let p = start(league, team); let r;
    let stayed = 0;
    for (let year = 0; year < 5; year++) {
      const before = p.coach.men;
      [p, r] = room(p, league, team);
      assert.equal(r.men.length, 20, `${league} has twenty men`);
      const names = r.men.map(m => N.surnameOf(m.name));
      const brothers = r.men.filter(m => W.worldMan(p, m.worldId)?.bro).length;
      assert.ok(new Set(names).size >= 20 - brothers, `no two surnames alike: ${names}`);
      assert.equal(r.men.filter(m => m.captain).length, 1);
      for (const m of r.men) {
        if (m.peerId) continue;
        const w = W.worldMan(p, m.worldId, m.name);
        assert.deepEqual([w.age, w.ovr, w.now], [m.age, m.ovr, { league, team }]);
      }
      if (year) {
        stayed += r.men.filter(m => before.some(b => b.id === m.id)).length;
        for (const m of r.men) { const b = before.find(x => x.id === m.id); if (b) { assert.equal(m.age, b.age + 1); assert.equal(m.trust, b.trust); } }
      }
      // One man has had enough of him, and is gone next season.
      const angry = r.men.find(m => !m.captain && !m.peerId);
      p = { ...p, coach: { ...p.coach, men: p.coach.men.map(m => (m === angry ? { ...m, trust: 5 } : m)) } };
      p = summerOf(p, league, team);
      assert.notEqual(W.worldMan(p, angry.worldId, angry.name)?.now?.team, team);
    }
    assert.ok(stayed / 80 > 0.4, `${stayed} of 80 stayed on in the ${league}`);
  }
});

test('a deadline deal and a call-up move real men both ways', () => {
  let p = start('NHL', 'MTL'); let r;
  [p, r] = room(p, 'NHL', 'MTL');
  const deal = R.deadlineDeal(p, r.men, { league: 'NHL', team: 'MTL', strength: 0.5, buyer: true });
  assert.equal(W.worldMan(p, deal.in.worldId, deal.in.name).now.team, 'MTL');
  assert.notEqual(W.worldMan(p, deal.out.worldId, deal.out.name).now.team, 'MTL');
  assert.equal(deal.men.length, 20);
  const up = R.callUpKid(p, deal.men, { league: 'NHL', team: 'MTL' });
  if (!up) return;
  assert.ok(up.in.ovr > up.out.ovr);
  assert.equal(W.worldMan(p, up.out.worldId, up.out.name).now.league, 'AHL');
});

test('his club takes the man he backed at the NHL draft, and a junior pick joins the world with the club', () => {
  let p = start('NHL', 'MTL');
  const called = W.calledThisJune(p);
  const at = called.find(m => m.draftedBy === 'MTL').pick;
  const kids = D.prospectsFor('NHL', { league: 'NHL', year: 2026, real: D.realKids(p, 'NHL', { league: 'NHL', team: 'MTL', pick: at }) });
  assert.equal(new Set(kids.map(k => k.man.worldId)).size, 3);
  for (const k of kids) assert.ok(k.man.pick >= at && k.man.pick < at + 12);
  const him = kids.find(k => k.man.pick !== at).man;
  W.swapPicks(p, him.worldId, at);
  const now = W.calledThisJune(p);
  assert.equal(now[at - 1].id, him.worldId);
  assert.equal(now[at - 1].draftedBy, 'MTL');
  assert.deepEqual(now.map(m => m.pick), called.map(m => m.pick));

  p = start('OHL', 'LDN');
  const [kid] = D.prospectsFor('OHL', { league: 'OHL', year: 2026 });
  p.coach.prospects = [{ man: kid.man, drafted: 2026, arrives: 2026, backed: true, club: 'OHL:LDN' }];
  const [after, r] = room(p, 'OHL', 'LDN');
  assert.equal(r.draftee?.name, kid.man.name);
  assert.equal(r.draftee.trust, 62);
  assert.equal(W.worldMan(after, r.draftee.worldId, kid.man.name).juniorTeam, 'LDN');
  assert.equal(after.coach.prospects.length, 0);
});

test('the room of a coach saved before the world knew his men comes with him', () => {
  const made = (p) => R.roomForSeason(p, p.coach, { league: 'SHL', team: 'FBK', year: 2026 }).men
    .map(({ worldId, ...m }, i) => ({ ...m, id: `c${i}`, name: `Test${worldId} ${m.name.split(' ').at(-1)}`, trust: 60 }));
  // Saved in the middle of a season, and saved in the summer.
  let p = start('SHL', 'FBK');
  p.coach.men = made(p);
  p = summerOf(p, 'SHL', 'FBK');
  let [, r] = room(p, 'SHL', 'FBK');
  assert.ok(r.men.filter(m => /^c\d/.test(m.id)).length >= 8, 'most of them are still here');
  assert.equal(r.men.length, 20);

  p = start('SHL', 'FBK', { seasons: 1 });
  p.coach.job.seasons = 1;
  p.coach.men = made(p);
  const was = p.coach.men;
  [, r] = room(p, 'SHL', 'FBK');
  const same = r.men.filter(m => was.some(b => b.id === m.id));
  assert.ok(same.length >= 14);
  for (const m of same) assert.equal(m.age, was.find(b => b.id === m.id).age + 1);
});
