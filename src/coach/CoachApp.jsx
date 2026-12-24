import { useEffect } from 'react';
import { useAppContext } from '../AppContext';
import TeamLogo from '../components/TeamLogo';
import { LEAGUE_CONFIG, getOpponentPool, getPlayoffRounds, getPrimaryRival, getTeamData } from '../data/teams';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { clubKey } from '../utils/clubs';
import { advanceFrontOffices, ensureFrontOffices } from '../utils/frontOffice';
import { clubRecord, placeIn, projectedTable } from '../utils/leagueState';
import { closeSeason } from '../utils/leagueYear';
import { advancePeers, leagueLabel } from '../utils/peers';
import { runProRel } from '../utils/proRel';
import { calledThisJune, nextSummer, playSeason } from '../utils/world';
import { computeCareerScore } from '../utils/careerScore';
import { clubSummer, ownerPush, PLANS, sellClub } from '../utils/juniorClub';
import { formatMoney, formatMoney3 as money, ordinal, withTeamArticle } from '../utils/format';
import { bracketFormat } from '../utils/playoffBracket';
import { drawBracket, fieldOf, opponentIn, playRound, startRound } from './bracket';
import { TAG, TAG_AMBER, TAG_GREEN, TAG_RED, TITLE_MD, kickerClass } from '../utils/ui';
import { ARCHETYPES, CAMP_CARDS, DECIDERS, EVENTS, FILM_CALL, GRIPES, MARKET, MOMENTS, OFFER_TRAITS, PERKS, PREP_CALL, SYSTEMS, TV_NIGHTS, TV_REP, boss, leagueWords, mainAttr, playedAttr, setBossLeague } from './data';
import {
  MINIGAME_ATTR, attrsOf, drawCamps, raiseAttrs, startingAttrs, applyEffects, castOf, coachBonus, coachOfYear, drawCards, drawMoment, drawExtraEvent, drawLateEvent, driftTrust, fillText, callStands, gripeFor, jobOffers, offerFrom, jobRank, outgrown, exitCall, OLD_CLUB_PRESS, friendOwner,
  momentOdds, namesOf, ownerTarget, playDecider, playSegment, playSeries, playoffStart, resolveOption, reviewSeason, rosterStrength, scaleOf,
  salaryFor, standings, startingBars, storiesAfter, summerOwner, callUpChance, firingAfter, newSeason, parentOfferChance
} from './engine';
import { academyKid, callUpKid, deadlineDeal, endCoachedYear, roomForSeason } from './roster';
import { leagueToWin } from '../utils/challenges';
import { playerArchetype } from '../utils/roster';
import { coachFriends, friendRole, friendWas, gmKey, hireFriend, ownBench, retiredFriends, tiesFor, withTies } from './ties';
import { legacyLine, legacySummer } from '../utils/legacyBuys';
import { parentOf } from '../utils/rosterMoves';
import { FEDERATION, PRESS, TOURNEY, afterSeries, benchOf, celebration, cupRun, fireBench, intlOffer, playIntl, pressAfter, specialTeamsSeason, staffBill, staffEffects } from './extras';
import { importsOn, intakeOf, involvementOf, lotteryPick, prospectsFor, realKids } from './draft';
import { fileCoachingCareer, signatureClub } from './legacy';
import { fileWhole, keepStorage } from '../utils/store';
import CoachRetirement from './CoachRetirement';
import Preseason from './Preseason';
import Combine from './Combine';
import { CallCard, Outcome } from './Call';
import Review from './Review';
import { CoachMinigame } from './Minigames';
import { GAME_TITLES } from './minigameLogic';
import { addGains, diffChips, effectChips, teamMetric } from './labels';
import TrophyImage from '../components/TrophyImage';
import { againstUs, playShootout, shootersOf } from './shootout';
import { ShootoutPick, ShootoutResult } from './ShootoutScreen';
import { CupFrame, CupMatchup, CupVerdict, OfferCard, OfferGrid, PickCard, PickGrid, ScreenHead, StandingsTable } from './Cards';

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
// The card beside it is CoachDashboard.

const byId = (list, id) => list.find(x => x.id === id);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const deal = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n).map(x => x.id);
const yearLabel = (y) => `${y}/${String(y + 1).slice(2)}`;
const clubsOf = (state, league) => getOpponentPool(league).map(t => ({ id: t.id, ...clubRecord(state, t.id, league) }));
const leagueName = (lg) => LEAGUE_CONFIG[lg]?.name || lg;
const GAME = { 7: 'Game Seven', 5: 'Game Five', 3: 'Game Three' };
// What a playoff call is worth over the rest of its series, per point of the
// call's edge, and what a won Game Plan is worth. A call won should carry
// through: with both won against an even club the series is about four in
// five, against a clearly better one about three in four.
const SERIES_EDGE = 0.03;
const PREP_EDGE = 0.03;
const TRAIT_TONE = { good: 'text-[#22E748]', bad: 'text-[#ef4444]', mixed: 'text-[#F59E0B]' };

const PRIMARY = 'btn-primary px-6 py-3 rounded-xl text-sm sm:text-base cursor-pointer';
const SECONDARY = 'btn-secondary px-5 py-2.5 rounded-lg text-sm cursor-pointer';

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
    news: [`${h.name}, who ${h.coach ? 'coached you' : 'played'} with ${h.coach ? '' : 'you for '}${club(h.with)}, ${h.owns ? `has bought ${club(h)}` : `is the new ${h.league === 'NCAA' ? 'athletic director' : 'general manager'} of ${club(h)}`}.`]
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
  const projected = ownerTarget({ projected: placeIn(projectedTable(known, clubs, league), team) || Math.ceil(clubs.length / 2), lastDelta, shift, ovr: coach.ovr, size: clubs.length });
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
      year, team, league, size: clubs.length, projected, target: projected, expectation: null,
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

function Panel({ kicker, kickerTone, title, children }) {
  return (
    <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
      <div>
        {kicker && <span className={kickerClass(kickerTone)}>{kicker}</span>}
        <h2 className={`${TITLE_MD} mt-1`}>{title}</h2>
      </div>
      {children}
    </section>
  );
}

// Where he is in the preseason or the season, lit up: the All-Star Weekend's tracker.
function Tracker({ steps, on }) {
  return (
    <ol className="w-full grid gap-1.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map(([when, what], i) => (
        <li key={what} aria-current={i === on ? 'step' : undefined}
            className={`rounded-xl border px-1 sm:px-2 py-3 text-center transition-colors ${i === on
              ? 'border-[#F59E0B]/70 bg-[#F59E0B]/[0.10]'
              : 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12]'}`}>
          <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] ${i === on ? 'text-[#F59E0B]' : 'text-[#8c96a8]'}`}>{when}</p>
          <p className={`mt-1 text-[10px] sm:text-sm font-black sports-font uppercase leading-tight ${i === on ? 'text-white' : 'text-slate-400'}`}>{what}</p>
        </li>
      ))}
    </ol>
  );
}
const SEASON_STEPS = [['October', 'Opening'], ['January', 'Deadline'], ['March', 'Stretch Run'], ['April', 'Playoffs']];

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
  if (!player?.coach) {
    return (
      <div className="game-panel p-6 text-center max-w-2xl w-full mx-auto">
        <button onClick={handleNewGame} className={SECONDARY}>Start a new career</button>
      </div>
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
      const gap = placeIn(standings(sim), cs.team) - cs.target;
      owner = Math.max(0, Math.min(100, owner + (gap > 4 ? -8 : gap > 2 ? -4 : gap < -2 ? 4 : 0)));
    }
    // Around the league: a coach fired near the bottom, or, for an AHL
    // coach doing the job, his NHL parent firing its own and calling him up.
    const parent = cs.league === 'AHL' && !cs.callUpDeclined ? parentOf(cs.team) : null;
    const callUp = parent && sim.segment < 3 && chance(callUpChance({ reputation: c.reputation, place: placeIn(standings(sim), cs.team), target: cs.target, parentP: clubRecord(state, parent.id, 'NHL').p })) ? parent.id : null;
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
    const entry = { year: cs.year, team: cs.team, league: cs.league, place: me.place, size: cs.size, target: cs.target, roundsWon: 0, champion: false, ovr: coach.ovr, w: me.w, l: me.l, otl: me.otl, calledUp: true, playoffs: false };
    const job = { team: cs.callUp, league: 'NHL', years: 2, salary: salaryFor('NHL', coach.ovr), trait: 'patient', seasons: 0 };
    const next = startSeason(player, { ...coach, ...startingBars(job.trait, coach.archetype, 'NHL'), job, history: [...(coach.history || []), entry] }, state);
    const ns = next.season;
    const clubs = getOpponentPool('NHL').map(x => ({ id: x.id, ...clubRecord(state, x.id, 'NHL') }));
    let sim = newSeason({ clubs, team: job.team, league: 'NHL', games: LEAGUE_CONFIG.NHL?.games || 82 });
    // The man he replaces was losing with this group.
    for (let k = 0; k < cs.sim.segment; k++) sim = playSegment(sim, sim.strengths[job.team] - 0.04);
    // The owner asks him to hold the place he inherits, no more.
    const target = Math.max(ns.target, placeIn(standings(sim), job.team));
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
          .map(ch => `${ch.fired ? 'The owner fired the general manager' : 'The general manager stepped down'}, ${ch.out}. ${ch.in} takes over.`),
        ...(pr.mine ? [`${withTeamArticle(club, mine.league, true)} ${pr.mine.dir === 'up' ? 'won promotion to' : 'were relegated to'} ${leagueName(pr.mine.to)}.`] : []),
        ...friends.news,
        ...pr.news.slice(0, 2),
        ...peers.filter(x => x.justRetired).slice(0, 2).map(x => `${x.name}, from your draft year, has retired.`)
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
      coach: base, droughtYears, target: ss.target, place, expectation: ss.expectation, roundsWon, champion, league: ss.league,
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
      changed.push(`${withTeamArticle(getFullTeamName(r0.id, ss.league), ss.league, true)} fired ${out}. ${benchOf(benches, ss.league, r0.id).name} takes over.`);
    }
    const next = {
      ...base, ovr: r.ovr, attrs: r.attrs, reputation: r.reputation, owner: r.owner, press: r.press, job, benches,
      seasons: base.seasons + 1, phase: 'review', season: null,
      awards: award ? [...(base.awards || []), { year: ss.year, name: award, league: ss.league }] : (base.awards || []),
      history: [...(base.history || []), {
        year: ss.year, team: ss.team, league: ss.league, place, size: ss.size, target: ss.target, roundsWon, champion,
        ovr: r.ovr, w: mine.w, l: mine.l, otl: mine.otl, fired, firedMidSeason, award, playoffs: !!ss.playoffs,
        cup: champion && finalRound ? finalRound.replace(/ Final$/, '') : undefined,
        // The Memorial Cup after a CHL title: 'won', or the stage it was lost in.
        ...(memCup ? { memCup } : {}),
        ...(special ? { pp: special.pp, pk: special.pk } : {})
      }],
      review: {
        ...r, fired, firedMidSeason, gamesLeft, award, year: ss.year, team: ss.team, league: ss.league, place, size: ss.size,
        target: ss.target, champion, finalRound, outIn, madePlayoffs: !!ss.playoffs, salary: job.salary, memCup,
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
    next.review.news = [...(ss.deal ? [ss.deal] : []), ...news, ...changed];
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
      <Panel title="What Kind of Coach Are You?">
        <p className="text-slate-400 -mt-2">You pick this once, and it stays with you for the whole coaching career.</p>
        <PickGrid>
          {ARCHETYPES.map(a => (
            <PickCard key={a.id} title={a.name} flavor={a.flavor} perks={a.perks} flaws={a.flaws} lines
                      onPick={() => settle(a.id)} />
          ))}
        </PickGrid>
      </Panel>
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
      ...(o.old ? [{ name: 'Your old fans, from day one', effect: `+${OLD_CLUB_PRESS} PRESS` }] : []),
      ...(o.gm ? [{ name: o.gm.owns ? 'A friend who owns the club' : 'A friend in the front office', effect: `+${friendOwner(o.gm)} OWNER` }] : [])
    ];
    body = (
      <section className="game-panel p-6 sm:p-10">
        <ScreenHead kicker={fired ? 'Fired' : null} kickerTone="red" title={contractUp ? 'Your Next Contract' : 'Job Offers'} line={line} />
        <OfferGrid>
          {canStay && (
            <OfferCard team={coach.job.team} league={coach.job.league} tag="Your club" money={money(coach.job.salary)}
                       term={`${coach.job.years} ${coach.job.years === 1 ? 'year' : 'years'} left`}
                       rows={[{ label: 'Role', value: 'Head coach' }, { label: 'Owner', value: coach.owner >= 60 ? 'Happy with you' : coach.owner >= 40 ? 'Watching closely' : 'Losing patience', tone: coach.owner >= 40 ? 'text-white' : 'text-[#ef4444]' }]}
                       perks={byId(OFFER_TRAITS, coach.job.trait)?.perks} flaws={byId(OFFER_TRAITS, coach.job.trait)?.flaws}
                       cta="STAY" onTake={() => save(toNextSeason(player, coach, state))} />
          )}
          {coach.offers.map(o => {
            const clubs = clubsOf(state, o.league);
            const projected = placeIn(projectedTable(state, clubs, o.league), o.team);
            const trait = byId(OFFER_TRAITS, o.trait);
            // Up or down the ladder of leagues (jobRank), said on the card
            // so the tag isn't a mystery.
            const move = coach.job && !o.resign ? Math.sign(jobRank(o.league) - jobRank(coach.job.league)) : 0;
            const from = coach.job && leagueLabel(coach.job.league);
            return (
              <OfferCard key={`${o.league}:${o.team}`} team={o.team} league={o.league}
                         tag={o.resign ? 'Extension' : o.parent ? 'Your NHL parent club' : o.own ? 'Your own club' : o.wanted ? 'For your challenge' : o.hall ? 'For a Hall of Famer' : o.old ? 'Your old club' : o.gm ? (o.gm.coach ? 'An old coach' : 'An old teammate') : move > 0 ? 'A step up' : move < 0 ? 'A step down' : null}
                         tagTone={o.resign || o.parent ? 'text-[#22E748]' : o.hall ? 'text-[#F59E0B]' : o.own || o.wanted || o.old || o.gm ? 'text-[#9FB4FF]' : move > 0 ? 'text-[#60a5fa]' : 'text-slate-400'}
                         money={money(o.salary)} term={o.own ? 'For as long as you like' : `${o.years}-year contract`}
                         rows={[
                           { label: 'Role', value: 'Head coach' },
                           ...(move ? [{ label: 'Level', value: `${leagueLabel(o.league)}, ${move > 0 ? 'above' : 'below'} the ${from}` }] : []),
                           { label: 'Projected finish', value: `#${projected} of ${clubs.length}` },
                           ...(trait ? [{ label: 'Situation', value: boss(trait.name, o.league), tone: TRAIT_TONE[trait.kind] }] : []),
                           ...(o.gm ? [{ label: friendWas(o.gm), value: `${o.gm.name}, ${friendRole(o.gm, o.league)}` }] : []),
                           ...(o.own ? [{ label: 'Job security', value: "You can't be fired", tone: 'text-[#22E748]' }, { label: 'A bad season', value: 'Double the REP lost', tone: 'text-[#f87171]' }] : [])
                         ]}
                         perks={[...tiePerks(o), ...(trait?.perks || [])]} flaws={trait?.flaws}
                         cta={o.resign ? 'SIGN EXTENSION' : 'TAKE THE JOB'} onTake={() => takeJob(o)} attrs={{ 'data-level': o.league }} />
            );
          })}
          {fired && !coach.review.tv && !coach.farewell && (
            <OfferCard name="A Year on TV" sub="Studio analyst" crest={<span className="text-3xl leading-none" aria-hidden="true">📺</span>}
                       tag="Step away" tagTone="text-slate-400" money={money(tvPay(coach))} term="One season"
                       rows={[{ label: 'Role', value: 'On the panel' }, { label: 'Next summer', value: 'New offers' }, { label: 'What it costs', value: 'A year of your career', tone: 'text-[#f87171]' }]}
                       perks={[{ name: 'Reputation', effect: `+${TV_REP} REP` }]}
                       cta="TAKE THE YEAR" onTake={() => save({ ...coach, phase: 'tv', tv: { night: pick(TV_NIGHTS).id } })} />
          )}
        </OfferGrid>
        {cold && <p className="mt-5 text-sm text-slate-400 text-center max-w-2xl mx-auto">{cold.name} {cold.owns ? 'owns' : 'runs'} {withTeamArticle(getFullTeamName(cold.team, cold.league), cold.league)} now. The two of you never got on when {cold.coach ? 'he coached you' : 'you played together'}, and he isn't calling.</p>}
      </section>
    );
  } else if (coach.phase === 'tv') {
    const night = byId(TV_NIGHTS, coach.tv.night);
    const club = withTeamArticle(getFullTeamName(coach.job.team, coach.job.league), coach.job.league);
    const text = night.text.replaceAll('{club}', club).replace(/(^|[.!?] )the /g, (_, before) => `${before}The `);
    const head = { kicker: `${yearLabel(coach.since + coach.seasons)} · A Year on TV`, kickerTone: 'amber', title: '📺 Live on the Panel', text };
    const { said, rep } = coach.tv;
    const RISK = { win: TV_REP + 20, lose: -10 };
    const chip = (n) => (n > 0 ? { perks: [{ name: 'Reputation', effect: `+${n} REP` }] } : { flaws: [{ name: 'Reputation', effect: `${n} REP` }] });
    body = said
      ? (
        <Outcome {...head} label={said.label} result={said.text} success={said.success} chips={chip(rep)}>
          <button data-play className={`${PRIMARY} self-start`} onClick={finishTv}>See Who's Calling</button>
        </Outcome>
      )
      : (
        <CallCard {...head}
                  options={[{ label: night.say, risky: true, works: chip(RISK.win), fails: chip(RISK.lose) }, { label: night.pass, works: chip(TV_REP) }]}
                  onPick={(o) => {
                    const ok = o.risky ? chance(0.5) : null;
                    save({ ...coach, tv: { ...coach.tv, rep: ok === null ? TV_REP : ok ? RISK.win : RISK.lose, said: { label: o.label, success: ok, text: ok === null ? night.calm : ok ? night.works : night.fails } } });
                  }} />
      );
  } else if (coach.phase === 'preseason') {
    body = <Preseason coach={coach} state={state} save={save} yearLabel={yearLabel} bank={player.stats?.earnings || 0}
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
    const kicker = rivalName ? `${yearLabel(s.year)} · Rivalry Night vs ${rivalName}` : yearLabel(s.year);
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
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          <Tracker steps={SEASON_STEPS} on={s.card} />
          <CoachMinigame team={s.team} league={s.league} opp={rivalName && card.rival} key={`${s.year}-${s.card}-${s.sub}`} kind={def.game} blurb={def.text} stakes={rivalName ? 'Rivalry night' : 'Regular season'}
                         difficulty={gameDifficulty(rivalName ? 0.45 : 0.3, coach)}
                         onComplete={(won) => {
                           const g = won ? def.gameWin : def.gameLose;
                           settle(`${GAME_TITLES[def.game]}: ${won ? 'won' : 'lost'}`, { success: won, effects: { edge: g.edge || 0, room: g.room || 0, press: g.press || 0 }, text: g.text }, true);
                         }} />
        </section>
      );
    } else if (s.view === 'card' && def.id === 'shootout') {
      const seed = s.year * 10 + s.card;
      const six = shootersOf(coach.men, { seed, bonus: momentOdds(coach) });
      const goals = 1 + seed % 4;
      body = (
        <ShootoutPick top={<Tracker steps={SEASON_STEPS} on={s.card} />} tone={rivalName ? '#F59E0B' : '#9FB4FF'} text={def.text}
                      kicker={`${rivalName ? `Rivalry night vs ${rivalName}` : yearLabel(s.year)} · Tied ${goals}-${goals} after overtime`}
                      six={six} order={s.shoot || []} stakes={optionChips({ win: 1, lose: -1 }, { names: {}, archetype: coach.archetype, rival: !!rivalName })}
                      onOrder={(shoot) => saveSeason({ shoot })}
                      onGo={() => {
                        const r = playShootout({ six, order: s.shoot, theirs: againstUs(coach.men) });
                        settle('Shootout', { success: r.won, effects: r.effects, text: r.text, shootout: r });
                      }} />
      );
    } else if (s.view === 'card') {
      body = (
        <CallCard kicker={kicker} kickerTone={rivalName ? 'amber' : 'neutral'} title={fillCard(def.title)} text={fillCard(def.text)}
                  top={<Tracker steps={SEASON_STEPS} on={s.card} />}
                  options={def.options.map(o => ({ ...optionChips(o, { names: namesOf(coach.men, cast, storyRec), archetype: coach.archetype, rival: !!rivalName }), label: fillCard(o.label), o }))}
                  onPick={({ o }) => settle(fillCard(o.label), resolveOption(o, card.kind === 'moment' ? momentOdds(coach) : 0), false, o.odds !== undefined)} />
      );
    } else if (s.view === 'result') {
      const second = !s.sub && extra;
      const playNext = () => playStretch(coach);
      const Shown = s.result.shootout ? ShootoutResult : Outcome;
      body = (
        // The call's words as they were filled in when he made it: a story is
        // closed once it's settled, so its player's name isn't there to fill.
        <Shown kicker={kicker} kickerTone={rivalName ? 'amber' : 'neutral'} title={s.result.title || fillCard(def.title)} text={s.result.setup || fillCard(def.text)}
                 top={<Tracker steps={SEASON_STEPS} on={s.card} />}
                 label={s.result.label} result={s.result.shootout || s.result.text} success={s.result.risky === false ? null : s.result.success} chips={diffChips(s.result.shootout ? { ...s.result.diff, trust: [] } : s.result.diff)}>
          {second
            ? <button data-play className={`${PRIMARY} self-start`} onClick={() => saveSeason({ sub: 1, view: 'card', result: null })}>Next Call</button>
            : <button data-play className={`${PRIMARY} self-start`} onClick={playNext}>Play the Next Stretch</button>}
        </Shown>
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
      // The stretch run's event is drawn when it comes, from the table as it stands.
      const nextCard = () => {
        const card = s.card + 1;
        const ctx = { men: coach.men, cast: s.cast, coach, stories: coach.stories || {}, year: s.year, league: s.league, place: me.place, target: s.target, spots, size: s.size };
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
        if (card === 2 && market && (buyer || seller) && !cards.some(c => c.id === 'deadline-rental') && chance(0.45)) {
          const d = deadlineDeal(player, coach.men, { league: s.league, team: s.team, strength: playersWorth, buyer, keep: Object.values(s.cast || {}) });
          if (d) {
            roster = { men: d.men };
            const how = market === 'fees' ? `sold ${d.out.name} and signed ${d.in.name}` : `traded ${d.out.name} for ${d.in.name}`;
            deal = `At the deadline the GM ${how}, a ${d.in.age}-year-old ${d.pos} ${buyer ? 'for the playoff run' : 'for next year'}.`;
          }
        }
        save({ ...coach, ...roster, seen, season: { ...s, cards, extras, card, sub: 0, view: 'card', result: null, ...(deal ? { deal } : {}) } });
      };
      const firedNow = !coach.job.promised && s.sim.segment === 2 && coach.owner < 20 && me.place > s.target + 3 && (coach.job.seasons >= 1 || coach.owner < 12);
      const toPlayoffs = () => {
        const rounds = getPlayoffRounds(s.league).map(r => ({ name: r.name, bestOf: r.gamesPerMatchup || 7, teams: r.teams }));
        // The bracket off the final table: his opponent is whoever the draw
        // gives him, and later whoever comes through his side of it.
        let draw = drawBracket(s.league, table.map(r => r.id), s.team);
        const per = scaleOf({ ...s.sim, league: s.sim.league || s.league }).per;
        const start = draw ? startRound(draw, s.team) : playoffStart(me.place, spots, rounds).round;
        if (draw && start > 0) draw = playRound(draw, 0, { strengths: s.sim.strengths, per, bestOf: rounds[0].bestOf });
        const qualified = table.slice(0, spots).map(r => r.id);
        const po = { rounds, round: start, start, path: [], bye: start > 0, seed: draw?.seeds[s.team]?.seed ?? me.place, seedLabel: draw?.seeds[s.team]?.label || null, draw, qualified, beaten: [], view: 'prep', moment: drawMoment(Math.random, [byId(MOMENTS, s.cards[1].id).game, PREP_CALL.game], true), decider: pick(DECIDERS).id, result: null, series: null, roundsWon: 0 };
        po.opponent = draw ? opponentIn(draw, start, s.team) : pickOpponent(po, s.sim.strengths, s.team);
        save({ ...coach, phase: 'playoffs', season: { ...s, playoffs: po } });
      };
      body = (
        <Panel kicker={yearLabel(s.year)} title={firedNow ? boss('The Owner Wants a Word') : done ? 'Final Standings' : `After ${played} Games`}>
          <Tracker steps={SEASON_STEPS} on={done ? 3 : s.card} />
          <p className="text-slate-300">
            {ordinal(me.place)} of {s.size}, {me.w}-{me.l}-{me.otl}. The target is {ordinal(s.target)}, and {wildCard ? 'the top three in each division and two wild cards in each conference make the playoffs' : `the top ${spots} make the playoffs`}.
          </p>
          {s.deal && s.card >= 2 && <p className="text-slate-400">{s.deal}</p>}
          {s.calledUpFrom?.segment === s.sim.segment && <p className="text-slate-400">You're behind the bench now. The record so far is the old coach's.</p>}
          {(s.news || []).filter(n => n.segment === s.sim.segment && !n.parent).map(n => (
            <p key={n.team} className="text-slate-400">Around the league, {withTeamArticle(getFullTeamName(n.team, n.league), n.league)} fired {n.out || 'their head coach'} after a {n.w}-{n.l}-{n.otl} start.{n.in ? ` ${n.in} takes over.` : ''}</p>
          ))}
          {/* THE PRESS, after a big stretch. He answers before the next one. */}
          {s.presser && !firedNow && (() => {
            const q = PRESS[s.presser.kind][s.presser.i];
            return (
              <div className="rounded-xl border border-[rgba(255,255,255,0.1)] bg-white/[0.03] p-4 flex flex-col gap-3">
                <p className={kickerClass('amber')}>The Press Conference</p>
                <p className="text-slate-200">"{q.q}"</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {q.a.map(a => (
                    <button key={a.label} data-play className="btn-secondary rounded-lg px-3 py-2.5 text-left cursor-pointer"
                            onClick={() => { const c2 = applyEffects(coach, a.effects); save({ ...c2, season: { ...c2.season, presser: null, pressNote: a.result } }); }}>
                      <span className="block text-sm font-black text-white normal-case tracking-normal">{a.label}</span>
                      <span className="block mt-1 text-[10px] font-bold text-slate-400 normal-case tracking-normal">{(({ perks = [], flaws = [] }) => [...perks, ...flaws])(effectChips(a.effects)).map(c => boss(`${c.name} ${c.effect}`)).join(' · ')}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}
          {s.pressNote && <p className="text-slate-400">{s.pressNote}</p>}
          {/* THE FRONT OFFICE: what he can ask the GM for, once a season each. */}
          {!done && !firedNow && !s.callUp && !s.presser && (() => {
            const gm = s.gm || {};
            const canTrade = !!MARKET[s.league] && !gm.trade;
            const canCall = ['NHL', 'AHL'].includes(s.league) && !gm.callup;
            const canTalk = coach.job.years <= 1 && !gm.contract;
            if (!canTrade && !canCall && !canTalk && !s.gmNote) return null;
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
            return (
              <div className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0a0d12] p-4 flex flex-col gap-3">
                <p className={kickerClass('neutral')}>The Front Office</p>
                {s.gmNote && <p className="text-slate-300">{s.gmNote}</p>}
                {(canTrade || canCall || canTalk) && (
                  <div className="grid gap-2 sm:grid-cols-3">
                    {canTrade && <button className={SECONDARY} onClick={trade}>Ask for a Trade</button>}
                    {canCall && <button className={SECONDARY} onClick={callUp}>Call Up a Prospect</button>}
                    {canTalk && <button className={SECONDARY} onClick={talk}>Talk Contract</button>}
                  </div>
                )}
                {(canTrade || canTalk) && (
                  <p className="text-[11px] text-[#8c96a8]">
                    {canTrade && boss('A trade is likelier when the owner is behind you, and a refusal costs you with him. ')}
                    {canTalk && boss('A new contract needs an owner at 65 or more.')}
                  </p>
                )}
              </div>
            );
          })()}
          {s.callUp && !done && !firedNow && (
            <div className="rounded-xl border border-[#22E748]/40 bg-[#22E748]/[0.06] p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <TeamLogo teamId={s.callUp} league="NHL" size="small" />
                <p className={kickerClass('green')}>A Call From the NHL</p>
              </div>
              <p className="text-slate-200">{withTeamArticle(getFullTeamName(s.callUp, 'NHL'), 'NHL', true)} fired their head coach this morning. The GM wants you behind their bench tonight, for the rest of this season and the next.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                <button data-play className={PRIMARY} onClick={takeCallUp}>Take the Job</button>
                <button className={SECONDARY} onClick={() => saveSeason({ callUp: null, callUpDeclined: true })}>Stay Where You Are</button>
              </div>
            </div>
          )}
          {firedNow && <p className="text-[#ef4444] font-black">{boss('The owner')} has seen enough. You're out, with {s.sim.games - played} games left.</p>}
          {!firedNow && !done && coach.owner < 30 && <p className="text-[#F59E0B] font-black">{boss('The owner is losing patience.')}</p>}
          <StandingsTable rows={table} team={s.team} league={s.league} spots={spots} target={s.target} field={field} />
          {firedNow && <button data-play className={`${PRIMARY} w-full`} onClick={() => finishSeason(coach, { firedMidSeason: true })}>Season Review</button>}
          {!firedNow && !done && !s.callUp && !s.presser && <button data-play className={`${PRIMARY} w-full`} onClick={nextCard}>Continue</button>}
          {done && inField && <button data-play className={`${PRIMARY} w-full`} onClick={toPlayoffs}>Start the Playoffs</button>}
          {done && !inField && <button data-play className={`${PRIMARY} w-full`} onClick={() => finishSeason(coach)}>Season Review</button>}
        </Panel>
      );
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
    const savePo = (patch, base = coach) => save({ ...base, season: { ...base.season, playoffs: { ...po, ...patch } } });
    const cupName = getPlayoffTitles(s.league).cupName;
    const opp = getFullTeamName(po.opponent, s.league);
    // The spring so far: rounds he skipped with a bye, the series he's played,
    // and this one once it's over.
    const done = po.view === 'series' ? [{ round: po.round, opponent: po.opponent, won: po.series.won, score: `${po.series.wins}-${po.series.losses}` }] : [];
    const path = [...Array.from({ length: po.start || 0 }, (_, i) => ({ round: i, bye: true, won: true })), ...(po.path || []), ...done];
    const oppSeed = po.draw?.seeds[po.opponent] || null;
    const seedText = (x, place) => (x?.label || (place ? `${ordinal(place)} seed` : null));
    // His conference, for the kicker, while the bracket is still his half of it.
    const conf = getTeamData(s.team, s.league)?.conf;
    const confName = conf && po.round < po.rounds.length - 1 ? `${conf === 'West' ? 'Western' : conf === 'East' ? 'Eastern' : conf} Conference` : null;
    // The man behind the other bench, and his record against him.
    const theirBench = benchOf(coach.benches, s.league, po.opponent);
    const vs = coach.h2h?.[theirBench.name];
    const oppCoach = { name: theirBench.name, record: vs ? `${vs.w}-${vs.l}` : null, nemesis: vs && vs.l >= 2 && vs.l > vs.w };
    const frame = (children, series = po.series) => (
      <CupFrame league={s.league} cupName={cupName} rounds={po.rounds} path={path} current={po.round} opponent={po.opponent} team={s.team}
                mySeed={seedText({ label: po.seedLabel }, po.seed)} oppSeed={seedText(oppSeed, oppSeed?.seed || placeIn(standings(s.sim), po.opponent))} series={series} bestOf={round.bestOf}
                draw={po.draw} kicker={`${yearLabel(s.year)} playoffs${confName ? ` · ${confName}` : ''}`} oppCoach={oppCoach}>
        {children}
      </CupFrame>
    );
    const kicker = `${last ? `${cupName || round.name} Final` : round.name} matchup`;
    const notes = (
      <>
        {po.bye && po.round === po.start && po.start > 0 && <p className="text-sm text-slate-400 text-center mb-4">Your {ordinal(po.seed)}-place finish earned a bye through the {po.rounds[0].name}.</p>}
        {po.prepText && po.round === po.start && po.view !== 'prep' && <p className={`text-sm text-center mb-4 ${po.prepWon ? 'text-[#22E748]' : 'text-slate-400'}`}>{po.prepText}</p>}
      </>
    );
    // The Memorial Cup's way into its game: the game's name,
    // what it's about, and one button.
    const gameBrief = ({ start, title, blurb, read, reward }) => (
      <div className="text-center">
        <h4 className="text-xl sm:text-2xl font-black text-white sports-font uppercase mb-3">{title}</h4>
        <p className="text-sm sm:text-base text-slate-300 font-sans mb-3 max-w-lg mx-auto">{blurb}</p>
        <p className="text-sm text-[#8c96a8] font-sans mb-5 max-w-lg mx-auto">{read}</p>
        <p className="mb-6 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#8c96a8]">A win adds <span className="text-[#22E748]">+1 {reward}</span></p>
        <button type="button" data-play onClick={start}
                className={`py-4 px-8 rounded-xl font-black sports-font text-lg uppercase tracking-widest hover:scale-105 transition-transform cursor-pointer ${last ? 'bg-[#F59E0B] text-black hover:bg-[#d97706]' : 'btn-primary'}`}>
          Play {title}
        </button>
      </div>
    );
    const difficulty = gameDifficulty(0.5 + 0.4 * (po.round / Math.max(1, po.rounds.length - 1)), coach);
    if (po.view === 'prep') {
      body = frame(
        <CupMatchup kicker={kicker} final={last} opponentName={opp}>
          {notes}
          <CoachMinigame team={s.team} league={s.league} opp={po.opponent} key={`prep-${s.year}`} kind={PREP_CALL.game} title={PREP_CALL.gameTitle} blurb={PREP_CALL.blurb} reward="Scouting" stakes={round.name} difficulty={difficulty} brief={gameBrief}
                         onComplete={(won) => {
                           const gains = won ? { [MINIGAME_ATTR.prep]: 1 } : {};
                           const after = { ...coach, ...raiseAttrs(coach, gains) };
                           savePo({ view: 'card', prep: won ? PREP_EDGE : -0.01, prepText: (won ? PREP_CALL.gameWin : PREP_CALL.gameLose).text, prepWon: won },
                                  { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                         }} />
        </CupMatchup>
      );
    } else if (po.view === 'card' && byId(MOMENTS, po.moment).game) {
      const moment = byId(MOMENTS, po.moment);
      body = frame(
        <CupMatchup kicker={`${kicker} · Game 1`} final={last} opponentName={opp}>
          {notes}
          <CoachMinigame team={s.team} league={s.league} opp={po.opponent} key={`po-${s.year}-${po.round}`} kind={moment.game} blurb={moment.text} stakes={round.name} difficulty={difficulty} brief={gameBrief}
                         onComplete={(won) => {
                           const g = won ? moment.gameWin : moment.gameLose;
                           const gains = won ? { [MINIGAME_ATTR[moment.game]]: 1 } : {};
                           const series = playSeries({ mine: mine(g.edge * SERIES_EDGE), theirs, per, bestOf: round.bestOf, decider: true, first: won ? 'W' : 'L' });
                           const after = { ...coach, ...raiseAttrs(coach, gains) };
                           savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: GAME_TITLES[moment.game], text: g.text, success: won }, series },
                                  { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                         }} />
        </CupMatchup>
      );
    } else if (po.view === 'card') {
      const moment = byId(MOMENTS, po.moment);
      body = frame(
        <CupMatchup kicker={`${kicker} · Game 1`} final={last} opponentName={opp}>
          {notes}
          <CallCard bare kicker={null} title={fill(moment.title)} text={fill(moment.text)}
                    // Game one goes the way the call goes, and it tilts the rest of the series.
                    options={moment.options.map(o => ({
                      label: fill(o.label), risky: true, o,
                      works: { perks: [{ name: 'The series', effect: teamMetric(o.win * SERIES_EDGE) }] },
                      fails: { flaws: [{ name: 'The series', effect: teamMetric(o.lose * SERIES_EDGE) }] }
                    }))}
                    onPick={({ o }) => {
                      const res = resolveOption(o, momentOdds(coach));
                      const series = playSeries({ mine: mine(res.effects.edge * SERIES_EDGE), theirs, per, bestOf: round.bestOf, decider: true, first: res.success ? 'W' : 'L' });
                      savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: fill(o.label), text: fill(res.text), success: res.success }, series });
                    }} />
        </CupMatchup>
      );
    } else if (po.view === 'decider') {
      const game = GAME[round.bestOf] || 'The Deciding Game';
      const d = byId(DECIDERS, po.decider) || DECIDERS[0];
      const fillGame = (t) => fill(t).replace('{game}', game);
      body = frame(
        <CupMatchup kicker={`${kicker} · ${game}`} final={last} opponentName={opp}>
          <p className="text-slate-400 text-sm text-center mb-4">Game {po.result.game || 1}: {po.result.text}</p>
          <CallCard bare kicker={null} title={fillGame(d.title)} text={fillGame(d.text)}
                    // Each call has its own chance of working and its own swing in
                    // this one game: the safe one moves the odds a little, the
                    // gamble a lot, either way.
                    options={d.options.map(o => ({ label: fillGame(o.label), risky: true, tag: `${o.safe ? 'Safer' : 'Gamble'} · works ${Math.round(Math.min(0.95, o.odds + momentOdds(coach)) * 100)}%`, tagTone: o.safe ? TAG_GREEN : TAG_RED, o,
                      works: { perks: [{ name: 'Your odds tonight', effect: `+${Math.round(o.win * 100)}%` }] },
                      fails: { flaws: [{ name: 'Your odds tonight', effect: `${Math.round(o.lose * 100)}%` }] } }))}
                    onPick={({ o }) => {
                      const res = resolveOption(o, momentOdds(coach));
                      const won = playDecider({ mine: mine(), theirs, per, success: res.success, win: o.win, lose: o.lose });
                      const { wins, losses, games = [] } = po.series;
                      savePo({
                        view: 'series',
                        result: { game: games.length + 1, label: fillGame(o.label), text: fill(res.text), success: res.success },
                        series: { won, wins: wins + (won ? 1 : 0), losses: losses + (won ? 0 : 1), games: [...games, won ? 'W' : 'L'], decided: true }
                      });
                    }} />
        </CupMatchup>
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
      const stages = ['Semi-final', 'Final'];
      const head = (
        <div className="text-center mb-5">
          {mc.results[1] !== 'W' && <TrophyImage league="MEM" className="w-20 h-20 sm:w-28 sm:h-28 mx-auto mb-3" />}
          <p className={kickerClass('amber')}>{yearLabel(s.year)} · The three league champions</p>
          <h2 className={`${TITLE_MD} m-0`}>The Memorial Cup</h2>
          <div className="flex items-center justify-center gap-2 mt-4 max-w-md mx-auto">
            {stages.map((name, i) => {
              const res = mc.results[i];
              const tone = res === 'W' ? TAG_GREEN : res === 'L' ? TAG_RED : i === stage ? TAG_AMBER : `${TAG} text-[#8c96a8]`;
              return <div key={name} className={tone}>{name}{res ? ` · ${res === 'W' ? 'Won' : 'Lost'}` : ''}</div>;
            })}
          </div>
        </div>
      );
      const matchup = (
        <div className="flex items-center justify-center gap-3 mb-5">
          <TeamLogo teamId={s.team} league={s.league} size="small" />
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#8c96a8]">vs</span>
          <TeamLogo teamId={oppId} league={oppLg} size="small" />
          <span className="text-sm font-black text-white">{oppName}<span className="text-[#8c96a8]"> · {oppLg} champions</span></span>
        </div>
      );
      const result = mc.results[stage];
      if (!result) {
        body = (
          <div className="game-panel p-4 sm:p-8 mt-2">
            {head}
            {matchup}
            <CallCard bare kicker={null} title={fillGame(d.title)} text={fillGame(d.text)}
                      options={d.options.map(o => ({ label: fillGame(o.label), risky: true, tag: `${o.safe ? 'Safer' : 'Gamble'} · works ${Math.round(Math.min(0.95, o.odds + momentOdds(coach)) * 100)}%`, tagTone: o.safe ? TAG_GREEN : TAG_RED, o,
                        works: { perks: [{ name: 'Your odds tonight', effect: `+${Math.round(o.win * 100)}%` }] },
                        fails: { flaws: [{ name: 'Your odds tonight', effect: `${Math.round(o.lose * 100)}%` }] } }))}
                      onPick={({ o }) => {
                        const res = resolveOption(o, momentOdds(coach));
                        const won = playDecider({ mine: mine(), theirs: theirsMc, per, success: res.success, win: o.win, lose: o.lose });
                        const results = [...mc.results]; results[stage] = won ? 'W' : 'L';
                        savePo({ mc: { ...mc, results, text: fill(res.text) } });
                      }} />
          </div>
        );
      } else {
        const won = result === 'W';
        const lifted = won && stage === 1;
        const leave = (memCup) => finishSeason(coach, { roundsWon: po.roundsWon, champion: true, memCup });
        body = (
          <div className="game-panel p-4 sm:p-8 mt-2">
            {head}
            <CupVerdict tone={lifted ? 'gold' : won ? 'green' : 'red'} trophy={lifted ? 'MEM' : null}
                        title={lifted ? 'MEMORIAL CUP CHAMPIONS!' : won ? `YOU BEAT ${withTeamArticle(oppName, oppLg).toUpperCase()}` : `${withTeamArticle(oppName, oppLg).toUpperCase()} END IT`}
                        quote={`${mc.text} ${lifted ? `The best junior team in the country, and the ${cupName || 'league title'} on the shelf beside it.` : won ? 'One game left, and it is for the Memorial Cup.' : `You lost ${gameName}. The ${cupName || 'league title'} is still yours.`}`}
                        tiles={[]}>
              {won && !lifted && (
                <button data-play className={`${PRIMARY} w-full sm:w-auto px-10 sports-font tracking-widest`}
                        onClick={() => savePo({ mc: { ...mc, stage: 1, decider: pick(DECIDERS).id, text: null } })}>ON TO THE FINAL</button>
              )}
              {(lifted || !won) && (
                <button data-play className={`${lifted ? PRIMARY : SECONDARY} w-full sm:w-auto px-10 sports-font tracking-widest`}
                        onClick={() => leave(lifted ? 'won' : stage === 0 ? 'semi' : 'final')}>
                  {lifted ? 'LIFT THE MEMORIAL CUP & PROCEED' : 'CONTINUE TO REVIEW'}
                </button>
              )}
            </CupVerdict>
          </div>
        );
      }
    } else {
      const { won, wins, losses } = po.series;
      const next = () => {
        // His round is over: the rest of it is played out, and the next
        // opponent is whoever won the series beside his.
        const draw = po.draw && playRound(po.draw, po.round, { strengths: s.sim.strengths, per, bestOf: round.bestOf, mine: { team: s.team, won: true, score: `${wins}-${losses}` } });
        const moved = { ...po, draw, prep: 0, round: po.round + 1, path: path.filter(p => !p.bye), beaten: [...po.beaten, po.opponent], view: 'card', moment: drawMoment(Math.random, byId(MOMENTS, po.moment)?.game, true), decider: pick(DECIDERS).id, result: null, series: null, roundsWon: po.roundsWon + 1 };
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
      const callsWon = calls.filter(([, ok]) => ok).length;
      const rest = (po.series.games || []).filter((_, i) => i !== (po.result.game || 1) - 1);
      const restW = rest.filter(x => x === 'W').length;
      const tiles = [
        { label: 'Your calls', value: `${callsWon} of ${calls.length} worked`, sub: calls.map(([what, ok]) => `${what}: ${ok ? 'worked' : "didn't work"}`).join('. '), tone: callsWon === calls.length ? 'text-[#22E748]' : callsWon ? 'text-[#F59E0B]' : 'text-[#ef4444]' },
        { label: round.bestOf > 1 ? 'The other games' : 'The game', value: round.bestOf > 1 ? `Won ${restW} of ${rest.length}` : won ? 'Won it' : 'Lost it', sub: round.bestOf > 1 ? 'The games you made no call in.' : null, tone: won ? 'text-[#22E748]' : 'text-slate-300' }
      ];
      body = frame(
        <CupVerdict tone={champion ? 'gold' : won ? 'green' : 'red'} trophy={champion ? s.league : null}
                    title={champion ? `${championsOf(cupName || round.name).toUpperCase()}!` : won ? `YOU BEAT ${withTeamArticle(opp, s.league).toUpperCase()} ${wins}-${losses}` : 'SEASON ENDS IN HEARTBREAK'}
                    quote={won ? callLine : `${withTeamArticle(opp, s.league, true)} beat you ${losses}-${wins}. ${callLine}`}
                    tiles={tiles}>
          {won && !last && <button data-play className={`${PRIMARY} w-full sm:w-auto px-10 sports-font tracking-widest`} onClick={next}>NEXT ROUND</button>}
          {champion && CHL.includes(s.league) && (
            // The other two champions are drawn now, the host league's first.
            <button data-play className={`${PRIMARY} w-full sm:w-auto px-10 sports-font tracking-widest`}
                    onClick={() => {
                      const others = CHL.filter(lg => lg !== s.league);
                      const opps = others.map(lg => { const pool = (getOpponentPool(lg) || []).map(t => t?.id || t); return { league: lg, team: pick(pool) }; });
                      save({ ...coach, h2h: afterSeries(coach.h2h, theirBench.name, true),
                        season: { ...s, playoffs: { ...po, roundsWon: po.roundsWon + 1, view: 'memcup', mc: { stage: 0, opps, results: [], decider: pick(DECIDERS).id, text: null } } } });
                    }}>
              ON TO THE MEMORIAL CUP
            </button>
          )}
          {(!won || (last && !CHL.includes(s.league))) && (
            <button data-play className={`${won ? PRIMARY : SECONDARY} w-full sm:w-auto px-10 sports-font tracking-widest`}
                    onClick={() => finishSeason({ ...coach, h2h: afterSeries(coach.h2h, theirBench.name, won) }, { roundsWon: po.roundsWon + (won ? 1 : 0), champion })}>
              {won ? 'LIFT THE TROPHY & PROCEED' : 'CONTINUE TO REVIEW'}
            </button>
          )}
        </CupVerdict>,
        po.series
      );
    }
  } else if (coach.phase === 'combine') {
    body = <Combine player={player} coach={coach} save={save} yearLabel={yearLabel} onStart={() => save(startSeason(player, { ...coach, combine: null }, state))} />;
  } else if (coach.phase === 'review') {
    // The junior club he owns gets its own screen once he leaves the review,
    // as the owner's report is its own screen in a player's summer. Its plan
    // costs him now and pushes the club now (see utils/juniorClub).
    // His country's call for the summer gets its own screen after that.
    const rv = coach.review;
    const leave = (then) => onward(coach, state, then);
    if (rv.champion && !rv.parade?.seen) {
      // The parade comes first: the title's own screen, then the review.
      const { streak, total } = cupRun(coach.history);
      const captain = (coach.men || []).find(m => m.captain && !m.gone)?.name || null;
      const cup = rv.memCup === 'won' ? 'Memorial Cup' : (rv.finalRound || 'Championship').replace(/ Final$/, '');
      const c = celebration({ cup, league: rv.league, streak, total, captain });
      const kicker = `${yearLabel(rv.year)} · Champions`;
      body = rv.parade
        ? (
          <Outcome kicker={kicker} kickerTone="amber" title={c.title} text={c.text}
                   label={rv.parade.label} result={boss(rv.parade.text)} success={rv.parade.risky ? rv.parade.success : null} chips={diffChips(rv.parade.diff)}>
            <button data-play className={`${PRIMARY} self-start`} onClick={() => save({ ...coach, review: { ...rv, parade: { ...rv.parade, seen: true } } })}>On to the Review</button>
          </Outcome>
        )
        : (
          <CallCard kicker={kicker} kickerTone="amber" title={c.title} text={c.text}
                    options={c.options.map(o => ({ ...optionChips(o, { names: {}, archetype: coach.archetype }), label: o.label, o }))}
                    onPick={({ o }) => {
                      const res = resolveOption(o);
                      const rep = res.effects.rep || 0;
                      const after = { ...applyEffects(coach, res.effects), reputation: coach.reputation + rep };
                      save({ ...after, review: { ...rv, parade: { label: o.label, text: res.text, success: res.success, risky: o.odds !== undefined, diff: { ...diffOf(coach, after), rep } } } });
                    }} />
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
        <CallCard kicker={`${yearLabel(rv.year)} · Summer`} kickerTone="amber" title="⏳ One More Season" text={boss(text)}
                  options={[
                    { label: 'Coach one farewell season', key: 'farewell', works: staying ? { perks: [{ name: 'Dressing room', effect: '+5 ROOM' }, { name: 'Press & fans', effect: '+10 PRESS' }] } : {} },
                    { label: 'Call it a career', key: 'done', works: {} }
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
          works: { flaws: [{ name: 'This season', effect: `-${formatMoney(plan.cost)}` }] }
        })),
        // Neither budget in the bank: the club carries on as it was.
        ...(plans.length ? [] : [{ label: 'Leave it as it is', key: 'kept', works: {} }]),
        { label: 'Sell your stake', key: 'sold', works: { perks: [{ name: 'Sale', effect: `+${formatMoney(r.value)}` }], flaws: [{ name: 'Fans', effect: '-10' }] } }
      ];
      const placed = r.finish ? `${r.name} finished ${ordinal(r.finish)} of ${r.size}` : `${r.name} finished their season`;
      const won = r.memCup ? ', won the league and then the Memorial Cup' : r.champion ? ' and won the league' : '';
      const drafted = r.drafted ? ` ${r.drafted === 1 ? 'One of your players was' : `${r.drafted} of your players were`} picked in the NHL draft.` : '';
      const money = r.pnl >= 0 ? `The season made ${formatMoney(r.pnl)}.` : `The season lost ${formatMoney(-r.pnl)}.`;
      body = (
        <CallCard kicker={`${yearLabel(rv.year)} · Owner's Report`} title="🏟️ Your Club"
                  text={`${placed}${won}.${drafted} ${money} Your stake is worth about ${formatMoney(r.value)}. Spending to win makes them stronger next season, and building slowly pays off in a few years. How do you run it?`}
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
      const title = '🌍 A Call From Home';
      const text = `${FEDERATION[rv.intl.nat]} wants you behind the bench at ${TOURNEY[rv.intl.kind]} this summer. It's a short tournament, and a medal does a lot for a coach's name.`;
      const kicker = `${yearLabel(rv.year)} · Summer`;
      const res = rv.intlResult;
      body = res
        ? (
          <Outcome kicker={kicker} kickerTone="amber" title={title} text={text} label="Take it" result={res.line} success={res.medal ? true : null}
                   chips={res.rep ? { perks: res.rep > 0 ? [{ name: 'Reputation', effect: `+${res.rep} REP` }] : [], flaws: res.rep < 0 ? [{ name: 'Reputation', effect: `${res.rep} REP` }] : [] } : {}}>
            <button data-play className={`${PRIMARY} self-start`} onClick={() => onward({ ...coach, review: { ...rv, intlResult: { ...res, seen: true }, clubThen: null } }, state, then)}>Continue</button>
          </Outcome>
        )
        : (
          <CallCard kicker={kicker} kickerTone="amber" title={title} text={text}
                    options={[{ label: 'Take it', key: 'take', works: {} }, { label: 'Pass', key: 'pass', works: {} }]}
                    onPick={({ key }) => {
                      if (key === 'pass') { onward({ ...coach, review: { ...rv, intlResult: { passed: true }, clubThen: null } }, state, then); return; }
                      const played = playIntl({ nat: rv.intl.nat, ovr: coach.ovr });
                      const event = rv.intl.kind === 'wjc' ? 'World Juniors' : 'World Championship';
                      const medal = played.medal ? { year: rv.year, name: `${event} ${played.medal}`, league: 'INTL' } : null;
                      save({ ...coach, reputation: Math.min(1000, coach.reputation + played.rep), awards: medal ? [...(coach.awards || []), medal] : coach.awards, intl: [...(coach.intl || []), { year: rv.year, kind: rv.intl.kind, nat: rv.intl.nat, medal: played.medal }], review: { ...rv, intlResult: played } });
                    }} />
        );
    } else
    body = <Review coach={coach} yearLabel={yearLabel} outgrown={outgrown(coach.review.league, coach.reputation)} wanted={!!leagueToWin({ ...player, coach })}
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

  // The player career's screens sit a little lower than the card beside them
  // (game-panel mt-2), so the coach's do too. The send-off has the whole page.
  return coach.phase === 'retired' ? body : <div className="mt-2">{body}</div>;
}
