// Words the whole game writes the same way.
const small = /^(a|an|the|of|to|in|on|and|for|through|at|by|from|with|or|as|your|his|their|it|is)$/i;

/** Title Case, for a title or a button. A word that's already in capitals (NHL, OVR) keeps them. */
export const titled = (s) => (typeof s !== 'string' ? s : say(s).replace(/[^\s]+/g, (w, at, all) => {
  const first = at === 0 || /[:.?!]\s*$/.test(all.slice(0, at));
  const last = at + w.length === all.length;
  if (!first && !last && small.test(w) && !/^(your|his|their|it|is)$/i.test(w)) return w.toLowerCase();
  return w.replace(/(^["“‘'(]*|-|‑)([a-z])/g, (m, pre, c) => pre + c.toUpperCase());
}));

/** A label written in capitals, as a title. */
export const calm = (s) => titled(String(s || '').toLowerCase()).replace(/\b(nhl|ahl|ohl|whl|qmjhl|ushl|echl|sphl|ncaa|khl|shl|chl|gm|elc|ovr|mvp|nil|ntdp|tv|sm)\b/gi, w => w.toUpperCase());

/** How likely something is, as a word. The contract talks use the same scale. */
export const oddsWord = (p) => (p >= 0.75 ? 'Very Likely' : p >= 0.55 ? 'Likely' : p >= 0.4 ? 'Coin Flip' : p >= 0.2 ? 'Unlikely' : 'Long Shot');

/** +5 or -5, for something gained or lost. */
export const signed = (n) => `${n > 0 ? '+' : n < 0 ? '-' : ''}${Math.abs(n).toLocaleString('en-US')}`;

/** Straight quotes as real ones. Children that aren't plain text are left alone. */
export const say = (s) => (Array.isArray(s) ? s.map(say) : typeof s !== 'string' ? s
  : s.replace(/(^|[\s([])"/g, '$1“').replace(/"/g, '”').replace(/(^|[\s([“])'(?=\S)(?!\d\ds?\b)/g, '$1‘').replace(/'/g, '’'));

/** The emoji a story's title used to start with, taken off. */
export const plainTitle = (s) => String(s || '').replace(/^[\p{Extended_Pictographic}\p{Regional_Indicator}\uFE0F\u200D\s]+/u, '').trim();

/** An event's title as the screen writes it: "📉 SENT DOWN TO THE AHL" is Sent Down to the AHL. */
export const eventTitle = (s) => {
  const plain = plainTitle(s);
  if (/^RIVALRY NIGHT/.test(plain)) return 'Rivalry Night';
  return say(!/[a-z]/.test(plain.replace(/\ds\b/g, '')) || /[A-Z]{4,}.*[A-Z]{4,}/.test(plain) ? calm(plain) : titled(plain));
};
