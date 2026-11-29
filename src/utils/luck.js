// CHANCE.
//
// A fair shuffle, and the luck a player carries from the store.

// Fisher-Yates. sort(() => Math.random() - 0.5) is not a shuffle: comparison
// sorts assume a consistent comparator, so elements drift only a little from
// where they started, and on the playoff grid the top squares would win far
// more often.
export const shuffleArray = (array) => {
  const out = [...array];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

// LUCK.
//
// A hidden number from 0 to 100, never shown anywhere, that tilts every risky
// choice a little. At the extremes it's worth eight points of success chance
// either way: a lucky player's 50/50 lands 58 times in a hundred, an unlucky
// one's 42. It's rolled once when a career starts. A save from before it
// existed gets one worked out from the player's name, so it never changes
// between sessions.
export const luckOf = (p) => {
  if (typeof p?.luck === 'number') return p.luck;
  let h = 2166136261;
  for (const ch of String(p?.name || '')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h) % 101;
};
export const withLuck = (chance, p) =>
  Math.max(0.05, Math.min(0.95, chance + ((luckOf(p) - 50) / 50) * 0.08));
