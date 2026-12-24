import { useEffect, useRef, useState } from 'react';
import { Burst, Marker, MovingPuck, Puck, Stick, Surface } from './rink/Ice';
import { AllStarIce, GOLD } from './rink/AllStarIce';
import { MOUTH, MOUTH_FAR_VIEW, bez } from './rink/geometry';
import { EventHeader, Stage, Verdict } from './minigame/Shell';
import Press from './minigame/Press';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import { useGameKeys } from '../utils/a11y';

// Hardest shot.
//
// An empty net, a radar gun and three goes at it. The meter is where on the
// blade you catch it: flush is the middle, and everything either side leaks
// power. Then the stick comes down, the net takes it, and the number climbs.
//
// The best speed counts. The captain's power call slows the meter down.

const SHOTS = 3;
// How long a shot takes to play out, and the wait before the next.
const PLAY = 1500;
const NEXT = 1850;
// The stick coming down.
const HIT = 80;

// The net's size and place, and where something in it is seen.
const SIZE = 0.62;
const TOP = 5;
const seen = ([x, y]) => [50 + (x - 50) * SIZE, TOP + y * SIZE];

const ME = [49.5, 73.5];
const PUCK = [57.5, 67];
const BACK = [68.5, 71];

const toneOf = (speed) => (speed >= 105 ? GOLD : speed >= 100 ? '#22E748' : '#fff');

export default function AllStarHardestShot({ onComplete, strategy }) {
  // idle, live with the meter running, or shot. at is when it began.
  const [play, setPlay] = useState({ phase: 'idle', at: 0, power: 0, aim: [50, 26] });
  const [tries, setTries] = useState([]);
  const [result, setResult] = useState(null);
  const now = useNow();
  const timerRef = useRef(null);
  useEffect(() => () => clearTimeout(timerRef.current), []);

  // From one end of the meter to the other. The power call slows it down
  // significantly. It goes by the clock, so it's the same on every screen.
  const sweep = strategy === 'power' ? 760 : 476;
  const meterAt = (t) => { const k = (t / sweep) % 2; return (k < 1 ? k : 2 - k) * 100; };

  const step = () => setPlay(p => ({ ...p, phase: 'live', at: performance.now() }));

  const shoot = () => {
    if (play.phase !== 'live') return;
    const at = performance.now();
    const power = meterAt(at - play.at);
    const speed = 82 + (100 - Math.abs(power - 50) * 2) * 0.26 + Math.random() * 2;
    const all = [...tries, speed];
    setTries(all);
    setPlay({ phase: 'shot', at, power, aim: [50 + (Math.random() - 0.5) * 34, mix(46, 24, span(speed, 84, 104)) + Math.random() * 3] });
    if (all.length < SHOTS) { timerRef.current = setTimeout(step, NEXT); return; }

    const best = Math.max(...all);
    let ovrBoost = 0, fanBoost = 0, msg = '';
    if (best >= 105) {
      ovrBoost = 2; fanBoost = 50; msg = 'Past a hundred and five. You won the thing and the radar gun needed a sit down.';
    } else if (best >= 100) {
      ovrBoost = 1; fanBoost = 20; msg = 'Through the hundred mark, and the crowd came for exactly that.';
    } else {
      fanBoost = 5; msg = 'Three good swings, but triple digits stayed out of reach.';
    }
    if (strategy === 'grit') fanBoost += 15;
    setResult({ best, msg, ovrBoost });
    timerRef.current = setTimeout(() => {
      onComplete({ speed: best, msg, fanBoost, ovrBoost, eventName: 'Hardest Shot' });
    }, 1700 + PLAY);
  };

  // Space or Enter steps up, then lets each one go.
  const swing = () => (play.phase === 'idle' ? step() : shoot());
  useGameKeys({ ' ': swing, Enter: swing }, !result);

  // --- the drawing ---------------------------------------------------------
  const { phase, aim } = play;
  const shot = phase === 'shot';
  const speed = shot ? tries.at(-1) : 0;
  const t = shot && calm() ? PLAY : Math.max(0, now - play.at);
  // In the net, quicker the harder it's hit.
  const there = HIT + mix(240, 105, span(speed, 82, 109));
  const landed = span(t, there, there + 620);
  const read = shot && t >= there + 520;
  const best = Math.max(0, ...(shot && !read ? tries.slice(0, -1) : tries));
  let blade = PUCK;
  if (phase === 'live') blade = along(PUCK, [BACK[0] + Math.sin(now / 160) * 0.5, BACK[1] + Math.sin(now / 230) * 0.4], easeOut(span(t, 0, 260)));
  if (shot) blade = t < HIT ? along(BACK, PUCK, (t / HIT) ** 2) : bez(PUCK, [46, 60], [55, 58], easeOut(span(t, HIT, 260)));
  const jolt = shot && t > there ? (1 - span(t, there, there + 260)) * Math.sin((t - there) / 11) * mix(0.2, 1.1, span(speed, 90, 106)) : 0;
  const ink = speed >= 100 ? toneOf(speed) : '#e2e8f0';
  const power = shot ? play.power : phase === 'live' ? meterAt(t) : 0;
  const said = speed >= 105 ? 'Flush' : speed >= 100 ? 'Through the hundred' : speed >= 92 ? 'Not quite flush' : 'Off the heel';

  return (
    <div className="w-full max-w-xl mx-auto fade-up">
      <EventHeader
        event="Hardest shot"
        buff={!!strategy}
        readout={(shot ? speed * easeOut(span(t, there, there + 520)) : best).toFixed(1)}
        unit="mph"
        tone={read ? toneOf(speed) : '#fff'}
        note={phase === 'idle' ? 'Three shots, the best one counts' : shot ? (read ? said : 'On the gun') : best ? 'Your best so far' : 'Wind it up'}
      />

      <div className="mt-4">
        <Stage
          keys="Space or Enter to step up and shoot"
          verdict={
            <Verdict
              after={PLAY}
              show={!!result}
              won={result?.ovrBoost > 0}
              word={result?.best >= 105 ? 'RECORD' : result?.ovrBoost ? 'BIG SHOT' : 'THAT IS ALL'}
              detail={result?.msg}
            />
          }
          caption="Let it go when the white bar is in the green. Either side of it leaks power."
        >
          <Surface view={MOUTH_FAR_VIEW}>
            <g transform={`translate(${jolt} ${jolt * 0.5})`}>
              <AllStarIce size={SIZE} top={TOP} circles hit={shot && landed > 0 ? [...aim, netGive(landed) * mix(0.8, 2, span(speed, 82, 106))] : null}>
                {shot && landed > 0 && <Puck at={[aim[0], mix(aim[1], MOUTH.yBot - 2.4, easeBoth(landed) ** 2)]} r={2} />}
              </AllStarIce>
              {shot && t > HIT && (
                <path d={`M ${PUCK.join(' ')} L ${along(PUCK, seen(aim), span(t, HIT, there)).join(' ')}`}
                      stroke={ink} strokeWidth="2.6" strokeLinecap="round" opacity={0.5 * (1 - span(t, there, there + 260))} />
              )}
              <Stick from={[ME[0] + 3.8, ME[1] - 2.4]} to={blade} />
              <Marker at={ME} kind="me" label="YOU" r="5" />
              {(!shot || t < HIT) && <Puck at={PUCK} r={2.3} />}
              {shot && t >= HIT && t < there && <MovingPuck from={PUCK} to={seen(aim)} k={span(t, HIT, there)} r={mix(2.3, 1.3, span(t, HIT, there))} />}
              {shot && <Burst at={PUCK} k={span(t, HIT, HIT + 260)} />}
            </g>
          </Surface>

          {/* the contact meter, and the three speeds */}
          <div className="p-3">
            <div className="relative h-9 rounded-xl border border-[rgba(255,255,255,0.1)] bg-[#0a0d12] overflow-hidden">
              <div className="absolute inset-y-0 left-0 w-1/4 bg-[#ef4444]/15" />
              <div className="absolute inset-y-0 left-1/4 w-[15%] bg-[#F59E0B]/15" />
              <div className="absolute inset-y-0 left-[40%] w-[20%] bg-[#22E748]/20" />
              <div className="absolute inset-y-0 left-[60%] w-[15%] bg-[#F59E0B]/15" />
              <div className="absolute inset-y-0 right-0 w-1/4 bg-[#ef4444]/15" />
              <div
                className="absolute inset-y-1 w-[3px] rounded-full bg-white shadow-[0_0_12px_rgba(255,255,255,0.8)]"
                style={{ left: `calc(${power}% - 1.5px)` }}
              />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {Array.from({ length: SHOTS }, (_, i) => {
                const done = i < tries.length && (i < tries.length - 1 || !shot || read);
                const top = done && tries[i] === best;
                return (
                  <div key={i} className={`h-10 px-3 rounded-[10px] border bg-[#0a0d12] flex items-center justify-between ${top ? 'border-[#F59E0B]/60' : 'border-[rgba(255,255,255,0.1)]'}`}>
                    <span className="text-[11px] font-bold text-[#8c96a8]">Shot {i + 1}</span>
                    <span className={`text-sm font-black tabular-nums ${top ? 'text-[#F59E0B]' : done ? 'text-slate-300' : 'text-[#7f899b]'}`}>{done ? tries[i].toFixed(1) : '--'}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Stage>
      </div>

      <Press
        onPress={swing}
        disabled={shot}
        className={`mt-4 w-full py-4 rounded-xl border text-base sm:text-lg sports-font uppercase tracking-[0.18em] ${
          shot ? 'border-[rgba(255,255,255,0.08)] bg-[#0a0d12] text-[#7f899b] font-black cursor-default' : 'btn-primary border-transparent cursor-pointer active:scale-[0.99]'
        }`}
      >
        {phase === 'idle' ? 'Step up' : result ? 'Done' : shot ? 'On the gun' : 'Let it go'}
      </Press>
    </div>
  );
}
