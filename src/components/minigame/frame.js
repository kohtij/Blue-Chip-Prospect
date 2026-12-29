// What a minigame's furniture needs to know, and the words on it.
import { createContext } from 'react';

// title, story, when, club, crest and the way in, from GameFrame in Shell.jsx.
export const Game = createContext({});

const small = /^(a|an|the|of|to|in|on|and|for|through)$/i;
/** Title Case, the way every button in the game is written. */
export const title = (s) => (typeof s !== 'string' ? s
  : s.replace(/[^\s]+/g, (w, at) => (at && small.test(w) ? w.toLowerCase() : w.replace(/(^|-)\S/g, c => c.toUpperCase()))));

// The ice's height for its width, where it isn't 0.8: on a phone (narrow), then
// with the panel beside it (wide). tall shows more of the crowd over the net.
// below is the room the buttons take under the ice, so it all fits on a laptop,
// and also is how much more they take for the ice's width, when they're pictures.
export const SHAPES = {
  shootout: { wide: 0.95, tall: true, below: 0 },
  crease: { wide: 0.95, tall: true, below: 0 },
  onetimer: { narrow: 1 },
  faceoff: { narrow: 0.92 },
  film: { narrow: 0.87, start: 'Roll the Tape', hold: true, below: 212 },
  fastestSkater: { narrow: 0.5, start: 'On the Clock' },
  accuracy: { start: 'On the Clock', below: 0 },
  saveStreak: { start: 'In the Net', below: 0 },
  hardestShot: { narrow: 0.74, tall: true, below: 240 },
  deflect: { start: 'Get Set' },
  challenge: { narrow: 0.66, below: 180, start: 'See the Replay' },
  whiteboard: { narrow: 0.7, wide: 0.675, below: 74, also: 0.33, start: 'Take the Timeout' },
  linechange: { narrow: 113 / 136, start: 'Behind the Bench' },
  pullgoalie: { narrow: 0.8, start: 'Behind the Bench' },
  matchups: { narrow: 0.56, wide: 0.675, below: 128, also: 0.21, start: 'Behind the Bench' }
};
