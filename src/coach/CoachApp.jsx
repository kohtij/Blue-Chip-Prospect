import { useEffect } from 'react';
import { useAppContext } from '../AppContext';
import { LEAGUE_CONFIG, deadlineInJanuary, getConferences, getOpponentPool, getPlayoffRounds, getPrimaryRival, getTeamData } from '../data/teams';
import { getFullTeamName, getPlayoffTitles, inPlace } from '../utils/appHelpers';
import { clubKey } from '../utils/clubs';
import { advanceFrontOffices, ensureFrontOffices } from '../utils/frontOffice';
import { clubRecord, placeIn, projectedTable } from '../utils/leagueState';
import { closeSeason } from '../utils/leagueYear';
import { advancePeers, flagFor, leagueLabel } from '../utils/peers';
import { runProRel } from '../utils/proRel';
import { calledThisJune, nextSummer, playSeason } from '../utils/world';
import { computeCareerScore } from '../utils/careerScore';
import { clubSummer, ownerPush, PLANS, sellClub } from '../utils/juniorClub';
import { formatMoney, formatMoney3 as money, ordinal, withTeamArticle } from '../utils/format';
import { bracketFormat } from '../utils/playoffBracket';
import PlayoffBracket from '../components/PlayoffBracket';
import { seedMark } from '../utils/bracketTree';
import { asBracket, drawBracket, fieldOf, opponentIn, playRound, startRound } from './bracket';
import { ARCHETYPES, CAMP_CARDS, DECIDERS, EVENTS, FILM_CALL, GRIPES, MARKET, MOMENTS, OFFER_TRAITS, PERKS, PREP_CALL, SYSTEMS, TV_NIGHTS, TV_REP, boss, leagueWords, mainAttr, playedAttr, setBossLeague } from './data';
import {
  MINIGAME_ATTR, attrsOf, drawCamps, raiseAttrs, startingAttrs, applyEffects, castOf, coachBonus, coachOfYear, drawCards, drawMoment, drawExtraEvent, drawLateEvent, driftTrust, fillText, callStands, gripeFor, jobOffers, offerFrom, jobRank, outgrown, exitCall, OLD_CLUB_PRESS, friendOwner,
  gameOdds, momentOdds, namesOf, ownerTarget, playDecider, playSegment, playSeries, playoffStart, resolveOption, reviewSeason, rosterStrength, scaleOf,
  salaryFor, standings, startingBars, storiesAfter, summerOwner, callUpChance, firingAfter, newSeason, parentOfferChance
} from './engine';
import { goalGroup, goalNow, goalTarget } from './goal';
import { academyKid, callUpKid, deadlineDeal, endCoachedYear, roomForSeason } from './roster';
import { leagueToWin } from '../utils/challenges';
import { playerArchetype } from '../utils/roster';
import { coachFriends, friendRole, friendWas, gmKey, hireFriend, ownBench, retiredFriends, tiesFor, withTies } from './ties';
import { legacyLine, legacySummer } from '../utils/legacyBuys';
import { boughtTiles, captainsRetired } from '../utils/recapTiles';
import { parentOf } from '../utils/rosterMoves';
import { FEDERATION, PRESS, TOURNEY, afterSeries, benchOf, celebration, cupRun, fireBench, intlOffer, playIntl, pressAfter, specialTeamsSeason, staffBill, staffEffects } from './extras';
import { importsOn, intakeOf, involvementOf, lotteryPick, prospectsFor, realKids } from './draft';
import { fileCoachingCareer, signatureClub } from './legacy';
import { fileWhole, keepStorage } from '../utils/store';
import CoachRetirement from './CoachRetirement';
import Preseason from './Preseason';
import Combine from './Combine';
import { CallPage, Came, Options } from './Call';
import Review from './Review';
import { CoachMinigame } from './Minigames';
import { GAME_TITLES } from './minigameLogic';
import { addGains, diffChips, effectChips, teamMetric } from './labels';
import { againstUs, playShootout, shootersOf } from './shootout';
import { ShootoutPick, ShootoutResult } from './ShootoutScreen';
import { Answers, Office, PickCard, PickCards, PickPage, SeriesPage, Standings, StandingsTable, TheirGames } from './Cards';
import tv from '../art/tv.svg?raw';
import { getPlayoffTrophyImage } from '../data/awards';
import Champions from '../home/Champions';
import { Art, Flag, Go, Page, Press, Stat, Verdict } from '../home/kit';
import { useSlide } from '../home/turn';
import { BLUE } from '../home/look';
import Offer, { OfferPage } from '../home/Offer';
import { plainTitle, say, titled } from '../home/words';
import { clubLook, nationLook } from '../utils/clubLook';
import { boxes, offerRow } from './boxes';

// THE COACHING CAREER, ONE SCREEN.
//
// Everything lives on player.coach, including where he is in the year
// (phase) and the season in progress, so the career save carries it and a
// reload puts him back on the same step. The year runs:
//   archetype (once) → offers → preseason → season → playoffs → review
// and from the review back to the preseason, or to the offers if he's fired,
// out of contract or wanted by a bigger league. After a firing he can spend a
// year on TV ('tv') before the next offers. Retiring opens 'retired', and so
// does the end of the farewell season his age brings (exitCall).
// The strip under it is CoachDashboard.

const byId = (list, id) => list.find(x => x.id === id);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const deal = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n).map(x => x.id);
const yearLabel = (y) => `${y}-${String(y + 1).slice(2)}`;
const clubsOf = (state, league) => getOpponentPool(league).map(t => ({ id: t.id, ...clubRecord(state, t.id, league) }));
const leagueName = (lg) => LEAGUE_CONFIG[lg]?.name || lg;
const GAME = { 7: 'Game Seven', 5: 'Game Five', 3: 'Game Three' };
// What a playoff call is worth over the rest of its series, per point of the
// call's edge, and what a won Game Plan is worth. A call won should carry
// through: with both won against an even club the series is about four in
// five, against a clearly better one about three in four.
const SERIES_EDGE = 0.03;
const PREP_EDGE = 0.03;
// ── The world ───────────────────────────────────────────────────────────────

// A Hall of Famer's name opens one good bench straight away.
const isLegend = (player, coach) => !coach.direct && ['Hall of Famer', 'Generational Icon'].includes(computeCareerScore(player).tier);

function offersFor(player, coach, state, { resign = false } = {}) {
  // Whoever knows him calls first (ties.js), and the rest is the open market.
  const { known, leagues, clubsByLeague, cold } = tiesFor({ player, coach, clubsOf: (lg) => clubsOf(state, lg), legend: isLegend(player, coach) });
  let offers = withTies(player, coach, jobOffers({ reputation: coach.reputation, ovr: coach.ovr, clubsByLeague, exclude: coach.job?.team, known, leagues }));
  // An AHL coach who did the job can hear from his own NHL parent first.
  const last = coach.history?.at(-1);
  const parent = coach.job?.league === 'AHL' && last?.league === 'AHL' ? parentOf(coach.job.team) : null;
  if (parent && Math.random() < parentOfferChance({ reputation: coach.reputation, place: last.place, target: last.target, champion: last.champion })) {
    offers.unshift({ team: parent.id, league: 'NHL', years: 3, trait: 'patient', salary: salaryFor('NHL', coach.ovr), parent: true });
  }
  const wanted = leagueToWin({ ...player, coach });
  if (wanted && !offers.some(o => o.league === wanted)) {
    // Two clubs ask, and the better one gets through.
    const [a, b] = [0, 1].map(() => pick(clubsOf(state, wanted).filter(c => c.id !== coach.job?.team)));
    offers[offers.length < 3 ? offers.length : 2] = { ...offerFrom({ team: (a.p >= b.p ? a : b).id, league: wanted, ovr: coach.ovr }), wanted: true };
  }
  // The junior club he owns has a bench for him to start on, or to land on.
  const own = (!coach.job || coach.review?.fired) && ownBench(player, coach);
  if (own) offers.push(own);
  if (resign) {
    const trait = byId(OFFER_TRAITS, coach.job.trait);
    const salary = Math.round(salaryFor(coach.job.league, coach.ovr) * (trait?.pay || 1) / 5000) * 5000;
    offers.unshift({ team: coach.job.team, league: coach.job.league, years: coach.owner >= 70 ? 3 : 2, salary, trait: coach.job.trait, resign: true });
  }
  // His last season is one season, wherever he spends it.
  if (coach.farewell) offers = offers.map(o => ({ ...o, years: 1 }));
  return { offers, cold };
}

/** On to the job offers, with who called and who wouldn't. */
const hearOffers = (player, coach, state, opts) => {
  const { offers, cold } = offersFor(player, coach, state, opts);
  return { ...coach, phase: 'offers', offers, cold };
};

/** What the network pays: more for a bigger name. */
const tvPay = (coach) => Math.round((150000 + coach.reputation * 800) / 5000) * 5000;

/**
 * A summer among his old teammates and coaches: now and then one gets a
 * general manager's job or buys a club, and now and then one is out of it. In the NHL the club's
 * front office says the same. Returns { gms, office, news }.
 */
function friendsSummer(player, coach, state, { office, changes = [], odds = 0.4 }) {
  const gone = new Set(changes.map(ch => gmKey('NHL', ch.teamId)));
  let gms = Object.fromEntries(Object.entries(coach.gms || {}).filter(([k]) => !gone.has(k) && (k.startsWith('NHL:') || !chance(0.1))));
  if (Object.keys(gms).length >= 5 || !chance(odds)) return { gms, office, news: [] };
  const { clubsByLeague } = tiesFor({ player, coach: { ...coach, gms }, clubsOf: (lg) => clubsOf(state, lg) });
  const made = hireFriend({ gms, friends: [...retiredFriends(player), ...coachFriends(player)], clubsByLeague, exclude: coach.job?.team });
  gms = made.gms;
  const h = made.hired;
  if (!h) return { gms, office, news: [] };
  const o = h.league === 'NHL' && office?.[h.team];
  const club = (c) => withTeamArticle(getFullTeamName(c.team, c.league), c.league);
  return {
    gms, office: o ? { ...office, [h.team]: { ...o, gm: { ...o.gm, name: h.name, since: coach.since + coach.seasons } } } : office,
    news: [{ name: h.name, crest: { team: h.team, league: h.league }, line: `${h.owns ? `Bought ${club(h)}` : `Is the new ${h.league === 'NCAA' ? 'athletic director' : 'general manager'} of ${club(h)}`}. He ${h.coach ? 'coached you with' : 'played with you for'} ${club(h.with)}.` }]
  };
}

const chance = (p) => Math.random() < p;

// A man who picked his kind on the creation screen skips the question.
function Settled({ onSettle }) {
  // Once, on arrival.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { onSettle(); }, []);
  return null;
}

// A second call for a stretch: the unhappiest player if one has a gripe to
// air, a story if one is due, otherwise a fresh event half the time.
function extraCall(men, called, seen, year, ctx, exclude) {
  const who = gripeFor(men, called);
  if (who) return { kind: 'gripe', id: who, reason: men.find(m => m.id === who).gripe };
  const id = drawExtraEvent(seen, year, Math.random, ctx, exclude);
  return id && (byId(EVENTS, id).story || Math.random() < 0.5) ? { kind: 'event', id } : null;
}

// Where his club picks this June, 0 for first overall and 1 for last: the
// worse last season went, the earlier the pick.
function pickShareOf(coach, state) {
  const { team, league } = coach.job;
  const last = coach.history?.at(-1);
  if (last?.team === team && last?.league === league && last.size > 1) return (last.size - last.place) / (last.size - 1);
  const clubs = clubsOf(state, league);
  const place = placeIn(projectedTable(state, clubs, league), team) || Math.ceil(clubs.length / 2);
  return clubs.length > 1 ? (clubs.length - place) / (clubs.length - 1) : 0.5;
}

// The summer's one decision he's in on (draft.js, involvementOf): which draft,
// which round, where that pick falls after any lottery, and the scouts' three
// kids for it. A later round means a deeper pick and weaker kids.
function intakeRows(player, coach, state, year) {
  const { team, league } = coach.job;
  const club = `${league}:${team}`;
  const roster = coach.menClub === club ? coach.men || [] : [];
  const imps = importsOn(roster);
  const taken = [...roster, ...(coach.prospects || []).map(p => p.man)];
  const inv = involvementOf(league, team, { importsFull: imps.length >= 3 });
  const clubs = clubsOf(state, league).length || 1;
  const share = pickShareOf(coach, state);
  const base = Math.max(1, Math.round(1 + share * (clubs - 1)));
  const last = coach.history?.at(-1);
  const missedPlayoffs = last?.team === team && last?.league === league ? last.place > (LEAGUE_CONFIG[league]?.playoffSpots || 8) : share < 0.5;
  const scouting = attrsOf(coach).sco;
  const { key, round } = inv;
  const at = { league, team, scouting };
  // Where in each round the club picks: a lottery reshapes only the first.
  const lot = round === 1 ? lotteryPick(key, { pick: base, missedPlayoffs, clubs }) : { pick: base, note: null };
  let row;
  if (key === 'IMPORT') {
    // The Import Draft alternates between the three leagues' clubs, worst first.
    const inRound = (base - 1) * 3 + 1 + ((['OHL', 'WHL', 'QMJHL'].indexOf(league) + year) % 3);
    const pick = (round - 1) * clubs * 3 + inRound;
    // Sixteen-year-olds go in round one only, and one to a club.
    const noSixteen = round > 1 || imps.some(m => m.age <= 16);
    row = { key, round, pick, free: 3 - imps.length, noSixteen, prospects: prospectsFor('IMPORT', { league, pickShare: (pick - 1) / (clubs * 12), year, scouting, noSixteen, taken, real: realKids(player, key, { ...at, noSixteen }) }) };
  } else {
    // The NHL draft has been held by now, so his club's pick is where it was.
    const pick = (key === 'NHL' && calledThisJune(player).filter(m => m.draftedBy === team)[round - 1]?.pick) || (round ? (round - 1) * clubs + lot.pick : lot.pick);
    row = { key, round, pick, lottery: lot.note, prospects: prospectsFor(key, { league, pickShare: round ? Math.min(1.3, (pick - 1) / (clubs * 4)) : share, year, scouting, taken, real: realKids(player, key, { ...at, pick }) }) };
    // A tender takes the place of the club's first pick, so it's on the
    // table only when he's asked about the first round.
    if ((key === 'USHL1' || key === 'USHL2') && round === 1) row.tender = true;
    // Now and then the best sixteen-year-old around is bound for the NTDP.
    if (key === 'USHL1' && Math.random() < 0.5) row.ntdp = prospectsFor('NTDP', { league, pickShare: 0, year: `${year}x` })[0].man.name;
  }
  return { rows: [{ ...row, result: null }], extra: [] };
}

// A club that takes on kids sends him to look at them before his season starts.
function toNextSeason(player, coach, state) {
  const year = coach.since + coach.seasons;
  if (!intakeOf(coach.job.league, coach.job.team).length || coach.combineYear === year) return startSeason(player, coach, state);
  const { rows, extra } = intakeRows(player, coach, state, year);
  return { ...coach, phase: 'combine', combineYear: year, prospects: [...(coach.prospects || []), ...extra], combine: { year, rows } };
}

function startSeason(player, coach, state) {
  const year = coach.since + coach.seasons;
  const { team, league } = coach.job;
  const clubs = clubsOf(state, league);
  const trait = byId(OFFER_TRAITS, coach.job.trait) || {};
  // A rebuilding club's owner asks for less in the first two seasons.
  const shift = coach.job.seasons < 2 ? (trait.targetShift || 0) : 0;
  // After a season that beat his target here, the owner expects more.
  const last = coach.history?.at(-1);
  const lastDelta = coach.job.seasons > 0 && last?.team === team && last?.league === league ? last.target - last.place : 0;
  const me = clubRecord(state, team, league);
  const { left, leftUnhappy, draftee, before, ...room } = roomForSeason(player, coach, { team, league, year });
  // The world says how good his club is and the men say how that changes: a
  // kid he brought in, a trade, a room that's had enough of him.
  room.level = me.p - before;
  // Now and then one of his academy's graduates is ready, and he takes the
  // place of the weakest skater (utils/legacyBuys).
  const grad = coach.built?.academy != null && coach.job.seasons > 0 && chance(0.35)
    ? academyKid(player, room.men, { league, team, strength: before }) : null;
  if (grad) room.men = grad.men;
  // His club is as strong as its players, and the owner's projection knows it.
  const rs = rosterStrength(room.men, league, room.level);
  const key = league === 'NHL' ? team : clubKey(team, league);
  const known = { ...state, [key]: { ...me, p: rs.p } };
  const paper = projectedTable(known, clubs, league);
  const asked = ownerTarget({ projected: placeIn(paper, team) || Math.ceil(clubs.length / 2), lastDelta, shift, ovr: coach.ovr, size: clubs.length });
  // He asks for it in the division or the conference, where the league has them (goal.js).
  const goal = goalGroup(league, team);
  const projected = goal ? goalTarget(goal, { league, team, rows: paper, place: asked }) : asked;
  // A man who asked out of the room is a story the next time they meet. A
  // new job starts with none: the old room's stories stayed with the old club.
  const gone = leftUnhappy?.[0];
  const stories = coach.job.seasons > 0 ? { ...(coach.stories || {}) } : {};
  if (gone) stories.departed = { id: gone.id, name: gone.name, year: year - 1 };
  if (draftee) stories.draftee = { id: draftee.id, name: draftee.name, year: year - 1 };
  if (grad) stories.academy = { id: grad.in.id, name: grad.in.name, year };
  // When each man joined him and what he was then, for the room's arcs.
  room.men = room.men.map(m => ({ ...m, since: m.since ?? year, firstOvr: m.firstOvr ?? m.ovr }));
  // One summer camp always suits the kind of coach he is and, in his first
  // three summers, one the player he was.
  const suits = { coach: mainAttr(coach.archetype), ...(coach.seasons < 3 ? { player: playedAttr(playerArchetype(player)) } : {}) };
  const cast = castOf(room.men);
  const ctx = { men: room.men, cast, coach, stories, year, league };
  const cards = drawCards(coach.seen, year, Math.random, ctx);
  const rival = getPrimaryRival(team, league);
  if (rival) cards[1] = { ...cards[1], rival: rival.id };
  const seen = { ...coach.seen };
  cards.filter(c => c.kind === 'event').forEach(c => { seen[c.id] = year; });
  // The opening stretch always has a video session before the first game.
  const first = { kind: 'film' };
  // The room settles back toward neutral over a summer, and toward what the
  // men in it think of him.
  const trust = room.men.reduce((a, m) => a + (m.trust ?? 50), 0) / room.men.length;
  let mood = coach.room + (55 - coach.room) * 0.3 + (trust - 50) * 0.2;
  if (coach.archetype === 'taskmaster' && coach.job.seasons >= 2) mood -= 6;
  if (coach.archetype === 'tactician' && coach.job.seasons === 0) mood -= 4;
  return {
    ...coach, ...room, room: Math.round(Math.min(100, Math.max(0, mood))), seen, stories,
    // A second season at the same club starts with last year's goodwill fading.
    owner: coach.job.seasons > 0 ? summerOwner(coach.owner, league) : coach.owner, phase: 'preseason', offers: [], review: null,
    season: {
      year, team, league, size: clubs.length, goal, projected, target: projected, expectation: null,
      perkChoices: deal(PERKS.filter(p => !p.paid), 3), campSuits: suits, campChoices: drawCamps(3, Math.random, Object.values(suits).filter(Boolean)), paidCamp: pick(CAMP_CARDS.filter(c => c.paid)).id, systemChoices: deal(SYSTEMS, 3), perk: null, camp: null, system: null,
      ratings: rs, base: rs.p, clubAge: room.men.reduce((a, m) => a + m.age, 0) / room.men.length, clubSeasons: coach.job.seasons,
      help: trait.strength || 0, edge: 0, cards, card: 0, sub: 0, extras: [first, null, null], called: [], ovrStart: coach.ovr, mgGains: {},
      view: 'card', result: null, sim: null, playoffs: null, cast, left
    }
  };
}

function pickOpponent(po, strengths, team) {
  if (po.round === 0 && po.opponentSeed) {
    const mirror = po.qualified[po.opponentSeed - 1];
    if (mirror && mirror !== team) return mirror;
  }
  const pool = po.qualified.filter(id => id !== team && !po.beaten.includes(id));
  const list = pool.length ? pool : Object.keys(strengths).filter(id => id !== team);
  const a = pick(list), b = pick(list);
  return strengths[a] >= strengths[b] ? a : b;
}

// What a call changed: the bars, the team's form and what each man thinks.
function diffOf(before, after) {
  const trust = (after.men || []).map(m => {
    const was = (before.men || []).find(x => x.id === m.id);
    return { id: m.id, name: m.name, d: (m.trust ?? 50) - (was?.trust ?? 50) };
  }).filter(t => t.d);
  return {
    room: after.room - before.room, owner: after.owner - before.owner, press: after.press - before.press,
    edge: (after.season?.edge || 0) - (before.season?.edge || 0), trust
  };
}

// What an option gives and costs, for the call's row. A gamble shows both ways
// it can go; a rivalry night adds the crowd's verdict to each.
function optionChips(o, { names, archetype, rival }) {
  const crowd = (won) => (rival ? { press: won ? 4 : -4, room: won ? 2 : 0 } : {});
  const add = (a = {}, b = {}) => Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map(k => [k, typeof a[k] === 'object' ? a[k] : (a[k] || 0) + (b[k] || 0)]));
  const chips = (fx) => effectChips(fx, { names, archetype });
  if (o.win !== undefined) return { risky: true, works: chips(add({ edge: o.win }, crowd(true))), fails: chips(add({ edge: o.lose }, crowd(false))) };
  if (o.odds !== undefined) return { risky: true, works: chips(add(o.effects, crowd(true))), fails: chips(add(o.fail?.effects, crowd(false))) };
  return { risky: false, works: chips(add(o.effects, crowd(true))) };
}

// ── Pieces ──────────────────────────────────────────────────────────────────

/** How hard a minigame is: the moment's stakes, eased by a Bench Boss and the bench perks. */
// His video coach makes every game a little easier to read.
const gameDifficulty = (base, coach) => Math.max(0, Math.min(1, base - momentOdds(coach) - staffEffects(coach.staff).ease));

// Where he is in the season. The CHL trades until January and everybody else
// who trades until March. College doesn't.
const seasonSteps = (league) => [['October', 'Opening'],
  ...(deadlineInJanuary(league) ? [['January', 'Deadline'], ['March', 'Stretch Run']] : [['December', 'Midseason'], ['March', MARKET[league] ? 'Deadline' : 'Stretch Run']]),
  ['April', 'Playoffs']].map(([name, sub]) => ({ name, sub }));
const TV_STEPS = [['October', 'On Air'], ['Winter', 'The Big Question'], ['Summer', 'New Offers']].map(([name, sub]) => ({ name, sub }));

// ── The screen ──────────────────────────────────────────────────────────────

// The three leagues whose champions meet for the Memorial Cup.
const CHL = ['OHL', 'WHL', 'QMJHL'];

export default function CoachApp() {
  const { player, setPlayer, handleNewGame } = useAppContext();
  // A new step of the year is a new page: back to the top, so the draft
  // screen's start button doesn't leave him at the bottom of the preseason,
  // and Continue under a long standings table lands him on the next card.
  const c0 = player?.coach;
  const page = [c0?.phase, c0?.combine?.rows?.filter(r => r.result).length, c0?.season?.view, c0?.season?.card, c0?.season?.playoffs?.view, c0?.season?.playoffs?.round].join('|');
  useEffect(() => {
    try { window.scrollTo({ top: 0, left: 0, behavior: 'instant' }); }
    catch { window.scrollTo(0, 0); }
  }, [page]);
  // What a page of the review has been answered with is another page of it.
  useSlide([page, c0?.phase === 'review' && Object.values(c0.review || {}).filter(Boolean).length].join('|'));
  if (!player?.coach) {
    return (
      <Page alone><div className="max-w-[640px] mx-auto px-4 py-16"><Go onClick={handleNewGame}>Start a New Career</Go></div></Page>
    );
  }
  // A coach saved before the coaching year existed starts at the top of it.
  // What he built with his own money is the player's, and the coach reads it (utils/legacyBuys).
  const coach = { room: 55, owner: 60, press: 50, phase: 'archetype', offers: [], seen: {}, awards: [], ...player.coach, built: player.built || {} };
  const state = player.leagueState;
  const s = coach.season;
  const words = leagueWords(s?.league || coach.job?.league);
  setBossLeague(s?.league || coach.job?.league, !!coach.job?.own && !['offers', 'tv'].includes(coach.phase));
  const names = { ...words, ...namesOf(coach.men, s?.cast) };
  const fill = (t) => boss(fillText(t, names));
  const save = (next, extra = {}) => setPlayer(p => ({ ...p, ...extra, coach: next }));
  const saveSeason = (patch, base = coach) => save({ ...base, season: { ...base.season, ...patch } });

  // A stretch of games: each man takes a view of his minutes, his role and
  // his coach, and plays the way he feels.
  const playStretch = (c) => {
    const cs = c.season;
    const men = driftTrust(c.men, { system: cs.system, archetype: c.archetype, mot: attrsOf(c).mot });
    const ratings = rosterStrength(men, cs.league, c.level);
    const live = men.filter(m => !m.gone);
    const trust = live.reduce((a, m) => a + (m.trust ?? 50), 0) / (live.length || 1);
    const room = Math.round(Math.min(100, Math.max(0, c.room + (trust - 50) * 0.1)));
    const sim = playSegment(cs.sim, ratings.p + coachBonus(c));
    // At the deadline the owner looks at the table.
    let owner = c.owner;
    if (sim.segment === 2) {
      const { gap } = goalNow(cs, standings(sim));
      owner = Math.max(0, Math.min(100, owner + (gap > 4 ? -8 : gap > 2 ? -4 : gap < -2 ? 4 : 0)));
    }
    // Around the league: a coach fired near the bottom, or, for an AHL
    // coach doing the job, his NHL parent firing its own and calling him up.
    const parent = cs.league === 'AHL' && !cs.callUpDeclined ? parentOf(cs.team) : null;
    const callUp = parent && sim.segment < 3 && chance(callUpChance({ reputation: c.reputation, place: goalNow(cs, standings(sim)).gap, target: 0, parentP: clubRecord(state, parent.id, 'NHL').p })) ? parent.id : null;
    const fired = callUp ? null : firingAfter(sim, cs.team);
    const benches = fired ? fireBench(c.benches, cs.league, fired.team, cs.year) : c.benches;
    const named = fired && { out: benchOf(c.benches, cs.league, fired.team).name, in: benchOf(benches, cs.league, fired.team).name };
    const news = [...(cs.news || []), ...(callUp ? [{ segment: sim.segment, team: callUp, league: 'NHL', parent: true }] : fired ? [{ segment: sim.segment, league: cs.league, ...fired, ...named }] : [])];
    // The press, after a stretch that moved him up or down the table.
    const presser = cs.sim.segment > 0 ? pressAfter({ before: placeIn(standings(cs.sim), cs.team), after: placeIn(standings(sim), cs.team) }) : null;
    save({ ...c, men, room, owner, benches, season: { ...cs, base: ratings.p, ratings, sub: 0, view: 'table', sim, news, callUp, presser, pressNote: null, gmNote: null } });
  };

  // THE CALL-UP. The AHL part of the year goes into his history as a season
  // of its own, and he takes over the parent club where it stands: its record
  // so far, a new room, the system he already runs and no camp.
  const takeCallUp = () => {
    const cs = coach.season;
    const me = standings(cs.sim).find(r => r.id === cs.team);
    const entry = { year: cs.year, team: cs.team, league: cs.league, place: me.place, size: cs.size, target: me.place - goalNow(cs, standings(cs.sim)).gap, roundsWon: 0, champion: false, ovr: coach.ovr, w: me.w, l: me.l, otl: me.otl, calledUp: true, playoffs: false };
    const job = { team: cs.callUp, league: 'NHL', years: 2, salary: salaryFor('NHL', coach.ovr), trait: 'patient', seasons: 0 };
    const next = startSeason(player, { ...coach, ...startingBars(job.trait, coach.archetype, 'NHL'), job, history: [...(coach.history || []), entry] }, state);
    const ns = next.season;
    const clubs = getOpponentPool('NHL').map(x => ({ id: x.id, ...clubRecord(state, x.id, 'NHL') }));
    let sim = newSeason({ clubs, team: job.team, league: 'NHL', games: LEAGUE_CONFIG.NHL?.games || 82 });
    // The man he replaces was losing with this group.
    for (let k = 0; k < cs.sim.segment; k++) sim = playSegment(sim, sim.strengths[job.team] - 0.04);
    // The owner asks him to hold the place he inherits, no more.
    const target = Math.max(ns.target, goalNow(ns, standings(sim)).place);
    save({
      ...next, phase: 'season',
      season: { ...ns, expectation: 'par', target, system: cs.system, sim, card: cs.card, sub: 0, view: 'table', extras: [null, null, null], calledUpFrom: { team: cs.team, league: cs.league, segment: cs.sim.segment } }
    }, { team: job.team, league: 'NHL' });
  };

  const takeJob = (offer) => {
    const kept = offer.resign && coach.job;
    const job = { team: offer.team, league: offer.league, years: offer.years, salary: offer.salary, trait: offer.trait, seasons: kept ? coach.job.seasons : 0, ...(offer.own ? { own: true } : {}), ...(offer.promised ? { promised: true } : {}) };
    const fresh = kept ? {} : startingBars(offer.trait, coach.archetype, offer.league, offer);
    save(toNextSeason(player, { ...coach, ...fresh, job, start: null }, state), { team: offer.team, league: offer.league });
  };

  // THE WORLD'S YEAR. It plays its season as it does in the player career:
  // every league's table and playoffs, the NHL draft, the front offices,
  // promotion and relegation, his old draft class, and the junior club he
  // owns. mine is the club he coached, or null for a year away. next picks up
  // the old teammates who run clubs now. Returns the player a year older.
  const aroundTheWorld = (next, { year, played, peers, mine = null }) => {
    const world = closeSeason({ state, history: player.leagueHistory, office: player.frontOffice, capSheets: player.capSheets, year, mine: mine && { league: mine.league, team: mine.team, standing: mine.place }, player: null });
    let leagueHistory = world.history;
    const rec = mine?.champion && leagueHistory.seasons?.[year]?.[mine.league];
    if (rec) leagueHistory = { ...leagueHistory, seasons: { ...leagueHistory.seasons, [year]: { ...leagueHistory.seasons[year], [mine.league]: { ...rec, champion: mine.team } } } };
    // Then every club fills its roster for next season (utils/world).
    const { world: pointer, leagueState } = nextSummer(played, player, peers, { state: world.state, order: leagueHistory.seasons[year]?.NHL?.draft?.order });
    const fo = advanceFrontOffices(ensureFrontOffices(world.office, leagueState, year + 1), leagueState, year + 1);
    const pr = runProRel({ summer: year + 1, leagueState, moves: player.clubMoves, me: mine && { team: mine.team, league: mine.league, standing: mine.place, title: mine.champion } });
    const aged = { ...player, world: pointer, leagueState, leagueHistory, capSheets: world.capSheets, clubMoves: pr.moves, peers, age: (player.age || 30) + 1 };
    const friends = friendsSummer(aged, next, leagueState, { office: fo.office, changes: fo.changes });
    next.gms = friends.gms;
    let after = { ...aged, frontOffice: friends.office, ...(pr.mine ? { league: pr.mine.to } : {}) };
    // The junior club he owns: its report, its profit or loss, and the plan
    // for next season wait on the review.
    const owned = clubSummer(after);
    if (owned) after = owned.player;
    delete after.coach;
    const club = mine && getFullTeamName(mine.team, mine.league);
    return {
      after, pr, report: owned?.report,
      news: [
        ...fo.changes.filter(ch => mine?.league === 'NHL' && ch.teamId === mine.team)
          .map(ch => ({ name: 'Your General Manager', crest: mine, line: `${ch.fired ? `The owner fired ${ch.out}` : `${ch.out} stepped down`}. ${ch.in} takes over.` })),
        ...(pr.mine ? [{ name: pr.mine.dir === 'up' ? 'Promoted' : 'Relegated', crest: mine, line: `${withTeamArticle(club, mine.league, true)} ${pr.mine.dir === 'up' ? 'won promotion to' : 'were relegated to'} ${leagueName(pr.mine.to)}.` }] : []),
        ...friends.news,
        ...pr.news.slice(0, 2).map(line => ({ name: 'Promotion and Relegation', line })),
        ...captainsRetired(after),
        ...peers.filter(x => x.justRetired).slice(0, 2).map(x => ({ name: x.name, line: 'Retired this summer. He was in your draft year.' }))
      ]
    };
  };

  // WHAT A SUMMER STILL OWES HIM once he leaves the review: the talk about his
  // age, the junior club he owns, his country's call. Each is a screen of its
  // own, and then it's on to the offers or the next season (then).
  const exitDue = (r) => !!r.exit && !r.exitSeen;
  const clubDue = (r) => !!(player.club && r.club && !r.clubPlan);
  const intlDue = (r) => !!(r.intl && !r.intlResult?.seen && !r.intlResult?.passed);
  const go = (c, st, then, p = player) => (then.offers ? hearOffers(p, c, st, then.opts) : toNextSeason(p, c, st));
  const onward = (c, st, then, patch) => save(exitDue(c.review) || clubDue(c.review) || intlDue(c.review)
    ? { ...c, phase: 'review', review: { ...c.review, clubThen: then } } : go(c, st, then, { ...player, ...patch }), patch);

  // A YEAR ON TV, between a firing and the next bench. The world plays on, he
  // gets a year older, and what he says on the air is worth some Reputation.
  const finishTv = () => {
    const { night, rep } = coach.tv;
    const year = coach.since + coach.seasons;
    const next = { ...coach, seasons: coach.seasons + 1, reputation: Math.max(0, Math.min(1000, coach.reputation + rep)), tvYears: [...(coach.tvYears || []), year], tv: null };
    const { after, report } = aroundTheWorld(next, { year, played: playSeason(player), peers: advancePeers(player.peers) });
    const pay = tvPay(coach);
    after.stats = { ...after.stats, earnings: (after.stats?.earnings || 0) + pay, careerEarnings: (player.stats?.careerEarnings || player.stats?.earnings || 0) + pay };
    next.review = { year, fired: true, tv: night, club: report, exit: exitCall({ age: after.age }) };
    onward(next, after.leagueState, { offers: true }, after);
  };

  const finishSeason = (base, { roundsWon = 0, champion = false, firedMidSeason = false, memCup = null } = {}) => {
    const ss = base.season;
    const table = standings(ss.sim);
    const place = placeIn(table, ss.team);
    const mine = table.find(r => r.id === ss.team);
    // What the owner asked for, as he put it, and as a place in the league.
    const goal = goalNow(ss, table), target = place - goal.gap;
    // Springs in a row without playoffs at this club, this one included.
    let droughtYears = 0;
    if (!ss.playoffs) {
      droughtYears = 1;
      for (const h of [...(base.history || [])].reverse()) {
        if (h.team !== ss.team || h.league !== ss.league || h.playoffs !== false) break;
        droughtYears++;
      }
    }
    const r = reviewSeason({
      coach: base, droughtYears, target, place, expectation: ss.expectation, roundsWon, champion, league: ss.league,
      growth: byId(PERKS, ss.perk)?.growth || 0, youngRoster: ss.clubAge < 26.5, jobSeasons: base.job.seasons,
      repScale: byId(OFFER_TRAITS, base.job.trait)?.repScale || 1, madePlayoffs: !!ss.playoffs, own: base.job.own
    });
    const fired = !base.job.promised && (r.fired || firedMidSeason);
    const award = firedMidSeason ? null : coachOfYear({ delta: r.delta, champion, league: ss.league });
    // Nobody signs a contract with himself, so his own club's never runs down.
    const job = { ...base.job, years: base.job.years - (base.job.own ? 0 : 1), seasons: base.job.seasons + 1 };
    const finalRound = ss.playoffs?.rounds.at(-1)?.name;
    const outIn = ss.playoffs && !champion ? ss.playoffs.rounds[ss.playoffs.round]?.name : null;
    const gamesLeft = ss.sim.games - (mine.w + mine.l + mine.otl);
    // The year's special teams, his staff's bill, and a few benches around
    // the league changing hands over the summer.
    const special = specialTeamsSeason(ss.special);
    const staffCost = staffBill(base.staff, job.salary);
    let benches = base.benches;
    const changed = [];
    for (const r0 of table.slice(-8)) {
      if (r0.id === ss.team || !chance(0.25) || changed.length >= 2) continue;
      const out = benchOf(benches, ss.league, r0.id).name;
      benches = fireBench(benches, ss.league, r0.id, ss.year + 1);
      changed.push({ name: getFullTeamName(r0.id, ss.league), crest: { team: r0.id, league: ss.league }, line: `Fired ${out}. ${benchOf(benches, ss.league, r0.id).name} takes over behind the bench.` });
    }
    const next = {
      ...base, ovr: r.ovr, attrs: r.attrs, reputation: r.reputation, owner: r.owner, press: r.press, job, benches,
      seasons: base.seasons + 1, phase: 'review', season: null,
      awards: award ? [...(base.awards || []), { year: ss.year, name: award, league: ss.league }] : (base.awards || []),
      history: [...(base.history || []), {
        year: ss.year, team: ss.team, league: ss.league, place, size: ss.size, target, goal, roundsWon, champion,
        ovr: r.ovr, w: mine.w, l: mine.l, otl: mine.otl, fired, firedMidSeason, award, playoffs: !!ss.playoffs,
        cup: champion && finalRound ? finalRound.replace(/ Final$/, '') : undefined,
        // The Memorial Cup after a CHL title: 'won', or the stage it was lost in.
        ...(memCup ? { memCup } : {}),
        ...(special ? { pp: special.pp, pk: special.pk } : {})
      }],
      review: {
        ...r, fired, firedMidSeason, gamesLeft, award, year: ss.year, team: ss.team, league: ss.league, place, size: ss.size,
        target, goal, champion, finalRound, outIn, lostTo: outIn ? ss.playoffs.opponent : null, lostScore: outIn && ss.playoffs.series?.losses > 1 ? `${ss.playoffs.series.losses}-${ss.playoffs.series.wins}` : null, madePlayoffs: !!ss.playoffs, salary: job.salary, memCup,
        // Coach OVR over the whole season, minigames included.
        ovrSeason: r.ovr - (ss.ovrStart ?? base.ovr), mgGains: ss.mgGains || {}, camp: ss.camp,
        ownerGain: r.owner - base.owner, w: mine.w, l: mine.l, otl: mine.otl,
        special, staffCost, intl: firedMidSeason ? null : intlOffer({ reputation: r.reputation, nat: player.nat })
      }
    };
    const { men, played, peers } = endCoachedYear(player, base, {
      league: ss.league, team: ss.team, dev: attrsOf(base).dev + staffEffects(base.staff).dev + (base.built?.centre != null ? 30 : 0),
      peers: advancePeers(player.peers)
    });
    next.men = men;
    const { after, news, report, pr } = aroundTheWorld(next, { year: ss.year, played, peers, mine: { league: ss.league, team: ss.team, place, champion } });
    // What he built with his own money, a year on (utils/legacyBuys).
    const built = legacySummer({ built: player.built, legacy: player.legacy }, ss.year, { coach: true });
    next.reputation = Math.min(1000, next.reputation + built.rep);
    const grad = base.stories?.academy?.year === ss.year ? base.stories.academy.name : null;
    next.review.news = [...(ss.deal ? [{ name: 'Your Trade Deadline', crest: { team: ss.team, league: ss.league }, line: ss.deal }] : []), ...news, ...changed];
    next.review.built = [...(grad ? [`${grad}, from your academy, played his first season for you.`] : []), ...built.lines];
    if (pr.mine) next.job = { ...next.job, league: pr.mine.to };
    if (report) next.review.club = report;
    // His farewell season is his last one. Otherwise his age may bring the call.
    if (base.farewell) next.review.last = true;
    else next.review.exit = exitCall({ age: after.age, good: champion || r.delta > 0, safe: base.job.own });
    // He's paid for the year.
    after.stats = {
      ...after.stats, earnings: Math.max(0, (after.stats?.earnings || 0) + job.salary - staffCost),
      careerEarnings: (player.stats?.careerEarnings || player.stats?.earnings || 0) + job.salary
    };
    if (player.built) after.legacy = built.legacy;
    save(next, after);
  };

  const look = coach.job ? clubLook(player.team, player.league) : BLUE;
  const home = { look, team: player.team, league: player.league };
  let body;

  if (coach.phase === 'archetype') {
    // An old teammate or two has moved upstairs by the time he takes a bench.
    const settle = (id) => {
      const c = { ...coach, archetype: id, attrs: startingAttrs(id), ovr: 50 };
      const f = friendsSummer(player, c, state, { office: player.frontOffice, odds: 1 });
      save(hearOffers(player, { ...c, gms: f.gms }, state), { frontOffice: f.office });
    };
    // A challenge starts him in a job he already has (utils/challenges).
    body = coach.start ? <Settled onSettle={() => takeJob(coach.start)} /> : coach.archetype ? <Settled onSettle={() => settle(coach.archetype)} /> : (
      <PickPage look={BLUE} title="What Kind of Coach Are You?" line="You pick this once, and it stays with you for the whole coaching career."
                next={{ ready: !!coach.leaning, label: "See Who’s Calling", wait: 'Pick One', onClick: () => settle(coach.leaning) }}>
        <PickCards>
          {ARCHETYPES.map(a => <PickCard key={a.id} title={a.name} line={a.flavor} outs={boxes(a)} picked={coach.leaning === a.id} play={!coach.leaning} onPick={() => save({ ...coach, leaning: a.id })} />)}
        </PickCards>
      </PickPage>
    );
  } else if (coach.phase === 'offers') {
    const here = coach.job && withTeamArticle(getFullTeamName(coach.job.team, coach.job.league), coach.job.league);
    const Here = here && here.charAt(0).toUpperCase() + here.slice(1);
    const fired = !!coach.review?.fired;
    const contractUp = coach.job && !fired && coach.job.years <= 0;
    const canStay = coach.job && !fired && coach.job.years > 0;
    const extension = coach.offers.find(o => o.resign);
    const line = !coach.job ? 'These clubs want you as their head coach. Pick where you start.'
      : coach.review?.tv ? 'A year on TV, and your name is going around again. These clubs want to talk.'
      : fired ? `${Here} let you go. These clubs still want to talk.`
        : contractUp && extension ? `Your contract with ${here} is up, and they want you back. Other clubs have called too.`
          : contractUp ? `Your contract with ${here} is up, and they didn't offer you a new deal. You're on the open market.`
            : `You have ${coach.job.years} ${coach.job.years === 1 ? 'year' : 'years'} left with ${here}. ${outgrown(coach.job.league, coach.reputation) ? 'Bigger' : 'Other'} clubs have started calling.`;
    const cold = coach.cold;
    // What people who know him there are worth, on top of what comes with the job.
    const tiePerks = (o) => [
      ...(o.old ? [{ name: 'Your old fans', effect: `+${OLD_CLUB_PRESS} PRESS` }] : []),
      ...(o.gm ? [{ name: o.gm.owns ? 'A friend owns the club' : 'A friend in the front office', effect: `+${friendOwner(o.gm)} OWNER` }] : [])
    ];
    const rows = (list) => (list || []).map(offerRow);
    body = (
      <OfferPage look={look} title={fired && !coach.review?.tv ? 'Let Go' : contractUp ? 'Your Next Contract' : 'Job Offers'} line={fired && !coach.review?.tv && !coach.farewell ? line.replace(/talk\.$/, 'talk, and so does the network.') : line}
                 after={cold && <p className="max-w-[1280px] mx-auto px-4 web:px-10 pb-7 text-[16px] web:text-[18px] leading-[1.45] font-medium">{say(`${cold.name} ${cold.owns ? 'owns' : 'runs'} ${withTeamArticle(getFullTeamName(cold.team, cold.league), cold.league)} now. The two of you never got on when ${cold.coach ? 'he coached you' : 'you played together'}, and he isn't calling.`)}</p>}>
        {canStay && (
          <Offer team={coach.job.team} league={coach.job.league} tag="Your Club" big={money(coach.job.salary)} small={`/year, ${coach.job.years} ${coach.job.years === 1 ? 'year' : 'years'} left`}
                 lines={['Head coach', boss(coach.owner >= 60 ? 'The owner is happy with you' : coach.owner >= 40 ? 'The owner is watching closely' : 'The owner is losing patience')]}
                 perks={rows(byId(OFFER_TRAITS, coach.job.trait)?.perks)} flaws={rows(byId(OFFER_TRAITS, coach.job.trait)?.flaws)}
                 go={{ label: 'Stay', onClick: () => save(toNextSeason(player, coach, state)) }} />
        )}
        {coach.offers.map(o => {
          const clubs = clubsOf(state, o.league);
          const rows0 = projectedTable(state, clubs, o.league), goal = goalGroup(o.league, o.team);
          const projected = placeIn(rows0, o.team);
          const trait = byId(OFFER_TRAITS, o.trait);
          // Up or down the ladder of leagues (jobRank), said on the card
          // so the tag isn't a mystery.
          const move = coach.job && !o.resign ? Math.sign(jobRank(o.league) - jobRank(coach.job.league)) : 0;
          return (
            <Offer key={`${o.league}:${o.team}`} team={o.team} league={o.league} level={o.league}
                   tag={o.resign ? 'Extension' : o.parent ? 'Your NHL Parent Club' : o.own ? 'Your Own Club' : o.wanted ? 'For Your Challenge' : o.hall ? 'They Want a Hall of Famer' : o.old ? 'Your Old Club' : o.gm ? titled(`${friendWas(o.gm)} ${o.gm.owns ? 'owns it' : 'runs it'}`) : move > 0 ? 'A Step Up' : move < 0 ? 'A Step Down' : null}
                   big={money(o.salary)} small={o.own ? '/year, for as long as you like' : `/year, ${o.years} ${o.years === 1 ? 'year' : 'years'}`}
                   lines={[
                     `${leagueLabel(o.league)} head coach${trait ? `, ${boss(trait.name, o.league).toLowerCase()}` : ''}`,
                     goal ? `Projected ${ordinal(goalTarget({ ...goal, size: goal.size + 1 }, { league: o.league, team: o.team, rows: rows0, place: projected }))} of ${goal.size} in the ${goal.name}` : `Projected ${ordinal(projected)} of ${clubs.length}`,
                     o.gm && `${o.gm.name}, ${friendWas(o.gm).toLowerCase()}, ${o.gm.owns ? 'owns the club' : `is the ${friendRole(o.gm, o.league)}`}`
                   ]}
                   perks={[...rows(tiePerks(o)), ...rows(trait?.perks), ...(o.own ? [['You can’t be fired', '']] : [])]} flaws={[...rows(trait?.flaws), ...(o.own ? [['Reputation lost in a bad season', 'Double']] : [])]}
                   go={{ label: o.resign ? 'Sign Again' : 'Take the Job', onClick: () => takeJob(o) }} />
          );
        })}
        {fired && !coach.review.tv && !coach.farewell && (
          <Offer name="A Year on TV" art={<Art svg={tv} className="w-[76px] web:w-[118px]" />} big={money(tvPay(coach))} small="for the season" lines={['Studio analyst', 'New offers next summer']}
                 perks={[['Reputation', `+${TV_REP}`]]} flaws={[['What it costs', 'A year']]}
                 go={{ label: 'Take the Year', onClick: () => save({ ...coach, phase: 'tv', tv: { night: pick(TV_NIGHTS).id } }) }} />
        )}
      </OfferPage>
    );
  } else if (coach.phase === 'tv') {
    const night = byId(TV_NIGHTS, coach.tv.night);
    const club = withTeamArticle(getFullTeamName(coach.job.team, coach.job.league), coach.job.league);
    const text = night.text.replaceAll('{club}', club).replace(/(^|[.!?] )the /g, (_, before) => `${before}The `);
    const { said, rep } = coach.tv;
    const RISK = { win: TV_REP + 20, lose: -10 };
    const chip = (n) => ({ [n > 0 ? 'perks' : 'flaws']: [{ name: 'Reputation', effect: `${n > 0 ? '+' : ''}${n} REP` }] });
    body = (
      <CallPage {...home} team={null} steps={TV_STEPS} at={1} title="Live on the Panel" text={text}
                options={[{ label: night.say, risky: true, chance: 0.5, works: chip(RISK.win), fails: chip(RISK.lose) }, { label: night.pass, works: chip(TV_REP) }]}
                onPick={(o) => {
                  const ok = o.risky ? chance(0.5) : null;
                  save({ ...coach, tv: { ...coach.tv, rep: ok === null ? TV_REP : ok ? RISK.win : RISK.lose, said: { label: o.label, success: ok, text: ok === null ? night.calm : ok ? night.works : night.fails } } });
                }}>
        {said && <Came label={said.label} result={said.text} success={said.success} chips={chip(rep)} go="See Who’s Calling" onGo={finishTv} />}
      </CallPage>
    );
  } else if (coach.phase === 'preseason') {
    body = <Preseason coach={coach} state={state} save={save} bank={player.stats?.earnings || 0}
                      onPay={(cost) => ({ stats: { ...player.stats, earnings: Math.max(0, (player.stats?.earnings || 0) - cost) } })} />;
  } else if (coach.phase === 'season') {
    const spots = Math.min(LEAGUE_CONFIG[s.league]?.playoffSpots || 8, s.size);
    // A stretch has its call, and sometimes a second one after it.
    const extra = callStands(s.extras?.[s.card], coach.men) ? s.extras[s.card] : null;
    const card = (s.sub && extra) || s.cards[s.card];
    const def = card.kind === 'gripe' ? { id: card.reason, ...GRIPES[card.reason] } : card.kind === 'film' ? FILM_CALL : byId(card.kind === 'event' ? EVENTS : MOMENTS, card.id);
    const storyRec = def.story && coach.stories?.[def.story];
    // The man a story is about is in the cast too, so a call can reach him.
    const cast = { ...(card.kind === 'gripe' ? { ...s.cast, who: card.id } : s.cast), ...(storyRec ? { story: storyRec.id } : {}),
      // In a shootout it's the shooters themselves.
      ...(def.id === 'shootout' ? Object.fromEntries((coach.men || []).map(m => [m.id, m.id])) : {}) };
    const rivalName = !s.sub && card.rival && withTeamArticle(getFullTeamName(card.rival, s.league), s.league);
    const fillCard = (t) => boss(fillText(t, { ...words, ...namesOf(coach.men, cast, storyRec) }));
    const night = rivalName && `Rivalry Night vs. ${rivalName}`;
    const stage = { steps: seasonSteps(s.league), at: s.card, before: night && <p className="head mb-2 text-[16px] web:text-[20px] leading-[1.2]">{night}</p>, vs: rivalName ? { team: card.rival, league: s.league } : null };
    // Settles a call, made by picking an option or by playing a minigame.
    const settle = (label, res, game = false, risky = game) => {
      // A rivalry night is played in front of everyone.
      const effects = rivalName ? { ...res.effects, press: res.success ? 4 : -4, room: res.success ? 2 : 0 } : res.effects;
      const after = applyEffects(coach, effects, cast);
      // A call can start a story; a story that comes back is told once.
      const stories = { ...storiesAfter(coach.stories, res.story, cast, coach.men, s.year) };
      if (def.story) delete stories[def.story];
      // He's had his say, and it's settled one way or the other.
      const men = card.kind === 'gripe' ? after.men.map(m => (m.id === card.id ? { ...m, gripe: null } : m)) : after.men;
      const gains = game && res.success ? { [MINIGAME_ATTR[def.game]]: 1 } : {};
      const next = { ...after, men, stories, ...raiseAttrs(after, gains) };
      const called = card.kind === 'gripe' ? [...(s.called || []), card.id] : s.called;
      const patch = { called, mgGains: addGains(s.mgGains, gains) };
      // The film session has its own summary screen, so it goes straight on
      // to what's next instead of a second screen saying the same thing.
      if (card.kind === 'film') {
        const lastCall = s.sub === 1 || !extra;
        if (lastCall) return playStretch({ ...next, season: { ...next.season, ...patch, result: null } });
        return saveSeason({ ...patch, sub: 1, view: 'card', result: null }, next);
      }
      saveSeason({ ...patch, view: 'result', result: { label, title: fillCard(def.title), setup: fillCard(def.text), text: fillCard(res.text), success: res.success, risky, shootout: res.shootout, diff: { ...diffOf(coach, next), gains } } }, next);
    };
    if (s.view === 'card' && def.game) {
      body = (
        <CoachMinigame team={s.team} league={s.league} opp={rivalName && card.rival} versus={rivalName && getFullTeamName(card.rival, s.league)} key={`${s.year}-${s.card}-${s.sub}`} kind={def.game} lead={def.text} stakes={rivalName ? 'Rivalry Night' : 'Regular Season'}
                       difficulty={gameDifficulty(rivalName ? 0.45 : 0.3, coach)}
                       onComplete={(won) => {
                         const g = won ? def.gameWin : def.gameLose;
                         settle(`${GAME_TITLES[def.game]}: ${won ? 'won' : 'lost'}`, { success: won, effects: { edge: g.edge || 0, room: g.room || 0, press: g.press || 0 }, text: g.text }, true);
                       }} />
      );
    } else if (s.view === 'card' && def.id === 'shootout') {
      const seed = s.year * 10 + s.card;
      const six = shootersOf(coach.men, { seed, bonus: momentOdds(coach) });
      const goals = 1 + seed % 4;
      body = (
        <ShootoutPick look={look} steps={seasonSteps(s.league)} at={s.card} text={def.text} before={`${night ? `${night}, tied` : 'Tied'} ${goals}-${goals} after overtime`}
                      six={six} order={s.shoot || []} stakes={optionChips({ win: 1, lose: -1 }, { names: {}, archetype: coach.archetype, rival: !!rivalName })}
                      onOrder={(shoot) => saveSeason({ shoot })}
                      onGo={() => {
                        const r = playShootout({ six, order: s.shoot, theirs: againstUs(coach.men) });
                        settle('Shootout', { success: r.won, effects: r.effects, text: r.text, shootout: r });
                      }} />
      );
    } else if (s.view === 'card') {
      body = (
        <CallPage {...home} {...stage} title={plainTitle(fillCard(def.title))} text={fillCard(def.text)}
                  options={def.options.map(o => ({ ...optionChips(o, { names: namesOf(coach.men, cast, storyRec), archetype: coach.archetype, rival: !!rivalName }), chance: o.odds != null ? Math.min(0.95, o.odds + (card.kind === 'moment' ? momentOdds(coach) : 0)) : null, label: fillCard(o.label), o }))}
                  onPick={({ o }) => settle(fillCard(o.label), resolveOption(o, card.kind === 'moment' ? momentOdds(coach) : 0), false, o.odds !== undefined)} />
      );
    } else if (s.view === 'result') {
      // A stretch can have a second call in it before the games are played.
      const second = !s.sub && extra;
      const go = second ? 'Next Call' : 'Play the Next Stretch';
      const onGo = second ? () => saveSeason({ sub: 1, view: 'card', result: null }) : () => playStretch(coach);
      const r = s.result;
      body = r.shootout ? <ShootoutResult look={look} steps={seasonSteps(s.league)} at={s.card} result={r.shootout} chips={diffChips({ ...r.diff, trust: [] })} go={go} onGo={onGo} /> : (
        // The call's words as they were filled in when he made it: a story is
        // closed once it's settled, so its player's name isn't there to fill.
        <CallPage {...home} {...stage} title={plainTitle(r.title || fillCard(def.title))} text={r.setup || fillCard(def.text)}>
          <Came label={r.label} result={r.text} success={r.risky === false ? null : r.success} chips={diffChips(r.diff)} go={go} onGo={onGo} />
        </CallPage>
      );
    } else {
      const table = standings(s.sim);
      const me = table.find(r => r.id === s.team);
      const done = s.sim.segment >= 3;
      // What his men add up to, for the kind of player the GM can get.
      const playersWorth = (s.ratings?.p ?? 0.5) - (coach.level || 0);
      const played = me.w + me.l + me.otl;
      // Who's in under the league's own format, as the table stands (the
      // NHL's division places and wild cards), and whether he is.
      const field = fieldOf(s.league, table.map(r => r.id));
      const inField = field ? field.includes(s.team) : me.place <= spots;
      const wildCard = !!bracketFormat(s.league).wildCard;
      const confs = getConferences(s.league);
      const byConf = confs.length === 2 && field && confs.every(c => field.filter(id => getTeamData(id, s.league)?.conf === c).length === spots / 2);
      const goal = goalNow(s, table);
      const target = { ...goal, by: s.goal?.by, id: s.goal?.id, l: boss('Owner’s Target', s.league) };
      // The stretch run's event is drawn when it comes, from the table as it stands.
      const nextCard = () => {
        const card = s.card + 1;
        const ctx = { men: coach.men, cast: s.cast, coach, stories: coach.stories || {}, year: s.year, league: s.league, place: me.place, target: me.place - goal.gap, spots, size: s.size };
        const seen = { ...coach.seen };
        let cards = s.cards;
        if (card === 2) {
          const late = drawLateEvent(seen, s.year, Math.random, ctx, s.cards.filter(c => c.kind === 'event').map(c => c.id));
          if (late) { cards = s.cards.map((c, i) => (i === 2 ? { kind: 'event', id: late } : c)); seen[late] = s.year; }
        }
        const dealt = [...cards, ...(s.extras || [])].filter(c => c?.kind === 'event').map(c => c.id);
        const extra = extraCall(coach.men, s.called || [], seen, s.year, ctx, dealt);
        if (extra?.kind === 'event') seen[extra.id] = s.year;
        const extras = (s.extras || []).map((x, i) => (i === card ? extra : x));
        // THE DEADLINE. Where the league trades or sells players, the GM
        // sometimes makes a move of his own without asking. Not when he has
        // just asked about a rental, and never in college.
        let roster = {};
        let deal = null;
        const market = MARKET[s.league];
        const buyer = me.place <= spots + 1;
        const seller = me.place > spots + 3;
        if (card === (deadlineInJanuary(s.league) ? 1 : 2) && market && (buyer || seller) && !cards.some(c => c.id === 'deadline-rental') && chance(0.45)) {
          const d = deadlineDeal(player, coach.men, { league: s.league, team: s.team, strength: playersWorth, buyer, keep: Object.values(s.cast || {}) });
          if (d) {
            roster = { men: d.men };
            const how = market === 'fees' ? `sold ${d.out.name} and signed ${d.in.name}` : `traded ${d.out.name} for ${d.in.name}`;
            deal = `At the deadline the GM ${how}, a ${d.in.age}-year-old ${d.pos} ${buyer ? 'for the playoff run' : 'for next year'}.`;
          }
        }
        save({ ...coach, ...roster, seen, season: { ...s, cards, extras, card, sub: 0, view: 'card', result: null, ...(deal ? { deal } : {}) } });
      };
      const firedNow = !coach.job.promised && s.sim.segment === 2 && coach.owner < 20 && goal.gap > 3 && (coach.job.seasons >= 1 || coach.owner < 12);
      const toPlayoffs = () => {
        const rounds = getPlayoffRounds(s.league).map(r => ({ name: r.name, bestOf: r.gamesPerMatchup || 7, teams: r.teams }));
        // The bracket off the final table: his opponent is whoever the draw
        // gives him, and later whoever comes through his side of it.
        let draw = drawBracket(s.league, table.map(r => r.id), s.team);
        const per = scaleOf({ ...s.sim, league: s.sim.league || s.league }).per;
        const start = draw ? startRound(draw, s.team) : playoffStart(me.place, spots, rounds).round;
        if (draw && start > 0) draw = playRound(draw, 0, { strengths: s.sim.strengths, per, bestOf: rounds[0].bestOf });
        const qualified = table.slice(0, spots).map(r => r.id);
        const po = { rounds, round: start, start, bye: start > 0, seed: draw?.seeds[s.team]?.seed ?? me.place, seedLabel: draw?.seeds[s.team]?.label || null, draw, qualified, beaten: [], view: 'prep', moment: drawMoment(Math.random, [byId(MOMENTS, s.cards[1].id).game, PREP_CALL.game], true), decider: pick(DECIDERS).id, result: null, series: null, roundsWon: 0 };
        po.opponent = draw ? opponentIn(draw, start, s.team) : pickOpponent(po, s.sim.strengths, s.team);
        save({ ...coach, phase: 'playoffs', season: { ...s, playoffs: po } });
      };
      // THE FRONT OFFICE: what he can ask the GM for, once a season each, on one row with the way on. On a phone the way on is first.
      let asks = [], note = '';
      const going = !done && !firedNow && !s.callUp && !s.presser;
      if (going) {
        const gm = s.gm || {};
        // Not once the CHL's deadline has gone.
        const canTrade = !!MARKET[s.league] && !gm.trade && !(deadlineInJanuary(s.league) && s.sim.segment >= 2);
        const canCall = ['NHL', 'AHL'].includes(s.league) && !gm.callup;
        const canTalk = coach.job.years <= 1 && !gm.contract;
        const ask = (kind, run) => { const out = run(); save({ ...out.coach, season: { ...out.coach.season, gm: { ...gm, [kind]: true }, gmNote: out.note } }); };
        const trade = () => ask('trade', () => {
          if (!chance(Math.min(0.8, 0.3 + coach.owner / 200))) return { coach: applyEffects(coach, { owner: -5 }), note: "The GM said there's nothing out there, and he didn't like being asked." };
          const d = deadlineDeal(player, coach.men, { league: s.league, team: s.team, strength: playersWorth, buyer: true, keep: Object.values(s.cast || {}) });
          if (!d) return { coach, note: 'The GM looked, but nobody would trade with you.' };
          return { coach: applyEffects({ ...coach, men: d.men }, { owner: -3 }), note: `The GM traded ${d.out.name} for ${d.in.name}, a ${d.in.age}-year-old ${d.pos}.` };
        });
        const callUp = () => ask('callup', () => {
          const k = callUpKid(player, coach.men, { league: s.league, team: s.team });
          return k ? { coach: applyEffects({ ...coach, men: k.men }, { room: 2 }), note: `${k.in.name}, ${k.in.age}, is up from the farm. ${k.out.name} goes the other way.` } : { coach, note: 'There was nobody ready on the farm.' };
        });
        const talk = () => ask('contract', () => {
          if (coach.owner < 65) return { coach, note: boss('The owner wants to see how the year ends before he talks money.') };
          const salary = Math.round(coach.job.salary * 1.15 / 5000) * 5000;
          return { coach: { ...coach, job: { ...coach.job, years: coach.job.years + 2, salary } }, note: `Two more years, at ${money(salary)} a season.` };
        });
        asks = [canTrade && ['Ask for a Trade', trade], canCall && ['Call Up a Prospect', callUp], canTalk && ['Talk Contract', talk]].filter(Boolean);
        note = s.gmNote || [canTrade && 'The more the owner likes you, the better your chances of a trade. If the GM says no, it might sour your relationship with the owner.', canTalk && 'A new contract needs an owner at 65 or more.'].filter(Boolean).map(t => boss(t)).join(' ');
      }
      const goOn = (className) => <Go onClick={nextCard} className={`web:!min-h-[60px] web:!text-[23px] web:!pl-6 web:!pr-5 ${className}`}>Continue</Go>;
      const noted = note && <p className={`web:max-w-[590px] text-[16px] leading-[1.4] ${s.gmNote ? 'web:text-[17px] font-bold' : 'font-medium'}`}>{say(note)}</p>;
      body = (
        <Standings look={look} team={s.team} league={s.league} steps={seasonSteps(s.league)} at={done ? 3 : s.card} me={me} title={firedNow ? boss('The Owner Wants a Word') : done ? 'Final Standings' : `After ${played} Games`}
                   size={s.size} table={<StandingsTable rows={table} team={s.team} league={s.league} spots={spots} field={field} target={target} look={look} />}
                   target={target}
                   notes={[
                     firedNow && `${boss('The owner')} has seen enough. You're out, with ${s.sim.games - played} games left.`,
                     wildCard ? 'The top three in each division and two wild cards in each conference make the playoffs.' : `The top ${byConf ? `${spots / 2} in each conference` : spots} make the playoffs.`,
                     !firedNow && !done && coach.owner < 30 && boss('The owner is losing patience.'),
                     s.deal,
                     s.calledUpFrom?.segment === s.sim.segment && "You're behind the bench now. The record so far is the old coach's.",
                     ...(s.news || []).filter(n => n.segment === s.sim.segment && !n.parent).map(n => `Around the league, ${withTeamArticle(getFullTeamName(n.team, n.league), n.league)} fired ${n.out || 'their head coach'} after a ${n.w}-${n.l}-${n.otl} start.${n.in ? ` ${n.in} takes over.` : ''}`)
                   ]}>
          {/* THE PRESS, after a big stretch. He answers before the next one. */}
          {s.presser && !firedNow && (() => {
            const q = PRESS[s.presser.kind][s.presser.i];
            return (
              <Office title="The Press Conference" line={say(`"${q.q}"`)}>
                <Answers list={q.a.map(a => ({ label: a.label, gives: boxes(effectChips(a.effects)), onClick: () => { const c2 = applyEffects(coach, a.effects); save({ ...c2, season: { ...c2.season, presser: null, pressNote: a.result } }); } }))} />
              </Office>
            );
          })()}
          {s.pressNote && <p className="px-4 py-3.5 web:px-6 web:py-5 bg-pale text-[17px] web:text-[19px] leading-[1.4] font-semibold">{say(s.pressNote)}</p>}
          {going && (
            <div className="flex flex-col gap-2.5">
              {goOn('web:hidden')}
              <div className="flex flex-col web:flex-row web:items-center gap-2.5 web:gap-4">
                {asks.length > 0 && <div className="flex max-web:flex-wrap gap-2 shrink-0">{asks.map(([l, ask]) => <Press key={l} onClick={ask} className="max-web:flex-1 web:!min-h-[60px] web:!px-5">{l}</Press>)}</div>}
                {asks.length < 2 && <div className="web:flex-1">{noted}</div>}
                {goOn('max-web:hidden web:!w-[230px] web:ml-auto shrink-0')}
              </div>
              {asks.length > 1 && noted}
            </div>
          )}
          {firedNow && <Go onClick={() => finishSeason(coach, { firedMidSeason: true })}>Season Review</Go>}
          {done && inField && <Go onClick={toPlayoffs}>Start the Playoffs</Go>}
          {done && !inField && <Go onClick={() => finishSeason(coach)}>Season Review</Go>}
        </Standings>
      );
      // The parent club's call comes over the table, and he answers it before anything else.
      if (s.callUp && !done && !firedNow && !s.presser) {
        const nhl = clubLook(s.callUp, 'NHL');
        body = (
          <CallPage look={nhl} team={s.callUp} league="NHL" steps={seasonSteps('NHL')} at={s.card} title="A Call From the NHL"
                    text={`${withTeamArticle(getFullTeamName(s.callUp, 'NHL'), 'NHL', true)} fired their head coach this morning. The GM wants you behind their bench tonight, for the rest of this season and the next.`}
                    options={[{ label: 'Take the Job', go: true }, { label: `Stay ${inPlace(s.team, s.league)}` }]}
                    onPick={(o) => (o.go ? takeCallUp() : saveSeason({ callUp: null, callUpDeclined: true }))} />
        );
      }
    }
  } else if (coach.phase === 'playoffs') {
    const po = s.playoffs;
    const round = po.rounds[po.round];
    const last = po.round === po.rounds.length - 1;
    const theirs = s.sim.strengths[po.opponent];
    // The league's own scale, so a series is as even as its regular season.
    const per = scaleOf({ ...s.sim, league: s.sim.league || s.league }).per;
    // What scouting the first opponent was worth, for that series.
    const mine = (extra = 0) => s.base + coachBonus(coach, { playoffs: true }) + (po.prep || 0) + extra;
    // What his club's chance in each game he makes no call in is made of: the
    // two rosters, what he adds behind the bench, and his calls. pct adds it up.
    const oddsOf = (call) => {
      const steps = [['The two rosters', 0], ['Your coaching', coachBonus(coach, { playoffs: true })], ['The game plan', po.prep || 0], ['Your Game 1 call', call]];
      let sum = s.base;
      return steps.map(([l, v]) => { sum += v; return [l, Math.round(gameOdds(sum, theirs, per) * 100)]; });
    };
    // The round's other series are played out as his ends, so the bracket has them all.
    const played = (series) => playRound(po.draw, po.round, { strengths: s.sim.strengths, per, bestOf: round.bestOf,
      mine: { team: s.team, won: series.won, score: series.won ? `${series.wins}-${series.losses}` : `${series.losses}-${series.wins}` } });
    const savePo = (patch, base = coach) => save({ ...base, season: { ...base.season, playoffs: { ...po, ...patch, ...(po.draw && patch.view === 'series' ? { draw: played(patch.series) } : {}) } } });
    const cupName = getPlayoffTitles(s.league).cupName;
    const opp = getFullTeamName(po.opponent, s.league);
    const oppSeed = po.draw?.seeds[po.opponent] || null;
    // The man behind the other bench, and his record against him.
    const theirBench = benchOf(coach.benches, s.league, po.opponent);
    const vs = coach.h2h?.[theirBench.name];
    const against = vs && `You're ${vs.w}-${vs.l} against him${vs.l >= 2 && vs.l > vs.w ? ', and he has the better of you' : ''}.`;
    const behind = `Behind their bench: ${theirBench.name.replace(' ', '\u00a0')}. ${against || ''}`.trim();
    // A1 or WC2 in the NHL, #3 anywhere else, as in the player's playoffs.
    const seedOf = (label, seed) => { const t = seedMark(label, seed); return /^\d/.test(t) ? `#${t}` : t; };
    const paged = (props, children) => (
      <SeriesPage mine={{ team: s.team, league: s.league, seed: seedOf(po.seedLabel, po.seed) }} theirs={{ team: po.opponent, league: s.league, seed: seedOf(oppSeed?.label, oppSeed?.seed || placeIn(standings(s.sim), po.opponent)) }}
                  bestOf={round.bestOf} score={round.bestOf > 1 ? [po.series?.wins || 0, po.series?.losses || 0] : null} games={po.series?.games} after={behind}
                  round={po.round} rounds={po.rounds.map((r, i) => ({ name: r.name, sub: i === po.round ? (r.bestOf > 1 ? `Best of ${r.bestOf}` : 'One game') : i < po.start ? 'Bye' : i < po.round ? 'Won' : 'Later' }))}
                  bracket={po.draw && <PlayoffBracket player={player} playoffs={{ bracket: asBracket(po.draw, { rounds: po.rounds, round: po.round, league: s.league, team: s.team, series: po.series }), activeRoundIndex: po.round, currentLg: s.league, currentTeamId: s.team, overallStatus: po.series?.won === false && po.view === 'series' ? 'eliminated' : 'playing' }} />} {...props}>{children}</SeriesPage>
    );
    const note = po.round !== po.start ? null : [
      po.bye && po.start > 0 && `Your ${ordinal(po.seed)}-place finish earned a bye through the ${po.rounds[0].name}.`,
      po.view !== 'prep' && po.prepText
    ].filter(Boolean).join(' ');
    const roundName = last ? `${cupName || round.name} Final` : round.name;
    // The same two calls for a deciding game and for the Memorial Cup: each has
    // its own chance of working and its own swing in this one game, the safe
    // one a little and the gamble a lot, either way.
    const deciders = (d, fillGame) => d.options.map(o => ({ label: fillGame(o.label), line: o.safe ? 'The safer call' : 'The gamble', risky: true, exact: Math.min(0.95, o.odds + momentOdds(coach)), o,
      works: { perks: [{ name: 'to win tonight', effect: `+${Math.round(o.win * 100)}%` }] }, fails: { flaws: [{ name: 'to win tonight', effect: `${Math.round(o.lose * 100)}%` }] } }));
    // What a title night says about his year.
    const yearNow = standings(s.sim).find(r => r.id === s.team);
    const springStats = [{ v: `${yearNow.w}-${yearNow.l}-${yearNow.otl}`, l: 'Your Record' }, { v: ordinal(yearNow.place), l: `of ${s.size}` }];
    const difficulty = gameDifficulty(0.5 + 0.4 * (po.round / Math.max(1, po.rounds.length - 1)), coach);
    if (po.view === 'prep') {
      body = (
        <CoachMinigame team={s.team} league={s.league} opp={po.opponent} versus={opp} key={`prep-${s.year}`} kind={PREP_CALL.game} title={PREP_CALL.gameTitle} lead={PREP_CALL.blurb.replace('{opp}', withTeamArticle(opp, s.league))} versus={opp} stakes={round.name} difficulty={difficulty}
                       onComplete={(won) => {
                         const gains = won ? { [MINIGAME_ATTR.prep]: 1 } : {};
                         const after = { ...coach, ...raiseAttrs(coach, gains) };
                         savePo({ view: 'card', prep: won ? PREP_EDGE : -0.01, prepText: (won ? PREP_CALL.gameWin : PREP_CALL.gameLose).text, prepWon: won },
                                { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                       }} />
      );
    } else if (po.view === 'card' && byId(MOMENTS, po.moment).game) {
      const moment = byId(MOMENTS, po.moment);
      body = (
        <CoachMinigame team={s.team} league={s.league} opp={po.opponent} key={`po-${s.year}-${po.round}`} kind={moment.game} lead={[note, moment.text].filter(Boolean).join(' ')} versus={opp} stakes={`${last ? `${cupName || round.name} Final` : round.name}, Game 1`} difficulty={difficulty}
                       onComplete={(won) => {
                         const g = won ? moment.gameWin : moment.gameLose;
                         const gains = won ? { [MINIGAME_ATTR[moment.game]]: 1 } : {};
                         const series = { ...playSeries({ mine: mine(g.edge * SERIES_EDGE), theirs, per, bestOf: round.bestOf, decider: true, first: won ? 'W' : 'L' }), odds: oddsOf(g.edge * SERIES_EDGE) };
                         const after = { ...coach, ...raiseAttrs(coach, gains) };
                         savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: GAME_TITLES[moment.game], text: g.text, success: won }, series },
                                { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                       }} />
      );
    } else if (po.view === 'card') {
      const moment = byId(MOMENTS, po.moment);
      const edge = (n) => [{ name: 'Team', effect: teamMetric(n * SERIES_EDGE) }];
      body = paged({ now: 1, before: `${roundName}${round.bestOf > 1 ? ', Game 1' : ''}`, title: plainTitle(fill(moment.title)), text: [note, fill(moment.text)].filter(Boolean).join(' ') },
        // Game one goes the way the call goes, and it tilts the rest of the series.
        <Options options={moment.options.map(o => ({ label: fill(o.label), line: round.bestOf > 1 ? 'For the rest of the series' : null, risky: true, exact: Math.min(0.95, o.odds + momentOdds(coach)), o, works: { perks: edge(o.win) }, fails: { flaws: edge(o.lose) } }))}
                 onPick={({ o }) => {
                   const res = resolveOption(o, momentOdds(coach));
                   const series = { ...playSeries({ mine: mine(res.effects.edge * SERIES_EDGE), theirs, per, bestOf: round.bestOf, decider: true, first: res.success ? 'W' : 'L' }), odds: oddsOf(res.effects.edge * SERIES_EDGE) };
                   savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: fill(o.label), text: fill(res.text), success: res.success }, series });
                 }} />
      );
    } else if (po.view === 'decider') {
      const game = GAME[round.bestOf] || 'The Deciding Game';
      const d = byId(DECIDERS, po.decider) || DECIDERS[0];
      const fillGame = (t) => fill(t).replace('{game}', game);
      body = paged({ now: round.bestOf, before: `${roundName}, ${game}`, title: plainTitle(fill(d.title.replace('{game}: ', ''))), text: `${fillGame(d.text)} Game ${po.result.game || 1}: ${po.result.text}` },
        <Options options={deciders(d, fillGame)}
                 onPick={({ o }) => {
                   const res = resolveOption(o, momentOdds(coach));
                   const won = playDecider({ mine: mine(), theirs, per, success: res.success, win: o.win, lose: o.lose });
                   const { wins, losses, games = [] } = po.series;
                   savePo({
                     view: 'series',
                     result: { game: games.length + 1, label: fillGame(o.label), text: fill(res.text), success: res.success },
                     series: { ...po.series, decider: false, won, wins: wins + (won ? 1 : 0), losses: losses + (won ? 0 : 1), games: [...games, won ? 'W' : 'L'], decided: true }
                   });
                 }} />
      );
    } else if (po.view === 'memcup') {
      // THE MEMORIAL CUP. A CHL title isn't the end of a junior spring: the
      // three league champions meet for the Memorial Cup, as they do in the
      // player's career. He plays the semi-final against one of the other two
      // champions and the final against the third, one game each, and each is
      // a deciding-game call. Their champions are about as good as the best
      // club in his own league.
      const mc = po.mc;
      const stage = mc.stage;
      const oppLg = mc.opps[stage].league;
      const oppId = mc.opps[stage].team;
      const oppName = getFullTeamName(oppId, oppLg);
      const top = Math.max(...Object.entries(s.sim.strengths).filter(([id]) => id !== s.team).map(([, v]) => v));
      const theirsMc = top + (stage === 1 ? 0.01 : 0);
      const gameName = stage === 0 ? 'the semi-final' : 'the final';
      const d = byId(DECIDERS, mc.decider) || DECIDERS[0];
      const fillGame = (t) => fill(t).replace('{game}', gameName);
      const result = mc.results[stage];
      const won = result === 'W', lifted = won && stage === 1;
      const leave = (memCup) => finishSeason(coach, { roundsWon: po.roundsWon, champion: true, memCup });
      const page = (props, children) => (
        <SeriesPage mine={{ team: s.team, league: s.league, note: `${s.league} Champions` }} theirs={{ team: oppId, league: oppLg, note: `${oppLg} Champions` }} bestOf={1}
                    round={stage} rounds={['Semi-Final', 'Final'].map((name, i) => ({ name, sub: { W: 'Won', L: 'Lost' }[mc.results[i]] || (i === stage ? 'One game' : 'Later') }))} before={`The Memorial Cup, ${stage ? 'Final' : 'Semi-Final'}`} {...props}>{children}</SeriesPage>
      );
      if (!result) {
        body = page({ title: plainTitle(fill(d.title.replace('{game}: ', ''))), text: fillGame(d.text) },
          <Options options={deciders(d, fillGame)}
                   onPick={({ o }) => {
                     const res = resolveOption(o, momentOdds(coach));
                     const ok = playDecider({ mine: mine(), theirs: theirsMc, per, success: res.success, win: o.win, lose: o.lose });
                     const results = [...mc.results]; results[stage] = ok ? 'W' : 'L';
                     savePo({ mc: { ...mc, results, text: fill(res.text) } });
                   }} />
        );
      } else if (lifted) {
        body = <Champions league={s.league} team={s.team} year={yearLabel(s.year)} word="Memorial Cup" trophy={getPlayoffTrophyImage('MEM')} story={`${mc.text} The best junior team in the country, and the ${cupName || 'league title'} on the shelf beside it.`} stats={springStats} go="On to the Summer" onGo={() => leave('won')} />;
      } else {
        const them = withTeamArticle(oppName, oppLg, true);
        body = page({ title: won ? `You Beat ${withTeamArticle(oppName, oppLg)}` : `${them} End It`, text: won ? 'One game left, and it is for the Memorial Cup.' : `You lost ${gameName}. The ${cupName || 'league title'} is still yours.` },
          <Came label={won ? 'Your call in the semi-final' : `Your call in ${gameName}`} result={mc.text} success={won} go={won ? 'On to the Final' : 'Season Review'}
                onGo={won ? () => savePo({ mc: { ...mc, stage: 1, decider: pick(DECIDERS).id, text: null } }) : () => leave(stage === 0 ? 'semi' : 'final')} />
        );
      }
    } else {
      const { won, wins, losses } = po.series;
      const next = () => {
        // His round is over, and the next opponent is whoever won the series
        // beside his. A save from before 4.1 hasn't played the others yet.
        const draw = po.draw && (po.draw.results?.[po.round] ? po.draw : played(po.series));
        const moved = { ...po, draw, prep: 0, round: po.round + 1, beaten: [...po.beaten, po.opponent], view: 'card', moment: drawMoment(Math.random, byId(MOMENTS, po.moment)?.game, true), decider: pick(DECIDERS).id, result: null, series: null, roundsWon: po.roundsWon + 1 };
        moved.opponent = draw ? opponentIn(draw, moved.round, s.team) : pickOpponent(moved, s.sim.strengths, s.team);
        save({ ...coach, h2h: afterSeries(coach.h2h, theirBench.name, true), season: { ...s, playoffs: moved } });
      };
      const champion = won && last;
      // What his calls came to, and what the players did with the rest.
      // Each is [what it was, whether it worked]: the game plan before the
      // first series, and the call he made in a game of this one.
      const calls = [
        po.prepWon != null && po.round === po.start && ['The game plan', po.prepWon],
        [`Your call in Game ${po.result.game || 1}`, !!po.result.success]
      ].filter(Boolean);
      // The game his call was made in, named, so its line never reads as the
      // series. A call can work in a game that's lost, or fail in one that's
      // won, and then the line says so instead of telling the call's story.
      const callGame = po.result.game || 1;
      const gameWon = po.series.games?.[callGame - 1] === 'W';
      const callLine = `Game ${callGame}: ${po.result.success === gameWon ? po.result.text
        : po.result.success ? 'Your call worked, and they won the game anyway.' : "Your call didn't work, and your players won the game anyway."}`;
      // The first and the deciding game had a call in them. The rest were the players'.
      const rest = (po.series.games || []).map((g, i) => ({ g, n: i + 1 })).filter(x => x.n > 1 && !(po.series.decided && x.n === po.series.games.length));
      const finish = () => finishSeason({ ...coach, h2h: afterSeries(coach.h2h, theirBench.name, won) }, { roundsWon: po.roundsWon + (won ? 1 : 0), champion });
      // The other two champions are drawn now, the host league's first.
      const toMemorialCup = () => {
        const others = CHL.filter(lg => lg !== s.league);
        const opps = others.map(lg => { const pool = (getOpponentPool(lg) || []).map(t => t?.id || t); return { league: lg, team: pick(pool) }; });
        save({ ...coach, h2h: afterSeries(coach.h2h, theirBench.name, true),
          season: { ...s, playoffs: { ...po, roundsWon: po.roundsWon + 1, view: 'memcup', mc: { stage: 0, opps, results: [], decider: pick(DECIDERS).id, text: null } } } });
      };
      const chl = CHL.includes(s.league), nextRound = po.rounds[po.round + 1]?.name;
      body = champion && po.lifted ? (
        <Champions league={s.league} team={s.team} year={yearLabel(s.year)} first={!(coach.history || []).some(h => h.champion)} stats={springStats} go={chl ? 'The Memorial Cup' : 'On to the Summer'} onGo={chl ? toMemorialCup : finish}
                   story={s.league === 'NHL' ? 'Your name goes on the Stanley Cup. The players passed it down the line, and then your captain put it in your hands.' : null} />
      ) : paged({ now: null, before: roundName, title: won ? `You Beat ${withTeamArticle(opp, s.league)}` : `${withTeamArticle(opp, s.league, true)} Put You Out`, text: champion ? `You won the final${round.bestOf > 1 ? ` ${wins}-${losses}` : ''}. The ${cupName || 'title'} is on its way out to centre ice.` : won ? `You won the series ${wins}-${losses}.` : round.bestOf > 1 ? `They won the series ${losses}-${wins}, and the season is over.` : 'One game, one loss, and the season is over.' },
        <div>
          <div className="flex flex-col gap-2 web:gap-3">
            {calls.map(([what, ok]) => <Verdict key={what} title={titled(what)} line={what === 'The game plan' ? po.prepText : callLine} word={ok ? 'Worked' : 'Didn’t Work'} good={ok} />)}
            {rest.length > 0 && <TheirGames games={rest} odds={po.series.odds} />}
          </div>
          <Go onClick={champion ? () => savePo({ lifted: true }) : won ? next : finish} className="mt-4 web:mt-5">{champion ? `Lift the ${/cup/i.test(cupName || '') ? 'Cup' : 'Trophy'}` : won ? `On to ${/^Round \d/.test(nextRound) ? '' : 'the '}${nextRound}` : 'Season Review'}</Go>
        </div>
      );
    }
  } else if (coach.phase === 'combine') {
    body = <Combine player={player} coach={coach} save={save} onStart={() => save(startSeason(player, { ...coach, combine: null }, state))} />;
  } else if (coach.phase === 'review') {
    // The junior club he owns gets its own screen once he leaves the review,
    // as the owner's report is its own screen in a player's summer. Its plan
    // costs him now and pushes the club now (see utils/juniorClub).
    // His country's call for the summer gets its own screen after that.
    const rv = coach.review;
    // What he bought has been told by then.
    const leave = (then) => onward(coach, state, then, player.bought ? { bought: null } : undefined);
    if (rv.champion && !rv.parade?.seen) {
      // The parade comes first: the title's own screen, then the review.
      const { streak, total } = cupRun(coach.history);
      const captain = (coach.men || []).find(m => m.captain && !m.gone)?.name || null;
      const cup = rv.memCup === 'won' ? 'Memorial Cup' : (rv.finalRound || 'Championship').replace(/ Final$/, '');
      const c = celebration({ cup, league: rv.league, streak, total, captain });
      body = (
        <CallPage {...home} title={plainTitle(c.title)} text={c.text} before={<p className="head mb-2 text-[16px] web:text-[20px]">{yearLabel(rv.year)} Champions</p>}
                  options={c.options.map(o => ({ ...optionChips(o, { names: {}, archetype: coach.archetype }), chance: o.odds, label: o.label, o }))}
                  onPick={({ o }) => {
                    const res = resolveOption(o);
                    const rep = res.effects.rep || 0;
                    const after = { ...applyEffects(coach, res.effects), reputation: Math.min(1000, coach.reputation + rep) };
                    save({ ...after, review: { ...rv, parade: { label: o.label, text: res.text, success: res.success, risky: o.odds !== undefined, diff: { ...diffOf(coach, after), rep } } } });
                  }}>
          {rv.parade && <Came label={rv.parade.label} result={boss(rv.parade.text)} success={rv.parade.risky ? rv.parade.success : null} chips={diffChips(rv.parade.diff)} go="On to the Review" onGo={() => save({ ...coach, review: { ...rv, parade: { ...rv.parade, seen: true } } })} />}
        </CallPage>
      );
    } else if (exitDue(rv) && rv.clubThen) {
      // From 65 (exitCall): one more season, announced, or the end of it now.
      const staying = !rv.fired && !rv.clubThen.offers;
      const here = withTeamArticle(getFullTeamName(coach.job.team, coach.job.league), coach.job.league);
      const text = coach.job.own && staying
        ? `You're ${player.age}, and everyone who loves you has started saying the same thing. One more season behind that bench, and then let somebody else do it.`
        : staying
          ? `The owner takes you to lunch, and he's kind about it. You're ${player.age}, and ${here} want a younger man in charge soon. You can have one more season, with the whole city knowing it's your last.`
          : `Your agent is straight with you. You're ${player.age}, and nobody is offering a long deal any more. He can find you one last season, or you can stop here.`;
      body = (
        <CallPage {...home} title="One More Season" text={boss(text)}
                  options={[
                    { label: 'Get behind the bench one last time for a farewell season', key: 'farewell', works: staying ? { perks: [{ name: 'Locker room', effect: '+5 ROOM' }, { name: 'Press & fans', effect: '+10 PRESS' }] } : {} },
                    { label: 'Call it a career', key: 'done' }
                  ]}
                  onPick={({ key }) => {
                    if (key === 'done') { save({ ...coach, phase: 'retired', backTo: 'review' }); return; }
                    const c = staying ? applyEffects(coach, { room: 5, press: 10 }) : coach;
                    onward({ ...c, farewell: true, job: { ...c.job, years: staying ? 1 : c.job.years }, review: { ...rv, exitSeen: true } }, state, rv.clubThen);
                  }} />
      );
    } else if (clubDue(rv) && rv.clubThen) {
      const bank = player.stats?.earnings || 0;
      const r = rv.club;
      const then = rv.clubThen;
      const done = (key) => ({ ...coach, review: { ...rv, clubPlan: key, clubThen: null } });
      const plans = Object.entries(PLANS).filter(([, plan]) => bank >= plan.cost);
      const options = [
        ...plans.map(([key, plan]) => ({
          label: plan.label, key,
          works: { flaws: [{ name: 'this season', effect: `-${formatMoney(plan.cost)}` }] }
        })),
        // Neither budget in the bank: the club carries on as it was.
        ...(plans.length ? [] : [{ label: 'Leave it as it is', key: 'kept' }]),
        { label: 'Sell your stake', key: 'sold', works: { perks: [{ name: 'in the bank', effect: `+${formatMoney(r.value)}` }], flaws: [{ name: 'Fans', effect: '-10' }] } }
      ];
      const won = r.memCup ? 'They won the league and then the Memorial Cup. ' : r.champion ? 'They won the league. ' : '';
      const mine = player.club, theirLook = clubLook(mine.team, mine.league);
      const facts = [r.finish && [ordinal(r.finish), `of ${r.size}`], r.drafted && [r.drafted, 'Drafted'], [`${r.pnl >= 0 ? '+' : '-'}${formatMoney(Math.abs(r.pnl))}`, 'This Season'], [formatMoney(r.value), 'Your Stake']].filter(Boolean);
      body = (
        <CallPage look={theirLook} team={mine.team} league={mine.league} title="Your Club" text={`${won}Spending to win makes them stronger next season, and building slowly pays off in a few years. How do you run it?`}
                  after={<div className="mt-4 web:mt-6 flex flex-wrap justify-between gap-x-4 gap-y-3">{facts.map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[22px] web:text-[32px]" />)}</div>}
                  options={options}
                  onPick={({ key }) => {
                    if (key === 'sold') {
                      const { club, pastClubs, stats } = sellClub(player);
                      // No longer his club, so no longer a job he can't lose.
                      const c = done('sold');
                      onward(c.job?.own ? { ...c, job: { ...c.job, own: undefined, trait: 'patient' } } : c, state, then, { club, pastClubs, stats, fanStatus: Math.max(0, (player.fanStatus || 0) - 10) });
                    } else if (key === 'kept') {
                      onward(done('kept'), state, then);
                    } else {
                      const club = { ...player.club, plan: key, planPaid: PLANS[key].cost };
                      const ls = ownerPush(state, club);
                      onward(done(key), ls, then, { club, leagueState: ls, stats: { ...player.stats, earnings: bank - PLANS[key].cost } });
                    }
                  }} />
      );
    } else if (intlDue(rv) && rv.clubThen) {
      // A summer with his country: the tournament from the quarterfinal on.
      const then = rv.clubThen;
      const res = rv.intlResult;
      body = (
        <CallPage look={nationLook(rv.intl.nat, flagFor(rv.intl.nat))} team={null} title="A Call From Home" before={<Flag nat={rv.intl.nat} className="mb-5 w-[92px] h-[62px] web:w-[190px] web:h-[128px]" />}
                  text={`${FEDERATION[rv.intl.nat]} wants you behind the bench at ${TOURNEY[rv.intl.kind]} this summer. It's a short tournament, and a medal does a lot for a coach's name.`}
                  options={[{ label: 'Take it', key: 'take' }, { label: 'Pass', key: 'pass' }]}
                  onPick={({ key }) => {
                    if (key === 'pass') { onward({ ...coach, review: { ...rv, intlResult: { passed: true }, clubThen: null } }, state, then); return; }
                    const played = playIntl({ nat: rv.intl.nat, ovr: coach.ovr });
                    const event = rv.intl.kind === 'wjc' ? 'World Juniors' : 'World Championship';
                    const medal = played.medal ? { year: rv.year, name: `${event} ${played.medal}`, league: 'INTL' } : null;
                    save({ ...coach, reputation: Math.min(1000, coach.reputation + played.rep), awards: medal ? [...(coach.awards || []), medal] : coach.awards, intl: [...(coach.intl || []), { year: rv.year, kind: rv.intl.kind, nat: rv.intl.nat, medal: played.medal }], review: { ...rv, intlResult: played } });
                  }}>
          {res && <Came label={res.medal ? `You Won ${titled(res.medal)}` : 'No Medal'} result={res.line} success={null} chips={res.rep ? { [res.rep > 0 ? 'perks' : 'flaws']: [{ name: 'Reputation', effect: `${res.rep > 0 ? '+' : ''}${res.rep} REP` }] } : {}} go="Continue" onGo={() => onward({ ...coach, review: { ...rv, intlResult: { ...res, seen: true }, clubThen: null } }, state, then)} />}
        </CallPage>
      );
    } else
    body = <Review coach={coach} bought={boughtTiles(player)} outgrown={outgrown(coach.review.league, coach.reputation)} wanted={!!leagueToWin({ ...player, coach })}
                   onNext={() => leave({})} onEnd={() => save({ ...coach, phase: 'retired', ended: true })}
                   onOffers={(opts) => leave({ offers: true, opts })} />;
  } else if (coach.phase === 'retired') {
    body = (
      <CoachRetirement
        player={player} coach={coach}
        onNewCareer={() => {
          const at = signatureClub(coach.history) || coach.job;
          const own = coach.direct ? { team: at && getFullTeamName(at.team, at.league), logo: at?.team, league: at?.league } : null;
          const id = fileCoachingCareer(coach, player.name, legacyLine(player), own);
          if (id) fileWhole('coach', id, player);
          if (own) keepStorage();
          handleNewGame();
        }}
        onKeepCoaching={coach.ended ? null : () => save({ ...coach, phase: coach.backTo || 'review' })}
      />
    );
  }

  return body;
}
