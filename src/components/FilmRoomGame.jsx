import { useContext, useState } from 'react';
import { useAppContext } from '../AppContext';
import { Sides } from './rink/sides';
import { ZoneSheet, Marker, Puck, Burst, Surface, Swatch } from './rink/Ice';
import { ZONE_VIEW } from './rink/geometry';
import { Pips, Clock } from './minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { GOALIE_CLIPS, SKATER_CLIPS } from '../data/filmClips';
import { cast, filmAt, lengthOf, traceOf } from '../utils/filmPlay';
import { calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';

// The film room.
//
// The only one of these that is not a test of hands or nerve: it is a test of
// whether you know the game. The tape runs on the board: they skate into their
// set-up, the play goes where they want it to, it stops, and it runs again
// until you make the call. Then you see what your call leads to.

// On the tape: skating in, the play, holding on the last of it, and rewinding.
const SETUP = 850;
const HOLD = 1500;
const BACK = 330;
// How long the end of a play stays up before the next clip.
const AFTER = 650;

function Board({ clip, at, call }) {
  const { mine, theirs } = useContext(Sides);
  const now = useNow();
  const still = calm();
  const all = cast(clip);
  const t = Math.max(0, now - at);
  const acts = call ? clip[call] : clip.tape;
  const played = lengthOf(clip.tape);
  const loop = SETUP + played + HOLD + BACK;
  const T = still ? loop - BACK - 1 : t % loop;
  const back = call ? 0 : span(T, loop - BACK, loop);
  const set = call ? 1 : easeOut(span(T, 60, SETUP - 60)) * (1 - back);
  // Rewinding, the play runs backwards while they skate out again.
  const run = call ? (still ? lengthOf(acts) + 600 : t) : Math.min(T - SETUP, played) * (1 - back);
  const film = filmAt(clip, acts, Math.max(0, run));

  // Into the set-up from up the ice, theirs from further off.
  const inPlace = (who, [x, y]) => {
    if (x < 22 || y > 80) return [x, y];
    const i = Number(who.slice(1)) || 0;
    const away = (who[0] === 'o' ? 13 : 7) * (i % 2 ? 0.7 : 1);
    return [Math.max(Math.min(x, 26), x - away * (1 - set)), Math.max(5, Math.min(73, y + Math.sin(i * 2.4 + (who[0] === 'o' ? 0 : 1)) * 9 * (1 - set)))];
  };
  const puck = set < 1 ? [mix(Math.max(26, film.puck[0] - 10), film.puck[0], set), film.puck[1]] : film.puck;
  const state = call ? 'Your call' : back ? 'Rewind' : T > SETUP + played + 60 ? 'Paused' : 'Play';

  return (
    <>
    <p className="pt-2 pb-1.5 grid grid-cols-[1fr_auto_1fr] items-center text-[11px] leading-4 font-extrabold text-slate-200">
      <span className="flex items-center gap-1.5"><Swatch of={mine} />Your team</span>
      <span className={`text-[10px] font-black uppercase tracking-[0.16em] ${call ? 'text-[#9FB4FF]' : state === 'Paused' ? 'text-slate-200' : 'text-[#f87171]'}`}>{state}</span>
      <span className="flex items-center justify-end gap-1.5"><Swatch of={theirs} />Their team</span>
    </p>
    <Surface view={ZONE_VIEW}>
      <ZoneSheet give={film.goal > 0 ? netGive(span(film.goal, 0, 440)) : 0} />
      {/* What they want to do, drawn as the tape shows it: a pass or a shot
          broken, a man skating in one line. */}
      {!call && run > 0 && clip.tape.map(([who, a, b], i) => run > a && (
        <path key={i} d={traceOf(clip, clip.tape, i, easeBoth(span(run, a, b)))} fill="none" stroke="#fbbf24" strokeWidth="1.1" opacity="0.8"
              strokeLinecap="round" strokeDasharray={who === 'p' || who === 'goal' ? '2.6 2' : undefined} />
      ))}
      {Object.keys(all).map(who => <Marker key={who} at={inPlace(who, film.at[who])} label={all[who].label} kind={all[who].kind} r={3.6} />)}
      {film.back && <line x1={film.back[0]} y1={film.back[1]} x2={puck[0]} y2={puck[1]} stroke="rgba(255,255,255,0.3)" strokeWidth="2" strokeLinecap="round" />}
      <Puck at={puck} r={1.5} />
      {film.hit && <Burst at={film.hit.at} k={film.hit.k} size={0.6} />}
      {film.goal > 0 && <Burst at={[91.6, 39]} k={span(film.goal, 0, 460)} size={0.7} />}
      {back > 0 && !still && (
        <g>
          <rect x="22" y="0" width="78" height="78" fill="rgba(120,140,170,0.08)" />
          <rect x="22" y={(now / 3) % 78} width="78" height="3.4" fill="rgba(255,255,255,0.12)" />
        </g>
      )}
    </Surface>
    </>
  );
}

const KEYS = ['A', 'B', 'C', 'D'];

// pool and copy let another career mode bring its own clips and wording.
export default function FilmRoomGame({ onComplete, difficulty = 0, pool = null, copy = null, clipTime = [10500, 8000] }) {
  const { player } = useAppContext();
  const [step, setStep] = useState(0);
  const [score, setScore] = useState(0);
  const [marks, setMarks] = useState([]);     // right or wrong, per scenario
  const [shown, setShown] = useState(null);   // the answer just given
  const [finished, setFinished] = useState(false);
  const [began, setBegan] = useState(() => performance.now());   // this clip, or the play after your call

  const [scenarios] = useState(() => {
    const list = pool || (player?.pos === 'G' ? GOALIE_CLIPS : SKATER_CLIPS);
    // Each clip's answers are dealt in a fresh order.
    const shuffled = (xs) => {
      const out = [...xs];
      for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
      return out;
    };
    return shuffled(list).slice(0, 3).map(sc => ({ ...sc, options: shuffled(sc.options) }));
  });

  // opt is null when the clock ran out: the coach stops the tape and moves on,
  // and it counts as a wrong read.
  const answer = (opt, i) => {
    if (shown) return;
    const right = !!opt?.isCorrect;
    setShown({ i, isCorrect: right, late: !opt });
    setBegan(performance.now());
    const next = score + (right ? 1 : 0);
    setMarks(m => [...m, right]);

    setTimeout(() => {
      setScore(next);
      setShown(null);
      setBegan(performance.now());
      if (step + 1 >= scenarios.length) setFinished(true);
      else setStep(step + 1);
      // The answers sit below the clip, so on a desktop screen the page was
      // left scrolled down to them. The next clip, and the verdict after the
      // third, start at the top again. Not on a phone: the top of the page
      // there is the player card, and the next clip is already in view.
      if (window.matchMedia?.('(min-width: 1024px)').matches) {
        const calm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
      }
    }, lengthOf(scenarios[step][right ? 'right' : 'wrong']) + AFTER);
  };

  // THE CLOCK ON EACH CLIP. The film room was the one game you could sit on
  // for as long as you liked. A coach running tape doesn't wait: read the
  // diagram, answer, or he moves on without you.
  const clipMs = decisionMs(difficulty, clipTime[0], clipTime[1]);
  const clipLeft = useCountdown(clipMs, !finished && !shown ? `clip-${step}` : null, () => answer(null, -1));

  // A, B and C (or 1, 2 and 3) answer.
  const pickKey = (i) => () => { const o = scenarios[step]?.options[i]; if (o) answer(o, i); };
  useGameKeys({ a: pickKey(0), b: pickKey(1), c: pickKey(2), d: pickKey(3), '1': pickKey(0), '2': pickKey(1), '3': pickKey(2), '4': pickKey(3) },
    !finished && !shown);

  if (!scenarios.length) return null;

  if (finished) {
    const win = score >= 2;
    return (
      <div className="w-full max-w-xl mx-auto fade-up text-center">
        <p className="text-[10px] sm:text-xs font-black uppercase tracking-[0.22em] text-[#8c96a8]">
          Session reviewed
        </p>
        <div className={`mt-4 rounded-2xl border p-7 ${
          win ? 'border-[#22E748]/30 bg-[#22E748]/[0.06]' : 'border-[#ef4444]/30 bg-[#ef4444]/[0.06]'
        }`}>
          <div className={`sports-font font-black leading-none tracking-tighter ${win ? 'text-[#22E748]' : 'text-[#ef4444]'}`}
               style={{ fontSize: 'clamp(2.6rem,12vw,4.2rem)' }}>
            {score}<span className="text-[#7f899b] text-[0.45em]"> / {scenarios.length}</span>
          </div>
          <div className="mt-4 flex justify-center">
            <Pips label="Reads" filled={marks.filter(Boolean).length} total={scenarios.length} />
          </div>
          <p className="mt-5 text-sm sm:text-base text-slate-300 leading-relaxed">
            {copy ? copy[score === 3 ? 'three' : score === 2 ? 'two' : 'fail']
              : score === 3 ? 'Three from three. The staff have you down as a player who has done the reading.'
                : score === 2 ? 'You made the right read where it mattered and the staff noticed.'
                  : 'You were guessing, and everyone in the room could tell.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onComplete(win)}
          className="mt-6 w-full btn-primary py-4 rounded-xl text-base sm:text-lg cursor-pointer sports-font tracking-[0.18em]"
        >
          {copy?.leave || 'LEAVE THE FILM ROOM'}
        </button>
      </div>
    );
  }

  const current = scenarios[step];

  return (
    <div className="w-full max-w-xl mx-auto fade-up">
      {/* The tape strip: three frames, and which one is up. */}
      <div className="flex items-center justify-between gap-4 px-1">
        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
          Clip {step + 1} of {scenarios.length}
        </span>
        <Clock msLeft={clipLeft} msTotal={clipMs} urgentAt={2500} />
        <span className="flex gap-1.5">
          {scenarios.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-8 rounded-full ${
                i < marks.length
                  ? marks[i] ? 'bg-[#22E748]' : 'bg-[#ef4444]'
                  : i === step ? 'bg-slate-400' : 'bg-[rgba(255,255,255,0.1)]'
              }`}
            />
          ))}
        </span>
      </div>

      <div className="mt-3 rounded-2xl border border-[rgba(255,255,255,0.08)] bg-[#070a10] overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]">
        {/* The situation.
            This is the only thing that says what you are looking at, and it was
            a ten pixel grey line, truncated, in a thin strip above the board,
            so the eye went straight past it to the diagram and then to the
            question. It is the setup for both, so it is given the weight of a
            caption: a label, full width, in white, and allowed to wrap. */}
        <div className="px-4 py-3 bg-[rgba(239,68,68,0.04)]">
          <div className="flex items-center gap-2 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#ef4444] animate-pulse" />
            <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#ef4444]">
              The situation
            </span>
          </div>
          <p className="text-[12px] sm:text-sm font-bold text-white leading-snug">
            {current.frame}
          </p>
        </div>
        {/* A little narrower than the card, so the question and the options
            are on screen with it. */}
        <div className="mx-auto w-[86%] sm:w-[80%]">
          <Board clip={current} at={began} call={shown ? (shown.isCorrect ? 'right' : 'wrong') : null} />
        </div>
      </div>

      <h3 className="mt-5 text-lg sm:text-xl font-black text-white sports-font uppercase tracking-tight leading-tight text-center">
        {current.question}
      </h3>

      <div className="mt-4 flex flex-col gap-2.5">
        {current.options.map((opt, i) => {
          const picked = shown?.i === i;
          const reveal = shown && opt.isCorrect;
          const cls = picked && shown.isCorrect ? 'border-[#22E748] bg-[#22E748]/12 text-[#22E748]'
            : picked ? 'border-[#ef4444] bg-[#ef4444]/12 text-[#ef4444]'
              : reveal ? 'border-[#22E748]/50 bg-[#22E748]/[0.06] text-[#22E748]'
                : shown ? 'border-[rgba(255,255,255,0.06)] bg-[#0a0d12] text-[#7f899b]'
                  : 'border-[rgba(255,255,255,0.08)] bg-[#101319] text-slate-300 hover:border-[#3F6CF5]/50 hover:text-white';
          return (
            <button
              key={i}
              type="button"
              disabled={!!shown}
              onClick={() => answer(opt, i)}
              className={`w-full flex items-start gap-3 text-left p-4 rounded-xl border text-sm transition-all ${cls} ${
                shown ? 'cursor-default' : 'cursor-pointer active:scale-[0.99]'
              }`}
            >
              <span className="shrink-0 mt-[1px] text-[10px] font-black tracking-widest opacity-60">{KEYS[i]}</span>
              <span className="leading-snug">{opt.text}</span>
            </button>
          );
        })}
      </div>
      <p className={`mt-3 min-h-[3.25em] text-center text-xs leading-relaxed ${shown?.late ? 'font-bold text-[#f87171]' : 'text-[#8c96a8]'}`}>
        {!shown ? 'The clip runs until you make the call.'
          : shown.late ? copy?.late || 'Too slow. The coach stopped the tape and moved on.'
            : shown.isCorrect ? 'That\'s the one. Watch it work.' : 'Watch what they do with that.'}
      </p>
      <p className="mt-1 hidden [@media(pointer:fine)]:block text-center text-[10px] sm:text-[11px] text-[#8c96a8]">
        A, B or C (or 1, 2, 3) to answer
      </p>
    </div>
  );
}
