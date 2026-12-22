// THE BRACKET AS IT'S DRAWN.
//
// Reads a playoff bracket (rounds of matchups, see utils/playoffBracket) as a
// tree with his side always on the left: for each side and round, the clubs in
// their slots from top to bottom and the series each pair is in. A club shows
// up in the next round as soon as it wins its series, before that round has
// been drawn up.

const real = (t) => (t?.id && !String(t.id).startsWith('TBD') ? t : null);
const has = (m, id) => !!m && (m.team1?.id === id || m.team2?.id === id);

/**
 * A seed as it's written beside a club. The NHL seeds by division, so a label
 * (Atlantic 1, WC2) becomes A1 or WC2; every other league has a number.
 */
export const seedMark = (label, seed) =>
  (!label ? String(seed || '') : label.startsWith('WC') ? label : `${label[0]}${label.split(' ').pop()}`);

/** The club that has won a series, or null while it's on. */
export const seriesWinner = (m, need) =>
  (!m ? null : m.wins1 >= need ? real(m.team1) : m.wins2 >= need ? real(m.team2) : null);

/** A club's wins in a series. */
export const winsOf = (m, id) => (m?.team1?.id === id ? m.wins1 : m?.wins2) || 0;

/** Plays one game of a series somebody else is in. */
export function playGame(m, need, random = Math.random) {
  const first = random() > 0.5;
  const wins1 = (m.wins1 || 0) + (first ? 1 : 0);
  const wins2 = (m.wins2 || 0) + (first ? 0 : 1);
  return { ...m, wins1, wins2, status: wins1 >= need || wins2 >= need ? 'simulated' : m.status };
}

/**
 * { left, right, final, last }: left and right are lists of rounds, each
 * { teams, series } with two slots to a series, and end with the finalist on
 * his own. last is the furthest round anybody has reached. needs(r) is the
 * wins round r takes. A league that reseeds has no fixed path, so its next
 * round stays empty until it's drawn.
 */
export function bracketTree(bracket, teamId, needs, reseed = false) {
  const lastRound = bracket.length - 1;
  const side = () => Array.from({ length: lastRound + 1 }, (_, r) => ({
    teams: Array(2 ** (lastRound - r)).fill(null),
    series: r < lastRound ? Array(2 ** (lastRound - r - 1)).fill(null) : []
  }));

  const feeders = (r, k) => (r === 0 ? [] : typeof bracket[r][k]?.feed === 'number'
    ? [bracket[0][bracket[r][k].feed]]
    : bracket[r].some(m => typeof m.feed === 'number') ? [] : [bracket[r - 1][2 * k], bracket[r - 1][2 * k + 1]]);
  const holds = (r, k) => has(bracket[r]?.[k], teamId)
    || (r > 0 && (typeof bracket[r][k]?.feed === 'number' ? holds(0, bracket[r][k].feed)
      : !bracket[r].some(m => typeof m.feed === 'number') && (holds(r - 1, 2 * k) || holds(r - 1, 2 * k + 1))));

  const place = (out, r, k, at) => {
    const m = bracket[r]?.[k];
    if (!m) return;
    out[r].series[at] = m;
    const from = feeders(r, k);
    let pair;
    if (from.length === 1) {
      // A seed that skipped the play-in, and whoever comes out of it.
      const bye = [m.team1, m.team2].find(t => real(t) && !has(from[0], t.id)) || null;
      pair = [bye, seriesWinner(from[0], needs(0))];
      place(out, 0, m.feed, 2 * at + 1);
    } else {
      pair = from.length === 2 && !(reseed && r < lastRound)
        ? from.map(f => seriesWinner(f, needs(r - 1)))
        : [real(m.team1), real(m.team2)];
      if (from.length === 2) { place(out, r - 1, 2 * k, 2 * at); place(out, r - 1, 2 * k + 1, 2 * at + 1); }
    }
    [out[r].teams[2 * at], out[r].teams[2 * at + 1]] = pair;
  };

  const mine = lastRound > 0 && holds(lastRound - 1, 1) ? 1 : 0;
  const [left, right] = [mine, 1 - mine].map(k => {
    const out = side();
    place(out, lastRound - 1, k, 0);
    out[lastRound].teams[0] = seriesWinner(bracket[lastRound - 1]?.[k], needs(lastRound - 1));
    return out;
  });
  const last = Math.max(0, ...[left, right].flatMap(s => s.map((c, r) => (c.teams.some(Boolean) ? r : 0))));
  return { left, right, final: bracket[lastRound]?.[0] || null, last };
}

/**
 * The line under the bracket: who's next, as pieces of text, with rival set on
 * the one that names his rivals. nameOf(team) is the short name to use.
 * Returns [] when there's nothing sure to say.
 */
export function nextLine({ bracket, activeRoundIndex: r, overallStatus }, teamId, rivalId, needs, nameOf, reseed = false) {
  const lastRound = bracket.length - 1;
  const series = bracket[r]?.find(m => has(m, teamId));
  if (overallStatus !== 'playing' || !series) return [];
  const rival = (t) => t.id === rivalId;
  const who = (t) => (rival(t) ? ['your rivals ', { rival: true, text: nameOf(t) }] : [nameOf(t)]);
  const opponent = series.team1?.id === teamId ? series.team2 : series.team1;
  const won = seriesWinner(series, needs(r))?.id === teamId;

  if (r === lastRound) {
    if (rivalId && opponent?.id === rivalId) return ["It's ", ...who(opponent), ' for the title.'];
    const beaten = bracket.slice(0, r).find(round => round.some(m => has(m, teamId) && has(m, rivalId)));
    const them = beaten?.flatMap(m => [m.team1, m.team2]).find(t => t?.id === rivalId);
    return them ? ['You put ', ...who(them), ' out to get here.'] : [];
  }
  const where = r + 1 === lastRound ? ' in the final.' : ' next.';
  if (won) {
    const next = bracket[r + 1].find(m => has(m, teamId));
    const them = real(next?.team1?.id === teamId ? next.team2 : next?.team1);
    return them ? ["You'll play ", ...who(them), where] : [];
  }
  if (r + 1 === lastRound && rivalId && opponent?.id === rivalId) {
    return ['Beat ', { rival: true, text: nameOf(opponent) }, " and you're in the final."];
  }
  if (reseed && r + 1 < lastRound) return [];
  const k = bracket[r].indexOf(series);
  const fed = bracket[r + 1].find(m => m.feed === k);
  if (fed) return real(fed.team1) ? ['Win and you play ', ...who(fed.team1), where] : [];
  const other = bracket[r][k ^ 1];
  const through = seriesWinner(other, needs(r));
  if (through) return ['Win and you play ', ...who(through), where];
  const pair = [other?.team1, other?.team2].filter(real).sort((a, b) => rival(a) - rival(b));
  return pair.length === 2 ? ["You'd play ", ...who(pair[0]), ' or ', ...who(pair[1]), where] : [];
}
