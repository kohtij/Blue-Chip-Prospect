import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, MovingPuck, Puck, Stick, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW, bez, ICE, RED, BLUE } from './rink/geometry';
import { Stage, Hud, Pips, Verdict, ActionButton } from './minigame/Shell';
import { PLAY_MS, along, easeBoth, easeOut, mix, netGive, span, usePlay } from '../utils/play';
import { TAG } from '../utils/ui';

// End to end.
//
// A forward carrying the puck the length of the ice beats each man the same
// way: he waits for the defender to commit his stick, then takes the puck to
// the side the stick has just left. Go first and a good defender simply
// follows you. Wait too long and he's close enough to take it off you.
//
// Three men, one at a time, and the last one is the final defenceman in front
// of the net. Beat all three and you're in on goal.

const MEN = ['The first forechecker', 'The man in the middle', 'The last defenceman'];

// WHERE ON THE ICE EACH MAN IS.
//
// Each man stands in his own part of the rink, so beating all three says you
// carried it somewhere. They're drawn the same way up as the rest (you skate
// down the screen): your own end with your net behind you, the neutral zone
// with the red line, and their end with their net ahead.
const ZONES = ['Your end', 'Neutral zone', 'Their end'];

function OwnEndSheet() {
  const goal = 5;
  const half = SLOT.netHalf;
  return (
    <g>
      <rect x="0" y="0" width="100" height={SLOT.depth} fill={ICE} />
      {/* Your net behind you, the paint opening down toward the play. */}
      <rect x={50 - half} y={goal - SLOT.netDepth} width={half * 2} height={SLOT.netDepth} rx="1.1"
            fill="rgba(255,255,255,0.12)" stroke="rgba(245,245,245,0.7)" strokeWidth="0.7" />
      <line x1="0" y1={goal} x2="100" y2={goal} stroke={RED} strokeWidth="1.1" />
      <path d={`M ${50 - SLOT.creaseHalf} ${goal} A ${SLOT.creaseHalf} ${SLOT.creaseHalf} 0 0 0 ${50 + SLOT.creaseHalf} ${goal}`}
            fill="rgba(56,120,220,0.16)" stroke={BLUE} strokeWidth="0.7" />
      {[13, 87].map(x => (
        <g key={x}>
          <circle cx={x} cy="22" r="2.6" fill="none" stroke={RED} strokeWidth="0.6" />
          <circle cx={x} cy="22" r="1.15" fill={RED} />
        </g>
      ))}
      {/* The way out of your zone, ahead of you. */}
      <line x1="0" y1="74" x2="100" y2="74" stroke={BLUE} strokeWidth="2.4" />
    </g>
  );
}

function NeutralSheet() {
  return (
    <g>
      <rect x="0" y="0" width="100" height={SLOT.depth} fill={ICE} />
      <line x1="0" y1="5" x2="100" y2="5" stroke={BLUE} strokeWidth="2.4" />
      <circle cx="50" cy="40" r="13" fill="none" stroke={BLUE} strokeWidth="0.6" opacity="0.7" />
      <line x1="0" y1="40" x2="100" y2="40" stroke={RED} strokeWidth="2.2" />
      <circle cx="50" cy="40" r="1.2" fill={BLUE} />
      {[[16, 18], [84, 18], [16, 62], [84, 62]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="1.15" fill={RED} />
      ))}
      <line x1="0" y1="75" x2="100" y2="75" stroke={BLUE} strokeWidth="2.4" />
    </g>
  );
}

// The rink at the top of the game: where you started, where you are, and how
// far there is still to go.
function ZoneTrack({ at, done }) {
  return (
    <div className="mt-2 grid grid-cols-3 gap-1.5 px-1" aria-label={`${ZONES[Math.min(at, 2)]}, ${done} of 3 beaten`}>
      {ZONES.map((z, i) => {
        const past = i < done;
        const here = i === at && !past;
        return (
          <div key={z} className={`${TAG} justify-center ${past ? 'text-[#22E748]' : here ? 'text-white' : 'text-[#7f899b]'}`}>
            {z}
          </div>
        );
      })}
    </div>
  );
}
const ME = [50, SLOT.highRow];
const HIS_CLOSE = SLOT.slotRow - 8;

export default function DekeGame({ player, onComplete, difficulty = 0 }) {
  const skating = getActiveStat(player, 'skating') + momentEdge(player, 'deke');

  // How long the side he's opened stays open. Quick feet keep it open longer.
  const openMs = Math.max(
    MIN_REACTION_MS + 80,
    (300 + skating * 5) * lerpDifficulty(1.0, 0.7, difficulty)
  );

  const [man, setMan] = useState(0);
  const [phase, setPhase] = useState('closing');   // closing, committed, beat, done
  const [reach, setReach] = useState(0);           // -1 his stick to the left, 1 to the right
  const [went, setWent] = useState(0);
  const [beaten, setBeaten] = useState(0);
  const [status, setStatus] = useState('live');
  const [note, setNote] = useState(null);

  const doneRef = useRef(false);
  const timerRef = useRef(null);

  const finish = useCallback((win, why, delay = 1600 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    if (timerRef.current) clearTimeout(timerRef.current);
    setPhase('done');
    setStatus(win ? 'won' : 'lost');
    setNote(why);
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  // He closes on you, then reaches.
  useEffect(() => {
    if (phase !== 'closing' || doneRef.current) return;
    timerRef.current = setTimeout(() => {
      if (doneRef.current) return;
      setReach(Math.random() < 0.5 ? -1 : 1);
      setPhase('committed');
    }, 900 + Math.random() * 1300);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [phase, man]);

  // Hold it past the opening and he takes it.
  useEffect(() => {
    if (phase !== 'committed') return;
    const late = setTimeout(() => finish(false, 'you held it too long and he took it off your stick'), openMs);
    return () => clearTimeout(late);
  }, [phase, openMs, finish]);

  const go = (side) => {
    if (doneRef.current || (phase !== 'closing' && phase !== 'committed')) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    setWent(side);

    if (phase === 'closing') {
      finish(false, 'you moved first, and he just went with you');
      return;
    }
    if (side === reach) {
      finish(false, 'straight into his stick');
      return;
    }

    const made = beaten + 1;
    setBeaten(made);
    setPhase('beat');
    if (made >= MEN.length) {
      setTimeout(() => finish(true, 'all three beaten, and you finished it yourself', 1800 + PLAY_MS), 650);
    } else {
      setTimeout(() => {
        if (doneRef.current) return;
        setMan(made);
        setReach(0);
        setWent(0);
        setPhase('closing');
      }, 800);
    }
  };

  // Left and right on the keyboard.
  const goRef = useRef(go);
  useEffect(() => { goRef.current = go; });
  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') { e.preventDefault(); goRef.current(-1); }
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') { e.preventDefault(); goRef.current(1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const committed = phase === 'committed';
  const closing = phase === 'closing';
  const scored = status === 'won';

  // THE RUSH, PLAYED OUT. One clock for the approach, one for his reach, one
  // for what the press led to. On a beat you go round him and off the end of
  // this stretch of ice, and come on at the top of the next one.
  const last = man === MEN.length - 1;
  const t = usePlay(phase === 'done' && !went ? 'held' : went ? `${man}-go` : `${man}-${phase}`, 1400);
  const hands = Math.sin(usePlay('hands', Infinity) / 130) * 2.4;
  const passing = (!!went && phase !== 'done') || scored;
  const lost = phase === 'done' && !scored;
  const lunge = reach ? (committed ? easeOut(span(t, 0, 80)) : 1) : 0;

  let me = ME; let him = [50, HIS_CLOSE + 4];
  if (closing) {
    me = [50, mix(-8, ME[1], easeOut(span(t, 0, 520)))];
    him = [50, mix(HIS_CLOSE + (last ? 13 : 30), HIS_CLOSE + 4, easeOut(span(t, 0, 820)))];
  } else if (reach) him = [50 + reach * 4.5 * lunge, HIS_CLOSE + 4 - 5 * lunge];
  if (passing) {
    me = last
      ? bez(ME, [50 + went * 13, 50], [50 + went * 27, 36], easeOut(span(t, 0, 480)))
      : bez(ME, [50 + went * 8, 96], [50 + went * 30, 40], span(t, 0, 780) ** 1.15);
    him = [him[0] + reach * 5 * easeOut(span(t, 60, 420)), him[1] - 6 * easeOut(span(t, 60, 420))];
  }
  // Lost: he closes on you, it ends up on his stick, and he goes the other way.
  const taken = easeBoth(span(t, 110, 300));
  if (lost) {
    const from = him;
    me = [50 + went * 9 * easeOut(span(t, 0, 170)), ME[1] + (went ? 2 : 0) * span(t, 0, 170)];
    him = along(from, [me[0] + (went ? went * 1.5 : 2), me[1] + 11], easeOut(span(t, 0, 190)));
    him = along(him, [him[0] + (went || 1) * 24, 8], easeBoth(span(t, 330, 900)));
  }

  // His stick: straight at you while he waits, swung out to one side when he
  // reaches, and out in front once he has the puck.
  const stickEnd = lost ? along([him[0] + reach * 11, him[1] - 7], [him[0] + (went || 1) * 6, him[1] - 7], taken)
    : [him[0] + reach * 11 * lunge, him[1] - 10 + 3 * lunge];

  // The puck, out in front of me until I shoot it or he takes it.
  const SHOT = 430; const THERE = 640;
  const mine = [me[0] + (went ? went * 3 : hands), me[1] + 7.6];
  const NET = [50 + went * 5, SLOT.goalLine + 1.6];
  const puck = lost ? along(mine, stickEnd, taken) : mine;
  const shotAway = passing && last && t >= SHOT;
  const give = scored ? netGive(span(t, THERE, THERE + 420)) : 0;
  const goalie = [50 + went * 2.4 * easeBoth(span(t, 260, 620)), SLOT.screenRow - 0.5];

  return (
    <Stage
      keys="Left and right arrows to go"
      hud={
        <>
          <Hud
            left={<Pips label="Beaten" filled={beaten} total={MEN.length} />}
            right={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
              {MEN[Math.min(man, MEN.length - 1)]}
            </span>}
          />
          <ZoneTrack at={man} done={beaten} />
        </>
      }
      verdict={
        <Verdict
          show={status !== 'live'}
          won={scored}
          word={scored ? 'GOAL' : 'STRIPPED'}
          detail={note}
          after={scored ? 300 : PLAY_MS}
        />
      }
      caption={
        status !== 'live' ? null
          : committed ? 'His stick has gone one way. Take the puck the other way.'
            : phase === 'beat' ? (last ? "That's all three. Just the goalie now." : 'Past him. Here comes the next one.')
              : 'Wait for his stick to commit. Go first and he follows you.'
      }
    >
      <Surface view={SLOT_VIEW}>
        {/* Each man on his own stretch of ice, faded in as you get there. */}
        <g key={`zone-${man}`} className="fade-up">
          {man === 0 ? <OwnEndSheet /> : man === 1 ? <NeutralSheet /> : <SlotSheet seams={false} give={give} />}
        </g>
        {last && <Marker at={goalie} kind="opp" label="G" r="4" />}

        {/* The defender. Only the man you're beating now is on the ice. */}
        <g opacity={passing ? mix(1, 0.4, span(t, 200, 500)) : 1}>
          <line x1={him[0]} y1={him[1]} x2={stickEnd[0]} y2={stickEnd[1]}
                stroke={committed ? '#ef4444' : 'rgba(214,52,52,0.75)'} strokeWidth={committed ? 2.2 : 1.6}
                strokeLinecap="round" />
          <Marker at={him} kind="opp" label="D" r="4.8" />
        </g>

        {/* Me, with the puck out in front, and the finish once all three are beaten. */}
        <Stick from={[me[0] + 2.4, me[1] + 1]} to={shotAway ? [me[0] - went * 2, me[1] + 9] : [mine[0] - 1.8, mine[1] - 1]} />
        <Marker at={me} kind="me" label="YOU" r="5.2" />
        {shotAway
          ? <MovingPuck from={mine} to={NET} k={span(t, SHOT, THERE)} r={2} />
          : <Puck at={puck} r="2" />}
      </Surface>

      <div className="flex gap-2 p-3">
        {[{ side: -1, label: 'Go left' }, { side: 1, label: 'Go right' }].map(b => (
          <ActionButton
            key={b.side}
            wide
            onClick={() => go(b.side)}
            disabled={phase === 'done' || phase === 'beat'}
            state={
              went === b.side && phase === 'done' ? (scored ? 'right' : 'wrong')
                : went === b.side && phase === 'beat' ? 'right'
                  : 'idle'
            }
          >
            {b.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}
