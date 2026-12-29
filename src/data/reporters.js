import { LEAGUE_COUNTRY } from './teams';
import { leagueTag } from './pressQuestions';

// WHO ASKS THE QUESTIONS.
//
// Real reporters, by the hockey they really cover, last checked in December
// 2026. They bring a name and an outlet and nothing else: what a question
// wants to hear belongs to the question, so nobody real is given a
// personality. Where no name could be confirmed, three nameless locals ask.
const R = (outlet, ...names) => names.map(name => ({ name, outlet }));

const PROSPECTS = [...R('The Athletic', 'Scott Wheeler', 'Corey Pronman'), ...R('Daily Faceoff', 'Steven Ellis')];

const BY_TAG = {
  nhl: [
    ...R('TSN', 'Pierre LeBrun', 'Darren Dreger'),
    ...R('ESPN', 'Emily Kaplan', 'Kristen Shilton', 'Ryan S. Clark', 'Kevin Weekes'),
    ...R('Sportsnet', 'Elliotte Friedman'),
    ...R('The Athletic', 'Chris Johnston', 'Dom Luszczyszyn'),
    ...R('Prime Video', 'Frank Seravalli'),
    ...R('SDPN', 'Steve Dangle')
  ],
  minor: [...R('TheAHL.com', 'Patrick Williams'), ...PROSPECTS],
  junior: [
    ...PROSPECTS,
    ...R('TSN', 'Craig Button'),
    ...R('The Hockey News', 'Tony Ferrari'),
    ...R('FloHockey', 'Chris Peters'),
    ...R('ESPN', 'Rachel Kryshak'),
    ...R('Daily Faceoff', 'Jeff Marek')
  ],
  ncaa: [
    ...R('Grand Forks Herald', 'Brad Schlossman'),
    ...R('College Hockey Insider', 'Mike McMahon'),
    ...R('College Hockey News', 'Adam Wodon'),
    ...R('FloHockey', 'Chris Peters')
  ]
};

// The people who cover one NHL club for a living. Dallas and Washington have
// nobody who could be confirmed, so the local paper's man asks there.
const BY_CLUB = {
  ANA: [...R('The Athletic', 'Eric Stephens'), ...R('The Hockey News', 'Derek Lee')],
  BOS: R('The Athletic', 'Fluto Shinzawa'),
  BUF: R('The Athletic', 'Matthew Fairburn'),
  CAR: [...R('The News & Observer', 'Chip Alexander'), ...R('The Athletic', 'Cory Lavalette')],
  CBJ: [...R('The Athletic', 'Aaron Portzline'), ...R('The Columbus Dispatch', 'Brian Hedger')],
  CGY: R('FlamesNation', 'Ryan Pike'),
  CHI: [...R('Chicago Sun-Times', 'Ben Pope'), ...R('The Athletic', 'Scott Powers')],
  COL: R('The Denver Post', 'Corey Masisak'),
  // The Athletic has nobody on the Stars or the Capitals (December 2026).
  DAL: [...R('The Dallas Morning News', 'Lia Assimakopoulos'), ...R('DLLS Sports', 'Sam Nestler')],
  DET: [...R('Detroit Free Press', 'Helene St. James'), ...R('The Athletic', 'Max Bultman')],
  EDM: R('The Athletic', 'Janson Duench'),
  FLA: R('The Hockey News', 'David Dwork'),
  LAK: R('The Athletic', 'Eric Stephens'),
  MIN: R('The Athletic', 'Michael Russo'),
  MTL: [...R('The Athletic', 'Arpon Basu'), ...R('Sportsnet', 'Eric Engels')],
  NJD: R('The Athletic', 'Peter Baugh'),
  NSH: R('The Athletic', 'Joe Rexrode'),
  NYI: R('New York Post', 'Ethan Sears'),
  NYR: [...R('New York Post', 'Mollie Walker'), ...R('The Athletic', 'Peter Baugh')],
  OTT: [...R('Ottawa Citizen', 'Bruce Garrioch'), ...R('The Athletic', 'Julian McKenzie')],
  PHI: [...R('The Philadelphia Inquirer', 'Jackie Spiegel'), ...R('The Athletic', 'Kevin Kurz')],
  PIT: [...R('The Athletic', 'Josh Yohe'), ...R('Pittsburgh Tribune-Review', 'Seth Rorabaugh')],
  SEA: R('The Seattle Times', 'Kate Shefte'),
  SJS: R('The Athletic', 'Eric Stephens'),
  STL: [...R('St. Louis Post-Dispatch', 'Matthew DeFranks'), ...R('The Athletic', 'Jeremy Rutherford')],
  TBL: R('Tampa Bay Times', 'Eduardo A. Encina'),
  TOR: [...R('The Athletic', 'Jonas Siegel'), ...R('TSN', 'Mark Masters')],
  UTA: R('Deseret News', 'Brogan Houston'),
  VAN: R('The Athletic', 'Thomas Drance'),
  VGK: R('The Athletic', 'Jesse Granger'),
  WPG: [...R('Winnipeg Free Press', 'Mike McIntyre'), ...R('The Athletic', 'Murat Ates')],
  WSH: R('Monumental Sports Network', 'Tarik El-Bashir')
};

const BY_COUNTRY = {
  SWE: [
    ...R('Aftonbladet', 'Hans Abrahamsson'),
    ...R('Expressen', 'Johan Svensson', 'Mattias Persson'),
    ...R('SVT Sport', 'Erik Segerström', 'Adam Huttunen'),
    ...R('hockeysverige.se', 'Uffe Bodin')
  ],
  FIN: [
    ...R('Yle', 'Tommi Seppälä', 'Jussi Saarinen', 'Simo Arkko'),
    ...R('MTV Uutiset', 'Jere Hultin', 'Ilari Savonen', 'Ossi Karvonen'),
    ...R('IIHF.com', 'Risto Pakarinen')
  ],
  SUI: [...R('watson', 'Klaus Zaugg'), ...R('Blick', 'Stephan Roth', 'Marcel Allemann')],
  CZE: R('TV Nova', 'Jiří Průša', 'Jakub Martinovský', 'David Panuška'),
  GER: R('MagentaSport', 'Rick Goldmann', 'Patrick Ehelechner')
};

const LOCALS = [
  { name: 'The Beat Reporter', outlet: 'Local Paper' },
  { name: 'The Radio Reporter', outlet: 'Local Radio' },
  { name: 'The Club Reporter', outlet: 'Team Website' }
];

const shuffled = (list) => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v);

/** Everyone who covers a league, at least three of them. */
export const reportersFor = (league) => {
  const country = LEAGUE_COUNTRY[league];
  const real = (country ? BY_COUNTRY[country] : BY_TAG[leagueTag(league)]) || [];
  return real.length >= 3 ? real : [...real, ...LOCALS.slice(0, 3 - real.length)];
};

// A hard question wants him measured or accountable, praise wants him modest or
// sure of himself, and the rest want something straight or something felt.
const TONES = {
  negative: ['professional', 'humble'],
  positive: ['humble', 'cocky'],
  neutral: ['professional', 'passionate']
};

/** Who covers his club: up to two of the three seats. The rest of the room came for the league. */
export const beatOf = (league, team) => (league === 'NHL' && team ? BY_CLUB[team] || [] : []);

/** One reporter per question. `id` is the answer that question is after. */
export const pressRoom = (league, questions, team = null) => {
  const beat = beatOf(league, team);
  const room = shuffled([...beat, ...shuffled(reportersFor(league))].slice(0, Math.max(3, questions.length)));
  return questions.map((q, i) => ({ ...room[i % room.length], id: shuffled(TONES[q.tag] || TONES.neutral)[0] }));
};

// The columnist who goes after a generational player writes that he's a cancer
// in the room, so he's invented and always will be.
export const NEMESIS = 'Marcus Vance of Puck Digest';
