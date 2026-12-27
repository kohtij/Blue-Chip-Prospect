// THE BRACKET AS IT'S DRAWN.
//
// Reads a playoff bracket (rounds of matchups, see utils/playoffBracket) as a
// tree, each half on its own side (the West on the left and the East on the
// right, where a league has them): for each side and round, the clubs in their
// slots from top to bottom and the series each pair is in. A club shows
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
 * { left, right, final }: left and right are lists of rounds, each
 * { teams, series } with two slots to a series, and end with the finalist on
 * his own. needs(r) is the wins round r takes. A league that reseeds has no fixed path, so its next
 * round stays empty until it's drawn.
 */
export function bracketTree(bracket, needs, reseed = false) {
  const lastRound = bracket.length - 1;
  const side = () => Array.from({ length: lastRound + 1 }, (_, r) => ({
    teams: Array(2 ** (lastRound - r)).fill(null),
    series: r < lastRound ? Array(2 ** (lastRound - r - 1)).fill(null) : []
  }));

  const feeders = (r, k) => (r === 0 ? [] : typeof bracket[r][k]?.feed === 'number'
    ? [bracket[0][bracket[r][k].feed]]
    : bracket[r].some(m => typeof m.feed === 'number') ? [] : [bracket[r - 1][2 * k], bracket[r - 1][2 * k + 1]]);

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

  const [left, right] = [0, 1].map(k => {
    const out = side();
    place(out, lastRound - 1, k, 0);
    out[lastRound].teams[0] = seriesWinner(bracket[lastRound - 1]?.[k], needs(lastRound - 1));
    return out;
  });
  return { left, right, final: bracket[lastRound]?.[0] || null };
}
