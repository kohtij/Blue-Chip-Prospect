// THE GAME'S TYPE SCALE FOR SCREEN TITLES.
//
// Titles came in about twenty-five styles: italic on some screens and upright
// on others, white, blue, amber, purple or red depending on who wrote the
// screen, and at half a dozen sizes. A title is white and upright now, at one
// of three sizes, and colour belongs to the kicker above it, never to the
// title itself.
//
//   TITLE_LG  a moment: a minigame brief, the draft, a combine test
//   TITLE_MD  a screen: free agency, the recap, the preseason
//   TITLE_SM  an event card, where the story underneath is the point
const TITLE = 'font-black text-white sports-font tracking-tighter uppercase leading-[0.95] text-balance';
export const TITLE_LG = `text-3xl sm:text-5xl ${TITLE}`;
export const TITLE_MD = `text-2xl sm:text-4xl ${TITLE}`;
export const TITLE_SM = `text-xl sm:text-2xl ${TITLE}`;

// The small line above a title, for the few screens where it says something
// the title doesn't: the playoff round, how a series ended, a season-ending
// injury. Plain coloured text, not a pill. Most screens don't need one at all,
// and a label that only repeats the title ("Press room" over a press
// conference) is left off.
export const KICKER_TONES = {
  neutral: 'text-slate-400',
  green: 'text-[#22E748]',
  amber: 'text-[#F59E0B]',
  red: 'text-[#ef4444]',
  blue: 'text-[#60a5fa]'
};
// A name at its full size (--big), or smaller if its longest word wouldn't fit
// the column, which has to be a @container. A letter is about 0.72 of the size.
export const fitName = (name) => `min(var(--big), ${(139 / Math.max(1, ...String(name || '').split(/[\s-]+/).map(w => w.length + 1))).toFixed(1)}cqw)`;

export const kickerClass = (tone = 'neutral') =>
  `block text-[11px] sm:text-xs font-black uppercase tracking-[0.18em] ${KICKER_TONES[tone] || KICKER_TONES.neutral}`;

// THE GAME'S ONE PILL (Antonio, 23 Dec): no border, a tint of its own text
// colour behind it, small and extra bold, in normal case. A pill only picks a
// text colour. Red and blue are a shade lighter here than elsewhere, because
// the usual ones are too dim at this size on their own tint.
export const TAG = 'inline-flex items-center gap-1 px-2 py-1 rounded-md bg-current/12 text-[11px] leading-[13px] font-extrabold font-sans normal-case tracking-normal whitespace-nowrap';
export const TAG_RED = `${TAG} text-[#f87171]`;
export const TAG_AMBER = `${TAG} text-[#F59E0B]`;
export const TAG_GREEN = `${TAG} text-[#22E748]`;
export const TAG_BLUE = `${TAG} text-[#60a5fa]`;
// The two medals that aren't gold.
export const TAG_SILVER = `${TAG} text-[#cbd5e1]`;
export const TAG_BRONZE = `${TAG} text-[#D08A4F]`;
// A colour from a table (a coach attribute's), as a pill writes it.
export const pillInk = (hex) => ({ '#ef4444': '#f87171', '#3b82f6': '#60a5fa' })[hex] || hex;

// A choice the player makes on an event or a decision screen: one row, a
// title, a line under it, tags on the right.
// Content starts at the top of the box. Centred vertically, two choices side
// by side with different amounts of text had their titles at different heights.
export const CHOICE_ROW = 'relative overflow-hidden group p-4 sm:p-5 rounded-xl text-left transition-colors flex flex-col justify-start h-full border bg-[#101319] text-white border-[rgba(255,255,255,0.08)] hover:bg-[#151a22] hover:border-[rgba(255,255,255,0.22)] cursor-pointer';
