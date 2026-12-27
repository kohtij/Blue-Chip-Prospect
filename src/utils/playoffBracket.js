// HOW A PLAYOFF BRACKET IS DRAWN AND PLAYED.
//
// The same rules for the bracket the player plays in (handlers/checkPlayoffs)
// and for every other league's playoffs, which are played out in the
// background each spring (utils/leagueYear), so a league's champion is
// decided the same way whether he's in it or not.
import { LEAGUE_CONFIG, getConferences, getDivisions, getPlayoffRounds } from '../data/teams.js';

// THE PLAY-IN.
//
// Some leagues open with a round the top seeds skip. The Czech pre-playoffs
// are fifth to twelfth, best of five, while the top four wait in the
// quarterfinal; the Swiss and Slovak play-ins are seventh to tenth, with the
// top six through. Four play-in winners can't make a quarterfinal of eight on
// their own.
//
// The byes are the gap: the next round's places less the play-in's winners.
// Zero for every format that simply halves.
export const playInByes = (rounds) => {
  if (!rounds || rounds.length < 2) return 0;
  const winners = rounds[0].teams / 2;
  return rounds[1].teams > winners ? rounds[1].teams - winners : 0;
};

/**
 * The next round with its teams filled in from the one just finished. A round
 * after a play-in says which play-in series feeds each of its matchups
 * (`feed`), with the seed that had the bye already in place; every other
 * round pairs the winners of neighbouring series. The player's club is
 * always team1. Statuses, decks and scores are the caller's.
 */
export function seedNextRound(prev, next, prevWN, teamId, reseed = false) {
  const winner = (m) => (m.wins1 >= prevWN ? m.team1 : m.team2);
  const playerFirst = (a, b) => (b?.id === teamId ? [b, a] : [a, b]);
  // A league that reseeds (U20 Nationell) pairs the highest seed left against
  // the lowest, inside each half of the bracket.
  if (reseed && prev.every(m => m.team1?.seed && m.team2?.seed)) {
    const pairs = reseedPairs(prev.map(winner));
    return next.map((m, k) => (pairs[k] ? { ...m, ...Object.fromEntries(['team1', 'team2'].map((key, i) => [key, playerFirst(...pairs[k])[i]])) } : { ...m }));
  }
  if (next.some(m => typeof m.feed === 'number')) {
    return next.map(m => {
      if (typeof m.feed !== 'number' || !prev[m.feed]) return { ...m };
      const [team1, team2] = playerFirst(m.team1, winner(prev[m.feed]));
      return { ...m, team1, team2 };
    });
  }
  return next.map((m, k) => {
    const m1 = prev[2 * k];
    const m2 = prev[2 * k + 1];
    if (!m1 || !m2) return { ...m };
    const [team1, team2] = playerFirst(winner(m1), winner(m2));
    return { ...m, team1, team2 };
  });
}

/**
 * Reseeding: the winners of a round, in bracket order, paired highest seed
 * against lowest inside each half (a conference or region), or across the
 * whole field once only two are left.
 */
export function reseedPairs(winners) {
  const halves = winners.length > 2 ? [winners.slice(0, winners.length / 2), winners.slice(winners.length / 2)] : [winners];
  return halves.flatMap(h => {
    const s = [...h].sort((a, b) => (a.seed || 99) - (b.seed || 99));
    return Array.from({ length: Math.floor(s.length / 2) }, (_, i) => [s[i], s[s.length - 1 - i]]);
  });
}

// The order seeds are drawn in, so the best plays the worst and the top two
// can only meet in the last round: for eight teams 1-8, 4-5, 2-7, 3-6. A
// field that isn't a power of two pairs highest with lowest, in order.
export function bracketOrder(teams) {
  let order = [1, 2];
  if (teams & (teams - 1)) {
    return Array.from({ length: teams / 2 }, (_, i) => [i + 1, teams - i]);
  }
  while (order.length < teams) {
    const n = order.length * 2;
    order = order.flatMap(s => [s, n + 1 - s]);
  }
  return Array.from({ length: teams / 2 }, (_, i) => [order[2 * i], order[2 * i + 1]]);
}

// THE SEEDS.
//
// The clubs that finished highest qualify, in each conference, division or
// the whole league as the format has it, and the bracket is drawn off their
// places: the best against the worst. order is the league's final table, as
// team objects, best first, with his club where it actually finished. Returns
// each first-round series as a pair of teams carrying their seed, the second
// round of a league with a play-in (the seeds that skipped it, and which
// play-in series feeds each one), and where his club is in all of it.
export function seedBracket({ order, teamId = null, playerTeam = null, rounds, hasConfs, confs, divisional, divs, perDiv, byes, wildCard = false }) {
  const withSeed = (t, seed) => ({ ...t, seed });
  if (wildCard) return seedWildCard({ order, teamId, playerTeam, rounds, confs, divs });

  // The groups that seed separately, each with the first-round series it fills.
  const r0 = rounds[0].teams / 2;
  const groups = divisional
    ? divs.map((d, g) => ({ teams: order.filter(t => t.div === d), from: g * perDiv, count: perDiv }))
    : hasConfs
      ? [{ teams: order.filter(t => (t.conf || null) === confs[0]), from: 0, count: Math.floor(r0 / 2) },
         { teams: order.filter(t => (t.conf || null) === confs[1]), from: Math.floor(r0 / 2), count: r0 - Math.floor(r0 / 2) }]
      : [{ teams: order, from: 0, count: r0 }];

  const firstRound = Array(r0).fill(null);
  let playerMatchIdx = -1;
  let byeRound = null;
  let playerByeIdx = -1;

  for (const g of groups) {
    const size = 2 * g.count + (byes > 0 ? byes : 0);
    let field = g.teams.slice(0, size);
    // He made it, so he's in: past the cut, he takes the last place.
    if (!field.some(t => t.id === teamId) && g.teams.some(t => t.id === teamId)) {
      field = [...field.slice(0, size - 1), playerTeam];
    }
    if (field.length < size) return null;
    const seeded = field.map((t, i) => withSeed(t, i + 1));
    // The play-in is the seeds after the byes, best against worst.
    const playIn = seeded.slice(byes);
    bracketOrder(playIn.length).forEach(([a, b], k) => {
      const pair = [playIn[a - 1], playIn[b - 1]];
      const mine = pair.findIndex(t => t.id === teamId);
      firstRound[g.from + k] = mine === 1 ? [pair[1], pair[0]] : pair;
      if (mine >= 0) playerMatchIdx = g.from + k;
    });
    if (byes > 0) {
      // The second round: the bye seeds and one place for each play-in
      // winner, who takes the seed of the higher team in the series that
      // feeds it.
      const slots = rounds[1].teams;
      const holder = (seed) => (seed <= byes
        ? { team: seeded[seed - 1] }
        : { feed: firstRound.findIndex(pr => pr && Math.min(pr[0].seed, pr[1].seed) === seed) });
      byeRound = bracketOrder(slots).map(([a, b], k) => {
        const [x, y] = [holder(a), holder(b)];
        if (x.feed != null && y.feed != null) return null;
        const fixed = x.team || y.team;
        const feed = x.feed ?? y.feed;
        if (x.team?.id === teamId || y.team?.id === teamId) playerByeIdx = k;
        return feed != null
          ? { team1: fixed, team2: { name: 'TBD', id: 'TBD' }, feed }
          : { team1: x.team.id === teamId ? x.team : (y.team.id === teamId ? y.team : x.team),
              team2: x.team.id === teamId ? y.team : (y.team.id === teamId ? x.team : y.team) };
      });
      if (byeRound.some(m => !m)) return null;
    }
  }
  if (firstRound.some(m => !m)) return null;
  return { firstRound, playerMatchIdx, byeRound, playerByeIdx };
}

// THE NHL'S FORMAT.
//
// In each conference the top three in each division go through, and the next
// two best in the conference take the wild cards. The division winner with
// more points plays the second wild card, the other the first, and second
// plays third in each division. So the first two rounds stay inside the
// division, the conference final is the two division winners' sides, and the
// conferences meet in the final. Each first-round series carries a seed (its
// place among the conference's eight by points) and a label (Pacific 1, WC2).
function seedWildCard({ order, teamId, playerTeam, rounds, confs, divs }) {
  const firstRound = [];
  let playerMatchIdx = -1;
  for (const conf of confs) {
    const teams = order.filter(t => t.conf === conf);
    const inConf = divs.filter(d => teams.some(t => t.div === d));
    if (inConf.length !== 2) return null;
    const top = inConf.map(d => teams.filter(t => t.div === d).slice(0, 3));
    if (top.some(t => t.length < 3)) return null;
    const taken = new Set(top.flat().map(t => t.id));
    let wild = teams.filter(t => !taken.has(t.id)).slice(0, 2);
    // He made it, so he's in: past the cut, he takes the last wild card.
    if (teamId && teams.some(t => t.id === teamId) && !taken.has(teamId) && !wild.some(t => t.id === teamId)) {
      wild = [wild[0], playerTeam];
    }
    if (wild.length < 2) return null;
    const eight = [...top.flat(), ...wild];
    const seedOf = (t) => [...eight].sort((a, b) => order.indexOf(a) - order.indexOf(b)).indexOf(t) + 1;
    const tag = (t, label) => ({ ...t, seed: seedOf(t), seedLabel: label });
    // The better division winner meets the second wild card.
    const better = order.indexOf(top[0][0]) <= order.indexOf(top[1][0]) ? 0 : 1;
    inConf.forEach((d, g) => {
      const [one, two, three] = top[g];
      const wc = g === better ? 1 : 0;
      for (const pair of [[tag(one, `${d} 1`), tag(wild[wc], `WC${wc + 1}`)], [tag(two, `${d} 2`), tag(three, `${d} 3`)]]) {
        const mine = pair.findIndex(t => t.id === teamId);
        if (mine >= 0) playerMatchIdx = firstRound.length;
        firstRound.push(mine === 1 ? [pair[1], pair[0]] : pair);
      }
    });
  }
  if (firstRound.length !== rounds[0].teams / 2) return null;
  return { firstRound, playerMatchIdx, byeRound: null, playerByeIdx: -1 };
}

/** A league's playoff format, as the bracket builders read it. */
export function bracketFormat(league) {
  const spots = LEAGUE_CONFIG[league]?.playoffSpots ?? 16;
  const rounds = getPlayoffRounds(league) || [];
  const conferences = getConferences(league);
  const hasConfs = conferences.length === 2;
  const confs = !hasConfs ? [null, null] : conferences.includes('West') ? ['West', 'East'] : conferences;
  const divs = getDivisions(league);
  const firstRoundMatchups = rounds.length ? rounds[0].teams / 2 : 0;
  const divisional = !!LEAGUE_CONFIG[league]?.divisionalPlayoffs && divs.length > 0 && firstRoundMatchups % divs.length === 0;
  const perDiv = divisional ? firstRoundMatchups / divs.length : 0;
  const byes = hasConfs ? 0 : playInByes(rounds);
  const wildCard = !!LEAGUE_CONFIG[league]?.wildCard && hasConfs && divs.length === 4 && firstRoundMatchups === 8;
  return { spots, rounds, hasConfs, confs, divs, divisional, perDiv, byes, wildCard };
}

// One series between two clubs of these strengths. The better club wins a
// game a little over half the time for every tenth it's better by, and never
// more than three in four.
function playSeries(s1, s2, gamesPerMatchup) {
  const q = Math.min(0.75, Math.max(0.25, 0.5 + 0.55 * (s1 - s2)));
  const need = Math.ceil((gamesPerMatchup || 7) / 2);
  let w1 = 0, w2 = 0;
  while (w1 < need && w2 < need) { if (Math.random() < q) w1++; else w2++; }
  return w1 > w2;
}

/**
 * A league's playoffs, played out on strength alone. order is the final
 * table as team objects, best first; strengthOf reads a club's strength.
 * teamId is the player's club, kept in the field if he finished in a playoff
 * place. Returns the series each qualifier won and the champion, or null for
 * a league with no playoffs or a field it can't draw.
 */
export function simulateLeaguePlayoffs(league, order, strengthOf, teamId = null) {
  const fmt = bracketFormat(league);
  if (!fmt.spots || !fmt.rounds.length) return null;
  const mine = teamId ? order.find(t => t.id === teamId) : null;
  const seeding = seedBracket({ ...fmt, order, teamId: mine ? teamId : null, playerTeam: mine || null });
  if (!seeding) return null;
  const exits = {};
  const play = (pairs, r) => pairs.map(([a, b]) => {
    exits[a.id] ??= 0; exits[b.id] ??= 0;
    const w = playSeries(strengthOf(a.id), strengthOf(b.id), fmt.rounds[r].gamesPerMatchup) ? a : b;
    exits[w.id] += 1;
    return w;
  });
  let winners = play(seeding.firstRound, 0);
  for (let r = 1; r < fmt.rounds.length; r++) {
    const pairs = r === 1 && seeding.byeRound
      ? seeding.byeRound.map(slot => [slot.team1, slot.feed != null ? winners[slot.feed] : slot.team2])
      : LEAGUE_CONFIG[league]?.reseed ? reseedPairs(winners)
        : Array.from({ length: Math.floor(winners.length / 2) }, (_, k) => [winners[2 * k], winners[2 * k + 1]]);
    if (!pairs.length) break;
    winners = play(pairs, r);
  }
  return { exits, champion: winners.length === 1 ? winners[0].id : null };
}
