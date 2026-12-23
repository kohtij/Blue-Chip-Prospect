// Every clip in the film room, run from start to finish: nobody missing, nobody
// standing on anybody, and a puck that never jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { COACH_CLIPS, GOALIE_CLIPS, SKATER_CLIPS } from '../data/filmClips.js';
import { cast, filmAt, lengthOf, traceOf } from './filmPlay.js';

const RUNS = Object.entries({ SKATER_CLIPS, GOALIE_CLIPS, COACH_CLIPS })
  .flatMap(([name, list]) => list.flatMap((clip, i) => ['tape', 'right', 'wrong'].map(run => ({ id: `${name} ${i} ${run}`, clip, acts: clip[run], run }))));

const apart = (at) => {
  const men = Object.entries(at);
  let least = [99, ''];
  men.forEach(([a, p], i) => men.slice(i + 1).forEach(([b, q]) => {
    const d = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (d < least[0]) least = [d, `${a} and ${b}`];
  }));
  return least;
};

test('every clip has one right answer and a play for each way it can go', () => {
  [...SKATER_CLIPS, ...GOALIE_CLIPS, ...COACH_CLIPS].forEach(c => {
    assert.equal(c.options.filter(o => o.isCorrect).length, 1, c.frame);
    assert.ok(c.right.length && c.wrong.length, c.frame);
  });
});

test('every act names somebody in the clip, and takes time', () => {
  RUNS.forEach(({ id, clip, acts }) => {
    const all = cast(clip);
    acts.forEach(([who, a, b, to]) => {
      assert.ok(['p', 'goal', 'hit'].includes(who) || all[who], `${id}: ${who}`);
      if (typeof to === 'string') assert.ok(all[to], `${id}: ${to}`);
      assert.ok(b > a && b <= 1750, `${id}: ${who} ${a} to ${b}`);
    });
  });
});

test('nobody stands on anybody, and the puck never jumps', () => {
  const bad = [];
  RUNS.forEach(({ id, clip, acts, run }) => {
    const end = lengthOf(acts) + 100;
    [0, end].forEach(t => { const [d, who] = apart(filmAt(clip, acts, t).at); if (d < 6.4) bad.push(`${id} at ${t}: ${who} ${d.toFixed(1)}`); });
    let was = filmAt(clip, acts, 0).puck;
    for (let t = 20; t <= end; t += 20) {
      const now = filmAt(clip, acts, t).puck;
      assert.ok(now.every(Number.isFinite), id);
      const step = Math.hypot(now[0] - was[0], now[1] - was[1]);
      if (step > 6) bad.push(`${id} puck jumps ${step.toFixed(1)} at ${t}`);
      was = now;
    }
    if (run === 'tape') acts.forEach((_, i) => assert.ok(!/NaN|undefined/.test(traceOf(clip, acts, i, 1)), id));
  });
  assert.deepEqual(bad, []);
});
