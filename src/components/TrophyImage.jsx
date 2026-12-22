import { useState } from 'react';
import { getPlayoffTrophyImage } from '../data/awards';
import { isImageRetry } from '../utils/images';
import LeagueLogo from './LeagueLogo';

// A league's championship trophy, from a photo of the real one. Where there's
// no photo to use, it's the league's own logo, never an invented cup.
const TrophyImage = ({ league, className = "w-24 h-24 sm:w-32 sm:h-32" }) => {
  const [failed, setFailed] = useState(null);
  const src = getPlayoffTrophyImage(league);
  if (!src || failed === src) return <LeagueLogo league={league} className={className} />;

  return (
    <img
      src={src}
      alt={`${league} Championship Trophy`}
      className={`object-contain drop-shadow-[0_10px_20px_rgba(255,255,255,0.25)] ${className}`}
      onError={(e) => { if (!isImageRetry(e)) setFailed(src); }}
    />
  );
};

export default TrophyImage;
