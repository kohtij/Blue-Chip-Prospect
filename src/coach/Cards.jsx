// THE COACH SCREENS' BUILDING BLOCKS, BORROWED FROM THE PLAYER CAREER.
//
// The archetype and preseason cards are the skater preseason's cards
// (screens/PreseasonScreen), the job offers and the combine are free agency's
// offer cards (screens/TransferScreen), the standings are the international
// group table (screens/IntlTournamentScreen) and the playoffs are drawn as the
// Memorial Cup screen (screens/MemorialCupScreen). Perks and flaws are the
// same green and red blocks free agency uses.
import PerkChip from '../components/PerkChip';
import TeamLogo from '../components/TeamLogo';
import TrophyImage from '../components/TrophyImage';
import { pairsFor } from './bracket';
import { useState } from 'react';
import { getConferences, getDivisions, getPrimaryRival, getTeamData, readableAccent, teamAccent } from '../data/teams';
import { getFullTeamName } from '../utils/appHelpers';
import { seedMark } from '../utils/bracketTree';
import { formatLeagueName } from '../utils/gameHelpers';
import { kickerClass, TITLE_LG, TITLE_MD } from '../utils/ui';
import { boss } from './data';

// One perk or flaw as one line: the number first, in green or red, and the
// label after it. A line without a number (a scout's note) is just the text.
// The label's first letter drops to lower case so the line reads on from the
// number, unless it starts an abbreviation like OVR.
const reads = (name) => (/^[A-Z][a-z]/.test(name) ? name[0].toLowerCase() + name.slice(1) : name);
function Line({ name, effect, flaw }) {
  return (
    <p className="m-0 py-0.5 text-[12px] leading-snug text-slate-300 break-words">
      {effect
        ? <><span className={`font-black ${flaw ? 'text-[#ef4444]' : 'text-[#22E748]'}`}>{effect}</span> {reads(name)}</>
        : name}
    </p>
  );
}

/**
 * Perks in a green block and flaws in a red one. By default each one is drawn
 * exactly as free agency draws it (PerkChip); lines draws the archetype
 * screen's one-line style instead.
 */
export function PerksAndFlaws({ perks: rawPerks = [], flaws: rawFlaws = [], lines = false, league }) {
  if (!rawPerks.length && !rawFlaws.length) return null;
  const perks = rawPerks.map(c => ({ ...c, name: boss(c.name, league), effect: boss(c.effect, league) }));
  const flaws = rawFlaws.map(c => ({ ...c, name: boss(c.name, league), effect: boss(c.effect, league) }));
  return (
    <div className="flex flex-col gap-1.5 w-full">
      {perks.length > 0 && (
        <div className={`rounded-lg bg-[#22E748]/[0.07] px-2.5 ${lines ? 'py-1.5' : 'py-1'}`}>
          {perks.map((p, i) => (lines ? <Line key={`p${i}`} {...p} /> : <PerkChip key={`p${i}`} perk={p} />))}
        </div>
      )}
      {flaws.length > 0 && (
        <div className={`rounded-lg bg-[#ef4444]/[0.08] px-2.5 ${lines ? 'py-1.5' : 'py-1'}`}>
          {flaws.map((f, i) => (lines ? <Line key={`f${i}`} {...f} flaw /> : <PerkChip key={`f${i}`} perk={f} isFlaw />))}
        </div>
      )}
    </div>
  );
}

/** A screen title and the line under it, centred, as free agency has them. */
export function ScreenHead({ kicker, kickerTone, title, line }) {
  return (
    <div className="flex flex-col items-center text-center mb-6 sm:mb-8">
      {kicker && <span className={`${kickerClass(kickerTone)} mb-2`}>{kicker}</span>}
      <h2 className={TITLE_MD}>{title}</h2>
      {line && <p className="text-slate-400 text-sm sm:text-base font-medium mt-3 max-w-2xl">{line}</p>}
    </div>
  );
}

// ── The skater preseason's cards ────────────────────────────────────────────

const TONE = {
  purple: ['text-[#c084fc]', 'hover:border-[#c084fc]', '#c084fc'], green: ['text-[#22E748]', 'hover:border-[#22E748]', '#22E748'],
  amber: ['text-[#F59E0B]', 'hover:border-[#F59E0B]', '#F59E0B'], red: ['text-[#ef4444]', 'hover:border-[#ef4444]', '#ef4444'],
  blue: ['text-[#3b82f6]', 'hover:border-[#3b82f6]', '#3b82f6'], sky: ['text-[#38bdf8]', 'hover:border-[#38bdf8]', '#38bdf8'],
  teal: ['text-[#2dd4bf]', 'hover:border-[#2dd4bf]', '#2dd4bf'], gold: ['text-[#facc15]', 'hover:border-[#facc15]', '#facc15'],
  // Paid from his own pocket: white, so it never reads as a camp's rarity.
  paid: ['text-slate-200', 'hover:border-slate-200', '#e2e8f0']
};

/**
 * One card to pick: a coloured label over the name, an italic line, and the
 * perks and flaws at the bottom. Side by side the cards share their rows, so
 * the lines and the labels start at the same height on every card.
 */
export function PickCard({ label, tone = 'purple', title, flavor, perks, flaws, pills, lines = false, wide = false, onPick, attrs = {}, selected = false, dim = false, play = true }) {
  const [text, hover, hex] = TONE[tone] || TONE.purple;
  // On a screen of several picks, the one taken keeps its colour round the
  // edge and the others step back, without moving anything. wide lays it
  // out as a row from sm up: tag, name and line on the left, and what it does
  // on the right, its top level with the name. When that runs taller, the
  // line's row takes the extra, so the name and line stay together.
  return (
    <button type="button" data-play={play ? '' : undefined} aria-pressed={selected || undefined} onClick={onPick} {...attrs}
            style={selected ? { borderColor: hex, backgroundColor: `${hex}0f` } : undefined}
            className={`bg-[#101319] border border-[rgba(255,255,255,0.065)] rounded-xl cursor-pointer transition-all min-w-0 flex flex-col ${wide ? `sm:grid sm:grid-cols-[minmax(0,1fr)_17rem] ${label ? 'sm:grid-rows-[auto_auto_1fr]' : 'sm:grid-rows-[auto_1fr]'} sm:gap-x-8 sm:items-start p-5` : 'sm:grid sm:grid-rows-subgrid sm:row-span-3 sm:gap-y-0 p-5 sm:p-6'} text-left ${hover} ${dim ? 'opacity-50 hover:opacity-100' : ''}`}>
      <span className={`mb-3 flex flex-col items-start gap-1 ${wide ? 'sm:contents' : ''}`}>
        {label && (
          <span className={`flex items-center gap-2 w-full ${text} ${wide ? 'sm:col-start-1 sm:mb-1' : ''}`}>
            <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] leading-none">{label}</span>
            <span className="flex-1 h-px bg-current opacity-30" />
          </span>
        )}
        {/* A single long word (COUNTERATTACK) is set a size down so it fits a narrow card whole. */}
        <span className={`${Math.max(...String(title).split(/\s+/).map(w => w.length)) > 11 ? 'text-base xl:text-lg' : 'text-lg xl:text-xl'} tracking-tight font-black text-white uppercase leading-tight sports-font mt-1 break-words ${wide ? 'sm:col-start-1 sm:mb-1.5' : ''}`}>{title}</span>
      </span>
      <span className={`text-xs sm:text-sm text-slate-400 leading-relaxed italic font-sans mb-4 ${wide ? 'sm:mb-0 sm:col-start-1' : ''}`}>{flavor}</span>
      <span className={`mt-auto pt-4 w-full ${wide ? `sm:mt-1 sm:pt-0 sm:col-start-2 ${label ? 'sm:row-start-2' : 'sm:row-start-1'} sm:row-span-2` : ''}`}>
        {pills
          // Attribute boosts as the player's preseason draws its stat boosts.
          ? <span className="flex flex-wrap items-center gap-1.5">
              {pills.map(p => (
                <span key={p.text} className="text-xs sm:text-sm font-black px-3 py-1 rounded-md uppercase tracking-wider whitespace-nowrap border sports-font"
                      style={{ color: p.color, borderColor: `${p.color}55`, backgroundColor: `${p.color}1a` }}>{p.text}</span>
              ))}
            </span>
          // Into the card's side padding, so names and figures share one line
          // even in three narrow cards.
          : <span className={`block ${lines || wide ? '' : '-mx-2.5 sm:-mx-3.5'}`}><PerksAndFlaws perks={perks} flaws={flaws} lines={lines} /></span>}
      </span>
    </button>
  );
}

export function PickGrid({ children, cols = 'sm:grid-cols-3', gap = 'gap-4 sm:gap-6' }) {
  return <div className={`grid grid-cols-1 w-full ${gap} ${cols}`}>{children}</div>;
}

// ── Free agency's offer cards ───────────────────────────────────────────────

/** One labelled line on an offer card. Long values wrap, right-aligned. */
export function Row({ label, value, tone = 'text-white' }) {
  return (
    <p className="flex items-baseline gap-2 font-bold uppercase tracking-wider">
      <span className="text-[#8c96a8] shrink-0">{label}</span>
      <span className={`ml-auto min-w-0 break-words text-right ${tone}`}>{value}</span>
    </p>
  );
}

/**
 * A club's card, or a player's with name, sub and crest given: what kind of offer it is on the top line, the club's colour
 * across the top, the crest, the money, the facts, the perks and flaws, and
 * the button at the bottom edge.
 */
export function OfferCard({ team, league, name, sub, crest, tag, tagTone = 'text-[#22E748]', money, moneyUnit = '/YR', term, rows = [], perks, flaws, cta, ctaDanger = false, onTake, attrs = {} }) {
  const teamData = getTeamData(team, league);
  const accent = teamAccent(teamData);
  const fullName = name || getFullTeamName(team, league);
  const size = fullName.length > 26 ? 'text-[10px] sm:text-[11px]' : fullName.length > 21 ? 'text-[11px] sm:text-xs' : fullName.length > 16 ? 'text-xs sm:text-sm' : 'text-sm sm:text-base';
  return (
    <div className="bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] rounded-xl relative overflow-hidden flex flex-col transition-all hover:scale-[1.02] shadow-lg group">
      <div className="absolute inset-x-0 top-0 h-24 z-0 pointer-events-none opacity-[0.14] group-hover:opacity-[0.22] transition-opacity duration-300"
           style={{ background: `radial-gradient(120% 100% at 50% 0%, ${accent} 0%, transparent 70%)` }} />
      <div className="p-4 sm:p-5 flex flex-col flex-1 relative z-10">
        <div className="h-4 mb-2 flex items-center">
          {tag && <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] leading-none ${tagTone}`}>{tag}</span>}
        </div>
        <div className="flex items-center gap-3 mb-5 min-h-[48px]">
          <div className="shrink-0">{crest || <TeamLogo teamId={team} league={league} isAHL={league === 'AHL'} size="small" />}</div>
          <div className="min-w-0 flex-1">
            <h3 className={`${size} font-black text-white sports-font leading-tight uppercase tracking-wide break-words`}>{fullName}</h3>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest block mt-1 break-words" style={{ color: readableAccent(accent) }}>
              {sub ?? [formatLeagueName(league), teamData?.ncaaConf || teamData?.div].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        {money != null && (
          <div className="flex flex-col mb-4">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl sm:text-4xl font-black text-white sports-font tracking-tighter">{money}</span>
              {moneyUnit && <span className="text-[10px] sm:text-[11px] font-black text-[#8c96a8] uppercase tracking-widest">{moneyUnit}</span>}
            </div>
            {term && <span className="text-[10px] sm:text-xs font-bold text-[#8c96a8] uppercase tracking-widest mt-1">{term}</span>}
          </div>
        )}
        {rows.length > 0 && (
          <div className="mb-4 pt-3 flex flex-col gap-1.5 text-[11px] sm:text-xs font-sans">
            {rows.map(r => <Row key={r.label} {...r} />)}
          </div>
        )}
        <div className="mb-5"><PerksAndFlaws perks={perks} flaws={flaws} league={league} /></div>
        <button type="button" data-play onClick={onTake} {...attrs}
                className={`mt-auto w-full py-3 rounded-xl cursor-pointer sports-font tracking-widest text-sm sm:text-base active:scale-[0.98] ${ctaDanger ? 'btn-danger' : 'btn-primary'}`}>
          {cta}
        </button>
      </div>
    </div>
  );
}

export function OfferGrid({ children }) {
  return <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-5xl mx-auto">{children}</div>;
}

// ── The international group table ───────────────────────────────────────────

/**
 * The league table: every club, the playoff places shaded green, his own row
 * a deeper shade, and a legend under it.
 */
// field: the clubs in playoff places under the league's own format (the
// NHL's division places and wild cards); without it, the top spots.
// The table by league, conference or division, where the league has them. A
// league whose divisions are its conferences (the USHL) gets no Division view.
function standingsViews(league) {
  const confs = getConferences(league);
  const divs = getDivisions(league);
  return [
    { name: 'League' },
    ...(confs.length > 1 ? [{ name: 'Conference', key: 'conf', groups: confs }] : []),
    ...(divs.length > 1 && divs.length !== confs.length ? [{ name: 'Division', key: 'div', groups: divs }] : [])
  ];
}

export function StandingsTable({ rows, team, league, spots, target, field = null }) {
  const views = standingsViews(league);
  const [at, setAt] = useState(0);
  const view = views[at] || views[0];
  const groups = view.key
    ? view.groups.map(name => ({ name, rows: rows.filter(r => getTeamData(r.id, league)?.[view.key] === name) })).filter(g => g.rows.length)
    : [{ name: null, rows }];
  return (
    <div>
      {views.length > 1 && (
        <div className="flex gap-1 mb-2" role="group" aria-label="Standings view">
          {views.map((v, i) => (
            <button key={v.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)}
              className={`px-3 py-1.5 rounded-md text-[10px] sm:text-[11px] font-black uppercase tracking-wider cursor-pointer ${i === at ? 'bg-[#3F6CF5]/[0.14] text-[#9FB4FF]' : 'bg-white/[0.03] text-slate-400 hover:text-slate-200'}`}>
              {v.name}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-col gap-3">
      {groups.map(g => (
      <div key={g.name || 'all'}>
      {g.name && <p className="mb-1.5 px-1 text-[10px] font-black uppercase tracking-[0.14em] text-slate-400">{g.name}</p>}
      <div className="rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden bg-[#0a0d12]">
        <table className="w-full text-[11px] sm:text-xs">
          <thead>
            <tr className="text-[9px] sm:text-[10px] font-black text-[#8c96a8] border-b border-[rgba(255,255,255,0.06)]">
              <th className="w-6 py-2 pl-2 text-left font-black">#</th>
              <th className="py-2 text-left font-black">Club</th>
              {['GP', 'W', 'L', 'OTL', 'PTS'].map(c => <th key={c} className={`${c === 'PTS' ? 'w-9 sm:w-11' : 'w-7 sm:w-9'} py-2 px-0.5 text-center font-black last:pr-2`}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r, i) => {
              const me = r.id === team;
              const inside = field ? field.includes(r.id) : r.place <= spots;
              // The owner's target is a league place, so its line is only in
              // the league view.
              const targetLine = !g.name && r.place === target;
              return (
                // The owner's target is a dashed amber line under its place:
                // finish above it and he's happy.
                <tr key={r.id} className={`${me ? (inside ? 'bg-[#22E748]/[0.16]' : 'bg-[#3b82f6]/[0.12]') : inside ? 'bg-[#22E748]/[0.07]' : ''} ${targetLine ? 'border-b-2 border-dashed border-[#F59E0B]/80' : 'border-b border-[rgba(255,255,255,0.04)]'} last:border-0`}>
                  <td className="py-2 pl-2 number-font font-black text-[#8c96a8]">{g.name ? i + 1 : r.place}</td>
                  <td className="py-2 pr-1">
                    <span className="flex items-center gap-1.5 min-w-0">
                      <TeamLogo teamId={r.id} league={league} isAHL={league === 'AHL'} size="tiny" />
                      <span className={`break-words ${me ? 'text-white font-black' : 'text-slate-300 font-medium'}`}>{me ? 'You' : getFullTeamName(r.id, league)}</span>
                    </span>
                  </td>
                  {[r.w + r.l + r.otl, r.w, r.l, r.otl, r.pts].map((v, k) => (
                    <td key={k} className={`py-2 px-0.5 text-center number-font tabular-nums last:pr-2 ${k === 4 ? (me ? 'text-white font-black' : 'text-slate-200 font-black') : 'text-slate-400'}`}>{v}</td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </div>
      ))}
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 px-1">
        <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#22E748]/40" />Playoff places
        </span>
        {target != null && !view.key && (
          <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">
            <span className="w-3 border-t-2 border-dashed border-[#F59E0B]" />{boss("Owner's target")}
          </span>
        )}
      </div>
    </div>
  );
}

// ── The playoffs, drawn as the Memorial Cup screen draws its tournament ────
// (screens/MemorialCupScreen): the big title, the stages in a row with an
// arrow between them, the clubs on cards with their crests faint behind, then
// the matchup and its call, and the verdict card with three tiles.

/**
 * The frame of every playoff view. path holds the rounds already decided
 * ({ round, opponent, won, score, bye }); series is the one being played, if
 * any of it has been.
 */
// A seed's short form for a bracket cell: Pacific 2 is P2, a wild card WC1,
// a plain seed its number.
const shortSeed = (x) => seedMark(x?.label, x?.seed);

// THE CUP SCREEN: the bracket across the top, his half of it as the draw
// stands (utils/playoffBracket via coach/bracket), with his path lit and the
// series he's in now in amber; then his series, and the call under it.
export function CupFrame({ league, cupName, rounds, path, current, opponent, team, mySeed, oppSeed, series, bestOf, draw = null, kicker = null, oppCoach = null, children }) {
  const name = (id) => getFullTeamName(id, league);
  const short = (id) => { const t = getTeamData(id, league); return t?.city && t.city.length <= 14 ? t.city : t?.name || id; };
  const rival = getPrimaryRival(team, league)?.id === opponent;
  const R = rounds.length;
  // Which half of the bracket he's in, from the round he started in.
  const startR = path.find(p => !p.bye)?.round ?? current;
  const startPairs = draw ? pairsFor(draw, startR) : [];
  const half = startPairs.length > 1 ? Math.floor(startPairs.findIndex(p => p.includes(team)) / (startPairs.length / 2)) : 0;
  const columns = draw ? rounds.map((r, k) => {
    const pairs = pairsFor(draw, k);
    const last = k === R - 1;
    const shown = last || pairs.length < 2 ? pairs : pairs.slice(half * pairs.length / 2, (half + 1) * pairs.length / 2);
    const results = draw.results?.[k] || [];
    return {
      name: r.name, state: k < current ? 'done' : k === current ? 'now' : 'later',
      series: (shown.length ? shown : [[null, null]]).map(([a, b]) => {
        const res = results.find(x => x.a === a && x.b === b);
        const mine = a === team || b === team;
        const live = mine && k === current && !res;
        const winsOf = (id) => {
          if (live) return id === team ? series?.wins ?? 0 : series?.losses ?? 0;
          if (!res?.score) return '';
          const [hi, lo] = res.score.split('-').map(Number);
          return res.winner === id ? hi : lo;
        };
        return { mine, live, done: !!res, teams: [a, b].map(id => ({ id, seed: id ? shortSeed(draw.seeds[id]) : '', wins: id ? winsOf(id) : '', out: !!res && res.winner !== id })) };
      })
    };
  }) : null;
  const games = Array.from({ length: bestOf > 1 ? bestOf : 0 }, (_, k) => series?.games?.[k] || null);
  return (
    <div className="game-panel p-4 sm:p-8 flex flex-col gap-5 sm:gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <TrophyImage league={league} className="w-12 h-14 sm:w-16 sm:h-20 shrink-0" />
          <div className="min-w-0">
            {kicker && <p className={kickerClass('amber')}>{kicker}</p>}
            <h2 className={`${TITLE_MD} mt-1`}>{cupName ? `The ${cupName}` : 'The Playoffs'}</h2>
          </div>
        </div>
        <p className="text-xs sm:text-sm text-slate-400 sm:text-right">
          {rounds[current]?.name || ''}{R > 1 ? `, round ${current + 1} of ${R}` : ''}
          {bestOf > 1 && <span className="block text-white font-black">{short(team)} {series?.wins || 0}, {short(opponent)} {series?.losses || 0}</span>}
        </p>
      </div>

      {columns ? (
        // The bracket. On a phone it scrolls sideways, a round at a time.
        <div className="-mx-4 px-4 sm:mx-0 sm:px-0 overflow-x-auto">
          <div className="grid gap-2 sm:gap-2.5 min-w-[640px]" style={{ gridTemplateColumns: `repeat(${R}, minmax(0, 1fr))` }}>
            {columns.map(col => (
              <div key={col.name} className="flex flex-col gap-2">
                <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] leading-tight ${col.state === 'now' ? 'text-[#F59E0B]' : col.state === 'done' ? 'text-slate-400' : 'text-[#7f899b]'}`}>{col.name}</p>
                <div className="flex-1 flex flex-col justify-around gap-2">
                  {col.series.map((sr, k) => (
                    <div key={k} className={`rounded-lg border px-2 py-1.5 flex flex-col gap-1 ${sr.live ? 'border-[#F59E0B]/60 bg-[#F59E0B]/[0.06]' : sr.mine ? 'border-[#3F6CF5]/40 bg-[#3F6CF5]/[0.05]' : 'border-[rgba(255,255,255,0.06)] bg-[#0c0f14]'}`}>
                      {sr.teams.map((t, n) => (
                        <div key={n} className={`flex items-center gap-1 text-[11px] sm:text-xs ${t.out ? 'opacity-50' : ''}`}>
                          <span className="w-6 shrink-0 text-[8px] sm:text-[9px] font-black text-[#8c96a8]">{t.seed}</span>
                          <span className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 flex items-center justify-center">{t.id && <TeamLogo teamId={t.id} league={league} isAHL={league === 'AHL'} size="tiny" />}</span>
                          <span className={`min-w-0 flex-1 break-words font-bold leading-tight ${t.id === team ? 'text-[#9FB4FF]' : t.id ? 'text-slate-200' : 'text-[#7f899b]'}`}>{t.id ? short(t.id) : 'To come'}</span>
                          <span className={`shrink-0 font-black tabular-nums ${t.id === team ? 'text-[#9FB4FF]' : 'text-slate-200'}`}>{t.wins}</span>
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        // A season saved before the bracket: the rounds in a row.
        <div className="flex gap-1.5 sm:gap-2">
          {rounds.map((r, i) => {
            const d = path.find(p => p.round === i);
            return (
              <div key={r.name} className={`flex-1 min-w-0 rounded-lg border p-2 text-center ${d ? (d.won ? 'border-[#22E748]/50 text-[#22E748]' : 'border-[#ef4444]/50 text-[#ef4444]') : i === current ? 'border-[#F59E0B] text-white' : 'border-[rgba(255,255,255,0.06)] text-[#7f899b]'}`}>
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider [overflow-wrap:anywhere]">{r.name}</p>
                {d && !d.bye && <p className="text-[9px] font-black">{d.won ? `Won ${d.score}` : `Lost ${d.score}`}</p>}
              </div>
            );
          })}
        </div>
      )}

      {/* HIS SERIES: both clubs, the series score, and a box per game, the
          boxes there from the start so nothing moves as games come in. On a
          phone the crest goes over the name, so a long one isn't split. */}
      <div className="rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0a0d12] p-4 sm:p-6 flex flex-col gap-4">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-start sm:items-center gap-2 sm:gap-4">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-left min-w-0">
            <TeamLogo teamId={team} league={league} isAHL={league === 'AHL'} size="small" />
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] text-[#F59E0B] break-words">You{mySeed ? ` · ${mySeed}` : ''}</p>
              <p className="text-xs sm:text-base font-black text-white sports-font uppercase leading-tight break-words">{name(team)}</p>
            </div>
          </div>
          <p className="self-center sports-font font-black text-3xl sm:text-5xl leading-none tabular-nums text-white whitespace-nowrap">
            {bestOf > 1 ? `${series?.wins || 0}-${series?.losses || 0}` : 'VS'}
          </p>
          <div className="flex flex-col-reverse sm:flex-row items-center gap-2 sm:gap-3 sm:justify-end text-center sm:text-right min-w-0">
            <div className="min-w-0">
              <p className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] break-words ${rival ? 'text-[#ef4444]' : 'text-slate-400'}`}>{rival ? `Arch-rivals${oppSeed ? ` · ${oppSeed}` : ''}` : oppSeed || 'Opponent'}</p>
              <p className="text-xs sm:text-base font-black text-white sports-font uppercase leading-tight break-words">{name(opponent)}</p>
            </div>
            <TeamLogo teamId={opponent} league={league} isAHL={league === 'AHL'} size="small" />
          </div>
        </div>
        {games.length > 0 && (
          <div className="grid gap-1 sm:gap-1.5" style={{ gridTemplateColumns: `repeat(${games.length}, minmax(0, 1fr))` }}>
            {games.map((g, k) => (
              <div key={k} className={`rounded-md border py-1.5 text-center ${g === 'W' ? 'border-[#22E748]/40 bg-[#22E748]/[0.07]' : g === 'L' ? 'border-[#ef4444]/40 bg-[#ef4444]/[0.07]' : 'border-[rgba(255,255,255,0.06)] bg-[#0c0f14]'}`}>
                <p className="text-[8px] sm:text-[9px] font-black text-[#8c96a8]">G{k + 1}</p>
                <p className={`text-xs sm:text-sm font-black ${g === 'W' ? 'text-[#22E748]' : g === 'L' ? 'text-[#ef4444]' : 'text-[#7f899b]'}`}>{g || '-'}</p>
              </div>
            ))}
          </div>
        )}
        {/* The man behind their bench, and how you've done against him. */}
        {oppCoach && (
          <p className="text-[11px] sm:text-xs text-slate-400 leading-snug">
            Behind their bench: <span className="font-black text-slate-200">{oppCoach.name}</span>
            {oppCoach.record && <span>. You're {oppCoach.record} against him in the playoffs</span>}
            {oppCoach.nemesis && <span className="font-black text-[#ef4444]">. He's had your number</span>}.
          </p>
        )}
      </div>

      {children}
    </div>
  );
}
// What's being played now (the round, the game), over the call. The clubs
// and the score are in the series panel above it.
export function CupMatchup({ kicker, children }) {
  return (
    <div className="w-full">
      <p className={`${kickerClass('amber')} mb-3`}>{kicker}</p>
      {children}
    </div>
  );
}

/**
 * A series decided: the Memorial Cup's verdict card, gold for the cup, green
 * for a round, red when it's over, with a quote and three tiles. trophy is the
 * league whose cup was won.
 */
export function CupVerdict({ tone, title, quote, tiles, trophy = null, children }) {
  const frame = tone === 'gold' ? 'bg-gradient-to-b from-[#1a1405] to-[#0a0802] border-[#F59E0B]'
    : tone === 'green' ? 'bg-gradient-to-b from-[#071225] to-[#040911] border-[#22E748]'
      : 'bg-gradient-to-b from-[#180a0a] to-[#0a0404] border-[#ef4444]';
  return (
    <div className={`w-full max-w-2xl mx-auto p-6 sm:p-8 rounded-2xl border text-center relative overflow-hidden ${frame}`}>
      {trophy && <TrophyImage league={trophy} className="trophy-rise w-24 h-28 sm:w-28 sm:h-36 mx-auto mb-4" />}
      <h2 className={`${TITLE_LG} mb-3`}>{title}</h2>
      {quote && <p className="text-xs sm:text-sm text-slate-300 font-sans italic max-w-lg mx-auto mb-6">"{quote}"</p>}
      <div className={`grid grid-cols-1 ${tiles.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'} gap-3 mb-6 text-left`}>
        {tiles.map(t => (
          <div key={t.label} className="bg-[#101319]/80 p-3.5 rounded-xl border border-[rgba(255,255,255,0.065)] flex flex-col justify-start min-h-[72px]">
            <p className="text-[9px] font-bold text-[#8c96a8] uppercase font-sans tracking-wider mb-1">{t.label}</p>
            <p className={`text-sm sm:text-base font-black sports-font leading-tight break-words ${t.tone || 'text-white'}`}>{t.value}</p>
            {t.sub && <p className="text-xs text-slate-400 font-sans mt-1">{t.sub}</p>}
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
