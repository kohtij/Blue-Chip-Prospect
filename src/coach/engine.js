// THE COACHING ENGINE.
//
// Plain functions, no React and nothing from the rest of the game, so they can
// be tested on their own (npm run test:coach). The screen hands in the clubs
// and their strengths from the world the game already keeps (utils/leagueState).
//
// Club strength runs from 0 to 1. A coach moves his club's strength by a few
// hundredths, which is a few places in a table: a good coach drags a weak team
// into the race, a poor one wastes a good team.

import { AMATEUR, ATTRS, CAMP_CARDS, EVENTS, MOMENTS, OFFER_TRAITS, PERKS, START_ATTRS, SYSTEMS } from './data.js';
import { staffEffects } from './extras.js';

export { ATTRS, CAMP_CARDS };

export { OFFER_TRAITS };

export const OVR_CAP = 100;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const bar = (v) => clamp(Math.round(v), 0, 100);
const pick = (list, rand) => list[Math.floor(rand() * list.length)];
const unit = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
};
const gauss = (rand) => (rand() + rand() + rand() - 1.5) / 0.5;

/** The club's rating on the card, and its three units around it. */
export function teamRatings(p, id) {
  const team = Math.round(45 + p * 50);
  const unitOf = (k) => clamp(Math.round(team + (unit(`${id}|${k}`) - 0.5) * 12), 30, 99);
  return { team, forwards: unitOf('F'), defence: unitOf('D'), goaltending: unitOf('G') };
}

// Who calls a coach, by reputation. He hears from the top two rungs he has
// reached, so a big name stops getting ECHL calls.
const LADDER = [
  [0, ['ECHL', 'USHL', 'SPHL', 'ICEHL']],
  [120, ['OHL', 'WHL', 'QMJHL', 'DEL', 'SWISS']],
  [260, ['AHL', 'SHL', 'LIIGA', 'NCAA']],
  [500, ['AHL', 'NHL']],
  [750, ['NHL']]
];

// The rungs of a coach's name, named, with what reaching the next one opens.
const TIERS = [
  { label: 'Newcomer', at: 0 },
  { label: 'Known', at: 120, opens: 'major junior and Europe' },
  { label: 'Respected', at: 260, opens: 'the AHL, the top of Europe and college' },
  { label: 'Sought After', at: 500, opens: 'the NHL' },
  { label: 'Elite', at: 750, opens: 'NHL clubs only' }
];
export const REP_TIERS = TIERS;

/** The rung he's on, and the next one. */
export function repTier(reputation) {
  const i = Math.max(0, TIERS.findLastIndex(t => reputation >= t.at));
  const next = TIERS[i + 1];
  return { label: TIERS[i].label, at: TIERS[i].at, next: next?.at ?? null, nextLabel: next?.label ?? null, opens: next?.opens ?? null };
}

export const leaguesFor = (reputation) => {
  const reached = LADDER.filter(([min]) => reputation >= min);
  // The top rung is the NHL and nothing else.
  if (reached.length === LADDER.length) return [...LADDER.at(-1)[1]];
  return [...new Set(reached.slice(-2).flatMap(([, lgs]) => lgs))];
};

// The leagues that only call a man from there: his country's own, on the rung
// they'd be on. The rest are on the first.
const HOME_RUNG = { CZECH: 1, SLOVAK: 1, KHL: 2 };
const firstRung = (league) => { const i = LADDER.findIndex(([, lgs]) => lgs.includes(league)); return i < 0 ? HOME_RUNG[league] || 0 : i; };
const lastRung = (league) => Math.max(firstRung(league), LADDER.findLastIndex(([, lgs]) => lgs.includes(league)));
/** How big a league's jobs are, for saying which of two is the step up. */
export const jobRank = (league) => firstRung(league);
/** Whether his name has grown past the league he's in, so bigger clubs call. */
export function outgrown(league, reputation) {
  // The lowest rung that still calls him, as leaguesFor has it.
  const top = LADDER.findLastIndex(([min]) => reputation >= min);
  return lastRung(league) < (top === LADDER.length - 1 ? top : Math.max(0, top - 1));
}

const PAY = { NHL: 2500000, AHL: 350000, SHL: 300000, LIIGA: 280000, SWISS: 320000, DEL: 260000, NCAA: 300000, OHL: 160000, WHL: 160000, QMJHL: 150000, USHL: 140000, ICEHL: 150000, ECHL: 110000, SPHL: 70000 };
export const salaryFor = (league, ovr) => Math.round((PAY[league] || 150000) * (1 + (ovr - 50) / 50) / 5000) * 5000;

/** One club's offer, with what comes with the job. traitId is set for a job that always comes with the same thing. */
export function offerFrom({ team, league, ovr, traitId = null, rand = Math.random }) {
  const trait = OFFER_TRAITS.find(t => t.id === traitId) || pick(traitsFor(league, team), rand);
  return { team, league, years: rand() < 0.5 ? 2 : 3, trait: trait.id, salary: Math.round(salaryFor(league, ovr) * (trait.pay || 1) / 5000) * 5000 };
}

/**
 * Three clubs that want him. Openings come up at bad clubs more than good
 * ones, so each pick is the weaker of two. known are the offers from people
 * who know him (ties.js), which come first and count toward the three.
 */
export function jobOffers({ reputation, ovr, clubsByLeague, exclude = null, known = [], leagues: heard = leaguesFor(reputation), rand = Math.random }) {
  const leagues = heard.filter(lg => clubsByLeague[lg]?.length);
  const offers = known.slice(0, 3);
  for (let tries = 0; offers.length < 3 && tries < 60; tries++) {
    let league = pick(leagues, rand);
    // Thirty-two NHL benches open up less often than the leagues below them.
    if (league === 'NHL' && leagues.length > 1 && rand() < 0.6) league = pick(leagues.filter(l => l !== 'NHL'), rand);
    const pool = clubsByLeague[league].filter(c => c.id !== exclude && !offers.some(o => o.team === c.id && o.league === league));
    if (!pool.length) continue;
    const a = pick(pool, rand), b = pick(pool, rand);
    const club = a.p <= b.p ? a : b;
    offers.push(offerFrom({ team: club.id, league, ovr, rand }));
  }
  return offers;
}

// Where a coach's every word makes the papers, and where hardly anyone's
// watching. Market size is the club's own, so it's never drawn at random.
const BIG_MARKETS = ['TOR', 'MTL', 'NYR', 'BOS', 'CHI', 'PHI', 'DET', 'VAN', 'EDM'];
const SMALL_MARKETS = ['CBJ', 'NSH', 'ANA', 'UTA', 'SJS', 'CAR'];
const traitsFor = (league, team) => OFFER_TRAITS.filter(t =>
  // Only the club he owns comes with this one.
  t.id === 'own' ? false : t.id === 'bigmarket' ? league === 'NHL' && BIG_MARKETS.includes(team)
    : t.id === 'smallmarket' ? league === 'NHL' && SMALL_MARKETS.includes(team)
      // Everyone in junior and college is young.
      : t.id === 'youngcore' ? !AMATEUR.includes(league)
        : true);

// Fans who cheered for him as a player start on his side, and so does an
// owner whose general manager is an old friend. One who owns the club himself
// is worth more.
export const OLD_CLUB_PRESS = 10;
export const friendOwner = (gm) => (gm ? (gm.owns ? 20 : 10) : 0);

/** Where the bars start at a new club, after what comes with the job. old and gm say who knows him there. */
export function startingBars(traitId, archetype, league, { old = false, gm = null } = {}) {
  const t = OFFER_TRAITS.find(x => x.id === traitId) || {};
  return { owner: bar((league === 'NHL' ? 50 : 60) + (t.owner || 0) + friendOwner(gm)), room: bar((archetype === 'players' ? 65 : 55) + (t.room || 0)), press: bar(50 + (t.press || 0) + (old ? OLD_CLUB_PRESS : 0)) };
}

/**
 * What the owner expects before he hears the coach out: the club's
 * projection, eased for a rebuild, raised after a season that beat it, and
 * raised for a coach with a big rating, who's expected to add places.
 */
export const ownerTarget = ({ projected, lastDelta = 0, shift = 0, ovr = 50, size }) =>
  // Never last place: a target nobody can miss means nothing.
  clamp(projected + shift - clamp(Math.floor(lastDelta / 2), 0, 2) - clamp(Math.round((ovr - 55) / 8), 0, 2), 1, size - 1);

/** The finish the owner asks for. Promising more raises it, asking for patience lowers it: two places, or one in a division. */
export const targetFor = (projected, expectation, size) => {
  const step = size <= 8 ? 1 : 2;
  return expectation === 'promise' ? Math.max(1, projected - step)
    : expectation === 'patience' ? Math.max(projected, Math.min(size - 1, projected + step))
      : projected;
};

// THE SEASON. Every club gets a true strength for the year, a little off its
// paper strength, and plays a third of its schedule each stretch.
//
// How far a club's strength sits from the league's average, counted in the
// league's own spread, sets its chance of winning a game, scaled by how even
// the real league is (PARITY: the spread of win chances between its clubs).
// The NHL is the tightest: its best clubs win about 56 of 82 and its worst
// about 20, and it takes about 92 points to make the playoffs. Junior and
// college hockey run wider, with a top CHL club going 55-10. Luck over the
// schedule adds the rest of the spread.
const PARITY = {
  NHL: 0.072, AHL: 0.075, ECHL: 0.08, KHL: 0.075, SHL: 0.075, LIIGA: 0.075, DEL: 0.075, SWISS: 0.075, ICEHL: 0.08,
  OHL: 0.11, WHL: 0.11, QMJHL: 0.11, USHL: 0.095, NCAA: 0.12, BCHL: 0.11, J20: 0.1, U20: 0.1
};
export const parityOf = (league) => PARITY[league] ?? 0.085;

/** A season's mean and spread of strength, and how much of a win chance one unit of strength is worth. */
export function scaleOf(season) {
  const all = Object.values(season.strengths);
  const mean = all.reduce((a, b) => a + b, 0) / all.length;
  const sd = Math.sqrt(all.reduce((a, b) => a + (b - mean) ** 2, 0) / all.length) || 0.15;
  return { mean, per: parityOf(season.league) / sd, cap: 3 * parityOf(season.league) };
}

/** A new season for every club in the league. */
export function newSeason({ clubs, team, games, league = null, rand = Math.random }) {
  const strengths = {}, records = {};
  for (const c of clubs) {
    strengths[c.id] = c.id === team ? c.p : clamp(c.p + gauss(rand) * 0.04, 0.02, 0.98);
    records[c.id] = [0, 0, 0];
  }
  return { team, games, league, strengths, records, segment: 0 };
}

/** One stretch of the schedule. mine is the coach's club's strength for it. */
export function playSegment(season, mine, rand = Math.random) {
  const n = season.segment < 2 ? Math.round(season.games / 3) : season.games - 2 * Math.round(season.games / 3);
  const { mean, per, cap } = scaleOf(season);
  const records = {};
  for (const [id, base] of Object.entries(season.strengths)) {
    const pct = clamp(0.5 + ((id === season.team ? mine : base) - mean) * per, 0.5 - cap, 0.5 + cap);
    let [w, l, otl] = season.records[id];
    for (let g = 0; g < n; g++) {
      if (rand() < pct) w++;
      else if (rand() < 0.22) otl++;
      else l++;
    }
    records[id] = [w, l, otl];
  }
  return { ...season, records, segment: season.segment + 1 };
}

/**
 * Around the league after a stretch: a club near the bottom that fires its
 * coach, about a third of the time, or null. Never his club, and never once
 * the season is over.
 */
export function firingAfter(season, team, rand = Math.random) {
  if (season.segment >= 3 || rand() >= 0.35) return null;
  const pool = standings(season).filter(r => r.id !== team).slice(-5);
  const r = pool[Math.floor(rand() * pool.length)];
  return r ? { team: r.id, w: r.w, l: r.l, otl: r.otl } : null;
}

/**
 * The chance an AHL coach's NHL parent fires its own coach after this stretch
 * and calls him up: only for a coach the league has heard of who is doing the
 * job, and more often when the parent is a weak club.
 */
export function callUpChance({ reputation, place, target, parentP = 0.5 }) {
  if (reputation < 380 || place > target) return 0;
  return 0.12 * (parentP < 0.45 ? 1.6 : 1);
}

/** Whether the parent club offers him its bench in the summer, after a season that met the target. */
export function parentOfferChance({ reputation, place, target, champion = false }) {
  if (reputation < 350 || place > target) return 0;
  return champion ? 0.6 : 0.35;
}

/** The table as it stands, best first. */
export function standings(season) {
  return Object.entries(season.records)
    .map(([id, [w, l, otl]]) => ({ id, w, l, otl, pts: 2 * w + otl }))
    .sort((a, b) => (b.pts - a.pts) || (b.w - a.w) || (a.id < b.id ? -1 : 1))
    .map((r, i) => ({ ...r, place: i + 1 }));
}

/** The chance of winning one game of a series, before any call in it. per is the season's scale (scaleOf). */
export const gameOdds = (mine, theirs, per = 0.45) => clamp(0.5 + (mine - theirs) * per, 0.2, 0.8);

/**
 * One playoff series. Game by game until one side has enough. With decider,
 * it stops when the next game settles it, so the coach can make the call.
 */
export function playSeries({ mine, theirs, bestOf, per = 0.45, rand = Math.random, decider = false, first = null }) {
  const need = Math.ceil(bestOf / 2);
  // per: the season's scale (scaleOf), so a series is as even as the league.
  const pct = gameOdds(mine, theirs, per);
  let wins = 0, losses = 0;
  const games = [];
  while (wins < need && losses < need) {
    if (decider && bestOf > 1 && wins === need - 1 && losses === need - 1) return { won: false, wins, losses, games, decider: true };
    // The game his call was made in goes the way the call went.
    const win = !games.length && first ? first === 'W' : rand() < pct;
    if (win) { wins++; games.push('W'); } else { losses++; games.push('L'); }
  }
  return { won: wins === need, wins, losses, games, decider: false };
}

/**
 * The deciding game. The call's own swing (win if it works, lose if it
 * doesn't) moves the odds of this one game, so a safe call and a gamble
 * really are different.
 */
export const playDecider = ({ mine, theirs, success, win = 0.12, lose = -0.12, per = 0.45, rand = Math.random }) =>
  rand() < clamp(0.5 + (mine - theirs) * per + (success ? win : lose), 0.1, 0.9);

// WHAT THE COACH ADDS.

const systemOf = (id) => SYSTEMS.find(s => s.id === id);
const perkOf = (id) => PERKS.find(p => p.id === id);
const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);

/** How much a system suits this roster, in strength. */
export function systemFit(systemId, ratings) {
  const s = systemOf(systemId);
  if (!s || !ratings) return 0;
  const lean = avg((s.leans.length ? s.leans : ['forwards', 'defence', 'goaltending']).map(k => ratings[k]));
  // One that leaves nothing exposed is measured against the whole roster.
  const risk = avg((s.risk.length ? s.risk : ['forwards', 'defence', 'goaltending']).map(k => ratings[k]));
  return 0.01 + (s.strength || 0) + (lean - risk) / 100 * 0.25;
}

/**
 * Everything the coach adds to his club's strength right now: his OVR, the
 * dressing room, the system, the perk, his archetype and the calls he has made
 * this season (edge). playoffs for the spring, moment odds aside.
 */
export function coachBonus(coach, { playoffs = false } = {}) {
  const s = coach.season || {};
  const arch = coach.archetype;
  let b = (coach.ovr - 50) / 35 * 0.07;
  if (arch === 'benchboss' && !playoffs) b *= 0.6;
  b += ((coach.room ?? 50) - 50) / 50 * 0.04;
  const fit = systemFit(s.system, s.ratings);
  const at = attrsOf(coach);
  // Tactics scales what the system adds: half again at 100, as it is at 50.
  b += fit * (arch === 'tactician' ? 1.5 : arch === 'players' ? 0.6 : 1) * (0.5 + at.tac / 100);
  const sys = systemOf(s.system);
  // One that takes learning costs him the first stretch and pays after it.
  if (sys?.start) b += s.segment === 0 && !playoffs ? sys.start : sys.later;
  const perk = perkOf(s.perk);
  b += perk?.strength || 0;
  if (playoffs) b += (perk?.playoffs || 0) + (sys?.playoffs || 0) + (arch === 'benchboss' ? 0.02 : 0);
  if (arch === 'taskmaster' && (s.clubSeasons || 0) < 2) b += 0.02;
  if (arch === 'developer') b += s.clubAge < 26.5 ? 0.02 : s.clubAge > 28.5 ? -0.01 : 0;
  // Development helps a young roster.
  if (s.clubAge < 26.5) b += (at.dev - 50) / 2500;
  // His own staff, and the special teams he set up in the preseason.
  b += staffEffects(coach.staff).strength + (s.special?.boost || 0);
  b += (s.help || 0) + (s.edge || 0) / 100;
  return b;
}

/** The extra chance a coach has of a game moment going his way. */
export const momentOdds = (coach) =>
  (coach.archetype === 'benchboss' ? 0.1 : 0) + (perkOf(coach.season?.perk)?.moments || 0) + (attrsOf(coach).game - 50) / 400;

/** A call made on an event or in a game moment, rolled. */
export function resolveOption(option, bonus = 0, rand = Math.random) {
  if (option.odds === undefined) return { success: true, effects: option.effects || {}, text: option.result, story: option.story || null };
  const success = rand() < clamp(option.odds + bonus, 0.05, 0.95);
  if (option.win !== undefined) return { success, effects: { edge: success ? option.win : option.lose }, text: success ? option.winText : option.loseText, story: null };
  return success
    ? { success, effects: option.effects || {}, text: option.result, story: option.story || null }
    : { success, effects: option.fail.effects || {}, text: option.fail.result, story: option.fail.story || null };
}

/**
 * A call that starts a story about one man ({ key, role }), kept by his name
 * as well as his id, so it can still be told after he's left the club.
 */
export function storiesAfter(stories = {}, story, cast = {}, men = [], year) {
  const m = story && men.find(x => x.id === cast[story.role]);
  return m ? { ...stories, [story.key]: { id: m.id, name: m.name, year } } : stories;
}

// THE ROOM. The men are the ones the game's own rooms are made of
// (utils/roster makeRoom), and each season names five of them.

const isSkater = (m) => m.pos !== 'G';
const isForward = (m) => ['C', 'LW', 'RW'].includes(m.pos);

/** Who the room's stories are about: the captain, the star, the kid, the veteran and the goalie. */
export function castOf(all = []) {
  const men = all.filter(m => !m.gone);
  const cast = {};
  const used = new Set();
  const take = (role, m) => { if (m) { cast[role] = m.id; used.add(m.id); } };
  const free = (m) => !used.has(m.id);
  take('captain', men.find(m => m.captain && isSkater(m)));
  take('kid', [...men].filter(m => isSkater(m) && free(m)).sort((a, b) => a.age - b.age)[0]);
  take('vet', [...men].filter(m => isSkater(m) && free(m) && m.age >= 29).sort((a, b) => b.age - a.age)[0]);
  take('star', [...men].filter(m => isForward(m) && free(m)).sort((a, b) => b.ovr - a.ovr)[0]);
  take('goalie', men.find(m => m.pos === 'G'));
  return cast;
}

/** Full names and surnames by role, for the text. */
export function namesOf(men = [], cast = {}, story = null) {
  const out = {};
  if (story) { out.story = story.name; out.story_last = story.name.split(' ').slice(1).join(' ') || story.name; }
  for (const [role, id] of Object.entries(cast)) {
    const m = men.find(x => x.id === id);
    if (!m) continue;
    out[role] = m.name;
    out[`${role}_last`] = m.name.split(' ').slice(1).join(' ') || m.name;
  }
  return out;
}

/** {kid} and {kid_last} in event text, filled in. */
export const fillText = (text, names) => String(text || '').replace(/\{(\w+)\}/g, (all, k) => names[k] ?? all);

const rolesIn = (ev) => [...new Set([...JSON.stringify(ev).matchAll(/\{(captain|star|kid|vet|goalie)(?:_last)?\}/g)].map(m => m[1]))];

/** Whether an event can happen with this room. */
export const eventFits = (ev, ctx) => {
  const roles = rolesIn(ev);
  if (!ctx) return !roles.length && !ev.when && !ev.story;
  if (ev.pro && AMATEUR.includes(ctx.league)) return false;
  if (ev.story) {
    // A story picks up a season later at the earliest. Most need their man
    // still in the room; one about him leaving needs him gone.
    const rec = ctx.stories?.[ev.story];
    if (!rec || !(ctx.year > rec.year) || ctx.year - rec.year > 3) return false;
    const here = (ctx.men || []).some(m => m.id === rec.id && !m.gone);
    if (ev.gone ? here : !here) return false;
  }
  return roles.every(r => ctx.cast?.[r]) && (!ev.when || ev.when(ctx));
};

/** A second call for a stretch: a story that's due, or any fresh event this room can have, never one already dealt. */
export function drawExtraEvent(seen = {}, year, rand = Math.random, ctx, exclude = []) {
  const fits = EVENTS.filter(e => !e.late && !exclude.includes(e.id) && !(seen[e.id] > year - 3) && eventFits(e, ctx));
  const due = fits.filter(e => e.story);
  if (due.length && rand() < 0.85) return pick(due, rand).id;
  return fits.length ? pick(fits, rand).id : null;
}

/**
 * The stretch run's event, drawn when it comes, from the ones that read the
 * table as it stands: null if none fits, and the card drawn in the summer
 * stays.
 */
export function drawLateEvent(seen = {}, year, rand = Math.random, ctx, exclude = []) {
  const fits = EVENTS.filter(e => e.late && !exclude.includes(e.id) && !(seen[e.id] > year - 3) && eventFits(e, ctx));
  return fits.length ? pick(fits, rand).id : null;
}

/** The bars, the season edge and the men's views after a call. A Players' Coach loses room at half speed. */
export function applyEffects(coach, effects, cast = {}) {
  const room = (effects.room || 0) < 0 && coach.archetype === 'players' ? effects.room / 2 : (effects.room || 0);
  const trust = effects.trust || {};
  const ids = Object.fromEntries(Object.entries(trust).map(([role, d]) => [cast[role], d]));
  // A man traded or let go stays on the list, marked gone, until the summer.
  const leaving = effects.leaves && cast[effects.leaves];
  let men = coach.men && (Object.keys(ids).length || leaving)
    ? coach.men.map(m => ({ ...m, ...(ids[m.id] ? { trust: bar((m.trust ?? 50) + ids[m.id]) } : {}), ...(m.id === leaving ? { gone: true } : {}) }))
    : coach.men;
  // The C taken away goes to the best senior skater left.
  const stripped = effects.stripC && cast[effects.stripC];
  if (men && stripped) {
    const others = men.filter(m => m.id !== stripped && !m.gone && isSkater(m));
    const next = [...others].sort((a, b) => (b.age >= 25) - (a.age >= 25) || b.ovr - a.ovr)[0];
    men = men.map(m => ({ ...m, captain: m.id === next?.id }));
  }
  // A story that ends with the C on a man's sweater.
  const crowned = effects.giveC && cast[effects.giveC];
  if (men && crowned) men = men.map(m => ({ ...m, captain: m.id === crowned, alt: m.id === crowned ? false : m.alt }));
  return {
    ...coach,
    men,
    room: bar(coach.room + room),
    owner: bar(coach.owner + (effects.owner || 0)),
    press: bar(coach.press + (effects.press || 0)),
    season: coach.season && { ...coach.season, edge: (coach.season.edge || 0) + (effects.edge || 0) }
  };
}

/**
 * The season's three cards: an event, a game moment, an event. An event he
 * has had in the last three seasons stays in the deck.
 */
export function drawCards(seen = {}, year, rand = Math.random, ctx = null) {
  const fits = EVENTS.filter(e => !e.late && eventFits(e, ctx));
  const fresh = fits.filter(e => !(seen[e.id] > year - 3));
  // A story that's due is told first most of the time, as the player
  // career's storylines are. Events only this room can have come next.
  const due = fresh.filter(e => e.story);
  const special = fresh.filter(e => e.when);
  const deck = fresh.length >= 2 ? fresh : fits;
  const first = due.length && rand() < 0.85 ? pick(due, rand)
    : special.length && rand() < 0.5 ? pick(special, rand)
      : pick(deck, rand);
  const second = pick(deck.filter(e => e !== first), rand);
  return [
    { kind: 'event', id: first.id },
    { kind: 'moment', id: drawMoment(rand) },
    { kind: 'event', id: second.id }
  ];
}

// Bigger leagues count for more on a coach's name.
const WEIGHT = { NHL: 2, AHL: 1.3, SHL: 1.3, LIIGA: 1.3, SWISS: 1.2, NCAA: 1.2, DEL: 1.1 };

/**
 * The end-of-season review: places beaten or missed against the target, and
 * what that does to his OVR, his name and the owner's patience. A promise that
 * isn't kept costs twice as much. Coach OVR never goes down.
 */
// COACH OVR is the average of his five attributes, as a player's OVR is,
// and no attribute goes past the cap.
const IDS = ATTRS.map(a => a.id);
export const coachOvr = (attrs) => Math.min(OVR_CAP, Math.round(IDS.reduce((t, k) => t + (attrs[k] ?? 50), 0) / IDS.length));
/** Where an archetype starts. */
export const startingAttrs = (archetype) => ({ ...(START_ATTRS[archetype] || Object.fromEntries(IDS.map(k => [k, 50]))) });
/** His attributes; a coach saved before they existed has every one at his OVR. */
export const attrsOf = (coach) => coach.attrs || Object.fromEntries(IDS.map(k => [k, coach.ovr ?? 50]));
/** Adds gains ({ tac: 2, ... }) and works out the OVR again. */
export function raiseAttrs(coach, gains = {}) {
  const now = attrsOf(coach);
  const attrs = Object.fromEntries(IDS.map(k => [k, Math.min(OVR_CAP, now[k] + (gains[k] || 0))]));
  return { attrs, ovr: coachOvr(attrs) };
}
/** Which attribute a minigame win raises. */
/**
 * A game moment's card. Six in ten are one of the minigames, never one named
 * in avoid, so a season and its playoffs don't repeat a game. spring leaves out
 * what only the regular season has.
 */
export function drawMoment(rand = Math.random, avoid = [], spring = false) {
  const games = MOMENTS.filter(m => m.game && ![].concat(avoid).includes(m.game));
  return pick(rand() < 0.6 ? games : MOMENTS.filter(m => !m.game && !(spring && m.regular)), rand).id;
}

export const MINIGAME_ATTR = { film: 'tac', prep: 'sco', challenge: 'game', whiteboard: 'tac', linechange: 'game', pullgoalie: 'game', matchups: 'tac' };

/** Three different camp cards: mostly Common, sometimes Rare, now and then Epic. suits are the attributes one of them has to raise. */
export function drawCamps(n = 3, rand = Math.random, suits = []) {
  const weight = { Common: 70, Rare: 25, Epic: 5 };
  const left = CAMP_CARDS.filter(c => !c.paid);
  const out = [];
  const draw = (list) => {
    const total = list.reduce((t, c) => t + weight[c.rarity], 0);
    let r = rand() * total;
    const card = list.find(c => (r -= weight[c.rarity]) < 0) || list[0];
    left.splice(left.indexOf(card), 1);
    out.push(card.id);
  };
  // One card for each attribute he leans on (suits), then anything.
  for (const k of suits) if (!out.some(id => CAMP_CARDS.find(c => c.id === id).boost[k])) draw(left.filter(c => c.boost[k]));
  while (out.length < n && left.length) draw(left);
  return out;
}

export function reviewSeason({ coach, target, place, expectation, roundsWon, champion, league, growth = 0, youngRoster = false, jobSeasons = 1, repScale = 1, madePlayoffs = false, droughtYears = 0, own = false }) {
  const delta = target - place;
  const good = delta >= 0 || champion;
  // Which attributes this season raised, and why, one line each.
  const attrGains = !good ? [] : [
    { why: "Hit the owner's target", gains: { tac: 1, mot: 1, dev: 1 } },
    ...(champion ? [{ why: 'Won the title', gains: { game: 2, tac: 2 } }]
      : delta >= 3 ? [{ why: 'Beat the target by three or more', gains: { tac: 2, game: 1 } }]
        : roundsWon >= 2 ? [{ why: 'Won two playoff rounds', gains: { game: 2, tac: 1 } }] : []),
    ...(coach.archetype === 'developer' && youngRoster ? [{ why: 'Developed a young roster', gains: { dev: 3 } }] : []),
    ...(growth ? [{ why: 'Summer Coaching Clinic', gains: { tac: 3 * growth, dev: 2 * growth } }] : [])
  ];
  const total = {};
  for (const g of attrGains) for (const [k, n] of Object.entries(g.gains)) total[k] = (total[k] || 0) + n;
  const { attrs, ovr } = raiseAttrs(coach, total);

  const miss = delta < 0 && expectation === 'promise' ? 2 : 1;
  // A miss costs more than a beat earns, and a spring without playoffs wears
  // on any owner.
  // An NHL owner takes it harder, and after four seasons anywhere the message
  // starts to go stale unless he's winning it all.
  const nhl = league === 'NHL';
  const stale = jobSeasons >= 4 && !champion ? (nhl ? 6 : 3) : 0;
  // Doing what he was asked is worth something on its own, enough to cover
  // the summer and a few unpopular calls.
  const owner = bar(coach.owner + (delta < 0 ? delta * 6 * miss * (nhl ? 1.5 : 1) : (madePlayoffs ? 6 : 3) + delta * 3) + roundsWon * 3 + (champion ? 15 : 0)
    - (madePlayoffs ? 0 : nhl ? 10 : 5) - stale
    // Owners read the papers: loved by the fans buys time, booed costs it.
    + Math.round((coach.press - 50) / 8)
    // Three springs in a row without playoffs and the fans have had enough,
    // whatever the roster was supposed to do.
    - (droughtYears >= 3 ? 8 * (droughtYears - 2) : 0));
  const press = bar(coach.press + delta * 3 + roundsWon * 3 + (champion ? 10 : 0) - (madePlayoffs ? 0 : 3));
  // A name is made by results, not by years on the job.
  const made = Math.max(-30, Math.round((delta * 8 + (madePlayoffs ? 10 : 0) + roundsWon * 12 + (champion ? 50 : 0)) * (WEIGHT[league] || 1) * repScale));
  // At his own club a bad year costs double: he gave himself the job.
  const repGain = own && made < 0 ? made * 2 : made;
  const reputation = clamp(coach.reputation + repGain, 0, 1000);
  // An owner gives a new coach a year unless it's a disaster. NHL owners have less patience.
  const fired = !own && owner < (nhl ? 40 : 25) && (jobSeasons >= 1 || owner < 15);
  return { ovr, attrs, attrGains, ovrGain: ovr - coach.ovr, owner, press, reputation, repGain, delta, fired };
}

// THE END. From 65 each summer brings a growing chance that a club wants
// somebody younger, less of one after a season that beat the target. He's
// told a year ahead, so there's always a last season, and nobody coaches past
// 72: at 71 the call comes for certain.
const EXIT_CHANCE = { 65: 0.08, 66: 0.12, 67: 0.16, 68: 0.22, 69: 0.3, 70: 0.4 };
export const LAST_AGE = 72;
/** Whether this is the summer they tell him, at the age he is now. safe is a man at his own club, who only has the calendar against him. */
export function exitCall({ age, good = false, safe = false, rand = Math.random }) {
  if (age >= LAST_AGE - 1) return true;
  return !safe && rand() < (EXIT_CHANCE[age] || 0) * (good ? 0.5 : 1);
}

// What each league calls its coach of the year. The rest just call it that.
const COACH_AWARDS = {
  NHL: 'Jack Adams Award', AHL: 'Louis A. R. Pieri Award', ECHL: 'John Brophy Award',
  OHL: 'Matt Leyden Trophy', WHL: 'Dunc McCallum Memorial Trophy', QMJHL: 'Ron Lapointe Trophy'
};

/** The league's coach of the year, if it's him: a club that beat its target by a distance. */
export function coachOfYear({ delta, champion, league, rand = Math.random }) {
  if (delta < 2) return null;
  const chance = (delta >= 6 ? 0.45 : delta >= 4 ? 0.25 : 0.08) + (champion ? 0.15 : 0);
  return rand() < chance ? (COACH_AWARDS[league] || 'Coach of the Year') : null;
}

/**
 * Where his spring starts. In a league with a play-in round the top seeds
 * wait it out; everyone else meets the seed that mirrors his own.
 */
export function playoffStart(seed, spots, rounds) {
  const byes = Math.max(0, spots - (rounds[0]?.teams || spots));
  if (seed <= byes) return { round: 1, bye: true, opponentSeed: null };
  return { round: 0, bye: false, opponentSeed: spots + byes + 1 - seed };
}

/** An owner remembers last season less with every summer, the NHL's fastest of all. */
export const summerOwner = (owner, league) => Math.round(owner + (50 - owner) * (league === 'NHL' ? 0.35 : 0.2));

// THE FULL ROSTER. Twenty men: four lines, three pairs and two goalies, drawn
// the way utils/roster draws a man, so their ratings say how strong each unit
// is. Nobody here picks a line: the lineup follows the ratings, and the
// players have views about where it puts them.

const isF = (m) => ['C', 'LW', 'RW'].includes(m.pos);
const unitOf = (m) => (m.pos === 'G' ? 'G' : isF(m) ? 'F' : 'D');

/** What his view of the coach does to his game: a man who's given up plays down, a happy one a little up. */
export const trustShift = (t = 50) => (t < 35 ? -Math.min(4, (35 - t) / 5) : t > 70 ? Math.min(2, (t - 70) / 15) : 0);
const playing = (m) => m.ovr + trustShift(m.trust);

/** Who plays where: each position's men in order of how they're playing. */
export function lineupOf(men = []) {
  const out = {};
  const groups = {};
  for (const m of men.filter(x => !x.gone)) (groups[m.pos] ||= []).push(m);
  for (const list of Object.values(groups)) {
    list.sort((a, b) => playing(b) - playing(a)).forEach((m, line) => { out[m.id] = { unit: unitOf(m), line }; });
  }
  return out;
}

// The league's step down from the NHL in utils/roster's drawToday.
// shortcut: copied from roster.js, change both together if that ever moves.
const LEAGUE_SHIFT = (league) => (league === 'NHL' ? 0 : league === 'AHL' ? -8 : -14);
const LINE_WEIGHT = { F: [1, 0.85, 0.65, 0.4], D: [1, 0.8, 0.55], G: [1, 0] };
const LINE_SHARE = { F: 4, D: 3, G: 2 };

/**
 * How strong the club is, from its players: each man's rating, as he's
 * playing, turned back into the club strength it was drawn from, weighted
 * toward the top of the lineup. Forwards, Defence and Goaltending on the
 * card's scale, and p for the season. level is what puts the club where the
 * league has it when he starts his season (CoachApp, startSeason).
 */
export function rosterStrength(men = [], league = 'NHL', level = 0) {
  const lineup = lineupOf(men);
  const units = { F: [0, 0], D: [0, 0], G: [0, 0] };
  for (const m of men.filter(x => !x.gone && lineup[x.id])) {
    const { unit, line } = lineup[m.id];
    const w = LINE_WEIGHT[unit][line] ?? 0;
    if (!w) continue;
    const s = 0.5 + (playing(m) - 76 - LEAGUE_SHIFT(league) + 16 * (line / LINE_SHARE[unit])) / 22;
    units[unit][0] += s * w;
    units[unit][1] += w;
  }
  const s = (u) => (units[u][1] ? units[u][0] / units[u][1] + level : 0.5);
  const raw = 0.45 * s('F') + 0.3 * s('D') + 0.25 * s('G');
  const p = clamp(raw, 0.02, 0.98);
  const rate = (v) => clamp(Math.round(45 + v * 50), 30, 99);
  return { p, raw, team: rate(p), forwards: rate(s('F')), defence: rate(s('D')), goaltending: rate(s('G')) };
}

const OFFENSIVE = ['Sniper', 'Playmaker', 'Puck-Mover'];
const DEFENSIVE_SYSTEMS = ['trap', 'collapse', 'heavy', 'counter'];

/**
 * A stretch of the season, as the players feel it. Men down the lineup want
 * more ice time, scorers stuck in a defensive system want to be let loose,
 * and now and then a forward falls out with his linemates or a man simply
 * stops responding to the coach. A gripe stays until he's happy again.
 */
export function driftTrust(men = [], { system, archetype, mot = 50 }, rand = Math.random) {
  const lineup = lineupOf(men);
  return men.map(m => {
    if (m.gone || !lineup[m.id]) return m;
    const { unit, line } = lineup[m.id];
    const depth = line >= LINE_SHARE[unit] - 1;
    let d = 0;
    let why = null;
    if (depth) { d -= 2; why = 'icetime'; } else if (line <= (unit === 'F' ? 1 : 0)) d += 1;
    if (!depth && OFFENSIVE.includes(m.archetype) && DEFENSIVE_SYSTEMS.includes(system)) { d -= 2; why ||= 'deployment'; }
    if (rand() < 0.1) { d -= 4; why ||= archetype === 'taskmaster' || unit !== 'F' ? 'dislike' : 'linemates'; }
    if (d < 0 && archetype === 'players') d /= 2;
    // Motivation: at 80 a man sours at seven tenths the speed he would at 50.
    if (d < 0) d *= clamp(1.5 - mot / 100, 0.5, 1.5);
    const trust = bar((m.trust ?? 50) + d);
    const gripe = trust >= 55 ? null : trust < 45 && d < 0 ? why : (m.gripe || null);
    return { ...m, trust, gripe };
  });
}

/**
 * Whether a call still makes sense. A complaint is lined up when a stretch
 * begins, and a trade at the deadline or an earlier call can send the man
 * away before he's had his say.
 */
export const callStands = (card, men = []) => !!card && (card.kind !== 'gripe' || men.some(m => m.id === card.id && !m.gone));

/** The unhappiest man with a gripe who hasn't had his say this season. */
export function gripeFor(men = [], called = []) {
  const list = men.filter(m => m.gripe && !m.gone && !called.includes(m.id)).sort((a, b) => (a.trust ?? 50) - (b.trust ?? 50));
  return list[0]?.id || null;
}

/** The men who have given up on the coach and ask to leave in the summer. */
export const leaversOf = (men = []) => men.filter(m => !m.gone && (m.trust ?? 50) < 25).map(m => m.id);

/** Whether the GM takes the coach's word on a draft pick. */
export const gmFollows = (owner, rand = Math.random) => rand() < Math.min(0.95, 0.55 + owner / 200);
