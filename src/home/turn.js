import { useLayoutEffect, useRef } from 'react';

// ONE SCREEN TO ANOTHER: what's on the page comes in from the right. Only for
// a different screen, never for what changes on the same one. The colours it
// stands on, the club's or the country's, are there from the first moment and
// don't move, and neither does what's marked data-still: the row of steps on top,
// the scoreboard and the bracket in the playoffs, the table at a tournament. The player
// strip and the footer aren't part of it.
const GROUND = '[class*="bleed"], .hi, .hi-panel, .hi-ice';
const moving = (el) => (el.matches('[data-still]') ? [] : el.matches(GROUND) || el.querySelector(`${GROUND}, [data-still]`) ? [...el.children].flatMap(moving) : [el]);

export function slideIn(page) {
  if (!page?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const from = { opacity: 0, transform: `translateX(${window.innerWidth >= 1200 ? 96 : 48}px)` };
  moving(page).forEach(el => el.animate([from, {}], { duration: 750, easing: 'cubic-bezier(.22, 1, .36, 1)' }));
}

/** Slides the page in whenever key is another one: for a screen with more than one page to it. of finds what moves. */
export function useSlide(key, of = () => document.getElementById('main')) {
  const last = useRef(key);
  useLayoutEffect(() => {
    if (last.current === key) return;
    last.current = key;
    slideIn(of());
  });
}
