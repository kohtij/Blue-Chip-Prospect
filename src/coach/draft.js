// HOW A CLUB TAKES ON NEW KIDS EACH SUMMER.
//
// Each league does it its own way (see the reference in the design doc):
//
//   CHL      The OHL, WHL and QMJHL run no academies. Each drafts the minor
//            hockey players of its region: the WHL at U15 (fourteen and
//            fifteen), the OHL at U16 and the QMJHL the year a kid turns
//            sixteen. A pick owns his rights, not a roster spot: most play a
//            bridge season below major junior first, as an affiliate with up to
//            ten games for the club. The OHL carries four sixteen-year-olds at
//            most. Europeans come through the CHL Import Draft, three rounds
//            across all three leagues, three imports a club, sixteen-year-olds
//            in round one only and one of those a club.
//   USHL     Phase I takes sixteen-year-olds for later, Phase II seventeen to
//            twenty for now. Before Phase I a club can offer a kid a tender,
//            which costs its first two picks if he signs. Kids bound for the US
//            National Team Development Program are left alone by agreement, and
//            the program itself drafts nobody: USA Hockey picks its players.
//   NHL      The draft, of eighteen-year-olds from junior, college and Europe.
//   Europe   No draft. A pro club brings its own kids up through its academy.
//
// The coach isn't in on every pick. Each summer the scouts want his word on
// one: which draft (involvementOf) and which round is drawn, the early rounds
// more often. He sees three kids for it and backs one, and the GM usually
// listens. A kid can still say no: an import who'd rather stay in Europe, or
// an American whose rights another league holds too.
//
// A kid from a league the game plays is a real one (utils/world): an NHL pick
// is somebody called that June, an import is playing in Europe, an academy's
// kid is in the club's own junior team. One out of minor hockey, prep school
// or the NAHL, or from a country whose juniors the game has no teams for, is
// new, and joins the world when he joins the club.
//
// The drafts run in this order each spring (2026 dates): USHL Phase I and II
// (May 4-5), WHL (May 6-7), QMJHL (June 5-6), OHL (June 12-13), the NHL (late
// June) and the CHL Import Draft just after it. So an American taken by an OHL
// club in June already has a USHL club holding his rights from May.
import { LEAGUE_CONFIG, LEAGUE_COUNTRY, getOpponentPool, isAmateurLeague } from '../data/teams';
import { makeMan, nameForNat, nameForRoom } from '../utils/roster';
import { surnameOf } from '../data/names';
import { calledThisJune, lookFor } from '../utils/world';
import { gmFollows } from './engine';

export const DRAFT_LEAGUES = ['NHL', 'OHL', 'WHL', 'QMJHL', 'USHL'];
const CHL = ['OHL', 'WHL', 'QMJHL'];

// One decision's kind of kid. ages: the youngest and oldest; feeders: where
// he played last season; nat: which leagues' names and countries to draw
// from (an Ontario kid is a Canadian, a Phase II kid usually an American).
export const DRAFTS = {
  OHL: {
    name: 'OHL Priority Selection', when: 'Mid-June', rounds: 15, ages: [16, 16], nat: ['OHL', 'OHL', 'OHL', 'OHL', 'USHL'], lottery: 'first',
    feeders: ['GTHL U16 AAA', 'OMHA U16 AAA', 'ALLIANCE U16 AAA', 'NOHA U16 AAA', 'Great North U18', 'Michigan U16 AAA'],
    line: "Ontario's U16 AAA kids, fifteen and sixteen."
  },
  WHL: {
    name: 'WHL Prospects Draft', when: 'Early May', rounds: 15, ages: [15, 15], nat: ['WHL', 'WHL', 'WHL', 'USHL'], lottery: 'two',
    feeders: ['CSSHL U15 Prep', 'CSSHL U15 Prep', 'Alberta U15 AAA', 'Saskatchewan U15 AAA', 'Manitoba U15 AAA', 'BC U15 AAA', 'T1EHL U15'],
    line: 'U15 kids, fourteen and fifteen, from the prep academies and AAA teams of the West and, since 2026, all of North America.'
  },
  QMJHL: {
    name: 'QMJHL Entry Draft', when: 'Early June', rounds: 12, ages: [16, 16], nat: ['QMJHL', 'QMJHL', 'QMJHL', 'USHL'], lottery: 'first',
    feeders: ['Quebec M18 AAA', 'Quebec M18 AAA', 'Nova Scotia U18 AAA', 'New Brunswick U18 AAA', 'New England Prep'],
    line: 'Kids turning sixteen, from Quebec M18 AAA, Atlantic Canada and New England.'
  },
  IMPORT: {
    name: 'CHL Import Draft', when: 'Early July', rounds: 3, ages: [16, 20],
    // A teenager from a club's junior team, or an older one from its men's team.
    sources: [['J20', 'U20 Nationell'], ['U20', 'U20 SM-sarja'], ['MHL', 'MHL'], ['CZECH', 'Czech U20'], ['SLOVAK', 'Slovak U20'], ['SWISS', 'Swiss U20-Elit'], ['DEL', 'U20 DNL']],
    senior: [['SHL', 'SHL'], ['LIIGA', 'Liiga'], ['CZECH', 'Czech Extraliga'], ['SWISS', 'National League'], ['KHL', 'KHL']]
  },
  USHL1: {
    name: 'USHL Phase I Draft', when: 'Early May', rounds: 15, ages: [16, 16], nat: ['USHL'],
    feeders: ['U16 AAA', 'U16 AAA', 'USHS Prep', 'T1EHL U16', 'Minnesota High School'],
    line: 'Sixteen-year-olds, fifteen rounds. Most stay with their midget or prep team for a year or two.'
  },
  USHL2: {
    name: 'USHL Phase II Draft', when: 'Early May', rounds: 13, ages: [17, 20], nat: ['USHL', 'USHL', 'USHL', 'OHL'],
    feeders: ['NAHL', 'NAHL', 'U18 AAA', 'USHS Prep', 'NCDC'],
    line: 'Players aged seventeen to twenty, ready to play now. This is where clubs fill out their protected list of fifty.'
  },
  NTDP: {
    name: "USA Hockey's Evaluation Camp", when: 'Spring', ages: [16, 16], nat: ['USHL'],
    feeders: ['U16 AAA', 'USHS Prep', 'T1EHL U16', 'Minnesota High School'],
    line: "The program doesn't draft or trade. USA Hockey picks the best American sixteen-year-olds itself, and the staff get a say on the last spots."
  },
  NHL: {
    name: 'NHL Draft', when: 'Late June', rounds: 7, ages: [18, 18], nat: ['OHL', 'USHL', 'J20', 'U20', 'WHL'],
    feeders: ['OHL', 'WHL', 'QMJHL', 'USHL', 'NCAA', 'U20 Nationell', 'U20 SM-sarja'],
    line: 'Eighteen-year-olds from junior, college and Europe.'
  }
};

// A European pro club's own academy: where its kids play before the first team.
const ACADEMY = {
  SWE: { nat: 'J20', from: ['U20 Nationell', 'U20 Nationell', 'U18 Nationell'], line: "Three kids from the club's hockey high school and its U20 Nationell team are ready for a look. One gets a place with the first team." },
  FIN: { nat: 'U20', from: ['U20 SM-sarja', 'U20 SM-sarja', 'U18 SM-sarja'], line: "Three kids from the club's U20 and U18 SM-sarja teams are ready for a look. One gets a place with the first team." },
  RUS: { nat: 'MHL', from: ['MHL', 'MHL'], line: "Three kids from the club's hockey school and its MHL team are ready for a look. One gets a place with the first team." },
  GER: { nat: 'DEL', from: ['U20 DNL', 'U20 DNL', 'U17 DNL'], line: "Three kids from the club's DNL academy are ready for a look. One gets a place with the first team." },
  SUI: { nat: 'SWISS', from: ['U20-Elit', 'U20-Elit', 'U17-Elit'], line: "Three kids from the club's U20 and U17 elite teams are ready for a look. One gets a place with the first team." },
  CZE: { nat: 'CZECH', from: ['Czech U20', 'Czech U20', 'Czech U17'], line: "Three kids from the club's U20 and U17 teams are ready for a look. One gets a place with the first team." },
  SVK: { nat: 'SLOVAK', from: ['Slovak U20', 'Slovak U20'], line: "Three kids from the club's U20 team are ready for a look. One gets a place with the first team." },
  AUT: { nat: 'ICEHL', from: ['Austrian U20', 'Austrian U18'], line: "Three kids from the club's U20 and U18 teams are ready for a look. One gets a place with the first team." },
  DEN: { nat: 'DENU20', from: ['Denmark U20', 'Denmark U18'], line: "Three kids from the club's U20 and U18 teams are ready for a look. One gets a place with the first team." },
  NOR: { nat: 'NORU20', from: ['Norway U20', 'Norway U18'], line: "Three kids from the club's U20 and U18 teams are ready for a look. One gets a place with the first team." },
  FRA: { nat: 'MAGNUS', from: ['French U20'], line: "Three kids from the club's U20 team are ready for a look. One gets a place with the first team." }
};

/**
 * What a club does each summer, as a list of decisions: a draft and the
 * Import Draft for a CHL club, both USHL phases, the NTDP's camp, the NHL
 * Draft, or a European club's academy. Empty for everyone else.
 */
export function intakeOf(league, team) {
  if (league === 'USHL') return team === 'NTDP' ? ['NTDP'] : ['USHL1', 'USHL2'];
  if (CHL.includes(league)) return [league, 'IMPORT'];
  if (league === 'NHL') return ['NHL'];
  const country = LEAGUE_COUNTRY[league];
  return ACADEMY[country] ? ['ACADEMY'] : [];
}
export const academyOf = (league) => ACADEMY[LEAGUE_COUNTRY[league]];

// Which round he's asked about: the first two most often, but a third of the
// time it's the fourth round or later.
function roundFor(rounds, rand) {
  if (rounds <= 3) {
    // The Import Draft's three rounds: half the time the first.
    const r = rand();
    return r < 0.5 ? 1 : r < 0.8 ? Math.min(2, rounds) : rounds;
  }
  const r = rand();
  if (r < 0.25) return 1;
  if (r < 0.45) return 2;
  if (r < 0.6) return 3;
  if (r < 0.85) return 4 + Math.floor(rand() * 3);
  return Math.min(rounds, 7 + Math.floor(rand() * Math.max(1, rounds - 6)));
}

/**
 * The one decision the coach is in on this summer: which draft, and which
 * round. A CHL club asks about its own draft about two summers in three and
 * the Import Draft otherwise (never with its import spots full); a USHL club
 * about Phase II, the roster for now, a little more than Phase I.
 */
export function involvementOf(league, team, { importsFull = false, rand = Math.random } = {}) {
  const keys = intakeOf(league, team);
  if (!keys.length) return null;
  let key = keys[0];
  if (keys.includes('IMPORT')) key = !importsFull && rand() < 0.35 ? 'IMPORT' : keys[0];
  else if (keys.includes('USHL2')) key = rand() < 0.6 ? 'USHL2' : 'USHL1';
  const rounds = DRAFTS[key]?.rounds;
  return { key, round: rounds ? roundFor(rounds, rand) : null };
}

// What the scouts say after watching him all week.
const NOTES = {
  Sniper: ['Has the best release in the class.', 'Scores from everywhere in the offensive zone.'],
  Playmaker: ['Sees plays nobody else sees.', 'Makes everyone around him better.'],
  'Power Forward': ['Wins every battle along the boards.', 'Topped the strength tests.'],
  'Two-Way': ['Plays the same in his own end as in theirs.', 'Coaches trust him in every situation.'],
  'Puck-Mover': ['Skates the puck out of trouble like a veteran.', 'Runs a power play already.'],
  Shutdown: ['Nobody got around him all week.', 'Blocks shots and clears the front of the net.'],
  goalie: ['Calm, square and hard to beat low.', 'The best reflexes on the ice all week.']
};
const COMBINE = ['Fastest in the skating tests.', 'Gave the best interview of the week.', 'Already plays like a pro.', 'Topped the beep test.'];
// What worries the scouts, so every kid has a catch.
const WORRIES = {
  Sniper: ["Doesn't like going into the corners.", 'Disappears when the game gets physical.'],
  Playmaker: ['Passes up good shots.', 'Light for his age.'],
  'Power Forward': ['A step slow in open ice.', 'Takes too many penalties.'],
  'Two-Way': ['Not much offence to his game.', 'Does everything well and nothing great.'],
  'Puck-Mover': ['Gets beaten one-on-one.', 'Gambles in the offensive zone.'],
  Shutdown: ["Can't move the puck under pressure.", 'Hardly ever scores.'],
  goalie: ['Gives up big rebounds.', 'Lets in the odd soft goal.']
};
const RAW = 'Raw, years away.';

const pick = (list, rand) => list[Math.floor(rand() * list.length)];

/** How high a prospect's ceiling is, in words. */
export const ceilingOf = (peak) => (peak >= 92 ? 'Star potential' : peak >= 84 ? 'Top-six potential' : peak >= 75 ? 'A regular one day' : 'A long shot');

// Points a game for his kind of player in a junior league; minor hockey scores more.
const PPG = { Sniper: 1.1, Playmaker: 1.1, 'Power Forward': 0.9, 'Two-Way': 0.75, 'Puck-Mover': 0.7, Shutdown: 0.3 };
const GOAL_SHARE = { Sniper: 0.6, Playmaker: 0.3, 'Puck-Mover': 0.25, Shutdown: 0.25 };
// What the scouts grade: the player career's five attributes (components/
// Dashboard), with how much each kind of player leans on each one.
const SKATER_ATTRS = ['Shooting', 'Skating', 'Power', 'Hockey IQ', 'Stamina'];
const GOALIE_ATTRS = ['Reflexes', 'Position', 'Agility', 'Hockey IQ', 'Stamina'];
const GRADES = {
  goalie: [1, 0.95, 0.85, 0.8, 0.75],
  Sniper: [1, 0.9, 0.7, 0.8, 0.75],
  Playmaker: [0.8, 0.9, 0.65, 1, 0.75],
  'Power Forward': [0.85, 0.75, 1, 0.7, 0.85],
  'Two-Way': [0.7, 0.85, 0.8, 1, 0.9],
  'Puck-Mover': [0.7, 1, 0.7, 0.95, 0.8],
  Shutdown: [0.6, 0.8, 1, 0.9, 0.9]
};
const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

// Leagues where a kid plays against men, and scores like it.
const SENIOR = ['SHL', 'Liiga', 'Czech Extraliga', 'National League', 'KHL', 'NCAA'];
// A league by the name the scouts use for it. The rest go by their own.
const FEEDER_NAME = {
  J20: 'U20 Nationell', U20: 'U20 SM-sarja', LIIGA: 'Liiga', CZECH: 'Czech Extraliga', SWISS: 'National League',
  CZE20: 'Czech U20', SVK20: 'Slovak U20', SUI20: 'Swiss U20-Elit', DNL: 'U20 DNL', SLOVAK: 'Slovak Extraliga'
};
const isSenior = (p) => SENIOR.includes(p?.from) || !!(p?.clubLeague && !isAmateurLeague(p.clubLeague));

/** His size, his hand, last season's numbers and the scouts' grades, for the combine card. from: where he played. */
export function profileOf(man, from, rand = Math.random) {
  const g = man.pos === 'G';
  const d = man.pos === 'LD' || man.pos === 'RD';
  const kind = g ? 'goalie' : man.archetype;
  const inches = Math.round((g ? 74 : d ? 73 : 71) + (rand() - 0.5) * 6 - (man.age < 17 ? 1 : 0));
  const lbs = Math.round(inches * 2.55 + (man.age - 16) * 6 + (kind === 'Power Forward' || kind === 'Shutdown' ? 12 : 0) + (rand() - 0.5) * 16);
  const minor = /AAA|Prep|U1[5-8]|High School/.test(from);
  const senior = SENIOR.includes(from);
  const gp = Math.round(minor ? 28 + rand() * 14 : senior ? 18 + rand() * 30 : 52 + rand() * 16);
  // How good he is for his age decides how much he stands out.
  const lift = clampN(0.7 + (man.peak - 78) / 35, 0.35, 1.6);
  let line;
  if (g) {
    const sv = clampN(0.885 + (man.peak - 80) / 500 + (rand() - 0.5) * 0.02, 0.86, 0.94);
    line = { gp: Math.round(gp * 0.7), sv: sv.toFixed(3).replace(/^0/, ''), gaa: clampN(3.5 - (sv - 0.885) * 28 + (rand() - 0.5) * 0.4, 1.6, 4.5).toFixed(2) };
  } else {
    const pts = Math.round(gp * clampN((PPG[kind] || 0.7) * lift * (minor ? 1.6 : senior ? 0.3 : 1) * (0.85 + rand() * 0.3), 0.05, 2.8));
    const gl = Math.round(pts * (GOAL_SHARE[kind] ?? 0.45) * (0.85 + rand() * 0.3));
    line = { gp, g: gl, a: pts - gl, pts };
  }
  // Grades out of 99: his best skill near his ceiling, the rest a little under it.
  const grades = (GRADES[kind] || GRADES['Two-Way']).map((w, k) => ({
    name: (g ? GOALIE_ATTRS : SKATER_ATTRS)[k], value: Math.round(clampN((man.ovr + (man.peak - man.ovr) * 0.45) * w + (1 - w) * 55 + (rand() - 0.5) * 8, 35, 95))
  }));
  const hand = g ? (rand() < 0.85 ? 'Catches L' : 'Catches R') : man.pos === 'LD' || man.pos === 'LW' ? (rand() < 0.75 ? 'Shoots L' : 'Shoots R') : man.pos === 'RD' || man.pos === 'RW' ? (rand() < 0.65 ? 'Shoots R' : 'Shoots L') : (rand() < 0.6 ? 'Shoots L' : 'Shoots R');
  return { height: `${Math.floor(inches / 12)}'${inches % 12}"`, weight: `${lbs} lb`, hand, from, line, grades };
}

// Where a kid played last season, to match where he's from: an American at
// a CHL draft comes from US hockey, not the GTHL, and an NHL prospect from his
// own country's junior or men's leagues.
const FROM_ABROAD = {
  OHL: ['Michigan U16 AAA', 'Pennsylvania U16 AAA', 'T1EHL U16'],
  QMJHL: ['New England Prep', 'New England U16 AAA'],
  WHL: ['T1EHL U15', 'AYHL U15', 'Minnesota U15 AAA']
};
const NHL_FROM = {
  CAN: ['OHL', 'OHL', 'WHL', 'WHL', 'QMJHL', 'NCAA'], USA: ['USHL', 'USHL', 'NCAA', 'NCAA', 'OHL', 'USNTDP'],
  SWE: ['U20 Nationell', 'SHL'], FIN: ['U20 SM-sarja', 'Liiga'], RUS: ['MHL', 'KHL'], CZE: ['Czech U20', 'Czech Extraliga'],
  SVK: ['Slovak U20'], SUI: ['Swiss U20-Elit', 'National League'], GER: ['U20 DNL', 'DEL']
};
// The club list behind each NHL feeder, so a prospect comes from a real team.
// Feeders with no list of their own (the NTDP, a Czech or Slovak U20 side)
// show the league alone.
const FEEDER_POOL = {
  OHL: 'OHL', WHL: 'WHL', QMJHL: 'QMJHL', NCAA: 'NCAA', USHL: 'USHL', 'U20 Nationell': 'J20', SHL: 'SHL',
  'U20 SM-sarja': 'U20', Liiga: 'LIIGA', MHL: 'MHL', KHL: 'KHL', 'Czech Extraliga': 'CZECH', 'National League': 'SWISS', DEL: 'DEL'
};
const clubWords = (t, league) => t && { club: t.city && t.name && !t.name.includes(t.city) ? `${t.city} ${t.name}` : t.name, clubId: t.id, clubLeague: league };
function feederClub(from, rand) {
  const pool = FEEDER_POOL[from] ? getOpponentPool(FEEDER_POOL[from]) || [] : [];
  return clubWords(pool[Math.floor(rand() * pool.length)], FEEDER_POOL[from]);
}
// What a real one did last season, for his card. A kid of sixteen hasn't
// played one yet, so his is made up like the rest of them.
function seasonOf(man, s) {
  if (man.pos !== 'G') return { gp: s.gp, g: s.g, a: s.a, pts: s.pts };
  return { gp: s.gp, sv: (s.saves / s.shots).toFixed(3).replace(/^0/, ''), gaa: ((s.shots - s.saves) / s.gp).toFixed(2) };
}
function feederFor(key, nat, rand) {
  if (key === 'NHL') return pick(NHL_FROM[nat] || ['MHL', 'Czech U20'], rand);
  if (nat === 'USA' && FROM_ABROAD[key]) return pick(FROM_ABROAD[key], rand);
  return pick(DRAFTS[key].feeders, rand);
}

// One kid: rated as a junior (the scale the rest of the room uses), named and
// from the country his league says.
// North America's leagues have no country of their own in the game's tables,
// so a draft there names its kids for the region it drafts from.
const REGION = { OHL: 'CAN', WHL: 'CAN', QMJHL: 'CAN', USHL: 'USA' };

function kidOf(id, { pos, strength, age, natLeague, avoid, find }) {
  const man = makeMan(id, { pos, strength, slot: 0, size: 4, league: 'OHL', age, avoid, find });
  if (man.worldId) return man;
  const want = REGION[natLeague];
  if (want) return { ...man, ...nameForNat(want, { league: natLeague, avoid }) };
  // A European league's own kids, mostly from its country. An import is never
  // a North American, by rule.
  let n = nameForRoom(natLeague, avoid);
  for (let k = 0; k < 20 && ['CAN', 'USA'].includes(n.nat); k++) n = nameForRoom(natLeague, avoid);
  return { ...man, ...n };
}

/**
 * Three kids for one decision. key is a DRAFTS key or 'ACADEMY'. pickShare is
 * where the pick falls, 0 for the first overall and 1 for the last: the higher
 * the pick, the better the kids. scouting is the coach's Scouting attribute.
 * league is the club's (an academy's kids are from its country). noSixteen
 * keeps sixteen-year-olds off an Import Draft board. taken is the men already
 * at the club, so a kid doesn't share a surname with one. real is where the
 * kids come from in the world (realKids), if they do.
 */
export function prospectsFor(key, { league, pickShare = 0.5, year, scouting = 50, noSixteen = false, taken = [], real = null, rand = Math.random }) {
  const d = DRAFTS[key];
  const academy = key === 'ACADEMY' ? academyOf(league) : null;
  const positions = real?.positions || ['C', 'LW', 'RW', 'LD', 'RD', 'G'].sort(() => rand() - 0.5).slice(0, 3);
  // A better scout finds better kids at the same pick. Most kids taken at a
  // junior draft never make it, so its top end sits below the NHL's.
  const base = (key === 'NHL' ? 0.85 : key === 'ACADEMY' || key === 'IMPORT' ? 0.7 : 0.75) - 0.6 * pickShare + (scouting - 50) / 200;
  const avoid = new Set(taken.map(m => surnameOf(m.name)));
  const kids = positions.map((pos, k) => {
    let age; let natLeague; let from;
    if (academy) {
      age = 17 + Math.floor(rand() * 3); natLeague = academy.nat; from = pick(academy.from, rand);
    } else if (key === 'IMPORT') {
      // Sixteen to twenty; the older ones are as often from a men's team.
      age = (noSixteen ? 17 : 16) + Math.floor(rand() * (noSixteen ? 4 : 5));
      const [lg, name] = pick(age >= 19 && rand() < 0.5 ? d.senior : d.sources, rand);
      natLeague = lg; from = name;
    } else {
      age = d.ages[0] + Math.floor(rand() * (d.ages[1] - d.ages[0] + 1));
      natLeague = pick(d.nat, rand);
    }
    // A younger kid is further from what he'll be.
    const strength = base + (rand() - 0.5) * 0.15 - (16 - Math.min(age, 16)) * 0.06 + (Math.max(age, 17) - 17) * 0.04;
    const { season, from: at, ...man } = kidOf(`d${year}${key}${k}`, { pos, strength, age, natLeague, avoid, find: real?.find });
    avoid.add(surnameOf(man.name));
    const played = season || at;
    const club = played && clubWords(getOpponentPool(played.league)?.find(t => t.id === played.team), played.league);
    if (played) from = FEEDER_NAME[played.league] || LEAGUE_CONFIG[played.league]?.label || played.league;
    from ||= feederFor(key, man.nat, rand);
    const kind = pos === 'G' ? 'goalie' : man.archetype;
    const notes = NOTES[kind] || NOTES['Two-Way'];
    const kid = { man: { ...man, trust: 50 }, perks: [pick(notes, rand), pick(COMBINE, rand)], flaws: [pick(WORRIES[kind] || WORRIES['Two-Way'], rand)], ceiling: ceilingOf(man.peak), profile: { ...profileOf(man, from, rand), ...(played ? club : key === 'NHL' && feederClub(from, rand)), ...(season && { line: seasonOf(man, season) }) } };
    return { ...kid, ...standingOf(key, kid, rand) };
  });
  // The one furthest short of his ceiling is the project, if he's far enough.
  const gap = (k) => k.man.peak - k.man.ovr;
  const rawest = kids.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  if (gap(rawest) >= 22) rawest.flaws.push(RAW);
  return kids;
}

/**
 * Who's really there to be taken, for a decision about kids the world has:
 * { find, positions } for prospectsFor, or null for the ones it doesn't. pick
 * is where his club picks. At the NHL draft it's three of the men called from
 * there on, and a good scout knows which of them will be the better players.
 */
export function realKids(player, key, { league, team, pick: at, scouting = 50, noSixteen = false, rand = Math.random }) {
  if (key === 'NHL') {
    const eye = Math.max(0, scouting - 50) / 45;
    const called = calledThisJune(player);
    const three = called.slice(Math.min(at - 1, called.length - 3), at + 11)
      .map(m => [m.peak * eye + rand() * 12, m]).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, m]) => m);
    // One after another, in the order prospectsFor asks for their positions.
    const left = [...three];
    const next = ({ pos }) => { const him = left.shift(); return lookFor(player, m => m === him)({ pos, ovr: 0 }); };
    return three.length < 3 ? null : { positions: three.map(m => m.pos), find: next };
  }
  if (key === 'IMPORT') {
    return { find: lookFor(player, m => m.age >= (noSixteen ? 17 : 16) && m.age <= 20 && !['CAN', 'USA'].includes(m.nat) && (!m.now || !!LEAGUE_COUNTRY[m.now.league])) };
  }
  if (key !== 'ACADEMY') return null;
  const own = new Map(Object.keys(LEAGUE_CONFIG).filter(lg => LEAGUE_COUNTRY[lg] === LEAGUE_COUNTRY[league] && isAmateurLeague(lg))
    .flatMap(lg => getOpponentPool(lg).filter(t => t.seniorId === team).map(t => [t.id, lg])));
  return { find: lookFor(player, m => m.age >= 17 && m.age <= 19 && own.has(m.now?.team) && own.get(m.now.team) === m.now.league) };
}

// How willing he is to report, and how likely he is to say no if he's taken.
export const WILL = {
  eager: { label: 'Wants to come', tone: 'green', refuses: 0 },
  open: { label: 'Might come', tone: 'amber', refuses: 0.2 },
  reluctant: { label: 'Would rather not', tone: 'red', refuses: 0.55 }
};
const nth = (n) => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`;
const clubIn = (league, rand) => { const pool = getOpponentPool(league) || []; return pool[Math.floor(rand() * pool.length)]?.id; };
const weighted = (table, rand) => { const r = rand(); let t = 0; for (const [k, w] of table) { t += w; if (r < t) return k; } return table.at(-1)[0]; };

/**
 * Who else holds his rights, and whether he wants to come. key is the
 * decision; the drafts' order decides what's already happened by then.
 * Returns { rights: [{ league, team, label }], will: { level, reason } | null }.
 */
function standingOf(key, kid, rand) {
  const from = kid.profile?.from;
  const american = kid.man.nat === 'USA';
  if (key === 'IMPORT') {
    const senior = isSenior(kid.profile);
    const line = 1 + Math.floor(rand() * 4);
    let level; let reason;
    if (kid.man.age <= 16) {
      level = rand() < 0.5 ? 'open' : 'reluctant';
      reason = "His family isn't sure about sending a sixteen-year-old across the ocean.";
    } else if (senior && line <= 2) {
      level = rand() < 0.6 ? 'reluctant' : 'open';
      reason = level === 'reluctant'
        ? `Plays on the ${nth(line)} line for his men's team in the ${from}, and doesn't want third-line minutes in Canada.`
        : `Plays big minutes with the men in the ${from}, but his agent likes the CHL as a road to the NHL draft.`;
    } else if (senior) {
      level = rand() < 0.6 ? 'eager' : 'open';
      reason = level === 'eager'
        ? `Gets ${nth(line)}-line minutes with the men in the ${from} and wants a bigger role.`
        : `Hardly plays with the men in the ${from}, but his club wants to keep him.`;
    } else {
      level = weighted([['eager', 0.45], ['open', 0.45], ['reluctant', 0.1]], rand);
      reason = level === 'eager' ? (rand() < 0.5 ? 'Wants to learn the smaller ice the NHL plays on.' : 'His agent sees the CHL as the quickest road to the NHL draft.')
        : level === 'open' ? 'His club wants him in its U20 team another year, and he hasn\'t decided.'
          : "Likes it at home, where he'd be one of the best players in his league next season.";
    }
    return { rights: [], will: { level, reason } };
  }
  // An American at a June CHL draft: a USHL club may have taken him in May.
  if ((key === 'OHL' || key === 'QMJHL') && american && rand() < 0.55) {
    const team = clubIn('USHL', rand);
    const round = 1 + Math.floor(rand() * 15);
    const level = weighted([['eager', 0.3], ['open', 0.45], ['reluctant', 0.25]], rand);
    const reason = level === 'eager' ? "Wants major junior, and since 2025 it doesn't cost him his NCAA eligibility."
      : level === 'open' ? 'Weighing his USHL club against you. Either way, he can still play college hockey.'
        : 'Has a college commitment, and his family likes the USHL route.';
    return { rights: [{ league: 'USHL', team, label: `USHL Phase I, ${nth(round)} round, in May` }], will: { level, reason } };
  }
  if (key === 'USHL1') {
    // Taken in the WHL draft a year ago, at fifteen, or from OHL country,
    // where the OHL can still take him in June.
    const r = rand();
    if (r < 0.2) {
      const team = clubIn('WHL', rand);
      const level = rand() < 0.5 ? 'open' : 'reluctant';
      return { rights: [{ league: 'WHL', team, label: `WHL Prospects Draft, ${nth(1 + Math.floor(rand() * 15))} round, last spring` }], will: { level, reason: level === 'open' ? 'His WHL club wants him in camp, and he wants to see both.' : 'His WHL club has a spot for him at sixteen, and he wants it.' } };
    }
    if (r < 0.45) return { rights: [], will: { level: 'open', reason: "He's from OHL country, and the OHL drafts in June. If they take him, he'll have a choice." } };
    return { rights: [], will: null };
  }
  if (key === 'USHL2' && rand() < 0.3) {
    const lg = weighted([['OHL', 0.4], ['WHL', 0.35], ['QMJHL', 0.25]], rand);
    const team = clubIn(lg, rand);
    const level = weighted([['eager', 0.4], ['open', 0.4], ['reluctant', 0.2]], rand);
    const reason = level === 'eager' ? 'Never wanted major junior. He\'s going the USHL and college route.'
      : level === 'open' ? `His ${lg} club still holds his rights and keeps calling.` : `His ${lg} club has offered him a roster spot this fall.`;
    return { rights: [{ league: lg, team, label: `They took him in the ${lg} draft at age ${lg === 'WHL' ? '15' : '16'}` }], will: { level, reason } };
  }
  return { rights: [], will: null };
}

/** The old name, for a combine of one decision. */
export const combineProspects = ({ league, ...rest }) => prospectsFor(league, { league, ...rest });

/**
 * Where the club picks once a lottery has run. The OHL draws for first overall
 * among the clubs that missed the playoffs; the WHL draws for the whole first
 * round, and nobody jumps more than two places. The QMJHL and the USHL go
 * straight by the standings. Returns { pick, note }.
 */
export function lotteryPick(key, { pick: at, missedPlayoffs, clubs, rand = Math.random }) {
  const lottery = DRAFTS[key]?.lottery;
  if (!lottery || !missedPlayoffs) return { pick: at, note: null };
  if (lottery === 'first') {
    const pool = Math.max(2, Math.round(clubs * 0.4));
    if (rand() < 1 / pool) return { pick: 1, note: at === 1 ? 'You won the lottery and kept first overall.' : `You won the lottery for first overall, up from ${at}.` };
    // Someone behind him won it, and everyone ahead of the winner moves down one.
    if (at < pool && rand() < (pool - at) / pool) return { pick: at + 1, note: `A club behind you won the lottery for first overall, so you pick ${at + 1} instead of ${at}.` };
    return { pick: at, note: null };
  }
  const r = rand();
  const moved = r < 0.12 ? -2 : r < 0.3 ? -1 : r < 0.5 ? 1 : 0;
  const now = Math.max(1, Math.min(clubs, at + moved));
  return { pick: now, note: now < at ? `The lottery moved you up from ${at} to ${now}.` : now > at ? `Clubs behind you jumped in the lottery, so you drop from ${at} to ${now}.` : null };
}

/**
 * When a pick plays for the club. A CHL pick plays a bridge season below
 * major junior unless he's ready at sixteen (in the OHL, only while the club
 * has fewer than four sixteen-year-olds); a WHL pick always does, since he's
 * fifteen. A Phase I pick waits a year or two, and an NHL pick comes when he's
 * good enough, if he ever is (utils/market). Phase II picks, imports, the
 * NTDP's kids and academy call-ups play now.
 * Returns { arrives, bridge } with bridge the words for where he plays first.
 */
export function arrivalOf(key, { kid, year, men = [], rand = Math.random }) {
  const ready = kid.man.ovr >= 62;
  const sixteens = men.filter(m => !m.gone && m.age <= 16).length;
  if (key === 'OHL') return ready && sixteens < 4 ? { arrives: year, bridge: null } : { arrives: year + 1, bridge: 'Junior A in the OJHL' };
  if (key === 'QMJHL') return ready ? { arrives: year, bridge: null } : { arrives: year + 1, bridge: 'Quebec M18 AAA' };
  if (key === 'WHL') return { arrives: year + 1, bridge: rand() < 0.5 ? 'U18 prep' : 'Junior A in the BCHL' };
  if (key === 'USHL1') return { arrives: year + (kid.man.ovr >= 60 || rand() < 0.5 ? 1 : 2), bridge: kid.profile?.from || 'his midget team' };
  if (key === 'NHL') return { arrives: null, bridge: null };
  return { arrives: year, bridge: null };
}

/** The imports on a roster: anyone not from Canada or the US. */
export const importsOn = (men = []) => men.filter(m => !m.gone && !['CAN', 'USA'].includes(m.nat));

/**
 * He backs one; the GM takes him or goes his own way. An academy call-up and
 * the NTDP's last spot are the coach's own call. Returns the kid taken, when
 * he plays for the club, and the roster entry (club is 'league:team').
 */
export function draftPick({ key = 'NHL', prospects, backed, owner, year, men, club, rand = Math.random }) {
  const follows = key === 'ACADEMY' || key === 'NTDP' || gmFollows(owner, rand);
  const others = prospects.filter((_, i) => i !== backed);
  const chosen = follows ? prospects[backed] : pick(others, rand);
  const { arrives, bridge } = arrivalOf(key, { kid: chosen, year, men, rand });
  // A kid who'd rather go elsewhere sometimes does; the club keeps his rights.
  const refused = !!chosen.will && rand() < WILL[chosen.will.level].refuses;
  return { follows, chosen, bridge, refused, entry: refused ? null : { man: chosen.man, drafted: year, arrives, backed: follows, club } };
}

/**
 * A tender, offered before the draft: if he signs, he's the club's. Before
 * Phase I it costs the first two picks; before Phase II, the first. A kid who
 * wants to come signs more often, and so does one a well-known coach asks.
 */
export function offerTender({ key = 'USHL1', prospects, i, reputation = 0, year, club, rand = Math.random }) {
  const will = prospects[i].will?.level;
  const signs = rand() < 0.45 + Math.min(0.3, reputation / 2000) + (will === 'eager' ? 0.15 : will === 'reluctant' ? -0.3 : 0);
  if (!signs) return { signs, chosen: prospects[i] };
  const { arrives, bridge } = arrivalOf(key, { kid: prospects[i], year, rand });
  return { signs, chosen: prospects[i], bridge, entry: { man: prospects[i].man, drafted: year, arrives, backed: true, club } };
}

/** The import's club in Europe can refuse the IIHF transfer if he's under a pro contract. */
export const transferBlocked = (kid, rand = Math.random) => isSenior(kid.profile) && rand() < 0.2;
