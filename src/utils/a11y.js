import { useRef } from 'react';
import { useEffect } from './still.js';

// ACCESSIBILITY HELPERS.

// Keyboard activation for a control whose action fires on pointer down.
//
// A few minigame buttons act on pointerdown, because a click waits for the
// finger to lift and the timing has to be exact. Pointer down never fires from
// a keyboard, so those buttons could not be pressed at all without a mouse or
// a finger. Enter or Space on the focused button now does the same thing, at
// the moment the key goes down, which keeps the timing as exact as a tap.
export function isPress(e) {
  if (e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return false;
  e.preventDefault();
  return true;
}

// KEYBOARD CONTROLS FOR A MINIGAME.
//
// Every minigame plays from a keyboard the same way, through this one hook.
// Some had their own listener, most had none, so the net-front battle could
// only be played with a mouse or a finger while the breakaway next to it took
// the arrow keys. map is { key: handler }, with letters written lower case and
// the space bar as ' '. A key the focused button has already acted on (the
// pointer-down buttons answer Enter and Space themselves, see isPress) is left
// alone so nothing fires twice, and the browser's own Space and Enter click on
// a focused button is cancelled for the keys the game uses.
export function useGameKeys(map, enabled = true, { repeat = false } = {}) {
  const mapRef = useRef(map);
  useEffect(() => { mapRef.current = map; });
  useEffect(() => {
    if (!enabled) return undefined;
    const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
    const onDown = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      const fn = mapRef.current[keyOf(e)];
      if (!fn) return;
      if (e.defaultPrevented) return;
      e.preventDefault();
      if (e.repeat && !repeat) return;
      fn(e);
    };
    const onUp = (e) => { if (mapRef.current[keyOf(e)] && (e.key === ' ' || e.key === 'Enter')) e.preventDefault(); };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, [enabled, repeat]);
}

// Text colour that reads on a given background, for badges drawn in a club's
// own colours, where the two club colours can be too close to read.
export function readableOn(hex, preferred) {
  const lum = (h) => {
    const m = /^#?([0-9a-f]{6})$/i.exec(h || '');
    if (!m) return null;
    const c = [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16) / 255)
      .map(x => (x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  };
  const bg = lum(hex);
  if (bg == null) return preferred || '#FFFFFF';
  const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  const pref = lum(preferred);
  if (pref != null && ratio(pref, bg) >= 4.5) return preferred;
  return ratio(1, bg) >= ratio(0, bg) ? '#FFFFFF' : '#000000';
}

// THE NET BY KEYBOARD.
//
// Every shooting and saving minigame aims at the same five spots in the net,
// and each was played only by clicking a circle drawn on it. These keys follow
// a numeric keypad, so the layout matches the net: 7 and 9 for the top
// corners, 1 and 3 for the low ones, 5 (or 2) for the five-hole. Q, E, A, D
// and S do the same on a keyboard without a number pad.
const ZONE_KEYS = { 7: 0, q: 0, 9: 1, e: 1, 5: 2, 2: 2, s: 2, 1: 3, a: 3, 3: 4, d: 4 };

export const ZONE_KEY_HINT = 'Keyboard: 7 and 9 for the top corners, 1 and 3 for the low ones, 5 for the five-hole.';

export function useZoneKeys(active, onZone) {
  const cb = useRef(onZone);
  useEffect(() => { cb.current = onZone; });
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const id = ZONE_KEYS[(e.key || '').toLowerCase()];
      if (id === undefined) return;
      e.preventDefault();
      cb.current(id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
}
