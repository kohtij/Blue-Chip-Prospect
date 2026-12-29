import { useCallback, useRef, useState } from 'react';
import { useEffect } from '../utils/still';
import { lerpDifficulty, MIN_REACTION_MS } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { NetMouth, Goalie, Marker, Puck, MovingPuck, Stick, Surface } from './rink/Ice';
import { MOUTH, MOUTH_FAR_VIEW, MOUTH_ZONES } from './rink/geometry';
import { Stage, Hud, Pips, Verdict } from './minigame/Shell';
import { SAVES } from './minigame/how';
import { along, calm, easeBoth, easeOut, mix, netGive, span, useNow } from '../utils/play';
import { useZoneKeys } from '../utils/a11y';

// Rapid fire in the crease.
//
// You are in your own goal mouth and they are teeing up from the slot. The puck
// comes to a man, he draws back and shoots at one of the five holes, and you
// have to get to it. Five saves and the barrage is over; three past you and it
// isn't. Six on five (`six`, one of its situations in data/minigames) is the
// same with six men, a clock running down, and a lead: as many past you as
// you're up by, and it's tied.

const NEEDED = 5;
const ALLOWED = 3;
// How long the last save or goal takes to play out.
const PLAY = 750;
// How much of a shot's time goes on the pass to him and his wind-up.
const WIND = 0.39;

// The men, outside the crease.
const THREE = [[18, 73], [50, 74.5], [82, 73]];
const SIX = [[7, 69], [23.5, 74], [41, 75.5], [59, 75.5], [76.5, 74], [93, 69]];

// What he does for each hole, in the order of MOUTH_ZONES: how far across, how
// far down, and whether a hand goes for it.
const SAVE = [[-0.1, 0.5, 1], [0.1, 0.5, 1], [0, 1, 0], [-0.24, 1, 0], [0.24, 1, 0]];
const READY = [0, 0.3, 0];

// Where he is now. Each move starts from wherever the last one had got to.
function stance(move, now) {
  if (!move) return READY;
  const t = now - move.at;
  return SAVE[move.zone].map((v, i) => mix(mix(move.from[i], v, easeOut(span(t, 0, 130)) * move.reach), READY[i], easeBoth(span(t, 360, 660))));
}

export default function CreaseGame({ player, onComplete, difficulty = 0, six = null, clubs = null }) {
  const needed = six?.saves ?? NEEDED;
  const allowed = six?.lead ?? ALLOWED;
  const iq = getActiveStat(player, 'hockeyIQ') + momentEdge(player, 'crease');
  const physicality = getActiveStat(player, 'physicality') + momentEdge(player, 'crease');

  // Both slide with the stakes, and a puck is always on screen long enough to
  // be reachable by a person.
  const pace = lerpDifficulty(1.0, 0.7, difficulty);
  const gap = Math.max(420, (700 + iq * 4) * pace);
  const life = Math.max(MIN_REACTION_MS + 150, (790 + physicality * 2.6) * pace);

  // Every puck in play: which hole, who's shooting, who passed it to him, when,
  // and, once it's settled, how (out) and when (hit).
  const [shots, setShots] = useState([]);
  const [move, setMove] = useState(null);     // the goalie's last move
  const [saves, setSaves] = useState(0);
  const [beaten, setBeaten] = useState(0);
  const [status, setStatus] = useState('live');
  const [flash, setFlash] = useState(null);   // the last thing that happened
  const [held, setHeld] = useState(() => performance.now());   // the last save, or the start
  const now = useNow();

  const men = six ? SIX : THREE;
  const doneRef = useRef(false);
  const timersRef = useRef(new Set());
  const shotsRef = useRef(shots);
  const manRef = useRef(1);
  const put = useCallback((next) => { shotsRef.current = next; setShots(next); }, []);

  const finish = useCallback((win) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'held' : 'beaten');
    timersRef.current.forEach(clearTimeout);
    timersRef.current.clear();
    setTimeout(() => onComplete(win), 1500 + PLAY);
  }, [onComplete]);

  // A puck stopped or in. It plays out, then it's gone.
  const settle = useCallback((shot, out) => {
    const at = performance.now();
    put(shotsRef.current.map(s => (s.id === shot.id ? { ...s, out, hit: at } : s)));
    // Beaten, he gets most of the way there, late.
    setMove(m => ({ zone: shot.zone.id, at, reach: out === 'save' ? 1 : 0.55, from: stance(m, at) }));
    setFlash({ kind: out, label: shot.zone.label });
    if (out === 'save') { setSaves(v => v + 1); setHeld(at); } else setBeaten(b => b + 1);
    const timers = timersRef.current;
    const gone = setTimeout(() => { timers.delete(gone); put(shotsRef.current.filter(s => s.id !== shot.id)); }, 700);
    timers.add(gone);
  }, [put]);

  useEffect(() => {
    if (status !== 'live') return undefined;
    if (saves >= needed) { finish(true); return undefined; }
    if (beaten >= allowed) { finish(false); return undefined; }

    const timers = timersRef.current;
    const spawn = setInterval(() => {
      if (doneRef.current) return;
      const free = MOUTH_ZONES.filter(z => !shotsRef.current.some(s => s.zone.id === z.id));
      const was = manRef.current;
      const man = (was + 1 + Math.floor(Math.random() * (men.length - 1))) % men.length;
      manRef.current = man;
      const shot = { id: Math.random().toString(36).slice(2), zone: free[Math.floor(Math.random() * free.length)], man, was, born: performance.now(), out: null };
      put([...shotsRef.current, shot]);

      const kill = setTimeout(() => {
        timers.delete(kill);
        if (!doneRef.current && shotsRef.current.some(s => s.id === shot.id && !s.out)) settle(shot, 'goal');
      }, life);
      timers.add(kill);
    }, gap);

    // Only the spawning stops when a save or a goal re-runs this. A puck
    // already in the air keeps its own clock: clearing those here gave every
    // puck on screen a fresh life after each save, so a miss took far too long
    // to count as a goal.
    return () => clearInterval(spawn);
  }, [status, saves, beaten, needed, allowed, gap, life, men, finish, settle, put]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => { timers.forEach(clearTimeout); timers.clear(); };
  }, []);

  const save = (shot) => {
    if (!doneRef.current && shotsRef.current.some(s => s.id === shot.id && !s.out)) settle(shot, 'save');
  };

  useZoneKeys(status === 'live', (id) => {
    const target = shots.find(x => x.zone.id === id && !x.out);
    if (target) save(target);
  });

  // --- the drawing ---------------------------------------------------------
  const over = status !== 'live';
  const still = calm();
  const since = (at) => (still ? PLAY : Math.max(0, now - at));
  const [shift, down, reach] = stance(move, still && move ? move.at + 200 : now);
  const aim = move && MOUTH_ZONES[move.zone];
  const short = move && move.reach < 1;
  const at = men.map((m, i) => [m[0] + (still ? 0 : Math.sin(now / 420 + i * 2) * 0.8), m[1]]);
  const blades = at.map(m => [m[0] + 3.4, m[1] - 5.6]);
  const front = []; const inNet = [];
  let hit = null;
  // Once it's over the pucks still in the air don't count, so they're not shown.
  shots.filter(s => s.out || !over).forEach(s => {
    const a = Math.max(0, now - s.born) / life;
    const m = at[s.man]; const rest = blades[s.man]; const hole = [s.zone.x, s.zone.y];
    // It comes to him from the last man, he draws back, and it's away.
    blades[s.man] = a < WIND ? along(rest, [m[0] + 8, m[1] - 1], easeBoth(span(a, 0.15, 0.3)) * (1 - span(a, 0.33, WIND)))
      : along(rest, [m[0] + (hole[0] - m[0]) * 0.12, m[1] - 7.5], easeOut(span(a, WIND, WIND + 0.11)));
    if (!s.out) {
      const from = at[s.was];
      front.push(a < 0.14 ? <MovingPuck key={s.id} from={[from[0] + 2, from[1] - 5]} to={rest} k={a / 0.14} r={2.1} />
        : <MovingPuck key={s.id} from={rest} to={hole} k={span(a, WIND, 1) * 0.94} r={2.2} />);
      return;
    }
    const e = since(s.hit);
    const k = span((s.hit - s.born) / life, WIND, 1) * 0.94;
    const there = s.out === 'goal' ? 40 : 60 + 90 * (1 - k);
    const landed = span(e, there, there + 480);
    if (e < there) front.push(<MovingPuck key={s.id} from={along(rest, hole, k)} to={hole} k={e / there} r={2.1} />);
    else if (s.out === 'goal') {
      inNet.push(<Puck key={s.id} at={[hole[0], mix(hole[1], MOUTH.yBot - 2.2, easeBoth(landed) ** 2)]} r={2.1} />);
      hit = [hole[0], hole[1], netGive(landed)];
    } else front.push(
      // Held in the glove, or off him and away.
      <g key={s.id} opacity={1 - span(e, 500, 680)}>
        {s.zone.id === 0 ? <Puck at={hole} r={2.1} />
          : <MovingPuck from={hole} to={[hole[0] + (hole[0] > 50 ? 20 : hole[0] < 50 ? -20 : 9), MOUTH.yBot + 11]} k={easeOut(landed)} r={2.2} />}
      </g>
    );
  });
  // Six on five has the clock. Each save is a share of what's left of the game,
  // and it stops when the game's settled.
  const run = Math.max(0, (over ? move.at : now) - held);
  const share = (six?.clock ?? 0) / needed;
  const clock = Math.max(0, Math.ceil(share * (needed - saves - (over && status === 'held' ? 0 : 1 - Math.exp(-run / 2500)))));

  return (
    <Stage
      how={SAVES}
      hud={
        <Hud
          left={<Pips label="Saves" filled={saves} total={needed} />}
          right={<>
            {six && <span className="hi-say">
              {Math.floor(clock / 60)}:{String(clock % 60).padStart(2, '0')}
            </span>}
            {six ? <Pips label="Up by" filled={allowed - beaten} total={allowed} />
              : <Pips label="Past you" filled={beaten} total={allowed} tone="bad" />}
          </>}
        />
      }
      verdict={
        <Verdict
          after={PLAY}
          show={over}
          won={status === 'held'}
          word={status === 'held' ? 'HELD THE FORT' : 'BEATEN'}
          detail={status === 'held'
            ? six ? `${needed} saves, and the lead held` : `${needed} saves on the barrage`
            : `${six ? 'they tied it' : 'three past you'}, the last one ${flash?.label?.toLowerCase() || 'in tight'}`}
        />
      }
      caption={
        over ? null
          : flash
            ? flash.kind === 'save'
              ? `Turned that one aside, ${flash.label.toLowerCase()}.`
              : `That one found the ${flash.label.toLowerCase()}.`
            : 'They\'re teeing up.'
      }
    >
      <Surface view={MOUTH_FAR_VIEW}>
        <NetMouth hit={hit} depth={80}>
          {inNet}
          <Goalie shift={shift} down={down} wears={clubs?.mine}
                  reach={reach > 0.02 ? [aim.x - (short ? Math.sign(aim.x - 50) * 4 : 0), aim.y + (short ? 8 : 1), reach] : null} />
        </NetMouth>

        {/* The holes, marked faintly, and an amber ring on one with a shot
            coming, closing as the puck gets there. */}
        {MOUTH_ZONES.map(z => {
          const s = shots.find(x => x.zone.id === z.id && (x.out || !over));
          const e = s?.out ? since(s.hit) : 0;
          const called = !!s?.out && e > 60;
          return (
            <circle key={z.id} cx={z.x} cy={z.y} fill="none"
                    r={s && !s.out ? mix(8.6, 5.4, span(now - s.born, 0, life)) : 6.4}
                    stroke={called ? (s.out === 'save' ? '#0B8A43' : '#C2122B') : s ? '#D97900' : '#8397A9'}
                    strokeWidth={s ? 1.2 : 0.6} strokeDasharray={s ? undefined : '2.2 2.4'} opacity={called ? 1 - span(e, 420, 700) : 1} />
          );
        })}

        {at.map((m, i) => (
          <g key={i}>
            <Stick from={[m[0] + 2.4, m[1] - 2]} to={blades[i]} />
            <Marker at={m} kind="opp" label="F" r={six ? 3.7 : 4.2} />
          </g>
        ))}
        {front}

        {MOUTH_ZONES.map(z => <text key={`k${z.id}`} className="hi-zone letter" x={z.x} y={z.y + 1.6} textAnchor="middle" fontSize="4.4" fontWeight="900" fill="#14120E" stroke="#F5F9FC" strokeWidth="1.1" paintOrder="stroke">{'QESAD'[z.id]}</text>)}
        {/* Hit areas, over everything, so a tap lands on the shot. */}
        {!over && shots.filter(s => !s.out).map(s => (
          <circle key={s.id} cx={s.zone.x} cy={s.zone.y} r="9.5" fill="transparent"
                  className="cursor-pointer" onPointerDown={() => save(s)} />
        ))}
      </Surface>
    </Stage>
  );
}
