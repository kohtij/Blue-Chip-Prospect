// WHERE EVERYBODY GOES AT THE BENCH.
//
// The moves the three games on the whole rink share (Matchups, Change on the
// Fly, Pull the Goalie). The rink is 200 by 100, BenchRink shows 136 of it at a
// time, and the benches sit below the near boards either side of the red line.
import { along, easeBoth, easeOut, mix, span } from '../utils/play.js';
import { PULL_LATE, PULL_START, possessionAt } from './minigameLogic.js';

/** The gate in the boards at your bench, and at theirs. */
export const GATE = [82, 95];
export const THEIR_GATE = [118, 95];
/** Six places on your bench, left to right. */
export const seat = (i) => [67.5 + i * 5.7, 106];

/** Kept on the ice. */
export const keep = ([x, y]) => [Math.max(8, Math.min(192, x)), Math.max(8, Math.min(91, y))];

/** How far along the camera is with the puck at x. It moves half as far as the puck, so the puck is always seen to travel. */
export const camFor = (x) => Math.max(0, Math.min(64, (x - 30) * 0.55));

// A change goes over the boards all along the bench: three men go on, and three
// come off just to the right of them.
const HOP = [70, 81, 92];
const REST = [75.6, 86.6, 96.6];
export const waiting = (i) => [HOP[i], 106];
/** Man i coming off from p, k of the way through. */
export const comingOff = (p, k, i) => {
  const boards = [REST[i], 95];
  return k < 0.66 ? along(p, boards, easeBoth(k / 0.66)) : along(boards, [REST[i], 106], easeOut((k - 0.66) / 0.34));
};
/** Man i going on, to p. */
export const goingOn = (p, k, i) => {
  const boards = [HOP[i], 94];
  return k < 0.3 ? along(waiting(i), boards, easeOut(k / 0.3)) : along(boards, p, easeBoth((k - 0.3) / 0.7));
};
/** How big a man is drawn: smaller once he's sat down. */
export const sizeAt = (y, r = 5) => mix(r, 3, span(y, 92, 105));

// ── Pull the goalie: all ten skaters ────────────────────────────────────────
//
// Where both fives are, off where the puck is. The first of each five has it
// when his side does.
const US = [[-6, 0], [-20, -20], [-20, 20], [-42, -14], [-42, 16]];
const THEM = [[8, 4], [18, -16], [18, 18], [32, -8], [32, 12]];

function placed({ puck: [x, y], who }) {
  const ours = who === 'us';
  // Room round both nets, and the back pair a step behind the front three.
  const room = ([px, py], i) => keep([Math.max(i > 2 ? 37 : 26, Math.min(i > 2 ? 163 : 174, px)), py]);
  return {
    puck: [x, y],
    us: US.map(([dx, dy], i) => (i === 0 && ours ? keep([x - 5.6, y + 1]) : room([x + (ours ? dx : -dx * 0.5 - 24), 50 + (y - 50) * 0.45 + dy], i))),
    them: THEM.map(([dx, dy], i) => (i === 0 && !ours ? keep([x + 5.6, y + 1]) : room([x + (ours ? dx : dx * 0.9 + 4), 50 + (y - 50) * 0.5 + dy], i)))
  };
}

const STEP = 20;   // ms between the places worked out ahead
/**
 * The whole last two and a half minutes, worked out before the first frame:
 * everybody skates toward where the play has gone, so nobody jumps when the
 * puck changes hands.
 */
export function pullTrack(segs, msPerSec) {
  const track = [placed(possessionAt(segs, PULL_START))];
  const lag = (p, q, tau) => along(p, q, 1 - Math.exp(-STEP / tau));
  for (let t = STEP; t <= (PULL_START - PULL_LATE) * msPerSec + STEP; t += STEP) {
    const to = placed(possessionAt(segs, PULL_START - t / msPerSec));
    const at = track.at(-1);
    track.push({
      puck: lag(at.puck, to.puck, 110),
      us: at.us.map((p, i) => lag(p, to.us[i], i ? 420 : 130)),
      them: at.them.map((p, i) => lag(p, to.them[i], i ? 420 : 130))
    });
  }
  return track;
}
/** Everybody's place, t ms in. */
export function onTrack(track, t) {
  const n = Math.max(0, Math.min(track.length - 1, t / STEP));
  const a = track[Math.floor(n)];
  const b = track[Math.ceil(n)];
  const k = n - Math.floor(n);
  const both = (p, q) => along(p, q, k);
  return { puck: both(a.puck, b.puck), us: a.us.map((p, i) => both(p, b.us[i])), them: a.them.map((p, i) => both(p, b.them[i])) };
}
