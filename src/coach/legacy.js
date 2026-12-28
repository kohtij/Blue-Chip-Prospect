// WHAT A COACHING CAREER ADDS UP TO, and where it's kept when it ends.
import { leagueLabel } from '../data/euroLeagues.js';

/** The totals of every finished season, and the season that beat its target by most. */
export function coachingSummary(coach) {
  const h = coach.history || [];
  const sum = (k) => h.reduce((a, s) => a + (s[k] || 0), 0);
  const best = h.length ? [...h].sort((a, b) => ((b.target - b.place) - (a.target - a.place)) || (a.place - b.place))[0] : null;
  return {
    // A year split between two clubs, a call-up, is one season.
    seasons: new Set(h.map(s => s.year)).size,
    clubs: new Set(h.map(s => `${s.league}:${s.team}`)).size,
    w: sum('w'), l: sum('l'), otl: sum('otl'),
    titles: h.filter(s => s.champion).length,
    rounds: sum('roundsWon'),
    awards: (coach.awards || []).length,
    best
  };
}

// The club he's remembered at. Seasons count, but what he won there counts
// more: three Cups in four years outweigh ten quiet years somewhere else. NHL
// seasons weigh the most, junior and college ones the least.
const JUNIOR = new Set(['OHL', 'WHL', 'QMJHL', 'USHL', 'NTDP', 'NCAA', 'J20', 'U20']);
const level = (lg) => (lg === 'NHL' ? 1 : JUNIOR.has(lg) ? 0.4 : 0.6);

/** { league, team, seasons, titles } of the club where his coaching mattered most. */
export function signatureClub(history = []) {
  const clubs = {};
  for (const s of history) {
    const k = `${s.league}:${s.team}`;
    const c = clubs[k] || (clubs[k] = { league: s.league, team: s.team, seasons: 0, titles: 0, score: 0 });
    c.seasons += 1;
    c.titles += s.champion ? 1 : 0;
    c.score += level(s.league) * (10 + (s.roundsWon || 0) * 6 + (s.champion ? 50 : 0) + (s.award ? 15 : 0));
  }
  const best = Object.values(clubs).sort((a, b) => b.score - a.score || b.seasons - a.seasons)[0];
  return best ? { league: best.league, team: best.team, seasons: best.seasons, titles: best.titles } : null;
}

/**
 * Adds the coaching career to the playing career's entry in the Hall of
 * Records, the one filed when he took the bench. A coach from before the
 * entry was remembered is matched on his name. A man who went straight to the
 * bench has no such entry, so own, the club he's remembered at, starts one.
 * Returns the entry's id.
 */
export function fileCoachingCareer(coach, name, built = null, own = null) {
  try {
    const list = JSON.parse(localStorage.getItem('hockey_career_history') || '[]');
    const entry = own ? { id: Date.now(), name, pos: 'Head Coach', coachOnly: true, ...own }
      : list.find(e => e.id === coach.hallId) || list.find(e => e.name === name);
    if (!entry) return null;
    if (own) list.unshift(entry);
    const { seasons, w, l, otl, titles, awards } = coachingSummary(coach);
    entry.coaching = { seasons, w, l, otl, titles, awards, ovr: coach.ovr, tier: coachingTier(coach).name };
    // What he built with his own money, as it stands at the end (utils/legacyBuys).
    if (built) entry.built = built;
    localStorage.setItem('hockey_career_history', JSON.stringify(list));
    return entry.id;
  } catch { return null; /* storage unavailable: the career still ends, it just isn't filed */ }
}

// THE TROPHY CASE. Cups by the name on them, first place by the trophy each
// league gives for it, and his coach-of-the-year awards. The kinds are the
// player retirement screen's shelves: the NHL's own, other pro leagues, and
// junior, college and the minors.
export const FIRST_PLACE = {
  NHL: "Presidents' Trophy", AHL: 'Macgregor Kilpatrick Trophy', ECHL: 'Brabham Cup',
  OHL: 'Hamilton Spectator Trophy', WHL: 'Scotty Munro Memorial Trophy', QMJHL: 'Jean Rougeau Trophy', USHL: 'Anderson Cup',
  BCHL: 'Ron Boileau Memorial Trophy', SPHL: 'William B. Coffey Trophy', KHL: 'Continental Cup', LIIGA: 'Harry Lindblad Trophy',
  CZECH: 'Jaroslav Pouzar Cup', AIHL: 'H Newman Reid Trophy'
};
const MINORS = ['AHL', 'ECHL', 'SPHL', 'OHL', 'WHL', 'QMJHL', 'USHL', 'NCAA'];
const kindOf = (league) => (league === 'NHL' ? 'major' : MINORS.includes(league) ? 'minor' : 'pro');
const SHELF = { cup: 0, major: 1, pro: 2, minor: 3 };
const WEIGHT = { NHL: 2, AHL: 1.3, SHL: 1.3, LIIGA: 1.3, NCAA: 1.2, SWISS: 1.2, DEL: 1.1 };

export function trophyCase(coach) {
  const items = [];
  const add = (name, kind, league, year) => {
    const hit = items.find(x => x.name === name);
    if (hit) hit.years.push(year);
    else items.push({ name, kind, league, years: [year], order: items.length });
  };
  for (const h of coach.history || []) if (h.champion) add(h.cup || `${leagueLabel(h.league)} Championship`, 'cup', h.league, h.year);
  for (const h of coach.history || []) if (h.memCup === 'won') add('Memorial Cup', 'cup', h.league, h.year);
  for (const a of coach.awards || []) add(a.name === 'Coach of the Year' ? `${leagueLabel(a.league)} Coach of the Year` : a.name, kindOf(a.league), a.league, a.year);
  for (const h of coach.history || []) if (h.place === 1 && !h.firedMidSeason) add(FIRST_PLACE[h.league] || `${leagueLabel(h.league)} Regular-Season Title`, kindOf(h.league), h.league, h.year);
  return items
    .sort((a, b) => (SHELF[a.kind] - SHELF[b.kind]) || ((WEIGHT[b.league] || 1) - (WEIGHT[a.league] || 1)) || (a.order - b.order))
    .map(x => { const out = { ...x }; delete out.order; return out; });
}

/** His best seasons, his longest spell at one club, and his NHL totals if he got there. */
export function coachingRecords(coach) {
  const h = coach.history || [];
  if (!h.length) return { mostWins: null, biggestBeat: null, longestSpell: null, seriesWon: 0, nhl: null };
  const best = (f) => h.reduce((a, s) => (f(s) > f(a) ? s : a));
  const w = best(s => s.w || 0);
  const beat = best(s => s.target - s.place);
  let spell = null;
  h.forEach((s, i) => {
    let n = 1;
    while (i - n >= 0 && h[i - n].team === s.team && h[i - n].league === s.league) n++;
    if (!spell || n > spell.seasons) spell = { seasons: n, team: s.team, league: s.league };
  });
  const nhl = h.filter(s => s.league === 'NHL');
  return {
    mostWins: { w: w.w || 0, year: w.year, team: w.team, league: w.league },
    biggestBeat: { delta: beat.target - beat.place, year: beat.year, team: beat.team, league: beat.league },
    longestSpell: spell,
    seriesWon: h.reduce((a, s) => a + (s.roundsWon || 0), 0),
    nhl: nhl.length ? {
      games: nhl.reduce((a, s) => a + (s.w || 0) + (s.l || 0) + (s.otl || 0), 0),
      wins: nhl.reduce((a, s) => a + (s.w || 0), 0),
      cups: nhl.filter(s => s.champion).length
    } : null
  };
}

// What a coaching career adds up to, bottom to top. Wins, series and titles
// count for more in a bigger league.
export const COACH_TIERS = [
  { name: 'Journeyman', from: 0, hex: '#cbd5e1' },
  { name: 'Respected Bench Boss', from: 600, hex: '#22E748' },
  { name: 'Proven Winner', from: 1800, hex: '#3b82f6' },
  { name: 'Hall of Famer', from: 2900, hex: '#c084fc' },
  { name: 'Coaching Legend', from: 4100, hex: '#F59E0B' }
];

export function coachingTier(coach) {
  const score = Math.round((coach.history || []).reduce((a, s) =>
    a + (WEIGHT[s.league] || 1) * ((s.w || 0) + (s.roundsWon || 0) * 15 + (s.champion ? 120 : 0) + (s.place === 1 ? 30 : 0)), 0)
    + (coach.awards || []).length * 80);
  // A Stanley Cup puts a coach among the winners whatever else he did, and
  // three put him in the Hall.
  const cups = (coach.history || []).filter(s => s.champion && s.league === 'NHL').length;
  const floor = cups >= 3 ? 3 : cups >= 1 ? 2 : 0;
  const reached = COACH_TIERS.findLastIndex(t => score >= t.from);
  return { ...COACH_TIERS[Math.max(reached, floor)], score };
}

/** The trophy case as the career pages draw it (home/Career): the year each one was won in, and which cup or medal it is. */
export const shelfOf = (coach) => trophyCase(coach).map(t => ({
  name: t.name.replace(/ [gsb](?=old$|ilver$|ronze$)/, m => m.toUpperCase()), years: t.years.map(y => y + 1),
  cup: t.name === 'Memorial Cup' ? 'MEM' : t.kind === 'cup' ? t.league : null,
  metal: (t.name.match(/gold|silver|bronze/i) || [])[0]?.toLowerCase()
}));

// A line for each run of seasons that key puts together, in the order he got there.
export function sumBy(h, key) {
  const by = new Map();
  for (const s of h) {
    const t = by.get(key(s)) || { team: s.team, league: s.league, seasons: 0, w: 0, l: 0, otl: 0, titles: 0 };
    t.seasons += 1; t.w += s.w || 0; t.l += s.l || 0; t.otl += s.otl || 0; t.titles += s.champion ? 1 : 0;
    by.set(key(s), t);
  }
  return [...by.values()];
}
