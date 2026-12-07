import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BLUE_LINE } from '../components/rink/geometry.js';
import { FRAMES, PUCK_R, SHIFTS, SKATER_R, THEIR_BLUE, changeVerdict, makeEntry, makePlays, playAt } from './minigameLogic.js';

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
