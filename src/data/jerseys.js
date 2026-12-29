// WHAT EACH NATIONAL TEAM WEARS.
//
// crest is the one on the front of the jersey, or the federation's own where
// the jersey has only a word on it. home and away are the real jerseys: the
// body, the shoulders (null when they're the body's colour), the stripes, the
// thin line in them, the pants and the helmet. Read off the jersey pictures on
// each team's Wikipedia page, 2021 to 2026, and off SportsLogos.net for Czechia.
// Lithuania and Romania have no picture, so theirs are the colours they play in.
// Sweden's three crowns and Australia's kangaroo are cut out of the coloured box
// they come in, and crestAway is the one on the away jersey.
const W = '#FFFFFF';

export const JERSEYS = {
  CAN: { crest: '/img/sl/logos/62/1646/full/0mh1ag6k01rx9was0qgkw04az.gif', boxed: true, home: [W, null, '#CA2434', W, '#14171B', '#14171B'], away: ['#CA2434', null, W, '#CA2434', '#14171B', '#14171B'] },
  USA: { crest: '/img/wiki/wikipedia/commons/1/1d/United_States_national_ice_hockey_team_logo_white_background.svg', home: [W, null, '#1C248A', '#C8202F', '#1C248A', W], away: ['#1B268A', null, W, '#C8202F', '#1C248A', W] },
  SWE: { crest: '/img/crests/sweden_blue.svg', crestAway: '/img/crests/sweden_yellow.svg', home: ['#FED845', null, '#232D61', '#FED845', '#232D61', '#232D61'], away: ['#232D61', null, '#FED845', '#232D61', '#232D61', '#232D61'] },
  FIN: { crest: '/img/wiki/wikipedia/en/e/e5/Finland_national_ice_hockey_team_logo.svg', home: [W, null, '#2F3C70', '#181A39', '#181A39', '#181A39'], away: ['#181A39', null, '#2F3C70', W, '#181A39', '#181A39'] },
  CZE: { crest: '/img/sl/logos/62/1650/full/3377__czech_republic-primary-2019.png', boxed: true, home: [W, '#1D2F5E', '#D7141A', '#1D2F5E', '#1D2F5E', '#1D2F5E'], away: ['#D7141A', '#1D2F5E', W, '#1D2F5E', '#1D2F5E', '#1D2F5E'] },
  SVK: { crest: '/img/wiki/wikipedia/commons/d/d2/Coat_of_arms_of_Slovakia.svg', home: [W, '#3A4D92', '#3A4D92', '#CF152D', '#3A4D92', '#3A4D92'], away: ['#3A4D92', W, W, '#CF152D', '#3A4D92', '#3A4D92'] },
  RUS: { crest: '/img/wiki/wikipedia/commons/thumb/2/29/Coat_of_Arms_of_the_Russian_Federation_2.svg/500px-Coat_of_Arms_of_the_Russian_Federation_2.svg.png', home: ['#A21E24', null, W, '#A21E24', '#A21E24', '#A21E24'], away: [W, null, '#A21E24', W, '#A21E24', '#A21E24'] },
  SUI: { crest: '/img/wiki/wikipedia/commons/f/fa/Switzerland_national_ice_hockey_team_logo_2017.png', home: ['#C02033', null, W, '#C02033', '#181818', W], away: [W, null, '#C02033', W, '#181818', W] },
  GER: { crest: '/img/wiki/wikipedia/commons/d/da/Coat_of_arms_of_Germany.svg', home: [W, '#1C1B1C', '#A21E24', '#EBA733', '#1C1B1C', '#1C1B1C'], away: ['#1C1B1C', '#EBA733', '#A21E24', '#EBA733', '#1C1B1C', '#1C1B1C'] },
  LAT: { crest: '/img/wiki/wikipedia/en/thumb/5/50/Latvia_national_ice_hockey_team_logo.svg/500px-Latvia_national_ice_hockey_team_logo.svg.png', home: [W, null, '#68273D', W, '#68273D', '#68273D'], away: ['#68273D', null, W, '#68273D', '#68273D', '#68273D'] },
  DEN: { crest: '/img/wiki/wikipedia/en/1/1c/Denmark_national_ice_hockey_team_logo.svg', home: [W, '#A21E24', '#A21E24', W, '#A21E24', '#A21E24'], away: ['#A21E24', W, W, '#A21E24', '#A21E24', '#A21E24'] },
  NOR: { crest: '/img/wiki/wikipedia/en/2/24/NIHF-logo.png', home: [W, null, '#A21E24', '#232D61', '#232D61', W], away: ['#A21E24', null, W, '#232D61', '#232D61', W] },
  AUT: { crest: '/img/wiki/wikipedia/commons/thumb/4/4a/Coat_of_arms_of_Austria.svg/500px-Coat_of_arms_of_Austria.svg.png', home: [W, '#A21E24', '#A21E24', '#14171B', '#14171B', '#14171B'], away: ['#A21E24', W, W, '#14171B', '#14171B', '#14171B'] },
  FRA: { crest: '/img/wiki/wikipedia/en/3/3f/France_national_ice_hockey_team.svg', home: [W, null, '#27326B', '#CF152D', '#002B56', W], away: ['#27326B', null, W, '#CF152D', '#002B56', W] },
  BLR: { crest: '/img/wiki/wikipedia/commons/thumb/4/48/Coat_of_arms_of_Belarus_%282020%E2%80%93present%29.svg/500px-Coat_of_arms_of_Belarus_%282020%E2%80%93present%29.svg.png', home: [W, '#D01533', '#D01533', W, '#CF1532', '#CF1532'], away: ['#D01533', null, W, '#D01533', '#CF1532', '#CF1532'] },
  KAZ: { crest: '/img/wiki/wikipedia/commons/thumb/0/0c/Emblem_of_Kazakhstan_%283D%29.svg/500px-Emblem_of_Kazakhstan_%283D%29.svg.png', home: [W, '#2F64A9', '#2F64A9', '#B89C17', '#2F64A9', '#2F64A9'], away: ['#2F64A9', null, '#B89C17', '#2F64A9', '#2F64A9', '#2F64A9'] },
  SVN: { crest: '/img/wiki/wikipedia/en/2/2a/Hockey_Federation_of_Slovenia.png', home: [W, null, '#3A4D92', '#8CC63F', '#002B56', W], away: ['#3A4D92', null, W, '#8CC63F', '#002B56', W] },
  GBR: { crest: '/img/wiki/wikipedia/en/e/e3/GreatBritainIceHockey.png', home: [W, null, '#232D61', '#CF152D', '#232D61', '#232D61'], away: ['#232D61', null, W, '#CF152D', '#232D61', '#232D61'] },
  ITA: { crest: '/img/sl/logos/62/5698/full/8367__italy-primary-0.png', boxed: true, home: [W, null, '#008C45', '#CD212A', '#0D438F', '#0D438F'], away: ['#1D2B61', null, W, '#CD212A', '#0D438F', '#0D438F'] },
  CHN: { crest: '/img/wiki/wikipedia/en/c/c2/China_national_ice_hockey_team_logo.png', home: [W, null, '#C02033', '#FFC82D', '#C02033', '#C02033'], away: ['#C02033', null, '#FFC82D', '#C02033', '#C02033', '#C02033'] },
  AUS: { crest: '/img/crests/australia_green.svg', crestAway: '/img/crests/australia_yellow.svg', home: [W, null, '#091E21', '#FC9D1B', '#091E21', W], away: ['#66937C', null, W, '#F9E061', '#091E21', W] },
  UKR: { crest: '/img/wiki/wikipedia/commons/1/17/Ukr_hckylogo.png', home: ['#FED000', null, '#3642D4', '#FED000', '#3642D4', '#3642D4'], away: ['#3642D4', null, '#FED000', '#3642D4', '#3642D4', '#3642D4'] },
  JPN: { crest: '/img/wiki/wikipedia/commons/a/ae/Japan_national_ice_hockey_team_2015.png', home: [W, '#C02033', '#C02033', W, '#1C1B1C', '#1C1B1C'], away: ['#1C1B1C', '#C02033', '#C02033', '#1C1B1C', '#1C1B1C', '#1C1B1C'] },
  KOR: { crest: '/img/wiki/wikipedia/en/7/7d/South_Korea_national_ice_hockey_team_logo.svg', home: ['#004D97', null, W, '#CF152D', '#013972', '#004D97'], away: [W, null, '#004D97', '#CF152D', '#013972', '#004D97'] },
  HUN: { crest: '/img/wiki/wikipedia/commons/thumb/3/34/Coat_of_arms_of_Hungary.svg/250px-Coat_of_arms_of_Hungary.svg.png', home: [W, null, '#EB2027', '#237A33', '#14171B', '#14171B'], away: ['#EB2027', null, W, '#237A33', '#14171B', '#14171B'] },
  POL: { crest: '/img/wiki/wikipedia/commons/c/c9/Herb_Polski.svg', home: [W, '#E22727', '#E22727', W, '#E22727', W], away: ['#E22727', W, W, '#E22727', '#E22727', '#E22727'] },
  LTU: { crest: '/img/wiki/wikipedia/commons/thumb/2/2c/Lithuania_national_ice_hockey_team_Logo.png/500px-Lithuania_national_ice_hockey_team_Logo.png', home: [W, null, '#1B7A43', '#FDB913', '#1B7A43', '#1B7A43'], away: ['#1B7A43', null, '#FDB913', '#C1272D', '#1B7A43', '#1B7A43'] },
  EST: { crest: '/img/wiki/wikipedia/en/8/8f/Estonia_national_ice_hockey_team_logo_%28current%29.png', home: [W, '#0072CE', '#0072CE', '#111111', '#111111', W], away: ['#0072CE', '#111111', W, '#111111', '#111111', W] },
  ROU: { crest: '/img/wiki/wikipedia/commons/thumb/7/70/Coat_of_arms_of_Romania.svg/330px-Coat_of_arms_of_Romania.svg.png', home: ['#FCD116', null, '#002B7F', '#CE1126', '#002B7F', '#002B7F'], away: ['#002B7F', null, '#FCD116', '#CE1126', '#002B7F', '#002B7F'] },
  NED: { crest: '/img/wiki/wikipedia/en/d/d7/Netherlands_national_ice_hockey_team_emblem.svg', home: [W, null, '#001B41', '#E74C0A', '#001B41', '#001B41'], away: ['#001B41', null, '#E74C0A', W, '#001B41', '#001B41'] }
};
