// THE MOVES THE MINIGAMES SHARE.
//
// Every game settles its result at the moment of the press, and then plays it
// out: the puck gets there, somebody reaches for it, and only then does the
// word come up (Verdict in components/minigame/Shell). A game says where
// things are at each millisecond of the play, off one clock, so the stick and
// the puck meet when they should.
import { useState } from 'react';
import { useEffect } from './still.js';

/** How long a play takes before its result is called. */
export const PLAY_MS = 700;

export const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Milliseconds into a play, a frame at a time, up to ms. key names the play: a
 * new one starts from nothing, and no key is no play. With animations turned
 * off on the device it's over at once, except for motion the game can't be
 * played without (live).
 */
export function usePlay(key, ms = PLAY_MS, live = false) {
  const [at, setAt] = useState({ key: null, t: 0 });
  useEffect(() => {
    if (!key) return undefined;
    let raf = 0;
    const from = performance.now();
    const still = !live && calm();
    const step = (now) => {
      const t = still ? (Number.isFinite(ms) ? ms : 0) : Math.min(ms, Math.max(0, now - from));
      setAt({ key, t });
      if (!still && t < ms) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [key, ms, live]);
  return key && at.key === key ? at.t : 0;
}

/** The time, a frame at a time, for a game that never stands still. A play is whatever's happened since it began. */
export function useNow() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    let raf = 0;
    const step = () => { setNow(performance.now()); raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, []);
  return now;
}

/** How far through the stretch from a to b, 0 to 1. */
export const span = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** Quick off the mark and slowing in. */
export const easeOut = (k) => 1 - (1 - k) ** 3;
/** From standing to standing. */
export const easeBoth = (k) => k * k * (3 - 2 * k);
export const mix = (a, b, k) => a + (b - a) * k;
export const along = (from, to, k) => [mix(from[0], to[0], k), mix(from[1], to[1], k)];
/** A point d along the way from one place toward another. */
export const toward = (from, to, d) => along(from, to, d / (Math.hypot(to[0] - from[0], to[1] - from[1]) || 1));
/** How far a net is pushed in, k of the way through its shake: hard at first, then settling. */
export const netGive = (k) => (k <= 0 || k >= 1 ? 0 : Math.sin(k * Math.PI * 3) * (1 - k) ** 2 + Math.sin(k * Math.PI) * 0.5);
