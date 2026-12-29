import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ logLevel: 'error', server: { middlewareMode: true, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true } });
const { nextInLife, lifeAfter } = await server.ssrLoadModule('/src/handlers/summer/privateLife.js');
const { askForRelease, homeLeagueOf } = await server.ssrLoadModule('/src/handlers/release.js');
const { handleEventChoice } = await server.ssrLoadModule('/src/handlers/handleEventChoice.js');
const { COMBINE_QUESTIONS, combineQuestions } = await server.ssrLoadModule('/src/data/combineQuestions.js');
const { getOpponentPool } = await server.ssrLoadModule('/src/data/teams.js');
await server.close();

test('his private life goes from one stage to the next, and never backwards on its own', () => {
  let p = { age: 20, stats: { seasonsPlayed: 2, earnings: 900000 } };
  const seen = [];
  for (let i = 0; i < 16; i++) {
    const [, event] = nextInLife(p) || [];
    if (event) {
      seen.push(event.title.replace(/^\S+ /, ''));
      p = { ...p, life: lifeAfter(p, event.choices[0].life) };
    }
    p = { ...p, age: p.age + 1, stats: { ...p.stats, seasonsPlayed: p.stats.seasonsPlayed + 1 } };
  }
  assert.deepEqual(seen, ['SOMEBODY NEW', 'THE RING', 'THE WEDDING', 'ANY DAY NOW', 'FIRST SKATES']);
});

/** Plays a choice through the real handler and says who he is and what comes next. */
function choose(player, event, choice, luck) {
  let p = player, next = null; const random = Math.random;
  Math.random = () => luck;
  try {
    handleEventChoice({ player, setPlayer: f => { p = typeof f === 'function' ? f(p) : f; }, setSeasonEvents() {}, setScreen() {}, activeEvent: event, proceedToNextScreen() { next = 'on'; },
      unlockAchievement() {}, triggerMinigame() {}, generateTraining() {}, setActiveEvent: e => { next = e; } }, choice);
  } finally { Math.random = random; }
  return [p, next];
}

test('a contract ends in the real order: the GM, a day on waivers, then a club', () => {
  const finn = { name: 'A Finn', nat: 'FIN', pos: 'LW', age: 26, ovr: 73, team: 'TOR', league: 'NHL', rights: 'TOR', contract: { salary: 2000000, years: 2, nhl: true }, relationships: { coach: 30, teammates: 50, media: 50 }, stats: { seasonsPlayed: 7, earnings: 0 }, storylines: {}, seasonHistory: [], fanStatus: 200 };
  const seg = { games: 14, avgToi: 9, league: 'NHL' };
  assert.equal(homeLeagueOf('FIN'), 'LIIGA');
  let meeting = null;
  for (let i = 0; i < 400 && !(meeting && meeting.choices[0].next.choices[0].next.title.includes('GOING HOME')); i++) meeting = askForRelease(finn, seg, 2030) || meeting;
  assert.equal(meeting.choices.length, 3);
  const [still, no] = choose(finn, meeting, meeting.choices[0], 0.99);
  assert.equal(still.team, 'TOR'); assert.equal(no, 'on');
  const [, wire] = choose(finn, meeting, meeting.choices[0], 0.01);
  assert.match(wire.title, /WAIVER WIRE/);
  const [, home] = choose(finn, wire, wire.choices[0], 0.5);
  const [after] = choose(finn, home, home.choices[0], 0.5);
  assert.equal(after.league, 'LIIGA');
  assert.ok(getOpponentPool('LIIGA').some(t => t.id === after.team));
  assert.equal(after.rights, null);
  assert.equal(after.contract.years, 1);
  // A regular the coach trusts has nothing to ask for.
  for (let i = 0; i < 200; i++) assert.equal(askForRelease({ ...finn, relationships: { coach: 70 } }, { games: 32, avgToi: 18, league: 'NHL' }, 2030), null);
  // Nobody goes home to Canada.
  for (let i = 0; i < 200; i++) assert.ok((askForRelease({ ...finn, nat: 'CAN' }, seg, 2030)?.choices || []).every(c => !/Go Home/.test(c.label)));
});

test('the Combine has ten questions for each position, each with an answer for every GM', () => {
  for (const pos of ['LW', 'RW', 'C', 'LD', 'RD', 'G']) {
    const list = combineQuestions(pos);
    assert.ok(list.length >= 10, pos);
    for (const x of list) assert.deepEqual(x.answers.map(a => a.trait).sort(), ['GRIT', 'STAR', 'TEAM']);
  }
  assert.equal(Object.keys(COMBINE_QUESTIONS).length, 4);
});
