import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, Puck, MovingPuck, Stick, OPP_STICK, GoaliePads, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Verdict, ActionButton, Clock } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';

// The breakaway.
//
// You can cheat to a side and take the deke out of his hands at the cost of
// leaving the other half of the net empty, or stay square and back your
// reflexes. It is drawn from your crease: the ice running away to the blue
// line, a shooter coming down on you with the puck, and his move shown as the
// carry it is. Cheating a side moves you off your post, visibly, before he has
// decided.

const PLANS = [
  { lean: -1, label: 'Cheat left' },
  { lean: 0, label: 'Stay square' },
  { lean: 1, label: 'Cheat right' }
];
const PADS = [{ side: -1, label: 'Left pad' }, { side: 1, label: 'Right pad' }];
const ME = [50, 63];
// How long his shot takes to play out.
const PLAY = 850;

// How far down the ice he is. He never stops coming, so his speed doesn't give
// his move away.
const skated = (t) => 15 + 31 * (1 - Math.exp(-t / 900));

function OneBreakaway({ player, onComplete, difficulty = 0 }) {
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'breakaway');

  // setup, closing, deking, result. at is when the phase began, and moved how
  // long ago he'd made his move when it was settled.
  const [play, setPlay] = useState(() => ({ phase: 'setup', at: performance.now(), lean: 0, dove: 0, moved: 0, saved: false }));
  const [note, setNote] = useState(null);
  const now = useNow();
  // The shooter's hand. Most men finish on their forehand, and a left shot's
  // forehand is your right as he comes at you. A read, not a certainty.
  const [him] = useState(() => {
    const shoots = Math.random() < 0.62 ? 'L' : 'R';
    const forehand = shoots === 'L' ? 1 : -1;
    return { shoots, forehand, side: Math.random() < 0.62 ? forehand : -forehand, wait: 1000 + Math.random() * 1500 };
  });

  const doneRef = useRef(false);
  const playRef = useRef(play);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);

  const finish = useCallback((saved, why, dove = 0) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const { phase, at } = playRef.current;
    to({ phase: 'result', saved, dove, moved: phase === 'deking' ? performance.now() - at : 0 });
    setNote(why);
    setTimeout(() => onComplete(saved), 1600 + PLAY);
  }, [onComplete, to]);

  const { phase, lean, dove, saved } = play;
  useEffect(() => {
    if (phase === 'closing') {
      // He skates in for a moment or two before he commits to anything.
      const commit = setTimeout(() => {
        if (!lean) { to({ phase: 'deking' }); return; }
        finish(lean === him.side, lean === him.side ? 'you were already there and he had nowhere to put it'
          : 'he went the other way into the half of the net you had given him');
      }, him.wait);
      return () => clearTimeout(commit);
    }
    if (phase === 'deking') {
      const window = Math.min(900, (450 + iq * 5) * lerpDifficulty(1.0, 0.72, difficulty));
      const late = setTimeout(() => finish(false, 'you never got the pad across in time'), Math.max(MIN_REACTION_MS, window));
      return () => clearTimeout(late);
    }
    return undefined;
  }, [phase, lean, him, iq, difficulty, finish, to]);

  const start = (way) => to({ phase: 'closing', lean: way });
  const pad = (side) => {
    if (phase !== 'deking') return;
    finish(side === him.side, side === him.side ? 'read the deke and got the pad there' : 'he had already gone the other way', side);
  };

  // He doesn't wait at the blue line while you think about it. Leave the
  // decision too long and you're still standing square when he comes.
  const setupMs = decisionMs(difficulty, 4500, 3000);
  const setupLeft = useCountdown(setupMs, phase === 'setup', () => start(0));

  // Keys: 1, 2 and 3 (or left, down and right) for the three plans, then the
  // left and right arrows for the pads.
  useGameKeys({
    '1': () => phase === 'setup' && start(-1),
    '2': () => phase === 'setup' && start(0),
    '3': () => phase === 'setup' && start(1),
    ArrowDown: () => phase === 'setup' && start(0),
    ArrowLeft: () => (phase === 'setup' ? start(-1) : pad(-1)),
    ArrowRight: () => (phase === 'setup' ? start(1) : pad(1))
  }, phase !== 'result');

  const over = phase === 'result';
  const t = over && calm() ? PLAY : Math.max(0, now - play.at);
  const w = him.side;
  const far = skated(him.wait);
  const weave = Math.sin(now / 210);

  // He comes down the middle handling it, then takes it wide.
  const moved = over ? play.moved + t : phase === 'deking' ? t : 0;
  const carry = easeOut(span(moved, 0, 260));
  let shooter = phase === 'setup' ? [50 + weave * 1.2, 15] : phase === 'closing' ? [50 + weave * 1.8, skated(t)]
    : along([50 + weave * 1.8 * (1 - carry), far], [50 + w * 17, far + 6], carry);
  let blade = [shooter[0] + w * 4.5 * carry + Math.sin(now / 85) * 3 * (1 - carry), shooter[1] + 6.4];
  let hands = [shooter[0] + 2, shooter[1] + 3.6];
  let puck = <Puck at={blade} r={2} />;

  // Where I am standing. Cheating a side shows before he has moved.
  let me = [ME[0] + lean * 9 * (phase === 'closing' ? easeOut(span(t, 0, 180)) : 1), ME[1]];
  let left = 0; let right = 0; let give = 0;
  if (over) {
    const shot = lean ? 270 : Math.max(60, 300 - play.moved);
    const there = shot + 130;
    const from = [50 + w * 21.5, far + 12.4];
    // A save is on the side he shot at. Beaten, the pad goes the wrong way, or late.
    const way = dove || w;
    const k = easeOut(dove ? span(t, 0, 190) : saved ? span(t, 60, there) : span(t, lean ? 120 : 40, 420)) * (saved || dove ? 1 : 0.55);
    if (way < 0) left = k; else right = k;
    me = [dove ? 50 + dove * 6 * k : saved ? me[0] : mix(me[0], lean ? 50 + lean * 3 : 50 + w * 3, k), ME[1]];
    if (t < shot) {
      const drawn = along(blade, from, easeOut(span(t, shot - 120, shot)));
      puck = <Puck at={drawn} r={2} />; blade = drawn;
    } else {
      puck = !saved ? <MovingPuck from={from} to={[50 + w * 5.4, SLOT.goalLine + 3.4]} k={span(t, shot, there + 20)} r={2} />
        : t < there ? <MovingPuck from={from} to={[50 + w * 14, 60.5]} k={span(t, shot, there)} r={2} />
          : <MovingPuck from={[50 + w * 14, 60.5]} to={[50 + w * 37, 55]} k={easeOut(span(t, there, there + 480))} r={2} />;
      shooter = along(shooter, [50 + w * 34, far + 5], easeBoth(span(t, shot, 800)));
      blade = [shooter[0] - w * 5, shooter[1] + 5.6]; hands = [shooter[0] - w, shooter[1] + 3.6];
    }
    if (!saved) give = netGive(span(t, there, there + 380));
  }

  const choosing = phase === 'setup' || lean !== 0;
  return (
    <Stage
      keys="Left, down or right (or 1, 2, 3) to choose, then left and right for the pads"
      hud={
        <Hud
          left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8] min-h-6 flex items-center">
            {phase === 'setup' ? "He's over the line" : lean ? 'Cheating a side' : 'Square to the shooter'}
          </span>}
          right={phase === 'setup' ? <Clock msLeft={setupLeft} msTotal={setupMs} /> : (
            <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] ${
              phase === 'deking' ? 'text-[#22E748]' : 'text-[#7f899b]'
            }`}>
              {over ? '--' : phase === 'deking' ? 'He has moved' : 'Closing'}
            </span>
          )}
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={over}
          won={saved}
          word={saved ? 'ROBBED HIM' : 'HE SCORED'}
          detail={note}
        />
      }
      caption={
        over ? null
          : phase === 'setup' ? `He shoots ${him.shoots === 'L' ? 'left' : 'right'}, so his forehand is on your ${him.forehand > 0 ? 'right' : 'left'}. Cheat to a side and the other half of the net is open.`
            : phase === 'deking' ? 'Now. Pick a pad.'
              : 'Watch his shoulders.'
      }
    >
      <Surface view={SLOT_VIEW}>
        <SlotSheet seams={false} give={give} />

        {/* The line he took, and the ice he threw up taking it. */}
        {carry > 0 && (
          <g fill="none" strokeLinecap="round">
            <path d={`M 50 ${far - 9} Q 50 ${far + 1} ${50 + w * 15 * carry} ${far + 5 * carry}`} stroke="rgba(248,113,113,0.35)" strokeWidth="1.4" />
            {[0, 1, 2].map(i => (
              <line key={i} x1={50 - w * (3 + i)} y1={far + 2 + i * 2.4} x2={50 - w * (3 + i + 6 * carry)} y2={far + 3 + i * 3}
                    stroke="#e2e8f0" strokeWidth="0.8" opacity={1 - span(moved, 0, 320)} />
            ))}
          </g>
        )}
        <Stick from={hands} to={blade} tone={OPP_STICK} />
        <Marker at={shooter} kind="opp" label="LW" r="4.6" />

        <GoaliePads at={me} left={left} right={right} />
        <Marker at={me} kind="me" label="YOU" r="5" />
        {puck}
      </Surface>

      {/* The plan first, then the pads, in the same row at the same height. */}
      <div className="flex gap-2 p-3 min-h-[88px]">
        {choosing ? PLANS.map(c => (
          <ActionButton
            key={c.label}
            wide
            onClick={() => start(c.lean)}
            disabled={phase !== 'setup'}
            state={phase === 'setup' || (!over && c.lean === lean) ? 'idle' : c.lean === lean ? (saved ? 'right' : 'wrong') : 'spent'}
          >
            {c.label}
          </ActionButton>
        )) : PADS.map(b => (
          <ActionButton
            key={b.side}
            wide
            onClick={() => pad(b.side)}
            disabled={phase !== 'deking'}
            state={over ? (b.side === dove ? (saved ? 'right' : 'wrong') : b.side === w ? 'right' : 'spent') : phase === 'deking' ? 'idle' : 'spent'}
          >
            {b.label}
          </ActionButton>
        ))}
      </div>
    </Stage>
  );
}

// A RUN OF THEM.
//
// One breakaway was a coin flip with a reflex test on half of it, and in a
// final that decided a championship. Now it's a run: three of them, or five
// once the stakes are high (a semi-final, a medal game, a Cup final), and
// you have to stop most of them. It ends as soon as the result is settled.
export default function BreakawayGame({ player, onComplete, difficulty = 0 }) {
  const total = difficulty >= 0.5 ? 5 : 3;
  const need = Math.floor(total / 2) + 1;
  const [results, setResults] = useState([]);
  const resultsRef = useRef([]);
  const settledRef = useRef(false);

  const handle = useCallback((win) => {
    if (settledRef.current) return;
    const next = [...resultsRef.current, win];
    resultsRef.current = next;
    const saves = next.filter(Boolean).length;
    const goals = next.length - saves;
    if (saves >= need || goals > total - need) {
      settledRef.current = true;
      onComplete(saves >= need);
      return;
    }
    setResults(next);
  }, [need, total, onComplete]);

  const saves = results.filter(Boolean).length;
  return (
    <div className="w-full">
      {/* The tally. Always the same height, above the game, so a new
          breakaway starting doesn't move anything. */}
      <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3 mb-3">
        <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-slate-400">
          Breakaway {results.length + 1} · Stop {need} of {total}
        </span>
        <span className="flex items-center gap-1.5" aria-label={`${saves} saved, ${results.length - saves} scored`}>
          {Array.from({ length: total }, (_, i) => (
            <span key={i} className={`w-2.5 h-2.5 rounded-full border ${
              i < results.length
                ? (results[i] ? 'bg-[#22E748] border-[#22E748]' : 'bg-[#ef4444] border-[#ef4444]')
                : 'border-[rgba(255,255,255,0.25)]'}`} />
          ))}
        </span>
      </div>
      <OneBreakaway key={results.length} player={player} difficulty={difficulty} onComplete={handle} />
    </div>
  );
}
