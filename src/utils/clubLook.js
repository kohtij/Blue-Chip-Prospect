// A CLUB'S COLOUR AND CREST, HOME ICE.
//
// The club's colour is where the game tells you something, and black is where
// you press. So a club that plays in black wears its other colour here, and
// what's written on it is whichever of white and black can be read.
import { getTeamData, nhlTeams } from '../data/teams';
import { readableOn } from './a11y';
import { JERSEYS } from '../data/jerseys';
import { NATION } from './kits';

const INK = '#14120E';
const parts = (hex) => (/^#[0-9a-f]{6}$/i.test(hex || '') ? [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)) : null);
const black = (hex) => parts(hex)?.every(c => c < 32);
const pale = (hex) => parts(hex)?.every(c => c > 215);
const red = (hex) => { const [r, g, b] = parts(hex); return r > 140 && g < 90 && b < 90; };
const light = (hex) => { const [r, g, b] = parts(hex); return (0.2126 * r ** 2.2 + 0.7152 * g ** 2.2 + 0.0722 * b ** 2.2) / 255 ** 2.2; };
const shade = (hex, k) => '#' + parts(hex).map(c => Math.min(255, Math.round(k > 1 ? c * k + 14 : c * k)).toString(16).padStart(2, '0')).join('');
const apart = (a, b) => { const [hi, lo] = [light(a), light(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05) > 1.7; };
const usable = (hex) => parts(hex) && !black(hex) && !pale(hex);

// Where the crest is inside NHL.com's drawing, which has a lot of room round it.
const BOX = {
  ANA: '194,64,571,511', BOS: '199,39,562,562', BUF: '198,38,563,563', CAR: '143,116,674,408',
  CBJ: '178,58,604,523', CGY: '204,86,551,467', CHI: '194,71,571,497', COL: '194,83,573,474',
  DAL: '143,43,673,554', DET: '139,67,682,507', EDM: '196,36,569,569', FLA: '238,50,484,541',
  LAK: '117,87,727,466', MIN: '142,101,675,438', MTL: '148,92,663,456', NJD: '218,52,523,535',
  NSH: '167,133,626,373', NYI: '213,63,533,515', NYR: '229,78,502,483', OTT: '147,55,665,530',
  PHI: '194,120,572,399', PIT: '199,52,563,536', SEA: '266,52,429,537', SJS: '158,50,644,539',
  STL: '202,100,557,440', TBL: '192,52,575,537', TOR: '220,30,519,579', UTA: '132,64,696,513',
  VAN: '190,46,579,549', VGK: '273,41,414,558', WPG: '190,30,579,579', WSH: '120,89,719,461'
};

function ground(...colours) {
  const bg = colours.find(usable) || '#2E3B4A';
  const words = (c) => (readableOn(c, '#FFFFFF') === '#FFFFFF' ? '#FFFFFF' : INK);
  // The colour beside it: the club's other one, unless that's red, which would
  // say something is wrong, or its own a shade darker.
  const other = colours.find(c => c !== bg && usable(c) && !red(c) && words(c) === '#FFFFFF');
  const deep = other || (words(bg) === INK ? '#14385A' : shade(bg, light(bg) < 0.03 ? 1.75 : 0.68));
  // What a sweater number is outlined in: the club's other colour if it shows, or black.
  const edge = colours.find(c => c !== bg && parts(c) && !pale(c) && apart(c, bg)) || INK;
  return { bg, fg: words(bg), edge, deep: { bg: deep, fg: words(deep) } };
}

/** { bg, fg, crest }: the panel's colour, the words on it, and the crest that reads on it. */
export function clubLook(teamId, league) {
  const team = getTeamData(teamId, league);
  const look = ground(team?.bg, team?.color);
  return { ...look, crest: crestOn(teamId, league, look.fg === '#FFFFFF' || teamId === 'ANA') };
}

/** On an offer card, which has green and red beside it, a green club wears a darker green. */
export function offerLook(teamId, league) {
  const look = clubLook(teamId, league);
  const [r, g, b] = parts(look.bg);
  return g > 80 && g > r * 1.35 && g > b * 1.15 && light(look.bg) < 0.3 ? { ...look, bg: shade(look.bg, 0.55), fg: '#FFFFFF' } : look;
}

/** The same for a national team, with its flag. */
export function nationLook(id, flag) {
  const { crest: badge, boxed, home } = JERSEYS[id] || {};
  // badge is what's on the front of its sweater (data/jerseys). boxed is one drawn on white, for a white ground only.
  return { ...ground(...(NATION[id] || ['#1f3a68', '#FFFFFF'])), flag, sweater: home || null, badge, boxed };
}

/** A club's crest, for a dark ground or a light one. Only the NHL's come in both. */
export function crestOn(teamId, league, dark) {
  if (league !== 'NHL' || !nhlTeams.some(t => t.id === teamId)) return getTeamData(teamId, league)?.logo || null;
  return `/img/nhl/logos/nhl/svg/${teamId}_${dark ? 'dark' : 'light'}.svg${BOX[teamId] ? `#svgView(viewBox(${BOX[teamId]}))` : ''}`;
}
