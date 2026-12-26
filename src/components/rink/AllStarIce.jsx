// The ice at the skills competition. The weekend wears gold: a star in the ice
// in front of you, and the lights up on it.
import { ICE, RED } from './geometry';
import { NetMouth } from './Ice';
import Arena from './Arena';

export const GOLD = '#D97900';
const STAR = 'M 0 -5 L 1.4 -1.7 L 5 -1.5 L 2.2 0.7 L 3.1 4.2 L 0 2.2 L -3.1 4.2 L -2.2 0.7 L -5 -1.5 L -1.4 -1.7 Z';

export function Star({ size = 1, ...rest }) {
  return <path d={STAR} transform={`scale(${size})`} {...rest} />;
}

/**
 * The net at the far end of it. size is how big the net is, 1 being as close
 * as your own; top is how far down it hangs, so a place [x, y] in the net is
 * seen at [50 + (x - 50) * size, top + y * size].
 */
export function AllStarIce({ size = 1, top = 0, hit = null, circles = false, children }) {
  const line = top + 55 * size;
  return (
    <g>
      <defs>
        <radialGradient id="allStarLights" cx="0.5" cy="1" r="0.9">
          <stop offset="0" stopColor={GOLD} stopOpacity="0.17" />
          <stop offset="1" stopColor={GOLD} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="100" height="80" fill={ICE} />
      <Arena y={line - 55} />
      <line x1="0" y1={line} x2="100" y2={line} stroke={RED} strokeWidth={1.2 * size} />
      <rect y={line - 3} width="100" height="40" fill="url(#allStarLights)" />
      <g transform="translate(50 73) scale(2.5 1.15)">
        <Star fill="rgba(217,121,0,0.15)" stroke="rgba(217,121,0,0.4)" strokeWidth="0.35" />
      </g>
      {circles && [8, 92].map(x => (
        <g key={x} stroke={RED} strokeWidth="0.7">
          <ellipse cx={x} cy="57" rx="25" ry="9" fill="none" />
          <ellipse cx={x} cy="57" rx="2" ry="0.8" fill={RED} />
        </g>
      ))}
      <g transform={`translate(${50 * (1 - size)} ${top}) scale(${size})`}>
        <NetMouth bare hit={hit}>{children}</NetMouth>
      </g>
    </g>
  );
}
