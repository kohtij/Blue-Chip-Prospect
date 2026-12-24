// WHO KNOWS HIM.
//
// A coach is the same man who played, so the phone rings for that too: clubs
// he played for, old teammates and old coaches who run or own clubs now, his
// own country, and, for a Hall of Famer, one good bench straight away. These offers come before the
// ones anybody could get (jobOffers in engine.js) and count toward the three.
import { isAmateurLeague } from '../data/teams';
import { hasPlayedFor } from '../utils/clubs';
import { oldTeammates, worldMan } from '../utils/world';
import { oldCoachesOf } from '../utils/roster';
import { leaguesFor, offerFrom, salaryFor } from './engine';

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

// Where a man from each country can start at home. The leagues in his own
// country that call everybody (LADDER in engine.js) are here too.
const HOME = {
  SWE: ['ALLSV', 'J20'], FIN: ['MESTIS', 'U20'], GER: ['DEL2', 'DEL'], SUI: ['SL', 'SWISS'], AUT: ['ICEHL'],
  CZE: ['CZECH'], SVK: ['SLOVAK'], RUS: ['VHL', 'MHL'], NOR: ['EHL'], DEN: ['METAL'], FRA: ['MAGNUS'], GBR: ['EIHL'],
  ITA: ['ICEHL', 'ALPS'], SLO: ['ICEHL', 'ALPS'], AUS: ['AIHL']
};
const IN_EUROPE = ['ICEHL', 'DEL', 'SWISS', 'SHL', 'LIIGA'];
// The best bench a Hall of Famer is offered on day one.
const TOP = { SWE: 'SHL', FIN: 'LIIGA' };

/** The leagues that call about his first job: North America for a North American, those and home for anybody else. */
export function firstLeagues(nat, reputation) {
  const heard = leaguesFor(reputation);
  if (nat === 'CAN' || nat === 'USA') return heard.filter(lg => !IN_EUROPE.includes(lg));
  return [...new Set([...(HOME[nat] || []), ...heard])];
}

/** The men he played with who have retired since, the ones he played most with first. Only pros: a kid cut from junior runs nothing. */
export const retiredFriends = (player) => [...oldTeammates(player)]
  .filter(([id, m]) => m.gp >= 60 && !isAmateurLeague(m.with.league) && !worldMan(player, id, m.name))
  .map(([, m]) => ({ name: m.name, trust: m.trust ?? 50, with: m.with }))
  .slice(0, 12);

/** The men who coached him. One whose NHL years weren't with him has no NHL club to run. */
export const coachFriends = (player) => oldCoachesOf(player).slice(-10).map(c => ({ ...c, coach: true }));

// Where a retired NHL player can afford to buy a club, and is let. The NHL
// costs too much, colleges have no owner, and the members own most of the
// others.
const CAN_OWN = ['OHL', 'WHL', 'QMJHL', 'USHL', 'ECHL', 'SPHL', 'LIIGA', 'MESTIS'];

export const gmKey = (league, team) => `${league}:${team}`;
// How an old teammate remembers him is how the room felt about him then.
const FRIENDLY = 50;

/** What he is to him, and what he does there now. */
export const friendWas = (g) => (g.coach ? 'Your old coach' : 'Your old teammate');
export const friendRole = (g, league) => (g.owns ? 'owner' : league === 'NCAA' ? 'AD' : 'GM');

/** One old teammate or coach gets a general manager's job at one of these clubs, or buys it. Returns the list of them with him on it. */
export function hireFriend({ gms = {}, friends, clubsByLeague, exclude = null, rand = Math.random }) {
  const men = friends.filter(f => !Object.values(gms).some(g => g.name === f.name));
  const clubs = Object.entries(clubsByLeague).flatMap(([league, list]) => list.map(c => ({ league, team: c.id })))
    .filter(c => c.team !== exclude && !gms[gmKey(c.league, c.team)]);
  if (!men.length || !clubs.length) return { gms, hired: null };
  const chosen = pick(men, rand);
  const open = clubs.filter(c => c.league !== 'NHL' || !chosen.coach || chosen.with.league === 'NHL');
  if (!open.length) return { gms, hired: null };
  const league = pick([...new Set(open.map(c => c.league))], rand);
  const club = pick(open.filter(c => c.league === league), rand);
  // The NTDP belongs to USA Hockey (utils/juniorClub).
  const owns = !chosen.coach && chosen.with.league === 'NHL' && CAN_OWN.includes(league) && club.team !== 'NTDP' && rand() < 0.5;
  const man = owns ? { ...chosen, owns } : chosen;
  return { gms: { ...gms, [gmKey(club.league, club.team)]: man }, hired: { ...man, ...club } };
}

/**
 * The offers that come from people who know him, and who won't call: first is
 * his first job, legend a Hall of Famer. clubsOf gives a league's clubs with
 * their strength. Returns { known, leagues, clubsByLeague, cold }, ready for
 * jobOffers.
 */
export function tiesFor({ player, coach, clubsOf, legend = false, rand = Math.random }) {
  const first = !coach.history?.length && !coach.job;
  const heard = first ? firstLeagues(player.nat, coach.reputation) : leaguesFor(coach.reputation);
  const gms = coach.gms || {};
  const skip = (lg, id) => id === coach.job?.team || (player.club?.team === id && player.club.league === lg);
  const foe = Object.entries(gms).find(([k, g]) => g.trust < FRIENDLY && heard.includes(k.split(':')[0]));
  const cold = foe ? { ...foe[1], league: foe[0].split(':')[0], team: foe[0].split(':')[1] } : null;
  const clubsByLeague = Object.fromEntries(heard.map(lg => [lg, clubsOf(lg).filter(c => !skip(lg, c.id) && !(gms[gmKey(lg, c.id)]?.trust < FRIENDLY))]));
  const known = [];
  const add = (league, team, extra = {}) => {
    if (known.some(o => o.team === team && o.league === league)) return;
    known.push({ ...offerFrom({ team, league, ovr: coach.ovr, traitId: extra.hall ? 'patient' : null, rand }), ...extra });
  };
  if (first && legend) {
    const lg = TOP[player.nat] || 'AHL';
    const best = clubsOf(lg).filter(c => !skip(lg, c.id)).sort((a, b) => b.p - a.p);
    if (best.length) add(lg, pick(best.slice(0, Math.ceil(best.length / 2)), rand).id, { hall: true });
  }
  // A club he played for. A junior club will give an old boy his first job
  // before anybody else in its league would.
  const near = first ? [...new Set([...heard, 'OHL', 'WHL', 'QMJHL', 'USHL', 'DEL', 'SWISS'])] : heard;
  const mine = near.flatMap(lg => (clubsByLeague[lg] || clubsOf(lg).filter(c => !skip(lg, c.id))).filter(c => hasPlayedFor(player, c.id, lg)).map(c => [lg, c.id]));
  if (mine.length && (first || rand() < 0.5)) add(...pick(mine, rand));
  const home = first ? (HOME[player.nat] || []).filter(lg => clubsByLeague[lg]?.length) : [];
  if (home.length && !known.some(o => home.includes(o.league))) { const lg = pick(home, rand); add(lg, pick(clubsByLeague[lg], rand).id); }
  const friends = Object.entries(gms).filter(([k, g]) => g.trust >= FRIENDLY && clubsByLeague[k.split(':')[0]]?.some(c => c.id === k.split(':')[1]));
  if (friends.length && (first || rand() < 0.7)) add(...pick(friends, rand)[0].split(':'));
  return { known, leagues: heard, clubsByLeague, cold };
}

/** What each offer's club is to him: he played there, or an old friend runs it. */
export const withTies = (player, coach, offers) => offers.map(o => {
  const gm = (coach.gms || {})[gmKey(o.league, o.team)];
  return { ...o, ...(hasPlayedFor(player, o.team, o.league) ? { old: true } : {}), ...(gm?.trust >= FRIENDLY ? { gm } : {}) };
});

/** The bench of the junior club he owns: a first job, or somewhere to land after a firing. */
export const ownBench = (player, coach) => (player.club && !coach.job?.own
  ? { team: player.club.team, league: player.club.league, years: 3, trait: 'own', salary: salaryFor(player.club.league, coach.ovr), own: true } : null);

