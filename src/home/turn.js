// A PAGE COMING IN: what's on it slides in from the right over its colours,
// the story first and what you press just after. What slides is whatever is in
// an element marked data-slide. The player strip stays where it is.
export function slideIn(page) {
  if (!page?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const far = window.matchMedia('(min-width: 1200px)').matches ? 64 : 36;
  page.querySelectorAll('[data-slide]').forEach((group, i) => [...group.children].forEach(el => {
    el.getAnimations().forEach(a => a.id === 'slide' && a.cancel());
    el.animate([{ opacity: 0, transform: `translateX(${far}px)` }, { opacity: 1, transform: 'none' }],
      { id: 'slide', duration: 420, delay: Math.min(i, 3) * 70, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'backwards' });
  }));
}
