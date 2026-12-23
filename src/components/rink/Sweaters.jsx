// The men in front of the net, in the sweaters their clubs wear (utils/kits).
import { useState } from 'react';
import { remoteImage } from '../../utils/images';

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

const GLOVE = '#2a2a2e';
const mid = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
const to = (p) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

function Arm({ of, x, elbow, hand }) {
  const top = [x, -35.2];
  const d = `M ${to(top)} L ${to(elbow)} L ${to(hand)}`;
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} stroke={of.line} strokeWidth="4.9" />
      <path d={d} stroke={of.body} strokeWidth="4.2" />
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

/**
 * A skater facing the play: his face, his crest, both hands on a stick that's
 * down in front of him. Drawn about his feet. side is the side his blade's on.
 */
export function SkaterFront({ of, transform, side = 1 }) {
  const s = side;
  const high = [-s * 4.6, -23.6];
  const low = [s * 7.2, -15.8];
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
      <path d="M -8.8 -35 Q -8.8 -38.2 -5.4 -38.4 L 5.4 -38.4 Q 8.8 -38.2 8.8 -35 L 7.8 -19.2 L -7.8 -19.2 Z" fill={of.body} stroke={of.line} strokeWidth="0.5" />
      <path d="M -8 -22.8 H 8 L 7.9 -20 H -7.9 Z" fill={of.trim} />
      <path d="M -8 -21.9 H 8 V -20.9 H -8 Z" fill={of.second} />
      <path d="M -2.8 -38.4 L 0 -35.8 L 2.8 -38.4" fill="none" stroke={of.trim} strokeWidth="0.9" />
      <Crest of={of} at={[0, -29.6]} />
      <Arm of={of} x={-s * 7.4} elbow={[-s * 10.6, -27.4]} hand={high} />
      <path d={`M ${high[0] - s * 1.6} ${high[1] - 1.2} L ${s * 13.4} -1.2 L ${s * 19.4} 0`} fill="none" stroke="#c9a46a" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <Arm of={of} x={s * 7.4} elbow={[s * 11, -26.4]} hand={low} />
      <Glove at={high} />
      <Glove at={low} />
      {/* his face, behind the visor */}
      <path d="M -3.1 -42.6 Q -3.2 -38.2 0 -37.4 Q 3.2 -38.2 3.1 -42.6 Z" fill="#d8b89a" stroke={EDGE} strokeWidth="0.4" />
      <path d="M -1 -38.9 H 1" stroke="#8a5f49" strokeWidth="0.5" strokeLinecap="round" />
      <path d="M -3 -42.4 L -2.7 -39.4 M 3 -42.4 L 2.7 -39.4" stroke="#0d1117" strokeWidth="0.5" />
      <circle cx="-1.3" cy="-41.1" r="0.45" fill="#1b1b1f" />
      <circle cx="1.3" cy="-41.1" r="0.45" fill="#1b1b1f" />
      <path d="M -3.5 -43 H 3.5 L 3.1 -40 Q 0 -39.3 -3.1 -40 Z" fill="rgba(186,214,245,0.32)" stroke="rgba(226,238,250,0.6)" strokeWidth="0.3" />
      <path d="M -4 -42.4 Q -4.2 -47.2 0 -47.4 Q 4.2 -47.2 4 -42.4 Q 0 -43.8 -4 -42.4 Z" fill={of.helmet} stroke={of.line} strokeWidth="0.5" />
      <path d="M -1.2 -47 V -43.4 M 1.2 -47 V -43.4" stroke={of.line} strokeWidth="0.35" />
    </g>
  );
}
