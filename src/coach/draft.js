// THE COMBINE.
//
// Clubs that draft (the NHL, the three CHL leagues and the USHL) send their
// coach to watch the kids they could take with their pick. He backs one, and
// the GM usually listens. The kid joins the roster later: two seasons on for
// an NHL pick, the next season for a junior one.
import { makeMan } from '../utils/roster';
import { gmFollows } from './engine';

export const DRAFT_LEAGUES = ['NHL', 'OHL', 'WHL', 'QMJHL', 'USHL'];
const AGE = { NHL: 18, USHL: 17 };
const WAIT = { NHL: 2 };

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

// Where a kid played last season: a junior league for the NHL draft, the
// minor-hockey level the junior leagues draft from.
const FEEDERS = { NHL: ['OHL', 'WHL', 'QMJHL', 'USHL', 'J20 Nationell', 'U20 SM-sarja'], OHL: ['U16 AAA'], WHL: ['U16 AAA'], QMJHL: ['U18 AAA'], USHL: ['U18 AAA', 'USHS Prep'] };
// Points a game for his kind of player in a junior league; minor hockey scores more.
const PPG = { Sniper: 1.1, Playmaker: 1.1, 'Power Forward': 0.9, 'Two-Way': 0.75, 'Puck-Mover': 0.7, Shutdown: 0.3 };
const GOAL_SHARE = { Sniper: 0.6, Playmaker: 0.3, 'Puck-Mover': 0.25, Shutdown: 0.25 };
// What the scouts grade, by kind of player: the skill each one leans on most first.
const GRADES = {
  goalie: [['Reflexes', 1], ['Positioning', 0.9], ['Rebounds', 0.8], ['Compete', 0.9]],
  Sniper: [['Shot', 1], ['Skating', 0.9], ['Vision', 0.75], ['Compete', 0.75]],
  Playmaker: [['Vision', 1], ['Skating', 0.9], ['Shot', 0.75], ['Compete', 0.75]],
  'Power Forward': [['Compete', 1], ['Shot', 0.85], ['Skating', 0.75], ['Vision', 0.75]],
  'Two-Way': [['Hockey sense', 1], ['Compete', 0.9], ['Skating', 0.85], ['Shot', 0.75]],
  'Puck-Mover': [['Skating', 1], ['Vision', 0.95], ['Defending', 0.75], ['Compete', 0.8]],
  Shutdown: [['Defending', 1], ['Compete', 0.95], ['Skating', 0.8], ['Vision', 0.7]]
};
const clampN = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

/** His size, his hand, last season's numbers and the scouts' grades, for the combine card. */
export function profileOf(man, league, rand = Math.random) {
  const g = man.pos === 'G';
  const d = man.pos === 'LD' || man.pos === 'RD';
  const kind = g ? 'goalie' : man.archetype;
  const inches = Math.round((g ? 74 : d ? 73 : 71) + (rand() - 0.5) * 6 - (man.age < 17 ? 1 : 0));
  const lbs = Math.round(inches * 2.55 + (man.age - 16) * 6 + (kind === 'Power Forward' || kind === 'Shutdown' ? 12 : 0) + (rand() - 0.5) * 16);
  const from = pick(FEEDERS[league] || FEEDERS.OHL, rand);
  const minor = /AAA|Prep/.test(from);
  const gp = Math.round(minor ? 28 + rand() * 14 : 52 + rand() * 16);
  // How good he is for his age decides how much he stands out.
  const lift = clampN(0.7 + (man.peak - 78) / 35, 0.35, 1.6);
  let line;
  if (g) {
    const sv = clampN(0.885 + (man.peak - 80) / 500 + (rand() - 0.5) * 0.02, 0.86, 0.94);
    line = { gp: Math.round(gp * 0.7), sv: sv.toFixed(3).replace(/^0/, ''), gaa: clampN(3.5 - (sv - 0.885) * 28 + (rand() - 0.5) * 0.4, 1.6, 4.5).toFixed(2) };
  } else {
    const pts = Math.round(gp * clampN((PPG[kind] || 0.7) * lift * (minor ? 1.6 : 1) * (0.85 + rand() * 0.3), 0.1, 2.8));
    const gl = Math.round(pts * (GOAL_SHARE[kind] ?? 0.45) * (0.85 + rand() * 0.3));
    line = { gp, g: gl, a: pts - gl, pts };
  }
  // Grades out of 99: his best skill near his ceiling, the rest a little under it.
  const grades = (GRADES[kind] || GRADES['Two-Way']).map(([name, w]) => ({
    name, value: Math.round(clampN((man.ovr + (man.peak - man.ovr) * 0.45) * w + (1 - w) * 55 + (rand() - 0.5) * 8, 35, 95))
  }));
  const hand = g ? (rand() < 0.85 ? 'Catches L' : 'Catches R') : man.pos === 'LD' || man.pos === 'LW' ? (rand() < 0.75 ? 'Shoots L' : 'Shoots R') : man.pos === 'RD' || man.pos === 'RW' ? (rand() < 0.65 ? 'Shoots R' : 'Shoots L') : (rand() < 0.6 ? 'Shoots L' : 'Shoots R');
  return { height: `${Math.floor(inches / 12)}'${inches % 12}"`, weight: `${lbs} lb`, hand, from, line, grades };
}

/**
 * Three kids the club could take with its pick. pickShare is where the pick
 * falls, 0 for the first overall and 1 for the last: the higher the pick, the
 * better the kids. scouting is the coach's Scouting attribute.
 */
export function combineProspects({ league, pickShare, year, scouting = 50, rand = Math.random }) {
  const positions = ['C', 'LW', 'RW', 'LD', 'RD', 'G'].sort(() => rand() - 0.5).slice(0, 3);
  // A better scout finds better kids at the same pick.
  // Most kids taken at a junior draft never make it, so its top end sits
  // below the NHL's.
  const strength = (league === 'NHL' ? 0.85 : 0.75) - 0.6 * pickShare + (scouting - 50) / 200;
  const kids = positions.map((pos, k) => {
    // Drawn as a junior player, since that's what he is today.
    const man = makeMan(`d${year}${k}`, { pos, strength: strength + (rand() - 0.5) * 0.15, slot: 0, size: 4, league: 'OHL', age: AGE[league] || 16 });
    const kind = pos === 'G' ? 'goalie' : man.archetype;
    const notes = NOTES[kind] || NOTES['Two-Way'];
    return { man: { ...man, trust: 50 }, perks: [pick(notes, rand), pick(COMBINE, rand)], flaws: [pick(WORRIES[kind] || WORRIES['Two-Way'], rand)], ceiling: ceilingOf(man.peak), profile: profileOf(man, league, rand) };
  });
  // The one furthest short of his ceiling is the project, if he's far enough.
  const gap = (k) => k.man.peak - k.man.ovr;
  const rawest = kids.reduce((a, b) => (gap(b) > gap(a) ? b : a));
  if (gap(rawest) >= 22) rawest.flaws.push(RAW);
  return kids;
}

/** He backs one; the GM takes him or goes his own way. Returns the prospect drafted. */
export function draftPick({ prospects, backed, owner, league, year, rand = Math.random }) {
  const follows = gmFollows(owner, rand);
  const others = prospects.filter((_, i) => i !== backed);
  const chosen = follows ? prospects[backed] : pick(others, rand);
  return { follows, chosen, entry: { man: chosen.man, drafted: year, arrives: year + (WAIT[league] || 1), backed: follows } };
}
