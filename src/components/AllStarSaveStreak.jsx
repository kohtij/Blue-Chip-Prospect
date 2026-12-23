import { useCallback, useEffect, useRef, useState } from 'react';
import { Goalie, Marker, MovingPuck, OPP_STICK, Puck, Stick, Surface } from './rink/Ice';
import { AllStarIce, GOLD, Star } from './rink/AllStarIce';
import { MOUTH, MOUTH_FAR_VIEW, MOUTH_ZONES } from './rink/geometry';
import { EventHeader, Stage, Verdict } from './minigame/Shell';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import { useZoneKeys, ZONE_KEY_HINT } from '../utils/a11y';

// Save streak.
//
// Ten shooters come down on you one at a time. Each one skates in, draws back
// and shoots at one of the five holes, and an amber ring closes on it until the
// puck gets there. The captain's grit call buys you extra reaction time.

const TOTAL = 10;
// Skating in, and how long a save or a goal takes to play out.
const SKATE = 430;
const PLAY = 640;
// How much of his time goes on the wind-up.
const WIND = 0.26;

const WHO = ['C', 'LW', 'RW', 'C', 'RD', 'LW', 'C', 'RW', 'LD', 'C'];
// What you do for each hole, in the order of MOUTH_ZONES: how far across, how
// far down, and whether a hand goes for it.
const SAVE = [[-0.1, 0.5, 1], [0.1, 0.5, 1], [0, 1, 0], [-0.24, 1, 0], [0.24, 1, 0]];
// The All-Star sweater.
const WEARS = { body: '#b45309', trim: '#fde68a', mark: '#b45309', pants: '#1f2430' };

const nextShooter = () => {
  const x = 32 + Math.random() * 36;
  return { zone: Math.floor(Math.random() * MOUTH_ZONES.length), x, from: x + (Math.random() < 0.5 ? -22 : 22) };
};

export default function AllStarSaveStreak({ onComplete, strategy }) {
  // idle, skate, shot, then saved or beaten. at is when it began, and seen how
  // much of your time was gone.
  const [play, setPlay] = useState({ phase: 'idle', at: 0, zone: 0, x: 50, from: 50, seen: 0 });
  const [marks, setMarks] = useState([]);      // true or false per shooter
  const [result, setResult] = useState(null);
  const now = useNow();
  const reactTime = strategy === 'grit' ? 1100 : 800;

  const playRef = useRef(play);
  const to = useCallback((more) => {
    playRef.current = { ...playRef.current, ...more, at: performance.now() };
    setPlay(playRef.current);
  }, []);

  const settle = useCallback((phase) => {
    if (playRef.current.phase !== 'shot') return;
    const all = [...marks, phase === 'saved'];
    to({ phase, seen: Math.min(1, (performance.now() - playRef.current.at) / reactTime) });
    setMarks(all);
    if (all.length < TOTAL) return;

    const saves = all.filter(Boolean).length;
    let ovrBoost = 0, fanBoost = 0, msg = '';
    if (saves === TOTAL) {
      ovrBoost = 2; fanBoost = 50; msg = 'Ten shooters, ten saves. Nobody in the building got a puck past you.';
    } else if (saves >= 7) {
      ovrBoost = 1; fanBoost = 20; msg = 'You robbed some of the best shooters in the league out there.';
    } else {
      fanBoost = 5; msg = 'A rough go of it, but the crowd were glad to see you in the net.';
    }
    if (strategy === 'grit') fanBoost += 15;
    setResult({ saves, msg, ovrBoost });
    setTimeout(() => {
      onComplete({ time: saves, speed: saves, msg, fanBoost, ovrBoost, eventName: 'Save Streak' });
    }, 1700 + PLAY);
  }, [marks, reactTime, strategy, onComplete, to]);

  // He skates in, he shoots, and then it's the next man.
  const { phase, zone, x, from, seen } = play;
  const ended = phase === 'saved' || phase === 'beaten';
  useEffect(() => {
    if (phase === 'idle' || result) return undefined;
    const t = setTimeout(() => {
      if (phase === 'skate') to({ phase: 'shot' });
      else if (phase === 'shot') settle('beaten');
      else to({ phase: 'skate', ...nextShooter() });
    }, phase === 'skate' ? SKATE : phase === 'shot' ? reactTime : PLAY);
    return () => clearTimeout(t);
  }, [phase, result, reactTime, settle, to]);

  const handleSave = (id) => { if (id === playRef.current.zone) settle('saved'); };
  useZoneKeys(phase === 'shot', handleSave);

  // --- the drawing ---------------------------------------------------------
  const t = ended && calm() ? PLAY - 1 : Math.max(0, now - play.at);
  const saved = phase === 'saved';
  const hole = [MOUTH_ZONES[zone].x, MOUTH_ZONES[zone].y];
  const wind = reactTime * WIND;
  // He comes in off the wing, and peels away once it's gone.
  let him = [x, 73.5];
  if (phase === 'idle') him = null;
  if (phase === 'skate') him = along([from, 90], him, easeOut(t / SKATE));
  if (ended) him = along(him, [x + (x < 50 ? -26 : 26), 92], easeBoth(span(t, 120, PLAY)));
  if (him && him[1] > 86) him = null;
  const rest = him && [him[0] + 3.4, him[1] - 5.6];
  const tee = [x + 3.4, 67.9];
  let blade = rest; let front = null; let inNet = null; let give = 0;
  let shift = 0; let down = 0.3; let reach = null;
  if (phase === 'skate' && him) { blade = [rest[0] + Math.sin(now / 60) * 0.8, rest[1]]; front = <Puck at={blade} r={2.2} />; }
  if (phase === 'shot') {
    blade = t < wind ? along(rest, [x + 8, 72.5], easeBoth(span(t, 20, wind * 0.62)) * (1 - span(t, wind * 0.72, wind)))
      : along(rest, [x + (hole[0] - x) * 0.12, 66], easeOut(span(t, wind, wind + 100)));
    front = t < wind ? <Puck at={tee} r={2.3} /> : <MovingPuck from={tee} to={hole} k={span(t, wind, reactTime) * 0.94} r={2.2} />;
    shift = (hole[0] - 50) / 50 * 0.12 * span(t, wind, reactTime);
  }
  if (ended) {
    const flown = span(seen, WIND, 1) * 0.94;
    const there = saved ? 50 + 80 * (1 - flown) : 30;
    const landed = span(t, there, there + 470);
    const k = easeOut(span(t, 0, 130)) * (saved ? 1 : 0.5);
    const back = easeBoth(span(t, 400, PLAY));
    const [across, low, hand] = SAVE[zone];
    shift = mix(mix((hole[0] - 50) / 50 * 0.12 * seen, across, k), 0, back);
    down = mix(mix(0.3, low, k), 0.3, back);
    if (hand && back < 0.98) reach = [hole[0] + (saved ? 0 : -Math.sign(hole[0] - 50) * 4), hole[1] + (saved ? 1 : 8), k * (1 - back)];
    if (t < there) front = <MovingPuck from={along(tee, hole, flown)} to={hole} k={t / there} r={2.1} />;
    else if (!saved) {
      inNet = <g opacity={1 - span(t, 520, PLAY)}><Puck at={[hole[0], mix(hole[1], MOUTH.yBot - 2.2, easeBoth(landed) ** 2)]} r={2.1} /></g>;
      give = netGive(landed);
    } else front = (
      <g opacity={1 - span(t, 440, 600)}>
        {zone === 0 ? <Puck at={hole} r={2.1} />
          : <MovingPuck from={hole} to={[hole[0] + (hole[0] > 50 ? 20 : hole[0] < 50 ? -20 : 9), 66]} k={easeOut(landed)} r={2.2} />}
      </g>
    );
  }
  const saves = marks.filter(Boolean).length;
  const left = TOTAL - marks.length;

  return (
    <div className="w-full max-w-xl mx-auto fade-up">
      <EventHeader
        event="Save streak"
        buff={!!strategy}
        readout={`${saves}`}
        unit={`of ${TOTAL}`}
        tone={result?.saves === TOTAL ? GOLD : '#fff'}
        note={phase === 'idle' ? 'Ten of the best, one at a time' : left ? `${left} shooter${left === 1 ? '' : 's'} left` : 'That was the last one'}
      />

      <div className="mt-4">
        <Stage
          keys={ZONE_KEY_HINT}
          hud={
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.1em] text-[#8c96a8]">Shooters</span>
              <span className="flex gap-1">
                {Array.from({ length: TOTAL }, (_, i) => (
                  <span key={i} className={`w-1.5 h-4 rounded-full ${i < marks.length ? (marks[i] ? 'bg-[#22E748]' : 'bg-[#ef4444]') : 'bg-[rgba(255,255,255,0.12)]'}`} />
                ))}
              </span>
            </div>
          }
          verdict={
            <Verdict
              after={PLAY}
              show={!!result}
              won={result?.ovrBoost > 0}
              word={result?.saves === TOTAL ? 'PERFECT' : result?.ovrBoost ? 'STOOD TALL' : 'LONG NIGHT'}
              detail={result?.msg}
            />
          }
          caption={
            result ? null
              : phase === 'idle' ? 'They come down one at a time. Get to the amber ring before the puck does.'
                : saved ? 'Turned that one aside.'
                  : phase === 'beaten' ? 'That one beat you.'
                    : 'Here comes the next one.'
          }
        >
          <Surface view={MOUTH_FAR_VIEW}>
            <AllStarIce hit={give ? [...hole, give] : null}>
              {inNet}
              <Goalie shift={shift} down={down} reach={reach} beaten={phase === 'beaten' && t > 250 && t < 560}
                      wears={WEARS} crest={<Star size={0.85} fill="#fde68a" stroke="#7c2d12" strokeWidth="0.5" />} />
            </AllStarIce>

            {MOUTH_ZONES.map(z => {
              const on = z.id === zone && (phase === 'shot' || (ended && t > 50));
              return (
                <circle key={z.id} cx={z.x} cy={z.y} fill="none"
                        r={on && !ended ? mix(8.6, 5.4, span(t, 0, reactTime)) : 6.4}
                        stroke={on ? (ended ? (saved ? '#22E748' : '#ef4444') : '#fbbf24') : 'rgba(255,255,255,0.14)'}
                        strokeWidth={on ? 1.2 : 0.6} strokeDasharray={on ? undefined : '2.2 2.4'}
                        opacity={on && ended ? 1 - 0.86 * span(t, 380, 620) : 1} />
              );
            })}

            {him && (
              <>
                <Stick from={[him[0] + 2.4, him[1] - 2]} to={blade} tone={OPP_STICK} />
                <Marker at={him} kind="opp" label={WHO[Math.min(TOTAL - 1, ended ? marks.length - 1 : marks.length)]} r="4.4" />
              </>
            )}
            {front}

            {phase === 'shot' && (
              <circle cx={hole[0]} cy={hole[1]} r="9.5" fill="transparent" className="cursor-pointer" onPointerDown={() => handleSave(zone)} />
            )}
          </Surface>
        </Stage>
      </div>

      <button
        type="button"
        onClick={() => to({ phase: 'skate', ...nextShooter() })}
        disabled={phase !== 'idle'}
        className={`mt-4 w-full btn-primary py-4 rounded-xl text-base sm:text-lg sports-font tracking-[0.18em] ${phase === 'idle' ? 'cursor-pointer' : 'invisible'}`}
      >
        IN THE NET
      </button>
    </div>
  );
}
