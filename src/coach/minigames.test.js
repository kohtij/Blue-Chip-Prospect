import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLUE_LINE } from '../components/rink/geometry.js';
import { ANSWER, FRAMES, PUCK_R, PULL_EARLY, PULL_LATE, PULL_START, SHIFTS, SKATER_R, THEIR_BLUE, changeVerdict, makeEntry, makeMatchups, makePlays, makePossessions, playAt, possessionAt, pullVerdict } from './minigameLogic.js';
import { onTrack, pullTrack } from './benchMoves.js';

const seeded = (n) => { let a = n * 2654435761 >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };

test('a replay is offside exactly when the attacker is fully over the line before the puck', () => {
  for (let n = 0; n < 100; n++) {
    const want = n % 2 === 0;
    const e = makeEntry(seeded(n), want, 0.4);
    const seen = e.skater.some((x, i) => x - SKATER_R > BLUE_LINE && e.puck[i] - PUCK_R <= BLUE_LINE);
    assert.equal(e.offside, want, `entry ${n}`);
    assert.equal(seen, want, `entry ${n} as drawn`);
    assert.equal(e.puck.length, FRAMES);
  }
});

test('a change is right only after a dump-in passes their blue line and before their defenceman has it', () => {
  for (let n = 0; n < 60; n++) {
    const play = makePlays(seeded(n), n / 60)[n % SHIFTS];
    let sawWindow = false;
    for (let t = 0; t <= play.total + 200; t += 20) {
      const at = playAt(play, t);
      const v = changeVerdict(play, t);
      assert.equal(v.right, at.window);
      if (at.window) {
        sawWindow = true;
        assert.ok(at.kind === 'chase' || (at.kind === 'dump' && at.puck[0] >= THEIR_BLUE));
      }
      if (['carry', 'steal', 'back', 'regroup', 'enter', 'cycle', 'over'].includes(at.kind)) assert.ok(!v.right, `${at.kind} at ${t}`);
    }
    assert.ok(sawWindow, `play ${n} has a moment to change`);
  }
});

test('every set of shifts has one they pick off and one carried in first', () => {
  for (let n = 0; n < 100; n++) {
    const s = makePlays(seeded(n));
    assert.equal(s.length, SHIFTS);
    assert.ok(s.some(x => x.turnover) && s.some(x => x.carryIn));
  }
});

test('the clock always has a moment to pull the goalie, and only that kind of moment is right', () => {
  for (let n = 0; n < 200; n++) {
    const segs = makePossessions(seeded(n), (n % 5) / 4);
    assert.equal(segs[0].from, PULL_START);
    assert.equal(segs.at(-1).to, 0);
    segs.forEach((sg, i) => { assert.ok(sg.from > sg.to, `segment ${i} of ${n}`); if (i) assert.equal(sg.from, segs[i - 1].to); });
    let rightAt = 0;
    for (let c = PULL_START; c > 0; c -= 0.5) {
      const v = pullVerdict(segs, c);
      const at = possessionAt(segs, c);
      assert.equal(v.right, c <= PULL_EARLY && c >= PULL_LATE && at.who === 'us' && at.zone === 'theirs');
      if (v.right) rightAt += 0.5;
    }
    assert.ok(rightAt >= 5, `career ${n} has ${rightAt}s to pull`);
    assert.ok(segs.some(sg => sg.who === 'us' && sg.zone === 'theirs' && sg.to >= PULL_EARLY), `career ${n} has an early decoy`);
  }
});

test('every matchup has one right line, and it is never the tired one', () => {
  for (let n = 0; n < 100; n++) {
    const m = makeMatchups(seeded(n));
    assert.equal(new Set(m.map(x => x.theirs)).size, 3);
    for (const x of m) {
      assert.equal(x.answer, ANSWER[x.theirs]);
      assert.ok(!x.yours.find(y => y.kind === x.answer).tired);
      assert.equal(x.yours.length, 3);
    }
  }
});

test('nobody jumps when the puck changes hands, and nobody leaves the ice', () => {
  for (let n = 0; n < 20; n++) {
    const track = pullTrack(makePossessions(seeded(n), 0.3), 158);
    let last = onTrack(track, 0);
    for (let t = 16; t < (PULL_START - PULL_LATE) * 158; t += 16) {
      const at = onTrack(track, t);
      [...at.us, ...at.them].forEach(([x, y], i) => {
        assert.ok(x >= 8 && x <= 192 && y >= 8 && y <= 91, `track ${n}, man ${i} at ${x}, ${y}`);
        const [px, py] = [...last.us, ...last.them][i];
        assert.ok(Math.hypot(x - px, y - py) < 20, `track ${n}, man ${i} jumped ${Math.hypot(x - px, y - py).toFixed(1)}`);
      });
      last = at;
    }
  }
});
