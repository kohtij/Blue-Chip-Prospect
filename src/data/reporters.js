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
    ...R('Sportsnet', 'Elliotte Friedman', 'Eric Engels'),
    ...R('The Athletic', 'Chris Johnston', 'Michael Russo', 'Dom Luszczyszyn'),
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

/** One reporter per question. `id` is the answer that question is after. */
export const pressRoom = (league, questions) => {
  const room = shuffled(reportersFor(league));
  return questions.map((q, i) => ({ ...room[i % room.length], id: shuffled(TONES[q.tag] || TONES.neutral)[0] }));
};

// The columnist who goes after a generational player writes that he's a cancer
// in the room, so he's invented and always will be.
export const NEMESIS = 'Marcus Vance of Puck Digest';
