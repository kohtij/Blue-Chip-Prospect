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
// Players are circles, the opposition is red, and the puck is a small white
// disc.

import {
  ICE, RED, BLUE, BOARD, INK,
  W, H, GOAL_LINE, BLUE_LINE, MID, NET_HALF, CREASE_R, CIRCLE_R,
  DOT_X, TOP_DOT, BOT_DOT, MOUTH, SLOT, SLOT_SEAMS, bez, angleAt, wavePath
} from './geometry';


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

export function Net({ x = GOAL_LINE, cy = MID, half = NET_HALF, depth = 4.2 }) {
  return (
    <g>
      <rect x={x} y={cy - half} width={depth} height={half * 2}
            fill="rgba(255,255,255,0.22)" stroke="rgba(245,245,245,0.9)" strokeWidth="1" />
      <line x1={x + depth / 2} y1={cy - half} x2={x + depth / 2} y2={cy + half}
            stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" />
      <line x1={x} y1={cy} x2={x + depth} y2={cy}
            stroke="rgba(255,255,255,0.45)" strokeWidth="0.4" />
      <line x1={x} y1={cy - half} x2={x} y2={cy + half}
            stroke="rgba(240,70,70,1)" strokeWidth="1.4" />
    </g>
  );
}

// The attacking zone with a strip of neutral ice, cropped the way a whiteboard
// diagram is cropped rather than showing a whole rink at postage-stamp size.
export function ZoneSheet() {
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
        fill="rgba(56,120,220,0.18)" stroke={BLUE} strokeWidth="0.6"
      />
      <path
        d={`M ${GOAL_LINE} ${MID - 7} L ${W - 1.5} ${MID - 13} M ${GOAL_LINE} ${MID + 7} L ${W - 1.5} ${MID + 13}`}
        stroke={RED} strokeWidth="0.5" fill="none"
      />
      <Net />
      {[TOP_DOT, BOT_DOT].map(cy => <FaceoffCircle key={cy} cy={cy} />)}
      {[TOP_DOT, BOT_DOT].map(cy => (
        <circle key={`nz-${cy}`} cx={BLUE_LINE - 4.6} cy={cy} r="1.3" fill={RED} />
      ))}
    </g>
  );
}


export function NetMouth({ children }) {
  const { x1, x2, yTop, yBot } = MOUTH;
  return (
    <g>
      {/* the ice behind, and the crease paint running out of the mouth */}
      <rect x="0" y="0" width="100" height="72" fill={ICE} />
      <path d={`M ${x1 - 7} ${yBot} L ${x1 + 2} ${yBot + 13} L ${x2 - 2} ${yBot + 13} L ${x2 + 7} ${yBot} Z`}
            fill="rgba(56,120,220,0.14)" stroke={BLUE} strokeWidth="0.7" />
      <line x1="0" y1={yBot} x2="100" y2={yBot} stroke={RED} strokeWidth="1.2" />

      {/* the mesh, drawn as a grid clipped to the mouth */}
      <defs>
        <clipPath id="mouthClip">
          <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} />
        </clipPath>
        <pattern id="mesh" width="4.2" height="4.2" patternUnits="userSpaceOnUse">
          <path d="M 0 0 L 4.2 4.2 M 4.2 0 L 0 4.2" stroke="rgba(255,255,255,0.13)" strokeWidth="0.45" />
        </pattern>
      </defs>
      <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} fill="rgba(6,10,9,0.72)" />
      <rect x={x1} y={yTop} width={x2 - x1} height={yBot - yTop} fill="url(#mesh)" clipPath="url(#mouthClip)" />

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
// `shift` moves him off centre, -1 to 1. His glove is stage left, his blocker
// stage right, and they are drawn differently so you can tell which side he
// has pushed to.
const GEAR = {
  live: { gear: '#e8edf3', shade: '#b9c3d0', line: '#1b2533', sweater: '#34568c', stripe: '#e8edf3', pants: '#24324a', pantsLine: '#5d6d88', accent: '#34568c', cage: '#2a3342', skate: '#0f151d' },
  beaten: { gear: '#6f7987', shade: '#5c6573', line: '#2a313b', sweater: '#4a5463', stripe: '#6f7987', pants: '#3a414c', pantsLine: '#4f5764', accent: '#4a5463', cage: '#333a44', skate: '#1f242b' }
};

export function Goalie({ shift = 0, down = false, beaten = false }) {
  const cx = 50 + shift * 17;
  const c = beaten ? GEAR.beaten : GEAR.live;
  const ice = MOUTH.yBot;
  const op = beaten ? 0.75 : 1;

  // Everything hangs off the hips, since they move least between the two
  // stances.
  const hipY = down ? 41 : 34;
  const shoulderY = down ? 28.5 : 21.5;
  const headY = down ? 24 : 17.2;
  const handY = shoulderY + (down ? 6.5 : 5.5);

  // One pad, on the right of the hips; the left is the same shape mirrored.
  const pad = down
    // Flat along the ice, knee at the middle, toe flared up at the end.
    ? (
      <g>
        <path d={`M 0.8 ${ice - 8.6} L 19.5 ${ice - 7.4} Q 22.6 ${ice - 7.2} 22.8 ${ice - 4.4} L 22.4 ${ice - 1.4}
                  Q 22.2 ${ice} 20.4 ${ice} L 0.8 ${ice} Z`}
              fill={c.gear} stroke={c.line} strokeWidth="0.5" />
        {/* the outer roll along the top edge */}
        <path d={`M 0.8 ${ice - 8.6} L 19.5 ${ice - 7.4} Q 22.6 ${ice - 7.2} 22.8 ${ice - 4.4}`}
              fill="none" stroke={c.shade} strokeWidth="1.1" />
        {/* knee block stripe and the breaks */}
        <rect x="4.2" y={ice - 8.3} width="2.6" height="8.3" fill={c.accent} />
        {[11, 16.5].map(k => (
          <line key={k} x1={k} y1={ice - 7.9} x2={k} y2={ice - 0.4} stroke={c.line} strokeWidth="0.4" />
        ))}
      </g>
    )
    // Standing: upright, the five hole between them.
    : (
      <g>
        <path d={`M 1.5 ${hipY + 2.6} Q 1.5 ${hipY + 0.4} 3.8 ${hipY + 0.4} L 7.6 ${hipY + 0.4}
                  Q 9.8 ${hipY + 0.4} 9.8 ${hipY + 2.6} L 9.6 ${ice - 1.8} Q 9.6 ${ice - 0.6} 8.4 ${ice - 0.6}
                  L 2.6 ${ice - 0.6} Q 1.6 ${ice - 0.6} 1.6 ${ice - 1.8} Z`}
              fill={c.gear} stroke={c.line} strokeWidth="0.5" />
        {/* the outer roll */}
        <path d={`M 8.4 ${hipY + 1.2} L 8.3 ${ice - 1.6}`} stroke={c.shade} strokeWidth="1.3" strokeLinecap="round" />
        {/* knee stripe and the breaks above and below it */}
        <rect x="1.6" y={hipY + 6.4} width="8.1" height="2.4" fill={c.accent} />
        {[hipY + 4.6, hipY + 12.6].map(k => (
          <line key={k} x1="1.7" y1={k} x2="9.7" y2={k} stroke={c.line} strokeWidth="0.4" />
        ))}
        {/* the skate under the toe */}
        <path d={`M 2.4 ${ice - 0.6} L 9 ${ice - 0.6} L 8.6 ${ice + 0.4} L 2.8 ${ice + 0.4} Z`} fill={c.skate} />
      </g>
    );

  // The sweater: broad at the shoulders, falling over the breezers.
  const sw = down ? 9 : 9.6;
  const hem = hipY + (down ? 0.5 : 0);
  const sweater = `M ${cx - sw} ${shoulderY + 3.2} Q ${cx - sw} ${shoulderY} ${cx - sw + 3.4} ${shoulderY}
    L ${cx + sw - 3.4} ${shoulderY} Q ${cx + sw} ${shoulderY} ${cx + sw} ${shoulderY + 3.2}
    L ${cx + sw - 0.8} ${hem} L ${cx - sw + 0.8} ${hem} Z`;

  const gx = cx - (down ? 14 : 12.8);
  const bx = cx + (down ? 14 : 12.8);

  return (
    <g opacity={op} style={{ transition: 'transform 110ms linear' }}>
      {/* his shadow on the ice */}
      <ellipse cx={cx} cy={ice + 0.4} rx={down ? 24 : 12} ry="1.5" fill="rgba(0,0,0,0.45)" />

      {[-1, 1].map(side => (
        <g key={side} transform={`translate(${cx} 0) scale(${side} 1)`}>{pad}</g>
      ))}

      {/* breezers */}
      <path d={`M ${cx - 9.4} ${hipY - 3} L ${cx + 9.4} ${hipY - 3} L ${cx + 10} ${hipY + 3.6}
                Q ${cx + 10} ${hipY + 4.6} ${cx + 8.8} ${hipY + 4.6} L ${cx + 1.2} ${hipY + 4.6} L ${cx} ${hipY + 2.8}
                L ${cx - 1.2} ${hipY + 4.6} L ${cx - 8.8} ${hipY + 4.6} Q ${cx - 10} ${hipY + 4.6} ${cx - 10} ${hipY + 3.6} Z`}
            fill={c.pants} stroke={c.pantsLine} strokeWidth="0.5" />

      {/* sleeves out to the hands, under the sweater's shoulders */}
      <path d={`M ${cx - sw + 1.6} ${shoulderY + 2} L ${gx + 1.2} ${handY + 0.5}`}
            stroke={c.sweater} strokeWidth="4.4" strokeLinecap="round" />
      <path d={`M ${cx + sw - 1.6} ${shoulderY + 2} L ${bx - 1.2} ${handY + 0.8}`}
            stroke={c.sweater} strokeWidth="4.4" strokeLinecap="round" />
      <path d={sweater} fill={c.sweater} stroke={c.line} strokeWidth="0.5" />
      {/* the stripe at the hem, and the shoulder yoke */}
      <path d={`M ${cx - sw + 0.6} ${hem - 3.6} L ${cx + sw - 0.6} ${hem - 3.6} L ${cx + sw - 0.7} ${hem - 2.2} L ${cx - sw + 0.7} ${hem - 2.2} Z`}
            fill={c.stripe} />
      <path d={`M ${cx - sw + 2.2} ${shoulderY + 1.6} Q ${cx} ${shoulderY + 3.4} ${cx + sw - 2.2} ${shoulderY + 1.6}`}
            fill="none" stroke={c.stripe} strokeWidth="0.7" />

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
          <path d={`M ${bx - 1.4} ${handY + 3} L ${cx + (down ? 7 : 8)} ${ice - (down ? 9 : 9.5)}`} strokeWidth={1.1 + w} />
          <path d={`M ${cx + (down ? 7 : 8)} ${ice - (down ? 9 : 9.5)} L ${cx + (down ? 6.2 : 7.4)} ${ice - 1.2}
                    L ${cx - (down ? 9 : 4.6)} ${ice - 1.2}`} strokeWidth={1.7 + w} />
        </g>
      ))}

      {/* Catching glove, stage left: the mitt open to the shooter, the web
          across the top and the cuff below. */}
      <g transform={`translate(${gx} ${handY})`}>
        <rect x="-2.6" y="2.6" width="5.6" height="2.8" rx="0.8" fill={c.accent} stroke={c.line} strokeWidth="0.4" />
        {/* the mitt, with the thumb out to the side */}
        <path d="M -2.4 3 Q -4.4 1.4 -4.6 -1.4 Q -4.6 -3 -3.4 -3.2 Q -2.6 -5.2 0.4 -5.4 Q 4 -5.4 4.4 -2 L 4.4 1.6 Q 4.2 3 2.8 3 Z"
              fill={c.gear} stroke={c.line} strokeWidth="0.5" />
        {/* the pocket, and the T of the web across the top */}
        <path d="M -1.8 1.8 Q -2.6 -0.8 -1.2 -2.2 L 2.4 -2.2 Q 3.4 -0.6 2.6 1.8 Z" fill={c.shade} />
        <path d="M -2 -3.6 L 3 -3.6 M 0.5 -3.6 L 0.5 -1.6" stroke={c.line} strokeWidth="0.6" strokeLinecap="round" />
      </g>

      {/* Blocker, stage right: the board facing out, his hand behind it. */}
      <g transform={`translate(${bx} ${handY + 0.6})`}>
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
export function SlotSheet({ seams = true }) {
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
            fill="rgba(56,120,220,0.16)" stroke={BLUE} strokeWidth="0.7" />
      <line x1="0" y1={blueLine} x2="100" y2={blueLine} stroke={BLUE} strokeWidth="2.4" />
      {/* lane seams, faint, so the three channels read without becoming
          columns, and drawn between the lane centres rather than at even
          fractions of the width, so they stay between the lanes. */}
      {seams && SLOT_SEAMS.map(x => (
        <line key={x} x1={x} y1={blueLine + 1} x2={x} y2={goalLine - 1}
              stroke="rgba(255,255,255,0.055)" strokeWidth="0.6" strokeDasharray="2 3" />
      ))}
      {/* The net, from above, drawn the way the Net component draws one rather
          than as a filled grey slab sitting under the goal line looking like a
          shelf. Posts on the line, the bag behind it, mesh across it. */}
      <g>
        <rect x={netL} y={goalLine} width={netHalf * 2} height={netDepth} rx="1.1"
              fill="rgba(255,255,255,0.16)" stroke="rgba(245,245,245,0.85)" strokeWidth="0.75" />
        <line x1={netL} y1={goalLine + netDepth * 0.52} x2={netR} y2={goalLine + netDepth * 0.52}
              stroke="rgba(255,255,255,0.4)" strokeWidth="0.35" />
        <line x1="50" y1={goalLine} x2="50" y2={goalLine + netDepth}
              stroke="rgba(255,255,255,0.4)" strokeWidth="0.35" />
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

// --- a faceoff dot, close ---------------------------------------------------

export function DotSheet() {
  return (
    <g>
      <rect x="0" y="0" width="100" height="100" fill={ICE} />
      <line x1="50" y1="0" x2="50" y2="100" stroke={RED} strokeWidth="2.2" />
      {/* Numbers, not strings: these are added to offsets downstream, and a
          string turned "50" + -2.6 into "50-2.6", which silently broke every
          hash mark and alignment L on the dot. */}
      <FaceoffCircle cx={50} cy={50} r={38} />
    </g>
  );
}

// --- things that stand on the ice ------------------------------------------

export function Marker({ at, label, kind = 'me', tone = '#22E748', r = 4.1, dim }) {
  r = Number(r);
  const fill = kind === 'opp' ? 'rgba(200,44,44,0.9)'
    : kind === 'mate' ? 'rgba(56,120,220,0.9)'
      : (dim ? '#8ea0b5' : tone);
  return (
    <g>
      <circle cx={at[0]} cy={at[1]} r={r} fill={fill} stroke="rgba(0,0,0,0.55)" strokeWidth="0.6" />
      {label && (
        <text
          x={at[0]} y={at[1] + r * 0.36}
          textAnchor="middle"
          /* A label has to fit inside the circle, and "YOU" at the size a single
             letter wants ran out past both edges. The type steps down with the
             number of characters instead. */
          fontSize={r * (label.length > 2 ? 0.74 : label.length > 1 ? 0.95 : 1.12)}
          fontWeight="900"
          fill={kind === 'me' ? '#07120b' : '#fff'}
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
      {glow && <circle cx={at[0]} cy={at[1]} r={r * 2.6} fill="rgba(255,255,255,0.14)" />}
      <circle cx={at[0]} cy={at[1]} r={r} fill="#fff" stroke="rgba(0,0,0,0.6)" strokeWidth={r * 0.28} />
    </g>
  );
}

// --- the notation ----------------------------------------------------------

export function Move({ move, tone, stops = [], scale = 1 }) {
  const { type, from, curve } = move;
  const ink = tone === 'dim' ? '#8ea0b5' : (move.ink || INK[type] || INK.skate);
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

// The frame every surface sits in, so a game is one element and not a div stack.
// The drawing's height is capped against the window, leaving room for the
// score bar above it and the buttons below. Scaled by width alone, the square
// zone views came out as tall as the stage was wide and the button you play
// with sat below the fold. An earlier cap of 46% of the window went too far the
// other way: the rink shrank and sat between two black bars.
export function Surface({ view, children, className = '' }) {
  return (
    <svg viewBox={view} className={`w-full h-auto max-h-[calc(100svh-12rem)] block ${className}`} preserveAspectRatio="xMidYMid meet">
      {children}
    </svg>
  );
}

// --- the whole sheet, from above -------------------------------------------
//
// Only the fastest-skater event needs this: a lap is a lap of the actual rink,
// not a progress bar. Centre ice, both blue lines, five circles, two nets.
export function FullSheet() {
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
      <path d="M 12 44 A 6 6 0 0 0 12 56" fill="rgba(56,120,220,0.18)" stroke={BLUE} strokeWidth="0.5" />
      <path d="M 188 44 A 6 6 0 0 1 188 56" fill="rgba(56,120,220,0.18)" stroke={BLUE} strokeWidth="0.5" />
      <rect x="8" y="47" width="4" height="6" fill="rgba(255,255,255,0.2)" stroke="rgba(245,245,245,0.85)" strokeWidth="0.7" />
      <rect x="188" y="47" width="4" height="6" fill="rgba(255,255,255,0.2)" stroke="rgba(245,245,245,0.85)" strokeWidth="0.7" />
    </g>
  );
}
