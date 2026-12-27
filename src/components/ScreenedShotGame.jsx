import { useCallback, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { NetMouth, Goalie, MovingPuck, Puck, Surface } from './rink/Ice';
import { MOUTH, MOUTH_VIEW } from './rink/geometry';
import { SkaterFront } from './rink/Sweaters';
import { FACES } from './rink/faces';
import { Stage, Hud, Verdict, ActionButton, Callout } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// The screened shot.
//
// A shot through a double screen is a thing you pick up late and have to move
// to on instinct. You are in your net. Their forward is parked on your doorstep
// with your own defenceman leaning on him, both of them facing the play, and the
// point shot is already on its way somewhere behind them. You see it when it
// clears the screen and then it is a race to that side of the mouth.

// out is where it comes round the bodies.
const SIDES = [
  { id: 0, label: 'Glove side', x: 27, out: [23, 60] },
  { id: 1, label: 'Through the middle', x: 50, out: [50, 63] },
  { id: 2, label: 'Blocker side', x: 73, out: [79, 63] }
];
const HIGH = 40;
// How long the save or the goal takes to play out.
const PLAY = 850;
// How far along it is by the time you're out of time.
const LATE = 0.82;
// He leans to see round them the whole time.
const lean = (at) => Math.sin(at / 455) * 0.2;

// clubs is what the two sides wear, { mine, theirs } from utils/kits.
export default function ScreenedShotGame({ player, onComplete, difficulty = 0, clubs }) {
  // Goalies read this off their shooting rating, which is where their reflexes live.
  const reflexes = getActiveStat(player, 'shooting') + momentEdge(player, 'screened');

  // hidden, clear, then result. at is when it began, and seen is how much of
  // your time was gone when you moved.
  const [play, setPlay] = useState(() => ({ phase: 'hidden', at: performance.now(), how: null, picked: null, seen: 0 }));
  const [aimed] = useState(() => Math.floor(Math.random() * SIDES.length));
  // Two different men each time, and they have a feeling about how it ended.
  const [men] = useState(() => { const a = Math.floor(Math.random() * FACES.length); return [a, (a + 1 + Math.floor(Math.random() * (FACES.length - 1))) % FACES.length]; });
  const now = useNow();

  const playRef = useRef(play);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);

  const window = Math.max(
    MIN_REACTION_MS,
    (240 + reflexes * 5) * lerpDifficulty(1.0, 0.72, difficulty)
  );

  const finish = useCallback((how, picked = null) => {
    const { phase, at } = playRef.current;
    if (phase === 'result') return;
    to({ phase: 'result', how, picked, seen: phase === 'clear' ? Math.min(1, (performance.now() - at) / window) : 0 });
    setTimeout(() => onComplete(how === 'save'), 1600 + PLAY);
  }, [onComplete, to, window]);

  useEffect(() => {
    // It is behind the screen for a moment, then it clears.
    let late;
    const clear = setTimeout(() => {
      if (playRef.current.phase !== 'hidden') return;
      to({ phase: 'clear' });
      late = setTimeout(() => finish('late'), window);
    }, 1100 + Math.random() * 700);
    return () => { clearTimeout(clear); clearTimeout(late); };
  }, [window, finish, to]);

  const { phase, how, picked, seen } = play;
  const commit = (id) => finish(phase === 'hidden' ? 'guess' : id === aimed ? 'save' : 'wrong', id);
  // A guess is always wrong, so the shot goes where you didn't.
  const side = how === 'guess' && picked === aimed ? (aimed + 1) % SIDES.length : aimed;

  const over = phase === 'result';
  // Left, up and right (or 1, 2, 3) for glove side, the middle and blocker side.
  useGameKeys({ ArrowLeft: () => commit(0), '1': () => commit(0), ArrowUp: () => commit(1), '2': () => commit(1),
    ArrowRight: () => commit(2), '3': () => commit(2) }, !over);

  // --- the drawing ---------------------------------------------------------
  const saved = how === 'save';
  const t = over && calm() ? PLAY : Math.max(0, now - play.at);
  const { out, x } = SIDES[side];
  const target = [x, HIGH];
  const push = calm() ? 0 : Math.sin(now / 323) * 1.1 + Math.sin(now / 137) * 0.4;
  let shift = over ? 0 : lean(now);
  let down = 0.12; let reach = null; let puck = null; let inNet = null; let give = 0;
  if (phase === 'clear') puck = <MovingPuck from={out} to={target} k={span(t, 0, window) * LATE} r={mix(3.1, 2.2, span(t, 0, window))} />;
  if (over) {
    // The rest of the way in, quicker the later you saw it.
    const hold = how === 'guess' ? 190 : 0;
    const there = hold + (how === 'late' ? 90 : how === 'guess' ? 260 : Math.max(80, Math.min(170, (1 - seen) * window)));
    const from = along(out, target, seen * LATE);
    const k = picked === null ? easeOut(span(t, 60, 460)) * 0.45 : easeOut(span(t, 0, saved ? Math.max(150, there) : 200));
    shift = mix(lean(play.at), (SIDES[picked ?? side].x - 50) / 23 * 0.62, k);
    down = mix(0.12, 1, k);
    if (saved && side !== 1) reach = [x, HIGH, k];
    const landed = span(t, there, there + 480);
    if (t >= hold && t < there) puck = <MovingPuck from={from} to={target} k={span(t, hold, there)} r={mix(2.6, 2.2, span(t, hold, there))} />;
    else if (t >= there && saved) puck = side === 0 ? <Puck at={target} r={2.2} /> : <MovingPuck from={target} to={side === 1 ? [57, 67] : [96, 62]} k={easeOut(landed)} r={2.3} />;
    else if (t >= there) { inNet = <Puck at={[x, mix(HIGH, MOUTH.yBot - 2.2, easeBoth(landed) ** 2)]} r={2.1} />; give = netGive(landed); }
  }

  return (
    <Stage
      keys={'Left, up and right arrows, or 1,\u00a02\u00a0and\u00a03'}
      hud={
        <Hud
          left={null}
          right={
            <span className="hi-say">
              {over ? null : phase === 'clear' ? 'Picked it up' : 'Screened'}
            </span>
          }
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={over}
          won={saved}
          word={saved ? 'REFLEX SAVE' : 'BEATEN CLEAN'}
          detail={{
            save: `you fought through the screen, ${SIDES[side].label.toLowerCase()}`,
            guess: 'you went before it cleared the screen',
            wrong: `it went ${SIDES[side].label.toLowerCase()} and you went the other way`,
            late: 'it was in before you moved'
          }[how]}
        />
      }
      caption={
        over ? null
          : phase === 'clear' ? 'There it is. Move.'
            : 'Wait for it to clear.'
      }
    >
      <Surface view={MOUTH_VIEW}>
        <NetMouth hit={give ? [x, HIGH, give] : null}>
          {inNet}
          <Goalie shift={shift} down={down} reach={reach}
                  wears={clubs.mine} />
        </NetMouth>
        <SkaterFront of={clubs.theirs} side={-1} face={men[0]} look={over ? 0 : Math.sin(now / 900) > 0.2 ? 1 : 0} happy={over && t > PLAY * 0.5 ? !saved : undefined} transform={`translate(${37 + push * 0.8} 64) rotate(${push * 1.1}) scale(0.9)`} />
        <SkaterFront of={clubs.mine} face={men[1]} look={over ? 0 : Math.sin(now / 700) > -0.2 ? -1 : 0} happy={over && t > PLAY * 0.5 ? saved : undefined} tape="#ffffff" transform={`translate(${62.5 + push} 70) rotate(${push * 1.5})`} />
        {puck}
      </Surface>

      {phase === 'hidden' && <Callout text="Can't see it" y="12%" />}

      <div className="hi-btns">
        {SIDES.map(s => (
          <ActionButton
            key={s.id}
            wide
            onClick={() => commit(s.id)}
            disabled={over}
            state={over ? (s.id === picked ? (saved ? 'right' : 'wrong') : s.id === side ? 'right' : 'spent') : 'idle'}
          >
            {s.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
