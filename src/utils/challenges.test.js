import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createServer } from 'vite';

// The club lists need Vite to load.
const vite = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { getTeamData } = await vite.ssrLoadModule('/src/data/teams.js');
const { CHALLENGES, challengeProgress, challengeStart, keptByClub, leagueToWin } = await vite.ssrLoadModule('/src/utils/challenges.js');
test.after(() => vite.close());

const at = (id, patch, ended) => challengeProgress({ ...challengeStart(id, 'Test Man'), ...patch }, ended);
const cup = (team) => ({ team, league: 'NHL', titleWon: true, awards: [] });
const won = (...leagues) => leagues.map(league => ({ league, champion: true }));

test('every challenge starts the man on its card', () => {
  for (const c of CHALLENGES) {
    const p = challengeStart(c.id, 'Test Man');
    assert.equal((p.coach || p).ovr, c.ovr, c.name);
    assert.equal(p.age, c.age);
    assert.ok(getTeamData(c.team, c.league), c.team);
    assert.equal(challengeProgress(p).state, 'on', c.name);
    for (const s of p.seasonHistory) assert.ok(getTeamData(s.team, s.league), `${s.league} ${s.team}`);
    // Or nobody calls him back up from a year in junior.
    if (c.contract?.elc) assert.equal(p.rights, c.team, c.name);
    if (p.draftPick) assert.ok(!p.peers.some(x => x.pick === p.draftPick), `${c.name}: two men went ${p.draftPick}`);
  }
});

test('a man with no name typed in gets one', () => assert.ok(challengeStart('last-run').name.trim()));

test('One Last Run ends with the career', () => {
  assert.equal(at('last-run', {}).state, 'on');
  assert.equal(at('last-run', {}, true).state, 'lost');
  assert.equal(at('last-run', { seasonHistory: [cup('TOR')] }, true).state, 'done');
});

test('Three Rings counts clubs, not Cups', () => {
  assert.equal(at('three-rings', { seasonHistory: [cup('CBJ'), cup('CBJ'), cup('EDM')] }).now, 2);
  assert.equal(at('three-rings', { seasonHistory: [cup('CBJ'), cup('DAL'), cup('EDM')] }).state, 'done');
});

test('One Sweater is over at another NHL club, and not in the minors', () => {
  assert.equal(at('one-sweater', { teamsPlayedFor: ['WHL:KEL', 'NHL:VAN', 'AHL:ABB'] }).state, 'on');
  assert.equal(at('one-sweater', { teamsPlayedFor: ['NHL:VAN', 'NHL:SEA'] }).state, 'lost');
  assert.equal(at('one-sweater', { teamsPlayedFor: ['NHL:VAN', 'NHL:SEA'], seasonHistory: [cup('VAN')] }).state, 'done');
});

test('medals: a junior one does not count, and Triple Gold wants gold', () => {
  const awards = (...a) => ({ stats: { awards: a } });
  assert.equal(at('first-medal', awards('Gold, World Juniors 2028')).state, 'on');
  assert.equal(at('first-medal', awards('Bronze, World Championship 2031')).state, 'done');
  assert.equal(at('triple-gold', { ...awards('Silver, Winter Olympics 2030', 'Gold, World Championship 2031'), seasonHistory: [cup('ANA')] }).now, 2);
});

test('the coaches: five seasons for one, three leagues for the other', () => {
  const coach = (c) => ({ coach: { seasons: 0, history: [], ...c } });
  assert.equal(at('worst-to-first', coach({ seasons: 4 })).left, 1);
  assert.equal(at('worst-to-first', coach({ seasons: 5 })).state, 'lost');
  assert.equal(at('worst-to-first', coach({ seasons: 5, history: won('NHL') })).state, 'done');
  assert.equal(at('long-way-up', coach({ history: won('ECHL', 'NHL') })).now, 2);
  assert.equal(at('long-way-up', coach({ history: won('ECHL', 'AHL', 'NHL') })).state, 'done');
});

test('Both Sides waits for the coach after a Cup as a player, and only then', () => {
  assert.equal(at('both-sides', { seasonHistory: [cup('EDM')] }, true).state, 'on');
  assert.equal(at('both-sides', {}, true).state, 'lost');
  const coach = { seasons: 9, history: won('NHL') };
  assert.equal(at('both-sides', { seasonHistory: [cup('EDM')], coach }).state, 'done');
  assert.equal(at('both-sides', { coach }).state, 'lost');
});

test('a club in the league he still needs calls him, and One Sweater keeps him', () => {
  const p = challengeStart('long-way-up');
  const coach = (league, history) => ({ ...p, coach: { ...p.coach, job: { league }, history } });
  assert.equal(leagueToWin(coach('ECHL', [])), null);
  assert.equal(leagueToWin(coach('OHL', [])), 'ECHL');
  assert.equal(leagueToWin(coach('NHL', won('ECHL'))), 'AHL');
  assert.equal(leagueToWin(coach('NHL', won('ECHL', 'AHL'))), null);
  assert.equal(keptByClub(challengeStart('one-sweater')), true);
  assert.equal(keptByClub(challengeStart('three-rings')), false);
});
