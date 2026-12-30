// A CLUB'S REAL JERSEY, DRAWN.
//
// The list in data/clubJerseys says what every club wears, and this draws it.
// The shape is the national teams' (public/img/jerseys): the body runs from
// x 68 to 274, the shoulders start at y 17 and the hem is at 337. The list's
// heights are measured on another drawing, and row.y() turns them into these.
import { CLUB_JERSEYS } from '../data/clubJerseys';
import { LETTERS } from '../data/jerseyLetters';
import { getTeamData } from '../data/teams';

const INK = '#14120E', CLOTH = { w: '#FFFFFF', k: '#1A1918' };
const CUT = 'M120 17C96 20 62 26 46 38C33 48 27 70 26 90C25 122 20 160 19 200L12 287Q12 292 17 294Q42 300 68 301V337H274V301Q300 300 325 294Q330 292 330 287L323 200C322 160 317 122 316 90C315 70 309 48 296 38C280 26 246 20 222 17Q171 42 120 17Z';

const r = (n) => Math.round(n * 10) / 10;
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, width) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}"/>`;
const flip = (svg) => `<g transform="matrix(-1 0 0 1 342 0)">${svg}</g>`;
const both = (svg) => svg + flip(svg);
const sides = (d, fill) => both(path(d, fill));
const shade = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
// Across the measured drawing, where 55.5 is the middle: from the left, and from the right.
const X = (px) => r(171 - (55.5 - px) * 3.07);
const M = (px) => r(342 - X(px));

// '87k91w95t' is black from 87, white from 91, then t from 95.
const bandsOf = (s, end) => {
  const all = [...(s || '').matchAll(/([\d.]+)(\w)/g)].map(m => [+m[1], m[2]]);
  return all.map(([from, c], i) => [from, all[i + 1]?.[0] ?? end, c]);
};

/** The helpers one jersey is drawn with: its colours, its heights and its bands. */
function pen(club, side) {
  const e = side.e || club.e || 145, k = side.k ?? 0.12;
  const colour = (c) => club.p[c] || CLOTH[c] || c;
  const y = (n) => r(337 - (e - n) * 3.1);
  return {
    e, y, colour,
    band: (a, b, c) => path(`M68 ${y(a)}H274V${y(b)}H68Z`, colour(c)),
    sleeve: (a, b, c) => sides(`M0 ${r(y(a) - 68 * k)}L69 ${y(a)}V${y(b)}L0 ${r(y(b) - 68 * k)}Z`, colour(c)),
    // Shoulders in another colour, down to a height.
    yoke: (c, at) => {
      const d = side.d ?? -8, o = r(y(at) + d * 3), dip = r(y(at) + d * 0.2 + 2);
      return path(`M0 0H342V${o}Q306 ${dip} 274 ${y(at)}H68Q36 ${dip} 0 ${o}Z`, colour(c));
    },
    // A chest in another colour with rounded shoulders, from xt at the top to xb at the hem.
    panel: (at, c, xt, xb) => path(`M${X(xb)} 345V${y(e - 8)}L${X(xt)} ${y(at + 15)}Q${X(xt + 0.6)} ${y(at + 1)} ${X(xt + 11)} ${y(at)}H${M(xt + 11)}Q${M(xt + 0.6)} ${y(at + 1)} ${M(xt)} ${y(at + 15)}L${M(xb)} ${y(e - 8)}V345Z`, colour(c)),
    // A jagged edge, for mountains and treetops.
    zig: (x0, x1, n, hi, lo, seed) => {
      let d = '';
      for (let i = 0; i < n; i++) {
        const w = (x1 - x0) / n, a = x0 + i * w, v = ((i * 7 + seed) % 5) / 5;
        d += `L${r(a + w * 0.5)} ${y(hi + v * 4)}L${r(a + w)} ${y(lo - v * 2)}`;
      }
      return d;
    }
  };
}

// The parts only some clubs have, by the name the list gives them.
const PARTS = {
  slv: ({ colour }, [c]) => sides('M0 0H69V345H0Z', colour(c)),
  front: ({ colour, y }, [c, to]) => path(`M68 0H274V${y(+to)}H68Z`, colour(c)),
  pan: ({ panel }, [at, c, xt, xb]) => panel(+at, c, +xt, +xb),
  bul: ({ colour, y }, [c, a, b, x]) => {
    const [top, low, at] = [+a, +b, +x];
    return path(`M${X(27)} ${y(top)}Q${X(at)} ${y(top)} ${X(at)} ${y(top + 13)}V${y(low - 14)}Q${X(at)} ${y(low - 2)} 68 ${y(low + 4)}V345H274V${y(low + 4)}Q${M(at)} ${y(low - 2)} ${M(at)} ${y(low - 14)}V${y(top + 13)}Q${M(at)} ${y(top)} ${M(27)} ${y(top)}Z`, colour(c));
  },
  swp: ({ colour, y }, [a, b]) => [[-2.4, a], [0, b]].map(([o, c]) => sides(`M0 ${y(113 + o)}Q36 ${y(108 + o)} 69 ${y(95 + o)}V345H0Z`, colour(c))).join(''),
  side: ({ colour, y }, [c, from]) => sides(+from < 45 ? 'M68 0H79V345H68Z' : `M67 ${y(+from)}Q86 ${y(+from + 3)} 86 ${y(+from + 12)}V345H67Z`, colour(c)),
  cur: ({ colour, y }, [c, at]) => {
    const n = +at, curve = (Z) => line(`M${Z(43)} 18Q${Z(26)} ${y(n)} ${Z(13)} ${y(n + 3)}Q${Z(4)} ${y(n + 6)} ${Z(1)} ${y(n + 18)}`, colour(c), 9);
    return curve(X) + curve(M);
  },
  arm: ({ colour }, [c, by]) => sides(`M-5 0H${70 + +by}L${40 + +by} 58Q${26 + +by} 92 ${22 + +by} 170L${12 + +by} 345H-5Z`, colour(c)),
  ins: ({ colour, y }, [c, by]) => sides(`M69 ${y(80)}L${68 - by} 345H69Z`, colour(c)),
  wed: ({ colour, y }, [a, b]) => sides(`M68 ${y(134)}L128 345H68Z`, colour(a)) + path(`M68 ${y(143)}H274V345H68Z`, colour(b)),
  pit: ({ colour, y }, [a, b]) => sides(`M69 ${y(66)}Q48 ${y(80)} 48 ${y(98)}Q50 ${y(110)} 69 ${y(114)}Z`, colour(b)) + sides(`M69 ${y(68)}Q52 ${y(81)} 52 ${y(98)}Q54 ${y(108)} 69 ${y(112)}Z`, colour(a)),
  flare: ({ colour, y }, cs) => [88, 82, 75].map((x, i) => sides(`M68 ${y(106 + i * 3)}Q${x - 1} ${y(118 + i * 2)} ${x} 345H68Z`, colour(cs[i]))).join(''),
  vert: ({ colour, y }, [a, b]) => sides(`M27 ${y(88)}H35L31 ${y(112)}H22Z`, colour(a)) + sides(`M39 ${y(88)}H48L45 ${y(112)}H35Z`, colour(b)),
  wing: ({ colour }, [a, b]) => sides('M126 18L133 62L63 106L58 34Z', colour(a)) + ['M133 60L62 105', 'M138 50L66 72', 'M126 34L62 46'].map(d => both(line(d, colour(b), 5))).join('') + sides('M44 36L60 28L69 102L56 78Z', colour(b)),
  sliv: ({ colour, y }, [c]) => sides(`M56 ${y(74)}H69V${y(105)}H47Z`, colour(c)),
  rag: ({ colour, y }, [a, b]) => {
    const d = `M${X(42)} ${y(42)}Q${X(27)} ${y(56)} ${X(21.5)} ${y(88)}`;
    return both(line(d, colour(a), 20) + line(d, colour(b), 12));
  },
  rays: ({ colour, y }, cs, side) => [[2, 8, 0], [8, 13, 1], [17, 21.5, 0], [21.5, 26, 1], [30, 34, 0], [34, 38, 1]].map(([a, b, i]) => sides(`M${X(a)} ${y(66)}L${X(a + 5)} ${y(30)}H${X(b + 5)}L${X(b)} ${y(66)}Z`, colour(cs[i]))).join('')
    + path(`M0 ${y(58)}Q34 ${y(63)} 68 ${y(62)}H274Q308 ${y(63)} 342 ${y(58)}V${y(75)}H0Z`, colour(side.b)),
  mount: ({ colour, y, zig }, [a, b, c, under]) => {
    const range = (o, col, hi, lo, n, s) => path(`M68 345V${y(lo + o)}${zig(68, 274, n, hi + o, lo + o, s)}V345Z`, colour(col))
      + sides(`M0 345V${y(lo + o - 20)}${zig(0, 68, Math.round(n / 2.6), hi + o - 20, lo + o - 20, s + 2)}V345Z`, colour(col));
    return (under ? range(-1.6, under, 121, 129, 6, 1) : '') + range(0, a, 121, 129, 6, 1) + range(4, b, 121, 130, 7, 3) + range(8, c, 121, 132, 15, 2);
  },
  col: ({ colour, y }, [a, b, c]) => {
    const front = (at, x1, x2, x3) => `M${X(x3)} ${y(137)}L${X(x2 + 1)} ${y(125)}V${y(100)}L${X(x1)} ${y(at + 16)}Q${X(x1 + 1)} ${y(at)} ${X(x1 + 7)} ${y(at)}H${M(x1 + 7)}Q${M(x1 + 1)} ${y(at)} ${M(x1)} ${y(at + 16)}L${M(x2 + 1)} ${y(100)}V${y(125)}L${M(x3)} ${y(137)}V345H${X(x3)}Z`;
    const hills = (o) => `M68 ${y(132 + o)}L${X(28)} ${y(134 + o)}L171 ${y(119 + o)}L${M(28)} ${y(134 + o)}L274 ${y(132 + o)}V345H68Z`;
    return path(front(57.5, 16, 11.5, 16), colour(a)) + path(front(61, 19.5, 15, 19.5), colour(b)) + path(hills(0), colour(a)) + path(hills(3.4), colour(c));
  },
  cap: ({ colour, y, panel, e }, [a, n, s, ln, b, w]) => {
    const at = +a, to = +w;
    return panel(at, n, 16.3, 9.3) + panel(at + 2.6, s, 19, 11) + panel(at + 2.6, b, 23, 15.5)
      + path(`M${X(24)} ${y(at + 2.4)}H${M(24)}V${y(at + 5.4)}H${X(24)}Z`, colour(ln)) + sides(`M68 ${y(to)}Q${X(25.5)} ${y(to + 8)} ${X(26.5)} ${y(e - 7)}V345H68Z`, colour(n));
  },
  // A city's skyline, the same one every time.
  sky: ({ colour, y }, [c, from, seed]) => {
    const y0 = +from;
    let q = +seed * 97 + 13, x = 68, d = `M68 345V${y(y0 + 8)}`;
    const next = () => (q = (q * 16807) % 2147483647) / 2147483647;
    next();
    while (x < 274) {
      const w = 6 + next() * 15, h = y0 + 3 + next() * 6, kind = next(), to = Math.min(274, x + w), mid = r((x + to) / 2);
      d += kind < 0.4 ? `L${r(x)} ${y(h)}L${mid} ${y(kind < 0.14 ? y0 - 5 : h - 2.6)}L${r(to)} ${y(h)}` : `L${r(x)} ${y(h)}H${r(to)}`;
      x = to;
    }
    return path(`${d}V345Z`, colour(c));
  },
  fade: ({ colour, y }, [c, a, b]) => Array.from({ length: 18 }, (_, i) => `<path d="M${68 + i * 6} ${y(+a)}h6.3V${y(+b)}h-6.3Z" fill="${colour(c)}" fill-opacity="${Math.round((i + 0.6) / 18 * 100) / 100}"/>`).join('') + path(`M176 ${y(+a)}H274V${y(+b)}H176Z`, colour(c))
};

// What goes on last, over the stripes.
const ON_TOP = {
  tree: ({ colour, y, zig }, [c]) => path(`M68 ${y(116)}V${y(111)}${zig(68, 274, 17, 109, 112.5, 3)}V${y(116)}Z`, colour(c)),
  chev: ({ colour, y }, [c]) => [84, 91, 98].map(n => sides(`M${X(2)} ${y(n + 2)}L${X(11)} ${y(n - 5)}L${X(18)} ${y(n + 2)}V${y(n + 6)}L${X(11)} ${y(n - 1)}L${X(2)} ${y(n + 6)}Z`, colour(c))).join('')
};

const glyph = (d, place, paint) => `<path d="${d}" transform="${place}" ${paint}/>`;
const edged = (c, width) => `fill="${c}" stroke="${c}" stroke-width="${width}" stroke-linejoin="round"`;
const f3 = (n) => Math.round(n * 1000) / 1000;

// What's only on the front, which the back leaves off: names, flags and stars.
const WRITING = {
  stars: ({ colour, y }, [c]) => [[37, 72], [48, 75]].map(([px, n]) => sides(Array.from({ length: 10 }, (_, i) => {
    const turn = -Math.PI / 2 + i * Math.PI / 5, far = i % 2 ? 3.6 : 9;
    return `${i ? 'L' : 'M'}${r(X(px) + far * Math.cos(turn))} ${r(y(n) + far * Math.sin(turn))}`;
  }).join('') + 'Z', colour(c))).join(''),
  // New York and Utah, letter by letter down the chest.
  word: ({ colour, y }, [text, c, edge]) => {
    const rangers = text === 'RANGERS', [x0, y0, x1, y1, h] = rangers ? [32, 75, 80, 108, 30] : [36, 82, 74, 110, 38];
    const at = [...text].map((ch, i, all) => [ch, r(X(x0) + (X(x1) - X(x0)) * i / (all.length - 1)), r(y(y0) + (y(y1) - y(y0)) * i / (all.length - 1))]);
    const put = (paint) => at.map(([ch, x, top]) => glyph(LETTERS[(rangers ? '' : 'm') + ch][0], `translate(${x} ${top}) ${rangers ? 'rotate(20) ' : 'skewX(-10) '}scale(${h / 100 * (rangers ? 0.8 : 0.95)} ${h / 100})`, paint)).join('');
    return (rangers ? put(edged(colour(edge), 17)) : '') + put(`fill="${colour(c)}"`);
  },
  arc: (p, args, side) => letters(p, args, side, false),
  dia: (p, args, side) => letters(p, args, side, true),
  // Carolina's hurricane flags.
  flag: ({ colour }) => {
    const pole = (c, w) => `<path d="M118 239L206 110" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
    const flag = (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0L52 -14L40 34L-14 46Z" fill="${colour('r')}" stroke="#FFFFFF" stroke-width="4" stroke-linejoin="round"/><path d="M13 9L36 3L29 25L5 31Z" fill="#1A1918"/></g>`;
    return pole('#FFFFFF', 9) + flag(178, 140) + flag(144, 188) + pole('#A9B0B6', 4.5);
  }
};

// A name across the chest: arched, or running down it. A comma starts a second line, and an underscore is a space.
function letters({ colour }, [c, edge, text], side, down) {
  const lines = text.split(','), two = lines.length > 1;
  // Higher up, when the crest goes under it.
  const lift = /(^| )(hi|two) /.test(side.x) ? (/two/.test(side.x) ? 40 : 46) : 0;
  return lines.map((word, li) => {
    const flat = two && li, n = word.length, wide = [...word].map(ch => LETTERS[ch][1] + 16), sum = wide.reduce((a, b) => a + b, 0) - 16;
    const step = n < 5 ? 46 : n < 9 ? 164 / (n - 1) : 20.5;
    const sx = down ? (n < 5 ? 0.4 : 0.21) : Math.min((two ? 152 : 160) / sum, two ? 0.27 : 0.36);
    const sy = down ? (n < 5 ? 0.5 : 0.27) : Math.min(two ? 0.31 : 0.42, sx * 1.5);
    const top = (two ? 136 + li * 44 : 166) - lift;
    let at = -sum / 2;
    const placed = [...word].map((ch, i) => {
      const m = at + LETTERS[ch][1] / 2, u = m / (sum / 2), off = i - (n - 1) / 2;
      at += wide[i];
      if (down) return [ch, r(171 + off * (n < 5 ? step : Math.min(step, 150 / (n - 1)))), r(n < 5 ? 160 + off * 36 : 112 + i * 102 / (n - 1)), 0];
      return [ch, r(171 + m * sx), r(top + (flat ? 0 : u * u * 11)), r(flat ? 0 : u * 11)];
    });
    const put = (paint) => placed.map(([ch, x, y, turn]) => glyph(LETTERS[ch][0], `translate(${x} ${y}) rotate(${turn}) scale(${f3(sx)} ${f3(sy)})`, paint)).join('');
    return (edge ? put(edged(colour(edge), 16)) : '') + put(`fill="${colour(c)}"`);
  }).join('');
}

function drawJersey(club, side, back) {
  const p = pen(club, side), cloth = p.colour(side.b), collar = p.colour(side.c);
  const parts = (side.x || '').split(' ').filter(Boolean).map(t => { const [name, ...args] = t.split(':'); return [name, args]; });
  const put = (from) => parts.map(([name, args]) => (Object.hasOwn(from, name) ? from[name](p, args, side) : '')).join('');
  const shoulders = [...(side.y || '').matchAll(/(\w)([\d.]+)/g)].reverse().map(m => p.yoke(m[1], +m[2])).join('');
  const bands = bandsOf(side.m).filter(b => b[1]).map(b => p.band(...b)).join('') + bandsOf(side.s, p.e + 20).map(b => p.sleeve(...b)).join('') + bandsOf(side.h, p.e + 4).map(b => p.band(...b)).join('');
  const neck = back ? line('M121 19Q171 43 221 19', INK, 13) + line('M121 19Q171 43 221 19', collar, 9.5)
    : `<path d="M135 20Q171 38 207 20C202 48 188 64 171 72C154 64 140 48 135 20Z" fill="${shade(collar, 0.62)}" stroke="${INK}" stroke-width="1.6"/><path d="M120 17C123 58 148 88 171 97C194 88 219 58 222 17L207 20C202 48 188 64 171 72C154 64 140 48 135 20Z" fill="${collar}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-17.5 -62 377 404" width="377" height="404"><path d="M-20 -50H362V-40H-20Z" fill="${INK}" opacity=".4"/><path d="M171 6V-10Q171 -18 179 -21Q190 -25 190 -36Q190 -49 176 -49Q163 -49 163 -37" fill="none" stroke="#C2CCD6" stroke-width="6" stroke-linecap="round"/><path d="M112 33Q166 4 171 6Q176 4 230 33" fill="none" stroke="#C98650" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>`
    + `<clipPath id="c"><path d="${CUT}"/></clipPath>${path(CUT, cloth)}<g clip-path="url(#c)">${put(PARTS)}${shoulders}${bands}${put(ON_TOP)}${back ? '' : put(WRITING)}</g>`
    + `${line('M68 100V301M274 100V301', INK, 1.8)}<path d="${CUT}" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>${neck}</svg>`;
}

const bright = (hex) => { const [a, b, c] = [1, 3, 5].map(i => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2); return 0.2126 * a + 0.7152 * b + 0.0722 * c; };
const contrast = (a, b) => { const [hi, lo] = [bright(a), bright(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };

// The colour of what's sewn on: white where it reads, or the club's own dark one.
function inkOn(ground, club) {
  if (contrast(ground, CLOTH.w) >= 3) return CLOTH.w;
  const own = Object.values(club.p).filter(c => contrast(ground, c) >= 4.5).sort((a, b) => contrast(ground, a) - contrast(ground, b))[0];
  return own || CLOTH.k;
}

const drawn = new Map();

/**
 * What a club wears, home or away: art is the drawing, patch the crest that goes
 * over it, and the colours are for what a player on the ice shows of it. null
 * for a club that isn't in the list. back is the back of it, with nothing on.
 */
export function clubJersey(teamId, league, home, back = false) {
  const club = CLUB_JERSEYS[league]?.[teamId];
  if (!club) return null;
  const key = [league, teamId, home, back].join();
  if (drawn.has(key)) return drawn.get(key);
  const side = home ? club.home : club.away, { colour, y } = pen(club, side), team = getTeamData(teamId, league);
  // f is the chest, on a jersey whose arms are another colour than its front.
  const body = colour(side.f || side.b), under = [...(side.x || '').matchAll(/(?:^| )(?:arm|slv):(\w)/g)].map(m => colour(m[1])).at(-1) || colour(side.b);
  // An arm on the ice is the colour there's most of below the shoulder, with the colour at the top above it.
  const bands = [[0, 0, under], ...bandsOf(side.s, 165).map(([from, to, c]) => [from, to, colour(c)])];
  bands[0][1] = bands[1]?.[0] ?? 165;
  const much = {};
  for (const [from, to, c] of bands) much[c] = (much[c] || 0) + Math.max(0, Math.min(to, 140) - Math.max(from, 80));
  const arms = Object.keys(much).sort((m, n) => much[n] - much[m])[0], top = bands.find(([, to]) => to > 65)[2];
  const yokes = [...(side.y || '').matchAll(/(\w)([\d.]+)/g)].map(m => [colour(m[1]), y(+m[2])]);
  const sleeve = top !== arms ? top : yokes[0]?.[0] || top;
  const stripes = [...new Set(bands.slice(1).map(m => m[2]))].filter(c => c !== arms);
  // What's under the letter: the shoulders, if they come down that far and aren't just a line there.
  const front = (side.x || '').match(/(?:^| )front:(\w)/)?.[1];
  const ground = yokes.find(([, to], i) => to > 62 && (yokes[i - 1]?.[1] ?? 0) < 53)?.[0] || colour(front || side.b);
  const src = side.crest ? `/img/crests/jerseys/${side.crest}`
    : league === 'NHL' ? `/img/nhl/logos/nhl/svg/${teamId}_${side.on || (home ? 'dark' : 'light')}.svg` : (side.on === 'dark' && team?.logoDark) || team?.logo;
  const out = {
    art: `data:image/svg+xml,${encodeURIComponent(drawJersey(club, side, back))}`,
    patch: side.at && !back ? { src, at: side.at, hide: side.hide } : null,
    body, arms, sleeve: sleeve === arms ? null : sleeve, trim: stripes[0] || arms, second: stripes[1] || stripes[0] || arms,
    letter: { fill: inkOn(ground, club), edge: ground }, number: { fill: inkOn(body, club), edge: body }
  };
  drawn.set(key, out);
  return out;
}
