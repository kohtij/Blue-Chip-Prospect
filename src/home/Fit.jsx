// A NAME THAT FITS THE ROOM IT HAS.
//
// One line, stepping down through one. If the last of those is still too wide,
// two even lines, stepping down through two. Only a single word that is too
// long for the line on its own is split, with a hyphen. Measured, not counted:
// 30 letters can be 200 pixels or 340.
import { useLayoutEffect, useRef } from 'react';

export default function Fit({ text, one, two = [], className = '', as: Tag = 'span', style, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => {
      const width = el.parentElement ? el.clientWidth : 0;
      if (!width) return;
      const fits = () => el.scrollWidth <= el.clientWidth + 1;
      Object.assign(el.style, { whiteSpace: 'nowrap', hyphens: 'manual', overflowWrap: 'normal' });
      for (const s of one) { el.style.fontSize = `${s}px`; if (fits()) return; }
      el.style.whiteSpace = 'normal';
      for (const s of two) { el.style.fontSize = `${s}px`; if (fits()) return; }
      Object.assign(el.style, { hyphens: 'auto', overflowWrap: 'anywhere' });
    };
    fit();
    const seen = new ResizeObserver(() => requestAnimationFrame(fit));
    seen.observe(el);
    document.fonts?.ready.then(fit);
    return () => seen.disconnect();
  }, [text, one, two]);
  return <Tag ref={ref} lang="en" className={`block min-w-0 w-full ${className}`} style={{ textWrap: 'balance', ...style }} {...rest}>{text}</Tag>;
}
