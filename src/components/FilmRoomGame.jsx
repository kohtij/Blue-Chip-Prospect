import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { ZoneSheet, Marker, Puck, Burst, Surface } from './rink/Ice';
import { ZONE_VIEW } from './rink/geometry';
import { Pips, Clock, Stage, Verdict, Cap } from './minigame/Shell';
import Press from './minigame/Press';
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
    
    <Surface view={ZONE_VIEW}>
      <ZoneSheet give={film.goal > 0 ? netGive(span(film.goal, 0, 440)) : 0} />
      {/* What they want to do, drawn as the tape shows it: a pass or a shot
          broken, a man skating in one line. */}
      {!call && run > 0 && clip.tape.map(([who, a, b], i) => run > a && (
        <path key={i} d={traceOf(clip, clip.tape, i, easeBoth(span(run, a, b)))} fill="none" stroke="#D97900" strokeWidth="1.1" opacity="0.8"
              strokeLinecap="round" strokeDasharray={who === 'p' || who === 'goal' ? '2.6 2' : undefined} />
      ))}
      {Object.keys(all).map(who => <Marker key={who} at={inPlace(who, film.at[who])} label={all[who].label} kind={all[who].kind} r={3.6} />)}
      {film.back && <line x1={film.back[0]} y1={film.back[1]} x2={puck[0]} y2={puck[1]} stroke="rgba(20,18,14,0.22)" strokeWidth="2" strokeLinecap="round" />}
      <Puck at={puck} r={1.5} />
      {film.hit && <Burst at={film.hit.at} k={film.hit.k} size={0.6} />}
      {film.goal > 0 && <Burst at={[91.6, 39]} k={span(film.goal, 0, 460)} size={0.7} />}
      {back > 0 && !still && (
        <g>
          <rect x="22" y="0" width="78" height="78" fill="rgba(120,140,170,0.08)" />
          <rect x="22" y={(now / 3) % 78} width="78" height="3.4" fill="#9FB2C4" />
        </g>
      )}
  <g><rect x="24" y="2.4" width={state.length * 1.95 + 4} height="5.4" fill="#14120E" /><text x="26" y="6.3" fontSize="3.5" fontWeight="800" fill="#ffffff">{state}</text></g>
    </Surface>
    </>
  );
}


const READING = 3000;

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
      if (step + 1 >= scenarios.length) { setFinished(true); onComplete(next >= 2); }
      else setStep(step + 1);
    }, lengthOf(scenarios[step][right ? 'right' : 'wrong']) + AFTER);
  };

  // THE CLOCK ON EACH CLIP. The film room was the one game you could sit on
  // for as long as you liked. A coach running tape doesn't wait: read the
  // diagram, answer, or he moves on without you.
  const clipMs = decisionMs(difficulty, clipTime[0], clipTime[1]);
  // The time to read the answers is part of what the clock shows.
  const total = clipMs + READING;
  const clipLeft = useCountdown(total, !finished && !shown ? `clip-${step}` : null, () => answer(null, -1));

  // A, B and C (or 1, 2 and 3) answer.
  const pickKey = (i) => () => { const o = scenarios[step]?.options[i]; if (o) answer(o, i); };
  useGameKeys({ a: pickKey(0), b: pickKey(1), c: pickKey(2), d: pickKey(3), '1': pickKey(0), '2': pickKey(1), '3': pickKey(2), '4': pickKey(3) },
    !finished && !shown);

  if (!scenarios.length) return null;

  const win = score >= 2;
  const said = copy ? copy[score === 3 ? 'three' : score === 2 ? 'two' : 'fail'] : score === 3 ? 'Three from three. The staff have you down as a player who has done the reading.' : score === 2 ? 'You made the right read where it mattered and the staff noticed.' : 'You were guessing, and everyone in the room could tell.';
  const current = scenarios[step];

  return (
    <Stage
      story={current.frame}
      ask
      hud={<><Pips label="Right" filled={marks.filter(Boolean).length} total={scenarios.length} marks={marks} /><Clock msLeft={clipLeft} msTotal={total} urgentAt={2500} /></>}
      above={<div className="hi-clip"><b>Clip {step + 1} of {scenarios.length}</b><p>{current.frame}</p></div>}
      verdict={<Verdict show={finished} won={win} word={`${score} OUT OF ${scenarios.length}`} detail={said} />}
      caption={!shown ? current.question : shown.late ? copy?.late || 'Too slow. The coach stopped the tape and moved on.' : shown.isCorrect ? 'That\'s the one. Watch it work.' : 'Watch what they do with that.'}
    >
      <Board clip={current} at={began} call={shown ? (shown.isCorrect ? 'right' : 'wrong') : null} />
      <div className="hi-btns hi-answers">
        {current.options.map((opt, i) => (
          <Press key={i} disabled={!!shown || finished} onPress={() => answer(opt, i)}
                 className={`hi-btn ${!shown ? 'idle' : opt.isCorrect ? 'right' : shown.i === i ? 'wrong' : 'spent'}`}><span>{opt.text}</span><Cap k={String(i + 1)} /></Press>
        ))}
      </div>
    </Stage>
  );
}
