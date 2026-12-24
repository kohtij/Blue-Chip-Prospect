// THE RIFFLE, the shuffle the creation screen's cards make.
//
// The pack splits into two packets, they fall into each other from the bottom
// up, and it does that twice. The card asked for ends on top. This only says
// where every card is and when, in the browser's own animation frames;
// components/CardPack plays them.

/** How long a riffle takes, in ms. Antonio's limit is a second. */
export const RIFFLE_MS = 950;
// How far each card under the top one shows, and how much smaller it is.
export const PEEK = 40;
export const SHRINK = 0.035;

/** Every order a pack can be in. */
const orders = (cards) => (cards.length < 2 ? [cards] : cards.flatMap(c => orders(cards.filter(d => d !== c)).map(rest => [c, ...rest])));

// Which side each card goes to, -1 or 1, so that dropping the two packets into
// each other turns one order into the next. Cards in one packet can't swap.
const cut = (from, to) => Array.from({ length: 2 ** from.length - 2 }, (_, m) => from.map(c => (((m + 1) >> c) & 1 ? 1 : -1)))
  .find(side => from.every((c, i) => from.every((d, j) => i >= j || side[i] !== side[j] || to.indexOf(c) < to.indexOf(d))));

/** The pack with card i brought to the top and the rest left in order. */
export const cutTo = (order, i) => { const k = order.indexOf(i); return [...order.slice(k), ...order.slice(0, k)]; };

/**
 * The frames of one riffle: for each card, its moves and which layer it's on.
 * from and to are the pack from the top down, height is a card's in px, and
 * small is for a phone, where the pack shrinks more to fit.
 */
export function riffle(from, to, height, small = false) {
  const g = small ? 0.66 : 0.86;
  const mid = orders([...from].sort()).find(m => m.join() !== from.join() && m.join() !== to.join() && cut(from, m) && cut(m, to));
  const pile = (p, s = 1) => ({ x: 0, y: (s < 1 ? 10 : 0) + s * p * (PEEK + (height * SHRINK) / 2), r: 0, s: s * (1 - SHRINK * p) });
  // Out to its side, fanned a little if another card of the packet is over it.
  const apart = (order, sides, c) => {
    const i = order.indexOf(c);
    const over = order.slice(0, i).filter((_, j) => sides[j] === sides[i]).length;
    return { x: sides[i] * g * (0.52 + over * 0.06), y: 10 + over * 10, r: sides[i] * (5 + over * 3), s: g };
  };
  const lifted = (at) => ({ ...at, y: at.y - 14, r: at.r * 0.4 });
  const frame = (t, at) => ({
    offset: t, transformOrigin: '50% 50%', easing: 'cubic-bezier(.4,0,.35,1)',
    transform: `translate(${(at.x * 100).toFixed(2)}%, ${at.y.toFixed(1)}px) rotate(${at.r.toFixed(2)}deg) scale(${at.s.toFixed(4)})`
  });
  const layer = (t, p) => ({ offset: t, zIndex: 10 * (from.length - p), easing: 'steps(1, end)' });
  // The bottom card of a pile lands first, 0, and the top one last, 1.
  const wait = (p) => 1 - p / (from.length - 1);
  const [one, two] = [cut(from, mid), cut(mid, to)];
  return from.map(c => {
    const [start, p, end] = [from, mid, to].map(o => o.indexOf(c));
    const [a, b] = [apart(from, one, c), apart(mid, two, c)];
    return {
      card: c,
      moves: [frame(0, pile(start)), frame(0.16, a), frame(0.19 + wait(p) * 0.11, lifted(a)), frame(0.32 + wait(p) * 0.12, pile(p, g)), frame(0.46, pile(p, g)),
        frame(0.6, b), frame(0.63 + wait(end) * 0.14, lifted(b)), frame(0.8 + wait(end) * 0.2, pile(end)), frame(1, pile(end))],
      layers: [layer(0, start), layer(0.16, p), layer(0.6, end), layer(1, end)]
    };
  });
}
