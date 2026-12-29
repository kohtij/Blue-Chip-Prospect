import { useEffect, useRef, useState } from 'react';
import { CARD_FONTS, CARD_H, CARD_W, drawCareerCard } from '../utils/careerCard';
import { Press } from './kit';
import { say } from './words';

const SITE = 'https://blue-chip-prospect.com';
const TEXT = 'My career in Blue Chip Prospect.';
const q = encodeURIComponent;
// Where a post starts with the words in it. None of them takes a picture this way, so the card is copied first.
const PLACES = [
  ['X', `https://x.com/intent/post?text=${q(TEXT)}&url=${q(SITE)}`],
  ['Reddit', `https://www.reddit.com/submit?title=${q(TEXT)}`],
  ['Bluesky', `https://bsky.app/intent/compose?text=${q(`${TEXT} ${SITE}`)}`],
  ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${q(SITE)}`]
];

/**
 * The career card at the end: the picture itself, and the buttons that save it
 * and share it. A phone opens its own share sheet. On the web the picture is
 * copied, and the places to paste it come up under the button.
 */
export default function CareerCard({ card, fileName = 'career-card' }) {
  const ref = useRef(null);
  const [sheet] = useState(() => {
    try { return matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File([''], 'x.png', { type: 'image/png' })] }); } catch { return false; }
  });
  // null, then whether the picture is on the clipboard.
  const [copied, setCopied] = useState(null);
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
    if (!sheet) {
      // Safari only takes the picture as a promise, handed over in the click itself.
      try { await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob() })]); setCopied(true); } catch { setCopied(false); }
      return;
    }
    const b = await blob();
    if (!b) return;
    try {
      await navigator.share({ files: [new File([b], `${fileName}.png`, { type: 'image/png' })], text: `${TEXT} blue-chip-prospect.com` });
    } catch { /* the person closed the share sheet */ }
  };
  return (
    <div className="mt-4 web:mt-6 flex flex-col web:flex-row web:items-end gap-3 web:gap-8">
      <canvas ref={ref} width={CARD_W} height={CARD_H} className="w-full max-w-[440px] h-auto" aria-label={`Career card for ${card.name}`} role="img" />
      <div className="web:w-[380px]">
        <div className="flex web:flex-col gap-2">
          <Press onClick={share} className="flex-1 web:min-h-[72px]">Share Your Career Card</Press>
          <Press onClick={save} className="flex-1 web:min-h-[72px]">Save It as a Picture</Press>
        </div>
        {/* Its room is there before it is, so nothing moves on the web. */}
        <div role="status" className="web:h-[168px]">
          {copied != null && (
            <>
              <p className="mt-4 text-[16px] web:text-[17px] leading-[1.4] font-medium">{say(copied ? 'Your card is copied. Open one of these, and paste it into your post.' : 'Your browser didn’t let us copy the card. Save it as a picture, and add it to your post.')}</p>
              <ul className="list-none p-0 mt-3 grid grid-cols-2 gap-2">
                {PLACES.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer" className="press min-h-12 px-4 flex items-center justify-center text-[16px] web:text-[17px] font-bold">{name}</a></li>)}
              </ul>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
