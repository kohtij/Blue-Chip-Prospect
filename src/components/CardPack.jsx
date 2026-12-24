import { useState } from 'react';
import { PEEK, RIFFLE_MS, SHRINK, cutTo, riffle } from '../utils/riffle';

/** Moves the reader (and the keyboard) to what has just come up, on the side that shows. */
const land = (el) => requestAnimationFrame(() => el?.querySelector(':is(h1, h2):not([inert] *)')?.focus({ preventScroll: true }));

/**
 * A pack of cards, one on top and the edges of the others under it.
 * Pressing an edge riffles the pack (utils/riffle) until that card is on top.
 * cards is [{ id, name, said, face }]: said is the short line on its edge, and
 * face is given a function that brings a card to the top: its place in cards,
 * and the press that asked for it.
 */
export default function CardPack({ cards }) {
  const [order, setOrder] = useState(() => cards.map((_, i) => i));
  const [moved, setMoved] = useState(false);

  const bring = (i, e) => {
    const box = e.currentTarget.closest('[data-pack]');
    const slots = [...box.children];
    // One shuffle at a time.
    if (i === order[0] || slots[0].getAnimations().length) return;
    const next = cutTo(order, i);
    const plays = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (plays) {
      const small = window.innerWidth < 640;
      for (const { card, moves, layers } of riffle(order, next, box.offsetHeight, small)) {
        slots[card].animate(moves, { duration: RIFFLE_MS });
        slots[card].animate(layers, { duration: RIFFLE_MS });
      }
    }
    setMoved(plays);
    setOrder(next);
    land(slots[i]);
  };

  return (
    <div data-pack className="relative grid" style={{ marginBottom: PEEK * (cards.length - 1) }}>
      {cards.map(({ id, name, said, face }, i) => {
        const pos = order.indexOf(i);
        return (
          <div key={id} className="relative [grid-area:1/1] min-w-0"
               style={{ zIndex: 10 * (cards.length - pos), transformOrigin: '50% 100%', transform: pos ? `translateY(${PEEK * pos}px) scale(${1 - SHRINK * pos})` : undefined }}>
            <div className="h-full" inert={pos > 0}>{face(bring)}</div>
            {/* Its edge, for when it's under another card. It covers more than
                shows, so nothing of the card itself looks out while they move. */}
            <button type="button" onClick={(e) => bring(i, e)} disabled={!pos}
                    className="absolute inset-x-0 bottom-0 z-10 h-[110px] pt-[70px] px-4 sm:px-6 flex items-center gap-3 text-left rounded-b-2xl cursor-pointer disabled:pointer-events-none focus-visible:-outline-offset-4"
                    style={{
                      background: `linear-gradient(180deg, #070a12 56%, ${pos > 1 ? '#0c1220' : '#101829'} 86%)`, boxShadow: 'inset 0 -2px 0 rgba(63,108,245,0.22)',
                      opacity: pos ? 1 : 0, transition: `opacity .12s linear ${!pos && moved ? RIFFLE_MS - 220 : 0}ms`
                    }}>
              <span className="text-base font-black tracking-[-0.01em] text-white">{name}</span>
              <span className="ml-auto text-sm font-bold text-[#9FB4FF]">{said}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
}

/** A card with something on both sides. It turns over in place. */
export function TwoSided({ turned, front, back }) {
  const side = 'min-w-0 [grid-area:1/1] [backface-visibility:hidden] [-webkit-backface-visibility:hidden]';
  return (
    <div className="h-full [perspective:2800px]">
      <div className="grid h-full [transform-style:preserve-3d] transition-transform duration-[750ms] ease-[cubic-bezier(.35,.05,.2,1)] motion-reduce:transition-none"
           style={{ transform: turned ? 'rotateY(180deg)' : 'rotateY(0deg)' }}>
        <div className={side} inert={turned}>{front}</div>
        <div className={`${side} [transform:rotateY(180deg)]`} inert={!turned}>{back}</div>
      </div>
    </div>
  );
}
