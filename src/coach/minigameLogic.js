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
export const SHIFTS = 5;
export const ZONE_IN = 132;   // past their blue line, with room
export const RETRIEVED = 178; // their defenceman has it

/** Five shifts: at least one turnover to read, never all of them. */
export function makeShifts(rand = Math.random) {
  const turn = Array.from({ length: SHIFTS }, () => rand() < 0.3);
  if (!turn.some(Boolean)) turn[Math.floor(rand() * SHIFTS)] = true;
  if (turn.every(Boolean)) turn[0] = false;
  return turn.map(t => ({ turnover: t, speed: 0.75 + rand() * 0.5 }));
}

/** Whether a change with the puck at x was the right one for this shift. */
export const goodChange = (shift, x) => !shift.turnover && x >= ZONE_IN && x <= RETRIEVED;
