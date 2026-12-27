// THE CAREER CARD.
//
// A trading card for the end of a career, drawn on a canvas so the picture on
// the screen is the picture that's saved and shared: 1080 by 1350, the size
// Instagram and Reddit show whole. The retirement screens fill it in (see
// home/CareerCard) for a player or a coach; this only draws it.
//
// card = { look: { bg, fg }, name, big, bigLabel, score, tier: { name, hex },
//          bars: [{ v, team, league }], lines: [text], stats: [[value, label]],
//          trophies: [{ img, name }] }
import symbol from '../art/symbol.svg?raw';
import { clubLook, crestOn } from './clubLook';

export const CARD_W = 1080;
export const CARD_H = 1350;

const ICE = '#EAF0F5', INK = '#14120E', QUIET = '#4B4B49', PAD = 60, WIDE = CARD_W - PAD * 2;
const type = {
  wide: (size) => `900 expanded ${size}px Archivo, sans-serif`,
  head: (size) => `800 semi-expanded ${size}px Archivo, sans-serif`,
  text: (size, weight = 500) => `${weight} ${size}px Archivo, sans-serif`
};
/** What to wait for before drawing, or the first card comes out in another font. */
export const CARD_FONTS = [type.wide(90), type.head(30), type.text(30), type.text(30, 600), type.text(24, 700)];

const picture = (src) => new Promise(done => {
  if (!src) { done(null); return; }
  const img = new Image();
  img.onload = () => done(img);
  img.onerror = () => done(null);
  img.src = src;
});

/** An image as big as the box allows, in the middle of it. */
function contain(ctx, img, x, y, w, h) {
  if (!img) return;
  const k = Math.min(w / (img.width || w), h / (img.height || h));
  const iw = (img.width || w) * k, ih = (img.height || h) * k;
  ctx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
}

function wrap(ctx, text, max) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the card onto a 1080 by 1350 canvas context, once its pictures are in. */
export async function drawCareerCard(ctx, card) {
  const { look } = card;
  const runs = [];
  card.bars.forEach(b => { const last = runs.at(-1); if (last && last.team === b.team && last.league === b.league) last.bars.push(b); else runs.push({ team: b.team, league: b.league, bars: [b] }); });
  const crests = await Promise.all(runs.map(r => picture(crestOn(r.team, r.league, false))));
  const prizes = await Promise.all(card.trophies.map(t => picture(t.img)));
  // With its size written in: Firefox takes a drawing without one for 300 by 150, and squeezes it.
  const mark = await picture(`data:image/svg+xml;utf8,${encodeURIComponent(symbol.replace('<svg ', '<svg width="336" height="388" ').replaceAll('#1443C4', '#A').replaceAll('#14120E', '#fff').replaceAll('#A', '#fff').replace('fill="#FFFFFF"', 'fill="#14120E"'))}`);

  const say = (text, x, y, font, fill = INK, align = 'left') => { ctx.font = font; ctx.fillStyle = fill; ctx.textAlign = align; ctx.fillText(String(text), x, y); };
  ctx.textBaseline = 'alphabetic';
  if ('letterSpacing' in ctx) ctx.letterSpacing = '-0.5px';
  ctx.fillStyle = ICE;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // The rating in the club's colour, and the career score.
  ctx.fillStyle = look.bg;
  ctx.fillRect(PAD, 44, 172, 172);
  say(card.big ?? '', PAD + 86, 142, type.wide(89), look.fg, 'center');
  ctx.globalAlpha = 0.8; say(card.bigLabel, PAD + 86, 184, type.text(26), look.fg, 'center'); ctx.globalAlpha = 1;
  if (card.score != null) {
    say(Number(card.score).toLocaleString('en-US'), CARD_W - PAD, 142, type.wide(96), INK, 'right');
    say('Career Score', CARD_W - PAD, 188, type.text(28), QUIET, 'right');
  }

  // A bar a season in each club's colour, its crest under its run of seasons.
  const n = card.bars.length, gap = n > 22 ? 4 : 7, bw = (WIDE - gap * (n - 1)) / Math.max(1, n), foot = 478;
  const top = Math.max(1, ...card.bars.map(b => b.v || 0)), best = card.bars.findIndex(b => b.v === top);
  let x = PAD, at = 0;
  runs.forEach((r, k) => {
    const start = x;
    r.bars.forEach(b => {
      const h = Math.max(8, Math.round(((b.v || 0) / top) * 194));
      ctx.fillStyle = clubLook(b.team, b.league).bg;
      ctx.fillRect(x, foot - h, bw, h);
      if (at === best) say(b.show ?? b.v, Math.min(CARD_W - PAD - 40, Math.max(PAD + 40, x + bw / 2)), foot - h - 10, type.head(34), INK, 'center');
      x += bw + gap; at += 1;
    });
    const w = x - gap - start, size = Math.min(72, Math.max(w, 24));
    contain(ctx, crests[k], start + (w - size) / 2, 488, size, 62);
  });

  // The name, in the club's colour, with what he ended up as.
  const bandTop = 574, bandH = 326;
  ctx.fillStyle = look.bg;
  ctx.fillRect(0, bandTop, CARD_W, bandH);
  ctx.font = type.head(30);
  const tagW = ctx.measureText(card.tier.name).width + 30;
  ctx.fillStyle = card.tier.hex;
  ctx.fillRect(PAD, bandTop + 32, tagW, 51);
  say(card.tier.name, PAD + 15, bandTop + 68, type.head(30));
  let size = 95;
  ctx.font = type.wide(size);
  while (size > 46 && ctx.measureText(card.name).width > WIDE) { size -= 3; ctx.font = type.wide(size); }
  say(card.name, PAD - 2, bandTop + 180 - (95 - size) * 0.35, type.wide(size), look.fg);
  ctx.font = type.text(30, 600);
  card.lines.flatMap(l => wrap(ctx, l, WIDE)).slice(0, 3).forEach((l, i, all) => say(l, PAD, bandTop + (all.length > 2 ? 222 : 242) + i * 40, type.text(30, 600), look.fg));

  // The numbers, spread from edge to edge, and the best of the trophy case.
  const has = card.trophies.length > 0, sy = has ? 996 : 1080;
  ctx.font = type.wide(70);
  const widths = card.stats.map(([v, l]) => { ctx.font = type.wide(70); const a = ctx.measureText(String(v)).width; ctx.font = type.text(28); return Math.max(a, ctx.measureText(l).width); });
  const room = (WIDE - widths.reduce((a, w) => a + w, 0)) / Math.max(1, widths.length - 1);
  let sx = PAD;
  card.stats.forEach(([v, l], i) => { say(v, sx, sy, type.wide(70)); say(l, sx, sy + 42, type.text(28), QUIET); sx += widths[i] + room; });
  if (has) {
    ctx.font = type.text(24, 700);
    const names = card.trophies.map(t => ctx.measureText(t.name).width);
    let count = names.length;
    while (count > 1 && names.slice(0, count).reduce((a, w) => a + Math.max(w, 88), 0) + 26 * (count - 1) > WIDE) count -= 1;
    const used = names.slice(0, count).map(w => Math.max(w, 88));
    const between = count > 3 ? (WIDE - used.reduce((a, w) => a + w, 0)) / (count - 1) : 70;
    let tx = PAD;
    for (let i = 0; i < count; i++) { contain(ctx, prizes[i], tx + used[i] / 2 - 60, 1084, 120, 107); say(card.trophies[i].name.replace(/'/g, '’'), tx + used[i] / 2, 1225, type.text(24, 700), INK, 'center'); tx += used[i] + between; }
  }

  // The game.
  ctx.fillStyle = '#1443C4';
  ctx.fillRect(0, 1270, CARD_W, 80);
  contain(ctx, mark, PAD, 1284, 45, 52);
  say('Blue Chip Prospect', PAD + 63, 1321, type.wide(32), '#fff');
  say('blue-chip-prospect.com', CARD_W - PAD, 1320, type.text(28, 600), '#fff', 'right');
}
