// REAL SWEATERS.
//
// What a club wears: its real jersey, if it's in the list (data/clubJerseys).
// If not, its own colour at home and white on the road, its two colours in the
// stripes and its crest on the chest, all off the club itself (data/teams), so
// any club in the game has one. rink/Sweaters draws them.
import { JERSEYS, jerseyOf } from '../data/jerseys';
import { getOpponentPool, getTeamData, nhlTeams } from '../data/teams';
import { clubJersey } from './jersey';

const WHITE = '#f4f6fa';
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
// Bright enough to be seen on the ice, 3 to 1.
const lit = (hex) => [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => sum + w * (parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) / 255) ** 2.2, 0) > 0.118;
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');
// Too close to white to tell from the other side's road sweater.
const pale = (hex) => Math.hypot(...[1, 3, 5].map(i => 255 - parseInt(hex.slice(i, i + 2), 16))) < 150;

// How far two sweaters' colours are from each other.
const apart = (a, b) => Math.hypot(...[1, 3, 5].map(i => parseInt(a.body.slice(i, i + 2), 16) - parseInt(b.body.slice(i, i + 2), 16)));

function kit(bg, color, home, crests, flag = false) {
  let main = isHex(bg) ? bg : '#1f3a68';
  let other = isHex(color) ? color : WHITE;
  if (pale(main)) [main, other] = pale(other) ? ['#1f3a68', main] : [other, main];
  const body = home ? main : WHITE;
  // A stripe that couldn't be told from the sweater is white.
  let trim = home ? other : main;
  if (Math.abs(luminance(trim) - luminance(body)) < 0.12) trim = home ? WHITE : '#1b2230';
  return {
    body, trim, second: home && trim !== WHITE ? WHITE : other,
    // The colour of the pads' stripes and his helmet's, which a white sweater can't be.
    mark: home ? main : trim,
    pants: main, helmet: home ? main : WHITE, line: luminance(body) < 0.06 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.6)',
    crests, flag,
    // His circle seen from above: the ring inside it, and what's written on it.
    // Black shows nobody's colours on dark ice, so a club in black has its other one.
    ring: home ? (lit(trim) ? trim : WHITE) : luminance(main) < 0.08 && !pale(other) ? other : trim,
    ink: !home ? (luminance(main) < 0.45 ? main : '#111827') : luminance(body) > 0.5 ? '#111827' : '#fff'
  };
}

/** A club's sweater, home or road. */
export function clubKit(teamId, league, home) {
  const team = getTeamData(teamId, league), real = clubJersey(teamId, league, home);
  if (real) {
    const { body, arms, sleeve, trim, second, art, patch } = real;
    // The colleges wear white at home, so the rest of his gear goes by the jersey.
    return { ...kit(team?.bg, team?.color, !pale(body), []), body, arms, sleeve, trim, second, jersey: art, patch, line: luminance(body) < 0.06 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.6)' };
  }
  // NHL.com draws every crest twice, one for dark cloth and one for light.
  const nhl = league === 'NHL' && nhlTeams.some(t => t.id === teamId);
  const crests = [nhl && `/img/nhl/logos/nhl/svg/${teamId}_${home ? 'dark' : 'light'}.svg`, (home && team?.logoDark) || team?.logo].filter(Boolean);
  return { ...kit(team?.bg, team?.color, home, crests), nhl };
}

/** Both clubs in a game. Where nobody's named across from him, it's a club from his own league. */
export function matchKits(team, league, opp, home) {
  const pool = getOpponentPool(league).map(t => t.id).filter(id => id !== team);
  const other = opp || pool[Math.floor(Math.random() * pool.length)], mine = clubKit(team, league, home), theirs = clubKit(other, league, !home);
  // Two dark jerseys, or two light ones, and the other side changes.
  return { mine, theirs: apart(mine, theirs) < 120 ? [theirs, clubKit(other, league, home)].sort((a, b) => apart(mine, b) - apart(mine, a))[0] : theirs };
}

/** The two sweaters at the All-Star weekend. */
export const ALL_STARS = {
  mine: { ...kit('#b45309', '#fde68a', true, []), pants: '#1f2430' },
  theirs: { ...kit('#b45309', '#fde68a', false, []), pants: '#1f2430' }
};

export const NATION = {
  CAN: ['#C8102E', '#FFFFFF'], USA: ['#0A2A66', '#C8102E'], SWE: ['#FECB00', '#005B99'], FIN: ['#003580', '#FFFFFF'], CZE: ['#C8102E', '#11457E'],
  SVK: ['#0B4EA2', '#EE1C25'], RUS: ['#C8102E', '#1C3F94'], SUI: ['#D52B1E', '#FFFFFF'], GER: ['#111111', '#FFCC00'], LAT: ['#8C1D2F', '#FFFFFF'],
  DEN: ['#C8102E', '#FFFFFF'], NOR: ['#BA0C2F', '#00205B'], AUT: ['#C8102E', '#FFFFFF'], FRA: ['#1F3F8F', '#EF4135'], BLR: ['#B3202A', '#00843D'],
  KAZ: ['#00AFCA', '#FEC50C'], SVN: ['#1E5AA8', '#FFFFFF'], GBR: ['#012169', '#C8102E'], ITA: ['#1B5FAA', '#FFFFFF'], CHN: ['#C8102E', '#FFCC00'],
  AUS: ['#0B6B3A', '#FFCD00'], UKR: ['#0057B7', '#FFD700'], JPN: ['#111827', '#BC002D'], KOR: ['#C8102E', '#0A2A66'],
  HUN: ['#C8102E', '#1B7A43'], POL: ['#DC143C', '#FFFFFF'], LTU: ['#1B7A43', '#FDB913'], EST: ['#0072CE', '#111111'], ROU: ['#FCD116', '#002B7F'], NED: ['#F36C21', '#21468B']
};

/** A national team's sweater, from the nation's id and its flag: the real one, home or away (data/jerseys). */
export function nationKit(id, flag, home) {
  const [bg, color] = NATION[id] || ['#1f3a68', WHITE];
  const plain = kit(bg, color, home, [flag].filter(Boolean), true);
  const real = JERSEYS[id]?.[home ? 'home' : 'away'];
  if (!real) return plain;
  const [body, sleeve, stripe, line, pants, helmet] = real;
  const light = luminance(body) > 0.5, dark = [body, stripe, pants].find(c => luminance(c) < 0.45) || '#111827';
  return {
    ...plain, crests: [], flag: false, jersey: jerseyOf(id, home), body, sleeve, trim: stripe, second: line, pants, helmet, mark: light ? dark : body,
    line: luminance(body) < 0.06 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.6)', ring: lit(stripe) && stripe !== body ? stripe : light ? dark : WHITE, ink: light ? dark : '#fff'
  };
}

/** Both national teams in a game. He wears the darker of his two, which shows on the ice, and they wear whichever of theirs is easiest to tell from it. */
export function nationKits(mine, theirs) {
  const both = (t) => [nationKit(t.id, t.flag, true), nationKit(t.id, t.flag, false)];
  const his = both(mine).sort((a, b) => luminance(a.body) - luminance(b.body))[0];
  return { mine: his, theirs: both(theirs).sort((a, b) => apart(his, b) - apart(his, a))[0] };
}
