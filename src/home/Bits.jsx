// Small things more than one page has: the footer, the note that asks for
// feedback, the achievement that slides in, the captain's letter, a challenge.
import symbol from '../art/symbol.svg';
import { VERSION } from '../version';
import { worldTimes } from '../utils/world';
import { challengeProgress } from '../utils/challenges';
import { useAppContext } from '../AppContext';
import { Tick } from './kit';

const MAIL = 'mailto:ferreirahockey@gmail.com?subject=Blue%20Chip%20Prospect%20';

/** The @ and the X: two ways to write to Antonio. */
export function WriteTo({ className = '', about = 'feedback', body }) {
  const link = 'w-11 h-11 inline-flex items-center justify-center text-ink no-underline';
  return (
    <span className={`inline-flex ${className}`}>
      <a href={`${MAIL}${about}${body ? `&body=${encodeURIComponent(body)}` : ''}`} aria-label={`Send ${about === 'error' ? 'the error' : about} by email`} title="ferreirahockey@gmail.com" className={link}><span aria-hidden="true" className="text-[23px] leading-none font-bold -mt-1">@</span></a>
      <a href="https://x.com/ferreirahockey" target="_blank" rel="noopener noreferrer" aria-label={`Send ${about === 'error' ? 'the error' : about} on X`} title="@ferreirahockey on X" className={link}>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="w-[17px] h-[17px]"><path fill="currentColor" d="M14.23 10.16 22.98 0h-2.07l-7.6 8.82L7.25 0H.25l9.18 13.34L.25 24h2.07l8.02-9.33L16.75 24h7L14.23 10.16Zm-2.84 3.3-.93-1.33L3.07 1.56h3.18l5.97 8.54.93 1.33 7.76 11.1h-3.18l-6.34-9.07Z" /></svg>
      </a>
    </span>
  );
}

/** Under both season reviews: a note that asks for feedback, always the same height, so a sponsor can take its place one day. */
export const FeedbackNote = () => (
  <aside aria-label="Feedback" className="bleed bg-pale" style={{ '--ground': '#D5DFEE' }}>
    <div className="max-w-[1280px] mx-auto min-h-[128px] web:min-h-[104px] px-4 web:px-10 flex items-center justify-between gap-6 web:gap-10">
      <p className="max-w-[230px] web:max-w-none text-[17px] web:text-[19px] leading-[1.4] font-semibold">Enjoying your career? Tell me what you’d like to see in the game next.</p>
      <WriteTo className="shrink-0 -mr-3 [&_span]:!text-[30px] [&_svg]:!w-[23px] [&_svg]:!h-[23px]" />
    </div>
  </aside>
);

/** At the foot of every page. The season review asks for feedback right above it, so there it leaves that out. */
export function Footer() {
  const link = 'min-h-11 inline-flex items-center font-semibold text-[#4A5560] underline underline-offset-[3px] hover:text-ink';
  return (
    <footer className="home home-foot !bg-pale mt-auto">
      {window.location.search.includes('timing') && (
        <p className="pt-3 text-center text-[13px]">World: {Object.entries(worldTimes).map(([k, ms]) => `${k} in ${ms} ms`).join(', ') || 'nothing timed yet'}</p>
      )}
      <div className="max-w-[1280px] mx-auto px-4 pt-[18px] pb-1.5 web:px-10 web:py-0 web:h-11 web:flex web:items-center web:justify-between">
        <div className="flex items-center gap-3">
          <img src={symbol} alt="" className="w-[29px] h-[34px] web:w-[22px] web:h-[26px]" />
          <span className="web:flex web:items-baseline web:gap-2.5"><b className="head block text-[16px] leading-[1.1] whitespace-nowrap">Blue Chip Prospect</b><span className="label text-[14px]">Version {VERSION}</span></span>
        </div>
        <div className="mt-2 web:mt-0 flex flex-wrap items-center justify-between gap-x-3 web:gap-7 text-[15px]">
          <span className="foot-write inline-flex items-center gap-1 font-semibold whitespace-nowrap">Send Feedback<WriteTo /></span>
          <span className="inline-flex gap-[18px] web:gap-6"><a className={link} href="/privacy.html">Privacy</a><a className={link} href="/terms.html">Terms</a></span>
        </div>
      </div>
    </footer>
  );
}

/** How long one is up, on its way in and out included. */
export const TOAST_MS = 4400;
/** What slides in when you've earned something: { label, name, desc }. */
export function Toast({ toast }) {
  return (
    <div data-nosnippet aria-hidden="true" style={{ animationDuration: `${TOAST_MS}ms` }} className="toast home fixed z-50 top-2.5 inset-x-2.5 web:top-auto web:bottom-[calc(max(var(--dash),108px)+20px)] web:left-5 web:right-auto web:w-[376px] !bg-white border-[3px] border-ink shadow-[0_10px_34px_rgb(20_18_14/.28)] flex items-center gap-3 web:gap-4 px-3.5 py-2.5 web:px-[18px] web:py-4">
      <span className="w-10 h-10 web:w-11 web:h-11 shrink-0 bg-good text-white flex items-center justify-center"><Tick className="w-7 h-7" /></span>
      <span className="min-w-0">
        <span className="block text-[14px] leading-[1.2] font-medium">{toast.label || 'Achievement Unlocked'}</span>
        <b className="head block text-[19px] web:text-[21px] leading-[1.15]">{toast.name}</b>
        <span className="block text-[14px] web:text-[15px] leading-[1.25] font-medium">{toast.desc}</span>
      </span>
    </div>
  );
}

/** The C or the A, a small square in the club's colour. */
export const Letter = ({ letter, look, className = 'w-[15px] h-[15px] text-[11px] web:w-[18px] web:h-[18px] web:text-[13px]' }) => (
  <b role="img" aria-label={letter === 'C' ? 'Captain' : 'Alternate captain'} className={`shrink-0 inline-flex items-center justify-center leading-none !font-black ${className}`} style={{ background: look.bg, color: look.fg }}>{letter}</b>
);

/** A challenge's symbol, drawn in the text colour. */
export const ChallengeIcon = ({ d, className = 'w-7 h-7 web:w-9 web:h-9' }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={`shrink-0 ${className}`}><path d={d} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinejoin="miter" /></svg>
);

/**
 * The challenge this career is, under the player strip all career long, and at
 * the end of it with ended set, where a lost one can be tried again.
 */
export function ChallengeBand({ player, ended = false, past = false }) {
  const { startChallenge } = useAppContext();
  const c = challengeProgress(player, ended);
  if (!c) return null;
  const { state, steps, of, now, unit, left } = c;
  const count = state === 'done' ? 'Done' : state === 'lost' || steps ? null
    : left != null ? `${left} ${left === 1 ? 'season' : 'seasons'} left` : of > 1 ? `${now} of ${of} ${unit}` : null;
  const bg = { on: '#1443C4', done: '#0A7A3D', lost: '#C2122B' }[state];
  const meter = state === 'on' && !steps && left == null && of > 1 && (
    <div aria-hidden="true" className="flex gap-[3px] h-2.5 mt-2 web:mt-0 web:h-4 web:w-[250px]">
      {of <= 12
        ? Array.from({ length: of }, (_, i) => <span key={i} className={`flex-1 ${i < now ? 'bg-white' : 'bg-navy'}`} />)
        : <span className="flex-1" style={{ background: `linear-gradient(90deg, #fff ${(now / of) * 100}%, #0E318F 0)` }} />}
    </div>
  );
  return (
    <section aria-label={`Challenge: ${c.name}`} className="bleed text-white" style={{ '--ground': bg, background: bg }}>
      <div className="max-w-[1280px] mx-auto px-4 py-2.5 web:px-10 web:py-3 web:min-h-[78px] flex items-center gap-3 web:gap-[18px]">
        <ChallengeIcon d={c.icon} />
        <div className="flex-1 min-w-0 web:flex web:items-center web:gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2.5">
              <b className="head text-[17px] web:text-[20px] leading-[1.1]">{c.name}</b>
              {count && <b className="head web:hidden text-[15px] whitespace-nowrap flex items-center gap-1.5">{state === 'done' && <Tick className="w-4 h-4" />}{count}</b>}
            </div>
            <p className="mt-0.5 web:mt-1 text-[14px] web:text-[16px] leading-[1.3] font-medium">{c.over || c.goal}</p>
          </div>
          {meter}
          {count && <b className="head max-web:hidden text-[18px] whitespace-nowrap flex items-center gap-2">{state === 'done' && <Tick />}{count}</b>}
          {steps && state === 'on' && (
            <ul className="max-web:mt-2 flex gap-[3px] web:self-stretch web:-my-3 web:-mr-10 list-none">
              {steps.map(([what, got]) => (
                <li key={what} className={`max-web:flex-1 flex items-center justify-center gap-1.5 px-2 py-1 web:px-5 web:last:pr-10 text-[14px] web:text-[16px] leading-[1.15] font-bold whitespace-nowrap ${got ? 'bg-white text-ink' : 'bg-navy'}`}>
                  {got && <Tick className="w-3.5 h-3.5 text-good" />}{what}{got && <span className="sr-only">, done</span>}
                </li>
              ))}
            </ul>
          )}
          {ended && !past && state === 'lost' && (
            <button type="button" onClick={() => startChallenge(player.challenge.id)} className="press max-web:mt-2.5 max-web:w-full max-web:min-h-12 web:self-stretch web:-my-3 web:-mr-10 web:px-7 web:pr-10 !text-center text-[16px] web:text-[18px] font-bold">Try Again</button>
          )}
        </div>
      </div>
    </section>
  );
}
