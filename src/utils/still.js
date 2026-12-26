// A minigame is drawn behind its Take the Ice button before it starts, with
// nothing running. Everything in a game that starts a clock or moves something
// uses this useEffect in place of React's, and it waits for the start.
import { createContext, useContext, useEffect as run, useEffectEvent } from 'react';

export const Still = createContext(false);
const nothing = () => {};

export function useEffect(fn, deps) {
  const still = useContext(Still);
  run(still ? nothing : fn, still ? [still] : deps);
}

/** Goes a moment after the way in is pressed, for a game that would otherwise ask for a second press. */
export function useFirstMove(go, ms = 600) {
  const first = useEffectEvent(go);
  useEffect(() => {
    const t = setTimeout(() => first(), ms);
    return () => clearTimeout(t);
  }, [ms]);
}
