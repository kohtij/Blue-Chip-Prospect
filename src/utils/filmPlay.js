// THE TAPE IN THE FILM ROOM, MOVING.
//
// A clip (data/filmClips) says where everybody stands, what the other side does
// (`tape`), and what comes of the right call and the wrong one. This works out
// where they all are at any moment of it. Kept apart from the drawing so the
// tests can run every clip.
//
// Players are o0, o1... (theirs), m0, m1... (yours) and me. An act is
// [who, from ms, to ms, where, extra]:
//   ['m1', 0, 400, [56, 57]]            he skates there
//   ['m1', 0, 400, [30, 70], 'puck']    he takes the puck with him
//   ['p', 0, 300, 'o2', [50, 56]]       the puck goes to his stick, bent through a point
//   ['p', 0, 300, [24, 20]]             the puck goes to a place
//   ['goal', 0, 200, 40]                it's in the net, at that height
//   ['hit', 400, 700, [80, 29]]         two bodies meet there
import { bez } from '../components/rink/geometry.js';
import { along, easeBoth, span } from './play.js';

const REACH = 4.6;
const NET = [90, 39];

/** Everybody in a clip, by name: where he stands and what's written on him. */
export function cast(clip) {
  const all = {};
  (clip.opp || []).forEach(([x, y, label], i) => { all[`o${i}`] = { at: [x, y], label, kind: 'opp' }; });
  (clip.us || []).forEach(([x, y, label], i) => { all[`m${i}`] = { at: [x, y], label, kind: 'mate' }; });
  if (clip.me) all.me = { at: clip.me, label: 'YOU', kind: 'me' };
  return all;
}

// Where a man is at t.
function placeOf(who, acts, all, t) {
  let at = all[who].at;
  for (const [w, a, b, to] of acts) if (w === who && t > a) at = along(at, to, easeBoth(span(t, a, b)));
  return at;
}

// Where his blade is: toward the net his side is going for, and round to the way
// he's heading once he's moving.
function bladeOf(who, acts, all, t, clip) {
  const mine = who[0] !== 'o';
  const right = mine === !!clip.attack;
  const aim = right ? NET : [18, all[who].at[1]];
  const heading = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]);
  let dir = heading(all[who].at, aim);
  let from = all[who].at;
  for (const [w, a, , to] of acts) {
    if (w !== who || t <= a) continue;
    // The short way round.
    const turn = ((heading(from, to) - dir + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    dir += turn * easeBoth(span(t, a, a + 260));
    from = to;
  }
  const at = placeOf(who, acts, all, t);
  return [at[0] + Math.cos(dir) * REACH, at[1] + Math.sin(dir) * REACH];
}

/** Whose stick the puck starts on, or null for a loose one. */
export function holderAt(clip) {
  const all = cast(clip);
  const near = Object.keys(all).map(k => [Math.hypot(all[k].at[0] - clip.puck[0], all[k].at[1] - clip.puck[1]), k]).sort((a, b) => a[0] - b[0])[0];
  return near && near[0] < 5 ? near[1] : null;
}

/** The whole board t ms into a run of acts: where everybody is, the puck, and the net and any hit. */
export function filmAt(clip, acts, t) {
  const all = cast(clip);
  const at = {};
  Object.keys(all).forEach(who => { at[who] = placeOf(who, acts, all, t); });
  let held = holderAt(clip);
  let puck = held ? bladeOf(held, acts, all, t, clip) : clip.puck;
  let loose = clip.puck;
  let back = null; let goal = 0; let hit = null;
  acts.filter(([w, a, , , extra]) => (w === 'p' || w === 'goal' || extra === 'puck') && t > a).sort((x, y) => x[1] - y[1]).forEach(([w, a, b, to, bend]) => {
    if (w !== 'p' && w !== 'goal') { held = w; puck = bladeOf(w, acts, all, t, clip); return; }
    const start = held ? bladeOf(held, acts, all, a, clip) : loose;
    const man = typeof to === 'string' ? to : null;
    const end = man ? bladeOf(man, acts, all, b, clip) : w === 'goal' ? [91.6, to] : to;
    const k = span(t, a, b);
    puck = bez(start, end, bend, k);
    back = k < 1 ? bez(start, end, bend, Math.max(0, k - 0.22)) : null;
    if (k >= 1 && man) puck = bladeOf(man, acts, all, t, clip);
    held = man; loose = end;
    if (w === 'goal') goal = t - b;
  });
  acts.forEach(([w, a, b, to]) => { if (w === 'hit') hit = { at: to, k: span(t, a, b) }; });
  return { at, puck, back, goal, hit };
}

/** How long a run of acts takes. */
export const lengthOf = (acts) => Math.max(0, ...acts.map(a => a[2]));

/** The line a man or the puck takes in one act of the tape, up to k of the way, as a path. */
export function traceOf(clip, acts, i, k) {
  const [w, a, b, , extra] = acts[i];
  const n = 14;
  let d = '';
  for (let s = 0; s <= n; s++) {
    const t = a + (b - a) * (k * s) / n + (s ? 0 : 0.01);
    const at = filmAt(clip, acts, t);
    const [x, y] = w === 'p' || w === 'goal' || extra === 'puck' ? at.puck : at.at[w];
    d += `${s ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return d;
}
