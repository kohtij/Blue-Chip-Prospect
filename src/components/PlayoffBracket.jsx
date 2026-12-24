import { getGamesPerMatchup, getWinsNeeded } from '../utils/appHelpers';
import { LEAGUE_CONFIG, getPrimaryRival, getTeamData } from '../data/teams';
import { bracketTree, nextLine, seedMark, seriesWinner, winsOf } from '../utils/bracketTree';
import TrophyImage from './TrophyImage';

// THE BRACKET UNDER THE CARDS.
//
// The whole bracket in the width of the panel, the West on the left and the
// East on the right where a league has them, and his run a blue line with his
// own club on a blue bar in every round he reaches. His
// rivals get their name in orange and nothing more, so the blue stays the
// strongest thing in it.
//
// Every place in it is there from the first night and stays put to the last: a
// round nobody has reached holds a grey disc where the crest will go, and the
// lines never move.
//
// It's drawn at a fixed size, one for phones and one for wider screens, and
// scales with the panel. Crests sit over the drawing as ordinary images, so
// they keep the game's fallback for a crest that fails to load.
const LINE = '#4F82FF';
const RIVAL = '#FF7A45';
const WHITE = '#f1f5f9';
const GREY = '#8c96a8';
const OUT = '#7f899b';
const GREEN = '#22E748';

const PHONE = { W: 346, abbr: 28, seedW: 12, font: 11, seedFont: 9.5, wins: 8, cup: 26, ends: 6 };
const WEB = { W: 752, abbr: 32, seedW: 14, font: 12, seedFont: 11.5, wins: 10, cup: 44, ends: 17 };

const label = (t) => String(t.abbr || t.id).slice(0, 3).toUpperCase();

// Where everything goes, for one of the two sizes. Each round is a column: a
// row (seed, crest, name), a row without the crest (a sixteen-team first round
// on a phone), or, where a row doesn't fit, the name under the seed and crest.
// NHL seeds (marks: A1, WC2) are wider than a number, so there the seed goes
// under the name instead.
function layout(phone, tree, single, marks) {
  const m = tree.left.length - 1;
  const big = m < 3;
  const base = phone ? PHONE : { ...WEB, ...(big ? { abbr: 35, seedW: 15, font: 13, seedFont: 12.5 } : {}) };
  const P = marks ? { ...base, seedW: phone ? 20 : 28, abbr: phone ? 27 : 30, ends: phone ? base.ends : 14 } : base;
  const rowH = m === 1 ? 60 : phone ? (big ? 34 : 23) : (big ? 42 : 30);
  const kind = Array.from({ length: m + 1 }, (_, k) => (k === 0
    ? (big || !phone ? 'row' : 'text')
    : phone || k === m ? 'stack' : 'row'));
  const crest = (phone ? [big ? 18 : 15, ...Array(m).fill(big ? 19 : 15)] : big ? [26, 28, 30] : [20, 22, 22, 26]).slice(0, m + 1);
  // On a phone only the shorter brackets have air to spare.
  const air = phone && big ? 2 : 0;
  const seedGap = phone ? 1 + air : 3;
  const crestGap = phone ? 2 + air / 2 : 5;
  const textGap = phone ? (marks ? 2 : 3) + air / 2 : 6;
  const width = kind.map((kd, k) => (kd === 'stack' ? Math.max(P.abbr, marks ? crest[k] : P.seedW + 1 + crest[k])
      : P.seedW + P.abbr + (kd === 'row' ? seedGap + crest[k] + crestGap : textGap)));
  const after = kind.slice(0, m).map((kd, k) => (kd === 'stack' ? (single(k) || marks ? 11 : 12)
    : single(k) ? (phone ? 12 : 20) : (phone ? (marks ? 15 : 16) + air : 23)));
  const X = [0];
  for (let k = 0; k < m; k++) X.push(X[k] + width[k] + after[k]);
  const spare = Math.max(0, (P.W / 2 - P.ends - width[m] - X[m]) / m);
  const spread = phone || big ? spare : Math.min(spare, 30);
  return {
    ...P, m, phone, kind, crest, seedGap, crestGap, textGap, air, width, spread,
    H: rowH * 2 ** m, X: X.map((x, k) => x + spread * k),
    y: (k, i) => (i + 0.5) * rowH * 2 ** k
  };
}

function Drawing({ phone, marks, tree, now, over, single, needs, lg, me, rival }) {
  const L = layout(phone, tree, single, marks);
  const { W, H, X, m } = L;
  const lines = [];
  const words = [];
  const crests = [];
  const discs = [];
  const mineAt = [];
  const line = (key, points, team, on) => lines.push({
    key, points: points.map(p => p.join(',')).join(' '),
    stroke: on && team?.id === me ? LINE : on ? '#55617a' : '#262e3d',
    width: on && team?.id === me ? 3 : 1.5
  });
  const word = (key, x, y, text, fill, size, weight, anchor) =>
    words.push(<text key={key} x={x} y={y} dy="0.36em" fill={fill} fontSize={size} fontWeight={weight} textAnchor={anchor}>{text}</text>);

  [tree.left, tree.right].forEach((side, s) => {
    const fx = (x) => (s ? W - x : x);
    const start = s ? 'end' : 'start';
    const end = s ? 'start' : 'end';
    side.forEach(({ teams, series }, k) => {
      const need = needs(k);
      teams.forEach((t, i) => {
        const y = L.y(k, i);
        const key = `${s}-${k}-${i}`;
        const mid = X[k] + L.width[k] / 2;
        const c = L.crest[k];
        if (!t) {
          // Nobody here yet: a disc where his crest will go. A first round has
          // no empty places, only seeds that skip it.
          if (k > 0) discs.push({ key, r: c * 0.36, at: L.kind[k] === 'stack' ? [fx(mid), y] : [fx(X[k] + L.seedW + L.seedGap + c / 2), y] });
          return;
        }
        const match = k < m ? series[i >> 1] : tree.final;
        const winner = seriesWinner(match, need);
        const out = !!winner && winner.id !== t.id;
        const mine = t.id === me;
        const tone = out && !mine ? OUT : mine ? '#fff' : t.id === rival ? RIVAL : WHITE;
        const weight = mine || t.id === rival ? 900 : 800;
        const seed = seedMark(t.seedLabel, t.seed);
        // His own club sits on a blue bar, the way his row does in every table.
        if (mine) {
          const stacked = L.kind[k] === 'stack';
          const pad = phone ? 3 : 6;
          const h = stacked ? c + L.font + (marks ? L.seedFont + 1 : 0) + (phone ? 7 : 12) : Math.max(c, L.font) + (phone ? 5 : 9);
          const w = L.width[k] + pad + (stacked ? pad : single(k) || k === m ? pad / 2 : L.wins + (phone ? 2 + L.air / 2 : 5));
          mineAt.push({ key, x: s ? W - (X[k] - pad) - w : X[k] - pad, y: y - h / 2, w, h, out });
        }
        const logo = (x, top) => crests.push({ key, x: s ? W - x - c : x, y: top, size: c, out: out && !mine, src: getTeamData(t.id, lg)?.logo });
        if (L.kind[k] === 'stack') {
          const seedW = seed && !marks ? (seed.length * L.seedFont * 0.62) + (phone ? 2 : 4) : 0;
          const left = mid - (seedW + c) / 2;
          const top = y - (c + L.font + 2 + (marks ? L.seedFont + 1 : 0)) / 2;
          if (seed && marks) word(`${key}s`, fx(mid), top + c + L.font + 2 + L.seedFont / 2, seed, mine ? '#D5DCEA' : GREY, L.seedFont, 700, 'middle');
          else if (seed) word(`${key}s`, fx(left), top + c / 2, seed, mine ? '#D5DCEA' : GREY, L.seedFont, 700, start);
          logo(left + seedW, top);
          word(key, fx(mid), top + c + 1 + L.font / 2, label(t), tone, L.font, weight, 'middle');
        } else {
          const name = X[k] + L.seedW + (L.kind[k] === 'row' ? L.seedGap + c + L.crestGap : L.textGap);
          if (seed) word(`${key}s`, fx(X[k] + L.seedW), y, seed, mine ? '#D5DCEA' : GREY, L.seedFont, 700, end);
          if (L.kind[k] === 'row') logo(X[k] + L.seedW + L.seedGap, y - c / 2);
          word(key, fx(name), y, label(t), tone, L.font, weight, start);
        }
        // His wins: after the name, or on the line itself where the name is
        // stacked, above it for the top club and below it for the bottom one.
        // A series that hasn't started has no score yet.
        if (k < m && match && (k <= now || over) && !single(k) && (match.team1?.id === t.id || match.team2?.id === t.id)) {
          const stacked = L.kind[k] === 'stack';
          const x = X[k] + L.width[k] + L.wins / 2 + (stacked ? 1.5 + L.spread / 4 : phone ? 2 + L.air / 2 : 4);
          word(`${key}w`, fx(x), stacked ? y + (i % 2 ? 9 : -8) : y, winsOf(match, t.id), winner && !out ? GREEN : out ? GREY : WHITE, L.font, 900, 'middle');
        }
      });

      series.forEach((match, i) => {
        // A league that reseeds has no fixed path to draw.
        if (!match || tree.reseeds) return;
        const winner = seriesWinner(match, need);
        const next = side[k + 1].teams[i];
        const stacked = L.kind[k] === 'stack';
        const from = X[k] + L.width[k] + (single(k) ? (stacked ? 1 : phone ? 3 : 6) : stacked ? 1 : phone ? 11 + L.air : 16);
        const to = X[k + 1] - (phone ? 2 : 3);
        const joint = stacked ? to - 2 - L.spread * 0.3 : (from + to) / 2;
        const yMid = L.y(k + 1, i);
        [0, 1].forEach(j => {
          const t = teams[2 * i + j];
          const y = L.y(k, 2 * i + j);
          line(`${s}-${k}-${i}-${j}`, [[fx(from), y], [fx(joint), y], [fx(joint), yMid]], t, !!t && (!winner || winner.id === t.id));
        });
        line(`${s}-${k}-${i}-n`, [[fx(joint), yMid], [fx(to), yMid]], next, !!next);
      });
    });
  });

  const f = tree.final;
  const finalists = tree.left[m].teams[0] && tree.right[m].teams[0];
  const cupTop = H / 2 - L.cup / 2 - (phone ? 36 : 50);
  const pct = (v, of) => `${(v / of) * 100}%`;
  return (
    <div className="relative w-full" style={{ aspectRatio: `${W} / ${H}` }}>
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full h-full overflow-visible tabular-nums" fill="none" strokeLinejoin="round">
        {mineAt.map(b => <rect key={b.key} x={b.x} y={b.y} width={b.w} height={b.h} rx={phone ? 5 : 8} fill="#3F6CF5" fillOpacity={b.out ? 0.3 : 0.55} />)}
        {lines.sort((a, b) => a.width - b.width).map(l => <polyline key={l.key} points={l.points} stroke={l.stroke} strokeWidth={l.width} />)}
        {discs.map(d => <circle key={d.key} cx={d.at[0]} cy={d.at[1]} r={d.r} fill="#1b2230" />)}
        {words}
        {finalists && (now === m || over) && !single(m) && f?.team1?.id && (
          <text x={W / 2} y={H / 2 + (phone ? 28 : 41)} dy="0.36em" textAnchor="middle" fill="#fff" fontSize={phone ? 14 : 17} fontWeight="900">
            {winsOf(f, tree.left[m].teams[0].id)}-{winsOf(f, tree.right[m].teams[0].id)}
          </text>
        )}
      </svg>
      {crests.map(({ key, x, y, size, out, src }) => src && (
        <img key={key} src={src} alt="" className={`absolute object-contain ${out ? 'grayscale opacity-30' : ''}`}
             style={{ left: pct(x, W), top: pct(y, H), width: pct(size, W), height: pct(size, H) }} />
      ))}
      <div className="absolute flex items-center justify-center" aria-hidden="true"
           style={{ left: pct(W / 2 - L.cup / 2, W), top: pct(cupTop, H), width: pct(L.cup, W), height: pct(L.cup, H) }}>
        <TrophyImage league={lg} className="w-full h-full object-contain" />
      </div>
    </div>
  );
}

export default function PlayoffBracket({ playoffs, player }) {
  const { bracket, activeRoundIndex: now, currentLg: lg } = playoffs;
  const me = playoffs.currentTeamId || player.team;
  const rival = getPrimaryRival(player.team, player.league)?.id || null;
  const needs = (r) => getWinsNeeded(lg, r);
  const single = (r) => getGamesPerMatchup(lg, r) === 1;
  const reseeds = !!LEAGUE_CONFIG[lg]?.reseed;
  const tree = { ...bracketTree(bracket, needs, reseeds), reseeds };

  // The city on its own, unless two clubs in the bracket share it.
  const field = bracket.slice(0, 2).flat().flatMap(m => [m.team1, m.team2]).filter(t => t?.city);
  const nameOf = (t) => {
    if (!t.city) return t.name || t.id;
    const shared = field.some(o => o.city === t.city && o.id !== t.id);
    return shared && !t.name.includes(t.city) ? `${t.city} ${t.name}` : t.city;
  };
  const note = nextLine(playoffs, me, rival, needs, nameOf, reseeds);
  const marks = bracket[0].some(m => m.team1?.seedLabel);
  const props = { marks, tree, now, over: playoffs.overallStatus !== 'playing', single, needs, lg, me, rival };

  return (
    <div role="region" aria-label="Playoff bracket" className="w-full flex flex-col items-center">
      <div className="w-full max-w-[430px] md:hidden"><Drawing phone {...props} /></div>
      <div className="w-full max-w-[752px] hidden md:block"><Drawing {...props} /></div>
      {/* Two lines of room, so a long pair of names doesn't move the button. */}
      <p className="mt-3 min-h-[2.5rem] text-[13px] leading-5 font-medium text-slate-300 text-center text-balance">
        {note.map((p, i) => (p.rival ? <strong key={i} className="font-extrabold" style={{ color: RIVAL }}>{p.text}</strong> : p))}
      </p>
    </div>
  );
}
