// ==========================================
// LEAGUE LOGOS & CONFIGURATION
// ==========================================
import { EXTRA_LEAGUES, mhlTeams } from './euroLeagues.js';
export { EXTRA_LEAGUES, mhlTeams };

export const leagueLogos = {
  // The pack's silver shield. The NHL's own light version is drawn for white pages.
  NHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/national_hockey_league.png',
  AHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/american_hockey_league.png',
  ECHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/echl.png',
  OHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/ontario_hockey_league.png',
  WHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/western_hockey_league.png',
  QMJHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/quebec_maritimes_junior_hockey_league.png',
  USHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/united_states_hockey_league.png',
  NCAA: '/img/wiki/wikipedia/commons/thumb/d/dd/NCAA_logo.svg/250px-NCAA_logo.svg.png',
  // The logo pack's SHL mark is black, which vanishes on the game's dark
  // background. This is the same mark in white, kept in our own folder.
  SHL: '/img/leagues/swedish_hockey_league_white.png',
  // The junior tiers run under their federations' own marks; the senior league
  // crest stands in, the same way the league label carries the distinction.
  J20: '/img/leagues/swedish_hockey_league_white.png',
  U20: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/liiga.png',
  LIIGA: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/liiga.png',
  KHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/kontinental_hockey_league.png',
  SWISS: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/national_league.png',
  DEL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/deutsche_eishockey_liga.png',
  ICEHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/win2day_ice_hockey_league.png',
  BCHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/british_columbia_hockey_league.png',
  SPHL: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/southern_professional_hockey_league.png',
  CZECH: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_leagues/tipsport_extraliga.png',
  // The Tipsport liga since 2025. The logo pack still has the Tipos one.
  SLOVAK: '/img/wiki/wikipedia/commons/9/9c/Tipsport_liga_logo_2025.png',
  // The leagues in data/euroLeagues.js bring their own.
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, l.logo]))
};

export const LEAGUE_CONFIG = {
  NHL:   { name: 'National Hockey League',           games: 84, playoffSpots: 16, logo: leagueLogos.NHL,   conferences: ['East','West'], divisions: ['Atlantic','Metropolitan','Central','Pacific'], wildCard: true, playoffFormat: 'best-of-7-16' },
  AHL:   { name: 'American Hockey League',           games: 72, playoffSpots: 16, logo: leagueLogos.AHL,   conferences: ['East','West'], divisions: ['Atlantic','North','Central','Pacific'],       playoffFormat: 'ahl-16' },
  ECHL:  { name: 'ECHL',                             games: 72, playoffSpots: 16, logo: leagueLogos.ECHL,  conferences: ['East','West'], divisions: ['North','South','Central','Mountain'],         playoffFormat: 'best-of-7-16' },
  OHL:   { name: 'Ontario Hockey League',            games: 68, playoffSpots: 16, logo: leagueLogos.OHL,   conferences: ['East','West'], divisions: ['East','Central','Midwest','West'],           playoffFormat: 'best-of-7-16' },
  WHL:   { name: 'Western Hockey League',            games: 68, playoffSpots: 16, logo: leagueLogos.WHL,   conferences: ['East','West'], divisions: ['East','Central','BC','US'],                  playoffFormat: 'best-of-7-16' },
  QMJHL: { name: 'Quebec Maritimes Junior Hockey League', games: 64, playoffSpots: 16, logo: leagueLogos.QMJHL, conferences: [],          divisions: ['East','Central','West'],                     playoffFormat: 'best-of-7-16' },
  USHL:  { name: 'United States Hockey League',      games: 62, playoffSpots: 8,  logo: leagueLogos.USHL,  conferences: ['East','West'], divisions: ['Eastern','Western'],                         playoffFormat: 'ushl-8' },
  NCAA:  { name: 'NCAA Division I Hockey',           games: 34, playoffSpots: 16, logo: leagueLogos.NCAA,  conferences: [],              divisions: [], ncaaConferences: ['Hockey East','Big Ten','NCHC','ECAC','CCHA','Atlantic Hockey America','Independent'], playoffFormat: 'ncaa-3' },
  SHL:   { name: 'Swedish Hockey League',            games: 52, playoffSpots: 10,  logo: leagueLogos.SHL,   conferences: [],              divisions: [], playoffFormat: 'shl-10' },
  // Both junior tiers play for a national title. U20 Nationell (the J20 until
  // 2025) sends the top eight of its North and South into the SM-slutspel,
  // and every round is best-of-five. U20 SM-sarja
  // takes twelve: fifth to twelfth play best-of-three eighth-finals while the
  // top four wait, then best-of-five the rest of the way, with a bronze game
  // for the two beaten semifinalists.
  J20:   { name: 'U20 Nationell',                    games: 44, playoffSpots: 16, logo: leagueLogos.J20,   conferences: ['North', 'South'], divisions: [], playoffFormat: 'j20-16', reseed: true },
  U20:   { name: 'U20 SM-sarja',                     games: 44, playoffSpots: 12, logo: leagueLogos.U20,   conferences: [],              divisions: [], playoffFormat: 'u20-12', bronzeGame: true },
  // Liiga 2026-27: seventeen clubs, twelve into the playoffs. Fifth to twelfth
  // play a best-of-five first round, the quarterfinals are best-of-five too,
  // the semifinals and final best-of-seven, and the beaten semifinalists play
  // one game for bronze.
  LIIGA: { name: 'Finnish Liiga',                    games: 64, playoffSpots: 12,  logo: leagueLogos.LIIGA, conferences: [],              divisions: [], playoffFormat: 'liiga-12', bronzeGame: true },
  KHL:   { name: 'Kontinental Hockey League',        games: 68, playoffSpots: 16, logo: leagueLogos.KHL,   conferences: ['West','East'], divisions: ['Bobrov','Tarasov','Kharlamov','Chernyshev'], playoffFormat: 'best-of-7-16' },
  SWISS: { name: 'National League',                  games: 52, playoffSpots: 10, logo: leagueLogos.SWISS, conferences: [],              divisions: [], playoffFormat: 'shl-10' },
  DEL:   { name: 'Deutsche Eishockey Liga',          games: 52, playoffSpots: 10,  logo: leagueLogos.DEL,   conferences: [],              divisions: [], playoffFormat: 'shl-10' },
  ICEHL: { name: 'ICE Hockey League',                games: 52, playoffSpots: 10,  logo: leagueLogos.ICEHL, conferences: [],              divisions: [], playoffFormat: 'shl-10' },
  // Twenty clubs in two conferences of two divisions. The top four in each
  // division go through and play their way out of it: division semifinal,
  // division final, conference final, then the final.
  BCHL:  { name: 'British Columbia Hockey League',   games: 54, playoffSpots: 16, logo: leagueLogos.BCHL,  conferences: ['Coastal','Interior'], divisions: ['Coastal West','Coastal East','Interior West','Interior East'], divisionalPlayoffs: true, playoffFormat: 'best-of-7-16' },
  SPHL:  { name: 'Southern Professional Hockey League', games: 58, playoffSpots: 8, logo: leagueLogos.SPHL, conferences: [], divisions: [], playoffFormat: 'best-of-7-8' },
  CZECH: { name: 'Czech Extraliga',                  games: 52, playoffSpots: 12, logo: leagueLogos.CZECH, conferences: [],              divisions: [], playoffFormat: 'best-of-7-12' },
  SLOVAK: { name: 'Slovak Extraliga',                games: 54, playoffSpots: 10, logo: leagueLogos.SLOVAK, conferences: [],             divisions: [], playoffFormat: 'pre-10' },
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, {
    name: l.name, games: l.games, playoffSpots: l.playoffSpots, logo: l.logo,
    conferences: l.conferences || [], divisions: l.divisions || [], playoffFormat: l.playoffFormat,
    ...(l.bronzeGame ? { bronzeGame: true } : {})
  }]))
};

// The new leagues by kind. A junior league is where a sixteen-to-twenty-year-
// old plays, an under-18 league is the tier below that, and everything else is
// a men's league.
const extraOfKind = (...kinds) => Object.keys(EXTRA_LEAGUES).filter(id => kinds.includes(EXTRA_LEAGUES[id].kind));
// The under-18 tiers, and the junior tier each one moves a player up to.
export const u18Leagues = extraOfKind('u18');
export const U18_NEXT_LEAGUE = Object.fromEntries(u18Leagues.map(id => [id, EXTRA_LEAGUES[id].parentJunior]));

// The Nordic junior tiers belong here and not in euroLeagues: they are where a
// sixteen-year-old plays, so everything that treats a junior league as a junior
// league, the slide rule, aging out, amateur graduation, the import draft,
// applies to them the same way it does to the CHL.
// The three leagues of the CHL, major junior.
export const chlLeagues = ['OHL', 'WHL', 'QMJHL'];
/** The CHL's trade deadline is in the second week of January. Everybody else's comes at the end of the winter. */
export const deadlineInJanuary = (league) => chlLeagues.includes(league);
// North American junior: the CHL, the USHL and the BCHL.
export const naJuniorLeagues = [...chlLeagues, 'USHL', 'BCHL'];
export const juniorLeagues = [...naJuniorLeagues, 'J20', 'U20', ...extraOfKind('junior', 'u18')];
// Everything a player is still an amateur in: junior and college.
export const amateurLeagues = [...juniorLeagues, 'NCAA'];
export const isAmateurLeague = (lg) => amateurLeagues.includes(lg);
// North American pro below the NHL.
export const minorProLeagues = ['AHL', 'ECHL', 'SPHL'];
// Where an NHL club sends players it has under contract.
export const nhlFarmLeagues = ['AHL', 'ECHL'];
// The NHL and its top farm league, the two an NHL organisation plays in.
export const nhlAndAhl = ['NHL', 'AHL'];
// How far below the NHL each league plays, in rating points: a player's rating
// plus this is roughly what he'd rate as against NHL competition, so a 70 in
// the AHL reads like a 78 does in the NHL. Each league has its own number, so
// a 65 who led the ECHL isn't deployed like a 65 in the AHL.
export const LEAGUE_LEVEL = {
  NHL: 0, KHL: 6, AHL: 8, SHL: 8, LIIGA: 8, SWISS: 8, DEL: 10, CZECH: 10,
  ICEHL: 12, SLOVAK: 12, ECHL: 15, SPHL: 22,
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, l.level]))
};
// Junior and college all sit at 16.
export const leagueLevel = (lg) => LEAGUE_LEVEL[lg] ?? (isAmateurLeague(lg) ? 16 : 8);
// The junior tiers whose players step up to a men's team at home rather than
// being drafted into a pro contract. The MHL is the KHL's junior league and
// works the same way.
export const nordicJuniorLeagues = ['J20', 'U20', 'U20M', 'DENU20', 'NORU20', 'MHL'];
// Which senior league a junior tier feeds, for a call-up to the men's side.
export const JUNIOR_PARENT_LEAGUE = {
  J20: 'SHL', U20: 'LIIGA',
  ...Object.fromEntries(extraOfKind('junior').map(id => [id, EXTRA_LEAGUES[id].parent]))
};
// The men's leagues outside North America, the KHL and Australia included.
// Everything in the game that asks "is he playing pro in Europe" reads this.
export const euroLeagues = ['SHL', 'LIIGA', 'KHL', 'SWISS', 'DEL', 'ICEHL', 'CZECH', 'SLOVAK', ...extraOfKind('pro')];
// HOW PLAYERS CHANGE CLUBS DURING A SEASON, LEAGUE BY LEAGUE.
//
// Only some hockey trades players, and only some of that pays in draft picks.
// Everything at the deadline (whether you can be moved, what comes back for
// you, whether there's a button to ask out) reads this one answer.
//
//   'picks'   Trades, paid for in draft picks. The NHL (the AHL's moves are
//             the NHL club's), and the three CHL leagues and the USHL, which
//             each run their own draft and trade those picks constantly.
//   'players' Trades with no draft behind them: players, or "future
//             considerations", come back. The ECHL, the SPHL and the BCHL.
//   'fees'    Transfers. A club sells a player to another for a fee, or now
//             and then two clubs swap players. Men's hockey in Europe and the
//             KHL.
//   null      Nobody moves at the deadline. College (the portal is its own
//             thing), every European junior and under-18 league, the MHL, and
//             the EIHL and AIHL, where clubs sign and release players rather
//             than trade them.
const TRADE_MARKET_BY_LEAGUE = {
  NHL: 'picks', AHL: 'picks', OHL: 'picks', WHL: 'picks', QMJHL: 'picks', USHL: 'picks',
  ECHL: 'players', SPHL: 'players', BCHL: 'players',
  KHL: 'fees', SHL: 'fees', LIIGA: 'fees', SWISS: 'fees', DEL: 'fees', ICEHL: 'fees', CZECH: 'fees', SLOVAK: 'fees',
  NCAA: null, J20: null, U20: null, EIHL: null, AIHL: null
};
export const tradeMarketOf = (league) => {
  if (league in TRADE_MARKET_BY_LEAGUE) return TRADE_MARKET_BY_LEAGUE[league];
  const extra = EXTRA_LEAGUES[league];
  if (extra) return extra.kind === 'pro' ? 'fees' : null;
  return null;
};

// The country each European league is in, for a step up that stays at home.
export const LEAGUE_COUNTRY = {
  SHL: 'SWE', J20: 'SWE', LIIGA: 'FIN', U20: 'FIN', KHL: 'RUS', SWISS: 'SUI', DEL: 'GER',
  ICEHL: 'AUT', CZECH: 'CZE', SLOVAK: 'SVK',
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, l.country]))
};

export const PLAYOFF_ROUNDS = {
  'best-of-7-16': [
    { name: 'First Round',       teams: 16, gamesPerMatchup: 7 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 7 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  'ahl-16': [
    { name: 'Division Semifinals', teams: 16, gamesPerMatchup: 5 },
    { name: 'Division Finals',     teams: 8,  gamesPerMatchup: 5 },
    { name: 'Conference Finals',   teams: 4,  gamesPerMatchup: 7 },
    { name: 'Calder Cup Final',    teams: 2,  gamesPerMatchup: 7 }
  ],
  'ushl-8': [
    { name: 'Conference Semis',  teams: 8,  gamesPerMatchup: 5 },
    { name: 'Conference Finals', teams: 4,  gamesPerMatchup: 5 },
    { name: 'Clark Cup Final',   teams: 2,  gamesPerMatchup: 5 }
  ],
  'best-of-7-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 7 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  'best-of-7-12': [
    { name: 'Pre-Playoffs',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 7 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  // Slovakia's wild-card round is best-of-five; the Swiss play-in is
  // best-of-three. Seventh to tenth either way, top six straight through.
  // Liiga: twelve in, fifth to twelfth play a best-of-five first round while
  // the top four wait, then best-of-five quarterfinals and best-of-seven
  // semifinals and final. The bronze game is LEAGUE_CONFIG's bronzeGame.
  'liiga-12': [
    { name: 'First Round',       teams: 8,  gamesPerMatchup: 5 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  'pre-10': [
    { name: 'Pre-Playoffs',      teams: 4,  gamesPerMatchup: 5 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 7 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  // U20 Nationell (the J20 until 2025): the top eight in the North and the
  // South, best of five every round. The regions stay apart until the final,
  // and each round after the first pairs the highest seed left against the
  // lowest (reseed). No bronze game. Swedish federation rules for 2026-27.
  'j20-16': [
    { name: 'Eighth-Final',      teams: 16, gamesPerMatchup: 5 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 5 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  // U20 SM-sarja: fifth to twelfth play best-of-three eighth-finals, the top
  // four wait, and everything after is best-of-five.
  'u20-12': [
    { name: 'Eighth-Final',      teams: 8,  gamesPerMatchup: 3 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 5 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  'shl-10': [
    { name: 'Play-In Round',     teams: 4,  gamesPerMatchup: 3 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 7 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  // The NCAA tournament is single elimination and has been for decades: sixteen
  // teams, four one-off games, lose once and your season is over.
  'ncaa-3': [
    { name: 'Regional Semifinal',    teams: 16, gamesPerMatchup: 1, short: 'REGIONAL' },
    { name: 'Regional Final',        teams: 8,  gamesPerMatchup: 1, short: 'REG. FINAL' },
    { name: 'Frozen Four',           teams: 4,  gamesPerMatchup: 1, short: 'FROZEN 4' },
    { name: 'National Championship', teams: 2,  gamesPerMatchup: 1, short: 'TITLE' }
  ],
  // The leagues in data/euroLeagues.js. Eight in and three rounds unless the
  // name says otherwise.
  'best-of-5-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 5 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  'best-of-3-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 3 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 3 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 3 }
  ],
  'best-of-5-16': [
    { name: 'First Round',       teams: 16, gamesPerMatchup: 5 },
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 5 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  // Swedish junior hockey is best-of-five the whole way, under-18 included.
  'j18-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 5 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  // Hockeyettan's spring is short series between the two halves of the
  // country, with a best-of-five to settle it.
  'ettan-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 3 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 3 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 5 }
  ],
  'mestis-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 5 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 7 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 7 }
  ],
  // The EIHL's quarterfinals are a short series, then the four that are left
  // go to Nottingham for a one-game semifinal and a one-game final.
  'eihl-8': [
    { name: 'Quarterfinal',      teams: 8,  gamesPerMatchup: 3 },
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 1 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 1 }
  ],
  // The AIHL's top four play one finals weekend: a semifinal and a final.
  'aihl-4': [
    { name: 'Semifinal',         teams: 4,  gamesPerMatchup: 1 },
    { name: 'Championship',      teams: 2,  gamesPerMatchup: 1 }
  ]
};

// ==========================================
// NATIONALITIES
// ==========================================
// iihfRank is the IIHF's own men's ranking after the 2026 season down to Great
// Britain's 18th, and about right below that. Russia and Belarus aren't on it,
// so theirs is where they'd be. division is where a country plays at the 2027
// World Championship; utils/iihf.js takes it from there, year by year.
// Nations the IIHF has suspended from its tournaments. Russia and Belarus
// have been out since 2022: no World Juniors, no World Championship, no
// Olympics. Their players, clubs and leagues are untouched, and so are the
// nationalities.
export const IIHF_SUSPENDED = ['RUS', 'BLR'];
export const inIihfEvents = (nat) => !IIHF_SUSPENDED.includes(nat);

// Countries you only ever play against.
export const RIVAL_NATIONS = [
  { id: 'HUN', name: 'Hungary', sentenceName: 'Hungary', img: '/img/flags/hu.svg', iihfRank: 17, tier: 2 },
  { id: 'POL', name: 'Poland', sentenceName: 'Poland', img: '/img/flags/pl.svg', iihfRank: 19, tier: 3 },
  { id: 'LTU', name: 'Lithuania', sentenceName: 'Lithuania', img: '/img/flags/lt.svg', iihfRank: 21, tier: 3 },
  { id: 'EST', name: 'Estonia', sentenceName: 'Estonia', img: '/img/flags/ee.svg', iihfRank: 22, tier: 3 },
  { id: 'ROU', name: 'Romania', sentenceName: 'Romania', img: '/img/flags/ro.svg', iihfRank: 25, tier: 4 },
  { id: 'NED', name: 'Netherlands', sentenceName: 'the Netherlands', img: '/img/flags/nl.svg', iihfRank: 27, tier: 4 }
];

export const nationalities = [
  // TIER 1: Top Division Superpowers
  { id: 'CAN', name: 'Canada', sentenceName: 'Canada', img: '/img/flags/ca.svg', iihfRank: 2, tier: 1, division: 'Top Division' },
  { id: 'USA', name: 'United States', sentenceName: 'the United States', img: '/img/flags/us.svg', iihfRank: 3, tier: 1, division: 'Top Division' },
  { id: 'SWE', name: 'Sweden', sentenceName: 'Sweden', img: '/img/flags/se.svg', iihfRank: 5, tier: 1, division: 'Top Division' },
  { id: 'FIN', name: 'Finland', sentenceName: 'Finland', img: '/img/flags/fi.svg', iihfRank: 4, tier: 1, division: 'Top Division' },
  { id: 'RUS', name: 'Russia', sentenceName: 'Russia', img: '/img/flags/ru.svg', iihfRank: 2.5, tier: 1, division: 'Top Division' },
  { id: 'SUI', name: 'Switzerland', sentenceName: 'Switzerland', img: '/img/flags/ch.svg', iihfRank: 1, tier: 1, division: 'Top Division' },
  { id: 'CZE', name: 'Czechia', sentenceName: 'Czechia', img: '/img/flags/cz.svg', iihfRank: 6, tier: 1, division: 'Top Division' },
  
  // TIER 2: Top Division Contenders
  { id: 'GER', name: 'Germany', sentenceName: 'Germany', img: '/img/flags/de.svg', iihfRank: 7, tier: 2, division: 'Top Division' },
  { id: 'SVK', name: 'Slovakia', sentenceName: 'Slovakia', img: '/img/flags/sk.svg', iihfRank: 8, tier: 2, division: 'Top Division' },
  { id: 'LAT', name: 'Latvia', sentenceName: 'Latvia', img: '/img/flags/lv.svg', iihfRank: 9, tier: 2, division: 'Top Division' },
  
  // The bottom of the Top Division, and France, who went down in 2025
  { id: 'DEN', name: 'Denmark', sentenceName: 'Denmark', img: '/img/flags/dk.svg', iihfRank: 10, tier: 2, division: 'Top Division' },
  { id: 'NOR', name: 'Norway', sentenceName: 'Norway', img: '/img/flags/no.svg', iihfRank: 11, tier: 2, division: 'Top Division' },
  { id: 'AUT', name: 'Austria', sentenceName: 'Austria', img: '/img/flags/at.svg', iihfRank: 12, tier: 2, division: 'Top Division' },
  { id: 'FRA', name: 'France', sentenceName: 'France', img: '/img/flags/fr.svg', iihfRank: 15, tier: 3, division: 'Division I-A' },
  { id: 'KAZ', name: 'Kazakhstan', sentenceName: 'Kazakhstan', img: '/img/flags/kz.svg', iihfRank: 14, tier: 2, division: 'Top Division' },
  { id: 'BLR', name: 'Belarus', sentenceName: 'Belarus', img: '/img/flags/by.svg', iihfRank: 12.5, tier: 2, division: 'Top Division' },
  
  // Division I, but for Slovenia and Ukraine, who are up in the Top Division
  { id: 'GBR', name: 'Great Britain', sentenceName: 'Great Britain', img: '/img/flags/gb.svg', iihfRank: 18, tier: 3, division: 'Division I-A' },
  { id: 'SVN', name: 'Slovenia', sentenceName: 'Slovenia', img: '/img/flags/si.svg', iihfRank: 13, tier: 2, division: 'Top Division' },
  { id: 'ITA', name: 'Italy', sentenceName: 'Italy', img: '/img/flags/it.svg', iihfRank: 16, tier: 3, division: 'Division I-A' },
  { id: 'KOR', name: 'South Korea', sentenceName: 'South Korea', img: '/img/flags/kr.svg', iihfRank: 24, tier: 4, division: 'Division I-B' },
  { id: 'UKR', name: 'Ukraine', sentenceName: 'Ukraine', img: '/img/flags/ua.svg', iihfRank: 20, tier: 2, division: 'Top Division' },
  { id: 'JPN', name: 'Japan', sentenceName: 'Japan', img: '/img/flags/jp.svg', iihfRank: 23, tier: 4, division: 'Division I-B' },
  
  // Division I-B
  { id: 'CHN', name: 'China', sentenceName: 'China', img: '/img/flags/cn.svg', iihfRank: 26, tier: 4, division: 'Division I-B' },
  { id: 'AUS', name: 'Australia', sentenceName: 'Australia', img: '/img/flags/au.svg', iihfRank: 30, tier: 4, division: 'Division I-B' },
];

// ==========================================
// 1. NHL TEAMS
// ==========================================
export const nhlTeams = [
  { id: 'BOS', conf: 'East', div: 'Atlantic', city: 'Boston', name: 'Bruins', bg: '#000000', color: '#FFB81C', ahlId: 'PRO', rival: 'MTL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/boston_bruins.png' },
  { id: 'BUF', conf: 'East', div: 'Atlantic', city: 'Buffalo', name: 'Sabres', bg: '#002654', color: '#FCB514', ahlId: 'ROC', rival: 'TOR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/buffalo_sabres.png' },
  { id: 'DET', conf: 'East', div: 'Atlantic', city: 'Detroit', name: 'Red Wings', bg: '#CE1126', color: '#FFFFFF', ahlId: 'GR', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/detroit_red_wings.png' },
  { id: 'FLA', conf: 'East', div: 'Atlantic', city: 'Florida', name: 'Panthers', bg: '#C8102E', color: '#041E42', ahlId: 'CLT', rival: 'TBL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/florida_panthers.png' },
  { id: 'MTL', conf: 'East', div: 'Atlantic', city: 'Montreal', name: 'Canadiens', bg: '#AF1E2D', color: '#192168', ahlId: 'LAV', rival: 'BOS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/montreal_canadiens.png' },
  { id: 'OTT', conf: 'East', div: 'Atlantic', city: 'Ottawa', name: 'Senators', bg: '#C8102E', color: '#D69F3D', ahlId: 'BEL', rival: 'TOR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ottawa_senators.png' },
  { id: 'TBL', conf: 'East', div: 'Atlantic', city: 'Tampa Bay', name: 'Lightning', bg: '#002868', color: '#FFFFFF', ahlId: 'SYR', rival: 'FLA', logo: '/img/crests/tampa_bay_white.svg' },
  { id: 'TOR', conf: 'East', div: 'Atlantic', city: 'Toronto', name: 'Maple Leafs', bg: '#00205B', color: '#FFFFFF', ahlId: 'TOR_AHL', rival: 'MTL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/toronto_maple_leafs.png' },
  { id: 'CAR', conf: 'East', div: 'Metropolitan', city: 'Carolina', name: 'Hurricanes', bg: '#CC0000', color: '#000000', ahlId: 'CHI_AHL', rival: 'WSH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/carolina_hurricanes.png' },
  { id: 'CBJ', conf: 'East', div: 'Metropolitan', city: 'Columbus', name: 'Blue Jackets', bg: '#002654', color: '#CE1126', ahlId: 'CLE', rival: 'PIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/columbus_blue_jackets.png' },
  { id: 'NJD', conf: 'East', div: 'Metropolitan', city: 'New Jersey', name: 'Devils', bg: '#CE1126', color: '#000000', ahlId: 'UTI', rival: 'NYR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/new_jersey_devils.png' },
  { id: 'NYI', conf: 'East', div: 'Metropolitan', city: 'New York', name: 'Islanders', bg: '#00539B', color: '#F47D30', ahlId: 'HAM', rival: 'NYR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/new_york_islanders.png' },
  { id: 'NYR', conf: 'East', div: 'Metropolitan', city: 'New York', name: 'Rangers', bg: '#0038A8', color: '#CE1126', ahlId: 'HFD', rival: 'NYI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/new_york_rangers.png' },
  { id: 'PHI', conf: 'East', div: 'Metropolitan', city: 'Philadelphia', name: 'Flyers', bg: '#F74902', color: '#000000', ahlId: 'LVP', rival: 'PIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/philadelphia_flyers.png' },
  { id: 'PIT', conf: 'East', div: 'Metropolitan', city: 'Pittsburgh', name: 'Penguins', bg: '#000000', color: '#FCB514', ahlId: 'WBS', rival: 'PHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/pittsburgh_penguins.png' },
  { id: 'WSH', conf: 'East', div: 'Metropolitan', city: 'Washington', name: 'Capitals', bg: '#C8102E', color: '#041E42', ahlId: 'HER', rival: 'PIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/washington_capitals.png' },
  { id: 'CHI', conf: 'West', div: 'Central', city: 'Chicago', name: 'Blackhawks', bg: '#CF0A2C', color: '#000000', ahlId: 'RFD', rival: 'STL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/chicago_blackhawks.png' },
  { id: 'COL', conf: 'West', div: 'Central', city: 'Colorado', name: 'Avalanche', bg: '#6F263D', color: '#236192', ahlId: 'COL_AHL', rival: 'MIN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/colorado_avalanche.png' },
  { id: 'DAL', conf: 'West', div: 'Central', city: 'Dallas', name: 'Stars', bg: '#006847', color: '#8F8F8C', ahlId: 'TEX', rival: 'NSH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/dallas_stars.png' },
  { id: 'MIN', conf: 'West', div: 'Central', city: 'Minnesota', name: 'Wild', bg: '#154734', color: '#A6192E', ahlId: 'IA', rival: 'COL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/minnesota_wild.png' },
  { id: 'NSH', conf: 'West', div: 'Central', city: 'Nashville', name: 'Predators', bg: '#FFB81C', color: '#041E42', ahlId: 'MIL', rival: 'STL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/nashville_predators.png' },
  { id: 'STL', conf: 'West', div: 'Central', city: 'St. Louis', name: 'Blues', bg: '#002F87', color: '#FCB514', ahlId: 'SPR', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/st__louis_blues.png' },
  { id: 'UTA', conf: 'West', div: 'Central', city: 'Utah', name: 'Mammoth', bg: '#010101', color: '#6CACE4', ahlId: 'TUC', rival: 'VGK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/utah_mammoth.png' },
  { id: 'WPG', conf: 'West', div: 'Central', city: 'Winnipeg', name: 'Jets', bg: '#041E42', color: '#004C97', ahlId: 'MB', rival: 'MIN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/winnipeg_jets.png' },
  { id: 'ANA', conf: 'West', div: 'Pacific', city: 'Anaheim', name: 'Ducks', bg: '#F47A38', color: '#000000', ahlId: 'SD', rival: 'LAK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/anaheim_ducks.png' },
  { id: 'CGY', conf: 'West', div: 'Pacific', city: 'Calgary', name: 'Flames', bg: '#C8102E', color: '#FAAF19', ahlId: 'CGY_AHL', rival: 'EDM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/calgary_flames.png' },
  { id: 'EDM', conf: 'West', div: 'Pacific', city: 'Edmonton', name: 'Oilers', bg: '#041E42', color: '#FF4C00', ahlId: 'BAK', rival: 'CGY', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/edmonton_oilers.png' },
  { id: 'LAK', conf: 'West', div: 'Pacific', city: 'Los Angeles', name: 'Kings', bg: '#111111', color: '#A2AAAD', ahlId: 'ONT', rival: 'ANA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/los_angeles_kings.png' },
  { id: 'SJS', conf: 'West', div: 'Pacific', city: 'San Jose', name: 'Sharks', bg: '#006D75', color: '#EA6D13', ahlId: 'SJS_AHL', rival: 'VGK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/san_jose_sharks.png' },
  { id: 'SEA', conf: 'West', div: 'Pacific', city: 'Seattle', name: 'Kraken', bg: '#001628', color: '#99D9D9', ahlId: 'CV', rival: 'VAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/seattle_kraken.png' },
  { id: 'VAN', conf: 'West', div: 'Pacific', city: 'Vancouver', name: 'Canucks', bg: '#00205B', color: '#00843D', ahlId: 'ABB', rival: 'EDM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vancouver_canucks.png' },
  { id: 'VGK', conf: 'West', div: 'Pacific', city: 'Vegas', name: 'Golden Knights', bg: '#B3A369', color: '#333F48', ahlId: 'HSK', rival: 'SJS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vegas_golden_knights.png' }
];

// ==========================================
// 2. OHL TEAMS
// ==========================================
export const ohlTeams = [
  { id: 'BAR', conf: 'East', div: 'East', city: 'Barrie', name: 'Colts', bg: '#002B54', color: '#FFFFFF', rival: 'OWS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/barrie_colts.png' },
  { id: 'BFD', conf: 'East', div: 'Central', city: 'Brantford', name: 'Bulldogs', bg: '#000000', color: '#FDB913', rival: 'NIA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/brantford_bulldogs.png' },
  { id: 'ERI', conf: 'West', div: 'Midwest', city: 'Erie', name: 'Otters', bg: '#002D62', color: '#FDBB30', rival: 'LDN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/erie_otters.png' },
  { id: 'FLN', conf: 'West', div: 'West', city: 'Flint', name: 'Firebirds', bg: '#002B54', color: '#F26122', rival: 'SAG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/flint_firebirds.png' },
  { id: 'GUE', conf: 'West', div: 'Midwest', city: 'Guelph', name: 'Storm', bg: '#B31B1B', color: '#000000', rival: 'KIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/guelph_storm.png' },
  { id: 'KGN', conf: 'East', div: 'East', city: 'Kingston', name: 'Frontenacs', bg: '#000000', color: '#FFB81C', rival: 'PBO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kingston_frontenacs.png' },
  { id: 'KIT', conf: 'West', div: 'Midwest', city: 'Kitchener', name: 'Rangers', bg: '#0033A0', color: '#C8102E', rival: 'LDN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kitchener_rangers.png' },
  { id: 'LDN', conf: 'West', div: 'Midwest', city: 'London', name: 'Knights', bg: '#006B54', color: '#B3995D', rival: 'KIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/london_knights.png' },
  { id: 'MIS', conf: 'East', div: 'Central', city: 'Mississauga', name: 'Steelheads', bg: '#00205B', color: '#FFFFFF', rival: 'BFD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mississauga_steelheads.png' },
  { id: 'NIA', conf: 'East', div: 'Central', city: 'Niagara', name: 'IceDogs', bg: '#C8102E', color: '#000000', rival: 'BFD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/niagara_icedogs.png' },
  { id: 'NOB', conf: 'East', div: 'Central', city: 'North Bay', name: 'Battalion', bg: '#344A27', color: '#FFB81C', rival: 'SUD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/north_bay_battalion.png' },
  { id: 'OSH', conf: 'East', div: 'East', city: 'Oshawa', name: 'Generals', bg: '#C8102E', color: '#00205B', rival: 'PBO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/oshawa_generals.png' },
  { id: 'OTT', conf: 'East', div: 'East', city: 'Ottawa', name: "67's", bg: '#000000', color: '#C8102E', rival: 'KGN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ottawa_67_s.png' },
  { id: 'OWS', conf: 'West', div: 'Midwest', city: 'Owen Sound', name: 'Attack', bg: '#C8102E', color: '#000000', rival: 'BAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/owen_sound_attack.png' },
  { id: 'PBO', conf: 'East', div: 'East', city: 'Peterborough', name: 'Petes', bg: '#862633', color: '#FFFFFF', rival: 'OSH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/peterborough_petes.png' },
  { id: 'SAG', conf: 'West', div: 'West', city: 'Saginaw', name: 'Spirit', bg: '#00205B', color: '#C8102E', rival: 'FLN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/saginaw_spirit.png' },
  { id: 'SAR', conf: 'West', div: 'West', city: 'Sarnia', name: 'Sting', bg: '#000000', color: '#FFB81C', rival: 'WIN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sarnia_sting.png' },
  { id: 'SSM', conf: 'West', div: 'West', city: 'Sault Ste. Marie', name: 'Greyhounds', bg: '#C8102E', color: '#FFFFFF', rival: 'SUD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sault_ste__marie_greyhounds.png' },
  { id: 'SUD', conf: 'East', div: 'Central', city: 'Sudbury', name: 'Wolves', bg: '#00205B', color: '#FFFFFF', rival: 'NOB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sudbury_wolves.png' },
  { id: 'WIN', conf: 'West', div: 'West', city: 'Windsor', name: 'Spitfires', bg: '#00205B', color: '#C8102E', rival: 'SAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/windsor_spitfires.png' }
];

// ==========================================
// 3. WHL TEAMS
// ==========================================
export const whlTeams = [
  { id: 'BDN', conf: 'East', div: 'East', city: 'Brandon', name: 'Wheat Kings', bg: '#000000', color: '#FDBB30', rival: 'REG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/brandon_wheat_kings.png' },
  { id: 'CGY', conf: 'East', div: 'Central', city: 'Calgary', name: 'Hitmen', bg: '#000000', color: '#E32636', rival: 'EDM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/calgary_hitmen.png' },
  { id: 'EDM', conf: 'East', div: 'Central', city: 'Edmonton', name: 'Oil Kings', bg: '#D31245', color: '#041E42', rival: 'CGY', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/edmonton_oil_kings.png' },
  { id: 'EVT', conf: 'West', div: 'US', city: 'Everett', name: 'Silvertips', bg: '#00471B', color: '#8A8D8F', rival: 'SEA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/everett_silvertips.png' },
  { id: 'KAM', conf: 'West', div: 'BC', city: 'Kamloops', name: 'Blazers', bg: '#0033A0', color: '#E32636', rival: 'KEL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kamloops_blazers.png' },
  { id: 'KEL', conf: 'West', div: 'BC', city: 'Kelowna', name: 'Rockets', bg: '#008394', color: '#C8102E', rival: 'KAM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kelowna_rockets.png' },
  { id: 'LET', conf: 'East', div: 'Central', city: 'Lethbridge', name: 'Hurricanes', bg: '#041E42', color: '#C8102E', rival: 'MED', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lethbridge_hurricanes.png' },
  { id: 'MED', conf: 'East', div: 'Central', city: 'Medicine Hat', name: 'Tigers', bg: '#F26522', color: '#000000', rival: 'LET', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/medicine_hat_tigers.png' },
  { id: 'MJW', conf: 'East', div: 'East', city: 'Moose Jaw', name: 'Warriors', bg: '#000000', color: '#C8102E', rival: 'REG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/moose_jaw_warriors.png' },
  { id: 'POR', conf: 'West', div: 'US', city: 'Portland', name: 'Winterhawks', bg: '#C8102E', color: '#000000', rival: 'SEA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/portland_winterhawks.png' },
  { id: 'PRA', conf: 'East', div: 'East', city: 'Prince Albert', name: 'Raiders', bg: '#00471B', color: '#FFB81C', rival: 'SAS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/prince_albert_raiders.png' },
  { id: 'PRG', conf: 'West', div: 'BC', city: 'Prince George', name: 'Cougars', bg: '#D31245', color: '#000000', rival: 'KAM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/prince_george_cougars.png' },
  { id: 'RED', conf: 'East', div: 'Central', city: 'Red Deer', name: 'Rebels', bg: '#862633', color: '#000000', rival: 'EDM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/red_deer_rebels.png' },
  { id: 'REG', conf: 'East', div: 'East', city: 'Regina', name: 'Pats', bg: '#041E42', color: '#C8102E', rival: 'MJW', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/regina_pats.png' },
  { id: 'SAS', conf: 'East', div: 'East', city: 'Saskatoon', name: 'Blades', bg: '#0033A0', color: '#FFB81C', rival: 'PRA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/saskatoon_blades.png' },
  { id: 'SEA', conf: 'West', div: 'US', city: 'Seattle', name: 'Thunderbirds', bg: '#002855', color: '#8DC63F', rival: 'POR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/seattle_thunderbirds.png' },
  { id: 'SPO', conf: 'West', div: 'US', city: 'Spokane', name: 'Chiefs', bg: '#C8102E', color: '#041E42', rival: 'TCA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/spokane_chiefs.png' },
  { id: 'SCB', conf: 'East', div: 'East', city: 'Swift Current', name: 'Broncos', bg: '#00471B', color: '#0033A0', rival: 'MJW', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/swift_current_broncos.png' },
  { id: 'TCA', conf: 'West', div: 'US', city: 'Tri-City', name: 'Americans', bg: '#041E42', color: '#C8102E', rival: 'SPO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tri-city_americans.png' },
  { id: 'VAN', conf: 'West', div: 'BC', city: 'Vancouver', name: 'Giants', bg: '#000000', color: '#C8102E', rival: 'VIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vancouver_giants.png' },
  { id: 'PEN', conf: 'West', div: 'BC', city: 'Penticton', name: 'Vees', bg: '#0072CE', color: '#000000', rival: 'KEL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/penticton_vees.png' },
  { id: 'VIC', conf: 'West', div: 'BC', city: 'Victoria', name: 'Royals', bg: '#00205B', color: '#C8102E', rival: 'VAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/victoria_royals.png' },
  { id: 'WEN', conf: 'West', div: 'US', city: 'Wenatchee', name: 'Wild', bg: '#002855', color: '#54B948', rival: 'TCA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/wenatchee_wild.png' }
];

// ==========================================
// 4. QMJHL TEAMS
// ==========================================
export const qmjhlTeams = [
  { id: 'BAT', div: 'East', city: 'Acadie-Bathurst', name: 'Titan', bg: '#862633', color: '#B3995D', rival: 'MON', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/acadie-bathurst_titan.png' },
  { id: 'BAC', div: 'Central', city: 'Baie-Comeau', name: 'Drakkar', bg: '#C8102E', color: '#FFB81C', rival: 'RIM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/baie-comeau_drakkar.png' },
  { id: 'BLA', div: 'West', city: 'Blainville-Boisbriand', name: 'Armada', bg: '#000000', color: '#FFFFFF', rival: 'GAT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/blainville-boisbriand_armada.png' },
  { id: 'CBE', div: 'East', city: 'Cape Breton', name: 'Eagles', bg: '#000000', color: '#FFB81C', rival: 'HAL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/cape_breton_eagles.png' },
  { id: 'CHA', div: 'East', city: 'Charlottetown', name: 'Islanders', bg: '#000000', color: '#FFB81C', rival: 'MON', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/charlottetown_islanders.png' },
  { id: 'CHI', div: 'Central', city: 'Chicoutimi', name: 'Saguenéens', bg: '#00205B', color: '#88D0F6', rival: 'QUE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/chicoutimi_saguen%C3%A9ens.png' },
  { id: 'DRU', div: 'West', city: 'Drummondville', name: 'Voltigeurs', bg: '#C8102E', color: '#000000', rival: 'SHA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/drummondville_voltigeurs.png' },
  { id: 'GAT', div: 'West', city: 'Gatineau', name: 'Olympiques', bg: '#000000', color: '#FFFFFF', rival: 'BLA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/gatineau_olympiques.png' },
  { id: 'HAL', div: 'East', city: 'Halifax', name: 'Mooseheads', bg: '#00471B', color: '#C8102E', rival: 'CBE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/halifax_mooseheads.png' },
  { id: 'MON', div: 'East', city: 'Moncton', name: 'Wildcats', bg: '#C8102E', color: '#041E42', rival: 'SJD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/moncton_wildcats.png' },
  { id: 'QUE', div: 'Central', city: 'Quebec', name: 'Remparts', bg: '#C8102E', color: '#000000', rival: 'RIM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/qu%C3%A9bec_remparts.png' },
  { id: 'RIM', div: 'Central', city: 'Rimouski', name: 'Océanic', bg: '#00205B', color: '#FFFFFF', rival: 'QUE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rimouski_oc%C3%A9anic.png' },
  { id: 'ROU', div: 'West', city: 'Rouyn-Noranda', name: 'Huskies', bg: '#C8102E', color: '#000000', rival: 'VDO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rouyn-noranda_huskies.png' },
  { id: 'SJD', div: 'East', city: 'Saint John', name: 'Sea Dogs', bg: '#00205B', color: '#88D0F6', rival: 'MON', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/saint_john_sea_dogs.png' },
  { id: 'SHA', div: 'West', city: 'Shawinigan', name: 'Cataractes', bg: '#002855', color: '#FFB81C', rival: 'DRU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/shawinigan_cataractes.png' },
  { id: 'SHE', div: 'Central', city: 'Sherbrooke', name: 'Phoenix', bg: '#002855', color: '#88D0F6', rival: 'DRU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sherbrooke_phoenix.png' },
  { id: 'VDO', div: 'West', city: 'Val-d\'Or', name: 'Foreurs', bg: '#00471B', color: '#FFB81C', rival: 'ROU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/val-d_or_foreurs.png' },
  { id: 'VIC', div: 'Central', city: 'Victoriaville', name: 'Tigres', bg: '#000000', color: '#FFB81C', rival: 'DRU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/victoriaville_tigres.png' }
];

// ==========================================
// 5. USHL TEAMS
// ==========================================
export const ushlTeams = [
  { id: 'CDR', conf: 'West', div: 'Western', city: 'Cedar Rapids', name: 'RoughRiders', bg: '#00205B', color: '#C8102E', rival: 'WAT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Cedar_Rapids_RoughRiders.png' },
  { id: 'CHI', conf: 'East', div: 'Eastern', city: 'Chicago', name: 'Steel', bg: '#000000', color: '#54B948', rival: 'GBG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/chicago_steel.png' },
  { id: 'DBQ', conf: 'East', div: 'Eastern', city: 'Dubuque', name: 'Fighting Saints', bg: '#862633', color: '#FFB81C', rival: 'CDR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/dubuque_fighting_saints.png' },
  { id: 'GBG', conf: 'East', div: 'Eastern', city: 'Green Bay', name: 'Gamblers', bg: '#00471B', color: '#FFB81C', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/green_bay_gamblers.png' },
  { id: 'MDS', conf: 'East', div: 'Eastern', city: 'Madison', name: 'Capitols', bg: '#041E42', color: '#C8102E', rival: 'GBG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/madison_capitols.png' },
  { id: 'MSK', conf: 'East', div: 'Eastern', city: 'Muskegon', name: 'Lumberjacks', bg: '#00205B', color: '#FFB81C', rival: 'YTP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Muskegon_Lumberjacks.png' },
  { id: 'NTDP', conf: 'East', div: 'Eastern', city: 'USA', name: 'NTDP', bg: '#041E42', color: '#C8102E', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/u_s__national_team_development_program.png' },
  { id: 'YTP', conf: 'East', div: 'Eastern', city: 'Youngstown', name: 'Phantoms', bg: '#000000', color: '#C8102E', rival: 'MSK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/youngstown_phantoms.png' },
  { id: 'DMB', conf: 'West', div: 'Western', city: 'Des Moines', name: 'Buccaneers', bg: '#00471B', color: '#C8102E', rival: 'OMH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/des_moines_buccaneers.png' },
  { id: 'FRG', conf: 'West', div: 'Western', city: 'Fargo', name: 'Force', bg: '#00205B', color: '#54B948', rival: 'SFS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fargo_force.png' },
  { id: 'LNC', conf: 'West', div: 'Western', city: 'Lincoln', name: 'Stars', bg: '#000000', color: '#C8102E', rival: 'OMH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lincoln_stars.png' },
  { id: 'OMH', conf: 'West', div: 'Western', city: 'Omaha', name: 'Lancers', bg: '#00205B', color: '#F26522', rival: 'LNC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/omaha_lancers.png' },
  { id: 'SCM', conf: 'West', div: 'Western', city: 'Sioux City', name: 'Musketeers', bg: '#00471B', color: '#FFB81C', rival: 'SFS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sioux_city_musketeers.png' },
  { id: 'SFS', conf: 'West', div: 'Western', city: 'Sioux Falls', name: 'Stampede', bg: '#00205B', color: '#FFB81C', rival: 'SCM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sioux_falls_stampede.png' },
  { id: 'TCS', conf: 'West', div: 'Western', city: 'Tri-City', name: 'Storm', bg: '#002855', color: '#8DC63F', rival: 'OMH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tri-city_storm.png' },
  { id: 'WAT', conf: 'East', div: 'Eastern', city: 'Waterloo', name: 'Black Hawks', bg: '#000000', color: '#C8102E', rival: 'CDR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Waterloo_Black_Hawks.png' }
];

// ==========================================
// 6. AHL TEAMS
// ==========================================
export const ahlTeams = [
  { id: 'PRO', conf: 'East', div: 'Atlantic', city: 'Providence', name: 'Bruins', bg: '#000000', color: '#FFB81C', rival: 'HFD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Providence_Bruins.png' },
  { id: 'ROC', conf: 'East', div: 'North', city: 'Rochester', name: 'Americans', bg: '#00205B', color: '#C8102E', rival: 'SYR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Rochester_Americans.png' },
  { id: 'GR', conf: 'West', div: 'Central', city: 'Grand Rapids', name: 'Griffins', bg: '#000000', color: '#B3995D', rival: 'MIL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Grand_Rapids_Griffins.png' },
  { id: 'HER', conf: 'East', div: 'Atlantic', city: 'Hershey', name: 'Bears', bg: '#3B2314', color: '#C5B358', rival: 'WBS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Hershey_Bears.png' },
  { id: 'WBS', conf: 'East', div: 'Atlantic', city: 'Wilkes-Barre/Scranton', name: 'Penguins', bg: '#000000', color: '#FFB81C', rival: 'HER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Wilkes-Barre_Scranton_Penguins.png' },
  { id: 'SYR', conf: 'East', div: 'North', city: 'Syracuse', name: 'Crunch', bg: '#00205B', color: '#88D0F6', rival: 'ROC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Syracuse_Crunch.png' },
  { id: 'CLE', conf: 'East', div: 'North', city: 'Cleveland', name: 'Monsters', bg: '#000000', color: '#002D62', rival: 'GR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Cleveland_Monsters.png' },
  { id: 'MIL', conf: 'West', div: 'Central', city: 'Milwaukee', name: 'Admirals', bg: '#00205B', color: '#88D0F6', rival: 'CHI_AHL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Milwaukee_Admirals.png' },
  { id: 'CHI_AHL', conf: 'West', div: 'Central', city: 'Chicago', name: 'Wolves', bg: '#000000', color: '#FFB81C', rival: 'MIL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Chicago_Wolves.png' },
  { id: 'TEX', conf: 'West', div: 'Central', city: 'Texas', name: 'Stars', bg: '#006847', color: '#8F8F8C', rival: 'BAK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Texas_Stars.png' },
  { id: 'BAK', conf: 'West', div: 'Pacific', city: 'Bakersfield', name: 'Condors', bg: '#00205B', color: '#F26522', rival: 'ONT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Bakersfield_Condors.png' },
  { id: 'ONT', conf: 'West', div: 'Pacific', city: 'Ontario', name: 'Reign', bg: '#000000', color: '#A2AAAD', rival: 'SD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Ontario_Reign.png' },
  { id: 'SD', conf: 'West', div: 'Pacific', city: 'San Diego', name: 'Gulls', bg: '#F47A38', color: '#00205B', rival: 'ONT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/San_Diego_Gulls.png' },
  { id: 'CV', conf: 'West', div: 'Pacific', city: 'Coachella Valley', name: 'Firebirds', bg: '#001628', color: '#FF4C00', rival: 'SD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/coachella_valley_firebirds.png' },
  { id: 'ABB', conf: 'West', div: 'Pacific', city: 'Abbotsford', name: 'Canucks', bg: '#00205B', color: '#00843D', rival: 'CGY_AHL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/abbotsford_canucks.png' },
  { id: 'CGY_AHL', conf: 'West', div: 'Pacific', city: 'Calgary', name: 'Wranglers', bg: '#C8102E', color: '#F15A24', rival: 'ABB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/calgary_wranglers.png' },
  // The Islanders' farm club moved from Bridgeport to Hamilton for 2026-27.
  { id: 'HAM', conf: 'East', div: 'Atlantic', city: 'Hamilton', name: 'Hammers', bg: '#00539B', color: '#F47D30', rival: 'HFD', logo: '/img/sl/logos/2/6977/full/hamilton-hammers-logo-primary-2027-697773652027.png' },
  { id: 'CLT', conf: 'East', div: 'Atlantic', city: 'Charlotte', name: 'Checkers', bg: '#000000', color: '#C8102E', rival: 'HER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Charlotte_Checkers.png' },
  { id: 'HFD', conf: 'East', div: 'Atlantic', city: 'Hartford', name: 'Wolf Pack', bg: '#085898', color: '#C8102E', rival: 'HAM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Hartford_Wolf_Pack.png' },
  { id: 'LVP', conf: 'East', div: 'Atlantic', city: 'Lehigh Valley', name: 'Phantoms', bg: '#000000', color: '#F26522', rival: 'WBS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Lehigh_Valley_Phantoms.png' },
  { id: 'SPR', conf: 'East', div: 'Atlantic', city: 'Springfield', name: 'Thunderbirds', bg: '#002F87', color: '#FCB514', rival: 'HER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Springfield_Thunderbirds.png' },
  { id: 'BEL', conf: 'East', div: 'North', city: 'Belleville', name: 'Senators', bg: '#C8102E', color: '#000000', rival: 'TOR_AHL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/belleville_senators.png' },
  { id: 'LAV', conf: 'East', div: 'North', city: 'Laval', name: 'Rocket', bg: '#003C71', color: '#FFFFFF', rival: 'SYR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/laval_rocket.png' },
  { id: 'TOR_AHL', conf: 'East', div: 'North', city: 'Toronto', name: 'Marlies', bg: '#00205B', color: '#FFFFFF', rival: 'BEL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Toronto_Marlies.png' },
  { id: 'UTI', conf: 'East', div: 'North', city: 'Utica', name: 'Comets', bg: '#CE1126', color: '#000000', rival: 'SYR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/utica_comets.png' },
  { id: 'IA', conf: 'West', div: 'Central', city: 'Iowa', name: 'Wild', bg: '#154734', color: '#A6192E', rival: 'MIL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Iowa_Wild.png' },
  { id: 'MB', conf: 'West', div: 'Central', city: 'Manitoba', name: 'Moose', bg: '#041E42', color: '#A2AAAD', rival: 'IA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Manitoba_Moose.png' },
  { id: 'RFD', conf: 'West', div: 'Central', city: 'Rockford', name: 'IceHogs', bg: '#000000', color: '#CF0A2C', rival: 'MIL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Rockford_Icehogs.png' },
  { id: 'COL_AHL', conf: 'West', div: 'Pacific', city: 'Colorado', name: 'Eagles', bg: '#12368B', color: '#FFD457', rival: 'TUC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/colorado_eagles.png' },
  { id: 'HSK', conf: 'West', div: 'Pacific', city: 'Henderson', name: 'Silver Knights', bg: '#333F48', color: '#B3A369', rival: 'COL_AHL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/henderson_silver_knights.png' },
  { id: 'SJS_AHL', conf: 'West', div: 'Pacific', city: 'San Jose', name: 'Barracuda', bg: '#006D75', color: '#EA6D13', rival: 'ONT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/San_Jose_Barracuda.png' },
  { id: 'TUC', conf: 'West', div: 'Pacific', city: 'Tucson', name: 'Roadrunners', bg: '#8C2633', color: '#382888', rival: 'COL_AHL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Tucson_Roadrunners.png' }
];

// ==========================================
// 7. NCAA TEAMS (60+ D1 Programs)
// ==========================================
export const ncaaTeams = [
  // Hockey East
  { id: 'BC', ncaaConf: 'Hockey East', name: 'Boston College Eagles', bg: '#862633', color: '#BC9B6A', rival: 'BU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/boston_college_eagles.png' },
  { id: 'BU', ncaaConf: 'Hockey East', name: 'Boston University Terriers', bg: '#CC0000', color: '#FFFFFF', rival: 'BC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/boston_university_terriers.png' },
  { id: 'UCONN', ncaaConf: 'Hockey East', name: 'UConn Huskies', bg: '#000E2F', color: '#FFFFFF', rival: 'UMASS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/connecticut_huskies.png' },
  { id: 'MAINE', ncaaConf: 'Hockey East', name: 'Maine Black Bears', bg: '#003263', color: '#B0D7FF', rival: 'UNH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/maine_black_bears.png' },
  { id: 'UMASS', ncaaConf: 'Hockey East', name: 'UMass Minutemen', bg: '#881C1C', color: '#FFFFFF', rival: 'UML', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/umass_minutemen.png' },
  { id: 'UML', ncaaConf: 'Hockey East', name: 'UMass Lowell River Hawks', bg: '#003E7E', color: '#C8102E', rival: 'UMASS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/umass_lowell_river_hawks.png' },
  { id: 'MER', ncaaConf: 'Hockey East', name: 'Merrimack Warriors', bg: '#002855', color: '#F3A900', rival: 'UML', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/merrimack_warriors.png' },
  { id: 'UNH', ncaaConf: 'Hockey East', name: 'New Hampshire Wildcats', bg: '#041E42', color: '#FFFFFF', rival: 'MAINE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/new_hampshire_wildcats.png' },
  { id: 'NU', ncaaConf: 'Hockey East', name: 'Northeastern Huskies', bg: '#CC0000', color: '#000000', rival: 'BU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/northeastern_huskies.png' },
  { id: 'PROV', ncaaConf: 'Hockey East', name: 'Providence Friars', bg: '#000000', color: '#FFFFFF', rival: 'BC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/providence_friars.png' },
  { id: 'UVM', ncaaConf: 'Hockey East', name: 'Vermont Catamounts', bg: '#005710', color: '#FFC72C', rival: 'UNH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vermont_catamounts.png' },

  // Big Ten
  { id: 'UMICH', ncaaConf: 'Big Ten', name: 'Michigan Wolverines', bg: '#00274C', color: '#FFCB05', rival: 'MSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/michigan_wolverines.png' },
  { id: 'MSU', ncaaConf: 'Big Ten', name: 'Michigan State Spartans', bg: '#18453B', color: '#FFFFFF', rival: 'UMICH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/michigan_state_spartans.png' },
  { id: 'MINN', ncaaConf: 'Big Ten', name: 'Minnesota Golden Gophers', bg: '#7A0019', color: '#FFCC33', rival: 'WIS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/minnesota_golden_gophers.png' },
  { id: 'ND', ncaaConf: 'Big Ten', name: 'Notre Dame Fighting Irish', bg: '#0C2340', color: '#C99700', rival: 'UMICH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/notre_dame_fighting_irish.png' },
  { id: 'OSU', ncaaConf: 'Big Ten', name: 'Ohio State Buckeyes', bg: '#CE1126', color: '#666666', rival: 'UMICH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ohio_state_buckeyes.png' },
  { id: 'PSU', ncaaConf: 'Big Ten', name: 'Penn State Nittany Lions', bg: '#041E42', color: '#FFFFFF', rival: 'OSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/penn_state_nittany_lions.png' },
  { id: 'WIS', ncaaConf: 'Big Ten', name: 'Wisconsin Badgers', bg: '#C5050C', color: '#FFFFFF', rival: 'MINN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/wisconsin_badgers.png' },

  // NCHC
  { id: 'CC', ncaaConf: 'NCHC', name: 'Colorado College Tigers', bg: '#000000', color: '#F3A900', rival: 'DU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/colorado_college_tigers.png' },
  { id: 'DU', ncaaConf: 'NCHC', name: 'Denver Pioneers', bg: '#8B2332', color: '#8B6F4E', rival: 'CC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/denver_pioneers.png' },
  { id: 'MIA', ncaaConf: 'NCHC', name: 'Miami RedHawks', bg: '#B61E2E', color: '#000000', rival: 'WMU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/miami_redhawks.png' },
  { id: 'UMD', ncaaConf: 'NCHC', name: 'Minnesota Duluth Bulldogs', bg: '#7A0019', color: '#FFCC33', rival: 'MINN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/minnesota-duluth_bulldogs.png' },
  { id: 'UND', ncaaConf: 'NCHC', name: 'North Dakota Fighting Hawks', bg: '#009A44', color: '#000000', rival: 'MINN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/north_dakota_fighting_hawks.png' },
  { id: 'OMA', ncaaConf: 'NCHC', name: 'Omaha Mavericks', bg: '#000000', color: '#D71920', rival: 'UND', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/nebraska-omaha_mavericks.png' },
  { id: 'SCSU', ncaaConf: 'NCHC', name: 'St. Cloud State Huskies', bg: '#A10214', color: '#000000', rival: 'UMD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/st__cloud_state_huskies.png' },
  { id: 'WMU', ncaaConf: 'NCHC', name: 'Western Michigan Broncos', bg: '#532E1C', color: '#F1B82D', rival: 'MIA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/western_michigan_broncos.png' },

  // ECAC
  { id: 'BRN', ncaaConf: 'ECAC', name: 'Brown Bears', bg: '#4E3629', color: '#C00404', rival: 'YALE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/brown_bears.png' },
  { id: 'CLK', ncaaConf: 'ECAC', name: 'Clarkson Golden Knights', bg: '#00553F', color: '#FFD204', rival: 'SLU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/clarkson_golden_knights.png' },
  { id: 'COLG', ncaaConf: 'ECAC', name: 'Colgate Raiders', bg: '#821019', color: '#FFFFFF', rival: 'COR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/colgate_raiders.png' },
  { id: 'COR', ncaaConf: 'ECAC', name: 'Cornell Big Red', bg: '#B31B1B', color: '#FFFFFF', rival: 'HAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/cornell_big_red.png' },
  { id: 'DAR', ncaaConf: 'ECAC', name: 'Dartmouth Big Green', bg: '#00693E', color: '#FFFFFF', rival: 'HAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/dartmouth_big_green.png' },
  { id: 'HAR', ncaaConf: 'ECAC', name: 'Harvard Crimson', bg: '#A51C30', color: '#FFFFFF', rival: 'YALE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/harvard_crimson.png' },
  { id: 'PRI', ncaaConf: 'ECAC', name: 'Princeton Tigers', bg: '#FF6000', color: '#000000', rival: 'COR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/princeton_tigers.png' },
  { id: 'QU', ncaaConf: 'ECAC', name: 'Quinnipiac Bobcats', bg: '#0A2240', color: '#EAAA00', rival: 'YALE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/quinnipiac_bobcats.png' },
  { id: 'RPI', ncaaConf: 'ECAC', name: 'RPI Engineers', bg: '#E2231A', color: '#000000', rival: 'UNI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rpi_engineers.png' },
  { id: 'SLU', ncaaConf: 'ECAC', name: 'St. Lawrence Saints', bg: '#AF1E2D', color: '#41273B', rival: 'CLK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/st__lawrence_saints.png' },
  { id: 'UNI', ncaaConf: 'ECAC', name: 'Union Garnet Chargers', bg: '#822433', color: '#FFFFFF', rival: 'RPI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/union_garnet_chargers.png' },
  { id: 'YALE', ncaaConf: 'ECAC', name: 'Yale Bulldogs', bg: '#0F4D92', color: '#FFFFFF', rival: 'HAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/yale_bulldogs.png' },

  // CCHA
  { id: 'AUG', ncaaConf: 'CCHA', name: 'Augustana Vikings', bg: '#002D62', color: '#FFC72C', rival: 'BSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/augustana_vikings.png' },
  { id: 'BSU', ncaaConf: 'CCHA', name: 'Bemidji State Beavers', bg: '#004D44', color: '#FFFFFF', rival: 'MSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bemidji_state_beavers.png' },
  { id: 'BGSU', ncaaConf: 'CCHA', name: 'Bowling Green Falcons', bg: '#4F2C1D', color: '#FF7300', rival: 'MIA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bowling_green_falcons.png' },
  { id: 'FSU', ncaaConf: 'CCHA', name: 'Ferris State Bulldogs', bg: '#BA0C2F', color: '#FFD100', rival: 'LSSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ferris_state_bulldogs.png' },
  { id: 'LSSU', ncaaConf: 'CCHA', name: 'Lake Superior State Lakers', bg: '#003F87', color: '#FFC61E', rival: 'MTU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lake_superior_lakers.png' },
  { id: 'MTU', ncaaConf: 'CCHA', name: 'Michigan Tech Huskies', bg: '#000000', color: '#FFCD00', rival: 'NMU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/michigan_tech_huskies.png' },
  { id: 'MSUM', ncaaConf: 'CCHA', name: 'Minnesota State Mavericks', bg: '#480059', color: '#F1E6B2', rival: 'BSU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/minnesota_state_mavericks.png' },
  { id: 'NMU', ncaaConf: 'CCHA', name: 'Northern Michigan Wildcats', bg: '#005A3B', color: '#FFC72A', rival: 'MTU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/northern_michigan_wildcats.png' },
  { id: 'STT', ncaaConf: 'CCHA', name: 'St. Thomas Tommies', bg: '#500000', color: '#999999', rival: 'MSUM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/st__thomas_tommies.png' },

  // Atlantic Hockey
  { id: 'AFA', ncaaConf: 'Atlantic Hockey America', name: 'Air Force Falcons', bg: '#003087', color: '#8A8D8F', rival: 'ARMY', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/air_force_falcons.png' },
  { id: 'AIC', ncaaConf: 'Atlantic Hockey America', name: 'AIC Yellow Jackets', bg: '#000000', color: '#F2A900', rival: 'HC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/american_international_yellowjackets.png' },
  { id: 'ARMY', ncaaConf: 'Atlantic Hockey America', name: 'Army Black Knights', bg: '#000000', color: '#D4BF91', rival: 'AFA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/army_black_knights.png' },
  { id: 'BEN', ncaaConf: 'Atlantic Hockey America', name: 'Bentley Falcons', bg: '#005A8B', color: '#FFFFFF', rival: 'HC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bentley_falcons.png' },
  { id: 'CAN', ncaaConf: 'Atlantic Hockey America', name: 'Canisius Golden Griffins', bg: '#00274C', color: '#F2A900', rival: 'NIAE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/canisius_golden_griffins.png' },
  { id: 'HC', ncaaConf: 'Atlantic Hockey America', name: 'Holy Cross Crusaders', bg: '#602D89', color: '#FFFFFF', rival: 'BEN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/holy_cross_crusaders.png' },
  { id: 'MERC', ncaaConf: 'Atlantic Hockey America', name: 'Mercyhurst Lakers', bg: '#005A3B', color: '#FFFFFF', rival: 'CAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mercyhurst_lakers.png' },
  { id: 'NIAE', ncaaConf: 'Atlantic Hockey America', name: 'Niagara Purple Eagles', bg: '#582C83', color: '#FFFFFF', rival: 'CAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/niagara_purple_eagles.png' },
  { id: 'RIT', ncaaConf: 'Atlantic Hockey America', name: 'RIT Tigers', bg: '#F36E21', color: '#000000', rival: 'NIAE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rit_tigers.png' },
  { id: 'RMU', ncaaConf: 'Atlantic Hockey America', name: 'Robert Morris Colonials', bg: '#001E41', color: '#AA182C', rival: 'MERC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/robert_morris_colonials.png' },
  { id: 'SHU', ncaaConf: 'Atlantic Hockey America', name: 'Sacred Heart Pioneers', bg: '#C8102E', color: '#C1C6C8', rival: 'QU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sacred_heart_pioneers.png' },

  // Independents
  { id: 'UAF', ncaaConf: 'Independent', name: 'Alaska Nanooks', bg: '#0047AB', color: '#F3D54E', rival: 'UAA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/alaska_nanooks.png' },
  { id: 'UAA', ncaaConf: 'Independent', name: 'Alaska Anchorage Seawolves', bg: '#00583D', color: '#FFC425', rival: 'UAF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/alaska-anchorage_seawolves.png' },
  { id: 'LIND', ncaaConf: 'Independent', name: 'Lindenwood Lions', bg: '#000000', color: '#B5A36A', rival: 'SHU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lindenwood_lions.png' },
  { id: 'STO', ncaaConf: 'Independent', name: 'Stonehill Skyhawks', bg: '#4B2682', color: '#FFFFFF', rival: 'MERC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/stonehill_skyhawks.png' }
];

// ==========================================
// 8. SHL TEAMS (SWEDEN)
// ==========================================
export const shlTeams = [
  { id: 'LHF', place: 'Luleå', name: 'Luleå HF', bg: '#C8102E', color: '#FFB81C', rival: 'SAIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lule%C3%A5_hf.png' },
  { id: 'SAIK', place: 'Skellefteå', name: 'Skellefteå AIK', bg: '#000000', color: '#FFB81C', rival: 'LHF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/skellefte%C3%A5_aik.png' },
  { id: 'FBK', place: 'Karlstad', name: 'Färjestad BK', bg: '#00471B', color: '#FFB81C', rival: 'FHC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/f%C3%A4rjestads_bk.png' },
  { id: 'FHC', place: 'Gothenburg', name: 'Frölunda HC', bg: '#C8102E', color: '#00471B', rival: 'FBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fr%C3%B6lunda_hc.png' },
  { id: 'VHK', place: 'Växjö', name: 'Växjö Lakers', bg: '#00205B', color: '#F26522', rival: 'RBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/v%C3%A4xj%C3%B6_lakers_hc.png' },
  { id: 'RBK', place: 'Ängelholm', name: 'Rögle BK', bg: '#00471B', color: '#FFFFFF', rival: 'MIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/r%C3%B6gle_bk.png' },
  // 2026-27. Djurgården came up for 2025-26 in MoDo's place, and Björklöven
  // for 2026-27 in Leksand's.
  { id: 'DIF', place: 'Stockholm', name: 'Djurgårdens IF', bg: '#0060C0', color: '#E0E020', rival: 'FBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/djurg%C3%A5rdens_if.png' },
  { id: 'MIF', place: 'Malmö', name: 'Malmö Redhawks', bg: '#000000', color: '#C8102E', rival: 'RBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/if_malm%C3%B6_redhawks.png' },
  { id: 'LHC', place: 'Linköping', name: 'Linköping HC', bg: '#00205B', color: '#C8102E', rival: 'HV71', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/link%C3%B6ping_hc.png' },
  { id: 'OHK', place: 'Örebro', name: 'Örebro HK', bg: '#C8102E', color: '#000000', rival: 'TIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/%C3%B6rebro_hk.png' },
  { id: 'TIK', place: 'Timrå', name: 'Timrå IK', bg: '#C8102E', color: '#FFFFFF', rival: 'OHK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/timr%C3%A5_ik.png' },
  { id: 'HV71', place: 'Jönköping', name: 'HV71', bg: '#00205B', color: '#FFB81C', rival: 'LHC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hv71.png' },
  { id: 'BIF', place: 'Gävle', name: 'Brynäs IF', bg: '#000000', color: '#C8102E', rival: 'DIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bryn%C3%A4s_if.png' },
  { id: 'BJO', place: 'Umeå', name: 'IF Björklöven', bg: '#006040', color: '#FFFFFF', rival: 'SAIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/if_bj%C3%B6rkl%C3%B6ven.png' }
];

// ==========================================
// 9. LIIGA TEAMS (FINLAND)
// ==========================================
export const liigaTeams = [
  { id: 'TAP', place: 'Tampere', name: 'Tappara', bg: '#00205B', color: '#F26522', rival: 'ILK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tampere_tappara.png' },
  { id: 'ILK', place: 'Tampere', name: 'Ilves', bg: '#00471B', color: '#FFB81C', rival: 'TAP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tampere_ilves.png' },
  { id: 'HIFK', place: 'Helsinki', name: 'HIFK', bg: '#C8102E', color: '#00205B', rival: 'JOK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/helsinki_hifk.png' },
  // Jokerit came back to the Liiga for 2026-27.
  { id: 'JOK', place: 'Helsinki', name: 'Jokerit', bg: '#C8102E', color: '#000000', rival: 'HIFK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/helsinki_jokerit.png' },
  { id: 'KAR', place: 'Oulu', name: 'Kärpät', bg: '#000000', color: '#FFB81C', rival: 'TAP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/oulu_k%C3%A4rp%C3%A4t.png' },
  { id: 'TPS', place: 'Turku', name: 'TPS', bg: '#000000', color: '#FFFFFF', rival: 'HIFK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/turku_tps.png' },
  { id: 'LUK', place: 'Rauma', name: 'Lukko', bg: '#00205B', color: '#FFB81C', rival: 'ASS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rauma_lukko.png' },
  { id: 'KAL', place: 'Kuopio', name: 'KalPa', bg: '#FFB81C', color: '#000000', rival: 'JYP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kuopio_kalpa.png' },
  { id: 'PEL', place: 'Lahti', name: 'Pelicans', bg: '#00205B', color: '#F26522', rival: 'HIFK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lahti_pelicans.png' },
  { id: 'KOO', place: 'Kouvola', name: 'KooKoo', bg: '#000000', color: '#F26522', rival: 'PEL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kouvola_kookoo.png' },
  { id: 'HPK', place: 'Hämeenlinna', name: 'HPK', bg: '#F26522', color: '#00205B', rival: 'TAP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/h%C3%A4meenlinna_hpk.png' },
  { id: 'JYP', place: 'Jyväskylä', name: 'JYP', bg: '#C8102E', color: '#000000', rival: 'KAL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/jyv%C3%A4skyl%C3%A4_jyp.png' },
  { id: 'SAI', place: 'Lappeenranta', name: 'SaiPa', bg: '#FFB81C', color: '#000000', rival: 'KOO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lappeenranta_saipa.png' },
  { id: 'JUK', place: 'Mikkeli', name: 'Jukurit', bg: '#00205B', color: '#FFB81C', rival: 'KAL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/jukurit_mikkeli.png' },
  { id: 'SPO', place: 'Vaasa', name: 'Vaasan Sport', bg: '#C8102E', color: '#FFB81C', rival: 'KAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vaasa_sport.png' },
  { id: 'ASS', place: 'Pori', name: 'Ässät', bg: '#C8102E', color: '#000000', rival: 'LUK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/pori_%C3%A4ss%C3%A4t.png' },
  { id: 'AKH', place: 'Espoo', name: 'Kiekko-Espoo', bg: '#00205B', color: '#FFB81C', rival: 'HIFK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kiekko-espoo.png' }
];

// ==========================================
// 9b. NORDIC JUNIOR TEAMS (J20 NATIONELL, U20 SM-SARJA)
// ==========================================
// J20 Nationell, the Swedish under-twenty league.
//
// These were derived from the fourteen SHL clubs with the men's crest and the
// men's name, which got the idea across and not much else: five of the clubs a
// Swedish junior actually plays against have no men's team in this game at all,
// and every badge on screen was the senior one. These are the real clubs with
// their own J20 crests. seniorId is the men's side to be called up to. Five
// of them (AIK, Leksand, MoDo, Mora and Södertälje) are in HockeyAllsvenskan
// this season, so the step up finds the club in whichever tier it's in
// (findClubLeague) rather than assuming the SHL.
export const j20Teams = [
  { id: 'LHF-J20', conf: 'North', place: 'Luleå', name: 'Luleå HF J20', bg: '#C8102E', color: '#FFB81C', rival: 'SAIK-J20', seniorId: 'LHF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lule%C3%A5_hf_j20.png' },
  { id: 'SAIK-J20', conf: 'North', place: 'Skellefteå', name: 'Skellefteå AIK J20', bg: '#000000', color: '#FFB81C', rival: 'LHF-J20', seniorId: 'SAIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/skellefte%C3%A5_aik_j20.png' },
  { id: 'FBK-J20', conf: 'South', place: 'Karlstad', name: 'Färjestad BK J20', bg: '#00471B', color: '#FFB81C', rival: 'FHC-J20', seniorId: 'FBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/f%C3%A4rjestads_bk_j20.png' },
  { id: 'FHC-J20', conf: 'South', place: 'Gothenburg', name: 'Frölunda HC J20', bg: '#C8102E', color: '#00471B', rival: 'FBK-J20', seniorId: 'FHC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fr%C3%B6lunda_hc_j20.png' },
  { id: 'VHK-J20', conf: 'South', place: 'Växjö', name: 'Växjö Lakers J20', bg: '#00205B', color: '#F26522', rival: 'RBK-J20', seniorId: 'VHK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/v%C3%A4xj%C3%B6_lakers_hc_j20.png' },
  { id: 'RBK-J20', conf: 'South', place: 'Ängelholm', name: 'Rögle BK J20', bg: '#00471B', color: '#FFFFFF', rival: 'MIF-J20', seniorId: 'RBK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/r%C3%B6gle_bk_j20.png' },
  { id: 'LIF-J20', conf: 'North', place: 'Leksand', name: 'Leksands IF J20', bg: '#00205B', color: '#FFFFFF', rival: 'MORA-J20', seniorId: 'LIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/leksands_if_j20.png' },
  { id: 'MIF-J20', conf: 'South', place: 'Malmö', name: 'Malmö Redhawks J20', bg: '#000000', color: '#C8102E', rival: 'RBK-J20', seniorId: 'MIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/if_malm%C3%B6_redhawks_j20.png' },
  { id: 'LHC-J20', conf: 'South', place: 'Linköping', name: 'Linköping HC J20', bg: '#00205B', color: '#C8102E', rival: 'HV71-J20', seniorId: 'LHC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/link%C3%B6ping_hc_j20.png' },
  { id: 'OHK-J20', conf: 'South', place: 'Örebro', name: 'Örebro HK J20', bg: '#C8102E', color: '#000000', rival: 'TIK-J20', seniorId: 'OHK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/%C3%B6rebro_hk_j20.png' },
  { id: 'TIK-J20', conf: 'North', place: 'Timrå', name: 'Timrå IK J20', bg: '#C8102E', color: '#FFFFFF', rival: 'OHK-J20', seniorId: 'TIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/timr%C3%A5_ik_j20.png' },
  { id: 'HV71-J20', conf: 'South', place: 'Jönköping', name: 'HV71 J20', bg: '#00205B', color: '#FFB81C', rival: 'LHC-J20', seniorId: 'HV71', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hv71_j20.png' },
  { id: 'BIF-J20', conf: 'North', place: 'Gävle', name: 'Brynäs IF J20', bg: '#000000', color: '#C8102E', rival: 'LIF-J20', seniorId: 'BIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bryn%C3%A4s_if_j20.png' },
  { id: 'MODO-J20', conf: 'North', place: 'Örnsköldsvik', name: 'MoDo Hockey J20', bg: '#C8102E', color: '#00471B', rival: 'BJL-J20', seniorId: 'MODO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/modo_hockey_j20.png' },
  { id: 'DIF-J20', conf: 'North', place: 'Stockholm', name: 'Djurgårdens IF J20', bg: '#002E5F', color: '#D2232A', rival: 'AIK-J20', seniorId: 'DIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/djurg%C3%A5rdens_if_j20.png' },
  { id: 'AIK-J20', conf: 'North', place: 'Stockholm', name: 'AIK J20', bg: '#000000', color: '#FFDA00', rival: 'DIF-J20', seniorId: 'AIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/aik_j20.png' },
  { id: 'SSK-J20', conf: 'South', place: 'Södertälje', name: 'Södertälje SK J20', bg: '#C8102E', color: '#FFFFFF', rival: 'DIF-J20', seniorId: 'SSK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/s%C3%B6dert%C3%A4lje_sk_j20.png' },
  { id: 'MORA-J20', conf: 'North', place: 'Mora', name: 'Mora IK J20', bg: '#C8102E', color: '#000000', rival: 'LIF-J20', seniorId: 'MORA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mora_ik_j20.png' },
  { id: 'BJL-J20', conf: 'North', place: 'Umeå', name: 'IF Björklöven J20', bg: '#00693E', color: '#FFB81C', rival: 'MODO-J20', seniorId: 'BJO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/if_bj%C3%B6rkl%C3%B6ven_j20.png' },
  // In the league since it grew to 24 in 2026, with their senior clubs' crests.
  { id: 'HUD-J20', conf: 'North', place: 'Huddinge', name: 'Huddinge IK J20', bg: '#242A76', color: '#C194A6', rival: 'SOL-J20', seniorId: 'HUD', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/huddinge_ik.png' },
  { id: 'SOL-J20', conf: 'North', place: 'Sollentuna', name: 'Sollentuna HC J20', bg: '#6E1929', color: '#C59398', rival: 'HUD-J20', seniorId: 'SOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sollentuna_hc.png' },
  { id: 'VIK-J20', conf: 'South', place: 'Västerås', name: 'Västerås IK J20', bg: '#000000', color: '#F2D200', rival: 'OHK-J20', seniorId: 'VIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vik_v%C3%A4ster%C3%A5s_hk.png' },
  { id: 'BIK-J20', conf: 'South', place: 'Karlskoga', name: 'BIK Karlskoga J20', bg: '#1A6BB0', color: '#FFFFFF', rival: 'FBK-J20', seniorId: 'BIK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bik_karlskoga.png' },
  { id: 'TAIF-J20', conf: 'South', place: 'Tingsryd', name: 'Tingsryds AIF J20', bg: '#75A093', color: '#FFFFFF', rival: 'VHK-J20', seniorId: 'TAIF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tingsryds_aif.png' }
];

// U20 SM-sarja, the Finnish under-twenty league. Finland calls these the
// A-juniors and the crest pack files them that way.
export const u20Teams = [
  { id: 'TAP-U20', place: 'Tampere', name: 'Tappara U20', bg: '#00205B', color: '#F26522', rival: 'ILK-U20', seniorId: 'TAP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tampere_tappara_a.png' },
  { id: 'ILK-U20', place: 'Tampere', name: 'Ilves U20', bg: '#00471B', color: '#FFB81C', rival: 'TAP-U20', seniorId: 'ILK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tampere_ilves_a.png' },
  { id: 'HIFK-U20', place: 'Helsinki', name: 'HIFK U20', bg: '#C8102E', color: '#00205B', rival: 'JOK-U20', seniorId: 'HIFK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/helsinki_hifk_a.png' },
  { id: 'KAR-U20', place: 'Oulu', name: 'Kärpät U20', bg: '#000000', color: '#FFB81C', rival: 'TAP-U20', seniorId: 'KAR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/oulu_k%C3%A4rp%C3%A4t_a.png' },
  { id: 'TPS-U20', place: 'Turku', name: 'TPS U20', bg: '#000000', color: '#FFFFFF', rival: 'HIFK-U20', seniorId: 'TPS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/turku_tps_a.png' },
  { id: 'LUK-U20', place: 'Rauma', name: 'Lukko U20', bg: '#00205B', color: '#FFB81C', rival: 'TPS-U20', seniorId: 'LUK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rauma_lukko_a.png' },
  { id: 'KAL-U20', place: 'Kuopio', name: 'KalPa U20', bg: '#FFB81C', color: '#000000', rival: 'JYP-U20', seniorId: 'KAL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kuopio_kalpa_a.png' },
  { id: 'PEL-U20', place: 'Lahti', name: 'Pelicans U20', bg: '#00205B', color: '#F26522', rival: 'HIFK-U20', seniorId: 'PEL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lahti_pelicans_a.png' },
  { id: 'KOO-U20', place: 'Kouvola', name: 'KooKoo U20', bg: '#000000', color: '#F26522', rival: 'PEL-U20', seniorId: 'KOO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kouvola_kookoo_a.png' },
  { id: 'HPK-U20', place: 'Hämeenlinna', name: 'HPK U20', bg: '#F26522', color: '#00205B', rival: 'TAP-U20', seniorId: 'HPK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/h%C3%A4meenlinna_hpk_a.png' },
  { id: 'JYP-U20', place: 'Jyväskylä', name: 'JYP U20', bg: '#C8102E', color: '#000000', rival: 'KAL-U20', seniorId: 'JYP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/jyv%C3%A4skyl%C3%A4_jyp_a.png' },
  { id: 'SAI-U20', place: 'Lappeenranta', name: 'SaiPa U20', bg: '#FFB81C', color: '#000000', rival: 'KOO-U20', seniorId: 'SAI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lappeenranta_saipa_a.png' },
  { id: 'JUK-U20', place: 'Mikkeli', name: 'Jukurit U20', bg: '#00205B', color: '#FFB81C', rival: 'KAL-U20', seniorId: 'JUK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mikkeli_jukurit_a.png' },
  { id: 'SPO-U20', place: 'Vaasa', name: 'Vaasan Sport U20', bg: '#C8102E', color: '#FFB81C', rival: 'KAR-U20', seniorId: 'SPO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vaasa_sport_a.png' },
  { id: 'AKH-U20', place: 'Espoo', name: 'Kiekko-Espoo U20', bg: '#00205B', color: '#FFB81C', rival: 'HIFK-U20', seniorId: 'AKH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kiekko-espoo_a.png' },
  { id: 'JOK-U20', place: 'Helsinki', name: 'Jokerit U20', bg: '#003E7E', color: '#FFFFFF', rival: 'HIFK-U20', seniorId: 'JOK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/helsinki_jokerit_a.png' },
  { id: 'ASS-U20', place: 'Pori', name: 'Ässät U20', bg: '#C8102E', color: '#000000', rival: 'TPS-U20', seniorId: 'ASS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/pori_%C3%A4ss%C3%A4t_a.png' }
];

// ==========================================
// 10. ECHL TEAMS
// ==========================================
export const echlTeams = [
  { id: 'ADK', conf: 'East', div: 'North', city: 'Adirondack', name: 'Thunder', bg: '#C8102E', color: '#000000', rival: 'WOR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/adirondack_thunder.png' },
  { id: 'MNE', conf: 'East', div: 'North', city: 'Maine', name: 'Mariners', bg: '#041E42', color: '#64A70B', rival: 'WOR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/maine_mariners.png' },
  { id: 'NOR', conf: 'East', div: 'North', city: 'Norfolk', name: 'Admirals', bg: '#002855', color: '#F2A900', rival: 'REA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/norfolk_admirals.png' },
  { id: 'REA', conf: 'East', div: 'North', city: 'Reading', name: 'Royals', bg: '#4F2683', color: '#B3A369', rival: 'NOR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/reading_royals.png' },
  { id: 'TR',  conf: 'East', div: 'North', city: 'Trois-Rivières', name: 'Lions', bg: '#00205B', color: '#FFFFFF', rival: 'MNE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/trois-rivi%C3%A8res_lions.png' },
  { id: 'WOR', conf: 'East', div: 'North', city: 'Worcester', name: 'Railers', bg: '#00205B', color: '#708090', rival: 'ADK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/worcester_railers.png' },
  { id: 'TRE', conf: 'East', div: 'North', city: 'Trenton', name: 'Ironhawks', bg: '#0B79B2', color: '#C4161C', rival: 'REA', logo: '/img/crests/trenton_ironhawks.png' },
  { id: 'ATL', conf: 'East', div: 'South', city: 'Atlanta', name: 'Gladiators', bg: '#002D62', color: '#F2A900', rival: 'SC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/atlanta_gladiators.png' },
  { id: 'FLA', conf: 'East', div: 'South', city: 'Florida', name: 'Everblades', bg: '#00471B', color: '#00205B', rival: 'ORL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/florida_everblades.png' },
  { id: 'GRN', conf: 'East', div: 'South', city: 'Greenville', name: 'Swamp Rabbits', bg: '#002855', color: '#FFB81C', rival: 'SC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/greenville_swamp_rabbits.png' },
  { id: 'GSO', conf: 'East', div: 'South', city: 'Greensboro', name: 'Gargoyles', bg: '#000000', color: '#7A5AA6', rival: 'GRN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/greensboro_gargoyles.png' },
  { id: 'JAX', conf: 'East', div: 'South', city: 'Jacksonville', name: 'Icemen', bg: '#00205B', color: '#00B2E1', rival: 'ORL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/jacksonville_icemen.png' },
  { id: 'ORL', conf: 'East', div: 'South', city: 'Orlando', name: 'Solar Bears', bg: '#00205B', color: '#00B2E1', rival: 'FLA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/orlando_solar_bears.png' },
  { id: 'SAV', conf: 'East', div: 'South', city: 'Savannah', name: 'Ghost Pirates', bg: '#000000', color: '#58B838', rival: 'JAX', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/savannah_ghost_pirates.png' },
  { id: 'SC',  conf: 'East', div: 'South', city: 'South Carolina', name: 'Stingrays', bg: '#041E42', color: '#C8102E', rival: 'ATL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/south_carolina_stingrays.png' },
  { id: 'CIN', conf: 'West', div: 'Central', city: 'Cincinnati', name: 'Cyclones', bg: '#000000', color: '#C8102E', rival: 'TOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/cincinnati_cyclones.png' },
  { id: 'FW',  conf: 'West', div: 'Central', city: 'Fort Wayne', name: 'Komets', bg: '#F26522', color: '#000000', rival: 'TOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fort_wayne_komets.png' },
  { id: 'IND', conf: 'West', div: 'Central', city: 'Indy', name: 'Fuel', bg: '#C8102E', color: '#000000', rival: 'CIN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/indy_fuel.png' },
  // 2026-27: Iowa and Utah are gone, and Bloomington, Greensboro, New Mexico
  // and Trenton are in.
  { id: 'BLO', conf: 'West', div: 'Central', city: 'Bloomington', name: 'Bison', bg: '#000000', color: '#40C0E0', rival: 'IND', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bloomington_bison.png' },
  { id: 'KAL', conf: 'West', div: 'Central', city: 'Kalamazoo', name: 'Wings', bg: '#082878', color: '#D80828', rival: 'TOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kalamazoo_wings.png' },
  { id: 'TOL', conf: 'West', div: 'Central', city: 'Toledo', name: 'Walleye', bg: '#00205B', color: '#FFB81C', rival: 'FW', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/toledo_walleye.png' },
  { id: 'WHL', conf: 'West', div: 'Central', city: 'Wheeling', name: 'Nailers', bg: '#000000', color: '#FFB81C', rival: 'CIN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/wheeling_nailers.png' },
  { id: 'ALN', conf: 'West', div: 'Mountain', city: 'Allen', name: 'Americans', bg: '#C8102E', color: '#00205B', rival: 'TUL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/allen_americans.png' },
  { id: 'IDH', conf: 'West', div: 'Mountain', city: 'Idaho', name: 'Steelheads', bg: '#083878', color: '#A2AAAD', rival: 'RC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/idaho_steelheads.png' },
  { id: 'KC',  conf: 'West', div: 'Mountain', city: 'Kansas City', name: 'Mavericks', bg: '#000000', color: '#F26522', rival: 'WIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kansas_city_mavericks.png' },
  { id: 'RC',  conf: 'West', div: 'Mountain', city: 'Rapid City', name: 'Rush', bg: '#C8102E', color: '#000000', rival: 'IDH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/rapid_city_rush.png' },
  { id: 'TAH', conf: 'West', div: 'Mountain', city: 'Tahoe', name: 'Knight Monsters', bg: '#087888', color: '#B89858', rival: 'IDH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tahoe_knight_monsters.png' },
  { id: 'TUL', conf: 'West', div: 'Mountain', city: 'Tulsa', name: 'Oilers', bg: '#00205B', color: '#C8102E', rival: 'WIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/tulsa_oilers.png' },
  { id: 'NMG', conf: 'West', div: 'Mountain', city: 'New Mexico', name: 'Goatheads', bg: '#78171E', color: '#07A1D0', rival: 'TUL', logo: '/img/crests/new_mexico_goatheads.png' },
  { id: 'WIC', conf: 'West', div: 'Mountain', city: 'Wichita', name: 'Thunder', bg: '#00205B', color: '#A2AAAD', rival: 'TUL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/wichita_thunder.png' }
];

// ==========================================
// 11. KHL TEAMS
// ==========================================
export const khlTeams = [
  { id: 'CSKA', conf: 'West', div: 'Tarasov', place: 'Moscow', name: 'CSKA Moscow', bg: '#C8102E', color: '#00205B', rival: 'SKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/moscow_cska.png' },
  { id: 'SKA',  conf: 'West', div: 'Bobrov', place: 'St. Petersburg', name: 'SKA St. Petersburg', bg: '#00205B', color: '#C8102E', rival: 'CSKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ska_st__petersburg_u14.png' },
  { id: 'DYN',  conf: 'West', div: 'Tarasov', place: 'Moscow', name: 'Dynamo Moscow', bg: '#00539B', color: '#FFFFFF', rival: 'CSKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/moscow_dynamo.png' },
  { id: 'LOK',  conf: 'West', div: 'Tarasov', place: 'Yaroslavl', name: 'Lokomotiv Yaroslavl', bg: '#C8102E', color: '#00205B', rival: 'SKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Yaroslavl_Lokomotiv.png' },
  { id: 'SPA',  conf: 'West', div: 'Bobrov', place: 'Moscow', name: 'Spartak Moscow', bg: '#C8102E', color: '#FFFFFF', rival: 'DYN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/moscow_mhk_spartak.png' },
  { id: 'SEV',  conf: 'West', div: 'Tarasov', place: 'Cherepovets', name: 'Severstal Cherepovets', bg: '#000000', color: '#FFB81C', rival: 'LOK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Cherepovets_Severstal.png' },
  { id: 'TOR',  conf: 'West', div: 'Bobrov', place: 'Nizhny Novgorod', name: 'Torpedo Nizhny Novgorod', bg: '#00205B', color: '#C8102E', rival: 'SKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/nizhny_novgorod_torpedo.png' },
  { id: 'SOC',  conf: 'West', div: 'Bobrov', place: 'Sochi', name: 'HC Sochi', bg: '#00205B', color: '#FFB81C', rival: 'SKA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_sochi.png' },
  { id: 'MIN',  conf: 'West', div: 'Tarasov', place: 'Minsk', name: 'Dinamo Minsk', bg: '#00B2E1', color: '#FFFFFF', rival: 'DYN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/minsk_dinamo.png' },
  { id: 'AKB',  conf: 'East', div: 'Kharlamov', place: 'Kazan', name: 'Ak Bars Kazan', bg: '#00471B', color: '#C8102E', rival: 'SAL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kazan_ak_bars.png' },
  { id: 'AVA',  conf: 'East', div: 'Chernyshev', place: 'Omsk', name: 'Avangard Omsk', bg: '#C8102E', color: '#000000', rival: 'MET', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/omsk_avangard.png' },
  { id: 'MET',  conf: 'East', div: 'Kharlamov', place: 'Magnitogorsk', name: 'Metallurg Magnitogorsk', bg: '#00205B', color: '#C8102E', rival: 'TRA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/magnitogorsk_metallurg.png' },
  { id: 'SAL',  conf: 'East', div: 'Chernyshev', place: 'Ufa', name: 'Salavat Yulaev Ufa', bg: '#00471B', color: '#FFFFFF', rival: 'AKB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ufa_salavat_yulaev.png' },
  { id: 'TRA',  conf: 'East', div: 'Kharlamov', place: 'Chelyabinsk', name: 'Traktor Chelyabinsk', bg: '#000000', color: '#FFFFFF', rival: 'MET', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/chelyabinsk_traktor.png' },
  { id: 'AVT',  conf: 'East', div: 'Kharlamov', place: 'Yekaterinburg', name: 'Avtomobilist Yekaterinburg', bg: '#C8102E', color: '#000000', rival: 'TRA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/yekaterinburg_avtomobilist.png' },
  { id: 'SIB',  conf: 'East', div: 'Chernyshev', place: 'Novosibirsk', name: 'Sibir Novosibirsk', bg: '#00539B', color: '#FFFFFF', rival: 'AVA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/novosibirsk_sibir.png' },
  { id: 'NEF',  conf: 'East', div: 'Kharlamov', place: 'Nizhnekamsk', name: 'Neftekhimik Nizhnekamsk', bg: '#00539B', color: '#FFFFFF', rival: 'AKB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/nizhnekamsk_neftekhimik.png' },
  { id: 'AMU',  conf: 'East', div: 'Chernyshev', place: 'Khabarovsk', name: 'Amur Khabarovsk', bg: '#F26522', color: '#000000', rival: 'ADM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/khabarovsk_amur.png' },
  { id: 'ADM',  conf: 'East', div: 'Chernyshev', place: 'Vladivostok', name: 'Admiral Vladivostok', bg: '#000000', color: '#F26522', rival: 'AMU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vladivostok_admiral.png' },
  { id: 'BAR',  conf: 'East', div: 'Chernyshev', place: 'Astana', name: 'Barys Astana', bg: '#00539B', color: '#FFB81C', rival: 'AVA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/astana_barys.png' },
  // Vityaz folded in 2025, and Kunlun became the Shanghai Dragons.
  { id: 'KUN',  conf: 'West', div: 'Tarasov', place: 'Shanghai', name: 'Shanghai Dragons', bg: '#C8102E', color: '#FFB81C', rival: 'AMU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/shanghai_dragons.png' },
  { id: 'LAD',  conf: 'West', div: 'Bobrov', place: 'Togliatti', name: 'Lada Togliatti', bg: '#00539B', color: '#FFFFFF', rival: 'NEF', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/togliatti_lada.png' }
];

// ==========================================
// 12. SWISS LEAGUE (National League)
// ==========================================
export const swissTeams = [
  { id: 'ZSC', place: 'Zurich', name: 'ZSC Lions', bg: '#00205B', color: '#C8102E', rival: 'KLO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/zsc_lions.png' },
  { id: 'BERN', place: 'Bern', name: 'SC Bern', bg: '#000000', color: '#FFB81C', rival: 'BIE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sc_bern.png' },
  { id: 'DAV', place: 'Davos', name: 'HC Davos', bg: '#00539B', color: '#FFB81C', rival: 'ZSC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_davos.png' },
  { id: 'ZUG', place: 'Zug', name: 'EV Zug', bg: '#00205B', color: '#FFFFFF', rival: 'ZSC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ev_zug.png' },
  { id: 'LUG', place: 'Lugano', name: 'HC Lugano', bg: '#000000', color: '#FFB81C', rival: 'AMB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_lugano.png' },
  { id: 'FRI', place: 'Fribourg', name: 'HC Fribourg-Gottéron', bg: '#000000', color: '#FFFFFF', rival: 'BERN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_fribourg-gott%C3%A9ron.png' },
  { id: 'GEN', place: 'Geneva', name: 'Genève-Servette HC', bg: '#862633', color: '#FFB81C', rival: 'LAU', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/gen%C3%A8ve-servette_hc.png' },
  { id: 'LAU', place: 'Lausanne', name: 'Lausanne HC', bg: '#C8102E', color: '#FFFFFF', rival: 'GEN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/lausanne_hc.png' },
  { id: 'BIE', place: 'Biel', name: 'EHC Biel-Bienne', bg: '#C8102E', color: '#FFB81C', rival: 'BERN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ehc_biel.png' },
  { id: 'AMB', place: 'Ambrì', name: 'HC Ambrì-Piotta', bg: '#00205B', color: '#FFFFFF', rival: 'LUG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_ambr%C3%AC-piotta.png' },
  { id: 'RAP', place: 'Rapperswil', name: 'SC Rapperswil-Jona Lakers', bg: '#C8102E', color: '#00539B', rival: 'ZSC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sc_rapperswil-jona_lakers.png' },
  { id: 'SCL', place: 'Langnau', name: 'SCL Tigers', bg: '#C8102E', color: '#FFB81C', rival: 'BERN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sc_langnau_tigers.png' },
  { id: 'KLO', place: 'Kloten', name: 'EHC Kloten', bg: '#00205B', color: '#C8102E', rival: 'ZSC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ehc_kloten.png' },
  { id: 'AJO', place: 'Porrentruy', name: 'HC Ajoie', bg: '#000000', color: '#FFB81C', rival: 'BIE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_ajoie.png' }
];

// ==========================================
// 13. BCHL TEAMS (Junior A)
// ==========================================
// The 2025-26 league: twenty clubs, five of them in Alberta. Penticton left
// for the WHL. Blackfalds has no crest in the logo pack, so it shows its
// lettered badge.
export const bchlTeams = [
  { id: 'ALB', conf: 'Coastal', div: 'Coastal West', city: 'Alberni Valley', name: 'Bulldogs', bg: '#00205B', color: '#C8102E', rival: 'NAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/alberni_valley_bulldogs.png' },
  { id: 'CVC', conf: 'Coastal', div: 'Coastal West', city: 'Cowichan Valley', name: 'Capitals', bg: '#1D3C78', color: '#C8102E', rival: 'VIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/cowichan_valley_capitals.png' },
  { id: 'NAN', conf: 'Coastal', div: 'Coastal West', city: 'Nanaimo', name: 'Clippers', bg: '#F26522', color: '#000000', rival: 'ALB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/nanaimo_clippers.png' },
  { id: 'PRK', conf: 'Coastal', div: 'Coastal West', city: 'Powell River', name: 'Kings', bg: '#00573F', color: '#F2C200', rival: 'NAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/powell_river_kings.png' },
  { id: 'VIC', conf: 'Coastal', div: 'Coastal West', city: 'Victoria', name: 'Grizzlies', bg: '#000000', color: '#FFB81C', rival: 'CVC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/victoria_grizzlies.png' },
  { id: 'CHI', conf: 'Coastal', div: 'Coastal East', city: 'Chilliwack', name: 'Chiefs', bg: '#622438', color: '#D4AF37', rival: 'SUR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/chilliwack_chiefs.png' },
  { id: 'COQ', conf: 'Coastal', div: 'Coastal East', city: 'Coquitlam', name: 'Express', bg: '#000000', color: '#C8102E', rival: 'LAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/coquitlam_express.png' },
  { id: 'LAN', conf: 'Coastal', div: 'Coastal East', city: 'Langley', name: 'Rivermen', bg: '#00205B', color: '#A2AAAD', rival: 'COQ', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/langley_rivermen.png' },
  { id: 'PGS', conf: 'Coastal', div: 'Coastal East', city: 'Prince George', name: 'Spruce Kings', bg: '#D9381E', color: '#00205B', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/prince_george_spruce_kings.png' },
  { id: 'SUR', conf: 'Coastal', div: 'Coastal East', city: 'Surrey', name: 'Eagles', bg: '#00471B', color: '#FFFFFF', rival: 'CHI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/surrey_eagles.png' },
  { id: 'CRA', conf: 'Interior', div: 'Interior West', city: 'Cranbrook', name: 'Bucks', bg: '#004B23', color: '#A2AAAD', rival: 'TRA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/cranbrook_bucks.png' },
  { id: 'SAL', conf: 'Interior', div: 'Interior West', city: 'Salmon Arm', name: 'Silverbacks', bg: '#000000', color: '#C8102E', rival: 'VER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/salmon_arm_silverbacks.png' },
  { id: 'TRA', conf: 'Interior', div: 'Interior West', city: 'Trail', name: 'Smoke Eaters', bg: '#000000', color: '#F58220', rival: 'CRA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/trail_smoke_eaters.png' },
  { id: 'VER', conf: 'Interior', div: 'Interior West', city: 'Vernon', name: 'Vipers', bg: '#041E42', color: '#F2A900', rival: 'WKW', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vernon_vipers.png' },
  { id: 'WKW', conf: 'Interior', div: 'Interior West', city: 'West Kelowna', name: 'Warriors', bg: '#000000', color: '#C4A464', rival: 'VER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/west_kelowna_warriors.png' },
  { id: 'BLK', conf: 'Interior', div: 'Interior East', city: 'Blackfalds', name: 'Bulldogs', bg: '#000000', color: '#C4A57B', rival: 'SPC', logo: '/img/crests/blackfalds_bulldogs.png' },
  { id: 'BRO', conf: 'Interior', div: 'Interior East', city: 'Brooks', name: 'Bandits', bg: '#000000', color: '#E0002A', rival: 'OKO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/brooks_bandits.png' },
  { id: 'OKO', conf: 'Interior', div: 'Interior East', city: 'Okotoks', name: 'Oilers', bg: '#000000', color: '#C6A23F', rival: 'BRO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/okotoks_oilers.png' },
  { id: 'SPC', conf: 'Interior', div: 'Interior East', city: 'Sherwood Park', name: 'Crusaders', bg: '#00843D', color: '#FFFFFF', rival: 'SGS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sherwood_park_crusaders.png' },
  { id: 'SGS', conf: 'Interior', div: 'Interior East', city: 'Spruce Grove', name: 'Saints', bg: '#00205B', color: '#F2C200', rival: 'SPC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/spruce_grove_saints.png' }
];

// ==========================================
// 14. SPHL TEAMS (Grinder Pro)
// ==========================================
export const sphlTeams = [
  { id: 'PEO', city: 'Peoria', name: 'Rivermen', bg: '#00205B', color: '#FFB81C', rival: 'ROA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/peoria_rivermen.png' },
  { id: 'ROA', city: 'Roanoke', name: 'Rail Yard Dawgs', bg: '#000000', color: '#C8102E', rival: 'PEO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/roanoke_rail_yard_dawgs.png' },
  { id: 'HSV', city: 'Huntsville', name: 'Havoc', bg: '#000000', color: '#C8102E', rival: 'KNO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Huntsville_Havoc.png' },
  { id: 'KNO', city: 'Knoxville', name: 'Ice Bears', bg: '#582C83', color: '#FFFFFF', rival: 'HSV', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/knoxville_ice_bears.png' },
  { id: 'PEN', city: 'Pensacola', name: 'Ice Flyers', bg: '#00205B', color: '#88D0F6', rival: 'MAC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Pensacola_Ice_Flyers.png' },
  { id: 'MAC', city: 'Macon', name: 'Mayhem', bg: '#C8102E', color: '#00205B', rival: 'PEN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/Macon_Mayhem.png' },
  { id: 'ATH', city: 'Athens', name: 'Rock Lobsters', bg: '#002040', color: '#C00000', rival: 'MAC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/athens_rock_lobsters.png' },
  { id: 'EVV', city: 'Evansville', name: 'Thunderbolts', bg: '#002D72', color: '#FFB81C', rival: 'PEO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/evansville_thunderbolts.png' },
  { id: 'BHM', city: 'Birmingham', name: 'Bulls', bg: '#000000', color: '#C8102E', rival: 'HSV', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/birmingham_bulls.png' },
  { id: 'QCS', city: 'Quad City', name: 'Storm', bg: '#00205B', color: '#A2AAAD', rival: 'PEO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/quad_city_storm.png' },
  { id: 'FAY', city: 'Fayetteville', name: 'Marksmen', bg: '#000000', color: '#C8102E', rival: 'ROA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fayetteville_marksmen.png' },
  { id: 'PDI', city: 'Pee Dee', name: 'IceCats', bg: '#002020', color: '#0080C0', rival: 'FAY', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/peedee_icecats.png' },
];

// ==========================================
// 15. CZECH EXTRALIGA TEAMS
// ==========================================
export const czechTeams = [
  { id: 'SPA', place: 'Prague', name: 'HC Sparta Praha', bg: '#862633', color: '#FFB81C', rival: 'KOM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/sparta_praha_hc.png' },
  { id: 'TRI', place: 'Třinec', name: 'HC Oceláři Třinec', bg: '#C8102E', color: '#FFFFFF', rival: 'VIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/t%C5%99inec_hc_ocel%C3%A1%C5%99i.png' },
  { id: 'PCE', place: 'Pardubice', name: 'HC Dynamo Pardubice', bg: '#C8102E', color: '#FFFFFF', rival: 'MHK', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/pardubice_hc_dynamo.png' },
  { id: 'KOM', place: 'Brno', name: 'HC Kometa Brno', bg: '#00205B', color: '#FFFFFF', rival: 'SPA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/brno_hc_kometa.png' },
  { id: 'VIT', place: 'Ostrava', name: 'HC Vítkovice Ridera', bg: '#00205B', color: '#88D0F6', rival: 'TRI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_v%C3%ADtkovice_ridera.png' },
  { id: 'LIB', place: 'Liberec', name: 'Bílí Tygři Liberec', bg: '#00205B', color: '#FFFFFF', rival: 'MBL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/liberec_b%C3%ADl%C3%AD_tyg%C5%99i.png' },
  { id: 'MHK', place: 'Hradec Králové', name: 'Mountfield HK', bg: '#000000', color: '#C8102E', rival: 'PCE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mountfield_hk.png' },
  { id: 'PLZ', place: 'Plzeň', name: 'HC Škoda Plzeň', bg: '#00205B', color: '#FFFFFF', rival: 'KVA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/plzen_hc_skoda.png' },
  { id: 'KVA', place: 'Karlovy Vary', name: 'HC Energie Karlovy Vary', bg: '#000000', color: '#FFFFFF', rival: 'PLZ', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/karlovy_vary_hc_energie.png' },
  { id: 'MBL', place: 'Mladá Boleslav', name: 'BK Mladá Boleslav', bg: '#00471B', color: '#FFFFFF', rival: 'LIB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bk_mlad%C3%A1_boleslav.png' },
  { id: 'LIT', place: 'Litvínov', name: 'HC Verva Litvínov', bg: '#FFB81C', color: '#000000', rival: 'KLA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/litv%C3%ADnov_hc_verva.png' },
  { id: 'OLO', place: 'Olomouc', name: 'HC Olomouc', bg: '#C8102E', color: '#FFFFFF', rival: 'KOM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_olomouc.png' },
  { id: 'CBU', place: 'České Budějovice', name: 'Banes Motor České Budějovice', bg: '#00205B', color: '#C8102E', rival: 'PLZ', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/madeta_motor_%C4%8Desk%C3%A9_bud%C4%9Bjovice.png' },
  { id: 'KLA', place: 'Kladno', name: 'Rytíři Kladno', bg: '#00205B', color: '#FFFFFF', rival: 'SPA', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/kladno_ryt%C3%AD%C5%99i.png' }
];

// ==========================================
// 16. SLOVAK EXTRALIGA TEAMS
// ==========================================
export const slovakTeams = [
  { id: 'SLO', place: 'Bratislava', name: 'HC Slovan Bratislava', bg: '#00205B', color: '#C8102E', rival: 'KOS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bratislava_hc_slovan.png' },
  { id: 'KOS', place: 'Košice', name: 'HC Košice', bg: '#F26522', color: '#000000', rival: 'SLO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_kosice.png' },
  { id: 'ZVO', place: 'Zvolen', name: 'HKM Zvolen', bg: '#C8102E', color: '#00205B', rival: 'BBY', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hkm_zvolen.png' },
  { id: 'POP', place: 'Poprad', name: 'HK Poprad', bg: '#00205B', color: '#FFFFFF', rival: 'SNV', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hk_poprad.png' },
  { id: 'NIT', place: 'Nitra', name: 'HK Nitra', bg: '#00205B', color: '#FFFFFF', rival: 'TRE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hk_nitra.png' },
  { id: 'BBY', place: 'Banská Bystrica', name: 'HC 05 Banská Bystrica', bg: '#C8102E', color: '#FFFFFF', rival: 'ZVO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/bansk%C3%A1_bystrica_hc_05.png' },
  { id: 'DUC', place: 'Michalovce', name: 'HK Dukla Michalovce', bg: '#F26522', color: '#000000', rival: 'KOS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/michalovce_hk_dukla_ingema.png' },
  { id: 'ZIL', place: 'Žilina', name: 'Vlci Žilina', bg: '#00471B', color: '#FFFFFF', rival: 'LMI', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vlci_%C5%BEilina.png' },
  { id: 'SNV', place: 'Spišská Nová Ves', name: 'HK Spišská Nová Ves', bg: '#00205B', color: '#FFB81C', rival: 'POP', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hk_spi%C5%A1sk%C3%A1_nov%C3%A1_ves.png' },
  { id: 'LMI', place: 'Liptovský Mikuláš', name: 'MHK 32 Liptovský Mikuláš', bg: '#00205B', color: '#C8102E', rival: 'ZIL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mhk_32_liptovsk%C3%BD_mikul%C3%A1s.png' },
  { id: 'TRE', place: 'Trenčín', name: 'HK Dukla Trenčín', bg: '#C8102E', color: '#FFB81C', rival: 'NIT', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/trenc%C3%ADn_dukla.png' },
  { id: 'PRE', place: 'Prešov', name: 'HC Prešov', bg: '#00205B', color: '#C8102E', rival: 'KOS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_07_presov.png' }
];

// ==========================================
// 17. DEL (GERMANY)
// ==========================================
export const delTeams = [
  { id: 'BER', place: 'Berlin', name: 'Eisbären Berlin', bg: '#00205B', color: '#C8102E', rival: 'RBM', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/berlin_eisb%C3%A4ren.png' },
  { id: 'RBM', place: 'Munich', name: 'EHC Red Bull München', bg: '#00205B', color: '#E32636', rival: 'BER', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/m%C3%BCnchen_ehc_red_bull.png' },
  { id: 'MAN', place: 'Mannheim', name: 'Adler Mannheim', bg: '#00205B', color: '#FFFFFF', rival: 'KOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/mannheim_adler.png' },
  { id: 'KOL', place: 'Cologne', name: 'Kölner Haie', bg: '#C8102E', color: '#000000', rival: 'KEV', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/k%C3%B6lner_haie.png' },
  // Düsseldorf went down in 2025 and Krefeld came up for 2026-27.
  { id: 'KEV', place: 'Krefeld', name: 'Krefeld Pinguine', bg: '#000000', color: '#FFD100', rival: 'KOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/krefeld_pinguine.png' },
  { id: 'ING', place: 'Ingolstadt', name: 'ERC Ingolstadt', bg: '#00205B', color: '#FFFFFF', rival: 'AUG', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ingolstadt_erc.png' },
  { id: 'STR', place: 'Straubing', name: 'Straubing Tigers', bg: '#00205B', color: '#FFFFFF', rival: 'NUR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/straubing_tigers.png' },
  { id: 'WOL', place: 'Wolfsburg', name: 'Grizzlys Wolfsburg', bg: '#F26522', color: '#000000', rival: 'BRE', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/wolfsburg_grizzlys.png' },
  { id: 'BRE', place: 'Bremerhaven', name: 'Fischtown Pinguins', bg: '#C8102E', color: '#000000', rival: 'WOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/fischtown_pinguins.png' },
  { id: 'NUR', place: 'Nuremberg', name: 'Nürnberg Ice Tigers', bg: '#C8102E', color: '#00205B', rival: 'STR', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/n%C3%BCrnberg_ice_tigers.png' },
  { id: 'AUG', place: 'Augsburg', name: 'Augsburger Panther', bg: '#00471B', color: '#C8102E', rival: 'ING', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/augsburger_panther.png' },
  { id: 'SWW', place: 'Schwenningen', name: 'Schwenninger Wild Wings', bg: '#00205B', color: '#FFFFFF', rival: 'MAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/schwenninger_wild_wings.png' },
  { id: 'FRA', place: 'Frankfurt', name: 'Löwen Frankfurt', bg: '#F26522', color: '#000000', rival: 'MAN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/frankfurt_l%C3%B6wen.png' },
  { id: 'ISE', place: 'Iserlohn', name: 'Iserlohn Roosters', bg: '#00205B', color: '#FFFFFF', rival: 'KOL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/iserlohn_roosters.png' }
];

// ==========================================
// 18. ICEHL (AUSTRIA & CENTRAL EUROPE)
// ==========================================
export const icehlTeams = [
  { id: 'RBS', place: 'Salzburg', name: 'EC Red Bull Salzburg', bg: '#00205B', color: '#E32636', rival: 'VIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ec_red_bull_salzburg.png' },
  { id: 'KAC', place: 'Klagenfurt', name: 'EC-KAC', bg: '#C8102E', color: '#FFFFFF', rival: 'VSV', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ec_kac.png' },
  { id: 'VSV', place: 'Villach', name: 'EC VSV', bg: '#00205B', color: '#FFFFFF', rival: 'KAC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/EC_iDM_W%C3%A4rmepumpen_VSV.png' },
  { id: 'VIC', place: 'Vienna', name: 'Vienna Capitals', bg: '#FFB81C', color: '#000000', rival: 'RBS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vienna_capitals.png' },
  { id: 'HCB', place: 'Bolzano', name: 'HC Bozen-Bolzano', bg: '#C8102E', color: '#FFFFFF', rival: 'PUS', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hcb_s%C3%BCdtirol_foxes.png' },
  { id: 'PUS', place: 'Bruneck', name: 'HC Pustertal Wölfe', bg: '#FFB81C', color: '#000000', rival: 'HCB', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_pustertal_w%C3%B6lfe.png' },
  { id: 'INN', place: 'Innsbruck', name: 'HC Innsbruck', bg: '#C8102E', color: '#000000', rival: 'PIO', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/hc_innsbruck_haie.png' },
  { id: 'BWL', place: 'Linz', name: 'Black Wings Linz', bg: '#000000', color: '#F26522', rival: 'VIC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/ehc_linz_liwest_black_wings.png' },
  { id: 'G99', place: 'Graz', name: 'Graz99ers', bg: '#F26522', color: '#000000', rival: 'BWL', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/graz_moser_medical_99ers.png' },
  { id: 'PIO', place: 'Feldkirch', name: 'Pioneers Vorarlberg', bg: '#C8102E', color: '#FFFFFF', rival: 'INN', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/vorarlberg_pioneers.png' },
  { id: 'OLI', place: 'Ljubljana', name: 'HK Olimpija Ljubljana', bg: '#00471B', color: '#FFFFFF', rival: 'FEH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/HK_S%C5%BD_Olimpija.png' },
  { id: 'FEH', place: 'Székesfehérvár', name: 'Fehérvár AV19', bg: '#00205B', color: '#FFFFFF', rival: 'FTC', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/feh%C3%A9rv%C3%A1r_av19.png' },
  // Asiago left after 2024-25 and Ferencváros came in for 2025-26.
  { id: 'FTC', place: 'Budapest', name: 'Ferencvárosi TC', bg: '#00843D', color: '#FFFFFF', rival: 'FEH', logo: '/img/gh/JacobC6799/FHM12-Logo-Pack/main/quickstart_games/OpeningDay.quick/graphics/logo_teams/budapest_ferencv%C3%A1ros_tc.png' },
  // Milano joined for 2026-27, making fourteen.
  { id: 'MLN', place: 'Milan', name: 'Milano HC', bg: '#A31219', color: '#00111C', rival: 'HCB', logo: '/img/crests/milano_hc.png' }
];

// ==========================================
// HELPER FUNCTIONS
// ==========================================

export const getTeamData = (teamId, league) => {
  if (!teamId) return null;
  const pool = getOpponentPool(league);
  const hit = pool.find(t => t.id === teamId) || homePool(league).find(t => t.id === teamId);
  if (hit) return hit;

  // A club promoted or relegated since is no longer in this league's pool,
  // but its seasons here still ask for it by this league. Find it in its own
  // list among the leagues of the same country.
  const country = LEAGUE_COUNTRY[league];
  const moved = country && countryProLeagues(country).map(lg => homePool(lg).find(t => t.id === teamId)).find(Boolean);
  if (moved) return moved;

  // A year spent on NHL paper in the minors gets recorded in places against the
  // parent club's id with the AHL as the league, and there is no AHL club whose
  // id is NHL. Everything downstream then fell through to the placeholder
  // below, so the recap read "the rest of the year in the AHL with PIT" and the
  // crest did not draw. Resolve the pair to the affiliate the id points at, and
  // the same in reverse for an affiliate id asked for as its parent.
  if (league === 'AHL') {
    const parent = nhlTeams.find(t => t.id === teamId);
    const affiliate = parent && ahlTeams.find(t => t.id === parent.ahlId);
    if (affiliate) return affiliate;
  }
  if (league === 'NHL') {
    const parent = nhlTeams.find(t => t.ahlId === teamId);
    if (parent) return parent;
  }

  return { id: teamId, name: teamId, bg: '#101319', color: '#FFFFFF' };
};

// Each league's own list of clubs, as it was drawn up for 2026-27.
const homePool = (league) => {
  switch (league) {
    case 'NHL': return nhlTeams;
    case 'AHL': return ahlTeams;
    case 'ECHL': return echlTeams;
    case 'OHL': return ohlTeams;
    case 'WHL': return whlTeams;
    case 'QMJHL': return qmjhlTeams;
    case 'USHL': return ushlTeams;
    case 'NCAA': return ncaaTeams;
    case 'SHL': return shlTeams;
    case 'LIIGA': return liigaTeams;
    case 'J20': return j20Teams;
    case 'U20': return u20Teams;
    case 'KHL': return khlTeams;
    case 'SWISS': return swissTeams;
    case 'DEL': return delTeams;
    case 'ICEHL': return icehlTeams;
    case 'BCHL': return bchlTeams;
    case 'SPHL': return sphlTeams;
    case 'CZECH': return czechTeams;
    case 'SLOVAK': return slovakTeams;
    default: return EXTRA_LEAGUES[league]?.teams || nhlTeams;
  }
};

// PROMOTION AND RELEGATION.
//
// Clubs go up and down between the Swedish, Finnish, German, Swiss and
// Norwegian tiers every spring (see utils/proRel.js), so a league's clubs
// aren't fixed. The moves are kept on the save as { 'HOMELG:ID': league },
// where HOMELG is the list the club is written in, and App hands them here
// whenever they change. Everything that asks for a league's pool then sees the
// clubs that are really in it this year.
let CLUB_MOVES = {};
let movedPools = {};
export const setClubMoves = (moves) => {
  const next = moves || {};
  if (JSON.stringify(next) === JSON.stringify(CLUB_MOVES)) return;
  CLUB_MOVES = next;
  movedPools = {};
};
export const getOpponentPool = (league) => {
  const base = homePool(league);
  const keys = Object.keys(CLUB_MOVES);
  if (!keys.length) return base;
  if (movedPools[league]) return movedPools[league];
  const out = base.filter(t => {
    const now = CLUB_MOVES[`${league}:${t.id}`];
    return !now || now === league;
  });
  keys.forEach(k => {
    if (CLUB_MOVES[k] !== league) return;
    const [home, id] = k.split(':');
    if (home === league) return;
    const club = homePool(home).find(t => t.id === id);
    if (club && !out.some(t => t.id === id)) out.push(club);
  });
  movedPools[league] = out;
  return out;
};

// The men's leagues of a country from the top down, which is where a club
// with a given id could be playing this year.
export const countryProLeagues = (country) =>
  euroLeagues.filter(lg => LEAGUE_COUNTRY[lg] === country)
    .sort((a, b) => (LEAGUE_LEVEL[a] ?? 30) - (LEAGUE_LEVEL[b] ?? 30));

// Which list a club is written in, among these leagues.
export const homeLeagueOf = (id, leagues) =>
  (leagues || []).find(lg => homePool(lg).some(t => t.id === id)) || null;

// Which of these leagues a club is in right now, or null.
export const findClubLeague = (id, candidates) =>
  (candidates || []).find(lg => getOpponentPool(lg).some(t => t.id === id)) || null;

export const getDeployment = (ovr, pos, league) => {
  // Read against his own league (see LEAGUE_LEVEL). Every league outside the
  // NHL used one pair of bars, so the same 70 was a top-line junior and a
  // top-line AHL player, and a goalie needed an 82 to start anywhere at all.
  const eq = league === 'NHL' ? ovr : ovr + leagueLevel(league);
  if (pos === 'G') return eq >= 82 ? 'Starter' : 'Backup';
  
  const isDef = pos === 'LD' || pos === 'RD';
  
  if (league === 'NHL') {
    if (ovr >= 86) return isDef ? '1st Pair Core' : '1st Line Core';
    if (ovr >= 81) return isDef ? '2nd Pair Top-Four' : '2nd Line Top-Six';
    if (ovr >= 76) return isDef ? '3rd Pair Depth' : '3rd Line Depth';
    return isDef ? '7th D Fringe' : '4th Line Fringe';
  }
  
  // Amateur / Minor Leagues
  if (eq >= 86) return isDef ? '1st Pair Core' : '1st Line Core';
  if (eq >= 80) return isDef ? '2nd Pair Top-Four' : '2nd Line Top-Six';
  return isDef ? '3rd Pair Depth' : '3rd Line Depth';
};

export const getPrimaryRival = (teamId, league) => {
  if (!teamId) return null;
  const pool = getOpponentPool(league);
  const team = pool.find(t => t.id === teamId);
  if (!team || !team.rival) return null;
  // A rival who isn't in this league this year (promotion and relegation
  // can split them) has no game to play, so there's no rival.
  return pool.find(t => t.id === team.rival) || null;
};


// ==========================================
// CONFERENCE / DIVISION / PLAYOFF HELPERS
// ==========================================
export const getTeamConference = (teamId, league) => {
  if (!teamId) return null;
  const team = getTeamData(teamId, league);
  if (!team) return null;
  // NCAA doesn't use East/West conferences
  if (league === 'NCAA') return null;
  return team.conf || null;
};

export const getConferences = (league) => {
  return LEAGUE_CONFIG[league]?.conferences || [];
};

export const getDivisions = (league) => {
  return LEAGUE_CONFIG[league]?.divisions || [];
};

export const getPlayoffFormat = (league) => {
  return LEAGUE_CONFIG[league]?.playoffFormat || 'best-of-7-16';
};

// What each league actually calls its rounds.
//
// Seven leagues share the 'best-of-7-16' format, so all seven showed the same
// placeholder ladder: First Round, Quarterfinal, Semifinal, Championship. The
// OHL does not have a quarterfinal, it has a Conference Final; the KHL plays
// for the Gagarin Cup; the Swiss play Playoff-Viertelfinal. The bracket should
// read like the league it belongs to. Anything not listed keeps the generic
// names from its format.
const LEAGUE_ROUND_NAMES = {
  NHL:    ['First Round', 'Second Round', 'Conference Final', 'Stanley Cup Final'],
  ECHL:   ['Conference Quarterfinal', 'Conference Semifinal', 'Conference Final', 'Kelly Cup Final'],
  OHL:    ['First Round', 'Second Round', 'Conference Final', 'J. Ross Robertson Cup Final'],
  WHL:    ['First Round', 'Second Round', 'Conference Final', 'Ed Chynoweth Cup Final'],
  QMJHL:  ['First Round', 'Second Round', 'Semifinal', 'Gilles-Courteau Final'],
  BCHL:   ['Division Semifinal', 'Division Final', 'Conference Final', 'BCHL Cup Final'],
  KHL:    ['Conference Quarterfinal', 'Conference Semifinal', 'Conference Final', 'Gagarin Cup Final'],
  SHL:    ['Play-In', 'Quarterfinal', 'Semifinal', 'Le Mat Trophy Final'],
  LIIGA:  ['First Round', 'Quarterfinal', 'Semifinal', 'Kanada-malja Final'],
  J20:    ['Eighth-Final', 'Quarterfinal', 'Semifinal', 'U20 SM Final'],
  U20:    ['Eighth-Final', 'Quarterfinal', 'Semifinal', 'U20 SM Final'],
  DEL:    ['Pre-Playoffs', 'Viertelfinale', 'Halbfinale', 'DEL Final'],
  ICEHL:  ['Pre-Playoffs', 'Quarterfinal', 'Semifinal', 'ICEHL Final'],
  SWISS:  ['Play-In', 'Viertelfinal', 'Halbfinal', 'National League Final'],
  CZECH:  ['Pre-Playoff', 'Quarterfinal', 'Semifinal', 'Extraliga Final'],
  SLOVAK: ['Play-In', 'Quarterfinal', 'Semifinal', 'Extraliga Final'],
  SPHL:   ['Quarterfinal', 'Semifinal', "President's Cup Final"],
  AHL:    ['Division Semifinal', 'Division Final', 'Conference Final', 'Calder Cup Final'],
  USHL:   ['Conference Semifinal', 'Conference Final', 'Clark Cup Final'],
  NCAA:   ['Regional Semifinal', 'Regional Final', 'Frozen Four', 'National Championship'],
  ...Object.fromEntries(Object.entries(EXTRA_LEAGUES).map(([id, l]) => [id, l.rounds]))
};

export const getPlayoffRounds = (league) => {
  const fmt = getPlayoffFormat(league);
  const rounds = PLAYOFF_ROUNDS[fmt] || PLAYOFF_ROUNDS['best-of-7-16'];
  const names = LEAGUE_ROUND_NAMES[league];
  // Only the label changes; the field size and series length stay with the
  // format. A mismatched list is ignored rather than shifting the ladder.
  if (!names || names.length !== rounds.length) return rounds;
  return rounds.map((r, i) => ({ ...r, name: names[i] }));
};
