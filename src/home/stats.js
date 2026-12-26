import { isDefence } from '../utils/production';

/** The season being played, or the last one finished, as a row of numbers. */
export function seasonBits(s, pos) {
  const n = s.games || 0;
  if (pos === 'G') return [
    { v: n, l: 'Games' },
    s.wins != null && { v: `${s.wins}-${s.losses || 0}-${s.otl || 0}`, l: 'Record' },
    { v: s.shots > 0 ? (s.saves / s.shots).toFixed(3).slice(1) : '.000', l: 'Save Percentage', short: 'SV%' },
    { v: n > 0 ? ((s.shots - s.saves) / n).toFixed(2) : '0.00', l: 'Goals Against', short: 'GAA' },
    { v: s.shutouts || 0, l: 'Shutouts' }
  ];
  const d = isDefence(pos), pts = (s.goals || 0) + (s.assists || 0);
  const pct = (a, b) => (b > 0 ? `${((a / b) * 100).toFixed(1)}%` : '0%');
  return [
    { v: n, l: 'Games' }, { v: s.goals || 0, l: 'Goals' }, { v: s.assists || 0, l: 'Assists' },
    d ? { v: s.blocks || 0, l: 'Blocks' } : { v: pts, l: 'Points' },
    { v: s.pim || 0, l: 'PIM', className: pos === 'C' ? 'max-web:hidden' : '' },
    { v: pct(s.goals || 0, s.sog), l: 'Shooting', short: 'S%' },
    pos === 'C' && { v: pct(s.fow, s.fot), l: 'Faceoffs', short: 'FO%' },
    { v: n > 0 ? (pts / n).toFixed(2) : '0.00', l: 'Points a Game', short: 'P/GP' }
  ];
}

/** His playoffs, for the pages that end with them: a recap's numbers. */
export function playoffLine(r, pos) {
  const n = r?.playoffGames || 0;
  if (!n) return [];
  if (pos === 'G') return [
    { v: n, l: 'Games' }, { v: r.playoffShots ? (r.playoffSaves / r.playoffShots).toFixed(3).slice(1) : '.000', l: 'Save %' },
    { v: ((r.playoffShots - r.playoffSaves) / n).toFixed(2), l: 'GAA' }, { v: r.playoffSho || 0, l: 'Shutouts' }
  ];
  const pm = r.playoffPm;
  return [
    { v: n, l: 'Games' }, { v: r.playoffG || 0, l: 'Goals' }, { v: r.playoffA || 0, l: 'Assists' }, { v: (r.playoffG || 0) + (r.playoffA || 0), l: 'Points' },
    isDefence(pos) ? r.playoffBlk != null && { v: r.playoffBlk, l: 'Blocks' } : r.playoffSog != null && { v: r.playoffSog, l: 'Shots' },
    pm != null && { v: pm > 0 ? `+${pm}` : pm, l: '+/-' }
  ].filter(Boolean);
}
