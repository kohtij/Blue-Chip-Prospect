// A PLAYER'S CAREER, ADDED UP: a row for each club each year, a total for each
// league, his tournaments, his trophies, and the club he's remembered at. The
// retirement screen, Your Career and the career card all read this.
import { getAwardImage } from '../data/awards';
import { isAmateurLeague, minorProLeagues } from '../data/teams';
import { getFullTeamName, getPlayoffTitles, isLeagueCup } from './appHelpers';
import { buyoutOwed } from './bonuses';
import { hallOfFame } from './careerScore';
import { ordinal, withTeamArticle } from './gameHelpers';
import { isDefence } from './production';
import { careerRecords } from './records';
import { fileWhole, keepStorage } from './store';

export const sv3 = (saves, shots) => (shots > 0 ? (saves / shots).toFixed(3).replace('0.', '.') : '.000');
export const gaa2 = (saves, shots, gp) => (gp > 0 ? ((shots - saves) / gp).toFixed(2) : '0.00');
export const seasonLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
export const POS_NAME = { C: 'Centre', LW: 'Left Wing', RW: 'Right Wing', LD: 'Defence', RD: 'Defence', G: 'Goaltender' };


// The career score's tiers, bottom to top, with the score each one starts at.
// The top two also have rate gates (see careerScore), so where he sits is read
// from his tier, not from the number alone.
export const TIERS = [
  { name: 'Minor Leaguer', from: 0, hex: '#94a3b8' },
  { name: 'Journeyman', from: 400, hex: '#cbd5e1' },
  { name: 'Solid Pro', from: 1000, hex: '#22E748' },
  { name: 'Franchise Cornerstone', from: 1800, hex: '#3b82f6' },
  { name: 'Hall of Famer', from: 3000, hex: '#c084fc' },
  { name: 'Generational Icon', from: 4500, hex: '#F59E0B' }
];


const intlKindOf = (name = '') => /junior|wjc/i.test(name) ? 'wjc'
  : /olympic/i.test(name) ? 'olympics'
    : /world championship/i.test(name) ? 'worlds' : 'other';
// Award names as they're written on the trophy, in title case. Short joining
// words stay lower case, and anything already capitalised (NHL, 1st) is left
// alone.
const SMALL_WORDS = new Set(['of', 'the', 'and', 'on', 'in', 'a', 'for', 'to']);
const titleCase = (str) => String(str).split(' ').map((w, i) =>
  (i > 0 && SMALL_WORDS.has(w.toLowerCase())) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1)
).join(' ');

// An award's name for a table row, without its year.
export function shortAward(raw, intl) {
  let text = String(raw).replace(/^\d{4}\s/, '').replace(/\s\d{4}$/, '');
  if (intl) {
    if (text.includes('Gold')) text = 'Gold Medal';
    else if (text.includes('Silver')) text = 'Silver Medal';
    else if (text.includes('Bronze')) text = 'Bronze Medal';
    else if (text.includes('Promotion')) text = 'Promotion';
    else if (text.includes('Survival')) text = 'Stayed Up';
  } else {
    // Full names. Cutting "Trophy", "Award" and "Memorial" off the end left
    // "Presidents'" and "Frank J." stubs that named nothing.
    text = text.replace('Gold, Olympics', 'Olympic Gold')
      .replace('Gold, World Juniors', 'World Juniors Gold')
      .replace('Gold, World Championship', 'World Championship Gold')
      .replace(/\s*\([^)]*\)\s*$/, '');
  }
  return { text, img: getAwardImage(raw) || getAwardImage(text) };
}

const NHL_ARENAS = {
  ANA: 'Honda Center', BOS: 'TD Garden', BUF: 'KeyBank Center', CGY: 'Scotiabank Saddledome',
  CAR: 'Lenovo Center', CHI: 'United Center', COL: 'Ball Arena', CBJ: 'Nationwide Arena',
  DAL: 'American Airlines Center', DET: 'Little Caesars Arena', EDM: 'Rogers Place', FLA: 'Amerant Bank Arena',
  LAK: 'Crypto.com Arena', MIN: 'Grand Casino Arena', MTL: 'Bell Centre', NSH: 'Bridgestone Arena',
  NJD: 'Prudential Center', NYI: 'UBS Arena', NYR: 'Madison Square Garden', OTT: 'Canadian Tire Centre',
  PHI: 'Xfinity Mobile Arena', PIT: 'PPG Paints Arena', SJS: 'SAP Center', SEA: 'Climate Pledge Arena',
  STL: 'Enterprise Center', TBL: 'Benchmark International Arena', TOR: 'Scotiabank Arena', VAN: 'Rogers Arena',
  VGK: 'T-Mobile Arena', WSH: 'Capital One Arena', WPG: 'Canada Life Centre', UTA: 'Delta Center'
};

// Which honours lead the trophy case. A championship before a scoring title,
// a scoring title before an all-star nod.
const honourRank = (name) => {
  const n = name.toLowerCase();
  if (n.includes('memorial cup')) return 1;
  if (/hart|conn smythe|vezina|norris|art ross|richard|lindsay|calder trophy|selke/.test(n)) return 2;
  if (n.includes('olympic') || n.includes('gold')) return 3;
  if (n.includes('silver') || n.includes('bronze')) return 5;
  if (n.includes('all-star')) return 6;
  return 4;
};

// The Hall of Records on the start screen reads this list. The whole career is
// filed beside it, so it can be opened again (see PastCareer).
export function saveCareer(entry, player) {
  const read = () => {
    try { return JSON.parse(localStorage.getItem('hockey_career_history') || '[]'); } catch { return []; }
  };
  const id = Date.now();
  try {
    localStorage.setItem('hockey_career_history', JSON.stringify([{ id, ...entry }, ...read()]));
  } catch { /* storage unavailable: the career still ends, it just is not filed */ }
  fileWhole('career', id, player);
  keepStorage();
  return id;
}

/** Everything the career pages show. score is computeCareerScore's. */
export function careerOf(player, score, country = '') {
  const isLegend = score.tier === 'Generational Icon' || score.tier === 'Hall of Famer';
  const isGoalie = player.pos === 'G';
  const history = player.seasonHistory || [];
  const peakOvr = player.stats?.peakOvr || player.ovr;

  // ── Building the career from its seasons ───────────────────────────────────

  const clubRows = [];
  const intlRows = [];
  history.forEach(season => {
    const clubAwards = [];
    const intlAwards = [];
    (season.awards || []).forEach(aw => {
      const l = aw.toLowerCase();
      if (l.includes('olympic') || l.includes('world junior') || l.includes('world championship') || l.includes('wjc') || l.includes('wc gold') || l.includes('wc survival') || l.includes('wc promotion')) intlAwards.push(aw);
      else clubAwards.push(aw);
    });

    // A tournament is not a season and has no playoffs, so it gets its own
    // table. A save without tournament stats gets dashes.
    //
    // One row per tournament, each with its own medal. Each medal goes to the
    // tournament its name says it came from; one with no line of its own gets
    // a row of dashes.
    const tourneys = Array.isArray(season.intl) && season.intl.length ? season.intl
      : season.intlData ? [season.intlData] : [];
    const medals = [...new Set(intlAwards)];
    const used = new Set();
    const rowFor = (td, awards, nameHint) => {
      const st = td?.stats || null;
      const name = td?.tournamentName || nameHint;
      intlRows.push({
        year: season.year, name, league: 'INTL', awards, known: !!st,
        kind: intlKindOf(name), division: td?.division || null,
        tYear: Number((/^(\d{4})/.exec(name) || [])[1]) || Number((/(\d{4})/.exec(name) || [])[1]) || season.year,
        isCaptain: td?.letter === 'C', isAlternate: td?.letter === 'A',
        games: td?.gamesPlayed ?? null,
        goals: st?.g ?? 0, assists: st?.a ?? 0, saves: st?.saves ?? 0, shots: st?.shots ?? 0,
        shutouts: st?.sho ?? 0, plusMinus: st?.pm ?? 0, blocks: st?.blk ?? 0,
        sog: st?.sog ?? 0, fot: st?.fot ?? 0, fow: st?.fow ?? 0
      });
    };
    tourneys.forEach(td => {
      const m = /^(\d{4})\s+(.+)$/.exec(td.tournamentName || '') || [];
      const mine = [];
      medals.forEach((aw, i) => {
        if (used.has(i)) return;
        const fits = m[2] ? (aw.includes(m[2]) && (!m[1] || aw.includes(m[1]))) : tourneys.length === 1;
        if (fits) { used.add(i); mine.push(aw); }
      });
      rowFor(td, mine);
    });
    medals.forEach((aw, i) => {
      if (used.has(i)) return;
      const kind = /junior|wjc/i.test(aw) ? 'World Juniors' : /olympic/i.test(aw) ? 'Winter Olympics'
        : /world championship|\bwc\b/i.test(aw) ? 'World Championship' : 'International tournament';
      const yr = (/(\d{4})/.exec(aw) || [])[1] || season.year;
      rowFor(null, [aw], `${yr} ${kind}`);
    });

    // A season is not always one club. The stints record the split, so a
    // year with a deadline trade or a call-up becomes a row for each.
    const legs = (Array.isArray(season.stints) && season.stints.length > 1)
      ? season.stints.map(st => ({
          team: st.team, league: st.league, games: st.games || 0,
          wins: st.wins || 0, losses: st.losses || 0, otl: st.otl || 0,
          goals: st.g ?? st.goals ?? 0, assists: st.a ?? st.assists ?? 0,
          saves: st.saves || 0, shots: st.shots || 0, shutouts: st.sho ?? st.shutouts ?? 0,
          plusMinus: st.pm ?? st.plusMinus ?? 0, blocks: st.blk ?? st.blocks ?? 0,
          sog: st.sog || 0, fot: st.fot || 0, fow: st.fow || 0, pim: st.pim || 0
        }))
      : [{
          team: season.team, league: season.league, games: season.games || 0,
          wins: season.wins || 0, losses: season.losses || 0, otl: season.otl || 0,
          goals: season.goals || 0, assists: season.assists || 0,
          saves: season.saves || 0, shots: season.shots || 0, shutouts: season.shutouts || 0,
          plusMinus: season.plusMinus || 0, blocks: season.blocks || 0,
          sog: season.sog || 0, fot: season.fot || 0, fow: season.fow || 0, pim: season.pim || 0
        }];

    // One row per club in a season, however many times he went back and
    // forth: a conditioning loan in the middle of an NHL year reads as the NHL
    // and the AHL, not NHL, AHL, NHL. A trade between two clubs still gets a
    // row for each.
    const SUMMED = ['games', 'wins', 'losses', 'otl', 'goals', 'assists', 'saves', 'shots', 'shutouts',
      'plusMinus', 'blocks', 'sog', 'fot', 'fow', 'pim'];
    const merged = [];
    legs.forEach(leg => {
      const same = merged.find(m => m.team === leg.team && m.league === leg.league);
      if (same) SUMMED.forEach(k => { same[k] = (same[k] || 0) + (leg[k] || 0); });
      else merged.push({ ...leg });
    });
    const finalLeg = legs[legs.length - 1];
    const lastIdx = merged.findIndex(m => m.team === finalLeg.team && m.league === finalLeg.league);

    // The playoffs, the letter and the hardware belong to the club he
    // finished the year with, so they sit on that club's row only.
    merged.forEach((leg, i) => {
      const last = i === lastIdx;
      clubRows.push({
        ...leg, year: season.year,
        titleWon: last ? season.titleWon : 0,
        isCaptain: last && season.isCaptain, isAlternate: last && season.isAlternate,
        playoffGames: last ? (season.playoffGames || 0) : 0,
        playoffGoals: last ? (season.playoffGoals || 0) : 0,
        playoffAssists: last ? (season.playoffAssists || 0) : 0,
        playoffSaves: last ? (season.playoffSaves || 0) : 0,
        playoffShots: last ? (season.playoffShots || 0) : 0,
        playoffShutouts: last ? (season.playoffShutouts || 0) : 0,
        awards: last ? clubAwards : []
      });
    });
  });

  // One line per league, in the order he first played in it.
  const leagueTotals = [];
  clubRows.forEach(r => {
    let t = leagueTotals.find(x => x.league === r.league);
    if (!t) {
      t = { league: r.league, seasons: new Set(), games: 0, goals: 0, assists: 0, saves: 0, shots: 0, shutouts: 0,
            plusMinus: 0, blocks: 0, sog: 0, fot: 0, fow: 0, pim: 0, wins: 0, losses: 0, otl: 0,
            poGames: 0, poGoals: 0, poAssists: 0, poSaves: 0, poShots: 0, poShutouts: 0 };
      leagueTotals.push(t);
    }
    t.seasons.add(r.year);
    ['games', 'goals', 'assists', 'saves', 'shots', 'shutouts', 'plusMinus', 'blocks', 'sog', 'fot', 'fow', 'pim', 'wins', 'losses', 'otl']
      .forEach(k => { t[k] += r[k] || 0; });
    t.poGames += r.playoffGames; t.poGoals += r.playoffGoals; t.poAssists += r.playoffAssists;
    t.poSaves += r.playoffSaves; t.poShots += r.playoffShots; t.poShutouts += r.playoffShutouts;
  });

  // THE CLUB HE IS REMEMBERED AT. Games count, NHL games most, but so does
  // what he did there: a Cup with a club he gave a few seasons to outweighs a
  // longer stay where nothing happened. An NHL title is worth about six
  // seasons' games. A title only counts at a club he
  // played a full season's worth of games for, so a deadline rental who wins
  // isn't hung in that club's rafters.
  const LEVEL = (lg) => (lg === 'NHL' ? 1 : isAmateurLeague(lg) ? 0.4 : 0.6);
  const TITLE = (lg) => (lg === 'NHL' ? 500 : isAmateurLeague(lg) ? 100 : 200);
  const byClub = {};
  clubRows.forEach(r => {
    const k = `${r.team}|${r.league}`;
    byClub[k] = byClub[k] || { team: r.team, league: r.league, games: 0, titles: 0, marks: 0, first: r.year, last: r.year };
    byClub[k].games += r.games || 0;
    byClub[k].titles += r.titleWon ? 1 : 0;
    byClub[k].marks += (r.isCaptain ? 25 : 0) + (r.awards || []).filter(aw => !isLeagueCup(aw) && !/all-star/i.test(String(aw))).length * 40;
    byClub[k].last = Math.max(byClub[k].last, r.year);
  });
  const standing = (c) => c.games * LEVEL(c.league) + c.marks + (c.games >= 82 ? c.titles * TITLE(c.league) : 0);
  const home = Object.values(byClub).sort((a, b) => standing(b) - standing(a))[0]
    || { team: player.team, league: player.league, games: 0 };
  const homeName = getFullTeamName(home.team, home.league);
  const arena = home.league === 'NHL' && NHL_ARENAS[home.team] ? NHL_ARENAS[home.team] : null;

  const firstYear = history[0]?.year;
  const lastYear = history[history.length - 1]?.year;
  const span = firstYear ? `${firstYear}-${lastYear + 1}` : '';

  // The draft line, from wherever the save kept it.
  let pick = player.draftPick || player.stats?.draftPick;
  if (!pick) pick = history.find(s => s.draftPick)?.draftPick;
  const draftedBy = player.draftTeam || player.rights || null;
  const draftLine = pick
    ? `Drafted ${ordinal(pick)}${draftedBy ? ` by ${withTeamArticle(getFullTeamName(draftedBy, 'NHL'), 'NHL')}` : ''}`
    : draftedBy ? `Drafted by ${withTeamArticle(getFullTeamName(draftedBy, 'NHL'), 'NHL')}` : 'Undrafted';

  // ── The trophy case ────────────────────────────────────────────────────────

  const champs = {};
  history.filter(s => s.titleWon).forEach(s => {
    const lg = s.titleLeague || s.league || 'NHL';
    champs[lg] = champs[lg] || { name: getPlayoffTitles(lg).cupName, league: lg, years: [] };
    champs[lg].years.push(s.year + 1);
  });
  const LEAGUE_ORDER = ['NHL', 'AHL', 'NCAA', 'OHL', 'WHL', 'QMJHL'];
  const champList = Object.values(champs)
    .sort((a, b) => (LEAGUE_ORDER.indexOf(a.league) + 99) % 99 - (LEAGUE_ORDER.indexOf(b.league) + 99) % 99);

  const honours = {};
  history.forEach(s => {
    Array.from(new Set(s.awards || [])).forEach(aw => {
      const raw = String(aw);
      if (isLeagueCup(raw)) return;
      if (/promotion|survival/i.test(raw)) return;
      let key = raw.replace(/^\d{4}\s/, '').replace(/\s\d{4}$/, '').replace(/\s*\(.+?\)\s*$/, '').trim();
      let kind = 'major';
      let metal = null;
      const medal = key.match(/^(Gold|Silver|Bronze),\s*(Winter Olympics|Olympics|World Juniors|World Championship)/i);
      if (medal) {
        metal = medal[1].toLowerCase();
        const event = /olympic/i.test(medal[2]) ? 'Olympic' : titleCase(medal[2]);
        key = `${event} ${titleCase(metal)}`;
        kind = 'medal';
      } else if (/all-star|all-american/i.test(key)) {
        // All-Star and All-American teams are selections, so they stay out of
        // the case.
        return;
      } else if (/memorial cup/i.test(key)) {
        kind = 'cup';
      } else if (s.league !== 'NHL') {
        kind = isAmateurLeague(s.league) || minorProLeagues.includes(s.league) ? 'minor' : 'pro';
        // A league's own medals (a Liiga bronze) get the medal in its metal.
        const place = key.match(/\b(Gold|Silver|Bronze) Medal\b/i);
        if (place) metal = place[1].toLowerCase();
      }
      key = titleCase(key);
      honours[key] = honours[key] || { name: key, years: [], raw, kind, metal, league: s.league };
      honours[key].years.push(s.year + 1);
    });
  });
  const honourList = Object.values(honours)
    .sort((a, b) => honourRank(a.name) - honourRank(b.name) || b.years.length - a.years.length);
  // The shelves, in the order a career is talked about.
  const shelves = ['cup', 'major', 'medal', 'pro', 'minor'].map(kind => ({
    kind,
    items: [
      ...(kind === 'cup' ? champList.map(c => ({ name: c.name, years: c.years, league: c.league, kind: 'cup' })) : []),
      ...honourList.filter(h => h.kind === kind)
    ]
  })).filter(sh => sh.items.length);

  // ── Headline numbers ───────────────────────────────────────────────────────

  // The league the career is measured in: the NHL if he got there, otherwise
  // wherever he played the most.
  const headline = leagueTotals.find(t => t.league === 'NHL' && t.games > 0)
    || [...leagueTotals].sort((a, b) => b.games - a.games)[0] || null;
  const all = leagueTotals.reduce((a, t) => ({
    games: a.games + t.games, goals: a.goals + t.goals, assists: a.assists + t.assists,
    saves: a.saves + t.saves, shots: a.shots + t.shots, shutouts: a.shutouts + t.shutouts, wins: a.wins + t.wins, pim: a.pim + t.pim
  }), { games: 0, goals: 0, assists: 0, saves: 0, shots: 0, shutouts: 0, wins: 0, pim: 0 });

  const brokenRecords = careerRecords(player.recordBook, history);
  // What he was paid, and what an old club still owes him on a buyout.
  const earnings = (player.stats?.careerEarnings || player.stats?.earnings || 0) + buyoutOwed(player);
  const hof = hallOfFame(score, history.length ? history[history.length - 1].year : null);

  // Counted off the shelves, so the numbers always match the trophy case.
  const { titles, awards } = countCase(shelves.flatMap(s => s.items).map(h => ({ ...h, cup: h.kind === 'cup' })));

  const posName = isGoalie ? 'Goalie' : isDefence(player.pos) ? 'Defence' : { C: 'Centre', LW: 'Left Wing', RW: 'Right Wing' }[player.pos] || 'Forward';
  const captainYears = history.filter(s => s.isCaptain).length;

  // The last line of a career, in proportion to it.
  const theClub = withTeamArticle(homeName, home.league, true);
  const sendOff = isLegend
    ? `${arena ? `${arena} raises` : `${theClub} raise`} your number to the rafters, never to be worn again.`
    : score.tier === 'Franchise Cornerstone'
      ? `You were the heart of ${withTeamArticle(homeName, home.league)} for years, and the building stood for you on your last night.`
      : score.tier === 'Solid Pro'
        ? 'You made a real career of it, and plenty of good players never get to say that.'
        : score.tier === 'Journeyman'
          ? 'You played wherever they needed you, and you never stopped showing up.'
          : 'You never stopped chasing it. Now you hang up the skates.';

  // Where the score sits on the ladder: inside his own tier's band, as far
  // along it as the number reaches.
  const tierIdx = Math.max(0, TIERS.findIndex(t => t.name === score.tier));
  const ladderAt = (() => {
    const lo = TIERS[tierIdx].from;
    const hi = TIERS[tierIdx + 1]?.from ?? lo + 2000;
    const within = Math.max(0.08, Math.min(0.92, (score.total - lo) / (hi - lo)));
    return ((tierIdx + within) / TIERS.length) * 100;
  })();

  return {
    isLegend, isGoalie, history, peakOvr, clubRows, intlRows, leagueTotals, home, homeName, arena, span, pick, draftedBy, draftLine,
    champList, honourList, shelves, headline, all, brokenRecords, earnings, hof, titles, awards, posName, captainYears, sendOff, tierIdx, ladderAt, country
  };
}

/** How many titles and how many other trophies are in a trophy case. Winning one twice counts twice. */
export const countCase = (items) => items.reduce((n, { cup, years }) => ({ ...n, [cup ? 'titles' : 'awards']: n[cup ? 'titles' : 'awards'] + years.length }), { titles: 0, awards: 0 });

/** The trophy case's items out of a career's shelves: the cups first, then his own, then medals and the rest. */
export const caseOf = (c) => c.shelves.flatMap(s => s.items).map(h => ({ ...h, name: h.name, cup: h.kind === 'cup' ? (h.league && !/memorial/i.test(h.name) ? h.league : 'MEM') : null }));
