// THE RECORD OF EVERY SEASON.
//
// When a season ends, every league in the game finishes it: a final table,
// its playoffs played out and a champion, and for the NHL the draft order and
// the lottery that follow from them. It's kept on the career, a season at a
// time, so the same spring reads the same everywhere: his bracket is seeded
// off this table, the draft that summer picks in this order, and the clubs'
// futures move on from it (advanceLeagueState).
//
// His own league is recorded with his club where it actually finished, and
// once his playoffs are over their result replaces the one played out here.
//
// leagueHistory = { latest: year, seasons: { [year]: { [league]: record } } }
// record = { table: [ids, first to last], exits: { id: series won },
//            champion: id,
//            draft (NHL): { standard, order, lottery, traded: [{ from, round, to }] },
//            capMoves (NHL): what the summer on the cap did, see advanceCapSheets }
import { LEAGUE_CONFIG, getOpponentPool } from '../data/teams';
import { advanceLeagueState, teamStrengthOf } from './leagueState';
import { simulateLeaguePlayoffs } from './playoffBracket';
import { ncaaFirstRound, ncaaSelection } from './ncaaTournament';
import { pickTrades, runLottery } from './draftNight';
import { advancePools, ensureFrontOffices, poolValue } from './frontOffice';
import { advanceCapSheets, ensureCapSheets } from './capSheets';
import { gaussianNoise } from './production';

// How many seasons are kept. Enough to say a club has missed the playoffs
// five years running, or was last in the final a decade ago.
const KEEP_SEASONS = 12;

// How far a club's final place strays from its strength over a season.
const TABLE_NOISE = 0.06;

/** Every league with clubs in it, and its clubs. */
export function allLeagues() {
  return Object.keys(LEAGUE_CONFIG)
    .map(league => ({ league, pool: getOpponentPool(league) || [] }))
    .filter(l => l.pool.length > 1);
}

/** Every club in the game, as { id, league }. */
export function allClubs() {
  return allLeagues().flatMap(({ league, pool }) => pool.map(t => ({ id: t.id, league })));
}

// The NCAA's playoffs are a selection, not a table: six auto bids and ten
// at-large, single elimination.
function ncaaPlayoffs(state, year, mine) {
  const sel = ncaaSelection({ leagueState: state, team: mine?.team || null, standing: mine?.standing, salt: `bg${year}` });
  let alive = ncaaFirstRound(sel.field).map(([a, b]) => [a, b]);
  const exits = {};
  let winners = [];
  while (alive.length) {
    winners = alive.map(([a, b]) => {
      exits[a.id] ??= 0; exits[b.id] ??= 0;
      const sa = teamStrengthOf(state, a.id, 'NCAA');
      const sb = teamStrengthOf(state, b.id, 'NCAA');
      const w = Math.random() < Math.min(0.75, Math.max(0.25, 0.5 + 0.55 * (sa - sb))) ? a : b;
      exits[w.id] += 1;
      return w;
    });
    alive = Array.from({ length: Math.floor(winners.length / 2) }, (_, k) => [winners[2 * k], winners[2 * k + 1]]);
  }
  return { exits, champion: winners[0]?.id || null };
}

/**
 * The NHL draft that follows a season: the clubs that missed the playoffs,
 * worst first, then the playoff clubs by how far they went and, inside that,
 * worst regular season first, so the champion picks last. The lottery is run
 * on the clubs that missed. An earlier lottery is kept if the same clubs
 * missed, so replacing the playoff result doesn't redraw it.
 */
export function nhlDraft(record, previous = null) {
  const table = record?.table || [];
  const exits = record?.exits || {};
  const place = new Map(table.map((id, i) => [id, i]));
  const missed = table.filter(id => !(id in exits)).reverse();
  const made = table.filter(id => id in exits)
    .sort((x, y) => (exits[x] - exits[y]) || (place.get(y) - place.get(x)));
  const standard = [...missed, ...made];
  const sameField = previous && previous.standard
    && previous.standard.slice(0, missed.length).join() === missed.join();
  if (sameField) {
    return { standard, order: [...previous.order.slice(0, missed.length), ...made], lottery: previous.lottery };
  }
  const lot = runLottery(standard);
  return { standard, order: lot.order, lottery: lot.winners };
}

/**
 * Finish a season in every league. mine is the player's league, club and
 * where it finished. Returns the history with this season added.
 */
export function closeLeagueYear({ state, history, year, mine }) {
  const season = {};
  for (const { league, pool } of allLeagues()) {
    const strength = (id) => teamStrengthOf(state, id, league);
    const order = pool
      .map(t => ({ t, s: strength(t.id) + gaussianNoise() * TABLE_NOISE }))
      .sort((x, y) => y.s - x.s)
      .map(x => x.t);
    const isMine = mine?.league === league && mine.team && order.some(t => t.id === mine.team);
    if (isMine) {
      const at = order.findIndex(t => t.id === mine.team);
      const [club] = order.splice(at, 1);
      order.splice(Math.max(0, Math.min(order.length, (mine.standing || order.length + 1) - 1)), 0, club);
    }
    const spots = LEAGUE_CONFIG[league]?.playoffSpots || 0;
    const po = league === 'NCAA'
      ? ncaaPlayoffs(state, year, isMine ? mine : null)
      : simulateLeaguePlayoffs(league, order, strength, isMine && (mine.standing || 99) <= spots ? mine.team : null);
    season[league] = { table: order.map(t => t.id), ...(po ? { exits: po.exits, champion: po.champion } : {}) };
  }
  if (season.NHL) season.NHL.draft = nhlDraft(season.NHL);

  const seasons = { ...(history?.seasons || {}), [year]: season };
  const keep = Object.keys(seasons).map(Number).sort((x, y) => y - x).slice(0, KEEP_SEASONS);
  return { latest: year, seasons: Object.fromEntries(keep.map(y => [y, seasons[y]])) };
}

/**
 * A season ends: it's recorded in every league, the NHL's picks change hands,
 * the front offices' pools take in the picks each club owns, the cap sheets
 * are drawn up for next season, and every club moves on a year. player is
 * the player as the season ended. Returns the history, the league state, the
 * offices and the cap sheets.
 */
export function closeSeason({ state, history, office, capSheets, year, mine, player = null }) {
  let nextHistory = closeLeagueYear({ state, history, year, mine });
  let nextOffice = ensureFrontOffices(office, state, year);
  let sheets = ensureCapSheets(capSheets, state, year);
  let nudges = {};
  const record = nextHistory.seasons[year]?.NHL;
  if (record?.draft) {
    const traded = pickTrades(record.draft.order, record.draft.standard, nextOffice, state);
    const draft = { ...record.draft, traded };
    nextOffice = advancePools(nextOffice, draft);
    const cap = advanceCapSheets(sheets, { year: year + 1, leagueState: state, draft, mine: player });
    sheets = cap.sheets;
    nudges = cap.nudge;
    nextHistory = {
      ...nextHistory,
      seasons: { ...nextHistory.seasons, [year]: { ...nextHistory.seasons[year], NHL: { ...record, draft, capMoves: cap.moves } } }
    };
  }
  const futures = Object.fromEntries(Object.entries(nextOffice).map(([id, o]) => [id, poolValue(o.pool)]));
  const nextState = advanceLeagueState(state, allClubs(), nextHistory.seasons[year], futures, nudges);
  return { history: nextHistory, state: nextState, office: nextOffice, capSheets: sheets };
}

/**
 * His playoffs are over: their result replaces the one played out in the
 * background, and in the NHL the draft order follows it. The picks traded
 * when the season ended stay traded.
 */
export function recordPlayoffResult(history, league, { exits, champion }) {
  const year = history?.latest;
  const rec = history?.seasons?.[year]?.[league];
  if (!rec) return history;
  const next = { ...rec, exits, champion };
  if (league === 'NHL') next.draft = { ...nhlDraft(next, rec.draft), traded: rec.draft?.traded || [] };
  return { ...history, seasons: { ...history.seasons, [year]: { ...history.seasons[year], [league]: next } } };
}

/** The series each club won in a finished bracket, and the champion. */
export function bracketResult(bracket, winsNeeded) {
  const exits = {};
  let champion = null;
  (bracket || []).forEach((round, r) => {
    const wn = winsNeeded(r);
    round.forEach(m => {
      const a = m.team1?.id; const b = m.team2?.id;
      if (!a || !b || a === 'TBD' || b === 'TBD') return;
      exits[a] ??= 0; exits[b] ??= 0;
      const w = m.wins1 >= wn ? a : m.wins2 >= wn ? b : null;
      if (w) {
        exits[w] += 1;
        if (r === bracket.length - 1) champion = w;
      }
    });
  });
  return { exits, champion };
}

/**
 * How many seasons running, up to and including the latest, a club has
 * finished outside the playoffs in this league. 0 if it made them.
 */
export function playoffDrought(history, league, teamId) {
  const years = Object.keys(history?.seasons || {}).map(Number).sort((x, y) => y - x);
  let n = 0;
  for (const y of years) {
    const rec = history.seasons[y]?.[league];
    if (!rec?.table?.includes(teamId) || !rec.exits) break;
    if (teamId in rec.exits) break;
    n++;
  }
  return n;
}

/** The recorded NHL draft that follows the latest season, if there is one. */
export function latestNhlDraft(history) {
  return history?.seasons?.[history?.latest]?.NHL?.draft || null;
}
