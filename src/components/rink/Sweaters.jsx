// The men in front of the net, in the sweaters their clubs wear (utils/kits).
import { useId, useState } from 'react';
import JerseyArt from '../../home/Jersey';
import { remoteImage } from '../../utils/images';
import { FACES } from './faces';

const EDGE = 'rgba(0,0,0,0.6)';

/** The crest, centred on a point. A picture that won't load is asked for outside, and then left off. */
export function Crest({ of, at, size = 1 }) {
  const all = of.crests.flatMap(src => [src, remoteImage(src)]).filter(Boolean);
  const [n, setN] = useState(0);
  if (!all[n]) return null;
  // NHL.com's have a lot of room round the crest.
  const wide = of.nhl && /nhle|\/nhl\//.test(all[n]);
  const w = (of.flag ? 9.6 : wide ? 17 : 10.6) * size;
  const h = (of.flag ? 6.4 : wide ? 17 * 640 / 960 : 9.6) * size;
  return <image href={all[n]} x={at[0] - w / 2} y={at[1] - h / 2} width={w} height={h} onError={() => setN(i => i + 1)} />;
}

/**
 * The front of a real jersey, cut to the shape of the man in it: the
 * chest off the drawing, and under it the hem, since he's shorter than it is. A
 * goalie's padded wider, so all that fits on him is the chest.
 * x is his left side, y the top of his chest, w how wide he is, h how tall.
 */
export function Front({ of, cut, x, y, w, h, chest = false }) {
  const id = useId(), k = w / 206, hem = chest ? 0 : 45 * k;
  const part = (top, at, high) => (
    <svg x={x} y={at} width={w} height={high} viewBox={`68 ${top} 206 ${high / k}`}>
      <JerseyArt art={of.jersey} patch={of.patch} />
    </svg>
  );
  return (
    <g clipPath={`url(#${id})`}>
      <clipPath id={id}><path d={cut} /></clipPath>
      {part(chest ? 102 : 70, y, h - hem)}
      {!chest && part(292, y + h - hem, hem)}
    </g>
  );
}

const GLOVE = '#2a2a2e';
const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const to = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

function Arm({ of, x, elbow, hand }) {
  const top = [x, -35.2];
  const d = `M ${to(top)} L ${to(elbow)} L ${to(hand)}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={of.line} strokeWidth="4.9" />
      <path d={d} stroke={of.arms || of.body} strokeWidth="4.2" />
      {of.sleeve && <path d={`M ${to(top)} L ${to(mid(top, elbow, 0.45))}`} stroke={of.sleeve} strokeWidth="4.2" />}
      <g strokeWidth="4.2" strokeLinecap="butt">
        <path d={`M ${to(mid(top, elbow, 0.55))} L ${to(mid(top, elbow, 0.92))}`} stroke={of.trim} />
        <path d={`M ${to(mid(top, elbow, 0.66))} L ${to(mid(top, elbow, 0.8))}`} stroke={of.second} />
      </g>
    </g>
  );
}

function Glove({ at }) {
  return (
    <g>
      <rect x={at[0] - 2.5} y={at[1] - 2.2} width="5" height="4.6" rx="1.7" fill={GLOVE} stroke={EDGE} strokeWidth="0.4" />
      <path d={`M ${at[0] - 1} ${at[1] - 2} v 2.4 M ${at[0] + 0.8} ${at[1] - 2} v 2.4`} stroke="#4b4b52" strokeWidth="0.5" />
    </g>
  );
}

function Face({ of, face, look = 0, happy }) {
  const f = FACES[face];
  const mouth = happy === undefined ? f.mouth : happy ? (f.mouth === 'gap' ? 'gap' : 'smile') : 'frown';
  const dark = '#5b2a22';
  return (
    <g transform="translate(0 -37.6) scale(1.3) translate(0 37.6)">
      {f.flow && <path d="M -3.6 -43.4 Q -5.6 -40.6 -5 -37 Q -3.6 -36.4 -2.8 -37.8 L 2.8 -37.8 Q 3.6 -36.4 5 -37 Q 5.6 -40.6 3.6 -43.4 Z" fill={f.hair} stroke={EDGE} strokeWidth="0.3" />}
      <path d="M -3.1 -43 Q -3.4 -38.4 -1.6 -37 Q 0 -36.1 1.6 -37 Q 3.4 -38.4 3.1 -43 Z" fill={f.skin} stroke={EDGE} strokeWidth="0.35" />
      {f.beard === 'full' && <path d="M -3.2 -41 Q -3.7 -37.6 -1.8 -36.1 Q 0 -34.9 1.8 -36.1 Q 3.7 -37.6 3.2 -41 Q 2.6 -39.5 1.5 -39.4 Q 0 -39.8 -1.5 -39.4 Q -2.6 -39.5 -3.2 -41 Z" fill={f.hair} stroke={EDGE} strokeWidth="0.25" />}
      {f.beard === 'stubble' && <path d="M -3.1 -40.6 Q -3.2 -38.2 -1.6 -37 Q 0 -36.1 1.6 -37 Q 3.2 -38.2 3.1 -40.6 Q 2.2 -39.3 0 -39.4 Q -2.2 -39.3 -3.1 -40.6 Z" fill={f.hair} opacity="0.35" />}
      {f.beard === 'goatee' && <path d="M -1.7 -39.3 Q 0 -39.9 1.7 -39.3 L 1.5 -37 Q 0 -35.7 -1.5 -37 Z" fill={f.hair} />}
      {mouth === 'gap' && <g><path d="M -1.4 -38.9 Q 0 -39.2 1.4 -38.9 Q 1.2 -37.4 0 -37.3 Q -1.2 -37.4 -1.4 -38.9 Z" fill={dark} /><path d="M -1.2 -38.9 L -0.35 -39 V -38.3 H -1.1 Z M 0.45 -39 L 1.2 -38.9 L 1.1 -38.3 H 0.45 Z" fill="#fff" /></g>}
      {mouth === 'guard' && <path d="M -1.1 -38.7 H 1.1 L 0.9 -37.9 H -0.9 Z" fill="#fff" stroke={dark} strokeWidth="0.25" />}
      {mouth === 'grit' && <g><rect x="-1.4" y="-38.9" width="2.8" height="1" rx="0.3" fill="#fff" stroke={dark} strokeWidth="0.3" /><path d="M -0.7 -38.9 v 1 M 0 -38.9 v 1 M 0.7 -38.9 v 1" stroke={dark} strokeWidth="0.18" /></g>}
      {mouth === 'smirk' && <path d="M -1 -38.1 Q 0.4 -37.8 1.4 -38.8" fill="none" stroke={dark} strokeWidth="0.45" strokeLinecap="round" />}
      {mouth === 'smile' && <path d="M -1.4 -38.9 H 1.4 Q 1.1 -37.4 0 -37.4 Q -1.1 -37.4 -1.4 -38.9 Z" fill="#fff" stroke={dark} strokeWidth="0.3" strokeLinejoin="round" />}
      {mouth === 'frown' && <path d="M -1.1 -37.8 Q 0 -38.8 1.1 -37.8" fill="none" stroke={f.beard === 'goatee' ? '#e8c9b4' : dark} strokeWidth="0.45" strokeLinecap="round" />}
      {f.beard === 'moustache' && <path d="M 0 -39.7 Q -1.2 -40 -2 -38.7 Q -1 -38.8 0 -39.1 Q 1 -38.8 2 -38.7 Q 1.2 -40 0 -39.7 Z" fill={f.hair} stroke={EDGE} strokeWidth="0.15" />}
      <path d="M 0.1 -41.2 Q 0.7 -40.2 0.5 -39.9 Q 0 -39.6 -0.5 -39.9" fill="none" stroke="rgba(70,30,15,0.6)" strokeWidth="0.32" strokeLinecap="round" />
      {f.extra === 'freckles' && <path d="M -2.2 -40.3 h 0.01 M -1.6 -40 h 0.01 M -1.9 -39.8 h 0.01 M 2.2 -40.3 h 0.01 M 1.6 -40 h 0.01 M 1.9 -39.8 h 0.01" stroke="#b46a42" strokeWidth="0.35" strokeLinecap="round" />}
      {f.extra === 'plaster' && <path d="M 1.4 -39.9 L 2.7 -40.4" stroke="#fff" strokeWidth="0.8" />}
      {[-1.35, 1.35].map((x, i) => (
        <g key={x}>
          <ellipse cx={x} cy="-41.2" rx="0.78" ry="0.62" fill="#fff" />
          <circle cx={x + look * 0.32} cy="-41.15" r="0.42" fill="#1b1b1f" />
          <path d={`M ${x - 0.85} ${-42.2 + (i ? f.brow[1] : -f.brow[1])} L ${x + 0.85} ${-42.2 + (i ? f.brow[0] : -f.brow[0]) + 0.1}`} stroke={f.hair} strokeWidth="0.55" strokeLinecap="round" />
        </g>
      ))}
      <path d="M -3.5 -43 H 3.5 L 3.1 -40.3 Q 0 -39.6 -3.1 -40.3 Z" fill="rgba(186,214,245,0.2)" stroke="rgba(226,238,250,0.7)" strokeWidth="0.25" />
      <path d="M -3.7 -42.8 L -3 -38.6 M 3.7 -42.8 L 3 -38.6" stroke="#0d1117" strokeWidth="0.45" />
      <path d="M -4 -42.4 Q -4.2 -47.2 0 -47.4 Q 4.2 -47.2 4 -42.4 Q 0 -43.8 -4 -42.4 Z" fill={of.helmet} stroke={of.line} strokeWidth="0.45" />
      <path d="M -1.2 -47 V -43.4 M 1.2 -47 V -43.4" stroke={of.line} strokeWidth="0.35" />
    </g>
  );
}

// A wooden stick: tape wound round the blade with the wood showing at both ends, and a grip with a knob on top.
function TapedStick({ s, high, heel, tape }) {
  const at = k => mid(high, heel, k);
  const seam = tape === '#ffffff' ? '#8d9aa8' : '#6a6a74';
  const turn = Math.atan2(heel[1] - high[1], heel[0] - high[0]) * 180 / Math.PI;
  const wood = '#c9a46a';
  return (
    <g strokeLinejoin="round">
      <path d={`M ${to(at(-0.2))} L ${to(heel)}`} fill="none" stroke={EDGE} strokeWidth="1.9" />
      <g transform={`translate(${to(heel)}) scale(${s} 1)`}>
        <path d="M -1.1 -1 Q -0.5 0.9 1.2 1 L 7.4 1 Q 9.1 0.9 9.1 -0.6 Q 9 -1.9 7.7 -1.8 L 2.2 -1.4 Q 1 -1.4 0.3 -2.1 Z" fill={wood} stroke={EDGE} strokeWidth="0.35" />
      </g>
      <path d={`M ${to(at(-0.2))} L ${to(heel)}`} fill="none" stroke={wood} strokeWidth="1.3" strokeLinecap="round" />
      <g transform={`translate(${to(heel)}) scale(${s} 1)`}>
        {[0, 1, 2, 3, 4, 5].map(i => (
          <path key={i} d={`M ${1.1 + i} 1.25 L ${1.7 + i} ${-1.65 - i * 0.075} H ${2.95 + i} L ${2.35 + i} 1.25 Z`} fill={tape} stroke={seam} strokeWidth="0.28" />
        ))}
      </g>
      <g transform={`translate(${to(at(-0.2))}) rotate(${turn.toFixed(1)})`} fill={tape} stroke={seam} strokeWidth="0.28">
        {[3.6, 2.6, 1.6, 0.6].map(x => <path key={x} d={`M ${x} -0.95 H ${x + 1.2} L ${x + 0.8} 0.95 H ${x - 0.4} Z`} />)}
        <rect x="-0.8" y="-1.4" width="1.7" height="2.8" rx="0.6" />
      </g>
    </g>
  );
}

const TORSO = 'M -8.8 -35 Q -8.8 -38.2 -5.4 -38.4 L 5.4 -38.4 Q 8.8 -38.2 8.8 -35 L 7.8 -19.2 L -7.8 -19.2 Z';

/**
 * A skater facing the play: his face, his crest, both hands on a stick that's
 * down in front of him. Drawn about his feet. side is the side his blade's on.
 */
export function SkaterFront({ of, transform, side = 1, face = 0, look = 0, happy, tape = '#1b1b1f' }) {
  const s = side;
  const high = [-s * 4.6, -23.6];
  const heel = [s * 13, -1];
  const low = mid(high, heel, 0.44);   // both hands are on the shaft
  return (
    <g transform={transform}>
      <ellipse cx="0" cy="0.8" rx="10" ry="1.6" fill="rgba(0,0,0,0.45)" />
      {[-1, 1].map(d => (
        <g key={d} transform={`scale(${d} 1)`}>
          <path d="M 1.3 -2.4 Q 3.4 -3.6 5.6 -2.4 L 6 0 Q 3.5 0.9 1.1 0 Z" fill="#0d1117" stroke={EDGE} strokeWidth="0.3" />
          <path d="M 3.5 -0.4 V 1.1" stroke="#cbd5e1" strokeWidth="0.6" />
          <path d="M 1.2 -14.5 L 6 -14.5 Q 6.6 -8.6 5.4 -2.2 L 1.6 -2.2 Q 0.6 -8.6 1.2 -14.5 Z" fill={of.body} stroke={of.line} strokeWidth="0.4" />
          <path d="M 1.05 -10.4 H 6.15 V -7.4 H 1.1 Z" fill={of.trim} />
          <path d="M 1.05 -9.4 H 6.1 V -8.4 H 1.1 Z" fill={of.second} />
        </g>
      ))}
      {/* breezers, then the sweater over them */}
      <path d="M -7 -21.5 L 7 -21.5 L 7.6 -13.8 L 0.8 -13.8 L 0 -15.6 L -0.8 -13.8 L -7.6 -13.8 Z" fill={of.pants} stroke="rgba(255,255,255,0.2)" strokeWidth="0.4" />
      <path d={TORSO} fill={of.body} stroke={of.line} strokeWidth="0.5" />
      {of.jersey ? <Front of={of} cut={TORSO} x={-8.8} y={-38.4} w={17.6} h={19.2} /> : (
        <>
          <path d="M -8 -22.8 H 8 L 7.9 -20 H -7.9 Z" fill={of.trim} />
          <path d="M -8 -21.9 H 8 V -20.9 H -8 Z" fill={of.second} />
          <path d="M -2.8 -38.4 L 0 -35.8 L 2.8 -38.4" fill="none" stroke={of.trim} strokeWidth="0.9" />
          <Crest of={of} at={[0, -29.6]} />
        </>
      )}
      <Arm of={of} x={-s * 7.4} elbow={[-s * 10.6, -27.4]} hand={high} />
      <TapedStick s={s} high={high} heel={heel} tape={tape} />
      <Arm of={of} x={s * 7.4} elbow={[s * 11.4, -25]} hand={low} />
      <Glove at={high} />
      <Glove at={low} />
      <Face of={of} face={face} look={look} happy={happy} />
    </g>
  );
}
