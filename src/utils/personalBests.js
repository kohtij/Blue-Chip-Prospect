// PERSONAL BESTS, the back of the Hall of Records: his best in the NHL across
// every career kept whole. Read off the careers each time, so nothing about it
// is saved. shortcut: a career without its whole record (from before 3.7) isn't
// counted, since its line in the Hall has no seasons.
const NHL = 'NHL';
// Fewer games than this and a save percentage is a hot month, not a season.
const GOALIE_GAMES = 25;

/** What he did in the NHL in one season, however many clubs or leagues he had that year. */
function nhlLine(s) {
  const parts = s.stints?.length ? s.stints.filter(x => x.league === NHL) : s.league === NHL ? [s] : [];
  const sum = (...keys) => parts.reduce((n, x) => n + (keys.map(k => x[k]).find(v => v != null) || 0), 0);
  return { games: sum('games'), g: sum('g', 'goals'), a: sum('a', 'assists'), saves: sum('saves'), shots: sum('shots'), clubs: [...new Set(parts.filter(x => x.games).map(x => x.team))] };
}

/**
 * careers is [{ name, player, coach }], each as openWhole gives it. Returns
 * the bests in the order they're shown: { id, value, name, year?, team? }, with
 * value 0 where nobody has one yet.
 */
export function personalBests(careers) {
  const best = Object.fromEntries(['seasonPoints', 'seasonGoals', 'cups', 'oneClub', 'points', 'games', 'savePct', 'coachWins'].map(id => [id, { id, value: 0 }]));
  const offer = (id, value, rest) => { if (value > best[id].value) best[id] = { id, value, ...rest }; };
  for (const { name, player, coach } of careers) {
    const total = { points: 0, games: 0, cups: 0 };
    const clubs = {};
    for (const s of player?.seasonHistory || []) {
      // The seasons a challenge hands him were never played (utils/challenges).
      if (s.given) continue;
      const n = nhlLine(s);
      const year = s.year;
      total.points += n.g + n.a; total.games += n.games;
      total.cups += s.titleWon && (s.titleLeague || s.league) === NHL ? 1 : 0;
      for (const team of n.clubs) clubs[team] = (clubs[team] || 0) + 1;
      if (player.pos === 'G') { if (n.games >= GOALIE_GAMES && n.shots) offer('savePct', n.saves / n.shots, { name, year }); }
      else { offer('seasonPoints', n.g + n.a, { name, year }); offer('seasonGoals', n.g, { name, year }); }
    }
    for (const s of coach?.coach?.history || []) if (s.league === NHL) {
      total.cups += s.champion ? 1 : 0;
      offer('coachWins', s.w || 0, { name, year: s.year });
    }
    for (const [team, seasons] of Object.entries(clubs)) offer('oneClub', seasons, { name, team });
    if (player?.pos !== 'G') offer('points', total.points, { name });
    offer('games', total.games, { name });
    offer('cups', total.cups, { name });
  }
  return Object.values(best);
}
