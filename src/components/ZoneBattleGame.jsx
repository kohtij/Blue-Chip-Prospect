import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { SlotSheet, Marker, Puck, Stick, Surface } from './rink/Ice';
import { SLOT, SLOT_VIEW } from './rink/geometry';
import { Stage, Hud, Clock, Verdict } from './minigame/Shell';
import { PLAY_MS, along, easeBoth, easeOut, mix, netGive, span, usePlay } from '../utils/play';
import { isPress, useGameKeys } from '../utils/a11y';

// The net-front battle.
//
// This one was a bar, a box, two emoji arrows and a blue circle with YOU
// written in it. The mechanic is a good one and it survives: the puck is being
// worked around above the crease, and holding the piece of ice underneath it
// while a defenceman tries to move you is most of what a net-front forward does
// for a living.
//
// Drawn properly: the goalie and his net below, three of ours working the puck
// along the top, me boxing out, and a defenceman leaning on me the whole time.
// Hold the lane under the puck and the shot comes for the tip; get shoved off
// it and you lose the position.

const RUN_MS = 10000;
const REACH = 12;   // how wide the piece of ice under me counts as mine

// How far I can slide before somebody gets drawn off the sheet: the
// defenceman leans from either side, so he's the widest thing here.
const LEAN = 8.8;
const ME_MIN = Math.ceil(LEAN + 4.8);
const ME_MAX = 100 - ME_MIN;

// The three working the puck, and the row it's worked along.
const MATES = [20, 50, 80];
const MATE_ROW = 22;
const PUCK_ROW = 32;
const MY_ROW = 57;

export default function ZoneBattleGame({ player, onComplete, difficulty = 0 }) {
  const physicality = getActiveStat(player, 'physicality') + momentEdge(player, 'zone_battle');
  const gain = (1.0 + (physicality - 50) * 0.015) * lerpDifficulty(1.0, 0.86, difficulty);

  const [status, setStatus] = useState('live');
  const [puck, setPuck] = useState(50);
  const [me, setMe] = useState(50);
  const [hold, setHold] = useState(0);
  const [msLeft, setMsLeft] = useState(RUN_MS);
  const [lean, setLean] = useState(1);
  const [side, setSide] = useState(-1);        // which side of me he's on, on his way round

  // Every shift is its own shift.
  //
  // The puck is moved by people: somebody carries it to a spot, somebody holds
  // it, somebody snaps it D-to-D across the top, and how fast and how often is
  // rolled fresh at the start of each attempt, so you're tracking a puck and
  // not a metronome.
  const [shiftPlan] = useState(() => ({
    speed: 27 + Math.random() * 19,              // units a second at the ordinary pace
    snapChance: 0.16 + Math.random() * 0.20,     // how often it goes hard across the top
    holdChance: 0.28 + Math.random() * 0.22,     // how often somebody just holds it
    dwellMin: 140 + Math.random() * 160,
    dwellMax: 420 + Math.random() * 420,
    lean: 3.0 + Math.random() * 3.4             // how hard the defenceman pushes
  }));

  // On the balance of all this: a puck moved by people is unpredictable, and
  // modelled against a player with ordinary reactions (tapping no faster than
  // three times a second and needing about a third of a second to register a
  // change of direction), too hard a lean decides the shift before he starts.
  // So the defenceman leans less hard, the D-to-D snap is slower, losing the
  // lane costs less, and the stakes scaling is gentle. Same shift, same
  // unpredictability, winnable. See the note on the hold rate below for the
  // bar's own arithmetic.

  const doneRef = useRef(false);
  const startRef = useRef(null);
  const puckRef = useRef(50);
  const targetRef = useRef(50);
  const speedRef = useRef(30);
  const dwellRef = useRef(0);
  const meRef = useRef(50);
  const holdRef = useRef(0);
  const leanRef = useRef(1);
  const leanFlipRef = useRef(0);
  const sideRef = useRef(-1);

  const finish = useCallback((win, delay = 1600 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'won' : 'lost');
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  useEffect(() => {
    if (status !== 'live') return;
    if (startRef.current === null) startRef.current = Date.now();

    let raf = 0;
    let last = Date.now();

    // Where the puck goes next, and how fast it gets there.
    const pickTarget = (now) => {
      const p = puckRef.current;
      const snap = Math.random() < shiftPlan.snapChance;
      targetRef.current = snap
        // hard across the top, the way a D-to-D goes
        ? (p < 50 ? 66 + Math.random() * 20 : 14 + Math.random() * 20)
        : Math.max(14, Math.min(86, p + (Math.random() * 2 - 1) * 36));
      speedRef.current = snap
        ? shiftPlan.speed * 2.5
        : shiftPlan.speed * (0.65 + Math.random() * 0.85);
      // and sometimes nobody moves it at all for a beat
      if (Math.random() < shiftPlan.holdChance) {
        dwellRef.current = now + shiftPlan.dwellMin
          + Math.random() * (shiftPlan.dwellMax - shiftPlan.dwellMin);
      }
    };

    // A step a frame, each as long as the frame was, so it moves smoothly.
    const step = () => {
      const now = Date.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const left = RUN_MS - (now - startRef.current);
      setMsLeft(left);
      if (left <= 0) { finish(false); return; }

      if (now >= dwellRef.current) {
        const gap = targetRef.current - puckRef.current;
        if (Math.abs(gap) < 1.2) pickTarget(now);
        else puckRef.current += Math.sign(gap) * Math.min(Math.abs(gap), speedRef.current * dt);
      }
      setPuck(puckRef.current);

      // The defenceman leans on you, and changes which way he leans, so holding
      // the spot is work rather than a position you set once and leave.
      if (now >= leanFlipRef.current) {
        leanRef.current = Math.random() < 0.5 ? -1 : 1;
        setLean(leanRef.current);
        leanFlipRef.current = now + 800 + Math.random() * 1700;
      }
      meRef.current = Math.max(ME_MIN, Math.min(ME_MAX,
        meRef.current + leanRef.current * shiftPlan.lean * dt));
      setMe(meRef.current);
      // He goes round behind me to lean from the other side.
      sideRef.current += (-leanRef.current - sideRef.current) * Math.min(1, dt * 9);
      setSide(sideRef.current);

      const inLane = Math.abs(puckRef.current - meRef.current) <= REACH;
      // A puck being moved by people is harder to stay under than one you can
      // predict, so the gain and the bleed are set for that.
      // THE BAR ASKED FOR MORE OF THE SHIFT THAN A PERSON CAN GIVE.
      //
      // A tick is a twentieth of a second. At 1.05 a tick in and 0.84 out, filling this bar meant being
      // under the puck for about 71 per cent of the shift. Simulated against a
      // player with ordinary reactions, seeing the puck 300ms late and tapping
      // three times a second, the best anyone managed was 56 per cent, and it
      // barely moved with his rating: 55 per cent at 45 physicality, 59 at 90.
      // So the shift was decided by how fast the person holding the phone
      // reacts and almost not at all by the player he had built, and a 45
      // physicality forward won one in ten. At 1.35 the bar asks for about 58
      // per cent, which is inside what the mechanic actually allows, and the
      // rating does the deciding again.
      holdRef.current = inLane
        ? holdRef.current + 1.35 * gain * dt * 20
        : Math.max(0, holdRef.current - 0.84 * dt * 20);
      if (holdRef.current >= 100) { holdRef.current = 100; setHold(100); finish(true); return; }
      setHold(holdRef.current);
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);

    return () => cancelAnimationFrame(raf);
  }, [status, gain, finish, shiftPlan]);

  const shove = (dir) => {
    meRef.current = Math.max(ME_MIN, Math.min(ME_MAX, meRef.current + dir * 15));
    setMe(meRef.current);
  };
  const inLane = Math.abs(puck - me) <= REACH;

  // THE SHOT AT THE END. Held, it comes down to my stick and I turn it past the
  // goalie. Shoved off, it goes through where I was and into his pads.
  const t = usePlay(status !== 'live' && status, 900);
  const push = Math.sin(usePlay('push', Infinity) / 95) * 0.5;
  const won = status === 'won';
  const TIP = 210; const THERE = 400;
  const off = status === 'lost' ? lean * 15 * easeOut(span(t, 0, 260)) : 0;
  const mine = [Math.max(6, Math.min(94, me + off)) + (status === 'live' ? push : 0), MY_ROW];
  const his = [mine[0] + side * LEAN, MY_ROW - 3 - 6 * (1 - Math.abs(side))];
  const goalieX = 50 + (puck - 50) * 0.12;
  const far = goalieX > 50 ? -1 : 1;
  const goalie = [goalieX + (won ? -far * 2.4 * easeBoth(span(t, 80, 260)) : 0), SLOT.goalLine - 4];
  // My stick goes for the puck, as far as it reaches.
  const blade = [mine[0] + Math.max(-9, Math.min(9, puck - me)), MY_ROW - 9];
  const NET = [50 + far * 4.6, SLOT.goalLine + 2.8];
  const at = won ? (t < TIP ? along([puck, PUCK_ROW], blade, t / TIP) : along(blade, NET, span(t, TIP, THERE)))
    : status === 'lost' ? along([puck, PUCK_ROW], [goalie[0], goalie[1] - 3.4], span(t, 60, 360))
      : [puck, PUCK_ROW];
  const tail = won && t >= TIP ? along(blade, at, 0.6) : along([puck, PUCK_ROW], at, 0.6);
  const ice = inLane ? '34,231,72' : '245,158,11';

  // The arrow keys (or A and D) work the two sides, one shove a press, the
  // same as a tap on the buttons. Holding a key down doesn't repeat it.
  useGameKeys({ ArrowLeft: () => shove(-1), a: () => shove(-1),
    ArrowRight: () => shove(1), d: () => shove(1) }, status === 'live');

  return (
    <Stage
      keys="Left and right arrows, or A and D, to work for position"
      hud={
        <Hud
          left={
            /* This bar said Position, which reads as where the player is
               standing. It measures how close the tip is: it climbs only while
               you are under the puck, and filling it wins the shift. The label
               says that now. */
            <div className="flex items-center gap-2 min-w-[150px]">
              <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
                Tip
              </span>
              <span className="relative h-1.5 w-20 rounded-full bg-[rgba(255,255,255,0.08)] overflow-hidden">
                <span
                  className={`absolute inset-y-0 left-0 rounded-full ${inLane ? 'bg-[#22E748]' : 'bg-[#F59E0B]'}`}
                  style={{ width: `${hold}%`, transition: 'width 60ms linear' }}
                />
              </span>
              <span className={`text-[9px] sm:text-[10px] font-black number-font tabular-nums ${inLane ? 'text-[#22E748]' : 'text-[#8c96a8]'}`}>
                {Math.round(hold)}%
              </span>
            </div>
          }
          right={status === 'live' ? <Clock msLeft={msLeft} msTotal={RUN_MS} /> : null}
        />
      }
      verdict={
        <Verdict
          after={PLAY_MS}
          show={status !== 'live'}
          won={status === 'won'}
          word={status === 'won' ? 'TIPPED IT HOME' : 'SHOVED OFF IT'}
          detail={status === 'won'
            ? 'held the paint long enough to get a stick on it'
            : 'he moved you off the spot and the puck went through where you were standing'}
        />
      }
      caption={
        status !== 'live' ? null
          : inLane
            ? 'Under it. Hold here and the bar fills.'
            : 'Off the spot. Work back under the puck or the bar drains.'
      }
    >
      <Surface view={SLOT_VIEW}>
        <SlotSheet seams={false} give={won ? netGive(span(t, THERE, THERE + 420)) : 0} />

        {/* The piece of ice I'm holding, green while the puck is above it, and
            the line the puck drops onto it. Outside, the line points at the gap
            I have to close. */}
        {status === 'live' && (
          <g>
            <defs>
              <linearGradient id="my-ice" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor={`rgb(${ice})`} stopOpacity="0.05" />
                <stop offset="1" stopColor={`rgb(${ice})`} stopOpacity="0.26" />
              </linearGradient>
            </defs>
            <rect x={me - REACH} y="38" width={REACH * 2} height="28" rx="4" fill="url(#my-ice)"
                  stroke={`rgba(${ice},0.5)`} strokeWidth="0.7" />
            <line x1={puck} y1={PUCK_ROW + 3.5} x2={puck} y2="66" stroke={`rgba(${ice},0.6)`} strokeWidth="0.8" strokeDasharray="2 2.4" />
            {!inLane && (
              <line x1={puck} y1="43" x2={me + Math.sign(puck - me) * REACH} y2="43" stroke={`rgba(${ice},0.8)`} strokeWidth="0.9" />
            )}
          </g>
        )}

        {/* The three working it along the top, sticks following the puck. */}
        {MATES.map(x => {
          const reach = Math.max(-9, Math.min(9, puck - x));
          const near = Math.abs(puck - x) < 15.5;
          return (
            <g key={x}>
              <Stick from={[x, MATE_ROW + 1]} to={[x + reach * 0.9, near ? PUCK_ROW - 1.5 : MATE_ROW + 7]} width={1.1} />
              <Marker at={[x, MATE_ROW]} kind="mate" label={x === 50 ? 'C' : 'D'} r="4.1" />
            </g>
          );
        })}

        <Marker at={goalie} kind="opp" label="G" r="3.4" />

        {/* The defenceman on my back, his stick across me, and the way he's
            pushing. */}
        <Marker at={his} kind="opp" label="D" r="4.8" />
        <Stick from={[mine[0] + 1.5, MY_ROW - 1]} to={blade} width={1.2} />
        <Marker at={mine} kind="me" label="YOU" r="5.2" />
        <line x1={mix(his[0], mine[0], 0.35)} y1={his[1] + 4.6} x2={mix(his[0], mine[0], 1.1)} y2={MY_ROW + 4.4}
              stroke="rgba(203,213,225,0.9)" strokeWidth="1.2" strokeLinecap="round" />
        {status === 'live' && [0, 3].map(d => (
          <path key={d} d={`M ${mine[0] + lean * (8.2 + d) - lean * 1.6} ${MY_ROW - 2.4} l ${lean * 2.2} 2.4 l ${-lean * 2.2} 2.4`}
                stroke={`rgba(239,68,68,${d ? 0.5 : 0.95})`} strokeWidth="1.2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        ))}

        {/* The puck, worked around above the paint. */}
        {status !== 'live' && t > 0 && t < THERE && (
          <line x1={tail[0]} y1={tail[1]} x2={at[0]} y2={at[1]} stroke="rgba(255,255,255,0.35)" strokeWidth="2.8" strokeLinecap="round" />
        )}
        <Puck at={at} r="2.3" glow={status === 'live' && inLane} />
      </Surface>

      <div className="flex gap-2 p-3 select-none">
        <button
          type="button"
          onPointerDown={() => shove(-1)}
          onKeyDown={e => { if (isPress(e)) shove(-1); }}
          disabled={status !== 'live'}
          className="flex-1 py-4 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#101319] text-slate-200 font-black text-[11px] sm:text-xs uppercase tracking-[0.16em] hover:border-[#3F6CF5]/70 hover:text-white transition-all active:scale-[0.98] cursor-pointer disabled:cursor-default"
        >
          Work left
        </button>
        <button
          type="button"
          onPointerDown={() => shove(1)}
          onKeyDown={e => { if (isPress(e)) shove(1); }}
          disabled={status !== 'live'}
          className="flex-1 py-4 rounded-xl border border-[rgba(255,255,255,0.14)] bg-[#101319] text-slate-200 font-black text-[11px] sm:text-xs uppercase tracking-[0.16em] hover:border-[#3F6CF5]/70 hover:text-white transition-all active:scale-[0.98] cursor-pointer disabled:cursor-default"
        >
          Work right
        </button>
      </div>
    </Stage>
  );
}
