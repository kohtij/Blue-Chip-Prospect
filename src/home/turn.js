// ONE SCREEN TO ANOTHER: the whole page comes in from the right, colours and
// all. Only for a different screen, never for what changes on the same one.
// The player strip and the footer aren't part of it.
export function slideIn(page) {
  if (!page?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  page.animate([{ opacity: 0, transform: `translateX(${window.innerWidth >= 1200 ? 96 : 48}px)` }, { opacity: 1, transform: 'none' }],
    { duration: 750, easing: 'cubic-bezier(.22, 1, .36, 1)' });
}
