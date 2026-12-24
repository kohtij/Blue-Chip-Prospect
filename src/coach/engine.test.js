import { test } from 'node:test';
import assert from 'node:assert/strict';
import { callStands, exitCall, jobRank, outgrown,
  OFFER_TRAITS, momentOdds, ATTRS, CAMP_CARDS, attrsOf, coachOvr, drawCamps, raiseAttrs, startingAttrs, systemFit, OVR_CAP, drawExtraEvent, driftTrust, gmFollows, gripeFor, leaversOf, lineupOf, rosterStrength, summerOwner, drawLateEvent, eventFits, ownerTarget, storiesAfter, applyEffects, castOf, salaryFor, startingBars, coachBonus, coachOfYear, drawCards, fillText, jobOffers, leaguesFor, namesOf,
  drawMoment, newSeason, playDecider, playSegment, playSeries, playoffStart, repTier, resolveOption, reviewSeason, standings, targetFor, teamRatings, firingAfter, callUpChance, parentOfferChance
} from './engine.js';
import { DECIDERS, EVENTS, GRIPES, MOMENTS, SYSTEMS, mainAttr, playedAttr } from './data.js';
import { archetypeCards } from '../data/archetypes.js';

// The same numbers every run, so a failure can be replayed.
const seeded = (n) => () => { n = (n + 0x6D2B79F5) | 0; let t = Math.imul(n ^ (n >>> 15), 1 | n); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const league = (n, p = () => 0.5) => Array.from({ length: n }, (_, i) => ({ id: `T${i}`, p: p(i) }));

test('a middling club rates 70, and its units sit near that', () => {
  const r = teamRatings(0.5, 'BOS');
  assert.equal(r.team, 70);
  for (const k of ['forwards', 'defence', 'goaltending']) assert.ok(Math.abs(r[k] - 70) <= 6, k);
});

test('a bigger name gets offers from bigger leagues', () => {
  assert.ok(leaguesFor(20).includes('ECHL'));
  assert.ok(!leaguesFor(20).includes('AHL'));
  assert.ok(leaguesFor(300).includes('AHL'));
  assert.ok(!leaguesFor(300).includes('ECHL'));
  assert.ok(leaguesFor(700).includes('NHL'));
});

test('three offers, from different clubs, never the one he is leaving', () => {
  const clubsByLeague = { ECHL: league(10), USHL: league(10), SPHL: league(10), ICEHL: league(10) };
  const offers = jobOffers({ reputation: 20, ovr: 50, clubsByLeague, exclude: 'T0', rand: seeded(3) });
  assert.equal(offers.length, 3);
  assert.equal(new Set(offers.map(o => `${o.league}:${o.team}`)).size, 3);
  for (const o of offers) {
    assert.ok(leaguesFor(20).includes(o.league));
    assert.notEqual(o.team, 'T0');
    assert.ok(o.years >= 2 && o.salary > 0);
  }
});

test('the owner sets the target from the projection', () => {
  assert.equal(targetFor(10, 'accept', 32), 10);
  assert.equal(targetFor(10, 'promise', 32), 8);
  assert.equal(targetFor(2, 'promise', 32), 1);
  assert.equal(targetFor(31, 'patience', 32), 31);
});

test('every club plays the whole schedule and the table is in order', () => {
  const rand = seeded(7);
  let s = newSeason({ clubs: league(16, i => i / 15), team: 'T3', games: 68, rand });
  for (let i = 0; i < 3; i++) s = playSegment(s, 0.4, rand);
  const table = standings(s);
  assert.equal(table.length, 16);
  for (const r of table) assert.equal(r.w + r.l + r.otl, 68);
  table.forEach((r, i) => {
    assert.equal(r.place, i + 1);
    if (i) assert.ok(table[i - 1].pts >= r.pts);
  });
});

test('a strong club finishes above a weak one over time', () => {
  const rand = seeded(11);
  let strong = 0, weak = 0;
  for (let n = 0; n < 20; n++) {
    let s = newSeason({ clubs: league(16, i => (i === 0 ? 0.85 : i === 1 ? 0.15 : 0.5)), team: 'T5', games: 68, rand });
    for (let i = 0; i < 3; i++) s = playSegment(s, 0.5, rand);
    const t = standings(s);
    strong += t.find(r => r.id === 'T0').place;
    weak += t.find(r => r.id === 'T1').place;
  }
  assert.ok(strong < weak);
});

test('a better coach does more, and a Tactician gets more from a fitting system', () => {
  const season = { system: 'forecheck', perk: null, edge: 0, help: 0, segment: 1, clubAge: 27.5, clubSeasons: 0,
    ratings: { forwards: 85, defence: 60, goaltending: 60 } };
  const coach = { ovr: 50, room: 50, archetype: 'tactician', season };
  assert.ok(coachBonus({ ...coach, ovr: 80 }) > coachBonus(coach));
  assert.ok(coachBonus(coach) > coachBonus({ ...coach, archetype: 'players' }));
});

test('a series ends when one side wins enough games', () => {
  const rand = seeded(5);
  let strongWins = 0;
  for (let n = 0; n < 200; n++) {
    const r = playSeries({ mine: 0.75, theirs: 0.35, bestOf: 7, rand });
    assert.equal(Math.max(r.wins, r.losses), 4);
    assert.equal(r.won, r.wins === 4);
    if (r.won) strongWins++;
  }
  assert.ok(strongWins > 150);
});

test('beating the target raises Coach OVR, up to the cap, and a bad year never lowers it', () => {
  const coach = { ovr: 60, reputation: 100, owner: 60, press: 50, room: 50, archetype: 'tactician' };
  const good = reviewSeason({ coach, target: 10, place: 7, expectation: 'accept', roundsWon: 0, champion: false, league: 'AHL', rand: seeded(1) });
  assert.ok(good.ovr === 61 || good.ovr === 62);
  assert.ok(good.reputation > 100);
  const capped = reviewSeason({ coach: { ...coach, ovr: OVR_CAP }, target: 10, place: 1, expectation: 'accept', roundsWon: 4, champion: true, league: 'AHL', rand: seeded(1) });
  assert.equal(capped.ovr, OVR_CAP);
  const bad = reviewSeason({ coach, target: 5, place: 20, expectation: 'promise', roundsWon: 0, champion: false, league: 'AHL', rand: seeded(1) });
  assert.equal(bad.ovr, 60);
  assert.ok(bad.owner < coach.owner);
});

test('an owner who has run out of patience fires him', () => {
  const coach = { ovr: 55, reputation: 100, owner: 30, press: 40, room: 40, archetype: 'tactician' };
  const r = reviewSeason({ coach, target: 4, place: 18, expectation: 'promise', roundsWon: 0, champion: false, league: 'ECHL', rand: seeded(2) });
  assert.equal(r.fired, true);
});

test('a season deals two events and a game moment, none of them seen in the last three seasons', () => {
  const recent = Object.fromEntries(EVENTS.slice(0, 6).map(e => [e.id, 2041]));
  for (let n = 0; n < 30; n++) {
    const cards = drawCards(recent, 2043, seeded(n));
    assert.deepEqual(cards.map(c => c.kind), ['event', 'moment', 'event']);
    assert.notEqual(cards[0].id, cards[2].id);
    for (const c of [cards[0], cards[2]]) assert.ok(!recent[c.id], c.id);
  }
});

// ── The room, the big nights and the end of the year ────────────────────────

const room = () => [
  { id: 'a', name: 'Al Captain', pos: 'C', age: 31, ovr: 74, trust: 50, captain: true },
  { id: 'b', name: 'Bo Star', pos: 'LW', age: 26, ovr: 80, trust: 50, captain: false },
  { id: 'c', name: 'Cy Kid', pos: 'RW', age: 19, ovr: 62, trust: 50, captain: false },
  { id: 'd', name: 'Di Vet', pos: 'LD', age: 35, ovr: 66, trust: 50, captain: false },
  { id: 'e', name: 'Ed Goalie', pos: 'G', age: 28, ovr: 72, trust: 50, captain: false }
];

test('the room has a captain, a star, a kid, a veteran and a goalie, all different men', () => {
  const cast = castOf(room());
  assert.deepEqual(cast, { captain: 'a', star: 'b', kid: 'c', vet: 'd', goalie: 'e' });
});

test('an event names the men it is about', () => {
  const names = namesOf(room(), castOf(room()));
  assert.equal(fillText('{goalie} let in four.', names), 'Ed Goalie let in four.');
  assert.equal(fillText('{captain_last} is late.', names), 'Captain is late.');
});

test("a call on a man changes what he thinks of the coach, and nobody else's view", () => {
  const coach = { room: 50, owner: 50, press: 50, archetype: 'tactician', men: room(), season: { edge: 0 } };
  const next = applyEffects(coach, { trust: { kid: 10 } }, castOf(room()));
  assert.equal(next.men.find(m => m.id === 'c').trust, 60);
  assert.equal(next.men.find(m => m.id === 'a').trust, 50);
});

test('an event that needs something from the room only comes up when the room has it', () => {
  const ctx = { men: room(), cast: castOf(room()) };
  const old = { ...ctx, men: room().map(m => (m.id === 'a' ? { ...m, age: 36 } : m)) };
  const ids = (c) => new Set(Array.from({ length: 200 }, (_, n) => drawCards({}, 2043, seeded(n), c).map(x => x.id)).flat());
  assert.ok(!ids(ctx).has('captain-last-year'));
  assert.ok(ids(old).has('captain-last-year'));
});

test('a series can stop at the deciding game, tied', () => {
  const rand = seeded(9);
  let deciders = 0;
  for (let n = 0; n < 300; n++) {
    const r = playSeries({ mine: 0.5, theirs: 0.5, bestOf: 7, rand, decider: true });
    if (r.decider) { deciders++; assert.equal(r.wins, 3); assert.equal(r.losses, 3); }
    else assert.equal(Math.max(r.wins, r.losses), 4);
  }
  assert.ok(deciders > 30);
});

test('the deciding game goes the way of the better call more often', () => {
  const rand = seeded(4);
  let good = 0, bad = 0;
  for (let n = 0; n < 400; n++) {
    if (playDecider({ mine: 0.5, theirs: 0.5, success: true, rand })) good++;
    if (playDecider({ mine: 0.5, theirs: 0.5, success: false, rand })) bad++;
  }
  assert.ok(good > bad + 40);
});

test('an owner gives a new coach a year, unless it is a disaster, and NHL owners are less patient', () => {
  const base = { ovr: 55, reputation: 100, owner: 40, press: 50, room: 40, archetype: 'tactician' };
  const args = { target: 8, place: 10, expectation: 'accept', roundsWon: 0, champion: false, rand: seeded(2) };
  assert.equal(reviewSeason({ ...args, coach: base, league: 'ECHL', jobSeasons: 0 }).fired, false);
  assert.equal(reviewSeason({ ...args, coach: { ...base, owner: 30 }, league: 'ECHL', jobSeasons: 1 }).fired, true);
  assert.equal(reviewSeason({ ...args, coach: { ...base, owner: 42 }, league: 'NHL', jobSeasons: 1 }).fired, true);
  assert.equal(reviewSeason({ ...args, coach: { ...base, owner: 42 }, league: 'AHL', jobSeasons: 1 }).fired, false);
});

test('coach of the year goes to the man who beat his target by most, under the league name', () => {
  const rand = seeded(6);
  let wins = 0;
  for (let n = 0; n < 200; n++) if (coachOfYear({ delta: 6, champion: false, league: 'NHL', rand })) wins++;
  assert.ok(wins > 60);
  assert.equal(coachOfYear({ delta: -1, champion: true, league: 'NHL', rand }), null);
  assert.equal(coachOfYear({ delta: 9, champion: false, league: 'NHL', rand: () => 0 }), 'Jack Adams Award');
  assert.equal(coachOfYear({ delta: 9, champion: false, league: 'SPHL', rand: () => 0 }), 'Coach of the Year');
});

test('the reputation ladder names the rung and what the next one opens', () => {
  assert.deepEqual(repTier(20), { label: 'Newcomer', at: 0, next: 120, nextLabel: 'Known', opens: 'major junior and Europe' });
  assert.equal(repTier(800).next, null);
});

test('every option on every card can be resolved, whichever way it goes', () => {
  for (const list of [EVENTS, MOMENTS, DECIDERS, Object.values(GRIPES)]) {
    for (const card of list) for (const o of card.options) {
      for (const r of [() => 0, () => 0.999]) {
        const res = resolveOption(o, 0, r);
        assert.ok(res.text, `${card.id}: ${o.label}`);
        assert.equal(typeof res.effects, 'object');
      }
    }
  }
});

test('the top seeds wait out a play-in round, and the rest meet their mirror seed', () => {
  const liiga = [{ teams: 8 }, { teams: 8 }, { teams: 4 }, { teams: 2 }];
  assert.deepEqual(playoffStart(3, 12, liiga), { round: 1, bye: true, opponentSeed: null });
  assert.deepEqual(playoffStart(5, 12, liiga), { round: 0, bye: false, opponentSeed: 12 });
  assert.deepEqual(playoffStart(8, 12, liiga), { round: 0, bye: false, opponentSeed: 9 });
  const nhl = [{ teams: 16 }, { teams: 8 }, { teams: 4 }, { teams: 2 }];
  assert.deepEqual(playoffStart(1, 16, nhl), { round: 0, bye: false, opponentSeed: 16 });
});

// ── Offers with a catch, and a world that keeps moving ──────────────────────

test('every offer comes with one upside or catch, and the money follows it', () => {
  const clubsByLeague = { ECHL: league(20), USHL: league(20), SPHL: league(20), ICEHL: league(20) };
  for (let n = 0; n < 20; n++) {
    for (const o of jobOffers({ reputation: 20, ovr: 50, clubsByLeague, rand: seeded(n) })) {
      const t = OFFER_TRAITS.find(x => x.id === o.trait);
      assert.notEqual(o.trait, 'own', 'only his own club comes with that');
      assert.ok(t, o.trait);
      assert.equal(o.salary, Math.round(salaryFor(o.league, 50) * (t.pay || 1) / 5000) * 5000);
    }
  }
});

test('a job starts the bars where its upside or catch puts them', () => {
  assert.deepEqual(startingBars('hotseat', 'tactician'), { owner: 45, room: 55, press: 50 });
  assert.deepEqual(startingBars('loyalroom', 'players'), { owner: 60, room: 75, press: 50 });
  assert.deepEqual(startingBars(undefined, 'tactician'), { owner: 60, room: 55, press: 50 });
});

test('a big market makes a name faster', () => {
  const coach = { ovr: 60, reputation: 100, owner: 60, press: 50, room: 50, archetype: 'tactician' };
  const args = { coach, target: 10, place: 6, expectation: 'accept', roundsWon: 1, champion: false, league: 'AHL', rand: seeded(1) };
  assert.ok(reviewSeason({ ...args, repScale: 1.3 }).repGain > reviewSeason(args).repGain);
});

test('a name is made by results: a season that only meets the target adds little', () => {
  const coach = { ovr: 55, reputation: 100, owner: 60, press: 50, room: 50, archetype: 'tactician' };
  const base = { coach, target: 10, place: 10, expectation: 'accept', roundsWon: 0, champion: false, league: 'ECHL', rand: seeded(3) };
  assert.ok(reviewSeason(base).repGain <= 2);
  assert.ok(reviewSeason({ ...base, madePlayoffs: true, roundsWon: 2 }).repGain >= 20);
});

test('a year without playoffs wears on the owner, even on target', () => {
  const coach = { ovr: 55, reputation: 100, owner: 60, press: 50, room: 50, archetype: 'tactician' };
  const base = { coach, target: 20, place: 20, expectation: 'accept', roundsWon: 0, champion: false, league: 'ECHL', rand: seeded(3) };
  assert.ok(reviewSeason(base).owner < 60);
  assert.ok(reviewSeason({ ...base, madePlayoffs: true }).owner >= 65);
});

test('after a big season the owner expects more, never past first', () => {
  assert.equal(ownerTarget({ projected: 10, lastDelta: 0, size: 32 }), 10);
  assert.equal(ownerTarget({ projected: 10, lastDelta: 5, size: 32 }), 8);
  assert.equal(ownerTarget({ projected: 2, lastDelta: 9, size: 32 }), 1);
  assert.equal(ownerTarget({ projected: 31, lastDelta: 0, shift: 2, size: 32 }), 31);
});

test('NHL clubs call less often than the rest of the rung', () => {
  const clubsByLeague = { AHL: league(32), NHL: league(32) };
  let nhl = 0, all = 0;
  for (let n = 0; n < 100; n++) for (const o of jobOffers({ reputation: 550, ovr: 60, clubsByLeague, rand: seeded(n) })) { all++; if (o.league === 'NHL') nhl++; }
  assert.ok(nhl / all < 0.4 && nhl > 0);
});

test('an NHL owner takes a miss harder, and a long spell anywhere wears thin', () => {
  const coach = { ovr: 60, reputation: 300, owner: 60, press: 50, room: 50, archetype: 'tactician' };
  const miss = { coach, target: 8, place: 11, expectation: 'accept', roundsWon: 0, champion: false, rand: seeded(3) };
  assert.ok(reviewSeason({ ...miss, league: 'NHL' }).owner < reviewSeason({ ...miss, league: 'AHL' }).owner);
  const fine = { coach, target: 8, place: 8, expectation: 'accept', roundsWon: 1, champion: false, madePlayoffs: true, league: 'AHL', rand: seeded(3) };
  assert.ok(reviewSeason({ ...fine, jobSeasons: 5 }).owner < reviewSeason({ ...fine, jobSeasons: 1 }).owner);
});

test('an NHL owner starts warier than one further down', () => {
  assert.ok(startingBars('patient', 'tactician', 'NHL').owner < startingBars('patient', 'tactician', 'AHL').owner);
});

test('at the top of the ladder only NHL clubs call', () => {
  assert.deepEqual(leaguesFor(800), ['NHL']);
  assert.deepEqual(leaguesFor(600), ['AHL', 'SHL', 'LIIGA', 'NCAA', 'NHL']);
});

test('market size comes with the club, not the draw', () => {
  const clubsByLeague = { NHL: [{ id: 'TOR', p: 0.5 }, { id: 'CBJ', p: 0.5 }, { id: 'DAL', p: 0.5 }], AHL: league(10) };
  for (let n = 0; n < 60; n++) {
    for (const o of jobOffers({ reputation: 800, ovr: 70, clubsByLeague, rand: seeded(n) })) {
      if (o.team === 'TOR') assert.notEqual(o.trait, 'smallmarket');
      if (o.team === 'CBJ') assert.notEqual(o.trait, 'bigmarket');
      if (o.team === 'DAL') assert.ok(!['bigmarket', 'smallmarket'].includes(o.trait));
    }
  }
});

// ── Stories that run across seasons, and events that read the table ─────────

test('a call can start a story about one man, kept by name', () => {
  const cast = castOf(room());
  const next = storiesAfter({}, { key: 'kidRising', role: 'kid' }, cast, room(), 2042);
  assert.deepEqual(next, { kidRising: { id: 'c', name: 'Cy Kid', year: 2042 } });
  assert.deepEqual(storiesAfter(next, null, cast, room(), 2042), next);
});

test('a story event waits a season, and needs its man in the room unless it is about him leaving', () => {
  const stay = { id: 'x', story: 'kidRising', text: '{story} again', options: [] };
  const gone = { id: 'y', story: 'oldStar', gone: true, text: '{story} is back', options: [] };
  const stories = { kidRising: { id: 'c', name: 'Cy Kid', year: 2042 }, oldStar: { id: 'zz', name: 'Old Star', year: 2042 } };
  const ctx = (year, men = room()) => ({ men, cast: castOf(men), stories, year });
  assert.equal(eventFits(stay, ctx(2042)), false);
  assert.equal(eventFits(stay, ctx(2043)), true);
  assert.equal(eventFits(stay, ctx(2043, room().filter(m => m.id !== 'c'))), false);
  assert.equal(eventFits(gone, ctx(2043)), true);
  assert.equal(eventFits({ ...gone, story: 'kidRising' }, ctx(2043)), false);
  assert.equal(namesOf(room(), castOf(room()), stories.kidRising).story_last, 'Kid');
});

test('the stretch run can bring an event about the table, when one fits', () => {
  const base = { men: room(), cast: castOf(room()), coach: { owner: 60, room: 50 }, stories: {}, year: 2043, league: 'AHL', size: 32, spots: 16 };
  for (let n = 0; n < 40; n++) {
    const id = drawLateEvent({}, 2043, seeded(n), { ...base, place: 1, target: 8 }, []);
    const ev = EVENTS.find(e => e.id === id);
    assert.ok(ev && ev.late && eventFits(ev, { ...base, place: 1, target: 8 }), id);
  }
  assert.equal(drawLateEvent({}, 2043, seeded(1), { ...base, place: 1, target: 8 }, EVENTS.filter(e => e.late).map(e => e.id)), null);
});

test('a call that works can start a story, and one that fails can start another', () => {
  const o = { odds: 0.5, effects: {}, result: 'ok', story: { key: 'a', role: 'kid' }, fail: { effects: {}, result: 'no', story: { key: 'b', role: 'kid' } } };
  assert.equal(resolveOption(o, 0, () => 0).story.key, 'a');
  assert.equal(resolveOption(o, 0, () => 0.99).story.key, 'b');
  assert.equal(resolveOption({ effects: {}, result: 'x', story: { key: 'c', role: 'vet' } }).story.key, 'c');
});

test('a man moved on is gone from the room and its stories', () => {
  const coach = { room: 50, owner: 50, press: 50, archetype: 'tactician', men: room(), season: { edge: 0 } };
  const next = applyEffects(coach, { leaves: 'star' }, castOf(room()));
  assert.equal(next.men.find(m => m.id === 'b').gone, true);
  assert.equal(castOf(next.men).star === 'b', false);
});

test('a story is told within three seasons or not at all', () => {
  const gone = { id: 'y', story: 'oldStar', gone: true, text: '{story}', options: [] };
  const stories = { oldStar: { id: 'zz', name: 'Old Star', year: 2040 } };
  assert.equal(eventFits(gone, { men: room(), cast: castOf(room()), stories, year: 2043 }), true);
  assert.equal(eventFits(gone, { men: room(), cast: castOf(room()), stories, year: 2044 }), false);
});

// ── Balance ─────────────────────────────────────────────────────────────────

// What a call is worth on average: each bar, the team's form and the men's views.
const worth = (o) => {
  const add = (acc, e = {}, w = 1) => {
    for (const k of ['room', 'owner', 'press', 'edge']) acc[k] += (e[k] || 0) * w;
    acc.trust += Object.values(e.trust || {}).reduce((a, b) => a + b, 0) * w;
    return acc;
  };
  // safety: how little the outcome can swing, so a gamble isn't counted as
  // worse than a sure thing just for being a gamble.
  const z = { room: 0, owner: 0, press: 0, edge: 0, trust: 0, safety: 0 };
  const swing = (x, y) => -(o.odds * (1 - o.odds)) * (x - y) ** 2;
  if (o.win !== undefined) return { ...z, edge: o.odds * o.win + (1 - o.odds) * o.lose, safety: swing(o.win, o.lose) };
  if (o.odds === undefined) return add(z, o.effects);
  const w = add(add(z, o.effects, o.odds), o.fail.effects, 1 - o.odds);
  const total = (e = {}) => (e.room || 0) + (e.owner || 0) + (e.press || 0) + (e.edge || 0) * 4 + Object.values(e.trust || {}).reduce((a, v) => a + v, 0);
  return { ...w, safety: swing(total(o.effects), total(o.fail.effects)) };
};

test('no call is better than the other on every count', () => {
  const beaten = [];
  for (const card of [...EVENTS, ...MOMENTS, ...DECIDERS, ...Object.entries(GRIPES).map(([id, g]) => ({ id, ...g }))]) {
    const ws = card.options.map(worth);
    ws.forEach((a, i) => ws.forEach((b, j) => {
      if (i === j) return;
      const keys = Object.keys(a);
      if (keys.every(k => a[k] >= b[k] - 1e-9) && keys.some(k => a[k] > b[k] + 1e-9)) beaten.push(`${card.id}: "${card.options[i].label}" beats "${card.options[j].label}"`);
    }));
  }
  assert.deepEqual(beaten, []);
});

test('the press and the fans get to the owner', () => {
  const base = { target: 10, place: 10, expectation: 'accept', roundsWon: 0, champion: false, madePlayoffs: true, league: 'AHL', rand: seeded(3) };
  const loved = reviewSeason({ ...base, coach: { ovr: 55, reputation: 100, owner: 50, press: 90, room: 50, archetype: 'tactician' } });
  const booed = reviewSeason({ ...base, coach: { ovr: 55, reputation: 100, owner: 50, press: 10, room: 50, archetype: 'tactician' } });
  assert.ok(loved.owner > booed.owner + 5);
});

test("an owner's goodwill fades over the summer, faster in the NHL", () => {
  assert.equal(summerOwner(100, 'AHL'), 90);
  assert.equal(summerOwner(100, 'NHL'), 83);
  assert.equal(summerOwner(30, 'AHL'), 34);
  assert.equal(summerOwner(50, 'NHL'), 50);
});

test('a well-rated coach is expected to add places of his own', () => {
  assert.equal(ownerTarget({ projected: 12, ovr: 50, size: 32 }), 12);
  assert.equal(ownerTarget({ projected: 12, ovr: 70, size: 32 }), 10);
  assert.equal(ownerTarget({ projected: 12, ovr: 85, lastDelta: 6, size: 32 }), 8);
});

test('three springs without playoffs at one club wear an owner out, whatever he expected', () => {
  const coach = { ovr: 55, reputation: 100, owner: 50, press: 50, room: 50, archetype: 'tactician' };
  const base = { coach, target: 23, place: 23, expectation: 'accept', roundsWon: 0, champion: false, league: 'WHL', rand: seeded(3) };
  const fresh = reviewSeason({ ...base, droughtYears: 1 }).owner;
  assert.ok(reviewSeason({ ...base, droughtYears: 3 }).owner <= fresh - 8);
  assert.ok(reviewSeason({ ...base, droughtYears: 4 }).owner < reviewSeason({ ...base, droughtYears: 3 }).owner);
});

// ── A full roster: who plays where, how good they are, and how they feel ────

// A 20-man roster drawn at strength p in the AHL, the way utils/roster draws
// a man: top of the lineup at 76 + (p - 0.5) * 22, less 16 for each step
// down, less 8 in the AHL.
const squad = (p, league = 'AHL') => {
  const shift = league === 'NHL' ? 0 : league === 'AHL' ? -8 : -14;
  const at = (share) => Math.round(76 + (p - 0.5) * 22 + shift - share * 16);
  const men = [];
  ['C', 'LW', 'RW'].forEach(pos => [0, 1, 2, 3].forEach(l => men.push({ id: `${pos}${l}`, name: `${pos} ${l}`, pos, age: 26, ovr: at(l / 4), trust: 50, archetype: pos === 'C' ? 'Playmaker' : 'Sniper' })));
  ['LD', 'RD'].forEach(pos => [0, 1, 2].forEach(l => men.push({ id: `${pos}${l}`, name: `${pos} ${l}`, pos, age: 27, ovr: at(l / 3), trust: 50, archetype: 'Shutdown' })));
  [0, 1].forEach(l => men.push({ id: `G${l}`, name: `G ${l}`, pos: 'G', age: 28, ovr: at(l / 2), trust: 50 }));
  return men;
};

test('the lineup: four lines of forwards, three pairs, a starter and a backup', () => {
  const l = lineupOf(squad(0.5));
  assert.deepEqual(l.C0, { unit: 'F', line: 0 });
  assert.deepEqual(l.RW3, { unit: 'F', line: 3 });
  assert.deepEqual(l.LD2, { unit: 'D', line: 2 });
  assert.deepEqual(l.G1, { unit: 'G', line: 1 });
});

test("the team's strength comes from its players, unit by unit", () => {
  for (const p of [0.3, 0.5, 0.75]) {
    const r = rosterStrength(squad(p), 'AHL');
    assert.ok(Math.abs(r.p - p) < 0.04, `${p} → ${r.p}`);
  }
  const weakG = squad(0.6).map(m => (m.pos === 'G' ? { ...m, ovr: m.ovr - 10 } : m));
  const r = rosterStrength(weakG, 'AHL');
  assert.ok(r.goaltending < r.forwards - 5);
  assert.ok(r.p < rosterStrength(squad(0.6), 'AHL').p);
});

test('an unhappy player plays below his rating, a happy one a little above', () => {
  const sulking = squad(0.5).map(m => (m.id === 'C0' ? { ...m, trust: 10 } : m));
  const thrilled = squad(0.5).map(m => (m.id === 'C0' ? { ...m, trust: 95 } : m));
  assert.ok(rosterStrength(sulking, 'AHL').forwards < rosterStrength(squad(0.5), 'AHL').forwards);
  assert.ok(rosterStrength(thrilled, 'AHL').p > rosterStrength(squad(0.5), 'AHL').p);
});

test('ice time, deployment and linemates move what a player thinks, and say why', () => {
  let men = squad(0.5);
  for (let n = 0; n < 6; n++) men = driftTrust(men, { system: 'trap', archetype: 'tactician' }, () => 0.99);
  const by = Object.fromEntries(men.map(m => [m.id, m]));
  assert.ok(by.LD0.trust > 50, 'a top-pair defenceman likes his minutes');
  assert.ok(by.LD2.trust < 45 && by.LD2.gripe === 'icetime', 'a third-pair man wants more ice');
  assert.ok(by.LW1.trust < 45 && by.LW1.gripe === 'deployment', 'a sniper hates the trap');
  assert.equal(by.G1.gripe, 'icetime');
  let linemates = squad(0.5);
  for (let n = 0; n < 3; n++) linemates = driftTrust(linemates, { system: 'fourlines', archetype: 'tactician' }, () => 0.01);
  assert.ok(linemates.some(m => m.gripe === 'linemates' || m.gripe === 'dislike'));
});

test("a Players' Coach takes half the grumbling", () => {
  const run = (archetype) => { let men = squad(0.5); for (let n = 0; n < 6; n++) men = driftTrust(men, { system: 'trap', archetype }, () => 0.99); return men.find(m => m.id === 'LD2').trust; };
  assert.ok(run('players') > run('tactician'));
});

test('the unhappiest man with a gripe gets his say, once a season', () => {
  const men = squad(0.5).map(m => (m.id === 'RW3' ? { ...m, trust: 30, gripe: 'icetime' } : m.id === 'LW2' ? { ...m, trust: 20, gripe: 'linemates' } : m));
  assert.equal(gripeFor(men, []), 'LW2');
  assert.equal(gripeFor(men, ['LW2']), 'RW3');
  assert.equal(gripeFor(men, ['LW2', 'RW3']), null);
});

test('a player who has given up on the coach asks to leave in the summer', () => {
  const men = squad(0.5).map(m => (m.id === 'C1' ? { ...m, trust: 18 } : m));
  assert.deepEqual(leaversOf(men), ['C1']);
});

test('the GM takes the coach\'s word on a pick more often the more the owner trusts him', () => {
  const rate = (owner) => Array.from({ length: 400 }, (_, n) => gmFollows(owner, seeded(n))).filter(Boolean).length / 400;
  assert.ok(rate(90) > rate(30));
  assert.ok(rate(30) > 0.5);
});

test('a story that is due is told first, most of the time', () => {
  const stories = { kidRising: { id: 'c', name: 'Cy Kid', year: 2042 } };
  const ctx = { men: room(), cast: castOf(room()), coach: { owner: 60, room: 50 }, stories, year: 2043, league: 'AHL' };
  let first = 0;
  for (let n = 0; n < 200; n++) if (drawCards({}, 2043, seeded(n), ctx)[0].id === 'kid-rising') first++;
  assert.ok(first > 140, String(first));
});

test('a second call in a stretch is a fresh event, not one already dealt or recently seen', () => {
  const ctx = { men: room(), cast: castOf(room()), coach: { owner: 60, room: 50 }, stories: {}, year: 2043, league: 'AHL' };
  const seen = Object.fromEntries(EVENTS.slice(0, 10).map(e => [e.id, 2042]));
  for (let n = 0; n < 50; n++) {
    const id = drawExtraEvent(seen, 2043, seeded(n), ctx, ['bubble', 'mentor']);
    const ev = EVENTS.find(e => e.id === id);
    assert.ok(ev && !ev.late && !seen[id] && !['bubble', 'mentor'].includes(id) && eventFits(ev, ctx), id);
  }
});

test('system fit reads only the three units, whatever else the ratings carry', () => {
  const units = { forwards: 70, defence: 60, goaltending: 50 };
  for (const sys of SYSTEMS) assert.equal(systemFit(sys.id, { ...units, team: 99, p: 0.4 }), systemFit(sys.id, units), sys.id);
});

test('a second call tells a story that is due before anything else, most of the time', () => {
  const men = room();
  const cast = castOf(men);
  const ctx = { men, cast, coach: { owner: 60, room: 50 }, stories: { kidRising: { id: cast.kid, name: 'A Kid', year: 2042 } }, year: 2043, league: 'AHL' };
  let told = 0;
  for (let n = 0; n < 100; n++) if (drawExtraEvent({}, 2043, seeded(n), ctx, []) === 'kid-rising') told++;
  assert.ok(told > 70, `told ${told} of 100`);
});

test('taking the C off the captain hands it to another senior man', () => {
  const men = room();
  const cast = castOf(men);
  const after = applyEffects({ men, room: 50, owner: 50, press: 50 }, { stripC: 'captain' }, cast);
  const caps = after.men.filter(m => m.captain);
  assert.equal(caps.length, 1);
  assert.notEqual(caps[0].id, cast.captain);
  assert.notEqual(caps[0].pos, 'G');
});

test('junior and college clubs never come with a young core, since every player there is young', () => {
  const clubsByLeague = { USHL: league(20) };
  for (let n = 0; n < 60; n++) for (const o of jobOffers({ reputation: 20, ovr: 50, clubsByLeague, rand: seeded(n) })) assert.notEqual(o.trait, 'youngcore');
});

test('events about grown-up lives and pro contracts stay out of junior and college rooms', () => {
  const men = room();
  const cast = castOf(men);
  for (const id of ['baby-on-the-way', 'star-contract', 'paid-star', 'loyal-vet']) {
    const ev = EVENTS.find(e => e.id === id);
    const stories = ev.story ? { [ev.story]: { id: cast.star, name: 'X', year: 2042 } } : {};
    for (const league of ['OHL', 'USHL', 'NCAA']) assert.equal(eventFits(ev, { men, cast, coach: {}, stories, year: 2043, league }), false, `${id} in ${league}`);
  }
});

test('a series keeps its games in order, so the screen can show them', () => {
  for (let n = 0; n < 30; n++) {
    const s = playSeries({ mine: 0.5, theirs: 0.5, bestOf: 7, rand: seeded(n), decider: n % 2 === 0 });
    assert.equal(s.games.length, s.wins + s.losses);
    assert.equal(s.games.filter(g => g === 'W').length, s.wins);
  }
});

test('the game a bench call was made in goes the way the call did', () => {
  for (let n = 0; n < 30; n++) {
    assert.equal(playSeries({ mine: 0.2, theirs: 0.8, bestOf: 7, rand: seeded(n), first: 'W' }).games[0], 'W');
    assert.equal(playSeries({ mine: 0.8, theirs: 0.2, bestOf: 7, rand: seeded(n), first: 'L' }).games[0], 'L');
  }
});


// ── Coach attributes ────────────────────────────────────────────────────────

test('every archetype starts at 50 Coach OVR, strongest in its own attribute', () => {
  const best = { tactician: 'tac', players: 'mot', developer: 'dev', benchboss: 'game' };
  for (const arch of ['tactician', 'players', 'taskmaster', 'developer', 'benchboss']) {
    const a = startingAttrs(arch);
    assert.equal(Object.keys(a).length, ATTRS.length);
    assert.equal(coachOvr(a), 50);
    if (best[arch]) assert.equal(Object.entries(a).sort((x, y) => y[1] - x[1])[0][0], best[arch], arch);
  }
});

test('Coach OVR is the average of the attributes, and none goes past the cap', () => {
  assert.equal(coachOvr({ tac: 60, mot: 60, dev: 60, game: 60, sco: 62 }), 60);
  const up = raiseAttrs({ attrs: { tac: OVR_CAP - 1, mot: 60, dev: 60, game: 60, sco: 60 } }, { tac: 3, dev: 2 });
  assert.equal(up.attrs.tac, OVR_CAP);
  assert.equal(up.attrs.dev, 62);
  assert.equal(up.ovr, coachOvr(up.attrs));
});

test('a coach saved before attributes existed has every attribute at his old OVR', () => {
  assert.deepEqual(Object.values(attrsOf({ ovr: 63 })), Array(ATTRS.length).fill(63));
});

test('the season review says which attributes went up and why', () => {
  const coach = { ovr: 60, reputation: 100, owner: 60, press: 50, room: 50, archetype: 'developer' };
  const hit = reviewSeason({ coach, target: 10, place: 10, expectation: 'accept', roundsWon: 0, champion: false, league: 'AHL' });
  assert.deepEqual(hit.attrGains.map(g => g.why), ["Hit the owner's target"]);
  assert.equal(hit.ovr, 61);
  const big = reviewSeason({ coach, target: 10, place: 6, expectation: 'accept', roundsWon: 0, champion: false, league: 'AHL', growth: 1, youngRoster: true });
  assert.equal(big.attrGains.length, 4);
  assert.equal(big.ovr, coachOvr(big.attrs));
  assert.ok(big.attrs.dev > big.attrs.mot);
  const missed = reviewSeason({ coach, target: 3, place: 6, expectation: 'accept', roundsWon: 0, champion: false, league: 'AHL' });
  assert.deepEqual(missed.attrGains, []);
  assert.equal(missed.ovr, 60);
});

test('each attribute does its own job', () => {
  const base = { ovr: 50, room: 50, archetype: 'tactician', season: { system: 'trap', ratings: { forwards: 50, defence: 75, goaltending: 75 }, clubAge: 25 } };
  const at = (attrs) => ({ ...base, attrs: { tac: 50, mot: 50, dev: 50, game: 50, sco: 50, ...attrs } });
  assert.ok(coachBonus(at({ tac: 80 })) > coachBonus(at({})));
  assert.ok(coachBonus(at({ dev: 80 })) > coachBonus(at({})));
  assert.ok(momentOdds(at({ game: 80 })) > momentOdds(at({})));
  const men = room().map(m => ({ ...m, trust: 50 }));
  const loss = (mot) => driftTrust(men, { system: 'trap', archetype: 'tactician', mot }, seeded(4)).reduce((a, m) => a + Math.min(0, m.trust - 50), 0);
  assert.ok(loss(80) > loss(50));
});

test('camp cards raise attributes by what their rarity says, and three different ones are dealt', () => {
  // A course he pays for himself is worth an Epic one, and is never in the free draw.
  const total = { Common: 2, Rare: 3, Epic: 4, Paid: 4 };
  for (const c of CAMP_CARDS) assert.equal(Object.values(c.boost).reduce((a, b) => a + b, 0), total[c.rarity], c.id);
  const paid = new Set(CAMP_CARDS.filter(c => c.paid).map(c => c.id));
  for (let n = 0; n < 20; n++) {
    const dealt = drawCamps(3, seeded(n));
    assert.equal(new Set(dealt).size, 3);
    assert.ok(dealt.every(id => !paid.has(id)));
    // One for the kind of coach he is, and one for the player he was.
    const his = drawCamps(3, seeded(n), ['tac', 'mot']).map(id => CAMP_CARDS.find(c => c.id === id));
    assert.equal(new Set(his).size, 3);
    assert.ok(his.some(c => c.boost.tac) && his.some(c => c.boost.mot));
  }
});

test('hitting the owner\'s target wins some trust, even right on it', () => {
  const coach = { ovr: 55, reputation: 100, owner: 60, press: 50, room: 55, archetype: 'tactician' };
  const args = { coach, target: 5, place: 5, expectation: 'accept', roundsWon: 0, champion: false, league: 'AHL', madePlayoffs: true, rand: seeded(3) };
  assert.ok(reviewSeason(args).owner >= 65);
  assert.ok(reviewSeason({ ...args, place: 6 }).owner < 60);
});

test('the owner never asks for last place, and patience never takes him there', () => {
  assert.equal(ownerTarget({ projected: 16, shift: 2, size: 16 }), 15);
  assert.equal(targetFor(14, 'patience', 16), 15);
  assert.equal(targetFor(15, 'patience', 16), 15);
  assert.equal(targetFor(10, 'patience', 16), 12);
});

test('game moments bring a minigame more often than not, never the one just played', () => {
  const rand = seeded(11);
  const kinds = {};
  let games = 0;
  for (let n = 0; n < 600; n++) {
    const id = drawMoment(rand, 'challenge');
    const m = MOMENTS.find(x => x.id === id);
    if (m.game) { games++; kinds[m.game] = (kinds[m.game] || 0) + 1; }
  }
  assert.ok(games > 300 && games < 420);
  assert.equal(kinds.challenge, undefined);
  for (const k of ['whiteboard', 'linechange', 'pullgoalie', 'matchups']) assert.ok(kinds[k] > 60, `${k} came up ${kinds[k]} times`);
});

test('an NHL season looks like a real one, however spread out the clubs are on paper', () => {
  // Paper strengths as wide as the game's NHL clubs (0.20 to 0.77).
  const clubs = league(32, (i) => 0.2 + (0.57 * i) / 31);
  const rand = seeded(11);
  const top = [], bottom = [], cut = [];
  for (let n = 0; n < 60; n++) {
    let s = newSeason({ clubs, team: 'T0', league: 'NHL', games: 84, rand });
    for (let k = 0; k < 3; k++) s = playSegment(s, s.strengths.T0, rand);
    const t = standings(s);
    top.push(t[0].w); bottom.push(t.at(-1).w); cut.push(t[15].pts);
  }
  const avg = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  // The real league: the best club wins about 56 to 62, the worst 20 to 30,
  // and it takes about 92 points to make the playoffs.
  assert.ok(avg(top) > 50 && avg(top) < 64, `most wins ${avg(top)}`);
  assert.ok(avg(bottom) > 18 && avg(bottom) < 32, `fewest wins ${avg(bottom)}`);
  assert.ok(Math.max(...top) < 70, `no 70-win season: ${Math.max(...top)}`);
  assert.ok(avg(cut) > 86 && avg(cut) < 100, `16th place ${avg(cut)} points`);
});

test('a firing comes from the bottom of the table, never his club, never after the season', () => {
  const clubs = Array.from({ length: 20 }, (_, i) => ({ id: `T${i}`, p: 0.3 + i * 0.02 }));
  let season = newSeason({ clubs, team: 'T0', games: 60, rand: seeded(3) });
  season = playSegment(season, 0.3, seeded(4));
  const bottom = standings(season).slice(-6).map(r => r.id);
  let hits = 0;
  for (let k = 0; k < 400; k++) {
    const f = firingAfter(season, 'T0', seeded(k + 10));
    if (!f) continue;
    hits++;
    assert.notEqual(f.team, 'T0');
    assert.ok(bottom.includes(f.team));
  }
  assert.ok(hits > 90 && hits < 200);
  const over = { ...season, segment: 3 };
  assert.equal(firingAfter(over, 'T0', () => 0), null);
});

test('only a coach doing the job gets called up or offered the parent bench', () => {
  assert.equal(callUpChance({ reputation: 300, place: 2, target: 8 }), 0);
  assert.equal(callUpChance({ reputation: 500, place: 10, target: 8 }), 0);
  assert.ok(callUpChance({ reputation: 500, place: 3, target: 8, parentP: 0.4 }) > callUpChance({ reputation: 500, place: 3, target: 8, parentP: 0.6 }));
  assert.equal(parentOfferChance({ reputation: 500, place: 12, target: 8 }), 0);
  assert.ok(parentOfferChance({ reputation: 500, place: 1, target: 8, champion: true }) > parentOfferChance({ reputation: 500, place: 4, target: 8 }));
});

test("a complaint doesn't outlive the man who had it", () => {
  const men = [{ id: 'a' }, { id: 'b', gone: true }];
  assert.equal(callStands({ kind: 'gripe', id: 'a' }, men), true);
  assert.equal(callStands({ kind: 'gripe', id: 'b' }, men), false);
  assert.equal(callStands({ kind: 'gripe', id: 'traded' }, men), false);
  assert.equal(callStands({ kind: 'event', id: 'traded' }, men), true);
  assert.equal(callStands(null, men), false);
});

test('the end comes by age: nobody is told before 65, everybody at 71, and winning buys time', () => {
  assert.equal(exitCall({ age: 64, rand: () => 0 }), false);
  assert.equal(exitCall({ age: 71, rand: () => 0.999 }), true);
  assert.equal(exitCall({ age: 80, safe: true, rand: () => 0.999 }), true, 'a coach already past it is told too');
  assert.equal(exitCall({ age: 69, rand: () => 0.2 }), true);
  assert.equal(exitCall({ age: 69, good: true, rand: () => 0.2 }), false);
  assert.equal(exitCall({ age: 69, safe: true, rand: () => 0 }), false, 'his own club only has the calendar');
});

test('at his own club he keeps the job, and a bad year costs double', () => {
  const bad = { coach: { ovr: 50, reputation: 300, owner: 20, press: 50, room: 50, archetype: 'tactician' }, target: 3, place: 12, expectation: 'par', roundsWon: 0, champion: false, league: 'OHL', jobSeasons: 3 };
  const hired = reviewSeason(bad), own = reviewSeason({ ...bad, own: true });
  assert.equal(hired.fired, true);
  assert.equal(own.fired, false);
  assert.equal(own.repGain, hired.repGain * 2);
});

test('people who know him are worth something from day one', () => {
  const plain = startingBars('deeppockets', 'tactician', 'OHL');
  const known = startingBars('deeppockets', 'tactician', 'OHL', { old: true, gm: { name: 'A' } });
  assert.deepEqual([known.press - plain.press, known.owner - plain.owner, known.room - plain.room], [10, 10, 0]);
});

test('bigger clubs call once his name has grown past the league, never before', () => {
  assert.equal(outgrown('AHL', 100), false, 'a Hall of Famer handed an AHL bench has nothing bigger calling');
  assert.equal(outgrown('ECHL', 260), true);
  assert.equal(outgrown('ALLSV', 120), false);
  assert.equal(outgrown('ALLSV', 260), true);
  assert.equal(outgrown('AHL', 750), true);
  assert.equal(outgrown('NHL', 1000), false);
  assert.ok(jobRank('NHL') > jobRank('AHL') && jobRank('AHL') > jobRank('OHL') && jobRank('OHL') > jobRank('ALLSV'));
});

test('every kind of player and coach has an attribute to learn, and riding the stars needs stars', () => {
  for (const pos of ['C', 'LD', 'G']) for (const c of archetypeCards(pos)) assert.ok(playedAttr(c.archetype), c.archetype);
  assert.deepEqual(['tactician', 'players', 'taskmaster', 'developer', 'benchboss'].map(mainAttr), ['tac', 'mot', 'tac', 'dev', 'game']);
  const fit = (forwards) => systemFit('stars', { forwards, defence: 70, goaltending: 70 });
  assert.ok(fit(80) > fit(70) && fit(70) > fit(60));
});
