// THE COACH SCREENS' BUILDING BLOCKS, BORROWED FROM THE PLAYER CAREER.
//
// The archetype and preseason cards are the skater preseason's cards
// (screens/PreseasonScreen), the job offers and the combine are free agency's
// offer cards (screens/TransferScreen), the standings are the international
// group table (screens/IntlTournamentScreen) and the playoff header is the
// player playoffs' matchup (screens/PlayoffsScreen). Perks and flaws are the
// same green and red blocks free agency uses.
import PerkChip from '../components/PerkChip';
import TeamLogo from '../components/TeamLogo';
import LeagueLogo from '../components/LeagueLogo';
import TrophyImage from '../components/TrophyImage';
import { getPrimaryRival, getTeamData, readableAccent, teamAccent } from '../data/teams';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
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
export function PickCard({ label, tone = 'purple', title, flavor, perks, flaws, pills, lines = false, onPick, attrs = {}, selected = false, dim = false, play = true }) {
  const [text, hover, hex] = TONE[tone] || TONE.purple;
  // On a screen of several picks, the one taken keeps its colour round the
  // edge and the others step back, without moving anything.
  return (
    <button type="button" data-play={play ? '' : undefined} aria-pressed={selected || undefined} onClick={onPick} {...attrs}
            style={selected ? { borderColor: hex, backgroundColor: `${hex}0f` } : undefined}
            className={`bg-[#101410] border border-[rgba(255,255,255,0.065)] rounded-xl cursor-pointer transition-all min-w-0 flex flex-col sm:grid sm:grid-rows-subgrid sm:row-span-3 sm:gap-y-0 p-5 sm:p-6 text-left ${hover} ${dim ? 'opacity-50 hover:opacity-100' : ''}`}>
      <span className="mb-3 flex flex-col items-start gap-1">
        {label && (
          <span className={`flex items-center gap-2 w-full ${text}`}>
            <span className="text-[8px] sm:text-[9px] font-black uppercase tracking-[0.2em] leading-none">{label}</span>
            <span className="flex-1 h-px bg-current opacity-30" />
          </span>
        )}
        {/* A single long word (COUNTERATTACK) is set a size down so it fits a narrow card whole. */}
        <span className={`${Math.max(...String(title).split(/\s+/).map(w => w.length)) > 11 ? 'text-base xl:text-lg' : 'text-lg xl:text-xl'} tracking-tight font-black text-white uppercase leading-tight sports-font mt-1 break-words`}>{title}</span>
      </span>
      <span className="text-xs sm:text-sm text-slate-400 leading-relaxed italic font-sans mb-4">{flavor}</span>
      <span className="mt-auto pt-4 w-full">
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
          : <span className={`block ${lines ? '' : '-mx-2.5 sm:-mx-3.5'}`}><PerksAndFlaws perks={perks} flaws={flaws} lines={lines} /></span>}
      </span>
    </button>
  );
}

export function PickGrid({ children }) {
  return <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 w-full">{children}</div>;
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
                <tr key={r.id} className={`${me ? (inside ? 'bg-[#22E748]/[0.16]' : 'bg-[#3b82f6]/[0.12]') : inside ? 'bg-[#22E748]/[0.07]' : ''} border-b border-[rgba(255,255,255,0.04)] last:border-0`}>
                  <td className="py-2 pl-2 number-font font-black">
                    <span className={r.place === target ? 'inline-flex items-center justify-center w-5 h-5 rounded bg-[#F59E0B]/25 text-[#F59E0B]' : 'text-slate-500'}>{r.place}</span>
                  </td>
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
            <span className="w-2.5 h-2.5 rounded-sm bg-[#F59E0B]/60" />Owner's target
          </span>
        )}
      </div>
    </div>
  );
}

// ── The player playoffs' matchup ────────────────────────────────────────────

// Each club on a card of its own with its crest faint behind it, as the
// Memorial Cup draws its four teams. His club is the lit one.
function Side({ teamId, league, wins, need, pip, label, mine = false }) {
  return (
    <div className={`relative overflow-hidden rounded-xl border px-2 py-3 flex flex-col items-center gap-2 min-w-0 h-full ${mine ? 'bg-[#F59E0B]/10 border-[#F59E0B]/70' : 'bg-[#101410] border-[rgba(255,255,255,0.08)]'}`}>
      <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center opacity-[0.08] grayscale pointer-events-none">
        <div className="-rotate-6 scale-[1.6]"><TeamLogo teamId={teamId} league={league} isAHL={league === 'AHL'} size="large" /></div>
      </div>
      <div className="relative"><TeamLogo teamId={teamId} league={league} isAHL={league === 'AHL'} size="medium" /></div>
      <p className="relative min-h-[2.5em] flex items-center justify-center text-[12px] sm:text-sm font-black text-white uppercase sports-font leading-tight text-center break-words">
        {label || getFullTeamName(teamId, league)}
      </p>
      {need > 1 && (
        <div className="relative flex gap-1 mt-auto" aria-label={`${wins} of ${need} wins`}>
          {Array.from({ length: need }, (_, k) => <span key={k} className={`w-2 h-2 rounded-full ${k < wins ? pip : 'bg-white/10'}`} />)}
        </div>
      )}
    </div>
  );
}

/**
 * The series: the league's logo and trophy, the round, the two clubs and the
 * score between them, and the games so far once they're played.
 */
export function SeriesHeader({ league, roundName, last, team, opponent, wins = 0, losses = 0, bestOf, status, statusTone = 'text-slate-400', games }) {
  const need = Math.ceil(bestOf / 2);
  const titles = getPlayoffTitles(league);
  const rival = getPrimaryRival(team, league)?.id === opponent;
  return (
    <div className="flex flex-col items-center w-full">
      <LeagueLogo league={league} className="w-11 h-11 mb-2" fallback={false} />
      {titles.cupName && <h2 className={`${TITLE_LG} text-center mb-1`}>{last ? `The ${titles.cupName} Final` : `The ${titles.cupName}`}</h2>}
      <span className={`${kickerClass(rival ? 'red' : last ? 'amber' : 'neutral')} mb-4 text-center`}>{rival ? `${roundName} · Arch-rivals` : roundName}</span>
      <div className="grid grid-cols-[minmax(0,1fr)_5.5rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_6rem_minmax(0,1fr)] items-stretch gap-2 sm:gap-4 w-full max-w-xl">
        <Side teamId={team} league={league} wins={wins} need={need} pip="bg-[#22E748]" mine />
        <div className="flex flex-col items-center self-start pt-3 sm:pt-4">
          <span className={`text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${statusTone}`}>{status}</span>
          <span className="sports-font font-black text-3xl sm:text-4xl leading-none mt-1.5 whitespace-nowrap tabular-nums text-white">{bestOf > 1 ? `${wins}-${losses}` : 'VS'}</span>
        </div>
        <Side teamId={opponent} league={league} wins={losses} need={need} pip="bg-[#ef4444]" />
      </div>
      {games?.length > 0 && (
        <div className="flex flex-wrap justify-center gap-1.5 mt-4">
          {games.map((g, i) => (
            <span key={i} className={`flex flex-col items-center rounded-md px-2 py-1 border ${g === 'W' ? 'border-[#22E748]/30 bg-[#22E748]/[0.08] text-[#22E748]' : 'border-[#ef4444]/30 bg-[#ef4444]/[0.08] text-[#ef4444]'}`}>
              <span className="text-[8px] font-black uppercase tracking-widest text-slate-500">G{i + 1}</span>
              <span className="sports-font font-black text-sm leading-none mt-0.5">{g}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Every round of the spring so far: who he played and how it went. */
export function PlayoffPath({ league, rounds, path, current, opponent }) {
  // The stages of the spring as the Memorial Cup draws its two: done in
  // green or red, this one lit in amber with who he's playing, the rest dim,
  // and the trophy on the last.
  return (
    <ol className="w-full grid gap-1.5 sm:gap-2" style={{ gridTemplateColumns: `repeat(${rounds.length}, minmax(0, 1fr))` }}>
      {rounds.map((r, i) => {
        const done = path.find(p => p.round === i);
        const now = i === current && !done;
        const vs = done?.opponent || (now ? opponent : null);
        const final = i === rounds.length - 1;
        return (
          <li key={r.name} className={`rounded-xl border px-1 sm:px-2 py-2.5 flex flex-col items-center text-center gap-1 ${done ? (done.won ? 'border-[#22E748]/50 bg-[#22E748]/[0.08]' : 'border-[#ef4444]/50 bg-[#ef4444]/[0.08]') : now ? 'border-[#F59E0B] bg-[#F59E0B]/[0.14]' : 'border-[rgba(255,255,255,0.06)] bg-[#0a0d0a] opacity-50'}`}>
            <span className={`text-[8px] sm:text-[9px] font-black uppercase tracking-[0.06em] sm:tracking-[0.14em] leading-tight [overflow-wrap:anywhere] ${now ? 'text-[#F59E0B]' : 'text-slate-500'}`}>{final ? `🏆 ${r.name}` : r.name}</span>
            {vs
              ? <TeamLogo teamId={vs} league={league} isAHL={league === 'AHL'} size="tiny" />
              : <span className="w-4 h-4 sm:w-5 sm:h-5" />}
            <span className={`sports-font font-black text-[11px] sm:text-xs ${done ? (done.won ? 'text-[#22E748]' : 'text-[#ef4444]') : now ? 'text-white' : 'text-slate-600'}`}>
              {done ? (done.bye ? 'BYE' : `${done.won ? 'W' : 'L'} ${done.score}`) : now ? 'NOW' : '·'}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** A series decided, short of the final: the Memorial Cup's verdict card, in green or red. */
export function SeriesVerdict({ won, line, children }) {
  return (
    <div className={`w-full p-5 sm:p-7 rounded-2xl border text-center ${won ? 'bg-gradient-to-b from-[#07180b] to-[#040a05] border-[#22E748]/60' : 'bg-gradient-to-b from-[#180a0a] to-[#0a0404] border-[#ef4444]/60'}`}>
      <div className="text-4xl sm:text-5xl mb-3" aria-hidden="true">{won ? '🏒' : '💔'}</div>
      <h3 className={`text-2xl sm:text-3xl font-black sports-font uppercase leading-tight ${won ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>{won ? 'Series Won' : 'Season Over'}</h3>
      <p className="mt-2 text-base sm:text-lg font-bold text-white">{line}</p>
      {children}
    </div>
  );
}

/** The final, decided: the trophy rising in gold, or the one he didn't get, in grey. */
export function TrophyPanel({ league, won, cupName, line }) {
  return (
    <div className={`relative w-full overflow-hidden rounded-2xl border ${won ? 'border-[#F59E0B]/50' : 'border-[#ef4444]/35'}`}
         style={{ background: won
           ? 'radial-gradient(120% 110% at 50% 0%, rgba(245,158,11,0.34), rgba(245,158,11,0.07) 55%, transparent 85%), linear-gradient(180deg, #1c1405, #0b0906)'
           : 'radial-gradient(120% 110% at 50% 0%, rgba(239,68,68,0.18), transparent 70%), linear-gradient(180deg, #140909, #0a0707)' }}>
      {won && <span aria-hidden="true" className="champ-sheen absolute inset-y-0 left-0 w-1/3 pointer-events-none" style={{ background: 'linear-gradient(90deg, transparent, rgba(255,236,179,0.22), transparent)' }} />}
      <div className="relative flex flex-col items-center text-center px-4 sm:px-8 py-5 sm:py-7">
        <div className={`${won ? 'trophy-rise' : ''} w-16 h-20 sm:w-24 sm:h-28 flex items-end justify-center mb-3`}>
          <TrophyImage league={league} className={`max-w-full max-h-full object-contain ${won ? 'drop-shadow-[0_0_26px_rgba(245,158,11,0.6)]' : 'grayscale opacity-30'}`} />
        </div>
        <h3 className={`text-[1.7rem] sm:text-4xl font-black sports-font uppercase leading-[0.95] tracking-tight ${won ? 'text-[#F59E0B]' : 'text-slate-200'}`}
            style={won ? { textShadow: '0 0 30px rgba(245,158,11,0.35)' } : undefined}>
          {won ? championsOf(cupName) : `${cupName} Final`}
        </h3>
        <p className={`mt-2 text-sm sm:text-base font-bold leading-snug max-w-md ${won ? 'text-[#fef3c7]' : 'text-slate-300'}`}>{line}</p>
      </div>
    </div>
  );
}
