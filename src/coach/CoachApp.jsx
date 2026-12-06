import { useAppContext } from '../AppContext';
import { LEAGUE_CONFIG, getOpponentPool, getPlayoffRounds, getPrimaryRival, nationalities } from '../data/teams';
import { getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { clubKey } from '../utils/clubs';
import { advanceFrontOffices, ensureFrontOffices } from '../utils/frontOffice';
import { clubRecord, placeIn, projectedTable } from '../utils/leagueState';
import { closeSeason } from '../utils/leagueYear';
import { advancePeers } from '../utils/peers';
import { runProRel } from '../utils/proRel';
import { formatMoney, formatMoney3 as money, ordinal } from '../utils/format';
import { CHOICE_ROW, TAG_AMBER, TAG_GREEN, TAG_RED, TITLE_MD, TITLE_SM, kickerClass } from '../utils/ui';
import { ARCHETYPES, ATTRS, CAMP_CARDS, DECIDERS, EVENTS, FILM_CALL, GRIPES, MOMENTS, OFFER_TRAITS, PERKS, PREP_CALL, SYSTEMS } from './data';
import {
  MINIGAME_ATTR, attrsOf, drawCamps, raiseAttrs, startingAttrs, applyEffects, castOf, coachBonus, coachOfYear, drawCards, drawMoment, drawExtraEvent, drawLateEvent, driftTrust, fillText, gripeFor, jobOffers, leaguesFor,
  momentOdds, namesOf, newSeason, ownerTarget, playDecider, playSegment, playSeries, playoffStart, resolveOption, reviewSeason, rosterStrength,
  salaryFor, standings, startingBars, storiesAfter, summerOwner, targetFor
} from './engine';
import { makeRoster, summerRoster } from './roster';
import { DRAFT_LEAGUES, combineProspects, draftPick } from './draft';
import { fileCoachingCareer } from './legacy';
import CoachRetirement from './CoachRetirement';
import { CoachMinigame } from './Minigames';
import { GAME_TITLES } from './minigameLogic';
import { addGains, gainsText, perkChips, systemChips, targetChips } from './labels';
import { OfferCard, OfferGrid, PickCard, PickGrid, PlayoffPath, ScreenHead, SeriesHeader, StandingsTable, TrophyPanel } from './Cards';

// THE COACHING CAREER, ONE SCREEN.
//
// Everything lives on player.coach, including where he is in the year
// (phase) and the season in progress, so the career save carries it and a
// reload puts him back on the same step. The year runs:
//   archetype (once) → offers → preseason → season → playoffs → review
// and from the review back to the preseason, or to the offers if he's fired,
// out of contract or wanted by a bigger league. Retiring opens 'retired'.
// The card beside it is CoachDashboard.

const byId = (list, id) => list.find(x => x.id === id);
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const deal = (list, n) => [...list].sort(() => Math.random() - 0.5).slice(0, n).map(x => x.id);
const yearLabel = (y) => `${y}/${String(y + 1).slice(2)}`;
const clubsOf = (state, league) => getOpponentPool(league).map(t => ({ id: t.id, ...clubRecord(state, t.id, league) }));
const leagueName = (lg) => LEAGUE_CONFIG[lg]?.name || lg;
const BARS = [['room', 'Dressing Room'], ['owner', 'Owner'], ['press', 'Press & Fans']];
const GAME = { 7: 'Game Seven', 5: 'Game Five', 3: 'Game Three' };
const TRAIT_TONE = { good: 'text-[#22E748]', bad: 'text-[#ef4444]', mixed: 'text-[#F59E0B]' };

const PRIMARY = 'btn-primary px-6 py-3 rounded-xl text-sm sm:text-base cursor-pointer';
const SECONDARY = 'btn-secondary px-5 py-2.5 rounded-lg text-sm cursor-pointer';

// ── The world ───────────────────────────────────────────────────────────────

function offersFor(coach, state, { resign = false } = {}) {
  const clubsByLeague = Object.fromEntries(leaguesFor(coach.reputation).map(lg => [lg, clubsOf(state, lg)]));
  const offers = jobOffers({ reputation: coach.reputation, ovr: coach.ovr, clubsByLeague, exclude: coach.job?.team });
  if (resign) {
    const trait = byId(OFFER_TRAITS, coach.job.trait);
    const salary = Math.round(salaryFor(coach.job.league, coach.ovr) * (trait?.pay || 1) / 5000) * 5000;
    offers.unshift({ team: coach.job.team, league: coach.job.league, years: coach.owner >= 70 ? 3 : 2, salary, trait: coach.job.trait, resign: true });
  }
  return offers;
}

// The roster: drawn at the club's strength the first summer, a year on after
// that, with the men who asked out gone and any kid he drafted arriving.
function rosterForSeason(coach, team, league, strength, year) {
  const key = `${league}:${team}`;
  if (coach.menClub !== key || !coach.men?.length) {
    const r = makeRoster({ league, strength });
    return { men: r.men, menSeed: r.seed, menClub: key, prospects: [], left: [], leftUnhappy: [] };
  }
  const r = summerRoster({ men: coach.men, seed: coach.menSeed, league, strength, prospects: coach.prospects || [], year });
  const draftee = r.arrivals.find(a => (coach.prospects || []).some(p => p.backed && p.man.id === a.id));
  return { men: r.men, menSeed: r.seed, menClub: key, prospects: r.prospects, left: r.left, leftUnhappy: r.leftUnhappy, draftee };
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

// A club that drafts sends him to the combine before his season starts.
function toNextSeason(coach, state) {
  const year = coach.since + coach.seasons;
  if (!DRAFT_LEAGUES.includes(coach.job.league) || coach.combineYear === year) return startSeason(coach, state);
  const share = pickShareOf(coach, state);
  const size = clubsOf(state, coach.job.league).length;
  return { ...coach, phase: 'combine', combineYear: year, combine: { year, pick: Math.max(1, Math.round(1 + share * (size - 1))), prospects: combineProspects({ league: coach.job.league, pickShare: share, year, scouting: attrsOf(coach).sco }), result: null } };
}

function startSeason(coach, state) {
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
  const { left, leftUnhappy, draftee, ...room } = rosterForSeason(coach, team, league, me.p, year);
  // His club is as strong as its players, and the owner's projection knows it.
  const rs = rosterStrength(room.men, league);
  const key = league === 'NHL' ? team : clubKey(team, league);
  const known = { ...state, [key]: { ...me, p: rs.p } };
  const projected = ownerTarget({ projected: placeIn(projectedTable(known, clubs, league), team) || Math.ceil(clubs.length / 2), lastDelta, shift, ovr: coach.ovr, size: clubs.length });
  // A man who asked out of the room is a story the next time they meet.
  const gone = leftUnhappy?.[0];
  const stories = { ...(coach.stories || {}) };
  if (gone) stories.departed = { id: gone.id, name: gone.name, year: year - 1 };
  if (draftee) stories.draftee = { id: draftee.id, name: draftee.name, year: year - 1 };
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
      year, team, league, size: clubs.length, projected, target: projected, expectation: null, step: 1,
      perkChoices: deal(PERKS, 3), campChoices: drawCamps(3), systemChoices: deal(SYSTEMS, 3), perk: null, camp: null, system: null,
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

// ── Pieces ──────────────────────────────────────────────────────────────────

const LADDER_RANK = { ECHL: 1, USHL: 1, SPHL: 1, ICEHL: 1, OHL: 2, WHL: 2, QMJHL: 2, DEL: 2, SWISS: 2, AHL: 3, SHL: 3, LIIGA: 3, NCAA: 3, NHL: 4 };

/** How hard a minigame is: the moment's stakes, eased by a Bench Boss and the bench perks. */
const gameDifficulty = (base, coach) => Math.max(0, Math.min(1, base - momentOdds(coach)));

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
              : 'border-[rgba(255,255,255,0.08)] bg-[#0a0d0a]'}`}>
          <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] ${i === on ? 'text-[#F59E0B]' : 'text-slate-500'}`}>{when}</p>
          <p className={`mt-1 text-[10px] sm:text-sm font-black sports-font uppercase leading-tight ${i === on ? 'text-white' : 'text-slate-400'}`}>{what}</p>
        </li>
      ))}
    </ol>
  );
}
const PRESEASON_STEPS = [['Step 1', 'The Target'], ['Step 2', 'A Perk'], ['Step 3', 'Summer Camp'], ['Step 4', 'A System']];
const SEASON_STEPS = [['October', 'Opening'], ['January', 'Deadline'], ['March', 'Stretch Run'], ['April', 'Playoffs']];

function Choices({ items, onPick }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((it, i) => (
        <button key={it.key ?? i} data-play onClick={() => onPick(it, i)} className={CHOICE_ROW}>
          <span className="flex items-start justify-between gap-3">
            <span className="font-black text-white">{it.title}</span>
            {it.tag}
          </span>
          {it.line && <span className="mt-1 text-sm text-slate-400">{it.line}</span>}
        </button>
      ))}
    </div>
  );
}

function Effects({ diff }) {
  const tags = BARS.filter(([k]) => diff[k]).map(([k, label]) => (
    <span key={k} className={diff[k] > 0 ? TAG_GREEN : TAG_RED}>{label} {diff[k] > 0 ? '+' : ''}{diff[k]}</span>
  ));
  if (diff.edge) tags.push(<span key="edge" className={diff.edge > 0 ? TAG_GREEN : TAG_RED}>Team Form {diff.edge > 0 ? 'Up' : 'Down'}</span>);
  if (diff.gains && gainsText(diff.gains)) tags.push(<span key="gains" className={TAG_GREEN}>{gainsText(diff.gains)}</span>);
  for (const t of diff.trust || []) {
    tags.push(<span key={t.id} className={t.d > 0 ? TAG_GREEN : TAG_RED}>{t.name} {t.d > 0 ? '+' : ''}{t.d}</span>);
  }
  return tags.length ? <div className="flex flex-wrap gap-2">{tags}</div> : null;
}

// ── The screen ──────────────────────────────────────────────────────────────

export default function CoachApp() {
  const { player, setPlayer, handleNewGame } = useAppContext();
  if (!player?.coach) {
    return (
      <div className="game-panel p-6 text-center max-w-2xl w-full mx-auto">
        <button onClick={handleNewGame} className={SECONDARY}>Start a new career</button>
      </div>
    );
  }
  // A coach saved before the coaching year existed starts at the top of it.
  const coach = { room: 55, owner: 60, press: 50, phase: 'archetype', offers: [], seen: {}, awards: [], ...player.coach };
  const state = player.leagueState;
  const s = coach.season;
  const names = namesOf(coach.men, s?.cast);
  const fill = (t) => fillText(t, names);
  const save = (next, extra = {}) => setPlayer(p => ({ ...p, ...extra, coach: next }));
  const saveSeason = (patch, base = coach) => save({ ...base, season: { ...base.season, ...patch } });

  const takeJob = (offer) => {
    const kept = offer.resign && coach.job;
    const job = { team: offer.team, league: offer.league, years: offer.years, salary: offer.salary, trait: offer.trait, seasons: kept ? coach.job.seasons : 0 };
    const fresh = kept ? {} : startingBars(offer.trait, coach.archetype, offer.league);
    save(toNextSeason({ ...coach, ...fresh, job }, state), { team: offer.team, league: offer.league });
  };

  const finishSeason = (base, { roundsWon = 0, champion = false, firedMidSeason = false } = {}) => {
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
      repScale: byId(OFFER_TRAITS, base.job.trait)?.repScale || 1, madePlayoffs: !!ss.playoffs
    });
    const fired = r.fired || firedMidSeason;
    const award = firedMidSeason ? null : coachOfYear({ delta: r.delta, champion, league: ss.league });
    const job = { ...base.job, years: base.job.years - 1, seasons: base.job.seasons + 1 };
    const finalRound = ss.playoffs?.rounds.at(-1)?.name;
    const outIn = ss.playoffs && !champion ? ss.playoffs.rounds[ss.playoffs.round]?.name : null;
    const gamesLeft = ss.sim.games - (mine.w + mine.l + mine.otl);
    const next = {
      ...base, ovr: r.ovr, attrs: r.attrs, reputation: r.reputation, owner: r.owner, press: r.press, job,
      seasons: base.seasons + 1, phase: 'review', season: null,
      awards: award ? [...(base.awards || []), { year: ss.year, name: award, league: ss.league }] : (base.awards || []),
      history: [...(base.history || []), {
        year: ss.year, team: ss.team, league: ss.league, place, size: ss.size, target: ss.target, roundsWon, champion,
        ovr: r.ovr, w: mine.w, l: mine.l, otl: mine.otl, fired, firedMidSeason, award, playoffs: !!ss.playoffs,
        cup: champion && finalRound ? finalRound.replace(/ Final$/, '') : undefined
      }],
      review: {
        ...r, fired, firedMidSeason, gamesLeft, award, year: ss.year, team: ss.team, league: ss.league, place, size: ss.size,
        target: ss.target, champion, finalRound, outIn, madePlayoffs: !!ss.playoffs, salary: job.salary,
        // Coach OVR over the whole season, minigames included.
        ovrSeason: r.ovr - (ss.ovrStart ?? base.ovr), mgGains: ss.mgGains || {}, camp: ss.camp
      }
    };
    // The whole world plays its season, as it does in the player career:
    // every league's table and playoffs, the NHL draft, the front offices,
    // promotion and relegation, and his old draft class a year on.
    const world = closeSeason({ state, history: player.leagueHistory, office: player.frontOffice, capSheets: player.capSheets, year: ss.year, mine: { league: ss.league, team: ss.team, standing: place }, player: null });
    let leagueHistory = world.history;
    const rec = leagueHistory.seasons?.[ss.year]?.[ss.league];
    if (champion && rec) leagueHistory = { ...leagueHistory, seasons: { ...leagueHistory.seasons, [ss.year]: { ...leagueHistory.seasons[ss.year], [ss.league]: { ...rec, champion: ss.team } } } };
    const fo = advanceFrontOffices(ensureFrontOffices(world.office, world.state, ss.year + 1), world.state, ss.year + 1);
    const pr = runProRel({ summer: ss.year + 1, leagueState: world.state, moves: player.clubMoves, me: { team: ss.team, league: ss.league, standing: place, title: champion } });
    const peers = Array.isArray(player.peers) ? advancePeers(player.peers) : player.peers;
    const club = getFullTeamName(ss.team, ss.league);
    const news = [
      ...fo.changes.filter(ch => ss.league === 'NHL' && ch.teamId === ss.team)
        .map(ch => `${ch.fired ? 'The owner fired the general manager' : 'The general manager stepped down'}, ${ch.out}. ${ch.in} takes over.`),
      ...(pr.mine ? [`The ${club} ${pr.mine.dir === 'up' ? 'won promotion to' : 'were relegated to'} ${leagueName(pr.mine.to)}.`] : []),
      ...pr.news.slice(0, 2),
      ...(peers || []).filter(x => x.justRetired).slice(0, 2).map(x => `${x.name}, from your draft year, has retired.`)
    ];
    next.review.news = news;
    if (pr.mine) next.job = { ...next.job, league: pr.mine.to };
    // He's paid for the year, and a year older at the end of it.
    save(next, {
      leagueState: world.state, leagueHistory, frontOffice: fo.office, capSheets: world.capSheets, clubMoves: pr.moves, peers,
      ...(pr.mine ? { league: pr.mine.to } : {}),
      age: (player.age || 30) + 1,
      stats: { ...player.stats, earnings: (player.stats?.earnings || 0) + job.salary, careerEarnings: (player.stats?.careerEarnings || player.stats?.earnings || 0) + job.salary }
    });
  };

  let body;

  if (coach.phase === 'archetype') {
    body = (
      <Panel title="What Kind of Coach Are You?">
        <p className="text-slate-400 -mt-2">You pick this once, and it stays with you for the whole coaching career.</p>
        <PickGrid>
          {ARCHETYPES.map(a => (
            <PickCard key={a.id} title={a.name} flavor={a.flavor} perks={a.perks} flaws={a.flaws} lines
                      onPick={() => save({ ...coach, archetype: a.id, attrs: startingAttrs(a.id), ovr: 50, phase: 'offers', offers: offersFor({ ...coach, archetype: a.id }, state) })} />
          ))}
        </PickGrid>
      </Panel>
    );
  } else if (coach.phase === 'offers') {
    const here = coach.job && getFullTeamName(coach.job.team, coach.job.league);
    const fired = !!coach.review?.fired;
    const contractUp = coach.job && !fired && coach.job.years <= 0;
    const canStay = coach.job && !fired && coach.job.years > 0;
    const extension = coach.offers.find(o => o.resign);
    const line = !coach.job ? 'These clubs want you as their head coach. Pick where you start.'
      : fired ? `The ${here} let you go. These clubs still want to talk.`
        : contractUp && extension ? `Your contract with the ${here} is up, and they want you back. Other clubs have called too.`
          : contractUp ? `Your contract with the ${here} is up, and they didn't offer you a new deal. You're on the open market.`
            : `You have ${coach.job.years} ${coach.job.years === 1 ? 'year' : 'years'} left with the ${here}. Bigger clubs have started calling.`;
    const rankOf = (lg) => LADDER_RANK[lg] || 1;
    body = (
      <section className="game-panel p-6 sm:p-10">
        <ScreenHead kicker={fired ? 'Fired' : null} kickerTone="red" title={contractUp ? 'Your Next Contract' : 'Job Offers'} line={line} />
        <OfferGrid>
          {canStay && (
            <OfferCard team={coach.job.team} league={coach.job.league} tag="Your club" money={money(coach.job.salary)}
                       term={`${coach.job.years} ${coach.job.years === 1 ? 'year' : 'years'} left`}
                       rows={[{ label: 'Role', value: 'Head coach' }, { label: 'Owner', value: coach.owner >= 60 ? 'Happy with you' : coach.owner >= 40 ? 'Watching closely' : 'Losing patience', tone: coach.owner >= 40 ? 'text-white' : 'text-[#ef4444]' }]}
                       perks={byId(OFFER_TRAITS, coach.job.trait)?.perks} flaws={byId(OFFER_TRAITS, coach.job.trait)?.flaws}
                       cta="STAY" onTake={() => save(toNextSeason(coach, state))} />
          )}
          {coach.offers.map(o => {
            const clubs = clubsOf(state, o.league);
            const projected = placeIn(projectedTable(state, clubs, o.league), o.team);
            const trait = byId(OFFER_TRAITS, o.trait);
            const stepUp = coach.job && !o.resign && rankOf(o.league) > rankOf(coach.job.league);
            return (
              <OfferCard key={`${o.league}:${o.team}`} team={o.team} league={o.league}
                         tag={o.resign ? 'Extension' : stepUp ? 'A step up' : null} tagTone={o.resign ? 'text-[#22E748]' : 'text-[#60a5fa]'}
                         money={money(o.salary)} term={`${o.years}-year contract`}
                         rows={[
                           { label: 'Role', value: 'Head coach' },
                           { label: 'Projected finish', value: `#${projected} of ${clubs.length}` },
                           ...(trait ? [{ label: 'Situation', value: trait.name, tone: TRAIT_TONE[trait.kind] }] : [])
                         ]}
                         perks={trait?.perks} flaws={trait?.flaws}
                         cta={o.resign ? 'SIGN EXTENSION' : 'TAKE THE JOB'} onTake={() => takeJob(o)} attrs={{ 'data-level': o.league }} />
            );
          })}
        </OfferGrid>
      </section>
    );
  } else if (coach.phase === 'preseason') {
    const club = getFullTeamName(s.team, s.league);
    const head = (
      <>
        <Tracker steps={PRESEASON_STEPS} on={s.step - 1} />
        {s.step === 1 && !!s.left?.length && <p className="text-sm text-slate-400">Gone since last season: {s.left.join(', ')}.</p>}
      </>
    );
    if (s.step === 1) {
      const promise = targetFor(s.projected, 'promise', s.size);
      const patience = targetFor(s.projected, 'patience', s.size);
      const choose = (expectation, owner, help) => {
        const next = applyEffects(coach, { owner });
        saveSeason({ expectation, target: targetFor(s.projected, expectation, s.size), help: s.help + help, step: 2 }, next);
      };
      body = (
        <Panel kicker={`${yearLabel(s.year)} Preseason`} title="The Owner's Target">
          {head}
          <p className="text-slate-300">The owner of the {club} expects a {ordinal(s.projected)}-place finish out of {s.size}.</p>
          <PickGrid>
            <PickCard label="Fair" tone="green" title={`Accept ${ordinal(s.projected)}`} flavor="A fair target. You'll be judged on what the roster should do."
                      onPick={() => choose('accept', 0, 0)} />
            {promise < s.projected && <PickCard label="Risky" tone="amber" title={`Promise ${ordinal(promise)}`} flavor="You tell him this team is better than he thinks, and the GM finds you a veteran."
                      {...targetChips('promise', s.projected - promise, s.league === 'NHL')}
                      onPick={() => choose('promise', 8, 0.015)} />}
            {patience > s.projected && <PickCard label="Safe" tone="blue" title="Ask for Patience" flavor="You tell him it's a longer job than he thinks."
                      {...targetChips('patience', patience - s.projected)}
                      onPick={() => choose('patience', -8, 0)} />}
          </PickGrid>
        </Panel>
      );
    } else if (s.step === 2) {
      body = (
        <Panel kicker={`${yearLabel(s.year)} Preseason`} title="Pick a Perk">
          {head}
          <PickGrid>
            {s.perkChoices.map(id => byId(PERKS, id)).map(p => {
              const { label, tone, perks } = perkChips(p);
              return (
                <PickCard key={p.id} label={label} tone={tone} title={p.name} flavor={p.line} perks={perks}
                          onPick={() => saveSeason({ perk: p.id, step: 3 }, applyEffects(coach, { room: p.room, owner: p.owner, press: p.press }))} />
              );
            })}
          </PickGrid>
        </Panel>
      );
    } else if (s.step === 3) {
      // The summer camp: three cards, each raising an attribute or two, as
      // the player career's preseason raises a player's.
      const RARITY_TONE = { Common: 'green', Rare: 'blue', Epic: 'amber' };
      const camps = (s.campChoices || drawCamps(3)).map(id => byId(CAMP_CARDS, id)).filter(Boolean);
      body = (
        <Panel kicker={`${yearLabel(s.year)} Preseason`} title="Summer Camp">
          {head}
          <PickGrid>
            {camps.map(c => (
              <PickCard key={c.id} label={c.rarity} tone={RARITY_TONE[c.rarity]} title={c.name} flavor={c.line}
                        pills={ATTRS.filter(a => c.boost[a.id]).map(a => ({ text: `+${c.boost[a.id]} ${a.code}`, color: a.color }))}
                        onPick={() => {
                          const up = raiseAttrs(coach, c.boost);
                          saveSeason({ camp: c.id, step: 4 }, { ...coach, ...up });
                        }} />
            ))}
          </PickGrid>
        </Panel>
      );
    } else {
      body = (
        <Panel kicker={`${yearLabel(s.year)} Preseason`} title="Pick a System">
          {head}
          <PickGrid>
            {s.systemChoices.map(id => byId(SYSTEMS, id)).map(sys => {
              const { label, tone, perks, flaws, note } = systemChips(sys, s.ratings, coach.archetype);
              return (
                <PickCard key={sys.id} label={label} tone={tone} title={sys.name} flavor={note ? `${sys.line} ${note}` : sys.line} perks={perks} flaws={flaws}
                          onPick={() => {
                            const next = applyEffects(coach, { room: sys.room });
                            const clubs = clubsOf(state, s.league);
                            save({ ...next, phase: 'season', season: { ...next.season, system: sys.id, sim: newSeason({ clubs, team: s.team, games: LEAGUE_CONFIG[s.league]?.games || 60 }) } });
                          }} />
              );
            })}
          </PickGrid>
        </Panel>
      );
    }
  } else if (coach.phase === 'season') {
    const spots = Math.min(LEAGUE_CONFIG[s.league]?.playoffSpots || 8, s.size);
    // A stretch has its call, and sometimes a second one after it.
    const card = (s.sub && s.extras?.[s.card]) || s.cards[s.card];
    const def = card.kind === 'gripe' ? { id: card.reason, ...GRIPES[card.reason] } : card.kind === 'film' ? FILM_CALL : byId(card.kind === 'event' ? EVENTS : MOMENTS, card.id);
    const cast = card.kind === 'gripe' ? { ...s.cast, who: card.id } : s.cast;
    const rivalName = !s.sub && card.rival && getFullTeamName(card.rival, s.league);
    const storyRec = def.story && coach.stories?.[def.story];
    const fillCard = (t) => fillText(t, namesOf(coach.men, cast, storyRec));
    const kicker = rivalName ? `${yearLabel(s.year)} · Rivalry Night vs the ${rivalName}` : yearLabel(s.year);
    // Settles a call, made by picking an option or by playing a minigame.
    const settle = (label, res, game = false) => {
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
      saveSeason({ called, mgGains: addGains(s.mgGains, gains), view: 'result', result: { label, text: fillCard(res.text), success: res.success, diff: { ...diffOf(coach, next), gains } } }, next);
    };
    if (s.view === 'card' && def.game) {
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          <Tracker steps={SEASON_STEPS} on={s.card} />
          <CoachMinigame key={`${s.year}-${s.card}-${s.sub}`} kind={def.game} blurb={def.text} stakes={rivalName ? 'Rivalry night' : 'Regular season'}
                         difficulty={gameDifficulty(rivalName ? 0.45 : 0.3, coach)}
                         onComplete={(won) => {
                           const g = won ? def.gameWin : def.gameLose;
                           settle(`${GAME_TITLES[def.game]}: ${won ? 'won' : 'lost'}`, { success: won, effects: { edge: g.edge || 0, room: g.room || 0, press: g.press || 0 }, text: g.text }, true);
                         }} />
        </section>
      );
    } else if (s.view === 'card') {
      body = (
        <Panel kicker={kicker} kickerTone={rivalName ? 'amber' : 'neutral'} title={fillCard(def.title)}>
          <Tracker steps={SEASON_STEPS} on={s.card} />
          <p className="text-slate-300">{fillCard(def.text)}</p>
          <Choices
            items={def.options.map((o, i) => ({ key: i, title: fillCard(o.label), tag: o.odds !== undefined ? <span className={TAG_AMBER}>Risky</span> : null, o }))}
            onPick={({ o }) => settle(fillCard(o.label), resolveOption(o, card.kind === 'moment' ? momentOdds(coach) : 0))}
          />
        </Panel>
      );
    } else if (s.view === 'result') {
      const second = !s.sub && s.extras?.[s.card];
      const playNext = () => {
        // A stretch of games: each man takes a view of his minutes, his role
        // and his coach, and plays the way he feels.
        const men = driftTrust(coach.men, { system: s.system, archetype: coach.archetype, mot: attrsOf(coach).mot });
        const ratings = rosterStrength(men, s.league);
        const live = men.filter(m => !m.gone);
        const trust = live.reduce((a, m) => a + (m.trust ?? 50), 0) / (live.length || 1);
        const room = Math.round(Math.min(100, Math.max(0, coach.room + (trust - 50) * 0.1)));
        const sim = playSegment(s.sim, ratings.p + coachBonus(coach));
        // At the deadline the owner looks at the table.
        let owner = coach.owner;
        if (sim.segment === 2) {
          const gap = placeIn(standings(sim), s.team) - s.target;
          owner = Math.max(0, Math.min(100, owner + (gap > 4 ? -8 : gap > 2 ? -4 : gap < -2 ? 4 : 0)));
        }
        save({ ...coach, men, room, owner, season: { ...s, base: ratings.p, ratings, sub: 0, view: 'table', sim } });
      };
      body = (
        <Panel kicker={kicker} title={fillCard(def.title)}>
          <Tracker steps={SEASON_STEPS} on={s.card} />
          <p className="text-slate-400 text-sm">{s.result.label}</p>
          <p className="text-white">{s.result.text}</p>
          <Effects diff={s.result.diff} />
          {second
            ? <button data-play className={`${PRIMARY} self-start`} onClick={() => saveSeason({ sub: 1, view: 'card', result: null })}>Next Call</button>
            : <button data-play className={`${PRIMARY} self-start`} onClick={playNext}>Play the Next Stretch</button>}
        </Panel>
      );
    } else {
      const table = standings(s.sim);
      const me = table.find(r => r.id === s.team);
      const done = s.sim.segment >= 3;
      const played = me.w + me.l + me.otl;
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
        save({ ...coach, seen, season: { ...s, cards, extras, card, sub: 0, view: 'card', result: null } });
      };
      const firedNow = s.sim.segment === 2 && coach.owner < 20 && me.place > s.target + 3 && (coach.job.seasons >= 1 || coach.owner < 12);
      const toPlayoffs = () => {
        const qualified = table.slice(0, spots).map(r => r.id);
        const rounds = getPlayoffRounds(s.league).map(r => ({ name: r.name, bestOf: r.gamesPerMatchup || 7, teams: r.teams }));
        const start = playoffStart(me.place, qualified.length, rounds);
        const po = { rounds, round: start.round, start: start.round, path: [], bye: start.bye, opponentSeed: start.opponentSeed, seed: me.place, qualified, beaten: [], view: 'prep', moment: drawMoment(Math.random, [byId(MOMENTS, s.cards[1].id).game, PREP_CALL.game]), decider: pick(DECIDERS).id, result: null, series: null, roundsWon: 0 };
        po.opponent = pickOpponent(po, s.sim.strengths, s.team);
        save({ ...coach, phase: 'playoffs', season: { ...s, playoffs: po } });
      };
      body = (
        <Panel kicker={yearLabel(s.year)} title={firedNow ? 'The Owner Wants a Word' : done ? 'Final Standings' : `After ${played} Games`}>
          <Tracker steps={SEASON_STEPS} on={done ? 3 : s.card} />
          <p className="text-slate-300">
            {ordinal(me.place)} of {s.size}, {me.w}-{me.l}-{me.otl}. The target is {ordinal(s.target)}, and the top {spots} make the playoffs.
          </p>
          {firedNow && <p className="text-[#ef4444] font-black">The owner has seen enough. You're out, with {s.sim.games - played} games left.</p>}
          {!firedNow && !done && coach.owner < 30 && <p className="text-[#F59E0B] font-black">The owner is losing patience.</p>}
          <StandingsTable rows={table} team={s.team} league={s.league} spots={spots} />
          {firedNow && <button data-play className={`${PRIMARY} self-start`} onClick={() => finishSeason(coach, { firedMidSeason: true })}>Season Review</button>}
          {!firedNow && !done && <button data-play className={`${PRIMARY} self-start`} onClick={nextCard}>Continue</button>}
          {done && me.place <= spots && <button data-play className={`${PRIMARY} self-start`} onClick={toPlayoffs}>Start the Playoffs</button>}
          {done && me.place > spots && <button data-play className={`${PRIMARY} self-start`} onClick={() => finishSeason(coach)}>Season Review</button>}
        </Panel>
      );
    }
  } else if (coach.phase === 'playoffs') {
    const po = s.playoffs;
    const round = po.rounds[po.round];
    const last = po.round === po.rounds.length - 1;
    const theirs = s.sim.strengths[po.opponent];
    // What scouting the first opponent was worth, for that series.
    const mine = (extra = 0) => s.base + coachBonus(coach, { playoffs: true }) + (po.prep || 0) + extra;
    const savePo = (patch, base = coach) => save({ ...base, season: { ...base.season, playoffs: { ...po, ...patch } } });
    const cupName = getPlayoffTitles(s.league).cupName;
    // The spring so far: rounds he skipped with a bye, the series he's played,
    // and this one once it's over.
    const done = po.view === 'series' ? [{ round: po.round, opponent: po.opponent, won: po.series.won, score: `${po.series.wins}-${po.series.losses}` }] : [];
    const path = [...Array.from({ length: po.start || 0 }, (_, i) => ({ round: i, bye: true, won: true })), ...(po.path || []), ...done];
    const header = (status, tone, series) => (
      <>
        <SeriesHeader league={s.league} roundName={round.name} last={last} team={s.team} opponent={po.opponent}
                      wins={series?.wins || 0} losses={series?.losses || 0} bestOf={round.bestOf} status={status} statusTone={tone} games={series?.games} />
        <PlayoffPath league={s.league} rounds={po.rounds} path={path} current={po.round} />
      </>
    );
    const difficulty = gameDifficulty(0.5 + 0.4 * (po.round / Math.max(1, po.rounds.length - 1)), coach);
    if (po.view === 'prep') {
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          {header(round.bestOf > 1 ? 'Series' : 'One game')}
          <CoachMinigame key={`prep-${s.year}`} kind={PREP_CALL.game} title={PREP_CALL.gameTitle} blurb={PREP_CALL.blurb} reward="Scouting" stakes={round.name} difficulty={difficulty}
                         onComplete={(won) => {
                           const gains = won ? { [MINIGAME_ATTR.prep]: 1 } : {};
                           const after = { ...coach, ...raiseAttrs(coach, gains) };
                           savePo({ view: 'card', prep: won ? 0.02 : -0.01, prepText: (won ? PREP_CALL.gameWin : PREP_CALL.gameLose).text, prepWon: won },
                                  { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                         }} />
        </section>
      );
    } else if (po.view === 'card' && byId(MOMENTS, po.moment).game) {
      const moment = byId(MOMENTS, po.moment);
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          {header(round.bestOf > 1 ? 'Series' : 'One game')}
          {po.prepText && po.round === po.start && <p className={`text-sm text-center ${po.prepWon ? 'text-[#22E748]' : 'text-slate-400'}`}>{po.prepText}</p>}
          <CoachMinigame key={`po-${s.year}-${po.round}`} kind={moment.game} blurb={moment.text} stakes={round.name} difficulty={difficulty}
                         onComplete={(won) => {
                           const g = won ? moment.gameWin : moment.gameLose;
                           const gains = won ? { [MINIGAME_ATTR[moment.game]]: 1 } : {};
                           const series = playSeries({ mine: mine(g.edge * 0.015), theirs, bestOf: round.bestOf, decider: true, first: won ? 'W' : 'L' });
                           const after = { ...coach, ...raiseAttrs(coach, gains) };
                           savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: `${GAME_TITLES[moment.game]}: ${won ? 'won' : 'lost'}`, text: g.text, success: won }, series },
                                  { ...after, season: { ...after.season, mgGains: addGains(s.mgGains, gains) } });
                         }} />
        </section>
      );
    } else if (po.view === 'card') {
      const moment = byId(MOMENTS, po.moment);
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          {header(round.bestOf > 1 ? 'Series' : 'One game')}
          {po.bye && po.round === po.start && po.start > 0 && <p className="text-sm text-slate-400 text-center">Your {ordinal(po.seed)}-place finish earned a bye through the {po.rounds[0].name}.</p>}
          {po.prepText && po.round === po.start && <p className={`text-sm text-center ${po.prepWon ? 'text-[#22E748]' : 'text-slate-400'}`}>{po.prepText}</p>}
          <div>
            <h3 className={TITLE_SM}>{fill(moment.title)}</h3>
            <p className="text-slate-300 mt-2">{fill(moment.text)}</p>
          </div>
          <Choices
            items={moment.options.map((o, i) => ({ key: i, title: fill(o.label), tag: <span className={TAG_AMBER}>Risky</span>, o }))}
            onPick={({ o }) => {
              const res = resolveOption(o, momentOdds(coach));
              const series = playSeries({ mine: mine(res.effects.edge * 0.015), theirs, bestOf: round.bestOf, decider: true, first: res.success ? 'W' : 'L' });
              savePo({ view: series.decider ? 'decider' : 'series', result: { game: 1, label: fill(o.label), text: fill(res.text), success: res.success }, series });
            }}
          />
        </section>
      );
    } else if (po.view === 'decider') {
      const game = GAME[round.bestOf] || 'The Deciding Game';
      const d = byId(DECIDERS, po.decider) || DECIDERS[0];
      const fillGame = (t) => fill(t).replace('{game}', game);
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          {header(`Tied · ${game}`, 'text-[#F59E0B]', po.series)}
          <p className="text-slate-400 text-sm">Game {po.result.game || 1}: {po.result.text}</p>
          <div>
            <h3 className={TITLE_SM}>{fillGame(d.title)}</h3>
            <p className="text-slate-300 mt-2">{fillGame(d.text)}</p>
          </div>
          <Choices
            items={d.options.map((o, i) => ({ key: i, title: fillGame(o.label), tag: <span className={TAG_AMBER}>Risky</span>, o }))}
            onPick={({ o }) => {
              const res = resolveOption(o, momentOdds(coach));
              const won = playDecider({ mine: mine(), theirs, success: res.success });
              const { wins, losses, games = [] } = po.series;
              savePo({
                view: 'series',
                result: { game: games.length + 1, label: fillGame(o.label), text: fill(res.text) },
                series: { won, wins: wins + (won ? 1 : 0), losses: losses + (won ? 0 : 1), games: [...games, won ? 'W' : 'L'], decided: true }
              });
            }}
          />
        </section>
      );
    } else {
      const { won, wins, losses } = po.series;
      const opp = getFullTeamName(po.opponent, s.league);
      const next = () => {
        const moved = { ...po, prep: 0, round: po.round + 1, path: path.filter(p => !p.bye), beaten: [...po.beaten, po.opponent], view: 'card', moment: pick(MOMENTS).id, decider: pick(DECIDERS).id, result: null, series: null, roundsWon: po.roundsWon + 1 };
        moved.opponent = pickOpponent(moved, s.sim.strengths, s.team);
        save({ ...coach, season: { ...s, playoffs: moved } });
      };
      const score = won ? `You beat the ${opp} ${wins}-${losses}.` : `The ${opp} beat you ${losses}-${wins}.`;
      body = (
        <section className="game-panel p-5 sm:p-8 flex flex-col gap-5">
          {header(won ? 'Series won' : 'Series lost', won ? 'text-[#22E748]' : 'text-[#ef4444]', po.series)}
          <div className="text-center">
            <p className="text-slate-400 text-sm">{round.bestOf > 1 ? `Game ${po.result.game || 1} · ` : ''}{po.result.label}</p>
            <p className="text-white mt-1">{po.result.text}</p>
          </div>
          {last
            ? <TrophyPanel league={s.league} won={won} cupName={cupName} line={score} />
            : <p className={`text-center font-black ${won ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>{score}</p>}
          <div className="w-full max-w-xs mx-auto">
            {won && !last && <button data-play className={`${PRIMARY} w-full sports-font tracking-widest`} onClick={next}>NEXT ROUND</button>}
            {(!won || last) && (
              <button data-play className={`${won ? PRIMARY : SECONDARY} w-full sports-font tracking-widest`}
                      onClick={() => finishSeason(coach, { roundsWon: po.roundsWon + (won ? 1 : 0), champion: won && last })}>
                {won ? 'LIFT THE TROPHY' : 'SEASON REVIEW'}
              </button>
            )}
          </div>
        </section>
      );
    }
  } else if (coach.phase === 'combine') {
    const c = coach.combine;
    const club = getFullTeamName(coach.job.team, coach.job.league);
    const draft = coach.job.league === 'NHL' ? 'NHL Draft' : `${leagueName(coach.job.league)} Draft`;
    const CEILING_TONE = { 'Star potential': 'text-[#F59E0B]', 'Top-six potential': 'text-[#22E748]', 'A regular one day': 'text-[#60a5fa]' };
    if (!c.result) {
      body = (
        <section className="game-panel p-6 sm:p-10">
          <ScreenHead kicker={`${yearLabel(c.year)} · ${draft}`} title="The Combine"
                      line={`The ${club} pick ${ordinal(c.pick)}. The scouts have it down to three kids, and the GM wants to know which one you'd take.`} />
          <OfferGrid>
            {c.prospects.map((pr, i) => {
              const nat = (nationalities || []).find(n => n.id === pr.man.nat);
              return (
                <OfferCard key={i} team={coach.job.team} league={coach.job.league} name={pr.man.name}
                           sub={[pr.man.pos, nat?.name].filter(Boolean).join(' · ')}
                           crest={nat?.img ? <img src={nat.img} alt="" className="w-10 h-7 sm:w-12 sm:h-8 object-cover rounded-sm" /> : <span className="w-10 h-10" />}
                           tag={pr.ceiling} tagTone={CEILING_TONE[pr.ceiling] || 'text-slate-400'}
                           money={pr.man.ovr} moneyUnit="OVR TODAY" term={`Age ${pr.man.age}`}
                           rows={[{ label: 'Plays', value: pr.man.pos === 'G' ? 'Goaltender' : pr.man.archetype }, { label: 'Ceiling', value: pr.ceiling, tone: CEILING_TONE[pr.ceiling] || 'text-white' }]}
                           perks={(pr.perks || []).map(name => ({ name }))} flaws={(pr.flaws || []).map(name => ({ name }))}
                           cta="BACK HIM"
                           onTake={() => {
                             const d = draftPick({ prospects: c.prospects, backed: i, owner: coach.owner, league: coach.job.league, year: c.year });
                             save({ ...coach, prospects: [...(coach.prospects || []), d.entry], combine: { ...c, result: { backed: i, follows: d.follows, name: d.chosen.man.name, arrives: d.entry.arrives } } });
                           }} />
              );
            })}
          </OfferGrid>
        </section>
      );
    } else {
      const backed = c.prospects[c.result.backed].man.name;
      body = (
        <Panel kicker={`${yearLabel(c.year)} · ${draft}`} title={c.result.follows ? 'Your Pick' : 'The GM Went His Own Way'}>
          <p className="text-white">
            {c.result.follows
              ? `The ${club} took ${c.result.name} ${ordinal(c.pick)}, the kid you backed.`
              : `You backed ${backed}, but the GM took ${c.result.name} ${ordinal(c.pick)}.`}
          </p>
          <p className="text-slate-300">
            {c.result.arrives === c.year + 1 ? "He'll be in camp next season." : 'He has a couple of years to grow before he joins the club.'}
          </p>
          <button data-play className={`${PRIMARY} self-start`} onClick={() => save(startSeason({ ...coach, combine: null }, state))}>Start the Season</button>
        </Panel>
      );
    }
  } else if (coach.phase === 'review') {
    const r = coach.review;
    const club = getFullTeamName(r.team, r.league);
    const asked = `the ${ordinal(r.target)} the owner asked for`;
    const verdict = r.delta >= 3 ? `well ahead of ${asked}` : r.delta > 0 ? `ahead of ${asked}`
      : r.delta === 0 ? "right on the owner's target" : r.delta >= -2 ? `just short of ${asked}` : `well short of ${asked}`;
    const outgrown = !leaguesFor(coach.reputation).includes(r.league);
    const contractUp = coach.job.years <= 0;
    const toOffers = (opts) => save({ ...coach, phase: 'offers', offers: offersFor(coach, state, opts) });
    body = (
      <Panel kicker={`${yearLabel(r.year)} · ${club}`} title="Season Review">
        {r.firedMidSeason
          ? <p className="text-white">You were let go in {ordinal(r.place)} place, with {r.gamesLeft} games left and the owner asking for {ordinal(r.target)}.</p>
          : <p className="text-white">You finished {ordinal(r.place)} of {r.size}, {verdict}.</p>}
        {!r.firedMidSeason && (
          <p className="text-slate-300">
            {r.champion ? `Champions. You won the ${r.finalRound}.` : r.madePlayoffs ? `Out in the ${r.outIn}.` : 'No playoffs this year.'}
          </p>
        )}
        {r.award && <p className="text-[#F59E0B] font-black">You won the {r.award}.</p>}
        <div className="flex flex-wrap gap-2">
          <span className={(r.ovrSeason ?? r.ovrGain) > 0 ? TAG_GREEN : TAG_AMBER}>Coach OVR {(r.ovrSeason ?? r.ovrGain) > 0 ? `+${r.ovrSeason ?? r.ovrGain}` : 'no change'}</span>
          <span className={r.repGain >= 0 ? TAG_GREEN : TAG_RED}>Reputation {r.repGain >= 0 ? '+' : ''}{r.repGain}</span>
          <span className={TAG_GREEN}>Paid {formatMoney(r.salary)}</span>
        </div>
        {/* Where this season's attribute gains came from, one line each. */}
        {(() => {
          const camp = byId(CAMP_CARDS, r.camp);
          const rows = [
            ...(camp ? [{ why: `Summer camp: ${camp.name}`, gains: camp.boost }] : []),
            ...(gainsText(r.mgGains) ? [{ why: 'Minigames won', gains: r.mgGains }] : []),
            ...(r.attrGains || [])
          ];
          return rows.length > 0 && (
            <div className="flex flex-col gap-1">
              <p className={kickerClass('neutral')}>Attributes</p>
              {rows.map(x => (
                <p key={x.why} className="text-sm text-slate-300 flex justify-between gap-3">
                  <span className="min-w-0 break-words">{x.why}</span><span className="number-font text-[#22E748] shrink-0">{gainsText(x.gains)}</span>
                </p>
              ))}
            </div>
          );
        })()}
        {!r.attrGains?.length && !r.firedMidSeason && <p className="text-xs text-slate-500">Missing the owner's target raises no attributes. Hit it, or win minigames, to grow.</p>}
        {r.news?.length > 0 && (
          <div className="flex flex-col gap-1">
            <p className={kickerClass('neutral')}>Around the League</p>
            {r.news.map(n => <p key={n} className="text-sm text-slate-300">{n}</p>)}
          </div>
        )}
        {r.fired && !r.firedMidSeason && <p className="text-[#ef4444] font-black">The owner has let you go.</p>}
        {!r.fired && contractUp && <p className="text-slate-300">Your contract is up.</p>}
        {!r.fired && !contractUp && outgrown && <p className="text-slate-300">Bigger clubs have started calling.</p>}
        <div className="flex flex-wrap gap-3">
          {r.fired && <button data-play className={PRIMARY} onClick={() => toOffers()}>See Job Offers</button>}
          {!r.fired && contractUp && <button data-play className={PRIMARY} onClick={() => toOffers({ resign: coach.owner >= 50 })}>See Job Offers</button>}
          {!r.fired && !contractUp && <button data-play className={PRIMARY} onClick={() => save(toNextSeason(coach, state))}>Start Next Season</button>}
          {!r.fired && !contractUp && outgrown && <button className={SECONDARY} onClick={() => toOffers()}>Hear Other Offers</button>}
        </div>
      </Panel>
    );
  } else if (coach.phase === 'retired') {
    body = (
      <CoachRetirement
        player={player} coach={coach}
        onNewCareer={() => { fileCoachingCareer(coach, player.name); handleNewGame(); }}
        onKeepCoaching={() => save({ ...coach, phase: coach.backTo || 'review' })}
      />
    );
  }

  // The player career's screens sit a little lower than the card beside them
  // (game-panel mt-2), so the coach's do too. The send-off has the whole page.
  return coach.phase === 'retired' ? body : <div className="mt-2">{body}</div>;
}
