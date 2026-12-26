// ==========================================
// AWARDS & TROPHIES
//
// Every trophy in the game is a flat drawing in public/img/trophies, one file
// each. A real trophy has a drawing of its own. An award that doesn't have one
// gets the game's own set (own-...), with the league's colour on its base.
// Nothing outside the NHL borrows an NHL trophy.
// ==========================================

const file = (name) => `/img/trophies/${name}.svg`;

// The championship trophies, by league as in LEAGUE_CONFIG.
export const PLAYOFF_TROPHY_IMAGES = {
  NHL:    file('stanley-cup'),
  AHL:    file('calder-cup'),
  ECHL:   file('kelly-cup'),
  OHL:    file('j-ross-robertson-cup'),
  WHL:    file('ed-chynoweth-cup'),
  QMJHL:  file('gilles-courteau-trophy'),
  USHL:   file('clark-cup'),
  BCHL:   file('bchl-championship'),
  NCAA:   file('ncaa-championship'),
  KHL:    file('gagarin-cup'),
  VHL:    file('russian-champion-cup'),
  MHL:    file('kharlamov-cup'),
  SHL:    file('le-mat-trophy'),
  ALLSV:  file('hockeyallsvenskan-championship'),
  LIIGA:  file('kanada-malja'),
  MESTIS: file('mestis-championship'),
  SWISS:  file('swiss-championship'),
  CZECH:  file('czech-extraliga-championship'),
  SLOVAK: file('slovak-extraliga-championship'),
  DEL:    file('del-championship'),
  DEL2:   file('del2-championship'),
  ICEHL:  file('ice-hockey-league-championship'),
  ALPS:   file('alps-hockey-league-championship'),
  MAGNUS: file('coupe-magnus'),
  METAL:  file('danish-championship'),
  EHL:    file('kongepokal'),
  EIHL:   file('eihl-playoff-championship'),
  AIHL:   file('goodall-cup'),
  // Not a league: the Memorial Cup, where a season review opens with it.
  MEM:    file('memorial-cup')
};

// A league whose trophy isn't drawn gets the plain champions' cup.
export const getPlayoffTrophyImage = (league) => PLAYOFF_TROPHY_IMAGES[league] || file('own-champion-silver');

export const MEDAL_IMAGES = { gold: file('medal-gold'), silver: file('medal-silver'), bronze: file('medal-bronze') };

// The awards with a trophy of their own, by words that only appear in that
// name. The first match wins.
const TROPHIES = [
  // The one cup that's written into the awards beside the season's trophies.
  ['Memorial Cup', 'memorial-cup'],
  // NHL
  ['Hart Trophy', 'hart-trophy'], ['Art Ross', 'art-ross-trophy'], ['Maurice Richard', 'maurice-richard-trophy'],
  ['Norris Trophy', 'norris-trophy'], ['Vezina', 'vezina-trophy'], ['Calder Trophy', 'calder-trophy'],
  ['Conn Smythe', 'conn-smythe-trophy'], ['Ted Lindsay', 'ted-lindsay-award'], ['Selke', 'selke-trophy'],
  ['Lady Byng', 'lady-byng-trophy'], ['Jennings', 'jennings-trophy'], ['Masterton', 'masterton-trophy'],
  ['King Clancy', 'king-clancy-trophy'], ['Messier', 'messier-leadership-award'], ["Presidents' Trophy", 'presidents-trophy'],
  // AHL
  ['Les Cunningham', 'les-cunningham-award'], ['Sollenberger', 'john-b-sollenberger-trophy'], ['Willie Marshall', 'willie-marshall-award'],
  ['Eddie Shore', 'eddie-shore-award'], ['Baz Bastien', 'baz-bastien-award'], ['Garrett Memorial', 'red-garrett-award'],
  ['Kilpatrick', 'macgregor-kilpatrick-trophy'], ['Fred T. Hunt', 'fred-t-hunt-award'], ['Yanick Dupr', 'yanick-dupre-award'],
  ['Butterfield', 'jack-a-butterfield-trophy'],
  // ECHL
  ['ECHL Most Valuable Player', 'echl-most-valuable-player'], ['ECHL Top Scorer', 'echl-top-scorer'],
  ['ECHL Defenceman of the Year', 'echl-defenceman-of-the-year'], ['Nick Vitucci', 'nick-vitucci-award'],
  ['John A. Daley', 'john-a-daley-memorial-trophy'], ['June M. Kelly', 'june-m-kelly-award'], ['Brabham Cup', 'brabham-cup'],
  // OHL
  ['Red Tilson', 'red-tilson-trophy'], ['Eddie Powers', 'eddie-powers-memorial-trophy'], ['Max Kaminsky', 'max-kaminsky-trophy'],
  ['Jim Rutherford', 'jim-rutherford-trophy'], ['Emms Family', 'emms-family-award'], ['Wayne Gretzky 99', 'wayne-gretzky-99-award'],
  ['Hamilton Spectator', 'hamilton-spectator-trophy'], ['William Hanley', 'william-hanley-trophy'], ['Mickey Renaud', 'mickey-renaud-captains-trophy'],
  // WHL
  ['Four Broncos', 'four-broncos-memorial-trophy'], ['Bob Clarke', 'bob-clarke-trophy'], ['Bill Hunter', 'bill-hunter-trophy'],
  ['Del Wilson', 'del-wilson-trophy'], ['Jim Piggott', 'jim-piggott-memorial-trophy'], ['WHL Playoff MVP', 'whl-playoff-mvp'],
  ['Scotty Munro', 'scotty-munro-memorial-trophy'], ['Brad Hornung', 'brad-hornung-trophy'], ['Doug Wickenheiser', 'doug-wickenheiser-trophy'],
  // QMJHL. The Swiss league has a Jacques Plante Trophy too.
  ['Michel Brière', 'michel-briere-trophy'], ['Jean Béliveau', 'jean-beliveau-trophy'], ['Émile Bouchard', 'emile-bouchard-trophy'],
  ['Jacques Plante Trophy (QMJHL', 'jacques-plante-trophy'], ['RDS Cup', 'rds-cup'], ['Guy Lafleur', 'guy-lafleur-trophy'],
  ['Jean Rougeau', 'jean-rougeau-trophy'], ['Guy Carbonneau', 'guy-carbonneau-trophy'], ['David Desharnais', 'david-desharnais-trophy']
];

// Everything else, by what the award is for. The names carry it in brackets
// ("Salming Trophy (SHL Best Defenceman)"), so a named award with no drawing
// lands on the right one. Coaches' awards are written by name alone.
const OWN = [
  [/coach|jack adams|pieri|brophy|leyden|mccallum|lapointe/i, 'coach'],
  [/kultainen kypärä|guldhjälmen/i, 'helmet'],
  [/golden stick/i, 'stick'],
  [/playoff mvp/i, 'playoffmvp'],
  [/defensive forward/i, 'defensivefwd'],
  [/sportsman/i, 'sportsman'],
  [/rookie|youngster/i, 'rookie'],
  [/goaltender/i, 'goalie'],
  [/defenceman/i, 'dman'],
  [/goalscorer|sniper/i, 'goals'],
  [/scorer|scoring|forward of the year/i, 'scoring'],
  // The coach's trophy case says it by the trophy's name alone.
  [/regular.season|continental cup|lindblad|pouzar|boileau|coffey|anderson cup|newman reid/i, 'regular'],
  [/valuable|player of the year|best player|top player/i, 'mvp']
];

// The colour on the base.
const COLOURS = [
  [/SHL|Allsvenskan|Hockeyettan|Nationell|Swedish/, 'yellow'],
  [/Liiga|Mestis|SM-sarja|Suomi|QMJHL|EHL|Norway|HockeyLiga1/, 'blue'],
  [/KHL|VHL|MHL|National League|Swiss|Denmark|Metal|1\. Division|OHL|ICEHL|AlpsHL/, 'red'],
  [/NCAA|College|Mike Richter|Tim Taylor|Slovak|Magnus|EIHL|AHL|WHL/, 'navy'],
  [/USHL|BCHL|Extraliga|SPHL|Czech/, 'crimson']
];
const ONE_COLOUR = { coach: 'silver', stick: 'red' };

// The picture for an award, or null for one that isn't a trophy: an All-Star
// or All-American team is a selection, so it stays as text.
export const getAwardImage = (name) => {
  const n = String(name || '');
  if (!n || /\ball-(star|american|rookie)/i.test(n)) return null;
  const real = TROPHIES.find(([words]) => n.includes(words));
  if (real) return file(real[1]);
  const own = OWN.find(([words]) => words.test(n));
  if (!own) return null;
  const colour = ONE_COLOUR[own[1]] || COLOURS.find(([words]) => words.test(n))?.[1] || 'silver';
  return file(`own-${own[1]}-${colour}`);
};
