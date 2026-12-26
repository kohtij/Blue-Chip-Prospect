// What's behind the net: the stands, the glass and the boards.
import { memo, useContext } from 'react';
import { Sides } from './sides';
const rand = (s) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const SKIN = ['#E9C3A0', '#D9A982', '#B98760', '#8A5E40', '#F0D0B2'];
const CROWD = (() => {
  const r = rand(7); const out = [];
  [-31, -24.4, -17.8, -11.2, -4.6, 2, 8.6, 15.2, 21.8, 28.4].forEach((y, row) => {
    for (let x = row % 2 ? 1.4 : -1.5; x < 102; x += 5.8) out.push({ x, y: y + r() - 0.5, c: Math.floor(r() * 9), s: SKIN[Math.floor(r() * 5)], hat: r() < 0.45 ? Math.floor(r() * 4) : -1 });
  });
  return out;
})();
export default memo(function Arena({ y = 0 }) {
  const { mine, theirs } = useContext(Sides);
  const home = mine.ring; const away = theirs.ring;
  const cloth = [home, home, home, '#14120E', '#14120E', '#E8EDF2', '#7D8A97', '#5B6876', away];
  const hats = [home, away, '#14120E', '#ffffff'];
  return (
    <g transform={`translate(0 ${y})`}>
      <rect x="0" y="-30" width="100" height="81" fill="#25323F" />
      {CROWD.map((p, i) => (
        <g key={i} transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}>
          <path d="M -2.6 8 V 4.6 Q -2.4 2.7 0 2.7 Q 2.4 2.7 2.6 4.6 V 8 Z" fill={cloth[p.c]} />
          <circle cy="1" r="1.75" fill={p.s} />
          {p.hat >= 0 && <path d="M -1.8 0.7 A 1.8 1.8 0 0 1 1.8 0.7 Z" fill={hats[p.hat]} />}
        </g>
      ))}
      <rect x="0" y="-30" width="100" height="81" fill="#1B2733" opacity="0.42" />
      <rect x="0" y="3" width="100" height="32" fill="#DCEBF7" opacity="0.13" />
      <path d="M 0 3 H 100" stroke="#EAF3FA" strokeWidth="0.7" />
      {[7, 28.5, 50, 71.5, 93].map(x => <path key={x} d={`M ${x} 3 V 35`} stroke="#EAF3FA" strokeWidth="0.8" />)}
      <path d="M 11 34 L 20 5 H 24 L 15 34 Z M 76 34 L 85 5 H 87 L 78 34 Z" fill="#ffffff" opacity="0.14" />
      <rect x="0" y="35" width="100" height="16" fill="#F4F7FA" />
      <rect x="0" y="34" width="100" height="2.2" fill={home} />
      <rect x="0" y="48" width="100" height="3" fill="#FFC61A" />
      <rect x="0" y="51" width="100" height="1" fill="#C9D6E2" />
    </g>
  );
});
