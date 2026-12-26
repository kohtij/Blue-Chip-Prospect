// THE TEN CHALLENGES.
//
// A career with a fixed start and one goal, from the Challenges card on the
// creation screen. This file has who he is on his first day, what he has to
// do and whether he's done it. A challenge is the same career game from there
// on, and it carries player.challenge = { id, state }: 'on', 'done' or 'lost'.
// Finishing one is remembered in the browser, with the name that did it.
import { drawName } from '../data/names';
import { makeCoachRecord } from '../coach/record';
import { drawRelative } from '../handlers/summer/relatives';
import { makeInitialPlayer } from './appHelpers';
import { elcBonuses } from './bonuses';
import { statBucketOf } from './careerStats';
import { clubOf, withClub } from './clubs';
import { recomputeOvr } from './gameHelpers';
import { juniorDraftHistory } from './juniorDrafts';
import { advancePeers, createDraftClass } from './peers';
import { FIRST_SEASON, elcSalaryFor } from './season';
import { freeNumber } from './sweater';
import { newWorld } from './world';

const KEY = 'hockey_career_challenges';

const elc = (pos) => ({ salary: elcSalaryFor(FIRST_SEASON), years: 3, nhl: true, elc: true, bonuses: elcBonuses(pos) });

// ratings are his five attributes in the card's order, and ovr is what the
// game makes of them (challenges.test.js checks). past is the seasons he had
// already played: year, league, club, games, then goals, assists and
// plus-minus, or for a goalie wins, losses, overtime losses, shots, saves and
// shutouts. draft is who took him and where.
export const CHALLENGES = [
  {
    id: 'last-run', name: 'One Last Run', who: 'Centre, 35, one-year deal',
    story: "You've played more than a thousand games and never won it. A contender has offered you one more year.",
    goal: 'Win the Stanley Cup before you retire.',
    icon: 'M9 4H23 M9 28H23 M11 4C11 11 21 12 21 16C21 20 11 21 11 28 M21 4C21 11 11 12 11 16C11 20 21 21 21 28',
    team: 'TOR', league: 'NHL', pos: 'C', nat: 'CAN', age: 35, ovr: 77, ratings: [80, 68, 70, 92, 60],
    contract: { salary: 2500000, years: 1, nhl: true, role: 'Middle Six Forward' }, draft: ['BUF', 9], archetype: 'Playmaker',
    more: { fanStatus: 250, relationships: { coach: 60, teammates: 65, media: 60 } }, earned: 52000000, bank: 9000000,
    past: [
      [2007, 'OHL', 'KIT', 61, 14, 22, 3], [2008, 'OHL', 'KIT', 66, 31, 44, 18], [2009, 'OHL', 'KIT', 64, 38, 57, 27],
      [2010, 'NHL', 'BUF', 58, 8, 14, -6], [2011, 'NHL', 'BUF', 79, 17, 26, -4], [2012, 'NHL', 'BUF', 47, 12, 19, 2], [2013, 'NHL', 'BUF', 80, 21, 33, -9],
      [2014, 'NHL', 'BUF', 81, 24, 38, -11], [2015, 'NHL', 'BUF', 82, 27, 41, 5], [2016, 'NHL', 'BUF', 76, 22, 40, 1],
      [2017, 'NHL', 'NSH', 82, 26, 45, 21], [2018, 'NHL', 'NSH', 79, 23, 44, 16], [2019, 'NHL', 'NSH', 67, 18, 35, 7], [2020, 'NHL', 'NSH', 56, 14, 29, 9], [2021, 'NHL', 'NSH', 78, 21, 37, 4],
      [2022, 'NHL', 'CGY', 80, 19, 36, 6], [2023, 'NHL', 'CGY', 74, 15, 33, -8], [2024, 'NHL', 'CGY', 77, 14, 29, 2], [2025, 'NHL', 'CGY', 71, 11, 26, -5]
    ]
  },
  {
    id: 'nobodys-pick', name: "Nobody's Pick", who: 'Left wing, 20, one-year deal',
    story: 'You sat through three drafts and nobody called your name. The only offer on the table is from the ECHL.',
    goal: 'Play 500 games in the NHL.',
    icon: 'M7 4H25V28H7Z M12 11L20 19 M20 11L12 19 M12 24H20',
    team: 'TOL', league: 'ECHL', pos: 'LW', nat: 'CAN', age: 20, ovr: 61, ratings: [58, 64, 66, 58, 62],
    contract: { salary: 40000, years: 1, role: 'Pro Roster' }, archetype: 'Two-Way', more: { passedOver: [2024, 2025, 2026], classDraftYear: 2024 },
    past: [[2022, 'OHL', 'PBO', 48, 4, 6, -3], [2023, 'OHL', 'PBO', 62, 11, 17, -7], [2024, 'OHL', 'PBO', 66, 19, 24, 4], [2025, 'OHL', 'PBO', 64, 27, 31, 11]]
  },
  {
    id: 'three-rings', name: 'Three Rings', who: 'Right wing, 18, first-round pick',
    story: "You're a first-round pick who never stays anywhere for long. Plenty of clubs will want you, and you'll need three of them.",
    goal: 'Win the Stanley Cup with three different clubs.',
    icon: 'M4 20A6 6 0 1 0 16 20A6 6 0 1 0 4 20 M16 20A6 6 0 1 0 28 20A6 6 0 1 0 16 20 M10 11A6 6 0 1 0 22 11A6 6 0 1 0 10 11',
    team: 'CBJ', league: 'NHL', pos: 'RW', nat: 'USA', age: 18, ovr: 71, ratings: [76, 74, 60, 68, 62],
    contract: elc('RW'), draft: ['CBJ', 9], more: { fanStatus: 35 }, archetype: 'Sniper',
    past: [[2024, 'OHL', 'SAG', 62, 23, 27, 5], [2025, 'OHL', 'SAG', 65, 44, 41, 19]]
  },
  {
    id: 'one-sweater', name: 'One Sweater', who: 'Centre, 18, first overall pick',
    story: 'The worst club in the NHL took you first overall. Play for another NHL club and the challenge is over.',
    goal: 'Win the Stanley Cup with the club that drafted you.',
    icon: 'M11 5L4 9L6 16L9 15V27H23V15L26 16L28 9L21 5C20 8 12 8 11 5Z',
    team: 'VAN', league: 'NHL', pos: 'C', nat: 'CAN', age: 18, ovr: 75, ratings: [76, 78, 64, 80, 66],
    contract: elc('C'), draft: ['VAN', 1], more: { fanStatus: 60 }, archetype: 'Playmaker',
    past: [[2024, 'WHL', 'KEL', 64, 31, 46, 12], [2025, 'WHL', 'KEL', 66, 51, 74, 38]]
  },
  {
    id: 'first-medal', name: 'The First Medal', who: 'Left defenceman, 16, from Denmark',
    story: "You're from Denmark, a country that has never won a medal in men's hockey. You could be the one who changes that.",
    goal: 'Win an Olympic or World Championship medal with Denmark.',
    icon: 'M10 3L16 13L22 3 M9 21A7 7 0 1 0 23 21A7 7 0 1 0 9 21 M16 18V24',
    team: 'HBF-DK18', league: 'DENU18', pos: 'LD', nat: 'DEN', age: 16, ovr: 59, ratings: [48, 60, 58, 62, 58]
  },
  {
    id: 'triple-gold', name: 'Triple Gold', who: 'Right defenceman, 18, from Sweden',
    story: 'Only a few dozen players have ever won all three. You start as a top prospect from a country that can do it.',
    goal: 'Win the Stanley Cup, the Olympics and the World Championship.',
    icon: 'M16 4L19.5 12L28 12.7L21.5 18.2L23.5 26.5L16 22L8.5 26.5L10.5 18.2L4 12.7L12.5 12Z',
    team: 'ANA', league: 'NHL', pos: 'RD', nat: 'SWE', age: 18, ovr: 73, ratings: [66, 78, 68, 78, 70],
    contract: elc('RD'), draft: ['ANA', 3], more: { fanStatus: 40 }, archetype: 'Puck-Mover',
    past: [[2024, 'J20', 'FHC-J20', 41, 8, 19, 14], [2025, 'SHL', 'FHC', 47, 5, 13, 9]]
  },
  {
    id: 'fourth-in-line', name: 'Fourth in Line', who: 'Goaltender, 25, two-year deal',
    story: 'Three goalies stand between you and the NHL. You start the year on the bench in the AHL.',
    goal: 'Win the Vezina Trophy.',
    icon: 'M7 14C7 7 11 4 16 4C21 4 25 7 25 14C25 22 21 28 16 28C11 28 7 22 7 14Z M11 13H21 M11 18H21 M16 13V23',
    team: 'HER', league: 'AHL', pos: 'G', nat: 'CAN', age: 25, ovr: 69, ratings: [72, 70, 68, 66, 60],
    contract: { salary: 950000, years: 2, nhl: true, role: 'Backup Goalie' }, draft: ['WSH', 137], archetype: 'Reflex',
    past: [
      [2017, 'WHL', 'REG', 19, 7, 9, 1, 552, 489, 0], [2018, 'WHL', 'REG', 47, 21, 20, 4, 1428, 1285, 2], [2019, 'WHL', 'REG', 52, 28, 18, 5, 1571, 1428, 4], [2020, 'WHL', 'REG', 21, 11, 8, 2, 630, 573, 1],
      [2021, 'ECHL', 'SC', 34, 16, 13, 4, 1003, 905, 1], [2022, 'ECHL', 'SC', 41, 24, 12, 4, 1189, 1082, 3],
      [2023, 'AHL', 'HER', 18, 9, 6, 2, 497, 450, 1], [2024, 'AHL', 'HER', 24, 12, 8, 3, 665, 603, 1], [2025, 'AHL', 'HER', 27, 14, 9, 3, 748, 679, 2]
    ]
  },
  {
    id: 'worst-to-first', name: 'Worst to First', who: 'Head coach, 42, five-year deal', coach: 'taskmaster',
    story: 'You take over the club that finished last in the NHL. The owner gives you five years to fix it.',
    goal: 'Win the Stanley Cup within five seasons.',
    icon: 'M4 27H28 M6 27V20H12V27 M13 27V13H19V27 M20 27V5H26V27',
    team: 'NYR', league: 'NHL', nat: 'USA', age: 42, ovr: 64, ratings: [66, 64, 58, 68, 64], reputation: 520,
    // promised: this owner keeps his word, so nobody fires him before the five years are up.
    contract: { years: 5, salary: 3000000, trait: 'patient', promised: true }, state: { NYR: { p: 0.17, f: 0.7, a: 26 } }
  },
  {
    id: 'long-way-up', name: 'The Long Way Up', who: 'Head coach, 30, two-year deal', coach: 'benchboss',
    story: 'Nobody knows your name, and the first job is a long bus ride away. You have to win at every stop.',
    goal: 'Win a title in the ECHL, the AHL and the NHL.',
    icon: 'M4 7H28V23H4Z M4 15H28 M12 7V15 M20 7V15 M7 25A2 2 0 1 0 11 25A2 2 0 1 0 7 25 M21 25A2 2 0 1 0 25 25A2 2 0 1 0 21 25',
    team: 'SAV', league: 'ECHL', nat: 'CAN', age: 30, ovr: 50, ratings: [50, 48, 46, 58, 48], reputation: 20,
    contract: { years: 2, salary: 110000, trait: 'patient' }
  },
  {
    id: 'both-sides', name: 'Both Sides of the Bench', who: 'Left wing, 16, then head coach',
    story: 'Win it on the ice first. When you retire, pick up the clipboard and win it again.',
    goal: 'Win the Stanley Cup as a player, then as a coach.',
    icon: 'M5 4L12 25H20 M17 5H28V20H17Z M20 10H25 M20 15H25',
    team: 'OSH', league: 'OHL', pos: 'LW', nat: 'CAN', age: 16, ovr: 60, ratings: [62, 62, 54, 58, 56]
  }
];
export const challengeOf = (player) => CHALLENGES.find(c => c.id === player?.challenge?.id) || null;

const seasonRow = (pos, [year, league, team, games, ...n]) => ({
  year, team, league, games, goals: 0, assists: 0, plusMinus: 0, saves: 0, shots: 0, shutouts: 0, wins: 0, losses: 0, otl: 0, blocks: 0, sog: 0, fot: 0, fow: 0, pim: 0,
  ...(pos === 'G' ? { wins: n[0], losses: n[1], otl: n[2], shots: n[3], saves: n[4], shutouts: n[5], avgToi: 60 } : {
    goals: n[0], assists: n[1], plusMinus: n[2], avgToi: league === 'NHL' ? 17 : 18, sog: Math.round(n[0] * 9), pim: Math.round(games * 0.4),
    blocks: Math.round(games * (pos === 'LD' || pos === 'RD' ? 1.4 : 0.5)), ...(pos === 'C' ? { fot: games * 14, fow: Math.round(games * 7.3) } : {})
  }),
  // Written for him, not played: his to look back on, not a personal best.
  awards: [], titleWon: false, given: true
});

// The year he was drafted in, already some seasons on, with his own pick
// taken out of it.
function classFor({ pos, age, draft }) {
  let peers = createDraftClass(16, 28, pos, {});
  for (let y = 16; y < age; y++) peers = advancePeers(peers);
  const taken = new Set(peers.map(p => p.pick));
  return peers.map(p => {
    if (!draft || p.pick !== draft[1]) return p;
    let pick = p.pick;
    while (taken.has(pick)) pick++;
    return { ...p, pick };
  });
}

/** The player or the coach a challenge starts with, on his first day. */
export function challengeStart(id, name = '') {
  const c = CHALLENGES.find(x => x.id === id);
  const base = {
    ...makeInitialPlayer(), name: name.trim() || drawName(c.nat), nat: c.nat, age: c.age, team: c.team, league: c.league,
    luck: Math.floor(Math.random() * 101), world: newWorld(), leagueState: c.state || {}, challenge: { id, state: 'on' }
  };
  if (c.coach) {
    const [tac, mot, dev, game, sco] = c.ratings;
    return {
      ...base, team: null, league: null, peers: [],
      // start is the job he already has: CoachApp takes it for him.
      coach: { ...makeCoachRecord({ fanStatus: 0, year: FIRST_SEASON, archetype: c.coach }), direct: true, reputation: c.reputation, ovr: c.ovr, attrs: { tac, mot, dev, game, sco }, start: { team: c.team, league: c.league, ...c.contract } }
    };
  }
  const { pos, past = [] } = c;
  const [shooting, skating, physicality, hockeyIQ, stamina] = c.ratings;
  const p = {
    ...base, pos, number: freeNumber({ C: 97, LW: 13, RW: 88, LD: 77, RD: 8, G: 31 }[pos], base.team, base.league), shooting, skating, physicality, hockeyIQ, stamina,
    startLeague: past[0]?.[1] || c.league, peers: classFor(c), family: drawRelative({ name: base.name, nat: c.nat }),
    seasonHistory: past.map(row => seasonRow(pos, row)), ...c.more
  };
  p.ovr = recomputeOvr(p);
  // His career totals, and the clubs he's been with, out of those seasons.
  p.stats = { ...p.stats, earnings: c.bank || 0, careerEarnings: c.earned || 0, value: c.contract?.salary || p.stats.value };
  for (const s of p.seasonHistory) {
    const into = statBucketOf(s.league, c.age - (FIRST_SEASON - s.year));
    const t = { ...p.stats[into] };
    for (const k of ['games', 'goals', 'assists', 'plusMinus', 'blocks', 'saves', 'shots', 'shutouts', 'wins', 'losses', 'otl', 'sog', 'fot', 'fow', 'pim']) t[k] = (t[k] || 0) + s[k];
    t.toiGames = (t.toiGames || 0) + s.avgToi * s.games;
    p.stats = { ...p.stats, [into]: t };
    p.teamsPlayedFor = withClub(p.teamsPlayedFor, s.team, s.league);
  }
  p.teamsPlayedFor = withClub(p.teamsPlayedFor, c.team, c.league);
  if (c.contract) p.contract = { role: 'Top 6 Forward', ...c.contract };
  // A man past his first camp has a kind of player he already is.
  if (c.archetype) Object.assign(p, { archetype: c.archetype, archetypeChosen: true });
  if (c.draft) {
    const [club, pick] = c.draft;
    const draftYear = FIRST_SEASON - (c.age - 18);
    Object.assign(p, { draftTeam: club, draftPick: pick, draftRound: Math.ceil(pick / 32), draftYear, classDraftYear: draftYear, draftAge: 18, rights: c.contract.elc ? club : null, draftLeague: past.find(s => s[0] === draftYear - 1)?.[1], signedNhl: true });
  }
  return c.age === 16 ? { ...p, ...juniorDraftHistory({ nat: c.nat, league: c.league, team: c.team, ovr: p.ovr, age: 16 }) } : p;
}

// WHAT COUNTS.

const cupsOf = (p) => (p.seasonHistory || []).filter(s => s.titleWon && (s.titleLeague || s.league) === 'NHL');
const titlesOf = (p, league) => (p.coach?.history || []).filter(h => h.champion && h.league === league).length;
const wonMedal = (p, colour, event) => (p.stats?.awards || []).some(a => new RegExp(`^(${colour}), .*${event}`).test(String(a)));
const nhlGames = (p) => p.stats?.nhl?.games || 0;
const steps = (...list) => ({ now: list.filter(([, done]) => done).length, of: list.length, steps: list });

/**
 * How far along he is: { now, of, unit } to be counted, or steps with what's
 * done and what isn't. over is why it can't be done any more.
 */
const PROGRESS = {
  'last-run': (p) => ({ now: Math.min(1, cupsOf(p).length), of: 1 }),
  'nobodys-pick': (p) => ({ now: Math.min(500, nhlGames(p)), of: 500, unit: 'games' }),
  'three-rings': (p) => ({ now: Math.min(3, new Set(cupsOf(p).map(s => s.team)).size), of: 3, unit: 'clubs' }),
  'one-sweater': (p) => ({
    now: Math.min(1, cupsOf(p).filter(s => s.team === p.draftTeam).length), of: 1,
    over: (p.teamsPlayedFor || []).map(clubOf).some(c => c.league === 'NHL' && c.team !== p.draftTeam) && 'You played for another NHL club.'
  }),
  'first-medal': (p) => ({ now: Number(wonMedal(p, 'Gold|Silver|Bronze', '(Olympics|World Championship)')), of: 1 }),
  'triple-gold': (p) => steps(['Cup', cupsOf(p).length > 0], ['Olympics', wonMedal(p, 'Gold', 'Olympics')], ['Worlds', wonMedal(p, 'Gold', 'World Championship')]),
  'fourth-in-line': (p) => ({ now: Number((p.seasonHistory || []).some(s => (s.awards || []).includes('Vezina Trophy'))), of: 1 }),
  'worst-to-first': (p) => {
    const cups = titlesOf(p, 'NHL');
    return { now: Math.min(1, cups), of: 1, left: Math.max(0, 5 - (p.coach?.seasons || 0)), over: !cups && (p.coach?.seasons || 0) >= 5 && 'Five seasons went by without a Cup.' };
  },
  'long-way-up': (p) => steps(['ECHL', titlesOf(p, 'ECHL') > 0], ['AHL', titlesOf(p, 'AHL') > 0], ['NHL', titlesOf(p, 'NHL') > 0]),
  'both-sides': (p) => ({
    ...steps(['As a player', cupsOf(p).length > 0], ['As a coach', titlesOf(p, 'NHL') > 0]),
    over: !!p.coach && !cupsOf(p).length && 'You hung up the skates without a Cup.'
  })
};

/**
 * Where his challenge stands. ended is a career that's over: the player's, or
 * the coach's once he has gone behind the bench.
 */
export function challengeProgress(player, ended = false) {
  const c = challengeOf(player);
  if (!c) return null;
  const at = PROGRESS[c.id](player);
  // What a man did as a player still counts once he coaches. What he didn't do can't be done from there.
  const past = !c.coach && c.id !== 'both-sides' && !!player.coach;
  // A Cup as a player leaves the other half of this one still to come.
  const waits = c.id === 'both-sides' && !player.coach && at.now > 0;
  const done = at.now >= at.of;
  const over = !done && (at.over || ((past || (ended && !waits)) && 'Your career ended first.'));
  return { ...c, ...at, over: over || null, state: done ? 'done' : over ? 'lost' : 'on' };
}

/**
 * Whether his club won't trade him, buy him out or let him walk on its own:
 * in One Sweater leaving ends it, so that has to be his doing.
 */
export const keptByClub = (player) => player?.challenge?.id === 'one-sweater' && player.challenge.state === 'on';

/**
 * The league he still has to win for The Long Way Up, if he isn't in it: a
 * club from there always calls, or his name would outgrow the AHL before he
 * ever got the chance.
 */
export function leagueToWin(player) {
  if (player?.challenge?.id !== 'long-way-up' || !player.coach) return null;
  const next = ['ECHL', 'AHL', 'NHL'].find(lg => !titlesOf(player, lg));
  return next && next !== player.coach.job?.league ? next : null;
}

/** The challenges finished in this browser: { id: name }. */
export function doneChallenges() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function fileChallenge(id, name) {
  const done = doneChallenges();
  if (done[id]) return;
  try { localStorage.setItem(KEY, JSON.stringify({ ...done, [id]: name })); } catch { /* it still counts for this career */ }
}
