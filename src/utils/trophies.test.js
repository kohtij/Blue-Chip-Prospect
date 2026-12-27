import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { LEAGUE_AWARDS, RENAMED_AWARDS, awardsFor, renameAwards } = await server.ssrLoadModule('/src/data/leagueAwards.js');
const { MEDAL_IMAGES, PLAYOFF_TROPHY_IMAGES, getAwardImage, getPlayoffTrophyImage } = await server.ssrLoadModule('/src/data/awards.js');
const { EXTRA_LEAGUES } = await server.ssrLoadModule('/src/data/euroLeagues.js');
const { FIRST_PLACE } = await server.ssrLoadModule('/src/coach/legacy.js');
test.after(() => server.close());

const drawn = (src) => src && existsSync(`public${src}`);
const leagues = [...Object.keys(LEAGUE_AWARDS), ...Object.keys(EXTRA_LEAGUES)];
const NHL_ART = new Set(Object.values(LEAGUE_AWARDS.NHL).map(getAwardImage));

test('every award in every league has a drawing, and none outside the NHL has the NHL\'s', () => {
  for (const lg of leagues) {
    for (const name of Object.values(awardsFor(lg))) {
      const src = getAwardImage(name);
      assert.ok(drawn(src), `${name}: ${src}`);
      if (lg !== 'NHL') assert.ok(!NHL_ART.has(src), `${name} has an NHL trophy`);
    }
    assert.ok(drawn(getPlayoffTrophyImage(lg)), lg);
  }
  for (const src of [...Object.values(PLAYOFF_TROPHY_IMAGES), ...Object.values(MEDAL_IMAGES)]) assert.ok(drawn(src), src);
});

test('the coach\'s trophies are drawn, and named as the players\' are', () => {
  for (const [lg, name] of Object.entries(FIRST_PLACE)) {
    assert.ok(drawn(getAwardImage(name)), name);
    assert.ok(awardsFor(lg).regular.startsWith(name), `${lg}: ${name}`);
  }
  for (const name of ['Jack Adams Award', 'Louis A. R. Pieri Award', 'SPHL Coach of the Year', 'DEL Regular-Season Title']) assert.ok(drawn(getAwardImage(name)), name);
});

test('a name only ever changes to one the game gives out now', () => {
  const now = new Set(leagues.flatMap(lg => Object.values(awardsFor(lg))).concat('Anton Cup'));
  for (const [old, name] of Object.entries(RENAMED_AWARDS)) {
    assert.ok(now.has(name), name);
    assert.ok(!now.has(old), `${old} is still in use`);
  }
});

test('an old career gets the new names, with or without the year in front', () => {
  const old = { awards: ['2027 Honkens Trophy (SHL Best Goaltender)', 'Hart Trophy'], seasonHistory: [{ awards: ['ECHL Playoff MVP'], pts: 40 }] };
  assert.deepEqual(renameAwards(old), {
    awards: ['2027 Honken Trophy (SHL Best Goaltender)', 'Hart Trophy'],
    seasonHistory: [{ awards: ['June M. Kelly Award (ECHL Playoff MVP)'], pts: 40 }]
  });
});

test('the retirement screen counts everything in the trophy case', async () => {
  const { careerOf, countCase } = await server.ssrLoadModule('/src/utils/careerPage.js');
  const { computeCareerScore } = await server.ssrLoadModule('/src/utils/careerScore.jsx');
  const { shelfOf } = await server.ssrLoadModule('/src/coach/legacy.js');
  const count = (seasonHistory) => { const p = { pos: 'G', ovr: 80, stats: {}, seasonHistory }; const c = careerOf(p, computeCareerScore(p)); return [c.titles, c.awards]; };
  const s = (year, league, awards, more) => ({ year, team: 'TOR', league, games: 50, awards, ...more });
  assert.deepEqual(count([s(2029, 'OHL', ['2030 Bronze, World Juniors']), s(2033, 'NHL', ['Silver, Winter Olympics']), s(2036, 'NHL', ["Presidents' Trophy", 'William M. Jennings Trophy', 'NHL All-Star Game'])]), [0, 4]);
  assert.deepEqual(count([s(2029, 'OHL', ['2030 Memorial Cup'], { titleWon: true }), s(2036, 'NHL', ['2037 Stanley Cup'], { titleWon: true })]), [3, 0]);
  assert.deepEqual(countCase(shelfOf({ history: [{ year: 2036, league: 'NHL', place: 1, champion: true, cup: 'Stanley Cup' }], awards: [{ year: 2036, name: 'Jack Adams Award', league: 'NHL' }] })), { titles: 1, awards: 2 });
});

test('every medal adds to the career score, and a club trophy a little', async () => {
  const { computeCareerScore } = await server.ssrLoadModule('/src/utils/careerScore.jsx');
  const score = (...awards) => computeCareerScore({ pos: 'G', ovr: 80, stats: {}, seasonHistory: [{ year: 2036, team: 'TOR', league: 'NHL', games: 50, awards }] }).total;
  const none = score();
  assert.equal(score('Silver, Winter Olympics') - none, 120);
  assert.equal(score('Bronze, World Juniors', 'Gold, World Championship') - none, 130);
  assert.equal(score('William M. Jennings Trophy', "Presidents' Trophy") - none, 75);
});
