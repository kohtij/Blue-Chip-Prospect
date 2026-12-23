// THE SUMMER MARKET.
//
// Every club in the game has twenty places: four centres, eight wingers, six
// defencemen and two goalies. Each summer contracts run out, juniors age out,
// men who are too good for their league move up and men who can't keep up are
// let go, and the places are filled again from everyone who's looking.
//
// What a club is trying to be comes from the cycle every club goes through
// (utils/leagueState). What it becomes is its players: once the places are
// filled, its strength is what they add up to, and that's the number the rest
// of the game reads.
import { drawName } from '../data/names';
import {
  countryProLeagues, getOpponentPool, isAmateurLeague as isYouth, LEAGUE_CONFIG, LEAGUE_COUNTRY, leagueLevel, nhlTeams, U18_NEXT_LEAGUE, u18Leagues
} from '../data/teams';
import { clubRecord, stateKey } from './leagueState';
import { juniorPlacement, leagueFor, ovrAt } from './peers';
import { gaussianNoise } from './production';
import { floorOf, leagueShift, peakFrom, roomNat, ageBand } from './roster';

// How far down the club's own scale each place sits, from its best player (0)
// to its last (1). The same scale the rooms are drawn on (utils/roster).
export const SPOTS = {
  C: [0, 0.3, 0.55, 0.95], LW: [0.05, 0.35, 0.65, 1], RW: [0.05, 0.35, 0.65, 1],
  LD: [0.1, 0.35, 0.75], RD: [0.1, 0.35, 0.75], G: [0, 0.6]
};
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const wanted = (p, share, league) => clamp(76 + (p - 0.5) * 22 - share * 16 + leagueShift(league), floorOf(league), 95);

const MINOR = ['ECHL', 'SPHL'];
// An NHL club holds on to the men it drafts, there or on its farm team, until
// they're 22, and until 25 if they might still make it: nobody else can sign
// them, and only a trade takes them away.
const TRADED = 0.06;
const orgOf = (league, team) => (league === 'NHL' ? team : league === 'AHL' ? nhlTeams.find(x => x.ahlId === team)?.id : null);
const rightsTo = (m) => (m.pick && (m.age <= 22 || (m.age <= 25 && m.peak >= 72)) ? m.draftedBy : null);
const kept = (m, c) => !!rightsTo(m) && rightsTo(m) === orgOf(c.league, c.team);
// How often a man's deal is up, or he asks to go somewhere else.
const turnover = (lg) => (isYouth(lg) ? 0.04 : 0.16);
const oldestIn = (lg) => (u18Leagues.includes(lg) ? 18 : lg === 'NCAA' ? 22 : ageBand(lg).hi);
// The best a kid the scouts passed on can become.
const LOCAL_PEAK = 70;
// Better than the average man in the NHL. No other league gets one of these,
// except the KHL, from its own country.
const STAR = 78;
const below = (m, league) => m.ovr >= STAR && league !== 'NHL' && league !== 'KHL';
/** His own brother's id, in the few careers that have one. */
export const BROTHER_ID = 99;

/** A club that's gone up or down is in another league now. */
export function clubNow(at) {
  if (!at?.team || !LEAGUE_CONFIG[at.league]) return at;
  const plays = (lg) => (getOpponentPool(lg) || []).some(t => t.id === at.team);
  if (plays(at.league)) return at;
  const lg = countryProLeagues(LEAGUE_COUNTRY[at.league]).find(plays);
  return lg ? { league: lg, team: at.team } : at;
}

// A prospect plays junior or college until he's drafted and ready, or too old
// for it. Somebody with no route of his own went straight to the pros.
const isProspect = (m) => !!m.juniorLeague && !(m.now && !isYouth(m.now.league))
  && m.age < (m.juniorLeague === 'NCAA' ? 22 : 20) && !(m.pick && readyFor(m));
const readyFor = (m) => leagueFor(m.ovr, m.age) === 'NHL' || (m.age >= 19 && m.ovr >= 64);
// The youth league he's in next season, or null for one the game has no clubs
// in, or a men's club he's only the prospect of.
const youthLeague = (m) => {
  let { league } = juniorPlacement({ ...m, age: m.age + 1 });
  while (m.age >= oldestIn(league) && U18_NEXT_LEAGUE[league]) league = U18_NEXT_LEAGUE[league];
  return isYouth(league) && getOpponentPool(league)?.length ? league : null;
};
// A European no NHL club drafted mostly stays home, and so do a few who were.
const staysHome = (m) => m.nat !== 'CAN' && m.nat !== 'USA' && m.id % 10 < (m.pick ? 3 : 8);

/**
 * Fills every club. w is the world after its season; its men come back with
 * now set to where they play next, and the ones nobody signed are gone.
 * state is how good every club is aiming to be, and comes back as what each
 * one's players made of it. first is a world with nobody
 * in the smaller leagues yet, so the men it needs are of every age, and stay the men who can't move.
 */
export function summerMarket(w, { state, player = null, peers = [], first = false, stay = new Map() }) {
  let { nextId } = w;
  // The men who've had enough of a coach don't go back to his club.
  const wont = (m, c) => !!w.wont && w.wont.team === c.team && w.wont.league === c.league && w.wont.out.has(m.id);
  const empty = () => ({ C: [], LW: [], RW: [], LD: [], RD: [], G: [] });
  const clubs = new Map();
  for (const league of Object.keys(LEAGUE_CONFIG)) {
    for (const t of getOpponentPool(league) || []) {
      clubs.set(`${league}:${t.id}`, { league, team: t.id, p: clubRecord(state, t.id, league).p, men: empty(), mates: empty(), his: null });
    }
  }
  const at = (x) => x && clubs.get(`${x.league}:${x.team}`);
  // His draft class has clubs of its own, and he has his. They take places.
  for (const p of peers) if (!p.retired && p.season) at(p.season)?.mates[p.pos].push(p.ovr);
  // A coach has no place in the lineup.
  const mine = player && !player.coach && at(player);
  if (mine) mine.his = { pos: player.pos, ovr: player.ovr || 0 };

  const men = []; const free = [];
  const letGo = (m, more) => free.push({ m, ...more });
  for (const m of w.men) {
    if (m.age < 16) { men.push(m); continue; }
    if (m.age >= 41 || (m.age >= 36 && m.ovr < 62) || (m.age > 22 && m.ovr < 48)) continue;
    const now = clubNow(m.now);
    const c = at(now);
    if (c && stay.has(m.id)) { c.men[m.pos].push(m); continue; }
    if (isProspect(m)) {
      const league = youthLeague(m);
      if (!league) { men.push({ ...m, now: null }); continue; }
      const home = c || (m.bro && at({ league: m.juniorLeague, team: m.juniorTeam }));
      if (home?.league === league && Math.random() > turnover(league)) home.men[m.pos].push(m);
      else letGo(m, { youth: league });
      continue;
    }
    // A local kid at the end of junior goes and finds a men's club.
    if (c && isYouth(c.league) && m.age < oldestIn(c.league) && !m.pick) { c.men[m.pos].push(m); continue; }
    if (MINOR.includes(c?.league) && Math.random() < 0.12) continue;
    if (!c || isYouth(c.league)) {
      // One who's that good already goes straight to the club that drafted him.
      const club = m.ovr >= STAR && at({ league: 'NHL', team: rightsTo(m) });
      if (club) club.men[m.pos].push(m); else letGo(m, { rights: rightsTo(m) });
    }
    else if (Math.random() < (kept(m, c) ? TRADED : turnover(c.league))) letGo(m, { left: c });
    else c.men[m.pos].push(m);
  }

  // Which places are open at each club, and what it's looking for.
  const open = [];
  // Better leagues choose first between two men of the same ability.
  const place = (c, pos, share) => {
    const t = clamp(wanted(c.p, share, c.league) + gaussianNoise() * 1.5, floorOf(c.league), 95);
    return { c, pos, t, turn: t - leagueLevel(c.league) * 0.15 };
  };
  for (const c of clubs.values()) {
    const youth = isYouth(c.league);
    for (const pos of Object.keys(SPOTS)) {
      const spots = [...SPOTS[pos]];
      // The places his class and he take: the ones nearest what they are.
      for (const ovr of [...c.mates[pos], ...(c.his?.pos === pos ? [c.his.ovr] : [])]) {
        if (!spots.length) break;
        const off = spots.map(s => Math.abs(wanted(c.p, s, c.league) - ovr));
        spots.splice(off.indexOf(Math.min(...off)), 1);
      }
      // A man it drafted who's good enough comes up from the farm and plays for a place.
      const farm = c.league === 'NHL' && clubs.get(`AHL:${nhlTeams.find(x => x.id === c.team).ahlId}`);
      const up = farm ? farm.men[pos].filter(m => kept(m, farm) && (m.ovr >= STAR || leagueFor(m.ovr, m.age) === 'NHL')) : [];
      if (up.length) { farm.men[pos] = farm.men[pos].filter(m => !up.includes(m)); c.men[pos].push(...up); }
      const here = c.men[pos].sort((a, b) => stay.has(b.id) - stay.has(a.id) || b.ovr - a.ovr);
      if (youth) {
        for (const s of spots.slice(0, Math.max(0, spots.length - here.length))) open.push(place(c, pos, s));
        continue;
      }
      // Each man in turn takes the best place he's up to. One who's well past
      // his league moves on, and one who isn't up to any place is let go.
      c.men[pos] = here.filter(m => {
        const past = below(m, c.league) || (c.league !== 'NHL' && m.ovr > wanted(c.p, 0, c.league) + 5);
        const i = past ? -1 : spots.findIndex(s => m.ovr >= Math.max(floorOf(c.league), wanted(c.p, s, c.league) - 5));
        if (stay.has(m.id)) { spots.splice(Math.max(0, i), 1); return true; }
        if (i < 0) letGo(m, kept(m, c) ? { rights: rightsTo(m) } : { left: c }); else spots.splice(i, 1);
        return i >= 0;
      });
      for (const s of spots) open.push(place(c, pos, s));
    }
  }

  // Everyone who's looking, best first: juniors by league, pros by country.
  const pools = {};
  const pool = (kind, pos) => (pools[`${kind}|${pos}`] ||= []);
  for (const f of free) pool(f.youth || f.m.nat, f.m.pos).push(f);
  for (const l of Object.values(pools)) l.sort((a, b) => b.m.ovr - a.m.ovr);
  const nats = [...new Set(free.map(f => f.m.nat))];
  const signed = new Set();
  // The best man left in a list who'd come. A look down the first few is enough.
  const top = (list, ok) => {
    while (list.length && signed.has(list[0])) list.shift();
    for (let i = 0; i < Math.min(list.length, 25); i++) if (!signed.has(list[i]) && ok(list[i])) return list[i];
    return null;
  };
  const best = (pos, from, ok) => from.reduce((b, nat) => {
    const f = top(pool(nat, pos), ok);
    return f && (!b || f.m.ovr > b.m.ovr) ? f : b;
  }, null);
  const seat = (f, c) => {
    signed.add(f);
    const from = f.youth && c.league === f.m.juniorLeague ? { juniorTeam: c.team } : null;
    c.men[f.m.pos].push({ ...f.m, ...from });
  };
  // Somebody the scouts never wrote about, so no NHL club drafts him.
  const recruit = (c, pos, t) => {
    const youth = isYouth(c.league);
    const nat = roomNat(c.league);
    const age = u18Leagues.includes(c.league) ? 16 + Math.floor(Math.random() * 2)
      : first && !youth ? 20 + Math.floor(Math.random() ** 1.4 * 16) : ageBand(c.league).fresh();
    const peakAge = 25 + Math.round(gaussianNoise() * 2);
    const peak = clamp(peakFrom(Math.round(c.league === 'NHL' ? t : Math.min(t, STAR - 2)), age, peakAge), 50, youth ? LOCAL_PEAK : 95);
    const m = {
      id: nextId++, bro: null, name: drawName(nat, { league: c.league }), nat, pos, age, peak, peakAge, scoutBias: -15,
      juniorLeague: null, juniorTeam: null, pick: null, draftedBy: null, draftYear: null, season: null, ovr: 0, nhl: 0
    };
    m.ovr = ovrAt(m);
    c.men[pos].push(m);
  };

  // The best places first. Every club gets the best man left who'd come.
  open.sort((a, b) => a.turn - b.turn);
  while (open.length) {
    const { c, pos, t } = open.pop();
    const youth = isYouth(c.league);
    const notBack = (f) => f.left !== c && !wont(f.m, c) && (youth || !below(f.m, c.league));
    if (youth) {
      const f = top(pool(c.league, pos), notBack);
      if (f && f.m.ovr >= t - 6) seat(f, c); else recruit(c, pos, t);
      continue;
    }
    const org = orgOf(c.league, c.team);
    if (!org) {
      const f = MINOR.includes(c.league) ? best(pos, ['CAN', 'USA'], notBack) : top(pool(roomNat(c.league), pos), notBack);
      if (f && !f.rights && f.m.ovr >= t - 3) seat(f, c); else recruit(c, pos, t);
      continue;
    }
    let f = best(pos, nats, x => notBack(x) && (!x.rights || x.rights === org) && (c.league === 'NHL' || !staysHome(x.m)));
    if (c.league === 'NHL') {
      // Its own farm club first.
      const farm = clubs.get(`AHL:${nhlTeams.find(x => x.id === org).ahlId}`);
      const up = farm?.men[pos].reduce((b, m) => ((!b || m.ovr > b.ovr) && !wont(m, c) ? m : b), null);
      if (up && up.ovr >= t - 4 && up.ovr >= (f?.m.ovr || 0) - 2) {
        farm.men[pos].splice(farm.men[pos].indexOf(up), 1);
        const hole = place(farm, pos, 0.4);
        let i = open.length;
        while (i > 0 && open[i - 1].turn > hole.turn) i--;
        open.splice(i, 0, hole);
        f = { m: up };
      }
    }
    if (f && f.m.ovr >= Math.max(floorOf(c.league), t - 6)) seat(f, c); else recruit(c, pos, t);
  }

  // Juniors nobody had a place for are extra men at a club in their league, a
  // drafted man goes to his club's farm team, and his brother keeps looking.
  for (const f of free) {
    if (signed.has(f)) continue;
    const list = f.youth && getOpponentPool(f.youth)?.filter(t => !wont(f.m, { league: f.youth, team: t.id }));
    if (list) seat(f, clubs.get(`${f.youth}:${list[Math.floor(Math.random() * list.length)].id}`));
    else if (f.m.ovr >= STAR) {
      // Too good for anywhere else, so he takes the weakest man's place in the
      // NHL, at the club with his rights if there is one.
      const [c, out] = [...clubs.values()].filter(x => x.league === 'NHL' && (f.rights ? x.team === f.rights : f.left !== x) && !wont(f.m, x))
        .flatMap(x => x.men[f.m.pos].filter(m => !stay.has(m.id)).map(m => [x, m])).sort((x, y) => x[1].ovr - y[1].ovr)[0] || [at({ league: 'NHL', team: f.rights })];
      if (out) c.men[f.m.pos] = c.men[f.m.pos].filter(m => m !== out);
      if (c) seat(f, c);
    }
    else if (f.rights) seat(f, clubs.get(`AHL:${nhlTeams.find(t => t.id === f.rights)?.ahlId}`));
    else if (f.m.id === BROTHER_ID) men.push({ ...f.m, now: null });
  }
  for (const c of clubs.values()) {
    const now = { league: c.league, team: c.team };
    for (const list of Object.values(c.men)) for (const m of list) men.push({ ...m, now });
  }
  return { men, nextId, state: strengths(clubs, state) };
}

// What each club's players add up to, on the scale the cycle uses: a league
// keeps the average and the spread its clubs were aiming for, and the players
// say who's where in it. In junior and college most of it is the program,
// the coaching and the rink a kid turns up to, or the names on the banners
// would change every four years.
function strengths(clubs, state) {
  const next = { ...(state || {}) };
  const leagues = {};
  for (const c of clubs.values()) (leagues[c.league] ||= []).push(c);
  const spread = (list, key) => {
    const mean = list.reduce((a, c) => a + c[key], 0) / list.length;
    return { mean, sd: Math.sqrt(list.reduce((a, c) => a + (c[key] - mean) ** 2, 0) / list.length) || 1 };
  };
  for (const [league, list] of Object.entries(leagues)) {
    for (const c of list) {
      const best = Object.entries(SPOTS).flatMap(([pos, spots]) =>
        [...c.men[pos].map(m => m.ovr), ...c.mates[pos]].sort((a, b) => b - a).slice(0, spots.length));
      c.made = best.reduce((a, v) => a + v, 0) / best.length;
    }
    const aim = spread(list, 'p'); const made = spread(list, 'made');
    const own = isYouth(league) ? 0.35 : 1;
    for (const c of list) c.made = own * (c.made - made.mean) / made.sd + (1 - own) * (c.p - aim.mean) / aim.sd;
    const { sd } = spread(list, 'made');
    for (const c of list) {
      next[stateKey(c.team, league)] = { ...clubRecord(state, c.team, league), p: Number(clamp(aim.mean + c.made / sd * aim.sd, 0.03, 0.97).toFixed(4)) };
    }
  }
  return next;
}
