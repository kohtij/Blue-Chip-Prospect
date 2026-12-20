// THE COACH'S WIDER WORLD: his own staff, special teams, the press after a
// big stretch, a summer behind a national team's bench, and the men behind
// the other benches. Pure, so the tests can load it (engine.js imports it).

const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const round5k = (x) => Math.round(x / 5000) * 5000;

// ── His own staff ───────────────────────────────────────────────────────────
//
// Assistants he pays himself, a share of his salary a year, taken when he's
// paid at the end of the season.
export const COACH_STAFF = [
  { id: 'pp', name: 'Power Play Coach', line: 'Runs your power play meetings and draws up the entries.', share: 0.06, effect: '+2.5% POWER PLAY', give: { pp: 2.5 } },
  { id: 'pk', name: 'Penalty Kill Coach', line: 'Owns the kill: the pressure points, the clears, the matchups.', share: 0.06, effect: '+2.5% PENALTY KILL', give: { pk: 2.5 } },
  { id: 'goalie', name: 'Goalie Coach', line: 'Works with your goalies every morning, on angles and rebounds.', share: 0.07, effect: '+0.8 TEAM', give: { strength: 0.008 } },
  { id: 'video', name: 'Video Coach', line: 'Cuts the tape before every game, so the film room and the timeouts come easier.', share: 0.05, effect: 'EASIER MINIGAMES', give: { ease: 0.15 } },
  { id: 'skills', name: 'Skills Coach', line: 'Works with the kids after practice. Young players grow faster.', share: 0.05, effect: '+15 DEVELOPMENT, SUMMERS', give: { dev: 15 } }
];

/** What one assistant costs a year on this salary. */
export const staffFee = (id, salary = 0) => {
  const s = COACH_STAFF.find(x => x.id === id);
  return s ? Math.max(30000, round5k(salary * s.share)) : 0;
};

/** The whole staff's bill for a year. */
export const staffBill = (ids = [], salary = 0) => ids.reduce((t, id) => t + staffFee(id, salary), 0);

/** What his staff adds, summed: { pp, pk, strength, ease, dev }. */
export function staffEffects(ids = []) {
  const out = { pp: 0, pk: 0, strength: 0, ease: 0, dev: 0 };
  for (const id of ids) {
    const g = COACH_STAFF.find(x => x.id === id)?.give || {};
    for (const [k, v] of Object.entries(g)) out[k] += v;
  }
  return out;
}

// ── Special teams ───────────────────────────────────────────────────────────
//
// A power play and a penalty kill, picked in the preseason. Each leans on
// one part of the roster (its forwards, its defence or its goaltending), so
// the right one depends on the room he has.
export const PP_SETUPS = [
  { id: 'umbrella', name: '1-3-1 Umbrella', line: 'Your best shooter on the flank and a man in the bumper. Built on your forwards.', leans: 'forwards' },
  { id: 'overload', name: 'Overload', line: 'Work it low on one side while a defenceman runs it from the point. Built on your defence.', leans: 'defence' },
  { id: 'netfront', name: 'Net-Front', line: 'Two bodies in front and shots from everywhere. It works for any room, and never great.', leans: null }
];
export const PK_SETUPS = [
  { id: 'pressure', name: 'Pressure', line: 'Forwards chase the puck up high and force mistakes. Built on your forwards.', leans: 'forwards' },
  { id: 'box', name: 'The Box', line: 'Four men in a box, everything to the outside, and trust your goalie. Built on your goaltending.', leans: 'goaltending' },
  { id: 'diamond', name: 'Diamond', line: 'One man up top and your defence owning the front of the net. Built on your defence.', leans: 'defence' }
];

// How far a part of the roster stands above or below the roster as a whole,
// about -1 to 1, so the right setup is the one built on its strength in any
// league. A setup that leans on nothing sits a little above an even part.
const partOf = (ratings, key) => (key ? clamp(((ratings?.[key] ?? 70) - (ratings?.team ?? 70)) / 8, -1, 1) : 0.1);

/**
 * The power play and penalty kill percentages the setups should give this
 * roster, with his staff and his Tactics, and what they're worth to the team.
 */
export function specialTeams({ pp, pk, ratings, staff = [], tac = 50 }) {
  const st = staffEffects(staff);
  const ppSet = PP_SETUPS.find(x => x.id === pp) || PP_SETUPS[2];
  const pkSet = PK_SETUPS.find(x => x.id === pk) || PK_SETUPS[1];
  const ppPct = clamp(20 + partOf(ratings, ppSet.leans) * 4 + (tac - 50) / 12 + st.pp, 12, 30);
  const pkPct = clamp(80 + partOf(ratings, pkSet.leans) * 3.5 + (tac - 50) / 15 + st.pk, 70, 90);
  return { pp: Math.round(ppPct * 10) / 10, pk: Math.round(pkPct * 10) / 10, boost: ((ppPct - 20) + (pkPct - 80)) * 0.0018 };
}

/**
 * The year's real numbers: what the setups promised, give or take, moved by
 * where the whole league's special teams landed this season. League-wide, a
 * power play scores what the penalty kills let in, so the two averages always
 * add up to 100.
 */
export const specialTeamsSeason = (st, rand = Math.random) => {
  if (!st) return st;
  const lgPP = Math.round((18.5 + rand() * 4) * 10) / 10;
  const lgPK = Math.round((100 - lgPP) * 10) / 10;
  return {
    pp: Math.round(clamp(st.pp + lgPP - 20 + (rand() - 0.5) * 3, 10, 32) * 10) / 10,
    pk: Math.round(clamp(st.pk + lgPK - 80 + (rand() - 0.5) * 3, 68, 92) * 10) / 10,
    lgPP, lgPK
  };
};

// ── The press ───────────────────────────────────────────────────────────────
//
// After a stretch that moved his club up or down the table, the reporters
// are waiting. Each answer plays to someone: the room, the owner or the
// paper. {club} is his club's name.
export const PRESS = {
  surge: [
    { q: 'Six places up the table in a month. What changed?', a: [
      { label: 'Credit the players', effects: { room: 5, press: 1 }, result: 'The room read it the next morning. They liked it.' },
      { label: 'Talk up the system', effects: { press: 4, owner: 2, room: -2 }, result: 'The paper ran a whole page on your system. A few players noticed whose name was in it.' },
      { label: 'Say it means nothing yet', effects: { owner: 3, press: -2 }, result: 'Dull, said the paper. The owner liked it.' }
    ] },
    { q: 'Is this a playoff team now?', a: [
      { label: '"Ask me in April"', effects: { owner: 2 }, result: 'Nobody got a headline out of you.' },
      { label: '"Yes, and we\'re not done"', effects: { press: 5, room: 3, owner: -2 }, result: 'Bulletin-board material in every other city. Your players loved it.' },
      { label: '"We have a lot to fix"', effects: { room: -3, owner: 3 }, result: 'The owner nodded along. The players had thought they were playing well.' }
    ] }
  ],
  slump: [
    { q: 'You\'ve dropped down the table. Is your job safe?', a: [
      { label: '"That\'s not my call"', effects: { press: -2 }, result: 'An honest answer, and a quiet day for the paper.' },
      { label: 'Take the blame yourself', effects: { room: 5, owner: -2 }, result: 'Your players heard you take the hit for them.' },
      { label: 'Call out the effort', effects: { room: -6, owner: 3, press: 3 }, result: 'It made the back page. The room went very quiet.' }
    ] },
    { q: 'What do you say to the fans who want changes?', a: [
      { label: '"We hear them"', effects: { press: 4 }, result: 'The fans liked hearing it.' },
      { label: '"We believe in this group"', effects: { room: 4, owner: -1 }, result: 'The players took it as a vote of confidence.' },
      { label: '"Changes are coming"', effects: { owner: 2, room: -5, press: 2 }, result: 'Every player read it as being about him.' }
    ] }
  ]
};

/** The press conference after a stretch, or null: a big move up or down the table, most of the time. */
export function pressAfter({ before, after, rand = Math.random }) {
  const kind = after <= before - 3 ? 'surge' : after >= before + 3 ? 'slump' : null;
  if (!kind || rand() < 0.25) return null;
  return { kind, i: Math.floor(rand() * PRESS[kind].length) };
}

// ── A summer with a national team ───────────────────────────────────────────
//
// The World Juniors calls a coach the junior world has heard of, the World
// Championship a big name. Only his own country calls, and only one with a
// real program.
export const PROGRAMS = { CAN: 0.92, USA: 0.89, SWE: 0.84, FIN: 0.82, CZE: 0.77, SUI: 0.71, SVK: 0.65, GER: 0.63, LAT: 0.55, DEN: 0.52, NOR: 0.5 };
export const FEDERATION = { CAN: 'Hockey Canada', USA: 'USA Hockey', SWE: 'Sweden', FIN: 'Finland', CZE: 'Czechia', SUI: 'Switzerland', SVK: 'Slovakia', GER: 'Germany', LAT: 'Latvia', DEN: 'Denmark', NOR: 'Norway' };
export const TOURNEY = { wjc: 'the World Juniors', worlds: 'the World Championship' };

/** Whether his country calls this summer: { kind, nat } or null. */
export function intlOffer({ reputation, nat, rand = Math.random }) {
  if (!PROGRAMS[nat]) return null;
  if (reputation >= 550 && rand() < 0.3) return { kind: 'worlds', nat };
  if (reputation >= 250 && rand() < 0.3) return { kind: 'wjc', nat };
  return null;
}

/**
 * The tournament from the quarterfinal on: three single games against
 * others from the field. Returns { medal, line, rep } where medal is gold,
 * silver, bronze or null.
 */
export function playIntl({ nat, ovr = 50, rand = Math.random }) {
  const mine = (PROGRAMS[nat] || 0.5) + (ovr - 50) / 300;
  const field = Object.entries(PROGRAMS).filter(([k]) => k !== nat).sort((a, b) => b[1] - a[1]).slice(0, 7);
  const opp = (lo, hi) => field.slice(lo, hi)[Math.floor(rand() * (hi - lo))];
  const beats = (s) => rand() < clamp(0.5 + (mine - s) * 1.6, 0.15, 0.85);
  const qf = opp(2, 7), sf = opp(0, 4), fin = opp(0, 3);
  if (!beats(qf[1])) return { medal: null, line: `Out in the quarterfinal, against ${FEDERATION[qf[0]]}.`, rep: 5 };
  if (!beats(sf[1])) {
    const bronze = opp(1, 6);
    return beats(bronze[1])
      ? { medal: 'bronze', line: `Beaten by ${FEDERATION[sf[0]]} in the semifinal, then bronze against ${FEDERATION[bronze[0]]}.`, rep: 15 }
      : { medal: null, line: `Beaten by ${FEDERATION[sf[0]]} in the semifinal, and fourth after the bronze game.`, rep: 8 };
  }
  return beats(fin[1])
    ? { medal: 'gold', line: `Gold, beating ${FEDERATION[fin[0]]} in the final.`, rep: 40 }
    : { medal: 'silver', line: `Silver, after losing the final to ${FEDERATION[fin[0]]}.`, rep: 25 };
}

// ── The other benches ───────────────────────────────────────────────────────
//
// Every club has a head coach with a name. A bench is kept as how many
// coaches the club has had since he started and the year the latest one
// took over, so a name is the same every time it's shown.
const FIRST = ['Mike', 'Dave', 'Paul', 'Jim', 'Rick', 'Bob', 'Steve', 'Dan', 'Pete', 'Kevin', 'John', 'Mark', 'Todd', 'Craig', 'Bruce', 'Gerard', 'Lars', 'Mikko', 'Jukka', 'Tomas', 'Petr', 'Anders', 'Jan', 'Stefan', 'Marco', 'Glen', 'Barry', 'Doug', 'Ken', 'Joel'];
const LAST = ['Hollis', 'Brennan', 'Garrity', 'Mercer', 'Kowalczyk', 'Ostrander', 'Whelan', 'Pruitt', 'Halloran', 'Beaulieu', 'Tremblay', 'Gagnon', 'Lindgren', 'Ahlberg', 'Salonen', 'Korhonen', 'Dvorak', 'Kral', 'Brunner', 'Steiner', 'McAllister', 'Doyle', 'Kerrigan', 'Radcliffe', 'Pelletier', 'Whitmore', 'Sorensen', 'Haldane', 'Fairbairn', 'Corrigan', 'Vachon', 'Ingram'];

const hash = (s) => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

/** The name behind a club's bench, for the gen-th coach since his career began. */
export const benchName = (league, team, gen = 0) => {
  const h = hash(`${league}:${team}:${gen}`);
  return `${FIRST[h % FIRST.length]} ${LAST[(h >>> 8) % LAST.length]}`;
};

/** A club's bench now: { name, gen, since }. */
export function benchOf(benches = {}, league, team) {
  const b = benches[`${league}:${team}`] || { gen: 0, since: null };
  return { ...b, name: benchName(league, team, b.gen) };
}

/** The benches after a club fires its coach. */
export function fireBench(benches = {}, league, team, year) {
  const b = benches[`${league}:${team}`] || { gen: 0 };
  return { ...benches, [`${league}:${team}`]: { gen: b.gen + 1, since: year } };
}

/** His playoff record against a man, after a series: h2h keyed by name, { w, l }. */
export const afterSeries = (h2h = {}, name, won) => ({ ...h2h, [name]: { w: (h2h[name]?.w || 0) + (won ? 1 : 0), l: (h2h[name]?.l || 0) + (won ? 0 : 1) } });

/** The man who has beaten him most in the playoffs, if anyone has twice. */
export function nemesisOf(h2h = {}) {
  const [name, r] = Object.entries(h2h).sort((a, b) => b[1].l - a[1].l || a[1].w - b[1].w)[0] || [];
  return r && r.l >= 2 ? { name, ...r } : null;
}

// ── The parade ──────────────────────────────────────────────────────────────
//
// A title is the biggest thing that happens to a coach too, so it gets its own
// screen before the review, as a player's does before his summer: the city,
// the room and the owner reacting, a run of titles named for what it is, and
// one call on how he spends the day. In the NHL the coach gets his day with
// the Stanley Cup like every man on the roster.

/** Titles won in a row up to the last season, and titles won in all. */
export function cupRun(history = []) {
  let streak = 0;
  for (let i = history.length - 1; i >= 0 && history[i].champion; i--) streak++;
  return { streak, total: history.filter(h => h.champion).length };
}

const ORD = ['', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
const WORD = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

/**
 * The parade screen: { title, text, options }. cup is the trophy's name,
 * captain the man wearing the C, if there is one.
 */
export function celebration({ cup, league, streak = 1, total = 1, captain = null }) {
  const stanley = league === 'NHL';
  const run = streak >= 4 ? `${WORD[streak] ? WORD[streak][0].toUpperCase() + WORD[streak].slice(1) : streak} in a row. The papers call it a dynasty now.`
    : streak === 3 ? 'Three in a row, and people have started to say dynasty out loud.'
      : streak === 2 ? 'Back-to-back, and you won the second with every team in the league gunning for you.'
        : total > 1 ? `It's the ${ORD[total] || `${total}th`} title of your coaching career.`
          : 'Your first title as a head coach.';
  const room = captain
    ? `${captain} handed you the trophy before he'd lifted it twice himself.`
    : 'The players pulled you into the middle of the photo at centre ice.';
  const owner = streak >= 2 ? 'The owner hugged you on the ice and asked how many more you had in you.'
    : 'The owner found you on the ice and wouldn\'t let go.';
  const parade = stanley
    ? `A million people lined the parade route. ${run} ${room} ${owner} Then the Cup's keeper hands you the schedule: like every man on the roster, you get it for a day this summer.`
    : `The city shut down the main street for the ${cup} parade. ${run} ${room} ${owner}`;
  // A title has already filled the owner's and the press's bars (reviewSeason),
  // so the parade's call is worth Reputation, which has no ceiling and is what
  // brings the bigger jobs, or the room, which is what carries into camp.
  const party = {
    label: 'Party with the players', odds: 0.7,
    effects: { room: 12 }, result: "The room will tell stories about that night for years. They'd run through a wall for you now.",
    fail: { effects: { room: 5, press: -10, owner: -5 }, result: 'Somebody posted a video, and the local news ran it for three days.' }
  };
  const options = stanley
    ? [
        { label: 'Take it to your hometown rink', effects: { rep: 30, press: 5 }, result: 'The line went around the block. Every kid in town put a hand on the Stanley Cup because of you.' },
        { label: "Spend the day at the children's hospital", effects: { rep: 20, owner: 6, press: 5 }, result: 'You wheeled the Cup from room to room until visiting hours ended. Nobody who was there will forget it.' },
        party
      ]
    : [
        { label: 'Soak it in', effects: { rep: 15, owner: 4 }, result: 'You rode the parade route, shook every hand you could reach, and went home and slept for a day.' },
        party
      ];
  return { title: stanley ? '🏆 Your Day With the Cup' : `🏆 ${cup} Champions`, text: parade, options };
}
