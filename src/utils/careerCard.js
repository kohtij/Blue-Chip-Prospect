// THE CAREER CARD.
//
// A trading card for the end of a career, drawn on a canvas so the picture on
// the screen is the picture that's saved and shared: 1080 by 1350, the size
// Instagram and Reddit show whole. The retirement screens fill in the card
// (see components/CareerCard) for a player or a coach; this only draws it.
// Design B1e from the Career Card canvas: the rating and the career score on
// top, the career as a bar a season under the clubs it was played for, the
// name in a band tinted with the tier, then the numbers and the trophies.
//
// card = { accent, name, sub, big, bigLabel, score, scoreLabel,
//          tier: { name, hex }, bars: [{ v, main }], spans: [{ start, name, n, main }],
//          line, tiles: [[label, value]], trophies: [name] }

export const CARD_W = 1080;
export const CARD_H = 1350;

const FONT = 'Inter, system-ui, sans-serif';
const font = (weight, size) => `${weight} ${size}px ${FONT}`;
const GREY = '#8c96a8';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

// Letter spacing by hand, for the caps labels, so it doesn't depend on the
// browser supporting ctx.letterSpacing.
function spaced(ctx, text, x, y, spacing, align = 'left') {
  const widths = [...text].map(ch => ctx.measureText(ch).width);
  const total = widths.reduce((a, w) => a + w, 0) + spacing * Math.max(0, text.length - 1);
  let at = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  ctx.textAlign = 'left';
  [...text].forEach((ch, i) => { ctx.fillText(ch, at, y); at += widths[i] + spacing; });
  return total;
}

// Words onto lines no wider than max. Returns the lines.
function wrap(ctx, text, max) {
  const lines = [];
  let line = '';
  for (const word of String(text).split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) { lines.push(line); line = word; } else line = next;
  }
  if (line) lines.push(line);
  return lines;
}

/** Draws the card onto a 1080 by 1350 canvas context. */
export function drawCareerCard(ctx, card) {
  const accent = card.accent || '#3F6CF5';
  const tierHex = card.tier?.hex || accent;
  const pad = 40;
  const x0 = pad, y0 = pad, w = CARD_W - pad * 2, h = CARD_H - pad * 2;
  const left = x0 + 44, right = x0 + w - 44, width = right - left;
  ctx.textBaseline = 'alphabetic';

  // The ground and the frame, in the tier's colour with a faint glow.
  ctx.fillStyle = '#04060b';
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.save();
  roundRect(ctx, x0, y0, w, h, 36);
  ctx.shadowColor = `${tierHex}48`;
  ctx.shadowBlur = 70;
  ctx.fillStyle = '#0d1118';
  ctx.fill();
  ctx.restore();
  ctx.save();
  roundRect(ctx, x0, y0, w, h, 36);
  ctx.clip();
  const bg = ctx.createLinearGradient(0, y0, 0, y0 + h);
  bg.addColorStop(0, '#121722');
  bg.addColorStop(1, '#080a0f');
  ctx.fillStyle = bg;
  ctx.fillRect(x0, y0, w, h);

  // THE TOP: the rating tile and the career score.
  let y = y0 + 40;
  const tile = 156;
  roundRect(ctx, left, y, tile, tile, 24);
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = font(900, 88);
  ctx.textAlign = 'center';
  ctx.fillText(String(card.big ?? ''), left + tile / 2, y + 100);
  ctx.font = font(800, 16);
  spaced(ctx, card.bigLabel || '', left + tile / 2, y + 132, 2.4, 'center');
  if (card.score != null) {
    ctx.fillStyle = tierHex;
    ctx.font = font(900, 80);
    ctx.textAlign = 'right';
    ctx.fillText(Number(card.score).toLocaleString('en-US'), right, y + 72);
    ctx.fillStyle = GREY;
    ctx.font = font(800, 18);
    spaced(ctx, card.scoreLabel || 'CAREER SCORE', right, y + 108, 3.2, 'right');
  }
  y += tile + 28;

  // THE CAREER, a bar a season. The league the career is measured in is in
  // the accent, everything before or below it in grey.
  const bars = card.bars || [];
  const barH = 224;
  if (bars.length) {
    const gap = bars.length > 20 ? 4 : 8;
    const bw = (width - gap * (bars.length - 1)) / bars.length;
    const top = Math.max(1, ...bars.map(b => b.v || 0));
    bars.forEach((b, i) => {
      const bh = Math.max(6, Math.round(((b.v || 0) / top) * barH));
      const bx = left + i * (bw + gap), by = y + barH - bh;
      if (b.main) {
        const g = ctx.createLinearGradient(0, by, 0, by + bh);
        g.addColorStop(0, accent);
        g.addColorStop(1, `${accent}55`);
        ctx.fillStyle = g;
      } else ctx.fillStyle = '#3a4250';
      roundRect(ctx, bx, by, bw, bh, Math.min(6, bw / 3));
      ctx.fill();
    });
    y += barH + 12;

    // The clubs under their seasons: a line as long as his time there, the
    // year he arrived and the name, where there's room for them.
    const spans = card.spans || [];
    const total = spans.reduce((n, s) => n + s.n, 0) || 1;
    let sx = left, deepest = 0;
    spans.forEach((s) => {
      const sw = (s.n / total) * (width + gap) - gap;
      ctx.fillStyle = s.main ? accent : '#3a4250';
      ctx.fillRect(sx, y, Math.max(2, sw), 4);
      let ly = y + 30;
      if (sw >= 52) {
        ctx.fillStyle = GREY;
        ctx.font = font(700, 20);
        ctx.textAlign = 'left';
        ctx.fillText(String(s.start), sx, ly);
        ly += 26;
      }
      // The name only where every line of it fits, two lines at most, so a
      // short stay never prints over the club after it.
      ctx.font = font(800, 22);
      const lines = wrap(ctx, s.name, sw - 6);
      if (sw >= 52 && lines.length <= 2 && lines.every(ln => ctx.measureText(ln).width <= sw - 6)) {
        ctx.fillStyle = '#cbd5e1';
        lines.forEach((ln, li) => { ctx.textAlign = 'left'; ctx.fillText(ln, sx, ly + li * 26); });
        ly += 26 * lines.length;
      }
      deepest = Math.max(deepest, ly - y);
      sx += sw + gap;
    });
    y += deepest + 16;
  }

  // THE NAME, in a band tinted with the tier.
  ctx.font = font(900, 88);
  let size = 88;
  const nameText = String(card.name || '').toUpperCase();
  while (size > 56 && ctx.measureText(nameText).width > width) { size -= 4; ctx.font = font(900, size); }
  const nameLines = wrap(ctx, nameText, width);
  ctx.font = font(700, 24);
  const subLines = wrap(ctx, card.sub || '', width);
  const bandH = 24 + 22 + 14 + nameLines.length * size * 0.95 + 14 + subLines.length * 32 + 20;
  ctx.fillStyle = `${tierHex}22`;
  ctx.fillRect(x0, y, w, bandH);
  ctx.fillStyle = `${tierHex}55`;
  ctx.fillRect(x0, y, w, 2);
  ctx.fillRect(x0, y + bandH - 2, w, 2);
  let ny = y + 24 + 18;
  ctx.fillStyle = tierHex;
  ctx.font = font(900, 22);
  spaced(ctx, String(card.tier?.name || '').toUpperCase(), left, ny, 2.6);
  ny += 14 + size * 0.8;
  ctx.fillStyle = '#ffffff';
  ctx.font = font(900, size);
  for (const ln of nameLines) { ctx.textAlign = 'left'; ctx.fillText(ln, left, ny); ny += size * 0.95; }
  ny += 14 - size * 0.95 + 32;
  ctx.fillStyle = GREY;
  ctx.font = font(700, 24);
  for (const ln of subLines) { ctx.fillText(ln, left, ny); ny += 32; }
  y += bandH;

  // THE REST, spread between the band and the footer: the career's one line,
  // the four numbers in one divided box, and the trophy case.
  const parts = [];
  if (card.line) {
    ctx.font = font(700, 26);
    const lines = wrap(ctx, card.line, width);
    parts.push({ height: lines.length * 36, draw: (py) => {
      ctx.fillStyle = '#cbd5e1';
      ctx.font = font(700, 26);
      lines.forEach((ln, i) => { ctx.textAlign = 'left'; ctx.fillText(ln, left, py + 26 + i * 36); });
    } });
  }
  const tiles = card.tiles || [];
  if (tiles.length) {
    const th = 124;
    parts.push({ height: th, draw: (py) => {
      roundRect(ctx, left, py, width, th, 20);
      ctx.fillStyle = '#0d1118';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#232a36';
      ctx.stroke();
      const cw = width / tiles.length;
      tiles.forEach(([label, value], i) => {
        const cx = left + i * cw;
        if (i) { ctx.fillStyle = '#232a36'; ctx.fillRect(cx, py + 1, 2, th - 2); }
        ctx.fillStyle = GREY;
        ctx.font = font(800, 18);
        spaced(ctx, String(label).toUpperCase(), cx + 24, py + 40, 2.6);
        ctx.fillStyle = i === tiles.length - 1 ? '#9FB4FF' : '#ffffff';
        let vs = 48;
        ctx.font = font(900, vs);
        while (vs > 28 && ctx.measureText(String(value)).width > cw - 44) { vs -= 2; ctx.font = font(900, vs); }
        ctx.textAlign = 'left';
        ctx.fillText(String(value), cx + 24, py + 98);
      });
    } });
  }
  const trophies = card.trophies || [];
  if (trophies.length) {
    ctx.font = font(800, 24);
    const rows = [];
    let row = [], cx = 0;
    for (const t of trophies) {
      const cw = ctx.measureText(t).width + 36;
      if (cx + cw > width && row.length) { rows.push(row); row = []; cx = 0; }
      row.push({ t, cw, x: cx });
      cx += cw + 12;
    }
    rows.push(row);
    parts.push({ height: rows.length * 60 - 10, draw: (py) => {
      ctx.font = font(800, 24);
      rows.forEach((r, ri) => r.forEach(({ t, cw, x }) => {
        const intl = /olympic|world|gold|silver|bronze/i.test(t);
        roundRect(ctx, left + x, py + ri * 60, cw, 50, 14);
        ctx.fillStyle = intl ? 'rgba(192,132,252,0.14)' : 'rgba(245,158,11,0.14)';
        ctx.fill();
        ctx.fillStyle = intl ? '#c084fc' : '#F59E0B';
        ctx.textAlign = 'left';
        ctx.fillText(t, left + x + 18, py + ri * 60 + 34);
      }));
    } });
  }
  const fy = y0 + h - 40;
  const room = fy - 40 - y - 28;
  const used = parts.reduce((n, p) => n + p.height, 0);
  const gapY = Math.max(24, Math.min(56, (room - used) / Math.max(1, parts.length)));
  let py = y + gapY;
  for (const p of parts) { p.draw(py); py += p.height + gapY; }

  // The footer, always at the bottom.
  ctx.fillStyle = '#ffffff';
  ctx.font = font(900, 20);
  spaced(ctx, 'BLUE CHIP PROSPECT', left, fy, 5);
  ctx.fillStyle = GREY;
  ctx.font = font(600, 22);
  ctx.textAlign = 'right';
  ctx.fillText('blue-chip-prospect.com', right, fy);
  ctx.textAlign = 'left';
  ctx.restore();

  // The frame last, over the band's edges.
  roundRect(ctx, x0, y0, w, h, 36);
  ctx.lineWidth = 6;
  ctx.strokeStyle = tierHex;
  ctx.stroke();
}
