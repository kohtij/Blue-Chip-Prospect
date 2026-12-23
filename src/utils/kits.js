// REAL SWEATERS.
//
// What a club wears: its own colour at home and white on the road, its two
// colours in the stripes and its crest on the chest. Everything comes off the
// club itself (data/teams), so any club in the game has one. A national team
// wears its flag. rink/Sweaters draws them.
import { getTeamData, nhlTeams } from '../data/teams';

const WHITE = '#f4f6fa';
const luminance = (hex) => {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c || '');

function kit(bg, color, home, crests, flag = false) {
  const main = isHex(bg) ? bg : '#1f3a68';
  const other = isHex(color) ? color : WHITE;
  const body = home ? main : WHITE;
  // A stripe that couldn't be told from the sweater is white.
  let trim = home ? other : main;
  if (Math.abs(luminance(trim) - luminance(body)) < 0.12) trim = home ? WHITE : '#1b2230';
  return {
    body, trim, second: home && trim !== WHITE ? WHITE : other,
    // The colour of the pads' stripes and his helmet's, which a white sweater can't be.
    mark: home ? main : trim,
    pants: main, helmet: home ? main : WHITE, line: luminance(body) < 0.06 ? 'rgba(255,255,255,0.28)' : 'rgba(0,0,0,0.6)',
    crests, flag
  };
}

/** A club's sweater, home or road. */
export function clubKit(teamId, league, home) {
  const team = getTeamData(teamId, league);
  // NHL.com draws every crest twice, one for dark cloth and one for light.
  const nhl = league === 'NHL' && nhlTeams.some(t => t.id === teamId);
  const crests = [nhl && `/img/nhl/logos/nhl/svg/${teamId}_${home ? 'dark' : 'light'}.svg`, team?.logo].filter(Boolean);
  return { ...kit(team?.bg, team?.color, home, crests), nhl };
}

const NATION = {
  CAN: ['#C8102E', '#FFFFFF'], USA: ['#0A2A66', '#C8102E'], SWE: ['#FECB00', '#005B99'], FIN: ['#003580', '#FFFFFF'], CZE: ['#C8102E', '#11457E'],
  SVK: ['#0B4EA2', '#EE1C25'], RUS: ['#C8102E', '#1C3F94'], SUI: ['#D52B1E', '#FFFFFF'], GER: ['#111111', '#FFCC00'], LAT: ['#8C1D2F', '#FFFFFF'],
  DEN: ['#C8102E', '#FFFFFF'], NOR: ['#BA0C2F', '#00205B'], AUT: ['#C8102E', '#FFFFFF'], FRA: ['#1F3F8F', '#EF4135'], BLR: ['#B3202A', '#00843D'],
  KAZ: ['#00AFCA', '#FEC50C'], SVN: ['#1E5AA8', '#FFFFFF'], GBR: ['#012169', '#C8102E'], ITA: ['#1B5FAA', '#FFFFFF'], CHN: ['#C8102E', '#FFCC00'],
  AUS: ['#0B6B3A', '#FFCD00'], UKR: ['#0057B7', '#FFD700'], JPN: ['#111827', '#BC002D'], KOR: ['#C8102E', '#0A2A66']
};

/** A national team's sweater, from the nation's id and its flag. */
export function nationKit(id, flag, home) {
  const [bg, color] = NATION[id] || ['#1f3a68', WHITE];
  return kit(bg, color, home, [flag].filter(Boolean), true);
}
