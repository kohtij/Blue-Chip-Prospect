import TrophyImage from './TrophyImage';

// A CHAMPIONSHIP. Winning one is the best thing that can happen in a season,
// so it gets the trophy, in gold, rising into the panel. Both careers' season
// reviews open with it. MEM as the league draws the Memorial Cup.
// trophy-rise and champ-sheen live in index.css.
export default function ChampionBanner({ league, kicker, title, text, note = null, tiles = [] }) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#F59E0B]/50 mb-8"
         style={{ background: 'radial-gradient(120% 110% at 15% 0%, rgba(245,158,11,0.34), rgba(245,158,11,0.07) 55%, transparent 85%), linear-gradient(180deg, #1c1405, #0b0906)' }}>
      <span aria-hidden="true" className="champ-sheen absolute inset-y-0 left-0 w-1/3 pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,236,179,0.22), transparent)' }} />
      <div className="relative flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-7 p-5 sm:p-7">
        <div className="trophy-rise shrink-0 w-14 h-16 sm:w-24 sm:h-32 flex items-end justify-center">
          <TrophyImage league={league} className="max-w-full max-h-full object-contain drop-shadow-[0_0_26px_rgba(245,158,11,0.6)]" />
        </div>
        <div className="min-w-0">
          {kicker && <p className="text-[11px] sm:text-xs font-black text-[#fcd34d]/80">{kicker}</p>}
          <h2 className="mt-1 text-[1.75rem] sm:text-5xl font-black sports-font uppercase leading-[0.95] tracking-tight text-[#F59E0B]"
              style={{ textShadow: '0 0 30px rgba(245,158,11,0.35)' }}>
            {title}
          </h2>
          <p className="mt-3 text-sm sm:text-lg font-bold text-[#fef3c7] leading-snug max-w-xl">{text}</p>
          {note && <p className="mt-2 text-[12px] sm:text-sm font-black text-[#fcd34d]">{note}</p>}
        </div>
      </div>
      {tiles.length > 0 && (
        <div className="relative grid border-t border-[#F59E0B]/25 bg-black/25" style={{ gridTemplateColumns: `repeat(${tiles.length}, minmax(0, 1fr))` }}>
          {tiles.map(([label, value], i) => (
            <div key={label} className={`px-3 sm:px-6 py-3 sm:py-4 ${i ? 'border-l border-[#F59E0B]/15' : ''}`}>
              <p className="text-xl sm:text-3xl font-black sports-font leading-none text-white number-font">{value}</p>
              <p className="mt-1 text-[10px] sm:text-[11px] font-bold text-[#fcd34d]/70">{label}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
