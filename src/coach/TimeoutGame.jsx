import { useEffect, useState } from 'react';
import { Burst, Marker, MovingPuck, OPP_STICK, Puck, Stick, Surface, ZoneSheet } from '../components/rink/Ice';
import { ZONE_VIEW, wavePath } from '../components/rink/geometry';
import { Clock, Hud, Stage, Verdict } from '../components/minigame/Shell';
import { useGameKeys } from '../utils/a11y';
import { decisionMs, useCountdown } from '../utils/decisionClock';
import { along, calm, easeBoth, easeOut, netGive, span, toward, useNow } from '../utils/play';

// The timeout.
//
// Their coverage on the ice, cheating one way, and your three options out
// there with it. One of them has been left alone. Three plays on three
// whiteboards, and the one that finds him scores.

const SPOTS = {
  far: { label: 'The far flank', at: [64, 66], man: 'W' },
  slot: { label: 'The slot', at: [72, 39], man: 'F' },
  point: { label: 'The point', at: [40, 22], man: 'D' }
};
const PLAYS = Object.keys(SPOTS);
// Where their five stand, on two of your three. The last is their goalie.
const COVER = {
  far: [[64, 18], [74, 32], [76, 46], [46, 30], [86, 39]],
  slot: [[60, 16], [66.5, 58], [44, 30], [44, 50], [86, 39]],
  point: [[66, 18], [67, 58], [78.6, 35], [56, 40], [86, 39]]
};
const CARRIER = [52, 52];
const BLADE = [56.6, 53.4];
const PLAY = 1350;    // from the call to the word
const SHOT = 560;     // when it leaves the shooter

const shuffled = (xs) => {
  const list = [...xs];
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
};
// A point d from him toward the net.
const atNet = (p, d) => toward(p, [91, 38], d);
// Which of their four skaters is closest to a spot.
const closest = (men, at) => men.slice(0, 4).map((p, i) => [Math.hypot(p[0] - at[0], p[1] - at[1]), i]).sort((a, b) => a[0] - b[0])[0][1];

/** One play drawn up: the pass in blue, the shot in black. */
function Whiteboard({ spot }) {
  const { at } = SPOTS[spot];
  const end = toward(at, CARRIER, 4);
  const from = toward(at, [89, 39], 4);
  return (
    <svg viewBox="26 2 72 74" className="block w-full" aria-hidden="true">
      <rect x="22" y="0" width="80" height="80" fill="#eef1f5" />
      <path d="M 31 0 V 80" stroke="#7aa2e3" strokeWidth="2" />
      <path d="M 90 4 V 74" stroke="#e79a9a" strokeWidth="1" />
      <g fill="none" stroke="#e7a9a9" strokeWidth="0.9"><circle cx="71.7" cy="18.8" r="12" /><circle cx="71.7" cy="59.2" r="12" /></g>
      <path d="M 90 35.5 H 94.6 V 42.5 H 90" fill="none" stroke="#475569" strokeWidth="1.2" />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={`M ${CARRIER[0] + 3} ${CARRIER[1]} Q ${(CARRIER[0] + at[0]) / 2} ${(CARRIER[1] + at[1]) / 2 + 5} ${end[0]} ${end[1]}`} stroke="#1d4ed8" strokeWidth="1.9" strokeDasharray="4 3.4" />
        <path d={wavePath(from, [87.5, 39], null, 1.3, spot === 'slot' ? 4 : 7)} stroke="#111827" strokeWidth="1.7" />
        <path d="M 85.4 36.6 L 88.4 39 L 85.4 41.4" stroke="#111827" strokeWidth="1.7" />
        <circle cx={CARRIER[0]} cy={CARRIER[1]} r="3.6" stroke="#1d4ed8" strokeWidth="1.9" />
        <circle cx={at[0]} cy={at[1]} r="3.6" stroke="#1d4ed8" strokeWidth="1.9" fill="rgba(29,78,216,0.16)" />
      </g>
    </svg>
  );
}

export default function TimeoutGame({ onComplete, difficulty }) {
  const [open] = useState(() => PLAYS[Math.floor(Math.random() * PLAYS.length)]);
  const [order] = useState(() => shuffled(PLAYS));
  const [call, setCall] = useState(null);     // the play picked, and when. 'none' is the clock.
  const now = useNow();
  const ms = decisionMs(difficulty, 12000, 8000);
  const pick = call?.spot;
  const won = pick === open;
  const choose = (spot) => { if (!call) setCall({ spot, at: performance.now() }); };
  useEffect(() => {
    if (!call) return undefined;
    const t = setTimeout(() => onComplete(call.spot === open), PLAY + 1500);
    return () => clearTimeout(t);
    // The result is settled by the call. A new onComplete doesn't change it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [call]);
  const left = useCountdown(ms, call ? null : 'board', () => choose('none'));
  const key = (i) => () => choose(order[i]);
  useGameKeys({ a: key(0), b: key(1), c: key(2), '1': key(0), '2': key(1), '3': key(2) }, !call);

  // --- the drawing ---------------------------------------------------------
  const still = calm();
  const t = !call ? 0 : still ? PLAY : Math.max(0, now - call.at);
  const n = still ? 0 : now / 1000;
  const opp = COVER[open].map((p, i) => [p[0] + Math.sin(n * 1.7 + i * 2) * 0.7, p[1] + Math.cos(n * 1.4 + i) * 0.8]);
  const mates = Object.fromEntries(PLAYS.map((k, i) => [k, [SPOTS[k].at[0] + Math.sin(n * 1.5 + i * 3) * 0.6, SPOTS[k].at[1] + Math.cos(n * 1.2 + i * 2) * 0.6]]));
  const blades = Object.fromEntries(PLAYS.map(k => [k, atNet(mates[k], 4.8)]));
  let puck = <Puck at={BLADE} r={1.5} />;
  let poke = null; let burst = null; let give = 0;
  if (call && pick !== 'none') {
    const spot = SPOTS[pick].at;
    const blade = atNet(spot, 5.4);
    mates[pick] = spot; blades[pick] = blade;
    const near = closest(opp, spot);
    if (won) {
      const net = [90.8, pick === 'far' ? 37 : 40.6];
      const inAt = SHOT + 60 + Math.hypot(net[0] - blade[0], net[1] - blade[1]) * 5;
      // Across, off his stick, and in on the side their goalie hasn't got to.
      opp[4] = [86, 39 + (pick === 'point' ? -1.6 : 1.6) * easeOut(span(t, 420, 640))];
      opp[near] = along(opp[near], toward(spot, opp[near], 9), easeBoth(span(t, 260, 700)));
      if (t >= 380) blades[pick] = along(blade, atNet(spot, 2.6), easeOut(span(t, 390, 510)) * (1 - span(t, 520, SHOT)));
      puck = t < SHOT ? <MovingPuck from={BLADE} to={blade} k={span(t, 90, 380)} r={1.5} />
        : t < inAt ? <MovingPuck from={blade} to={net} k={span(t, SHOT, inAt)} r={1.5} />
          : <Puck at={along(net, [93, net[1]], easeOut(span(t, inAt, inAt + 90)))} r={1.5} />;
      give = netGive(span(t, inAt, inAt + 480));
      burst = <Burst at={[92, 39]} k={span(t, inAt, inAt + 520)} size={0.7} />;
    } else {
      // The man on him steps into the lane, and it's off the other way.
      const cut = along(BLADE, blade, 0.74);
      const base = opp[near];
      const stand = toward(cut, base, 4.6);
      const away = [27, cut[1] > 45 ? 60 : 24];
      const k = easeOut(span(t, 60, 330));
      opp[near] = t < 420 ? along(base, stand, k) : along(stand, toward(away, stand, 5), easeBoth(span(t, 420, 1150)));
      poke = [opp[near], t < 420 ? along(toward(opp[near], cut, 3), cut, k) : toward(opp[near], away, 5)];
      puck = t < 420 ? <MovingPuck from={BLADE} to={cut} k={span(t, 90, 330)} r={1.5} /> : <Puck at={toward(opp[near], away, 5.4)} r={1.5} />;
    }
  }

  return (
    <Stage
      hud={<Hud left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">Their coverage</span>}
                right={<Clock msLeft={left} msTotal={ms} urgentAt={3000} />} />}
      caption="Yours are blue, theirs are red. One of your three has been left alone. Pick the play that finds him."
      keys="A, B and C pick a play.">
      <div className="relative">
        <div className="mx-auto w-[86%] sm:w-[80%]">
        <Surface view={ZONE_VIEW}>
          <ZoneSheet give={give} />
          {call && pick !== 'none' && (
            <path d={`M ${BLADE[0]} ${BLADE[1]} L ${SPOTS[pick].at[0]} ${SPOTS[pick].at[1]}`} stroke="rgba(96,165,250,0.45)" strokeWidth="0.8" strokeDasharray="2.4 2" />
          )}
          {call && !won && (
            <circle cx={SPOTS[open].at[0]} cy={SPOTS[open].at[1]} r={6.4 + 3 * (1 - easeOut(span(t, 300, 620)))} opacity={span(t, 300, 560)}
                    fill="rgba(34,231,72,0.1)" stroke="#22E748" strokeWidth="0.9" strokeDasharray="2 1.8" />
          )}
          {poke && <Stick from={poke[0]} to={poke[1]} tone={OPP_STICK} width={0.9} />}
          {opp.map((at, i) => <Marker key={i} at={at} label={i === 4 ? 'G' : 'X'} kind="opp" r={3.4} />)}
          {PLAYS.map(k => (
            <g key={k}>
              <Stick from={toward(mates[k], blades[k], 3)} to={blades[k]} width={0.9} />
              <Marker at={mates[k]} label={SPOTS[k].man} kind="mate" r={3.4} />
            </g>
          ))}
          <Stick from={[CARRIER[0] + 2.4, CARRIER[1] + 1.2]} to={BLADE} width={0.9} />
          <Marker at={CARRIER} label="C" kind="mate" r={3.4} />
          {puck}
          {burst}
        </Surface>
        </div>
        <Verdict show={!!call} won={won} word={won ? 'SCORES' : pick === 'none' ? 'TIME' : 'BROKEN UP'} after={PLAY}
                 detail={won ? 'They left him alone' : `${SPOTS[open].label} was open`} />
      </div>
      <div className="p-3 sm:p-4 grid grid-cols-3 gap-1.5 sm:gap-2.5">
        {order.map((spot, i) => (
          <button key={spot} type="button" onClick={() => choose(spot)} disabled={!!call}
                  className={`min-w-0 flex flex-col rounded-xl border-2 overflow-hidden text-left bg-[#12161f] transition-colors ${
                    !call ? 'border-[rgba(255,255,255,0.3)] hover:border-[#3F6CF5] cursor-pointer'
                      : pick === spot ? (won ? 'border-[#22E748]' : 'border-[#ef4444]') : spot === open ? 'border-[#22E748]/60' : 'border-[rgba(255,255,255,0.1)]'
                  } ${call ? 'cursor-default' : ''}`}>
            <Whiteboard spot={spot} />
            <span className={`block px-2 py-1.5 text-[11px] sm:text-xs font-extrabold leading-snug ${call && pick === spot ? (won ? 'text-[#22E748]' : 'text-[#f87171]') : 'text-slate-200'}`}>
              <span className="opacity-60 mr-1">{'ABC'[i]}</span>{SPOTS[spot].label}
            </span>
          </button>
        ))}
      </div>
    </Stage>
  );
}
