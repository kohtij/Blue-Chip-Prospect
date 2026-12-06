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
    return { man: { ...man, trust: 50 }, perks: [pick(notes, rand), pick(COMBINE, rand)], flaws: [pick(WORRIES[kind] || WORRIES['Two-Way'], rand)], ceiling: ceilingOf(man.peak) };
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
