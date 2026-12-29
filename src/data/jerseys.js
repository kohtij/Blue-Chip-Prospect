// WHAT EACH NATIONAL TEAM WEARS.
//
// The jerseys themselves are drawn in public/img/jerseys, one home and one away
// for each team, crest and all (jerseyOf). They follow the jersey pictures on
// each team's Wikipedia page, 2021 to 2026, and photos for Lithuania and Romania.
//
// crest is the federation's, for the dashboards. ink is the colour of the C or
// the A on the home jersey. home and away are the colours of what the drawings
// leave out, a player's arms and legs on the ice: the body, the top of the
// sleeves (null when it's the body's), the sleeves' stripe and the line in it,
// the pants, the helmet.
//
// The ones in /img/crests are cut out of the box they come in, or drawn again.
const W = '#FFFFFF';

/** The drawing of a team's jersey, home or away. */
export const jerseyOf = (id, home = true) => `/img/jerseys/${id}_${home ? 'home' : 'away'}.svg`;

export const JERSEYS = {
  CAN: { crest: '/img/crests/canada.png', ink: '#CA2434', home: [W, null, '#CA2434', W, '#14171B', '#14171B'], away: ['#CA2434', null, W, '#CA2434', '#14171B', '#14171B'] },
  USA: { crest: '/img/wiki/wikipedia/commons/1/1d/United_States_national_ice_hockey_team_logo_white_background.svg', ink: W, home: [W, null, '#1C2789', '#B8141B', '#1C2789', W], away: ['#1C2789', null, W, '#B8141B', '#1C2789', W] },
  SWE: { crest: '/img/crests/sweden_blue.svg', ink: '#232D61', home: ['#FED845', null, '#232D61', '#FED845', '#232D61', '#232D61'], away: ['#232D61', null, '#FED845', '#232D61', '#232D61', '#232D61'] },
  FIN: { crest: '/img/wiki/wikipedia/en/e/e5/Finland_national_ice_hockey_team_logo.svg', ink: '#21274E', home: [W, null, '#2F3C70', '#21274E', '#181A39', '#181A39'], away: ['#181A39', null, '#2F3C70', '#21274E', '#181A39', '#181A39'] },
  CZE: { crest: '/img/crests/czechia.png', ink: W, home: [W, '#A21E24', '#A21E24', '#2A3570', '#A21E24', '#000080'], away: ['#A21E24', W, W, '#2A3570', '#A21E24', '#000080'] },
  SVK: { crest: '/img/wiki/wikipedia/commons/d/d2/Coat_of_arms_of_Slovakia.svg', ink: W, home: [W, '#3A4D92', '#A21E24', '#A21E24', '#3A4D92', '#3A4D92'], away: ['#3A4D92', W, '#A21E24', '#A21E24', '#3A4D92', '#3A4D92'] },
  RUS: { crest: '/img/wiki/wikipedia/commons/thumb/2/29/Coat_of_Arms_of_the_Russian_Federation_2.svg/500px-Coat_of_Arms_of_the_Russian_Federation_2.svg.png', ink: W, home: ['#A21E24', null, W, '#A21E24', '#A21E24', '#A21E24'], away: [W, null, '#A21E24', W, '#A21E24', '#A21E24'] },
  SUI: { crest: '/img/wiki/wikipedia/commons/f/fa/Switzerland_national_ice_hockey_team_logo_2017.png', ink: W, home: ['#C02033', null, '#971B27', '#971B27', '#181818', W], away: [W, null, '#C02033', '#C02033', '#181818', W] },
  GER: { crest: '/img/wiki/wikipedia/commons/d/da/Coat_of_arms_of_Germany.svg', ink: W, home: [W, '#1C1B1C', '#A21E24', '#EBA733', '#1C1B1C', '#1C1B1C'], away: ['#1C1B1C', '#EBA733', '#A21E24', '#A21E24', '#1C1B1C', '#1C1B1C'] },
  LAT: { crest: '/img/wiki/wikipedia/en/thumb/5/50/Latvia_national_ice_hockey_team_logo.svg/500px-Latvia_national_ice_hockey_team_logo.svg.png', ink: '#68273D', home: [W, null, '#68273D', '#4C2D35', '#68273D', '#68273D'], away: ['#68273D', W, W, '#BABABA', '#68273D', '#68273D'] },
  DEN: { crest: '/img/wiki/wikipedia/en/1/1c/Denmark_national_ice_hockey_team_logo.svg', ink: W, home: [W, '#A21E24', '#A21E24', W, '#A21E24', '#A21E24'], away: ['#A21E24', W, W, '#A21E24', '#A21E24', '#A21E24'] },
  NOR: { crest: '/img/wiki/wikipedia/en/2/24/NIHF-logo.png', ink: '#232D61', home: [W, '#232D61', '#A21E24', '#232D61', '#232D61', W], away: ['#A21E24', '#232D61', W, '#232D61', '#232D61', W] },
  AUT: { crest: '/img/wiki/wikipedia/commons/thumb/4/4a/Coat_of_arms_of_Austria.svg/500px-Coat_of_arms_of_Austria.svg.png', ink: W, home: [W, '#14171B', '#A21E24', '#8C1824', '#14171B', '#14171B'], away: ['#A21E24', '#14171B', W, '#C7C7C7', '#14171B', '#14171B'] },
  FRA: { crest: '/img/wiki/wikipedia/en/3/3f/France_national_ice_hockey_team.svg', ink: '#27326B', home: [W, null, '#BFC4D6', W, '#002B56', W], away: ['#27326B', '#2C2F3D', '#6D7497', '#27326B', '#002B56', W] },
  BLR: { crest: '/img/wiki/wikipedia/commons/thumb/4/48/Coat_of_arms_of_Belarus_%282020%E2%80%93present%29.svg/500px-Coat_of_arms_of_Belarus_%282020%E2%80%93present%29.svg.png', ink: W, home: [W, '#D01533', '#D01533', W, '#CF1532', '#CF1532'], away: ['#D01533', null, W, '#D01533', '#CF1532', '#CF1532'] },
  KAZ: { crest: '/img/wiki/wikipedia/commons/thumb/0/0c/Emblem_of_Kazakhstan_%283D%29.svg/500px-Emblem_of_Kazakhstan_%283D%29.svg.png', ink: W, home: [W, '#2F64A9', W, W, '#2F64A9', '#2F64A9'], away: ['#2F64A9', null, '#2F64A9', '#2F64A9', '#2F64A9', '#2F64A9'] },
  SVN: { crest: '/img/wiki/wikipedia/en/2/2a/Hockey_Federation_of_Slovenia.png', ink: '#3A4D92', home: [W, '#9ACC5D', '#B1BAD8', '#8F9CC8', '#002B56', W], away: ['#3A4D92', null, '#4E6887', '#8DBE5C', '#002B56', W] },
  GBR: { crest: '/img/wiki/wikipedia/en/e/e3/GreatBritainIceHockey.png', ink: '#232D61', home: [W, null, '#232D61', '#A21E24', '#232D61', '#232D61'], away: ['#232D61', null, W, '#A21E24', '#232D61', '#232D61'] },
  ITA: { crest: '/img/crests/italy.png', ink: '#1D2B61', home: [W, null, '#1D2B61', '#008C45', '#0D438F', '#0D438F'], away: ['#1D2B61', '#0D438F', W, '#008C45', '#0D438F', '#0D438F'] },
  CHN: { crest: '/img/wiki/wikipedia/en/c/c2/China_national_ice_hockey_team_logo.png', ink: '#8E1A2A', home: [W, null, '#FFC82D', '#8E1A2A', '#C02033', '#C02033'], away: ['#C02033', null, '#FFC82D', '#8E1A2A', '#C02033', '#C02033'] },
  AUS: { crest: '/img/crests/australia_green.svg', ink: '#091E21', home: [W, null, '#FC9D1B', '#091E21', '#091E21', W], away: ['#66937C', null, '#F9E061', W, '#091E21', W] },
  UKR: { crest: '/img/wiki/wikipedia/commons/1/17/Ukr_hckylogo.png', ink: '#3842D7', home: ['#FED000', null, '#3842D7', '#3842D7', '#3842D7', '#3842D7'], away: ['#3842D7', null, '#FED000', '#FED000', '#3842D7', '#3842D7'] },
  JPN: { crest: '/img/wiki/wikipedia/commons/a/ae/Japan_national_ice_hockey_team_2015.png', ink: W, home: [W, '#C02033', '#C02033', W, '#1C1B1C', '#1C1B1C'], away: ['#1C1B1C', '#C02033', '#C02033', '#1C1B1C', '#1C1B1C', '#1C1B1C'] },
  KOR: { crest: '/img/wiki/wikipedia/en/7/7d/South_Korea_national_ice_hockey_team_logo.svg', ink: W, home: ['#004D97', null, '#D21C2B', '#D21C2B', '#013972', '#004D97'], away: [W, null, '#004D97', '#004D97', '#013972', '#004D97'] },
  HUN: { crest: '/img/wiki/wikipedia/commons/thumb/3/34/Coat_of_arms_of_Hungary.svg/250px-Coat_of_arms_of_Hungary.svg.png', ink: '#237A33', home: [W, '#237A33', '#EB2027', '#237A33', '#14171B', '#14171B'], away: ['#EB2027', '#237A33', W, '#237A33', '#14171B', '#14171B'] },
  POL: { crest: '/img/wiki/wikipedia/commons/c/c9/Herb_Polski.svg', ink: W, home: [W, null, '#E22727', W, '#E22727', W], away: ['#E22727', null, W, '#E22727', '#E22727', '#E22727'] },
  LTU: { crest: '/img/crests/lithuania_columns.svg', ink: '#1A1A18', home: ['#FED000', null, '#FED000', '#FED000', '#1A1A18', '#1A1A18'], away: ['#CC0634', null, '#CC0634', '#CC0634', '#1A1A18', '#1A1A18'] },
  EST: { crest: '/img/wiki/wikipedia/en/8/8f/Estonia_national_ice_hockey_team_logo_%28current%29.png', ink: W, home: [W, '#004C99', '#004C99', '#1C1B1C', '#1C1B1C', W], away: ['#004C99', '#1C1B1C', '#1C1B1C', '#004C99', '#1C1B1C', W] },
  ROU: { crest: '/img/crests/romania_blue.png', ink: W, home: ['#FFD600', '#1F1D5E', '#1F1D5E', '#D60428', '#1F1D5E', '#1F1D5E'], away: ['#D60428', '#1F1D5E', '#1F1D5E', '#FFD600', '#1F1D5E', '#1F1D5E'] },
  NED: { crest: '/img/wiki/wikipedia/en/d/d7/Netherlands_national_ice_hockey_team_emblem.svg', ink: '#001B41', home: [W, null, '#001B41', W, '#001B41', '#001B41'], away: ['#001B41', null, '#E74C0A', '#001B41', '#001B41', '#001B41'] }
};
