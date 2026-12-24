import { useEffect, useRef, useState } from 'react';
import { Burst, FullSheet, Marker, Surface, Swatch } from './rink/Ice';
import { GOLD, Star } from './rink/AllStarIce';
import { LAP_D, LAP_LEN, LAP_START_X, lapPoint } from './rink/geometry';
import { EventHeader, Stage, Verdict, ActionButton } from './minigame/Shell';
import Press from './minigame/Press';
import { calm, span, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';
import { ALL_STARS } from '../utils/kits';

// Fastest skater.
//
// One timed lap of the sheet against the record. Strides alternate, a wrong leg
// is a stumble, and you glide from one stride to the next with the cuts left
// behind you in the ice. The gold star is the record holder's lap, so you can
// see what you're chasing. The captain's speed call takes a fifth off the
// strides needed.

const RECORD_MS = 4000;
// THE RACE IS CALLED AT TWENTY SECONDS. The fastest laps here are four, and
// nobody watches a man go round for two minutes: past twenty the clock stops,
// the result goes up, and the weekend carries on, so a lap that's never
// finished can't hold the season up.
const RACE_LIMIT_MS = 20000;
const STUMBLE_MS = 300;
const PLAY = 700;
const clock = () => performance.now();

// The record holder is up to speed over the first few strides, then flat out.
const covered = (t) => t - 380 * (1 - Math.exp(-t / 380));
const recordAt = (t) => covered(Math.max(0, t)) / covered(RECORD_MS);

// The cut one skate leaves, a step off the line he's on.
function cutAt(frac, leg) {
  const a = lapPoint(Math.max(0, frac - 0.004));
  const b = lapPoint(Math.min(1, frac + 0.004));
  const way = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const at = lapPoint(frac);
  const off = leg === 'L' ? -1 : 1;
  const x = at[0] - Math.sin(way) * 1.6 * off;
  const y = at[1] + Math.cos(way) * 1.6 * off;
  return `M ${x} ${y} L ${x - Math.cos(way + off * 0.5) * 5} ${y - Math.sin(way + off * 0.5) * 5}`;
}

export default function AllStarFastestSkater({ onComplete, strategy }) {
  const [race, setRace] = useState(null);           // when it started
  const [strides, setStrides] = useState(0);
  // Two quick strides can land in the same frame, before the screen has
  // counted the first, so the count that decides is this one.
  const strideRef = useRef(0);
  const [cuts, setCuts] = useState([]);
  const [stumbled, setStumbled] = useState(-1e9);
  const [result, setResult] = useState(null);
  const [skater, setSkater] = useState({ frac: 0, at: 0 });
  const now = useNow();
  const doneRef = useRef(false);

  // Speed Strategy reduces required strides by 20%
  const targetStrides = strategy === 'speed' ? 24 : 30;
  const expectedLeg = strides % 2 ? 'R' : 'L';
  const stumble = now - stumbled < STUMBLE_MS;

  // He glides toward where his strides have got him, and carries on round once
  // he's over the line.
  if (now !== skater.at) {
    const dt = Math.min(60, now - skater.at);
    const over = result && !result.timedOut;
    const frac = race === null ? 0
      : over && skater.frac >= 1 ? skater.frac + 0.00018 * dt * (1 - span(now - result.at, 300, 1500))
        : skater.frac + ((over ? 1.004 : strides / targetStrides) - skater.frac) * (1 - Math.exp(-dt / (over ? 60 : 130)));
    setSkater({ frac: calm() && race !== null ? (over ? 1 : strides / targetStrides) : frac, at: now });
  }

  const finishRace = (elapsedMs, timedOut = false) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const endTime = elapsedMs / 1000;

    let ovrBoost = 0, fanBoost = 0, msg = '', word = 'FINISHED';

    if (timedOut) {
      word = 'TIME';
      msg = "The clock ran out before you got around. The crowd gave you a polite hand anyway.";
    } else if (elapsedMs <= RECORD_MS) {
      ovrBoost = 2; fanBoost = 50; word = 'RECORD';
      msg = 'Around the sheet quicker than anyone has done it. The building is on its feet.';
    } else if (endTime <= 6.0) {
      ovrBoost = 1; fanBoost = 20; word = 'FLYING';
      msg = 'A lap at full flight, and fast enough to put on a show.';
    } else {
      fanBoost = 5;
      msg = 'You got around, but it took too long to win it.';
    }

    if (strategy === 'grit') fanBoost += 15;

    setResult({ word, msg, ovrBoost, endTime, timedOut, at: clock() });
    setTimeout(() => {
      onComplete({ time: endTime, msg, fanBoost, ovrBoost, eventName: 'Fastest Skater' });
    }, 1500 + PLAY);
  };
  const finishRef = useRef(finishRace);
  useEffect(() => { finishRef.current = finishRace; });
  useEffect(() => {
    if (race === null) return undefined;
    const t = setTimeout(() => finishRef.current(RACE_LIMIT_MS, true), RACE_LIMIT_MS);
    return () => clearTimeout(t);
  }, [race]);

  const handleStride = (leg) => {
    const at = clock();
    if (race === null || doneRef.current || at - stumbled < STUMBLE_MS) return;
    if (leg !== (strideRef.current % 2 ? 'R' : 'L')) { setStumbled(at); return; }
    strideRef.current += 1;
    setStrides(strideRef.current);
    const n = strideRef.current;
    setCuts(c => [...c.slice(-13), { n, d: cutAt(Math.min(0.99, skater.frac), leg), at }]);
    if (strideRef.current === targetStrides) finishRace(at - race);
  };

  // Left and right arrows (or A and D) for the strides, Space or Enter to go.
  // Holding a key doesn't stride for you.
  const go = () => { if (race === null) setRace(clock()); };
  useGameKeys({
    ArrowLeft: () => handleStride('L'), a: () => handleStride('L'),
    ArrowRight: () => handleStride('R'), d: () => handleStride('R'),
    ' ': go, Enter: go
  }, !result);

  // --- the drawing ---------------------------------------------------------
  const ms = race === null ? 0 : Math.max(0, now - race);
  const frac = Math.min(1, skater.frac);
  const [sx, sy] = lapPoint(skater.frac > 1 ? skater.frac - 1 : frac);
  const wobble = stumble && !calm() ? Math.sin(now / 22) * 1.4 : 0;
  const record = recordAt(ms);
  const [gx, gy] = lapPoint(record > 1 ? Math.min(0.06, (record - 1) * 0.6) : record);
  const left = targetStrides - strides;
  const crossed = result && !result.timedOut;
  const gap = crossed ? RECORD_MS / 1000 - result.endTime : (frac - record) * RECORD_MS / 1000;
  const tone = stumble ? '#ef4444' : ALL_STARS.mine.ring;

  return (
    <div className="w-full max-w-xl mx-auto fade-up">
      <EventHeader
        event="Fastest skater"
        buff={!!strategy}
        readout={(result ? result.endTime : ms / 1000).toFixed(2)}
        unit="sec"
        tone={result?.word === 'RECORD' ? GOLD : '#fff'}
        note={race === null ? 'One lap, against the record'
          : crossed ? 'Over the line' : `${left} stride${left === 1 ? '' : 's'} to the line`}
      />

      <div className="mt-4">
        <Stage
          keys="Space to start, then left and right arrows (or A and D) to stride"
          hud={
            <div className="flex items-center justify-between gap-4 px-1 text-[10px] sm:text-[11px] font-black uppercase tracking-[0.1em] text-[#8c96a8]">
              <span className="flex items-center gap-1.5">
                <Swatch of={ALL_STARS.mine} />You
                <span className="ml-2 w-3.5 h-3.5 rounded-full border-2 border-[#F59E0B]" />The record
              </span>
              <span className={`tabular-nums ${gap >= 0 && race !== null ? 'text-[#22E748]' : 'text-slate-300'}`}>
                {(ms > 500 || crossed) && !result?.timedOut ? `${Math.abs(gap).toFixed(crossed ? 2 : 1)} s ${gap >= 0 ? 'ahead' : 'behind'}` : ''}
              </span>
            </div>
          }
          verdict={
            <Verdict after={PLAY} show={!!result} won={result?.ovrBoost > 0} word={result?.word} detail={result?.msg} />
          }
          caption={stumble ? 'Caught an edge. Find the rhythm again.' : 'Left, right, left, right. Gold is the record holder\'s lap.'}
        >
          <Surface view="0 0 200 100">
            <FullSheet />

            {/* the route, and the ground already covered */}
            <path d={LAP_D} fill="none" stroke="rgba(255,255,255,0.12)"
                  strokeWidth="0.8" strokeDasharray="3 3" strokeLinecap="round" />
            {race !== null && (
              <path d={LAP_D} fill="none" stroke={tone} strokeWidth="1.5" strokeLinecap="round" opacity="0.55"
                    strokeDasharray={`${(frac * LAP_LEN).toFixed(2)} ${LAP_LEN + 5}`} />
            )}
            {cuts.map(c => (
              <path key={c.n} d={c.d} stroke="#e2e8f0" strokeWidth="1" strokeLinecap="round" opacity={0.75 * (1 - span(now - c.at, 100, 900))} />
            ))}

            {/* start and finish, at centre ice on the near boards */}
            <g stroke="rgba(255,255,255,0.85)" strokeWidth="3" strokeDasharray="2.33 2.33">
              <path d={`M ${LAP_START_X - 3} 75 V 89 M ${LAP_START_X + 3} 75 V 89`} />
              <path d={`M ${LAP_START_X} 75 V 89`} strokeDashoffset="2.33" />
            </g>
            {crossed && <path d={`M ${LAP_START_X} 73 V 91`} stroke="#22E748" strokeWidth="7" opacity={0.9 * (1 - span(now - result.at, 120, 700))} />}

            <g transform={`translate(${gx} ${gy})`}>
              <circle r="4" fill="rgba(12,18,29,0.7)" stroke={GOLD} strokeWidth="1" />
              <Star size={0.5} fill={GOLD} />
            </g>
            <Marker at={[sx, sy + wobble]} r="4.4" />
            {stumble && <Burst at={[sx, sy]} k={(now - stumbled) / STUMBLE_MS} size={0.8} />}
          </Surface>
        </Stage>
      </div>

      {race === null ? (
        <Press
          onPress={go}
          className="mt-4 w-full btn-primary h-14 rounded-xl text-base sm:text-lg cursor-pointer sports-font tracking-[0.18em]"
        >
          ON THE CLOCK
        </Press>
      ) : (
        <div className="mt-4 h-14 flex gap-3">
          {['L', 'R'].map(leg => (
            <ActionButton
              key={leg}
              wide
              onClick={() => handleStride(leg)}
              disabled={!!result}
              state={stumble ? 'wrong' : !result && expectedLeg === leg ? 'right' : 'spent'}
            >
              {leg === 'L' ? 'Left' : 'Right'}
            </ActionButton>
          ))}
        </div>
      )}
    </div>
  );
}
