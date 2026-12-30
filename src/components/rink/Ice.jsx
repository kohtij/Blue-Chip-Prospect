// The ice, and everything that gets drawn on it.
//
// The geometry is one module, and a game asks for the view it needs. Every
// surface is built off the real dimensions at a single scale, so it reads as a
// rink rather than a pitch with a box painted on it, and every game and play
// card inherits the same ice colour, the same line weights and the same
// notation.
//
// The notation is the standard drill-book key:
//
//   skate   solid line                    a player moving without the puck
//   carry   solid line with cross ticks   a player moving with the puck
//   pass    dashed line                   the puck leaving a stick
//   shot    wavy line                     the puck going at the net
//
// Players are circles in their club's colours (rink/sides), and the puck is a
// small white disc.

import { useContext } from 'react';
import {
  ICE, RED, BLUE, BOARD, INK,
  W, H, GOAL_LINE, BLUE_LINE, MID, NET_HALF, CREASE_R, CIRCLE_R,
  DOT_X, TOP_DOT, BOT_DOT, MOUTH, SLOT, SLOT_SEAMS, bez, angleAt, wavePath
} from './geometry';
import { along, easeOut, mix } from '../../utils/play';
import { Sides } from './sides';
import { Crest, Front } from './Sweaters';
import Arena from './Arena';
import { Game } from '../minigame/frame';


// Hash marks sit outside the circle, two pairs per circle, 3ft long.
function Hashes({ cx = DOT_X, cy, r = CIRCLE_R }) {
  const g = 3.4;
  const len = 2.8;
  return (
    <g stroke={RED} strokeWidth="0.55">
      {[-1, 1].map(vert =>
        [-1, 1].map(horiz => (
          <line
            key={`h-${vert}-${horiz}`}
            x1={cx + horiz * g} y1={cy + vert * (r + 0.3)}
            x2={cx + horiz * g} y2={cy + vert * (r + 0.3 + len)}
          />
        ))
      )}
    </g>
  );
}

// The L-shaped alignment markings beside a faceoff dot.
function DotMarks({ cx = DOT_X, cy }) {
  const o = 2.6;
  const len = 2.2;
  return (
    <g stroke={RED} strokeWidth="0.5" fill="none">
      {[-1, 1].map(v =>
        [-1, 1].map(h => (
          <path
            key={`m-${v}-${h}`}
            d={`M ${cx + h * o} ${cy + v * o + v * len} L ${cx + h * o} ${cy + v * o} L ${cx + h * o + h * len} ${cy + v * o}`}
          />
        ))
      )}
    </g>
  );
}

export function FaceoffCircle({ cx = DOT_X, cy, r = CIRCLE_R }) {
  // Coerced once here so a caller passing an SVG-style string cannot push
  // string concatenation into the marks below.
  cx = Number(cx); cy = Number(cy); r = Number(r);
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={RED} strokeWidth="0.55" />
      <circle cx={cx} cy={cy} r="1.5" fill={RED} />
      <DotMarks cx={cx} cy={cy} />
      <Hashes cx={cx} cy={cy} r={r} />
    </g>
  );
}

// give is how far the back of it is pushed out by a puck, 1 being a hard shot.
export function Net({ x = GOAL_LINE, cy = MID, half = NET_HALF, depth = 4.2, give = 0 }) {
  return (
    <g>
      <path d={`M ${x} ${cy - half} H ${x + depth} Q ${x + depth + give * 5} ${cy} ${x + depth} ${cy + half} H ${x} Z`}
            fill="#E3EAF0" stroke="#5E6E7E" strokeWidth="1" />
      <line x1={x + depth / 2} y1={cy - half} x2={x + depth / 2} y2={cy + half}
            stroke="#A9B7C4" strokeWidth="0.4" />
      <line x1={x} y1={cy} x2={x + depth} y2={cy}
            stroke="#A9B7C4" strokeWidth="0.4" />
      <line x1={x} y1={cy - half} x2={x} y2={cy + half}
            stroke="rgba(240,70,70,1)" strokeWidth="1.4" />
    </g>
  );
}

// The attacking zone with a strip of neutral ice, cropped the way a whiteboard
// diagram is cropped rather than showing a whole rink at postage-stamp size.
export function ZoneSheet({ give = 0 }) {
  return (
    <g>
      <path
        d={`M 22 0.7 L ${W - 11.5} 0.7 A 11 11 0 0 1 ${W - 0.7} 11.7 L ${W - 0.7} ${H - 11.7}
            A 11 11 0 0 1 ${W - 11.5} ${H - 0.7} L 22 ${H - 0.7} Z`}
        fill={ICE} stroke={BOARD} strokeWidth="1.1"
      />
      <line x1={BLUE_LINE} y1="1.2" x2={BLUE_LINE} y2={H - 1.2} stroke={BLUE} strokeWidth="2.6" />
      <line x1={GOAL_LINE} y1="7" x2={GOAL_LINE} y2={H - 7} stroke={RED} strokeWidth="0.9" />
      <path
        d={`M ${GOAL_LINE} ${MID - CREASE_R} A ${CREASE_R} ${CREASE_R} 0 0 0 ${GOAL_LINE} ${MID + CREASE_R}`}
        fill="rgba(56,120,220,0.2)" stroke={BLUE} strokeWidth="0.6"
      />
      <path
        d={`M ${GOAL_LINE} ${MID - 7} L ${W - 1.5} ${MID - 13} M ${GOAL_LINE} ${MID + 7} L ${W - 1.5} ${MID + 13}`}
        stroke={RED} strokeWidth="0.5" fill="none"
      />
      <Net give={give} />
      {[TOP_DOT, BOT_DOT].map(cy => <FaceoffCircle key={cy} cy={cy} />)}
      {[TOP_DOT, BOT_DOT].map(cy => (
        <circle key={`nz-${cy}`} cx={BLUE_LINE - 4.6} cy={cy} r="1.3" fill={RED} />
      ))}
    </g>
  );
}


// The mesh with a puck in it: every strand is pulled toward where it hit.
function pulledMesh([hx, hy, give]) {
  const { x1, x2, yTop, yBot } = MOUTH;
  let d = '';
  for (let s = -(yBot - yTop); s < x2 - x1; s += 4.2) {
    for (const dir of [1, -1]) {
      for (let y = yTop, i = 0; y <= yBot + 0.1; y += (yBot - yTop) / 12, i++) {
        const x = dir > 0 ? x1 + s + (y - yTop) : x2 - s - (y - yTop);
        const dx = x - hx; const dy = y - hy;
        const pull = give * 0.62 * Math.exp(-(dx * dx + dy * dy) / 150);
        d += `${i ? 'L' : 'M'}${(x - dx * pull).toFixed(1)} ${(y - dy * pull).toFixed(1)}`;
      }
    }
  }
  return d;
}

// hit is a puck in the net: where, and how hard it's pulling the mesh this
// instant (netGive in utils/play). bare leaves the ice behind it to the caller.
export function NetMouth({ children, hit = null, depth = 72, bare = false }) {
  const { x1, x2, yTop, yBot } = MOUTH;
  return (
    <g>
      {/* the ice behind, and the crease paint running out of the mouth */}
      {!bare && <rect x="0" y="0" width="100" height={depth} fill={ICE} />}
      {!bare && <Arena />}
      <path d={`M ${x1 - 7} ${yBot} L ${x1 + 2} ${yBot + 13} L ${x2 - 2} ${yBot + 13} L ${x2 + 7} ${yBot} Z`}
            fill="rgba(56,120,220,0.2)" stroke={BLUE} strokeWidth="0.7" />
      <line x1="0" y1={yBot} x2="100" y2={yBot} stroke={RED} strokeWidth="1.2" />

      {/* the mesh, drawn as a grid clipped to the mouth */}
      <defs>
        <clipPath id="mouthClip">
          <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} />
        </clipPath>
        <pattern id="mesh" width="4.2" height="4.2" patternUnits="userSpaceOnUse">
          <path d="M 0 0 L 4.2 4.2 M 4.2 0 L 0 4.2" stroke="#A9B9C7" strokeWidth="0.45" />
        </pattern>
      </defs>
      <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} fill="rgba(226,235,242,0.9)" />
      {hit?.[2]
        ? <path d={pulledMesh(hit)} fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.45" clipPath="url(#mouthClip)" />
        : <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} fill="url(#mesh)" clipPath="url(#mouthClip)" />}

      {/* posts and crossbar, then whoever is in the mouth: a goalie stands in
          front of his net, so the frame never draws over him */}
      <g stroke="#e8453f" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <line x1={x1} y1={yTop} x2={x1} y2={yBot} />
        <line x1={x2} y1={yTop} x2={x2} y2={yBot} />
        <line x1={x1} y1={yTop} x2={x2} y2={yTop} />
      </g>

      {children}
    </g>
  );
}

// A goalie in the mouth, seen from the shooter.
//
// A goalie down in the butterfly seals the ice and gives up the top corners,
// and a goalie standing tall covers high and leaves the five hole, so the two
// shapes differ the way they do in life: the pads swing out flat along the ice
// and the five hole shuts, or they stand upright with daylight between them.
// That read is what the shootout is built on.
//
// He's drawn the way he's dressed: mask and throat guard, a sweater over the
// chest protector with the sleeves running out to his hands, breezers, and pads
// with their knee rolls and a stripe across the knee. He stands in front of the
// goal, so he's drawn over the frame, never behind it.
//
// `down` is how far into the butterfly he is, 0 to 1, or true for all the way.
// `reach` puts a hand on a puck: [x, y, how far it's got]. `shift` moves him off centre, -1 to 1. His glove is stage left, his blocker
// stage right, and they are drawn differently so you can tell which side he
// has pushed to. `wears` is a real sweater (utils/kits) with its crest, in
// place of the plain blue one, and `crest` is something else to put on the chest.
// `mirrored` is for a caller that has flipped him, so the crest still reads.
const GEAR = { gear: '#e8edf3', shade: '#b9c3d0', line: '#1b2533', sweater: '#34568c', sleeve: '#34568c', stripe: '#e8edf3', pants: '#24324a', pantsLine: '#5d6d88', accent: '#34568c', cage: '#2a3342', skate: '#0f151d' };

export function Goalie({ shift = 0, down = false, reach = null, wears = null, crest = wears?.crests?.length ? <Crest of={wears} at={[0, 0]} size={0.95} /> : null, mirrored = false }) {
  const d = Number(down);
  const cx = 50 + shift * 17;
  const c = wears ? { ...GEAR, line: '#3b4a60', sweater: wears.body, sleeve: wears.arms || wears.body, stripe: wears.trim, accent: wears.mark, pants: wears.pants } : GEAR;
  const ice = MOUTH.yBot;

  // Everything hangs off the hips, since they move least between the two
  // stances.
  const hipY = mix(34, 41, d);
  const shoulderY = mix(21.5, 28.5, d);
  const headY = mix(17.2, 24, d);
  const handY = shoulderY + mix(5.5, 6.5, d);

  // One pad, on the right of the hips; the left is the same shape mirrored.
  // It's drawn lying flat from the knee out to the toe, and stands up by
  // turning on the knee with the toe kept on the ice.
  const kneeY = mix(hipY + 0.6, ice - 4.3, d);
  const turn = Math.asin(Math.min(1, (mix(ice - 0.6, ice - 4.3, d) - kneeY) / mix(20, 22, d))) * 180 / Math.PI;
  const pad = (
    <g transform={`translate(${mix(5.7, 0.8, d)} ${kneeY}) rotate(${turn})`}>
      {/* the skate under the toe */}
      <path d="M 19.8 -3.4 L 21 -3 L 21 2.8 L 19.8 3.2 Z" fill={c.skate} opacity={1 - d} />
      <path d={`M 0 -2.6 Q 0 -4.3 1.8 -4.3 L ${mix(17.6, 18.7, d)} -3.6 Q ${mix(20, 21.8, d)} -3.4 ${mix(20, 22, d)} -0.6
                L ${mix(20, 21.6, d)} 2.6 Q ${mix(19.8, 21.4, d)} 4.1 ${mix(18, 19.6, d)} 4.2 L 1.8 4.2 Q 0 4.2 0 2.6 Z`}
            fill={c.gear} stroke={c.line} strokeWidth="0.5" />
      {/* the outer roll */}
      <path d={`M 0.8 -4.1 L ${mix(17.6, 18.7, d)} -3.4`} fill="none" stroke={c.shade} strokeWidth="1.1" strokeLinecap="round" />
      {/* knee block stripe and the breaks */}
      <rect x={mix(5.8, 3.4, d)} y="-4" width="2.5" height="8" fill={c.accent} />
      {[mix(4, 10.2, d), mix(12.2, 15.7, d)].map((k, i) => (
        <line key={i} x1={k} y1="-3.8" x2={k} y2="3.9" stroke={c.line} strokeWidth="0.4" />
      ))}
    </g>
  );

  // The sweater: broad at the shoulders, falling over the breezers.
  const sw = mix(9.6, 9, d);
  const hem = hipY + 0.5 * d;
  const sweater = `M ${cx - sw} ${shoulderY + 3.2} Q ${cx - sw} ${shoulderY} ${cx - sw + 3.4} ${shoulderY}
    L ${cx + sw - 3.4} ${shoulderY} Q ${cx + sw} ${shoulderY} ${cx + sw} ${shoulderY + 3.2}
    L ${cx + sw - 0.8} ${hem} L ${cx - sw + 0.8} ${hem} Z`;

  // His hands, and the one that goes for the puck.
  const hand = (side) => {
    const rest = [cx + side * mix(12.8, 14, d), handY];
    return reach && Math.sign(reach[0] - cx) === side ? along(rest, reach, reach[2]) : rest;
  };
  const [gx, gy] = hand(-1);
  const [bx, by] = hand(1);

  return (
    <g>
      {/* his shadow on the ice */}
      <ellipse cx={cx} cy={ice + 0.4} rx={mix(12, 24, d)} ry="1.5" fill="rgba(20,40,60,0.22)" />

      {[-1, 1].map(side => (
        <g key={side} transform={`translate(${cx} 0) scale(${side} 1)`}>{pad}</g>
      ))}

      {/* breezers */}
      <path d={`M ${cx - 9.4} ${hipY - 3} L ${cx + 9.4} ${hipY - 3} L ${cx + 10} ${hipY + 3.6}
                Q ${cx + 10} ${hipY + 4.6} ${cx + 8.8} ${hipY + 4.6} L ${cx + 1.2} ${hipY + 4.6} L ${cx} ${hipY + 2.8}
                L ${cx - 1.2} ${hipY + 4.6} L ${cx - 8.8} ${hipY + 4.6} Q ${cx - 10} ${hipY + 4.6} ${cx - 10} ${hipY + 3.6} Z`}
            fill={c.pants} stroke={c.pantsLine} strokeWidth="0.5" />

      {/* sleeves out to the hands, under the sweater's shoulders */}
      <path d={`M ${cx - sw + 1.6} ${shoulderY + 2} L ${gx + 1.2} ${gy + 0.5}`}
            stroke={c.sleeve} strokeWidth="4.4" strokeLinecap="round" />
      <path d={`M ${cx + sw - 1.6} ${shoulderY + 2} L ${bx - 1.2} ${by + 0.8}`}
            stroke={c.sleeve} strokeWidth="4.4" strokeLinecap="round" />
      <path d={sweater} fill={c.sweater} stroke={c.line} strokeWidth="0.5" />
      {/* a real jersey is drawn already, crest and all */}
      {wears?.jersey ? (
        <g transform={mirrored ? `translate(${2 * cx} 0) scale(-1 1)` : undefined}><Front of={wears} cut={sweater} x={cx - sw} y={shoulderY} w={sw * 2} h={hem - shoulderY} chest /></g>
      ) : (
        <>
          {/* the stripe at the hem, and the shoulder yoke */}
          <path d={`M ${cx - sw + 0.6} ${hem - 3.6} L ${cx + sw - 0.6} ${hem - 3.6} L ${cx + sw - 0.7} ${hem - 2.2} L ${cx - sw + 0.7} ${hem - 2.2} Z`}
                fill={c.stripe} />
          <path d={`M ${cx - sw + 2.2} ${shoulderY + 1.6} Q ${cx} ${shoulderY + 3.4} ${cx + sw - 2.2} ${shoulderY + 1.6}`}
                fill="none" stroke={c.stripe} strokeWidth="0.7" />
        </>
      )}

      {crest && <g transform={`translate(${cx} ${shoulderY + 6.3}) scale(${mirrored ? -1 : 1} 1)`}>{crest}</g>}

      {/* Mask: the shell, the cage over the face, and the throat guard. */}
      <path d={`M ${cx - 2.6} ${headY + 4.4} Q ${cx} ${headY + 7.2} ${cx + 2.6} ${headY + 4.4} L ${cx + 2.2} ${headY + 3.6} L ${cx - 2.2} ${headY + 3.6} Z`}
            fill={c.shade} stroke={c.line} strokeWidth="0.4" />
      <ellipse cx={cx} cy={headY} rx="4.2" ry="4.8" fill={c.gear} stroke={c.line} strokeWidth="0.5" />
      <path d={`M ${cx - 3.9} ${headY - 1.6} Q ${cx} ${headY - 3.2} ${cx + 3.9} ${headY - 1.6}`}
            fill="none" stroke={c.accent} strokeWidth="1" />
      <path d={`M ${cx - 3} ${headY - 0.4} L ${cx + 3} ${headY - 0.4} L ${cx + 2.4} ${headY + 3.4} Q ${cx} ${headY + 4.6} ${cx - 2.4} ${headY + 3.4} Z`}
            fill={c.cage} />
      <g stroke={c.shade} strokeWidth="0.35">
        {[-1.6, 0, 1.6].map(dx => (
          <line key={dx} x1={cx + dx} y1={headY - 0.4} x2={cx + dx * 0.85} y2={headY + 4} />
        ))}
        <line x1={cx - 2.8} y1={headY + 1.4} x2={cx + 2.8} y2={headY + 1.4} />
      </g>

      {/* The stick: shaft down from the blocker, the wide paddle, and the blade
          flat on the ice, across the five hole when he's down. */}
      {[{ w: 0.9, col: c.line }, { w: 0, col: c.gear }].map(({ w, col }) => (
        <g key={col} stroke={col} strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d={`M ${bx - 1.4} ${by + 3} L ${cx + mix(8, 7, d)} ${ice - mix(9.5, 9, d)}`} strokeWidth={1.1 + w} />
          <path d={`M ${cx + mix(8, 7, d)} ${ice - mix(9.5, 9, d)} L ${cx + mix(7.4, 6.2, d)} ${ice - 1.2}
                    L ${cx - mix(4.6, 9, d)} ${ice - 1.2}`} strokeWidth={1.7 + w} />
        </g>
      ))}

      {/* Catching glove, stage left: the mitt open to the shooter, the web
          across the top and the cuff below. */}
      <g transform={`translate(${gx} ${gy})`}>
        <rect x="-2.6" y="2.6" width="5.6" height="2.8" rx="0.8" fill={c.accent} stroke={c.line} strokeWidth="0.4" />
        {/* the mitt, with the thumb out to the side */}
        <path d="M -2.4 3 Q -4.4 1.4 -4.6 -1.4 Q -4.6 -3 -3.4 -3.2 Q -2.6 -5.2 0.4 -5.4 Q 4 -5.4 4.4 -2 L 4.4 1.6 Q 4.2 3 2.8 3 Z"
              fill={c.gear} stroke={c.line} strokeWidth="0.5" />
        {/* the pocket, and the T of the web across the top */}
        <path d="M -1.8 1.8 Q -2.6 -0.8 -1.2 -2.2 L 2.4 -2.2 Q 3.4 -0.6 2.6 1.8 Z" fill={c.shade} />
        <path d="M -2 -3.6 L 3 -3.6 M 0.5 -3.6 L 0.5 -1.6" stroke={c.line} strokeWidth="0.6" strokeLinecap="round" />
      </g>

      {/* Blocker, stage right: the board facing out, his hand behind it. */}
      <g transform={`translate(${bx} ${by + 0.6})`}>
        <rect x="-3.4" y="-4.2" width="6.8" height="8.6" rx="0.9" fill={c.gear} stroke={c.line} strokeWidth="0.5" />
        <rect x="-2.4" y="-3.2" width="4.8" height="6.6" rx="0.5" fill="none" stroke={c.shade} strokeWidth="0.5" />
        <rect x="-3.4" y="1.6" width="6.8" height="1.4" fill={c.accent} />
      </g>
    </g>
  );
}

// --- the slot, from the net ------------------------------------------------
//
// The view a defenceman blocking a shot has, and the one the net-front games
// use: the goal behind you, three shooting lanes running out to the point.

// `seams` off for the games that have no lanes. The net-front battle and the
// breakaway are played across the whole width rather than in three channels,
// so the dashed seams were drawing channels that mean nothing in them, and a
// player sliding from wall to wall crossed both of them.
export function SlotSheet({ seams = true, give = 0 }) {
  // Every figure here comes from SLOT in rink/geometry, which the five games
  // played on this sheet also read, so the net cannot move without the markers
  // moving with it.
  const { blueLine, goalLine, depth, netHalf, netDepth, creaseHalf, dot } = SLOT;
  const netL = 50 - netHalf;
  const netR = 50 + netHalf;
  return (
    <g>
      <rect x="0" y="0" width="100" height={depth} fill={ICE} />
      {/* the goal line and crease at the bottom, the blue line at the top. The
          paint is eight feet across and the goal six, so the crease reads as a
          shallow apron in front of the mouth rather than a dome the players
          stand on top of. */}
      <line x1="0" y1={goalLine} x2="100" y2={goalLine} stroke={RED} strokeWidth="1.1" />
      <path d={`M ${50 - creaseHalf} ${goalLine} A ${creaseHalf} ${creaseHalf} 0 0 1 ${50 + creaseHalf} ${goalLine}`}
            fill="rgba(56,120,220,0.2)" stroke={BLUE} strokeWidth="0.7" />
      <line x1="0" y1={blueLine} x2="100" y2={blueLine} stroke={BLUE} strokeWidth="2.4" />
      {/* lane seams, faint, so the three channels read without becoming
          columns, and drawn between the lane centres rather than at even
          fractions of the width, so they stay between the lanes. */}
      {seams && SLOT_SEAMS.map(x => (
        <line key={x} x1={x} y1={blueLine + 1} x2={x} y2={goalLine - 1}
              stroke="#C5D2DD" strokeWidth="0.6" strokeDasharray="2 3" />
      ))}
      {/* The net, from above, drawn the way the Net component draws one rather
          than as a filled grey slab sitting under the goal line looking like a
          shelf. Posts on the line, the bag behind it, mesh across it. */}
      <g>
        <path d={`M ${netL} ${goalLine} V ${goalLine + netDepth} Q 50 ${goalLine + netDepth + give * 6} ${netR} ${goalLine + netDepth} V ${goalLine} Z`} strokeLinejoin="round"
              fill="#E3EAF0" stroke="#5E6E7E" strokeWidth="0.75" />
        <line x1={netL} y1={goalLine + netDepth * 0.52} x2={netR} y2={goalLine + netDepth * 0.52}
              stroke="#A9B7C4" strokeWidth="0.35" />
        <line x1="50" y1={goalLine} x2="50" y2={goalLine + netDepth}
              stroke="#A9B7C4" strokeWidth="0.35" />
        <line x1={netL} y1={goalLine} x2={netR} y2={goalLine} stroke="#e8453f" strokeWidth="1.5" />
        <circle cx={netL} cy={goalLine} r="0.95" fill="#e8453f" />
        <circle cx={netR} cy={goalLine} r="0.95" fill="#e8453f" />
      </g>
      {/* faceoff dots either side, for scale, ringed the way a dot is painted,
          and sitting in the one band between player rows. */}
      {dot.x.map(x => (
        <g key={x}>
          <circle cx={x} cy={dot.y} r="2.6" fill="none" stroke={RED} strokeWidth="0.6" />
          <circle cx={x} cy={dot.y} r="1.15" fill={RED} />
        </g>
      ))}
    </g>
  );
}

// --- your own blue line -----------------------------------------------------
//
// Where a skater steps up on a man: the centre red line above him, the tops of
// his own circles below, and no net, because it's sixty feet behind him.
export function BlueLineSheet() {
  return (
    <g>
      <rect x="0" y="0" width="100" height="80" fill={ICE} />
      <line x1="0" y1="14" x2="100" y2="14" stroke={RED} strokeWidth="2.4" />
      <line x1="1" y1="14" x2="100" y2="14" stroke={ICE} strokeWidth="0.7" strokeDasharray="1.6 4.4" />
      <path d="M 33 0 A 17 17 0 0 0 67 0" fill="none" stroke={BLUE} strokeWidth="0.7" />
      <line x1="0" y1="44" x2="100" y2="44" stroke={BLUE} strokeWidth="2.6" />
      {[24, 76].map(x => (
        <g key={x} fill="none" stroke={RED}>
          <circle cx={x} cy="38" r="2.6" strokeWidth="0.6" />
          <circle cx={x} cy="38" r="1.15" fill={RED} stroke="none" />
          <circle cx={x} cy="88" r="17" strokeWidth="0.7" />
        </g>
      ))}
    </g>
  );
}

// --- a faceoff dot, close ---------------------------------------------------

export function DotSheet() {
  return (
    <g fill="none" stroke={RED} strokeWidth="0.8">
      <rect x="0" y="0" width="100" height="80" fill={ICE} stroke="none" />
      <circle cx="50" cy="40" r="31" />
      <path d="M 41 33 h 6 v -5 M 59 33 h -6 v -5 M 41 47 h 6 v 5 M 59 47 h -6 v 5" />
      <path d="M 18.6 36 h -5 M 18.6 44 h -5 M 81.4 36 h 5 M 81.4 44 h 5" />
      <circle cx="50" cy="40" r="3.4" fill={RED} stroke="none" />
    </g>
  );
}

// --- things that stand on the ice ------------------------------------------

/** A man from above, in his sweater's colours. tired darkens him, 0 to 1. */
export function Disc({ of, r, tired = 0 }) {
  return (
    <>
      <circle r={r} fill={of.body} stroke="rgba(0,0,0,0.55)" strokeWidth="0.6" />
      <circle r={r * 0.87} fill="none" stroke={of.ring} strokeWidth={r * 0.17} />
      {tired > 0 && <circle r={r} fill="#14120E" opacity={tired * 0.45} />}
    </>
  );
}

/** A club's circle for beside its name. */
export const Swatch = ({ of, className = 'w-3.5 h-3.5' }) => <svg viewBox="-5.4 -5.4 10.8 10.8" className={`shrink-0 ${className}`} aria-hidden="true"><Disc of={of} r={5} /></svg>;

// ring is a colour to mark him out with: the man with the puck, or you on a play card.
export function Marker({ at, label, kind = 'me', r = 4.1, ring = null, tired = 0 }) {
  r = Number(r);
  const of = useContext(Sides)[kind === 'opp' ? 'theirs' : 'mine'];
  return (
    <g>
      <g transform={`translate(${at[0]} ${at[1]})`}><Disc of={of} r={r} tired={tired} /></g>
      {ring && <circle cx={at[0]} cy={at[1]} r={r + 1.5} fill="none" stroke={ring} strokeWidth="0.9" />}
      {label && (
        <text
          x={at[0]} y={at[1] + r * 0.36}
          textAnchor="middle"
          /* A label has to fit inside the circle, and "YOU" at the size a single
             letter wants ran out past both edges. The type steps down with the
             number of characters instead. */
          fontSize={r * (label.length > 2 ? 0.7 : label.length > 1 ? 0.84 : 1.12)}
          fontWeight="900"
          fill={of.ink}
          /* Placed exactly, or a letter on a moving man shakes in Firefox. */
          textRendering="geometricPrecision"
          style={{ fontFamily: 'inherit', letterSpacing: '-0.3px' }}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function Puck({ at, r = 1.8, glow }) {
  r = Number(r);
  return (
    <g>
      {glow && <circle cx={at[0]} cy={at[1]} r={r * 2.6} fill="rgba(20,18,14,0.09)" />}
      <circle cx={at[0]} cy={at[1]} r={r} fill="#14120E" stroke="#ffffff" strokeWidth={r * 0.28} />
    </g>
  );
}

/** A short stick from a player's side to where its blade is, for a pass, a shot or a check. */
export function Stick({ from, to, tone = '#5B6673', width = 1 }) {
  const a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  return (
    <path d={`M ${from[0]} ${from[1]} L ${to[0]} ${to[1]} l ${Math.cos(a - 1.2) * 2.4} ${Math.sin(a - 1.2) * 2.4}`}
          fill="none" stroke={tone} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
  );
}

/** Your goalie's pads from above, under his marker. left and right are how far each has slid out along the ice, 0 to 1. */
export function GoaliePads({ at, left = 0, right = 0 }) {
  const { mine } = useContext(Sides);
  const pad = 'M 0 -2.7 H 7.4 Q 9.7 -2.7 9.7 -0.4 V 0.9 Q 9.7 2.7 7.8 2.7 H 0 Z';
  return (
    <g transform={`translate(${at[0]} ${at[1]})`} stroke="#14120E" strokeWidth="0.7" strokeLinejoin="round">
      {[[-1, left], [1, right]].map(([side, k]) => (
        <g key={side} transform={`scale(${side} 1) translate(${mix(2.6, 5.4, k)} ${mix(1.4, -3.4, k)}) rotate(${mix(14, 0, k)})`}>
          <path d={pad} fill="#ffffff" />
          <path d="M 2.4 -2.7 V 2.7 H 4.2 V -2.7 Z M 5.8 -2.7 V 2.7 H 6.7 V -2.7 Z" fill={mine.ring} stroke="none" />
          <path d={pad} fill="none" />
        </g>
      ))}
      <path d="M 6.6 -3.4 L 3.4 -7.6 L -4.4 -7.2" fill="none" strokeWidth="2" />
      <rect x="4.4" y="-5.8" width="3.8" height="5" rx="0.6" fill="#ffffff" transform="rotate(12 6 -3)" />
      <path d="M -5 -1.6 Q -8.6 -1.4 -8.9 -4.2 Q -8.9 -6.8 -6.6 -7 Q -4 -6.8 -3.8 -4.4 Z" fill={mine.ring} />
    </g>
  );
}

/** Two bodies meeting, or a puck and the boards: a ring and a few chips of ice, k of the way through. */
export function Burst({ at, k, size = 1 }) {
  if (k <= 0 || k >= 1) return null;
  const n = 5 + 11 * easeOut(k);
  return (
    <g transform={`translate(${at[0]} ${at[1]}) scale(${size})`} opacity={1 - k} fill="none" stroke="#7F93A6" strokeLinecap="round">
      <circle r={3 + 13 * easeOut(k)} />
      {[20, 75, 130, 200, 255, 320].map(a => <line key={a} x1={n} x2={n + 3} transform={`rotate(${a})`} />)}
    </g>
  );
}

/** The linesman, from above: one of the circles, in stripes. */
export function Linesman({ at, r = 5.8 }) {
  return (
    <g transform={`translate(${at[0]} ${at[1]})`}>
      <defs><clipPath id="lsm"><circle r={r - 0.2} /></clipPath></defs>
      <circle r={r} fill="#ffffff" stroke="rgba(0,0,0,0.55)" strokeWidth="0.6" />
      <g clipPath="url(#lsm)"><rect x="-6" y="-6" width="12" height="3.1" fill="#14120E" /><rect x="-6" y="2.9" width="12" height="3.1" fill="#14120E" /></g>
      <text y="1.5" textAnchor="middle" fontSize="4.2" fontWeight="900" fill="#14120E" style={{ letterSpacing: '-0.2px' }}>REF</text>
    </g>
  );
}

/** A puck on the move, with the ice it's just crossed behind it. */
export function MovingPuck({ from, to, k, r = 1.9 }) {
  const at = along(from, to, k);
  const back = along(from, to, Math.max(0, k - 0.22));
  return (
    <g>
      {k > 0 && k < 1 && <line x1={back[0]} y1={back[1]} x2={at[0]} y2={at[1]} stroke="rgba(20,18,14,0.22)" strokeWidth={r * 1.3} strokeLinecap="round" />}
      <Puck at={at} r={r} />
    </g>
  );
}

// --- the notation ----------------------------------------------------------

export function Move({ move, tone, stops = [], scale = 1 }) {
  const { type, from, curve } = move;
  const ink = tone === 'dim' ? '#0B8A43' : (move.ink || INK[type] || INK.skate);
  // An arrow aimed at a player should land on him, not under him.
  const near = stops.find(s => Math.hypot(s[0] - move.to[0], s[1] - move.to[1]) < 5.5 * scale);
  let to = move.to;
  if (near) {
    const [bx, by] = bez(from, move.to, curve, 0.86);
    const dx = move.to[0] - bx, dy = move.to[1] - by;
    const len = Math.hypot(dx, dy) || 1;
    to = [move.to[0] - (dx / len) * 5.2 * scale, move.to[1] - (dy / len) * 5.2 * scale];
  }
  const c = curve || [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
  const path = `M ${from[0]} ${from[1]} Q ${c[0]} ${c[1]} ${to[0]} ${to[1]}`;
  const head = angleAt(from, to, curve);

  return (
    <g>
      {type === 'shot' ? (
        <path d={wavePath(from, to, curve, 1.5 * scale)} fill="none" stroke={ink}
              strokeWidth={1.6 * scale} strokeLinecap="round" />
      ) : (
        <path
          d={path} fill="none" stroke={ink}
          strokeWidth={(type === 'carry' ? 2 : 1.6) * scale}
          strokeLinecap="round"
          strokeDasharray={type === 'pass' ? `${3.5 * scale} ${2.6 * scale}` : undefined}
        />
      )}

      {/* The cross ticks that mark a player carrying the puck. */}
      {type === 'carry' && [0.34, 0.66].map(t => {
        const [cx, cy] = bez(from, to, curve, t);
        const a = angleAt(from, to, curve, t) + 90;
        const k = 2.2 * scale;
        return (
          <line
            key={t}
            x1={cx - Math.cos(a * Math.PI / 180) * k} y1={cy - Math.sin(a * Math.PI / 180) * k}
            x2={cx + Math.cos(a * Math.PI / 180) * k} y2={cy + Math.sin(a * Math.PI / 180) * k}
            stroke={ink} strokeWidth={1.3 * scale} strokeLinecap="round"
          />
        );
      })}

      <polygon points={`0,${-2.2 * scale} ${5 * scale},0 0,${2.2 * scale}`} fill={ink}
               transform={`translate(${to[0]} ${to[1]}) rotate(${head})`} />
    </g>
  );
}

// The frame every surface sits in. Its height is the stage's (minigame.css), so
// every game's buttons are in the same place. A tall one has fifteen more units
// of crowd over the net, which a phone's lower frame crops off again.
export function Surface({ view, children }) {
  const { tall } = useContext(Game);
  const [x, y, w, h] = view.split(' ').map(Number);
  return (
    <svg viewBox={tall ? `${x} ${y - 15} ${w} ${h + 15}` : view} className="hi-svg" preserveAspectRatio={tall ? 'xMidYMax slice' : 'xMidYMid meet'}>
      {children}
    </svg>
  );
}

// --- the whole sheet, from above -------------------------------------------
//
// Only the fastest-skater event needs this: a lap is a lap of the actual rink,
// not a progress bar. Centre ice, both blue lines, five circles, two nets.
// give is how far each net is pushed out by a puck, the left one first.
export function FullSheet({ give = [0, 0] }) {
  const r = 14;
  return (
    <g>
      <path
        d={`M ${r} 1 L ${200 - r} 1 A ${r} ${r} 0 0 1 199 ${1 + r}
            L 199 ${99 - r} A ${r} ${r} 0 0 1 ${200 - r} 99
            L ${r} 99 A ${r} ${r} 0 0 1 1 ${99 - r}
            L 1 ${1 + r} A ${r} ${r} 0 0 1 ${r} 1 Z`}
        fill={ICE} stroke={BOARD} strokeWidth="1.4"
      />
      {/* centre red, both blues, both goal lines */}
      <line x1="100" y1="1" x2="100" y2="99" stroke={RED} strokeWidth="1.8" />
      <line x1="72" y1="1" x2="72" y2="99" stroke={BLUE} strokeWidth="2.2" />
      <line x1="128" y1="1" x2="128" y2="99" stroke={BLUE} strokeWidth="2.2" />
      <line x1="12" y1="9" x2="12" y2="91" stroke={RED} strokeWidth="0.8" />
      <line x1="188" y1="9" x2="188" y2="91" stroke={RED} strokeWidth="0.8" />

      {/* centre circle and dot */}
      <circle cx="100" cy="50" r="15" fill="none" stroke={BLUE} strokeWidth="0.7" />
      <circle cx="100" cy="50" r="1.4" fill={BLUE} />

      {/* the four end circles */}
      {[[31, 26], [31, 74], [169, 26], [169, 74]].map(([cx, cy]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r="15" fill="none" stroke={RED} strokeWidth="0.7" />
          <circle cx={cx} cy={cy} r="1.4" fill={RED} />
        </g>
      ))}

      {/* neutral-zone dots */}
      {[[80, 26], [80, 74], [120, 26], [120, 74]].map(([cx, cy]) => (
        <circle key={`n${cx}-${cy}`} cx={cx} cy={cy} r="1.2" fill={RED} />
      ))}

      {/* creases and nets at both ends */}
      <path d="M 12 44 A 6 6 0 0 0 12 56" fill="rgba(56,120,220,0.2)" stroke={BLUE} strokeWidth="0.5" />
      <path d="M 188 44 A 6 6 0 0 1 188 56" fill="rgba(56,120,220,0.2)" stroke={BLUE} strokeWidth="0.5" />
      <path d={`M 12 47 H 8 Q ${8 - give[0] * 5} 50 8 53 H 12 Z M 188 47 H 192 Q ${192 + give[1] * 5} 50 192 53 H 188 Z`}
            fill="#E3EAF0" stroke="#5E6E7E" strokeWidth="0.7" />
    </g>
  );
}
