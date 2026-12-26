// What a retired number hangs in, set by hand from the banners each NHL club
// really puts up: the cloth, the words, the outline of the number, and the
// stripes at its foot. Any other club's come out of its two colours.
import { clubLook } from '../utils/clubLook';

const BANNERS = {
  ANA: ['#F47A38', '#111111', '#FFFFFF', ['#111111', '#B9975B']],
  BOS: ['#FFB81C', '#111111', '#FFFFFF', ['#111111', '#FFFFFF']],
  BUF: ['#003087', '#FFFFFF', '#FFB81C', ['#FFB81C', '#FFFFFF']],
  CGY: ['#C8102E', '#FFFFFF', '#F1BE48', ['#F1BE48', '#FFFFFF']],
  CAR: ['#CC0000', '#FFFFFF', '#111111', ['#111111', '#FFFFFF']],
  CHI: ['#CF0A2C', '#FFFFFF', '#111111', ['#111111', '#FFFFFF']],
  COL: ['#6F263D', '#FFFFFF', '#236192', ['#236192', '#A2AAAD']],
  CBJ: ['#002654', '#FFFFFF', '#CE1126', ['#CE1126', '#FFFFFF']],
  DAL: ['#006847', '#FFFFFF', '#111111', ['#8F8F8C', '#111111']],
  DET: ['#CE1126', '#FFFFFF', '#8E0B1A', ['#FFFFFF']],
  EDM: ['#00205B', '#FFFFFF', '#FF4C00', ['#FF4C00', '#FFFFFF']],
  FLA: ['#C8102E', '#FFFFFF', '#041E42', ['#041E42', '#B9975B']],
  LAK: ['#111111', '#FFFFFF', '#7D868C', ['#A2AAAD', '#FFFFFF']],
  MIN: ['#154734', '#FFFFFF', '#A6192E', ['#A6192E', '#DDCBA4']],
  MTL: ['#AF1E2D', '#FFFFFF', '#192168', ['#FFFFFF', '#192168']],
  NSH: ['#FFB81C', '#041E42', '#FFFFFF', ['#041E42', '#FFFFFF']],
  NJD: ['#CE1126', '#FFFFFF', '#111111', ['#111111', '#FFFFFF']],
  NYI: ['#00539B', '#FFFFFF', '#F47D30', ['#F47D30', '#FFFFFF']],
  NYR: ['#0038A8', '#FFFFFF', '#CE1126', ['#CE1126', '#FFFFFF']],
  OTT: ['#C8102E', '#FFFFFF', '#111111', ['#111111', '#B79257']],
  PHI: ['#F74902', '#111111', '#FFFFFF', ['#111111', '#FFFFFF']],
  PIT: ['#111111', '#FCB514', '#4A3A0C', ['#FCB514', '#FFFFFF']],
  SJS: ['#006D75', '#FFFFFF', '#111111', ['#EA7200', '#111111']],
  SEA: ['#001628', '#99D9D9', '#355464', ['#99D9D9', '#E9072B']],
  STL: ['#002F87', '#FFFFFF', '#FCB514', ['#FCB514', '#FFFFFF']],
  TBL: ['#002868', '#FFFFFF', '#5C7FB8', ['#FFFFFF']],
  TOR: ['#00205B', '#FFFFFF', '#5472A8', ['#FFFFFF']],
  UTA: ['#6CACE4', '#111111', '#FFFFFF', ['#111111', '#FFFFFF']],
  VAN: ['#00205B', '#FFFFFF', '#00843D', ['#00843D', '#FFFFFF']],
  VGK: ['#B4975A', '#111111', '#FFFFFF', ['#333F42', '#C8102E']],
  WPG: ['#041E42', '#FFFFFF', '#AC162C', ['#7B9BC4', '#AC162C']],
  WSH: ['#C8102E', '#FFFFFF', '#041E42', ['#041E42', '#FFFFFF']]
};

/** { cloth, words, edge, stripes } */
export function bannerColours(team, league) {
  const b = league === 'NHL' && BANNERS[team];
  if (b) return { cloth: b[0], words: b[1], edge: b[2], stripes: b[3] };
  const look = clubLook(team, league);
  return { cloth: look.bg, words: look.fg, edge: look.edge, stripes: ['#FFFFFF', look.edge === '#FFFFFF' ? look.deep.bg : look.edge] };
}
