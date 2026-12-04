import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { NetMouth, Goalie, Surface } from './rink/Ice';
import { MOUTH, MOUTH_VIEW } from './rink/geometry';
import { Stage, Hud, Verdict, ActionButton, Callout } from './minigame/Shell';
import { useGameKeys } from '../utils/a11y';

// The screened shot.
//
// A shot through a double screen is a thing you pick up late and have to move
// to on instinct. You are in your net. There is a body in front of you and the point shot is
// already on its way somewhere behind him. You see it when it clears the screen
// and then it is a race to that side of the mouth.

const SIDES = [
  { id: 0, label: 'Glove side', x: 27 },
  { id: 1, label: 'Through the middle', x: 50 },
  { id: 2, label: 'Blocker side', x: 73 }
];

export default function ScreenedShotGame({ player, onComplete, difficulty = 0 }) {
  // Goalies read this off their shooting rating, which is where their reflexes live.
  const reflexes = getActiveStat(player, 'shooting') + momentEdge(player, 'screened');

  const [phase, setPhase] = useState('hidden');   // hidden, clear, result
  const [side] = useState(() => Math.floor(Math.random() * SIDES.length));
  const [picked, setPicked] = useState(null);
  const [status, setStatus] = useState('live');
  const [note, setNote] = useState(null);

  const doneRef = useRef(false);
  const timerRef = useRef(null);

  const window = Math.max(
    MIN_REACTION_MS,
    (240 + reflexes * 5) * lerpDifficulty(1.0, 0.72, difficulty)
  );

  const finish = useCallback((win, why, delay = 1600) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'saved' : 'beaten');
    setNote(why);
    if (timerRef.current) clearTimeout(timerRef.current);
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  useEffect(() => {
    // It is behind the screen for a moment, then it clears.
    const clear = setTimeout(() => {
      if (doneRef.current) return;
      setPhase('clear');
      timerRef.current = setTimeout(() => {
        if (doneRef.current) return;
        setPhase('result');
        finish(false, 'you never picked it up and it was in before you moved');
      }, window);
    }, 1100 + Math.random() * 700);

    return () => { clearTimeout(clear); if (timerRef.current) clearTimeout(timerRef.current); };
  }, [window, finish]);

  const commit = (id) => {
    if (doneRef.current || phase === 'result') return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setPicked(id);
    setPhase('result');

    if (phase === 'hidden') {
      finish(false, 'you guessed before it cleared the screen and committed to nothing');
    } else if (id === side) {
      finish(true, `fought through the screen and got there, ${SIDES[id].label.toLowerCase()}`);
    } else {
      finish(false, `it went ${SIDES[side].label.toLowerCase()} and you had gone the other way`);
    }
  };

  // Left, up and right (or 1, 2, 3) for glove side, the middle and blocker side.
  useGameKeys({ ArrowLeft: () => commit(0), '1': () => commit(0), ArrowUp: () => commit(1), '2': () => commit(1),
    ArrowRight: () => commit(2), '3': () => commit(2) }, status === 'live');

  const visible = phase === 'clear' || phase === 'result';
  const saved = status === 'saved';

  return (
    <Stage
      keys="Left, up or right arrow (or 1, 2, 3) to commit"
      hud={
        <Hud
          left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-500">
            Point shot through traffic
          </span>}
          right={
            <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] ${
              phase === 'clear' ? 'text-[#F59E0B]' : 'text-slate-600'
            }`}>
              {phase === 'result' ? '--' : phase === 'clear' ? 'Picked it up' : 'Screened'}
            </span>
          }
        />
      }
      verdict={
        <Verdict
          show={status !== 'live'}
          won={saved}
          word={saved ? 'REFLEX SAVE' : 'BEATEN CLEAN'}
          detail={note}
        />
      }
      caption={
        status !== 'live' ? null
          : visible ? 'There it is. Move.'
            : 'You can\'t see the release. Don\'t guess, or you\'ll be leaning the wrong way when it comes.'
      }
    >
      <Surface view={MOUTH_VIEW}>
        <NetMouth>
          <Goalie
            shift={picked === null ? 0 : (SIDES[picked].x - 50) / 23}
            down={picked !== null}
            beaten={status === 'beaten'}
          />
        </NetMouth>

        {/* The screen: two players planted in front of the mouth, seen from
            behind, which is what you are looking through. Their forward parked
            on your doorstep, and your own defenceman, a step further out,
            wrestling with him. */}
        <Skater cx={37} feet={64} scale={0.9} sweater="#c23030" trim="#f1f5f9" num="17" tag="Their forward" tagSide={-1} />
        <Skater cx={63} feet={70} scale={1} sweater="#34568c" trim="#f1f5f9" num="4" tag="Your defenceman" stickSide={-1} tagSide={1} />

        {/* The puck, once it has cleared the screen, in front of everything. */}
        {visible && side !== null && (
          <g>
            <line
              x1={SIDES[side].x} y1={MOUTH.yBot + 8}
              x2={SIDES[side].x} y2={40}
              stroke={saved ? 'rgba(34,231,72,0.5)' : 'rgba(251,191,36,0.5)'}
              strokeWidth="1.1" strokeDasharray="2.6 2.2"
            />
            <circle cx={SIDES[side].x} cy="40" r="3" fill="#fff"
                    stroke="rgba(0,0,0,0.6)" strokeWidth="0.8" />
          </g>
        )}
      </Surface>

      {phase === 'hidden' && <Callout text="Can't see it" y="22%" />}

      <div className="flex gap-2 p-3">
        {SIDES.map(s => (
          <ActionButton
            key={s.id}
            wide
            onClick={() => commit(s.id)}
            disabled={phase === 'result'}
            state={
              phase === 'result'
                ? (s.id === picked ? (saved ? 'right' : 'wrong') : s.id === side ? 'right' : 'spent')
                : 'idle'
            }
          >
            {s.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}

// A skater seen from behind, standing on the ice: helmet, the number on his
// back, sleeves down to his gloves, breezers, socks and skates, and his stick
// down on the ice. Drawn about his feet, so `feet` is where he stands and
// `scale` how close to you he is.
function Skater({ cx, feet, scale = 1, sweater, trim, num, tag, stickSide = 1, tagSide = 0 }) {
  const line = 'rgba(0,0,0,0.6)';
  const pants = '#1b2230';
  const glove = '#2a2a2e';
  return (
    <g transform={`translate(${cx} ${feet}) scale(${scale})`}>
      {/* his shadow */}
      <ellipse cx="0" cy="0.6" rx="10" ry="1.6" fill="rgba(0,0,0,0.45)" />
      {/* the stick, blade flat on the ice */}
      <path d={`M ${stickSide * 9.6} -22 L ${stickSide * 13} -1 L ${stickSide * 19} -0.6`}
            fill="none" stroke="#c9a46a" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      {/* skates */}
      {[-1, 1].map(sd => (
        <path key={`s${sd}`} d={`M ${sd * 1.2} -1.8 L ${sd * 5.6} -1.8 L ${sd * 5.8} 0 L ${sd * 1} 0 Z`} fill="#0d1117" />
      ))}
      {/* socks, with the stripe round the calf */}
      {[-1, 1].map(sd => (
        <g key={`l${sd}`}>
          <path d={`M ${sd * 1.4} -14.5 L ${sd * 5.8} -14.5 L ${sd * 5.2} -1.8 L ${sd * 1.6} -1.8 Z`}
                fill={sweater} stroke={line} strokeWidth="0.4" />
          <rect x={sd > 0 ? 1.5 : -5.6} y="-9.4" width="4.1" height="1.5" fill={trim} />
        </g>
      ))}
      {/* breezers */}
      <path d="M -7 -21.5 L 7 -21.5 L 7.4 -14.4 L 0.8 -14.4 L 0 -15.6 L -0.8 -14.4 L -7.4 -14.4 Z"
            fill={pants} stroke={line} strokeWidth="0.4" />
      {/* sleeves down to the gloves */}
      {[-1, 1].map(sd => (
        <g key={`a${sd}`}>
          <path d={`M ${sd * 7.4} -35.6 L ${sd * 9.6} -24.4`} stroke={sweater} strokeWidth="4.2" strokeLinecap="round" />
          <path d={`M ${sd * 8.4} -30.6 L ${sd * 9.1} -27.8`} stroke={trim} strokeWidth="4.3" />
          <circle cx={sd * 9.8} cy="-22.6" r="2.3" fill={glove} stroke={line} strokeWidth="0.4" />
        </g>
      ))}
      {/* the sweater: broad at the shoulder pads, a stripe at the hem */}
      <path d="M -8.8 -35 Q -8.8 -38.4 -5.4 -38.4 L 5.4 -38.4 Q 8.8 -38.4 8.8 -35 L 7.8 -20.6 L -7.8 -20.6 Z"
            fill={sweater} stroke={line} strokeWidth="0.5" />
      <rect x="-7.9" y="-24.2" width="15.8" height="1.6" fill={trim} />
      <text x="0" y="-27.6" textAnchor="middle" fontSize="8" fontWeight="900"
            fill={trim} stroke={line} strokeWidth="0.3" style={{ fontFamily: 'inherit' }}>{num}</text>
      {/* the back of his helmet */}
      <rect x="-1.6" y="-40.2" width="3.2" height="2.4" fill="#d8b89a" />
      <path d="M -3.8 -42 Q -3.8 -46.6 0 -46.6 Q 3.8 -46.6 3.8 -42 L 3.6 -40 L -3.6 -40 Z"
            fill={sweater} stroke={line} strokeWidth="0.5" />
      <path d="M -3.7 -41.2 L 3.7 -41.2" stroke={line} strokeWidth="0.5" />
      {/* who he is, over his head, leaning away from the other man's */}
      <text x={tagSide * -3} y="-49.4" textAnchor={tagSide < 0 ? 'end' : tagSide > 0 ? 'start' : 'middle'} fontSize="3.2" fontWeight="800" letterSpacing="0.1"
            fill="rgba(255,255,255,0.92)" stroke="rgba(0,0,0,0.75)" strokeWidth="0.6" paintOrder="stroke"
            style={{ fontFamily: 'inherit' }}>{tag}</text>
    </g>
  );
}
