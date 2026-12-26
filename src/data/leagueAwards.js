import { EXTRA_LEAGUES } from './euroLeagues';
// Who hands out what, per league.
//
// A table, so every league in LEAGUE_CONFIG has its awards and adding a league
// is adding a row.
//
// An award has its real name, checked against the league's own site or its
// awards list (December 2026), with what it's for in brackets. Where a league
// has no named trophy, or none could be found, the entry is the plain English
// form. Never another league's name, and never the NHL's outside the NHL.

// The awards every league of any size gives out. The seven below were added
// later and are not universal, so they live on the rows of the leagues that
// actually have them and _computeAwards checks before handing one over:
//
//   players       voted by the players rather than the writers
//   defensiveFwd  the best defensive forward
//   sportsman     skill without spending the year in the penalty box
//   teamGoalie    the goalie on the side that conceded fewest
//   perseverance  coming back from a year that ended early
//   community     leadership and what he does away from the rink
//   leadership    leadership, as the room and the league see it
//
const generic = (lg) => ({
  mvp: `${lg} Player of the Year`,
  scoring: `${lg} Top Scorer`,
  goals: `${lg} Leading Goalscorer`,
  dman: `${lg} Defenceman of the Year`,
  goalie: `${lg} Goaltender of the Year`,
  rookie: `${lg} Rookie of the Year`,
  regular: `${lg} Regular Season Champion`,
  defensiveFwd: `${lg} Best Defensive Forward`,
  sportsman: `${lg} Most Sportsmanlike Player`
});

export const LEAGUE_AWARDS = {
  NHL: {
    mvp: 'Hart Trophy',
    scoring: 'Art Ross Trophy',
    goals: 'Maurice Richard Trophy',
    dman: 'Norris Trophy',
    goalie: 'Vezina Trophy',
    rookie: 'Calder Trophy',
    regular: "Presidents' Trophy",
    players: 'Ted Lindsay Award',
    defensiveFwd: 'Frank J. Selke Trophy',
    sportsman: 'Lady Byng Memorial Trophy',
    teamGoalie: 'William M. Jennings Trophy',
    perseverance: 'Bill Masterton Memorial Trophy',
    community: 'King Clancy Memorial Trophy',
    leadership: 'Mark Messier Leadership Award',
    playoffMvp: 'Conn Smythe Trophy'
  },
  AHL: {
    mvp: 'Les Cunningham Award (AHL Most Valuable Player)',
    scoring: 'John B. Sollenberger Trophy (AHL Top Scorer)',
    goals: 'Willie Marshall Award (AHL Leading Goalscorer)',
    dman: 'Eddie Shore Award (AHL Outstanding Defenceman)',
    goalie: 'Baz Bastien Memorial Award (AHL Top Goaltender)',
    rookie: 'Dudley "Red" Garrett Memorial Award (AHL Rookie of the Year)',
    regular: 'Macgregor Kilpatrick Trophy (Regular Season Champ)',
    defensiveFwd: 'AHL Best Defensive Forward',
    sportsman: 'Fred T. Hunt Memorial Award (Sportsmanship and Dedication)',
    community: 'Yanick Dupré Memorial Award (AHL Man of the Year)',
    playoffMvp: 'Jack A. Butterfield Trophy (Calder Cup Playoff MVP)'
  },
  ECHL: {
    ...generic('ECHL'),
    mvp: 'ECHL Most Valuable Player',
    goalie: 'Nick Vitucci Award (ECHL Goaltender of the Year)',
    rookie: 'John A. Daley Memorial Trophy (ECHL Rookie of the Year)',
    regular: 'Brabham Cup (ECHL Regular Season Champion)',
    playoffMvp: 'June M. Kelly Award (ECHL Playoff MVP)'
  },

  OHL: {
    mvp: 'Red Tilson Trophy (OHL Most Outstanding Player)',
    scoring: 'Eddie Powers Memorial Trophy (OHL Scoring Champion)',
    goals: 'OHL Leading Goalscorer',
    dman: 'Max Kaminsky Trophy (OHL Most Outstanding Defenceman)',
    goalie: 'Jim Rutherford Trophy (OHL Goaltender of the Year)',
    rookie: 'Emms Family Award (OHL Rookie of the Year)',
    regular: 'Hamilton Spectator Trophy (Regular Season Champ)',
    defensiveFwd: 'OHL Best Defensive Forward',
    sportsman: 'William Hanley Trophy (OHL Most Sportsmanlike Player)',
    leadership: "Mickey Renaud Captain's Trophy (OHL Leadership)",
    playoffMvp: 'Wayne Gretzky 99 Award (OHL Playoff MVP)'
  },
  WHL: {
    mvp: 'Four Broncos Memorial Trophy (WHL Player of the Year)',
    scoring: 'Bob Clarke Trophy (WHL Top Scorer)',
    goals: 'WHL Leading Goalscorer',
    dman: 'Bill Hunter Memorial Trophy (WHL Top Defenceman)',
    goalie: 'Del Wilson Trophy (WHL Top Goaltender)',
    rookie: 'Jim Piggott Memorial Trophy (WHL Rookie of the Year)',
    regular: 'Scotty Munro Memorial Trophy (Regular Season Champ)',
    defensiveFwd: 'WHL Best Defensive Forward',
    sportsman: 'Brad Hornung Trophy (WHL Most Sportsmanlike Player)',
    community: 'Doug Wickenheiser Memorial Trophy (WHL Humanitarian of the Year)',
    playoffMvp: 'WHL Playoff MVP'
  },
  QMJHL: {
    mvp: 'Michel Brière Memorial Trophy (QMJHL Most Valuable Player)',
    scoring: 'Jean Béliveau Trophy (QMJHL Top Scorer)',
    goals: 'Mario Lemieux Trophy (QMJHL Leading Goalscorer)',
    dman: 'Émile Bouchard Trophy (QMJHL Defenceman of the Year)',
    goalie: 'Patrick Roy Trophy (QMJHL Goaltender of the Year)',
    teamGoalie: 'Jacques Plante Trophy (QMJHL Best Goals-Against Average)',
    rookie: 'RDS Cup (QMJHL Rookie of the Year)',
    regular: 'Jean Rougeau Trophy (Regular Season Champ)',
    defensiveFwd: 'Guy Carbonneau Trophy (QMJHL Best Defensive Forward)',
    sportsman: 'David Desharnais Trophy (QMJHL Most Sportsmanlike Player)',
    playoffMvp: 'Guy Lafleur Trophy (QMJHL Playoff MVP)'
  },
  USHL: {
    mvp: 'USHL Player of the Year',
    scoring: 'USHL Forward of the Year',
    goals: 'USHL Leading Goalscorer',
    dman: 'USHL Defenceman of the Year',
    goalie: 'USHL Goaltender of the Year',
    rookie: 'USHL Rookie of the Year',
    regular: 'Anderson Cup (Regular Season Champ)'
  },
  BCHL: {
    ...generic('BCHL'),
    mvp: 'Vern Dye Memorial Trophy (BCHL Most Valuable Player)',
    scoring: 'Brett Hull Trophy (BCHL Top Scorer)',
    dman: 'Campbell Blair Trophy (BCHL Top Defenceman)',
    goalie: 'Michael Garteig Trophy (BCHL Top Goaltender)',
    rookie: 'Bruce Allison Memorial Trophy (BCHL Rookie of the Year)',
    regular: 'Ron Boileau Memorial Trophy (BCHL Regular Season Champion)',
    sportsman: 'Bob Fenton Trophy (BCHL Most Sportsmanlike Player)'
  },
  SPHL: {
    ...generic('SPHL'),
    mvp: 'SPHL Most Valuable Player',
    regular: 'William B. Coffey Trophy (SPHL Regular Season Champion)'
  },

  NCAA: {
    mvp: 'Hobey Baker Award (Top Player in College Hockey)',
    scoring: 'NCAA Scoring Champion',
    goals: 'NCAA Leading Goalscorer',
    dman: 'NCAA Defenceman of the Year',
    goalie: 'Mike Richter Award (Top Goaltender)',
    rookie: 'Tim Taylor Award (National Rookie of the Year)',
    regular: 'NCAA Regular Season Champion'
  },

  SHL: {
    // Guldpucken is Sweden's player of the year, for Swedes in the SHL or
    // the NHL, so it can't be the SHL's MVP (see nationalAward). Guldhjälmen
    // is: the players vote on it.
    mvp: 'Guldhjälmen (SHL Most Valuable Player)',
    scoring: 'SHL Poängligan (Scoring Title)',
    goals: 'Håkan Loob Trophy (SHL Leading Goalscorer)',
    dman: 'Salming Trophy (SHL Best Defenceman)',
    goalie: 'Honken Trophy (SHL Best Goaltender)',
    rookie: 'Årets Rookie (SHL Rookie of the Year)',
    regular: 'SHL Regular Season Champion',
    playoffMvp: 'Stefan Liv Memorial Trophy (SHL Playoff MVP)'
  },
  LIIGA: {
    mvp: 'Lasse Oksanen Trophy (Liiga Best Player)',
    scoring: 'Veli-Pekka Ketola Trophy (Liiga Top Scorer)',
    goals: 'Aarne Honkavaara Trophy (Liiga Leading Goalscorer)',
    dman: 'Pekka Rautakallio Trophy (Liiga Best Defenceman)',
    goalie: 'Urpo Ylönen Trophy (Liiga Best Goaltender)',
    rookie: 'Jarmo Wasama Memorial Trophy (Liiga Rookie of the Year)',
    regular: 'Harry Lindblad Trophy (Liiga Regular Season Champion)',
    // The players' own vote, beside the Lasse Oksanen, the way the Ted
    // Lindsay sits beside the Hart.
    players: 'Kultainen kypärä (Liiga Players\' Player of the Year)',
    sportsman: 'Raimo Kilpiö Trophy (Liiga Most Sportsmanlike Player)',
    playoffMvp: 'Jari Kurri Trophy (Liiga Playoff MVP)'
  },
  KHL: {
    mvp: 'Golden Stick (KHL Most Valuable Player)',
    scoring: 'KHL Top Scorer',
    goals: 'KHL Top Sniper',
    dman: 'KHL Best Defenceman',
    goalie: 'KHL Top Goaltender',
    rookie: 'Alexei Cherepanov Award (KHL Top Rookie)',
    regular: 'Continental Cup (KHL Regular Season Champion)',
    playoffMvp: 'KHL Playoff MVP'
  },
  CZECH: {
    // Zlatá hokejka is the best Czech player anywhere, NHL included, not
    // the Extraliga's MVP, and a Canadian in Třinec can't win it. It's
    // handed out by nationality: see nationalAward.
    mvp: 'Extraliga Most Valuable Player',
    scoring: 'Extraliga Scoring Champion',
    goals: 'Extraliga Leading Goalscorer',
    dman: 'Extraliga Defenceman of the Year',
    goalie: 'Extraliga Goaltender of the Year',
    rookie: 'Otakar Černý Award (Extraliga Rookie of the Year)',
    regular: 'Jaroslav Pouzar Cup (Extraliga Regular Season Champion)'
  },
  SWISS: {
    ...generic('National League'),
    mvp: 'National League Most Valuable Player',
    goalie: 'Jacques Plante Trophy (National League Goaltender of the Year)',
    rookie: 'National League Youngster of the Year'
  },
  DEL: generic('DEL'),
  ICEHL: { ...generic('ICEHL'), mvp: 'Ron Kennedy Trophy (ICEHL Most Valuable Player)' },
  SLOVAK: generic('Slovak Extraliga'),

  J20: generic('U20 Nationell'),
  U20: {
    ...generic('U20 SM-sarja'),
    mvp: 'Teemu Selänne Trophy (U20 SM-sarja Player of the Year)',
    scoring: 'Kari Jalonen Trophy (U20 SM-sarja Top Scorer)',
    goals: 'Arto Javanainen Trophy (U20 SM-sarja Leading Goalscorer)',
    dman: 'Reijo Ruotsalainen Trophy (U20 SM-sarja Best Defenceman)',
    goalie: 'Jorma Valtonen Trophy (U20 SM-sarja Best Goaltender)',
    rookie: 'Yrjö Hakala Trophy (U20 SM-sarja Rookie of the Year)',
    sportsman: 'Jere Lehtinen Trophy (U20 SM-sarja Most Sportsmanlike Player)'
  },
  MAGNUS: {
    ...generic('Ligue Magnus'),
    scoring: 'Charles Ramsay Trophy (Ligue Magnus Top Scorer)',
    goalie: 'Jean Ferrand Trophy (Ligue Magnus Best Goaltender)',
    sportsman: 'Raymond Dewas Trophy (Ligue Magnus Most Sportsmanlike Player)'
  },
  AIHL: { ...generic('AIHL'), regular: 'H Newman Reid Trophy (AIHL Regular Season Champion)' }
};

// WHAT CHANGED ITS NAME.
//
// Careers from before 3.31 were saved with the old names. This is old name to
// new, for the save's upgrade step (utils/save): the plain form of every award
// that's named now, and the ones that had the wrong name.
const PLAIN = { ECHL: 'ECHL', BCHL: 'BCHL', SPHL: 'SPHL', SWISS: 'National League', ICEHL: 'ICEHL', U20: 'U20 SM-sarja', MAGNUS: 'Ligue Magnus', AIHL: 'AIHL', CZECH: 'Extraliga' };
export const RENAMED_AWARDS = {
  ...Object.fromEntries(Object.entries(PLAIN).flatMap(([lg, label]) => Object.entries(generic(label))
    .filter(([key, old]) => LEAGUE_AWARDS[lg][key] && LEAGUE_AWARDS[lg][key] !== old)
    .map(([key, old]) => [old, LEAGUE_AWARDS[lg][key]]))),
  'ECHL Playoff MVP': LEAGUE_AWARDS.ECHL.playoffMvp,
  'FW "Dinty" Moore Trophy (OHL Best Goaltender)': LEAGUE_AWARDS.OHL.goalie,
  'QMJHL Leading Goalscorer': LEAGUE_AWARDS.QMJHL.goals,
  'Jacques Plante Trophy (QMJHL Best GAA)': LEAGUE_AWARDS.QMJHL.goalie,
  'Frank J. Selke Trophy (QMJHL Best Defensive Forward)': LEAGUE_AWARDS.QMJHL.defensiveFwd,
  'QMJHL Most Sportsmanlike Player': LEAGUE_AWARDS.QMJHL.sportsman,
  'Honkens Trophy (SHL Best Goaltender)': LEAGUE_AWARDS.SHL.goalie,
  'Swedish Junior Championship': 'Anton Cup'
};
// An award is a string of its own wherever a career keeps it, sometimes with
// the year in front.
export const renameAwards = (career) => JSON.parse(JSON.stringify(career), (key, v) => {
  if (typeof v !== 'string') return v;
  const [, year, name] = v.match(/^(\d{4} )?(.*)$/s);
  return Object.hasOwn(RENAMED_AWARDS, name) ? (year || '') + RENAMED_AWARDS[name] : v;
});

// The leagues in data/euroLeagues.js use the generic set under their own name,
// so it's "HockeyAllsvenskan Top Scorer" rather than one built from the id.
export const awardsFor = (league) => LEAGUE_AWARDS[league]
  || generic(EXTRA_LEAGUES[league]?.label || league || 'League');
