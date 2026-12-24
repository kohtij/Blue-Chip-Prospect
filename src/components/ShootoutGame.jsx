import { useCallback, useEffect, useRef, useState } from 'react';
import { lerpDifficulty } from '../utils/stakes';
import { getActiveStat } from '../utils/gameHelpers';
import { momentEdge } from '../data/archetypes';
import { Marker, MovingPuck, NetMouth, Goalie, Puck, Stick, Surface } from './rink/Ice';
import { MOUTH, MOUTH_VIEW, MOUTH_ZONES } from './rink/geometry';
import { Stage, Hud, Clock, Verdict } from './minigame/Shell';
import Press from './minigame/Press';
import { useZoneKeys, ZONE_KEY_HINT } from '../utils/a11y';
import { PLAY_MS, along, easeBoth, easeOut, mix, netGive, span, usePlay } from '../utils/play';

// The shootout, from the shooter's end.
//
// You are looking at a goal mouth with a goalie in it, and the read is the
// real one. A goalie down in the butterfly seals the ice and opens the top
// corners. A goalie standing tall covers high and leaves the five hole. A
// goalie who has pushed across to his glove side cannot get back to the
// blocker side in time. So you watch his feet and his depth, pick the hole he
// has actually given you, and shoot before the clock kills the attempt.
//
// Shooting widens the margin for error on that read; it does not tell you the
// answer. The stakes decide how fast he moves and how long you have.

// clubs is what the two sides wear (utils/kits): the goalie in the net is theirs.
export default function ShootoutGame({ player, onComplete, difficulty = 0, clubs = null }) {
  const shooting = getActiveStat(player, 'shooting') + momentEdge(player, 'shootout');

  // Which hand he catches with. Most goalies catch left, which puts the glove
  // on the shooter's right; the drawing below has it on the left, so a left
  // catcher is drawn mirrored. The logic is in his terms (glove, blocker) and
  // doesn't change.
  const [catches] = useState(() => (Math.random() < 0.85 ? 'L' : 'R'));
  const mirror = catches === 'L';
  const zones = MOUTH_ZONES.map(z => (mirror ? { ...z, x: 100 - z.x } : z));

  // How long the attempt lasts, and how quickly he works across the mouth.
  const shotClock = Math.round(lerpDifficulty(5600, 3400, difficulty));
  const slide = lerpDifficulty(2400, 1500, difficulty);   // ms for a full crossing
  const cycle = lerpDifficulty(1500, 950, difficulty);   // ms up-and-down cycle

  // A better shooter can beat a goalie who is only fractionally out of position.
  const edge = Math.max(0.16, 0.52 - shooting * 0.0022);

  const [status, setStatus] = useState('live');
  const [shot, setShot] = useState(null);
  // His slide and the clock, off one count that stops on the shot.
  const count = usePlay('coming in', shotClock, true);
  const t = shot ? shot.at : count;
  const doneRef = useRef(false);

  const shift = Math.sin((t / slide) * Math.PI * 2) * 0.95;
  const bend = Math.sin((t / cycle) * Math.PI * 2 + 1.1);
  const down = bend > 0.15;
  // How far down he looks: half way at the instant it counts.
  const stance = span(bend, 0, 0.3);

  // Which holes he has given up, this instant. The glove side is stage left, so
  // pushing to his right opens it.
  const isOpen = useCallback((id, sh, dn) => {
    switch (id) {
      case 0: return dn || sh > edge;            // top glove
      case 1: return dn || sh < -edge;           // top blocker
      case 2: return !dn;                        // five hole
      case 3: return sh > edge + 0.18;           // low glove
      case 4: return sh < -(edge + 0.18);        // low blocker
      default: return false;
    }
  }, [edge]);

  const finish = useCallback((win, delay = 1600 + PLAY_MS) => {
    if (doneRef.current) return;
    doneRef.current = true;
    setStatus(win ? 'scored' : 'stopped');
    setTimeout(() => onComplete(win), delay);
  }, [onComplete]);

  const finishRef = useRef(finish);
  useEffect(() => { finishRef.current = finish; });
  useEffect(() => {
    if (status !== 'live') return;
    const out = setTimeout(() => finishRef.current(false), shotClock);
    return () => clearTimeout(out);
  }, [status, shotClock]);

  // He skates in on him, handling the puck.
  const meY = MOUTH.yBot + mix(20, 11, easeOut(span(t, 0, 900))) - 1.5 * span(t, 900, shotClock);
  const blade = [50 + Math.sin(t / 150) * 2.4, meY - 6.6];

  const shoot = (zone) => {
    if (doneRef.current) return;
    const open = isOpen(zone.id, shift, down);
    setShot({ at: t, zone, open, shift, down, stance, from: blade });
    finish(open);
  };

  // The keys follow the net as drawn (7 is top left), so a mirrored goalie
  // swaps his glove and blocker keys.
  const SWAP = { 0: 1, 1: 0, 3: 4, 4: 3 };
  useZoneKeys(status === 'live', (id) => shoot(zones[mirror ? (SWAP[id] ?? id) : id]));

  // What happened, said the way a person would say it.
  //
  // The old lines were "he had given it to you" and "he had that covered",
  // which reads like a write-up of the game rather than the game, and told you
  // nothing about the read you had just got right or wrong. These say what he
  // did and what you did with it.
  const callIt = () => {
    if (!shot) return 'You sat on it too long and he poked it off your stick.';
    const { zone, open, down, shift } = shot;
    const across = Math.abs(shift) > edge;
    const glove = zone.id === 0 || zone.id === 3;
    const toHisSide = (shift > 0) === glove;   // he had pushed the way you shot

    if (open) {
      if (zone.id === 2) return 'He stayed tall, and you put it through his feet.';
      if (down && zone.id <= 1) return 'He dropped early and you went upstairs on him.';
      if (across && !toHisSide) return 'He slid across, you waited, and went back the other way.';
      if (down) return 'He was flat on the ice and that corner was wide open.';
      return `${zone.label.toLowerCase()}, and he never got a piece of it.`;
    }
    if (zone.id === 2 && down) return 'He was already down. The five hole shut before you shot.';
    if (across && toHisSide) return 'You shot into the side he had already taken away.';
    if (!down && zone.id <= 1) return `He was standing tall. That's his ${glove ? 'glove' : 'blocker'}, all day.`;
    return `He had the ${zone.label.toLowerCase()} covered and swallowed it.`;
  };

  const msLeft = shotClock - t;

  // THE SHOT, PLAYED OUT. It leaves the stick on the press and is there at
  // THERE. The goalie carries on from where he was caught: far enough to get a
  // piece of it, or not.
  const THERE = 300;
  const p = usePlay(status !== 'live' && 'shot');
  // The goalie is drawn the way a left-side glove reads, and flipped for one
  // on the right, so his half of this is in his own frame.
  const his = (x) => (mirror ? 100 - x : x);
  const zone = shot?.zone;
  const high = !!zone && zone.id <= 1;
  const go = easeOut(span(p, 40, THERE + 20));
  let drawShift = shift; let drawDown = stance; let reach = null;
  if (shot) {
    const side = his(zone.x) < 45 ? -1 : his(zone.x) > 55 ? 1 : 0;
    const late = zone.id === 2 ? 0 : side * 0.3;
    drawShift = mix(shot.shift, shot.open ? shot.shift + side * 0.22 : (side ? late : shot.shift * 0.4), go);
    // Beaten through the feet, he shuts them a moment after it's gone by.
    drawDown = high ? mix(shot.stance, Number(shot.down), go) : mix(shot.stance, 1, shot.open ? easeBoth(span(p, 190, 460)) : go);
    // A hand that's beaten gets there under it.
    if (high) reach = shot.open ? [his(zone.x) - side * 4, zone.y + 13, go * 0.85] : [his(zone.x), zone.y + 1, go];
  } else if (status !== 'live') drawDown = mix(stance, 1, easeOut(span(p, 0, 200)));

  const landed = span(p, THERE, PLAY_MS);
  let puck = null;
  if (shot && p < THERE) puck = <MovingPuck from={shot.from} to={[zone.x, zone.y]} k={span(p, 0, THERE)} r={mix(2.5, 2.1, span(p, 0, THERE))} />;
  else if (shot?.open) puck = <Puck at={[zone.x, mix(zone.y, MOUTH.yBot - 2.2, easeBoth(landed) ** 2)]} r={2.1} />;
  else if (shot && zone.id === 0) puck = <Puck at={[zone.x, zone.y]} r={2.1} />; // held in the glove
  else if (shot) puck = <Puck at={along([zone.x, zone.y], [zone.x + (zone.x > 50 ? 13 : zone.x < 50 ? -13 : 9), MOUTH.yBot + 7], easeOut(landed))} r={2.2} />;
  else if (status !== 'live') puck = <MovingPuck from={blade} to={[74, MOUTH.yBot + 9]} k={easeOut(span(p, 60, 420))} r={2.2} />;
  // A puck that's in is behind him; anything else is in front.
  const inNet = !!shot?.open && p > THERE - 50;
  const called = !!shot && p >= THERE;
  // The follow-through, up and toward where it went.
  const swing = shot ? easeOut(span(p, 0, 140)) : 0;
  const stickTo = along(shot ? shot.from : blade, [50 + (zone ? (zone.x - 50) * 0.16 : 0) + 3, meY - 9.5], swing);

  return (
    <Stage
      keys={ZONE_KEY_HINT}
      hud={
        <Hud
          left={<span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.16em] text-[#8c96a8]">
            {`He catches ${catches === 'L' ? 'left' : 'right'}, glove on your ${catches === 'L' ? 'right' : 'left'}`}
          </span>}
          right={<Clock msLeft={msLeft} msTotal={shotClock} />}
        />
      }
      verdict={
        <Verdict
          show={status !== 'live'}
          won={status === 'scored'}
          word={status === 'scored' ? 'GOAL' : 'NO GOAL'}
          detail={callIt()}
          after={PLAY_MS}
        />
      }
      caption={
        status === 'live'
          ? 'Watch his feet. When he drops, the top corners open up. When he stays tall, the five hole is there. Shoot before the clock kills it.'
          : null
      }
    >
      <Surface view={MOUTH_VIEW}>
        <NetMouth hit={shot?.open ? [zone.x, zone.y, netGive(landed)] : null}>
          {inNet && puck}
          <g transform={mirror ? 'matrix(-1 0 0 1 100 0)' : undefined}>
            <Goalie shift={drawShift} down={drawDown} reach={reach} wears={clubs?.theirs} mirrored={mirror} />
          </g>
        </NetMouth>

        {/* The five holes, marked the way a target sheet marks them: always
            visible, never coloured in. Which one is open is the goalie's
            problem to give away, not something the ice announces. */}
        {zones.map(z => {
          const hit = zone?.id === z.id;
          const stroke = hit && called
            ? (shot.open ? '#22E748' : '#ef4444')
            : hit ? 'rgba(255,255,255,0.7)' : 'rgba(255,255,255,0.3)';
          return (
            <g key={z.id}>
              <circle
                cx={z.x} cy={z.y} r="6.4"
                fill={hit && called ? (shot.open ? 'rgba(34,231,72,0.18)' : 'rgba(239,68,68,0.18)') : 'transparent'}
                stroke={stroke} strokeWidth={hit ? 1.5 : 0.7}
                strokeDasharray={hit ? undefined : '2.2 2.4'}
              />
              <line x1={z.x - 2.2} y1={z.y} x2={z.x + 2.2} y2={z.y} stroke={stroke} strokeWidth="0.7" />
              <line x1={z.x} y1={z.y - 2.2} x2={z.x} y2={z.y + 2.2} stroke={stroke} strokeWidth="0.7" />
            </g>
          );
        })}

        {/* The shooter, coming in, labelled the way he is everywhere else in the
            game rather than left as an anonymous dot. */}
        <Stick from={[52.4, meY - 1.5]} to={stickTo} />
        {!shot && status === 'live' && <Puck at={blade} r={2.2} />}
        {!inNet && puck}
        <Marker at={[50, meY]} label="YOU" r={4.3} />

        {/* Hit areas, over everything, so a tap lands on the hole and not the mesh. */}
        {status === 'live' && zones.map(z => (
          <Press as="circle"
            key={`hit-${z.id}`} cx={z.x} cy={z.y} r="9.5"
            fill="transparent" className="cursor-pointer"
            onPress={() => shoot(z)}
          >
            <title>{z.label}</title>
          </Press>
        ))}
      </Surface>

    </Stage>
  );
}
