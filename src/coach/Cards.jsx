// THE COACH SCREENS' BUILDING BLOCKS, BORROWED FROM THE PLAYER CAREER.
//
// The archetype and preseason cards are the skater preseason's cards
// (screens/PreseasonScreen), the job offers and the combine are free agency's
// offer cards (screens/TransferScreen), the standings are the international
// group table (screens/IntlTournamentScreen) and the playoffs are drawn as the
// Memorial Cup screen (screens/MemorialCupScreen). Perks and flaws are the
// same green and red blocks free agency uses.
import { Fragment } from 'react';
import PerkChip from '../components/PerkChip';
import TeamLogo from '../components/TeamLogo';
import { getPrimaryRival, getTeamData, readableAccent, teamAccent } from '../data/teams';
import { getFullTeamName } from '../utils/appHelpers';
import { formatLeagueName } from '../utils/gameHelpers';
import { kickerClass, TITLE_LG, TITLE_MD } from '../utils/ui';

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
export function PerksAndFlaws({ perks = [], flaws = [], lines = false }) {
  if (!perks.length && !flaws.length) return null;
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
  teal: ['text-[#2dd4bf]', 'hover:border-[#2dd4bf]', '#2dd4bf'], gold: ['text-[#facc15]', 'hover:border-[#facc15]', '#facc15']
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
            className={`bg-[#101410] border border-[rgba(255,255,255,0.065)] rounded-xl cursor-pointer transition-all min-w-0 flex flex-col ${wide ? `sm:grid sm:grid-cols-[minmax(0,1fr)_17rem] ${label ? 'sm:grid-rows-[auto_auto_1fr]' : 'sm:grid-rows-[auto_1fr]'} sm:gap-x-8 sm:items-start p-5` : 'sm:grid sm:grid-rows-subgrid sm:row-span-3 sm:gap-y-0 p-5 sm:p-6'} text-left ${hover} ${dim ? 'opacity-50 hover:opacity-100' : ''}`}>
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
      <span className="text-slate-500 shrink-0">{label}</span>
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
    <div className="bg-[#0a0d0a] border border-[rgba(255,255,255,0.065)] rounded-xl relative overflow-hidden flex flex-col transition-all hover:scale-[1.02] shadow-lg group">
      <div className="absolute inset-x-0 top-0 h-[3px] z-10" style={{ backgroundColor: accent }} />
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
              {moneyUnit && <span className="text-[10px] sm:text-[11px] font-black text-slate-500 uppercase tracking-widest">{moneyUnit}</span>}
            </div>
            {term && <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">{term}</span>}
          </div>
        )}
        {rows.length > 0 && (
          <div className="mb-4 pt-3 flex flex-col gap-1.5 text-[11px] sm:text-xs font-sans">
            {rows.map(r => <Row key={r.label} {...r} />)}
          </div>
        )}
        <div className="mb-5"><PerksAndFlaws perks={perks} flaws={flaws} /></div>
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
export function StandingsTable({ rows, team, league, spots, target }) {
  return (
    <div>
      <div className="rounded-xl border border-[rgba(255,255,255,0.06)] overflow-hidden bg-[#0a0d0a]">
        <table className="w-full text-[11px] sm:text-xs">
          <thead>
            <tr className="text-[9px] sm:text-[10px] font-black text-slate-500 border-b border-[rgba(255,255,255,0.06)]">
              <th className="w-6 py-2 pl-2 text-left font-black">#</th>
              <th className="py-2 text-left font-black">Club</th>
              {['GP', 'W', 'L', 'OTL', 'PTS'].map(c => <th key={c} className={`${c === 'PTS' ? 'w-9 sm:w-11' : 'w-7 sm:w-9'} py-2 px-0.5 text-center font-black last:pr-2`}>{c}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const me = r.id === team;
              const inside = i < spots;
              return (
                // The owner's target is a dashed amber line under its place:
                // finish above it and he's happy.
                <tr key={r.id} className={`${me ? (inside ? 'bg-[#22E748]/[0.16]' : 'bg-[#3b82f6]/[0.12]') : inside ? 'bg-[#22E748]/[0.07]' : ''} ${r.place === target ? 'border-b-2 border-dashed border-[#F59E0B]/80' : 'border-b border-[rgba(255,255,255,0.04)]'} last:border-0`}>
                  <td className="py-2 pl-2 number-font font-black text-slate-500">{r.place}</td>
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
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 px-1">
        <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-500">
          <span className="w-2.5 h-2.5 rounded-sm bg-[#22E748]/40" />Playoff places
        </span>
        {target != null && (
          <span className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-widest text-slate-500">
            <span className="w-3 border-t-2 border-dashed border-[#F59E0B]" />Owner's target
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
export function CupFrame({ league, cupName, rounds, path, current, opponent, team, mySeed, oppSeed, series, bestOf, children }) {
  const name = (id) => getFullTeamName(id, league);
  const rival = getPrimaryRival(team, league)?.id === opponent;
  const clubs = [
    { title: mySeed ? `Your club · ${mySeed} seed` : 'Your club', id: team, active: true },
    { title: rival ? `Arch-rivals${oppSeed ? ` · ${oppSeed} seed` : ''}` : oppSeed ? `${oppSeed} seed` : 'Opponent', id: opponent, rival }
  ];
  return (
    <div className="game-panel p-4 sm:p-10 flex flex-col items-center">
      <div className="text-center mb-4">
        <h2 className={TITLE_LG}>{cupName ? `The ${cupName}` : 'The Playoffs'}</h2>
      </div>

      {/* THE STAGES, one per round, as the Memorial Cup's two. */}
      <div className="flex items-center justify-center gap-1.5 sm:gap-4 w-full max-w-3xl mb-6 font-sans">
        {rounds.map((r, i) => {
          const d = path.find(p => p.round === i);
          const now = i === current && !d;
          const vs = d?.opponent || (now ? opponent : null);
          const final = i === rounds.length - 1;
          const tone = d
            ? (d.won ? (final ? 'bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]' : 'bg-[#22E748]/10 border-[#22E748] text-[#22E748]') : 'bg-[#ef4444]/10 border-[#ef4444] text-[#ef4444]')
            : now ? 'bg-[#F59E0B]/15 border-[#F59E0B] text-white' : 'bg-[#0a0d0a] border-[rgba(255,255,255,0.04)] opacity-50 text-slate-500';
          return (
            <Fragment key={r.name}>
              {i > 0 && <span className="hidden sm:inline text-slate-600 font-bold">➔</span>}
              <div className={`flex-1 min-w-0 p-2 rounded-lg text-center border transition-all ${tone}`}>
                <p className="text-[8px] sm:text-[9px] font-black uppercase tracking-wider [overflow-wrap:anywhere]">Stage {i + 1}: {r.name}</p>
                <p className="text-[10px] sm:text-xs font-bold break-words">{d?.bye ? 'Bye' : vs ? `VS ${name(vs)}` : 'To come'}</p>
                {d && !d.bye && <span className="text-[9px] font-black">{d.won ? (final ? '🏆 CHAMPION' : `✓ WON ${d.score}`) : `✗ LOST ${d.score}`}</span>}
              </div>
            </Fragment>
          );
        })}
      </div>

      {/* THE TWO CLUBS, on the Memorial Cup's team cards. */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 w-full max-w-xl mb-6">
        {clubs.map(c => (
          <div key={c.id} className={`p-2.5 sm:p-3 rounded-xl border text-center transition-all relative overflow-hidden flex flex-col justify-center items-center gap-1.5 min-h-[90px] ${
            c.active ? 'bg-[#F59E0B]/10 border-[#F59E0B]' : c.rival ? 'bg-[#101410] border-[#ef4444]/50' : 'bg-[#101410] border-[#F59E0B]/40'}`}>
            <div className="absolute inset-0 flex items-center justify-center opacity-[0.08] grayscale pointer-events-none z-0">
              <div className="w-full h-full flex items-center justify-center transform -rotate-6 scale-[1.6]">
                <TeamLogo teamId={c.id} league={league} isAHL={league === 'AHL'} size="large" />
              </div>
            </div>
            <div className="flex flex-col mt-0.5 relative z-10">
              <p className={`text-[8px] sm:text-[9px] font-bold uppercase tracking-wider mb-0.5 ${c.active ? 'text-[#F59E0B] font-sans' : c.rival ? 'text-[#ef4444]' : 'text-slate-400'}`}>{c.title}</p>
              <p className="text-[10px] sm:text-xs font-black text-white sports-font leading-tight break-words">{name(c.id)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* THE SERIES SO FAR. The Memorial Cup is one game a stage; a series
          shows its score and its games here, in a fixed height so nothing
          moves as games come in. */}
      {bestOf > 1 && (
        <div className="flex flex-col items-center mb-6 min-h-[86px]">
          <span className={`${kickerClass('amber')} mb-1`}>Series · first to {Math.ceil(bestOf / 2)}</span>
          <span className="sports-font font-black text-3xl sm:text-4xl leading-none tabular-nums text-white">{series?.wins || 0}-{series?.losses || 0}</span>
          <div className="flex flex-wrap justify-center gap-1.5 mt-3 min-h-[34px]">
            {(series?.games || []).map((g, i) => (
              <span key={i} className={`flex flex-col items-center rounded-md px-2 py-1 border ${g === 'W' ? 'border-[#22E748]/30 bg-[#22E748]/[0.08] text-[#22E748]' : 'border-[#ef4444]/30 bg-[#ef4444]/[0.08] text-[#ef4444]'}`}>
                <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">G{i + 1}</span>
                <span className="sports-font font-black text-sm leading-none mt-0.5">{g}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}

/** The matchup over the call or the game, as the Memorial Cup heads its game. */
export function CupMatchup({ kicker, final, opponentName, children }) {
  return (
    <div className="w-full max-w-2xl">
      <div className="text-center mb-6">
        <p className="text-[10px] font-bold text-[#F59E0B] uppercase tracking-widest mb-1 font-sans">{final ? '🏆' : '🏒'} {kicker}</p>
        <h3 className="text-xl sm:text-2xl font-black text-white sports-font uppercase break-words">VS. {opponentName.toUpperCase()}</h3>
      </div>
      {children}
    </div>
  );
}

/**
 * A series decided: the Memorial Cup's verdict card, gold for the cup, green
 * for a round, red when it's over, with a quote and three tiles.
 */
export function CupVerdict({ tone, title, quote, tiles, children }) {
  const frame = tone === 'gold' ? 'bg-gradient-to-b from-[#1a1405] to-[#0a0802] border-[#F59E0B]'
    : tone === 'green' ? 'bg-gradient-to-b from-[#07180b] to-[#040a05] border-[#22E748]'
      : 'bg-gradient-to-b from-[#180a0a] to-[#0a0404] border-[#ef4444]';
  return (
    <div className={`w-full max-w-2xl p-6 sm:p-8 rounded-2xl border text-center relative overflow-hidden ${frame}`}>
      <h2 className={`${TITLE_LG} mb-3`}>{title}</h2>
      {quote && <p className="text-xs sm:text-sm text-slate-300 font-sans italic max-w-lg mx-auto mb-6">"{quote}"</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6 text-left">
        {tiles.map(t => (
          <div key={t.label} className="bg-[#101410]/80 p-3.5 rounded-xl border border-[rgba(255,255,255,0.065)] flex flex-col justify-start min-h-[72px]">
            <p className="text-[9px] font-bold text-slate-500 uppercase font-sans tracking-wider mb-1">{t.label}</p>
            <p className={`text-sm sm:text-base font-black sports-font leading-tight break-words ${t.tone || 'text-white'}`}>{t.value}</p>
          </div>
        ))}
      </div>
      {children}
    </div>
  );
}
