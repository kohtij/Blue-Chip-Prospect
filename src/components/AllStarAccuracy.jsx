import { useEffect, useRef, useState } from 'react';
import { Marker, MovingPuck, Puck, Stick, Surface } from './rink/Ice';
import { AllStarIce, GOLD } from './rink/AllStarIce';
import { MOUTH, MOUTH_FAR_VIEW } from './rink/geometry';
import { EventHeader, Stage, Verdict } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, toward, useNow } from '../utils/play';
import { useZoneKeys } from '../utils/a11y';

// Accuracy shooting.
//
// Four foam targets hung in the corners of the net, and two passers feeding you
// from behind the goal line. The puck leaves your stick the moment you tap a
// target, and the clock stops on the fourth. The captain's speed call makes the
// targets bigger.

const QUADRANTS = [
  { x: [0.16, 0.34], y: [0.16, 0.34] },   // top glove
  { x: [0.66, 0.84], y: [0.16, 0.34] },   // top blocker
  { x: [0.14, 0.30], y: [0.66, 0.84] },   // low glove
  { x: [0.70, 0.86], y: [0.66, 0.84] }    // low blocker
];
const spot = (q, a, b) => [
  MOUTH.x1 + (MOUTH.x2 - MOUTH.x1) * mix(q.x[0], q.x[1], a),
  MOUTH.yTop + (MOUTH.yBot - MOUTH.yTop) * mix(q.y[0], q.y[1], b)
];

// Called at twenty seconds, the same as the skating race, so a round that's
// never finished can't hold the season up.
const LIMIT_MS = 20000;
// The puck's flight, and how long the last one takes to play out.
const FLY = 170;
const PLAY = 720;

// The net's size and place, and where something in it is seen.
const SIZE = 0.8;
const TOP = 2;
const seen = ([x, y]) => [50 + (x - 50) * SIZE, TOP + y * SIZE];

const ME = [50, 73];
const BLADE = [56.5, 67.5];
const PASSERS = [[7, 50], [93, 50]];

// A target coming apart: its pieces fly out and drop.
function Shards({ at, k, r }) {
  if (k <= 0 || k >= 1) return null;
  const d = [0, 1, 2, 3, 4, 5, 6].map(i => {
    const a = i * 0.9 + 0.3;
    const far = r * (0.4 + 2.1 * easeOut(k));
    const x = at[0] + Math.cos(a) * far;
    const y = at[1] + Math.sin(a) * far + 16 * k * k;
    const corner = (off) => `${x + Math.cos(a + k * 5 + off) * r * 0.42} ${y + Math.sin(a + k * 5 + off) * r * 0.42}`;
    return `M ${corner(0)} L ${corner(2.2)} L ${corner(4)} Z`;
  }).join(' ');
  return <path d={d} fill="#f1f5f9" stroke="#e8453f" strokeWidth="0.5" opacity={1 - k * k} />;
}

export default function AllStarAccuracy({ onComplete, strategy }) {
  const [spots, setSpots] = useState(() => QUADRANTS.map(q => spot(q, 0.5, 0.5)));
  const [start, setStart] = useState(null);
  const [shots, setShots] = useState([]);     // { i, at }: which target, and when it was shot
  const [result, setResult] = useState(null);
  const now = useNow();
  const doneRef = useRef(false);

  const finish = (ms, timedOut = false) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const endTime = ms / 1000;

    let ovrBoost = 0, fanBoost = 0, msg = '', word = 'FINISHED';
    if (timedOut) {
      word = 'TIME'; msg = 'The clock ran out with targets still standing. The crowd gave you a polite hand anyway.';
    } else if (endTime <= 2.0) {
      word = 'RECORD'; ovrBoost = 2; fanBoost = 50; msg = 'All four gone in under two seconds. The building is on its feet.';
    } else if (endTime <= 3.5) {
      word = 'CLEARED'; ovrBoost = 1; fanBoost = 20; msg = 'Four for four, and quick enough to put on a show.';
    } else {
      fanBoost = 5; msg = 'You cleared all four, but not at the pace that wins this.';
    }
    if (strategy === 'grit') fanBoost += 15;

    setResult({ endTime, word, msg, ovrBoost });
    setTimeout(() => {
      onComplete({ time: endTime, msg, fanBoost, ovrBoost, eventName: 'Accuracy Shooting' });
    }, 1500 + PLAY);
  };
  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  useEffect(() => {
    if (start === null) return undefined;
    const t = setTimeout(() => finishRef.current(LIMIT_MS, true), LIMIT_MS);
    return () => clearTimeout(t);
  }, [start]);

  const startShooting = () => {
    setSpots(QUADRANTS.map(q => spot(q, Math.random(), Math.random())));
    setStart(performance.now());
  };

  const shoot = (i) => {
    if (start === null || doneRef.current || shots.some(s => s.i === i)) return;
    const at = performance.now();
    const next = [...shots, { i, at }];
    setShots(next);
    if (next.length === spots.length) finish(at - start);
  };

  // The four targets are the net's four corners, so the corner keys hit them.
  useZoneKeys(start !== null, (id) => {
    const quadrant = { 0: 0, 1: 1, 3: 2, 4: 3 }[id];
    if (quadrant !== undefined) shoot(quadrant);
  });

  // --- the drawing ---------------------------------------------------------
  // The captain's speed call makes the targets bigger.
  const r = strategy === 'speed' ? 8.6 : 6.2;
  const since = (at) => (calm() ? 10000 : Math.max(0, now - at));
  const left = spots.length - shots.length;
  const last = shots.at(-1);
  let hit = null; let blade = BLADE; let feed = <Puck at={BLADE} r={2} />;
  if (last) {
    // The next one comes out to you from one side of the net, then the other.
    const a = since(last.at);
    const out = toward(BLADE, seen(spots[last.i]), 6.5);
    const from = shots.length % 2 ? [90, 50.5] : [10, 50.5];
    blade = a < 110 ? along(BLADE, out, easeOut(a / 110)) : along(out, BLADE, easeBoth(span(a, 110, 260)));
    feed = left ? <MovingPuck from={from} to={BLADE} k={span(a, 70, 250)} r={2} /> : null;
  }
  shots.forEach(s => {
    const k = span(since(s.at), FLY, FLY + 480);
    if (k > 0 && k < 1) hit = [...spots[s.i], netGive(k) * 0.8];
  });
  const ms = result ? result.endTime * 1000 : start === null ? 0 : Math.max(0, now - start);

  return (
    <div className="w-full max-w-xl mx-auto fade-up">
      <EventHeader
        event="Accuracy shooting"
        buff={!!strategy}
        readout={(ms / 1000).toFixed(2)}
        unit="sec"
        tone={result?.word === 'RECORD' ? GOLD : '#fff'}
        note={start === null ? 'Four targets, one at a time'
          : result ? (result.word === 'TIME' ? 'Time' : 'All four down') : `${left} target${left === 1 ? '' : 's'} left`}
      />

      <div className="mt-4">
        <Stage
          keys="Keyboard: 7 and 9 for the top corners, 1 and 3 for the low ones."
          verdict={
            <Verdict after={PLAY} show={!!result} won={result?.ovrBoost > 0} word={result?.word} detail={result?.msg} />
          }
          caption={result ? null : start === null ? 'They\'re hung in the four corners. Shoot them out as fast as you can.' : 'A pass comes out to you after every shot.'}
        >
          <Surface view={MOUTH_FAR_VIEW}>
            <AllStarIce size={SIZE} top={TOP} hit={hit}>
              {spots.map((p, i) => {
                const s = shots.find(x => x.i === i);
                const gone = s && since(s.at) >= FLY;
                return (
                  <g key={i}>
                    <line x1={p[0]} y1={MOUTH.yTop} x2={p[0]} y2={p[1] - (gone ? 1.6 : r)} stroke="rgba(255,255,255,0.3)" strokeWidth="0.5" />
                    {gone
                      ? <circle cx={p[0]} cy={p[1]} r="1.6" fill="none" stroke="#22E748" strokeWidth="0.9" opacity="0.7" />
                      : <>
                        <circle cx={p[0]} cy={p[1]} r={r} fill="rgba(241,245,249,0.97)" stroke="#e8453f" strokeWidth="1.6" />
                        <circle cx={p[0]} cy={p[1]} r={r * 0.46} fill="#e8453f" />
                      </>}
                  </g>
                );
              })}
              {shots.map(s => {
                const a = since(s.at) - FLY;
                return a > 0 && (
                  <g key={s.i}>
                    <g opacity={1 - span(a, 380, 520)}>
                      <Puck at={[spots[s.i][0], mix(spots[s.i][1], MOUTH.yBot - 2, easeBoth(span(a, 0, 420)) ** 2)]} r={1.9} />
                    </g>
                    <Shards at={spots[s.i]} k={span(a, 0, 520)} r={r} />
                  </g>
                );
              })}
            </AllStarIce>

            {PASSERS.map((p, i) => (
              <g key={i}>
                <Stick from={[p[0] + (i ? -2 : 2), p[1] + 2]} to={[p[0] + (i ? -4.5 : 4.5), p[1] + 3.5]} tone="#fcd34d" />
                <circle cx={p[0]} cy={p[1]} r="3.7" fill={GOLD} stroke="rgba(0,0,0,0.55)" strokeWidth="0.6" />
                <text x={p[0]} y={p[1] + 1.4} textAnchor="middle" fontSize="4.1" fontWeight="900" fill="#1a1205" style={{ fontFamily: 'inherit' }}>P</text>
              </g>
            ))}
            <Stick from={[ME[0] + 3.4, ME[1] - 2.6]} to={blade} />
            <Marker at={ME} kind="me" label="YOU" r="5" />
            {feed}
            {shots.map(s => since(s.at) < FLY && (
              <MovingPuck key={s.i} from={BLADE} to={seen(spots[s.i])} k={since(s.at) / FLY} r={mix(2.2, 1.5, since(s.at) / FLY)} />
            ))}

            {/* Where a tap lands, bigger than the target. */}
            {start !== null && !result && spots.map((p, i) => !shots.some(s => s.i === i) && (
              <circle key={i} cx={seen(p)[0]} cy={seen(p)[1]} r={(r + 3.4) * SIZE} fill="transparent"
                      className="cursor-pointer" onPointerDown={() => shoot(i)} />
            ))}
          </Surface>
        </Stage>
      </div>

      <button
        type="button"
        onClick={startShooting}
        disabled={start !== null}
        className={`mt-4 w-full py-4 rounded-xl text-base sm:text-lg sports-font tracking-[0.18em] ${start === null ? 'btn-primary cursor-pointer' : 'invisible'}`}
      >
        ON THE CLOCK
      </button>
    </div>
  );
}
