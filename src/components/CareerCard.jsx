import { useEffect, useRef, useState } from 'react';
import { CARD_H, CARD_W, drawCareerCard } from '../utils/careerCard';

// The career card on the retirement screens: the picture itself, scaled to
// the page, and two buttons, one to save it as an image and one to share it
// where the device can (a phone's share sheet). See utils/careerCard.
export default function CareerCard({ card, fileName = 'career-card' }) {
  const ref = useRef(null);
  // Whether this device can share a picture (a phone's share sheet).
  const [canShare] = useState(() => {
    try { return !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }); } catch { return false; }
  });

  useEffect(() => {
    let live = true;
    // Inter is the site's own font, so wait for it before drawing, or the
    // first frame comes out in the fallback.
    const fonts = document.fonts?.load ? Promise.all(['900 92px Inter', '700 26px Inter', '800 26px Inter'].map(f => document.fonts.load(f))) : Promise.resolve();
    fonts.catch(() => {}).then(() => {
      const ctx = live && ref.current?.getContext('2d');
      if (ctx) drawCareerCard(ctx, card);
    });
    return () => { live = false; };
  }, [card]);

  const blob = () => new Promise(res => ref.current.toBlob(res, 'image/png'));
  const save = async () => {
    const b = await blob();
    if (!b) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(b);
    a.download = `${fileName}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const share = async () => {
    const b = await blob();
    if (!b) return;
    try {
      await navigator.share({ files: [new File([b], `${fileName}.png`, { type: 'image/png' })], text: 'My career in Blue Chip Prospect. blue-chip-prospect.com' });
    } catch { /* the person closed the share sheet */ }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <canvas ref={ref} width={CARD_W} height={CARD_H} className="w-full max-w-[420px] h-auto rounded-2xl" aria-label={`Career card for ${card.name}`} role="img" />
      <div className="flex gap-2">
        <button type="button" onClick={save} className="btn-primary px-5 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer sports-font tracking-widest">SAVE THE CARD</button>
        {canShare && <button type="button" onClick={share} className="btn-secondary px-5 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer sports-font tracking-widest">SHARE</button>}
      </div>
    </div>
  );
}
