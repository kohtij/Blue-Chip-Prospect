import LeagueLogo from './LeagueLogo';
import TeamLogo from './TeamLogo';
import { TITLE_MD } from '../utils/ui';

// THE PIECES OF A SEASON REVIEW, the player's (screens/RecapScreen) and the
// coach's (coach/Review).

/** The year in one look: how it ended, in the colour of how it ended, beside the crest. */
export function RecapHead({ tone, team, league, kicker, title, children }) {
  return (
    <div className="-mx-4 -mt-4 sm:-mx-7 sm:-mt-7 mb-4 sm:mb-5 px-4 sm:px-7 py-5 sm:py-6 flex items-center gap-4 sm:gap-6"
         style={{ background: `linear-gradient(100deg, color-mix(in srgb, ${tone} 34%, transparent) 0%, color-mix(in srgb, ${tone} 6%, transparent) 75%)` }}>
      <TeamLogo teamId={team} league={league} isAHL={league === 'AHL'} size="large" />
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 text-slate-300 font-black uppercase tracking-[0.18em] text-[11px] sm:text-xs">
          <LeagueLogo league={league} className="w-6 h-6" fallback={false} />
          <span>{kicker}</span>
        </p>
        <h2 className={`${TITLE_MD} mt-1`}>{title}</h2>
        <p className="mt-1.5 text-sm sm:text-base leading-snug text-slate-300 text-pretty">{children}</p>
      </div>
    </div>
  );
}

/** The list the tiles sit in. They come in one after another, unless it's still. */
export function RecapList({ still = false, children }) {
  return (
    <div className="@container">
      <ul className={`${still ? '' : 'recap-list '}flex flex-wrap gap-2.5 text-slate-300 text-sm font-sans text-left leading-snug`}>{children}</ul>
    </div>
  );
}

/**
 * One tile, in the colour of what it's about. Two short ones share a line
 * where the panel has room for it, and a wide one, or one left on its own,
 * takes the whole line.
 */
export function RecapRow({ accent, label, tint = false, wide = false, children }) {
  return (
    <li className={`grow basis-full min-w-0 rounded-xl px-4 py-3 ${wide ? '' : '@xl:basis-[calc(50%-5px)]'}`}
        style={{ background: `color-mix(in srgb, ${accent} ${tint ? 20 : 12}%, transparent)` }}>
      {label && (
        <strong className="block text-[11px] font-black tracking-widest uppercase mb-1 leading-tight" style={{ color: accent }}>
          {label}
        </strong>
      )}
      {children}
    </li>
  );
}
