// THE RULES BEHIND THE COACH'S MINIGAMES (Minigames.jsx), kept apart so the
// tests can check them.
import { BLUE_LINE, MID } from '../components/rink/geometry.js';

export const GAME_TITLES = { film: 'The Film Room', challenge: "The Coach's Challenge", whiteboard: 'The Timeout', linechange: 'Change on the Fly' };

// ── The coach's challenge ───────────────────────────────────────────────────
export const FRAMES = 7;
export const SKATER_R = 1.6;
export const PUCK_R = 0.9;

/**
 * One zone entry, frame by frame: where the puck and the attacker are. It's
 * offside if he's all the way over the blue line in a frame where the puck
 * isn't. margin is how close the call is.
 */
export function makeEntry(rand = Math.random, offside = rand() < 0.5, margin = 0.6) {
  const puck = Array.from({ length: FRAMES }, (_, i) => BLUE_LINE - 7 + i * 2.4);
  // The first frame the puck is all the way in.
  const puckIn = puck.findIndex(x => x - PUCK_R > BLUE_LINE);
  // Offside, he's fully over one frame early. Onside, he's just short of it
  // in the frame before the puck is in, and the puck beats him.
  const atFrame = puckIn - 1;
  const there = BLUE_LINE + SKATER_R + (offside ? margin : -margin);
  const skater = Array.from({ length: FRAMES }, (_, i) => there + (i - atFrame) * 2.1);
  const y = MID + (rand() - 0.5) * 20;
  return { puck, skater, y, offside: skater.some((x, i) => x - SKATER_R > BLUE_LINE && puck[i] - PUCK_R <= BLUE_LINE) };
}

// ── Change on the fly ───────────────────────────────────────────────────────
//
// Five shifts, each a short play on the full sheet (x 0 to 200, their blue
// line at 128). The only right moment to change is after the puck has been
// dumped in past their blue line and before their defenceman gets to it.
// Changing while his own man still has the puck, while they're coming back
// the other way, or after they've got it is wrong. Some shifts carry the puck
// in and cycle first, so a puck deep in their end isn't a cue on its own.
export const SHIFTS = 5;
export const THEIR_BLUE = 128;
const lerp = (a, b, t) => a + (b - a) * t;
const lerpPt = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
export const D_HOME = [182, 50];

/**
 * The five shifts. At least one has them picking it off and at least one
 * carries the puck in first. difficulty (0 to 1) shortens the time their
 * defenceman needs to reach a dump-in.
 */
export function makePlays(rand = Math.random, difficulty = 0) {
  const kinds = Array.from({ length: SHIFTS }, () => ({ turnover: rand() < 0.4, carryIn: rand() < 0.45 }));
  if (!kinds.some(k => k.turnover)) kinds[Math.floor(rand() * SHIFTS)].turnover = true;
  if (!kinds.some(k => k.carryIn)) kinds[Math.floor(rand() * SHIFTS)].carryIn = true;
  return kinds.map(k => {
    const pace = 0.85 + rand() * 0.3;
    const y = 32 + rand() * 36;
    const corner = rand() < 0.5 ? 12 : 88;
    const seg = [];
    const add = (kind, ms, from, to) => seg.push({ kind, ms: Math.round(ms * pace), from, to });
    if (k.turnover) {
      add('carry', 1300, [30, y], [100, y]);
      add('steal', 420, [100, y], [100, y]);
      add('back', 1000, [100, y], [48, y]);
      add('regroup', 420, [48, y], [48, y]);
      add('carry', 1200, [48, y], [116, y]);
    } else add('carry', 1600, [30, y], [116, y]);
    let at = [116, y];
    if (k.carryIn) {
      const high = [150, corner < 50 ? y - 16 : y + 16];
      add('enter', 800, at, [168, y]);
      add('cycle', 950, [168, y], high);
      at = high;
    }
    add('dump', 650, at, [193, corner]);
    // Their defenceman's skate to the puck: the window, after the dump.
    seg.push({ kind: 'chase', ms: Math.round(lerp(1050, 600, difficulty)), from: D_HOME, to: [189, corner] });
    return { ...k, seg, total: seg.reduce((n, x) => n + x.ms, 0) };
  });
}

/** Where everything is t ms into a shift, and whether a change now is right. */
export function playAt(play, t) {
  let start = 0;
  let i = 0;
  while (i < play.seg.length - 1 && t >= start + play.seg[i].ms) { start += play.seg[i].ms; i++; }
  const g = play.seg[i];
  const p = Math.max(0, Math.min(1, (t - start) / g.ms));
  const over = t >= play.total;
  const y = g.from[1];
  let puck, carrier, thief = null, d = D_HOME;
  if (g.kind === 'carry' || g.kind === 'enter' || g.kind === 'cycle') {
    puck = lerpPt(g.from, g.to, p);
    carrier = [puck[0] - 4.5, puck[1] + 3.5];
  } else if (g.kind === 'steal') {
    puck = g.from;
    thief = lerpPt([g.from[0] + 14, y - 14], [g.from[0] + 3, y - 2], p);
    carrier = [g.from[0] - 4.5, y + 3.5];
  } else if (g.kind === 'back') {
    puck = lerpPt(g.from, g.to, p);
    thief = [puck[0] + 3, puck[1] - 2];
    carrier = [puck[0] + 9, puck[1] + 5];
  } else if (g.kind === 'regroup') {
    puck = g.from;
    carrier = lerpPt([g.from[0] + 9, y + 5], [g.from[0] - 4.5, y + 3.5], p);
    thief = [g.from[0] + 6, y - 8];
  } else if (g.kind === 'dump') {
    puck = lerpPt(g.from, g.to, p);
    carrier = lerpPt([g.from[0] - 4.5, g.from[1] + 3.5], [g.from[0] + 10, g.from[1] + 3.5], p);
  } else {
    const dump = play.seg[i - 1];
    puck = g.to.map((v, k) => (k === 0 ? v + 4 : v));
    d = over ? g.to : lerpPt(g.from, g.to, p);
    carrier = [dump.from[0] + 10, dump.from[1] + 3.5];
  }
  const window = !over && ((g.kind === 'dump' && puck[0] >= THEIR_BLUE) || g.kind === 'chase');
  return { kind: over ? 'over' : g.kind, puck, carrier, thief, d, window };
}

/** What a change at t ms means: right or wrong, and the line that says why. */
export function changeVerdict(play, t) {
  const at = playAt(play, t);
  if (at.window) return { right: true, text: 'Clean change' };
  const why = {
    carry: 'Too early, you still had the puck', regroup: 'Too early, you still had the puck',
    steal: 'Changed as they picked it off', back: 'Changed into their rush',
    enter: 'Changed with the puck in their end', cycle: 'Changed with the puck in their end',
    dump: "Too early, it wasn't in deep yet", over: 'Too late, tired legs'
  };
  return { right: false, text: why[at.kind] || 'Wrong moment' };
}
