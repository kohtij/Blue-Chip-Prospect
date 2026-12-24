import { useAppContext } from '../AppContext';
import { challengeProgress } from '../utils/challenges';
import { TAG, TAG_GREEN } from '../utils/ui';

/** A challenge's symbol, drawn in the text colour. */
export function ChallengeIcon({ d, className }) {
  return <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}><path d={d} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

/**
 * The challenge this career is, and how far along he is. On the card all
 * career long, and at the end of it with ended set, where a lost one can be
 * tried again.
 */
export default function ChallengeStrip({ player, ended = false, onRetry = null }) {
  const c = challengeProgress(player, ended);
  if (!c) return null;
  const { state, steps, of, now, unit, left } = c;
  const count = state === 'done' ? 'Done' : state === 'lost' ? 'Over' : steps ? null
    : left != null ? `${left} ${left === 1 ? 'season' : 'seasons'} left` : of > 1 ? `${now} of ${of} ${unit}` : null;
  return (
    <section aria-label={`Challenge: ${c.name}`} className={`flex items-center gap-3 rounded-xl px-3 py-2.5 ${ended ? 'sm:px-5 sm:py-4 sm:gap-4' : ''} ${state === 'on' ? 'bg-[#3F6CF5]/[0.16]' : 'bg-white/[0.045]'}`}>
      <ChallengeIcon d={c.icon} className={`${ended ? 'w-9 h-9' : 'w-7 h-7'} ${state === 'done' ? 'text-[#22E748]' : state === 'lost' ? 'text-[#8c96a8]' : 'text-[#9FB4FF]'}`} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <p className={`${ended ? 'text-base' : 'text-[13px]'} font-black leading-tight text-white`}>{c.name}</p>
          {count && <p className={`text-xs font-extrabold leading-tight ${state === 'done' ? 'text-[#22E748]' : state === 'lost' ? 'text-[#f87171]' : 'text-[#9FB4FF]'}`}>{count}</p>}
        </div>
        <p className={`mt-0.5 ${ended ? 'text-sm' : 'text-xs'} font-semibold leading-snug text-[#aab4c8]`}>{c.over || c.goal}</p>
        {steps && state !== 'done' && (
          <ul className="mt-1.5 flex flex-wrap gap-1">
            {steps.map(([what, got]) => <li key={what} className={got ? TAG_GREEN : `${TAG} text-[#aab4c8]`}>{got && <span aria-hidden="true">✓</span>}{what}{got && <span className="sr-only">, done</span>}</li>)}
          </ul>
        )}
      </div>
      {onRetry && state === 'lost' && <button type="button" onClick={onRetry} className="btn-secondary shrink-0 px-4 py-2.5 rounded-lg text-xs sm:text-sm cursor-pointer">Try Again</button>}
    </section>
  );
}

/** The same strip at the end of a career, with the way back in. */
export function ChallengeResult({ player, past }) {
  const { startChallenge } = useAppContext();
  return <ChallengeStrip player={player} ended onRetry={past ? null : () => startChallenge(player.challenge.id)} />;
}
