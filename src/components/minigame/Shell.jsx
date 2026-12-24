import { useState } from 'react';
import TeamLogo from '../TeamLogo';
import Press from './Press';
import { TAG, TAG_AMBER, TAG_GREEN, TAG_RED } from '../../utils/ui';
// The furniture every minigame sits in.
//
// The headline, the instructions, the score and the result for all thirteen
// games, once: the moment is announced the same way, the count is kept the
// same way, and the verdict lands in the same place whichever game you are
// playing.
//
// Nothing in here knows what the game is. It takes the ice as a child.

// Stat names as the game shows them, so a game can say what it is testing you on
// without hardcoding a label.
const STAT_LABEL = {
  shooting: 'SHOOTING',
  skating: 'SKATING',
  physicality: 'PHYSICALITY',
  hockeyIQ: 'HOCKEY IQ',
  stamina: 'STAMINA'
};

// --- the stakes kicker -----------------------------------------------------
// What the moment is worth should be legible at a glance, so it is graded by
// how many of the three bars are lit: routine moments are quiet, a final is not.
export function StakesChip({ label, difficulty = 0 }) {
  const lit = difficulty >= 0.8 ? 3 : difficulty >= 0.5 ? 2 : 1;
  const bar = lit > 1 ? 'bg-[#F59E0B]' : 'bg-slate-500';

  return (
    <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-extrabold uppercase tracking-[0.12em] text-slate-100">
      <span className="flex items-end gap-[2px] h-3" aria-hidden="true">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className={`w-[3px] rounded-[1px] ${bar} ${i < lit ? '' : 'opacity-25'}`}
            style={{ height: `${5 + i * 3.5}px` }}
          />
        ))}
      </span>
      {label}
    </span>
  );
}

// --- the brief -------------------------------------------------------------
// What the moment is, what it is worth, and what you have to do, before the ice
// goes live. One button, and the button says what happens next.
export function Brief({ stakes, title, blurb, read, stat, onStart, matchup = null }) {
  return (
    <div className="flex flex-col items-center text-center py-6 sm:py-10 fade-up">
      <StakesChip label={stakes.label} difficulty={stakes.difficulty} />

      {/* Who it's against and what it's for, when the moment is a real game. */}
      {matchup && (
        <div className="mt-5 flex flex-col items-center gap-2 max-w-xl">
          <div className="flex items-center gap-3">
            <TeamLogo teamId={matchup.mine} league={matchup.league} size="small" />
            <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#8c96a8]">vs</span>
            <TeamLogo teamId={matchup.opp} league={matchup.league} size="small" />
          </div>
          <p className="text-sm sm:text-base font-bold text-white leading-snug">{matchup.line}</p>
        </div>
      )}

      <h2 className="mt-5 text-3xl sm:text-5xl font-black text-white sports-font tracking-tighter uppercase leading-[0.95] text-balance max-w-3xl">
        {title}
      </h2>

      <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">
        {blurb}
      </p>

      {read && (
        <p className="mt-3 text-sm text-[#8c96a8] max-w-xl leading-relaxed">
          {read}
        </p>
      )}

      {stat && (
        <p className="mt-6 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#8c96a8]">
          Decided by <span className="text-[#9FB4FF]">{STAT_LABEL[stat] || stat}</span>
        </p>
      )}

      <button
        type="button"
        onClick={onStart}
        className="mt-7 btn-primary py-4 px-10 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-[0.18em] transition-transform hover:scale-[1.03] active:scale-[0.99]"
      >
        TAKE THE ICE
      </button>
    </div>
  );
}

// --- the stage -------------------------------------------------------------
// The ice, framed. A game passes its surface in and gets the frame, the HUD rail
// and the verdict overlay for nothing.
export function Stage({ hud, children, verdict, caption, keys }) {
  // The last caption keeps its room once the result is in, so nothing under
  // the ice moves up.
  const [kept, setKept] = useState(caption);
  if (caption && caption !== kept) setKept(caption);
  return (
    <div className="w-full max-w-xl mx-auto">
      {hud}
      <div className="relative mt-3 rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[#070a10] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_18px_40px_-24px_rgba(0,0,0,0.9)]">
        {children}
        {verdict}
      </div>
      {(caption || kept) && (
        <p className={`mt-3 text-center text-[11px] sm:text-xs text-[#8c96a8] leading-relaxed min-h-[3.25em] ${caption ? '' : 'invisible'}`}>
          {caption || kept}
        </p>
      )}
      {/* The keyboard controls, for anybody playing with one. Hidden on a
          touch screen, where there is no keyboard to use them with. */}
      {keys && (
        <p className="mt-1 hidden [@media(pointer:fine)]:block text-center text-[10px] sm:text-[11px] text-[#8c96a8] leading-relaxed">
          {keys}
        </p>
      )}
    </div>
  );
}

// --- the HUD ---------------------------------------------------------------
// A count drawn as pips rather than printed as "SAVES: 3/5". With the clock
// running, you can see where you are without stopping to read it.
export function Pips({ label, filled, total, tone = 'good' }) {
  const on = tone === 'bad' ? 'bg-[#ef4444] border-[#ef4444]' : 'bg-[#22E748] border-[#22E748]';
  return (
    <div className="flex items-center gap-2">
      <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">{label}</span>
      <span className="flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`w-2.5 h-2.5 sm:w-3 sm:h-3 rounded-full border transition-colors ${
              i < filled ? on : 'border-[rgba(255,255,255,0.16)] bg-transparent'
            }`}
          />
        ))}
      </span>
    </div>
  );
}

// The shot clock, as a bar that drains. It turns at two seconds, the only
// warning a shooter gets.
export function Clock({ msLeft, msTotal, urgentAt = 2000 }) {
  const pct = Math.max(0, Math.min(100, (msLeft / msTotal) * 100));
  const urgent = msLeft <= urgentAt;
  return (
    <div className="flex items-center gap-2 min-w-[108px]">
      <span className={`number-font text-sm sm:text-base font-black tabular-nums ${urgent ? 'text-[#ef4444]' : 'text-slate-300'}`}>
        {(Math.max(0, msLeft) / 1000).toFixed(1)}
      </span>
      <span className="relative h-1.5 flex-1 rounded-full bg-[rgba(255,255,255,0.08)] overflow-hidden">
        <span
          className={`absolute inset-y-0 left-0 rounded-full ${urgent ? 'bg-[#ef4444]' : 'bg-[#3F6CF5]'}`}
          style={{ width: `${pct}%`, transition: 'width 100ms linear' }}
        />
      </span>
    </div>
  );
}

export function Hud({ left, right }) {
  return (
    <div className="flex items-center justify-between gap-4 px-1">
      <div className="flex items-center gap-4">{left}</div>
      <div className="flex items-center gap-4">{right}</div>
    </div>
  );
}

// --- the verdict -----------------------------------------------------------
// One word over the ice, and the detail under it. Every game resolves here, so a
// save and a goal look like the same kind of event whichever game produced them.
// after is how long the play takes, and the word waits for it. The ice stays in
// view behind it, dark only where the words are.
export function Verdict({ show, won, word, detail, after = 0 }) {
  if (!show) return null;
  return (
    <div className="absolute inset-0 z-30 flex flex-col items-center justify-center fade-up px-4"
         style={{ animationDelay: `${after}ms`, background: 'linear-gradient(rgba(4,7,12,0.1), rgba(4,7,12,0.82) 36%, rgba(4,7,12,0.82) 64%, rgba(4,7,12,0.1))' }}>
      <span
        className={`sports-font font-black uppercase tracking-tighter leading-none text-center text-[clamp(2.2rem,11vw,4.5rem)] ${
          won ? 'text-[#22E748]' : 'text-[#ef4444]'
        }`}
        style={{ textShadow: won ? '0 0 38px rgba(34,231,72,0.35)' : '0 0 38px rgba(239,68,68,0.3)' }}
      >
        {word}
      </span>
      {detail && (
        <span className="mt-3 text-xs sm:text-sm font-black uppercase tracking-[0.2em] text-slate-300 text-center">
          {detail}
        </span>
      )}
    </div>
  );
}

// A prompt painted on the ice: "WAIT", "NOW", "SKATING IN". Centred, out of the
// way of the play, and the one place a game is allowed to shout.
export function Callout({ text, tone = 'neutral', y = '50%' }) {
  if (!text) return null;
  const cls = tone === 'go' ? TAG_GREEN : tone === 'stop' ? TAG_RED : `${TAG} text-slate-200`;
  return (
    <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 pointer-events-none" style={{ top: y }}>
      {/* On its own dark backing, since it's drawn over the players. */}
      <span className="block rounded-md bg-[#0a0d12]/85"><span className={`${cls} !text-sm !px-3 !py-1.5`}>{text}</span></span>
    </div>
  );
}

// A button that is part of the play rather than a form control: the three lane
// commits, the two pads, the two sides of a battle.
export function ActionButton({ children, onClick, disabled, state = 'idle', wide }) {
  const cls = state === 'right' ? 'border-[#22E748] bg-[#22E748]/15 text-[#22E748]'
    : state === 'wrong' ? 'border-[#ef4444] bg-[#ef4444]/15 text-[#ef4444]'
      : state === 'warn' ? 'border-[#ef4444]/60 bg-[#ef4444]/[0.06] text-[#fca5a5] hover:border-[#ef4444]'
      : state === 'spent' ? 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12] text-[#7f899b]'
        : 'border-[rgba(255,255,255,0.14)] bg-[#101319] text-slate-200 hover:border-[#3F6CF5]/70 hover:text-white';
  return (
    <Press
      onPress={onClick}
      disabled={disabled}
      className={`${wide ? 'flex-1' : ''} py-3.5 px-3 rounded-xl border text-[11px] sm:text-xs font-black uppercase tracking-[0.16em] select-none ${cls} ${
        disabled ? 'cursor-default' : 'cursor-pointer active:scale-[0.98]'
      }`}
    >
      {children}
    </Press>
  );
}

// --- All-Star weekend ------------------------------------------------------
// The skills events are not live play, so they get their own small header: the
// event, the captain's buff if one is active, and the number that matters.
export function EventHeader({ event, buff, readout, unit, note, tone = '#fff' }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-2 flex-wrap">
        <span className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-[#8c96a8]">
          {event}
        </span>
        {buff && (
          <span className={TAG_AMBER}>
            Captain&apos;s Buff
          </span>
        )}
      </div>
      {readout !== undefined && readout !== null && (
        <div className="mt-2 flex items-end justify-center gap-1.5">
          <span className="number-font font-black tabular-nums leading-none"
                style={{ fontSize: 'clamp(2rem,9vw,3.2rem)', color: tone }}>
            {readout}
          </span>
          {unit && (
            <span className="pb-1 text-xs sm:text-sm font-black uppercase tracking-[0.18em] text-[#8c96a8]">
              {unit}
            </span>
          )}
        </div>
      )}
      {note && (
        <p className="mt-1.5 text-[11px] sm:text-xs text-[#8c96a8] uppercase tracking-[0.14em] font-black">
          {note}
        </p>
      )}
    </div>
  );
}
