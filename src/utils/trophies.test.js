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
