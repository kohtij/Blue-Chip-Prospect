import { useId, useState } from 'react';
import { remoteImage } from '../utils/images';

/** The crest on a club's jersey, where the list puts it. A picture that won't load is asked for outside, and then left off. */
function Patch({ src, at: [x, y, width, height], hide }) {
  const id = useId(), [n, setN] = useState(0), from = [src, remoteImage(src)].filter(Boolean)[n];
  if (!from) return null;
  const crest = <image href={from} x={x} y={y} width={width} height={height} onError={() => setN(i => i + 1)} />;
  if (!hide) return crest;
  // Everything but the circle round the trademark sign.
  const [cx, cy, by] = hide;
  return (
    <g clipPath={`url(#${id})`}>
      <clipPath id={id}><path clipRule="evenodd" d={`M-18 -62H360V343H-18ZM${cx - by} ${cy}a${by} ${by} 0 1 0 ${by * 2} 0a${by} ${by} 0 1 0 ${-by * 2} 0Z`} /></clipPath>
      {crest}
    </g>
  );
}

/** A jersey's drawing with its crest over it, for inside an svg. A national team's has the crest in the drawing. */
export default function JerseyArt({ art, patch }) {
  return <><image href={art} x="-17.5" y="-62" width="377" height="404" />{patch && <Patch key={patch.src} {...patch} />}</>;
}
