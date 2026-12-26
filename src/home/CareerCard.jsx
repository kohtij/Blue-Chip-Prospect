import { useEffect, useRef, useState } from 'react';
import { CARD_FONTS, CARD_H, CARD_W, drawCareerCard } from '../utils/careerCard';
import { Press } from './kit';

/**
 * The career card at the end: the picture itself, and a button that saves it,
 * or shares it where the device can (a phone's share sheet).
 */
export default function CareerCard({ card, fileName = 'career-card' }) {
  const ref = useRef(null);
  const [canShare] = useState(() => {
    try { return !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }); } catch { return false; }
  });
  useEffect(() => {
    let live = true;
    Promise.all(CARD_FONTS.map(f => document.fonts.load(f))).catch(() => {}).then(() => {
      const ctx = live && ref.current?.getContext('2d');
      if (ctx) drawCareerCard(ctx, card);
    });
    return () => { live = false; };
    // Drawn once. The career is over, so nothing on it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    <div className="mt-4 web:mt-6 flex flex-col web:flex-row web:items-end gap-3 web:gap-8">
      <canvas ref={ref} width={CARD_W} height={CARD_H} className="w-full max-w-[440px] h-auto" aria-label={`Career card for ${card.name}`} role="img" />
      <div className="flex web:flex-col gap-2 web:w-[260px]">
        <Press onClick={save} className="flex-1 web:min-h-[72px]">Save Your Career Card</Press>
        {canShare && <Press onClick={share} className="flex-1 web:min-h-[72px]">Share It</Press>}
      </div>
    </div>
  );
}
