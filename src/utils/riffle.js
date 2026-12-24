// THE SHUFFLE the creation screen's cards make: the card on top goes to the
// back of the deck. Asked for a card further down, the ones over it go to the
// back together. This only says where every card is and when, in the browser's
// own animation frames; components/CardPack plays them.

/** How long it takes, in ms. Antonio's limit is a second. */
export const SHUFFLE_MS = 620;
// How far each card under the top one shows, and how much smaller it is.
export const PEEK = 40;
export const SHRINK = 0.035;

/** The pack with card i brought to the top and the ones over it put at the back. */
export const cutTo = (order, i) => { const k = order.indexOf(i); return [...order.slice(k), ...order.slice(0, k)]; };

/**
 * For each card, its moves and which layer it's on. from and to are the pack
 * from the top down. A card going to the back slides clear of the deck before
 * it goes under, so nothing pops; the rest move up as it leaves.
 */
export function toBack(from, to) {
  const at = (p) => `translate(0%, ${PEEK * p}px) rotate(0deg) scale(${1 - SHRINK * p})`;
  const layer = (offset, p) => ({ offset, zIndex: 10 * (from.length - p), easing: 'steps(1, end)' });
  const frame = (offset, transform, easing = 'cubic-bezier(.45,0,.3,1)') => ({ offset, transform, easing });
  return from.map(card => {
    const [a, b] = [from.indexOf(card), to.indexOf(card)];
    const leaves = b > a;
    return {
      card,
      moves: leaves
        ? [frame(0, at(a)), frame(0.48, `translate(103%, ${PEEK * (a + b) / 2}px) rotate(3deg) scale(${1 - SHRINK * (a + b) / 2})`), frame(1, at(b))]
        : [frame(0, at(a)), frame(0.12, at(a)), frame(0.8, at(b)), frame(1, at(b))],
      layers: [layer(0, a), layer(0.48, b), layer(1, b)]
    };
  });
}
