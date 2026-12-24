import { LEAGUE_COUNTRY, nhlTeams } from '../data/teams';
import { draftOrder, teamStrengthOf } from './leagueState';
import { gaussianNoise } from './production';
import {
  boardOrderPicks, DRAFT_DAY_NOISE, flagFor, shootsOf,
  peerBoardScore, playerBoardScore, projectedPeak, GOALIE_DRAFT_DISCOUNT
} from './peers';
import { prospectsFor } from './world';
import { familyLine } from './family';
import { seasonYear } from './season';
import { addToPool, ensureFrontOffices, poolGroup, routeOf } from './frontOffice';

// DRAFT NIGHT.
//
//   1. The lottery decides the top of the first round, the way the NHL has run
//      it since 2022: the sixteen clubs out of the playoffs, two draws, and no
//      club moving up more than ten places.
//   2. Picks have changed hands. A club in its window trades its first and
//      second for help now, mostly to clubs that are rebuilding.
//   3. Each club drafts off its own copy of the board, moved by what its
//      prospect pool is short of and by its general manager's habits.
//
// Everything here runs once, on the night, and is kept on the player, so the
// draft screen and the retirement screen read the same room twenty years
// apart.

const ROUND = 32;
// Every round, pick by pick.
const SIM_ROUNDS = 7;

// The odds for the sixteen clubs that miss the playoffs, worst first, in
// percent. These are the NHL's own numbers.
const LOTTERY_ODDS = [18.5, 13.5, 11.5, 9.5, 8.5, 7.5, 6.5, 6.0, 5.0, 3.5, 3.0, 2.5, 2.0, 1.5, 0.5, 0.5];
const MAX_JUMP = 10;

// How much a club's own needs and its general manager's habits move a prospect
// on its list, in board points. A board point is about two and a half picks in
// the middle of the first round and less than one at the very top, so these
// reorder the room without turning it upside down.
const NEED_WEIGHT = 3.0;
const LIKES = 1.0;
const NATION = 0.9;
const ROUTE = 0.7;
const RISK = 0.12;
const TASTE_NOISE = 0.8;
const GOALIE_PENALTY = { early: 3.5, normal: GOALIE_DRAFT_DISCOUNT, late: 10 };

const GROUP_PLURAL = { C: 'centres', W: 'wingers', D: 'defencemen', G: 'goalies' };
const NATION_ADJ = { CAN: 'Canadian', USA: 'American', SWE: 'Swedish', FIN: 'Finnish', RUS: 'Russian', CZE: 'Czech' };
const ROUTE_TEXT = {
  CHL: 'players who come up through Canadian junior',
  NCAA: 'players who take the college route',
  EUR: 'players developed in Europe'
};

/**
 * The lottery. Returns the first-round order, worst-to-first with the winners
 * moved up, and who won.
 */
export function runLottery(order) {
  const field = order.slice(0, LOTTERY_ODDS.length);
  const rest = order.slice(LOTTERY_ODDS.length);
  const placeOf = new Map(field.map((id, i) => [id, i + 1]));
  const fixed = new Map();           // position in the first round -> club
  const winners = [];

  for (const pickNo of [1, 2]) {
    const open = field.filter(id => ![...fixed.values()].includes(id));
    if (!open.length) break;
    const total = open.reduce((a, id) => a + LOTTERY_ODDS[placeOf.get(id) - 1], 0);
    let roll = Math.random() * total;
    let won = open[open.length - 1];
    for (const id of open) { roll -= LOTTERY_ODDS[placeOf.get(id) - 1]; if (roll <= 0) { won = id; break; } }

    const from = placeOf.get(won);
    if (from - pickNo > MAX_JUMP) {
      // A club can't move up more than ten places. It goes up ten, and the
      // pick it drew falls to the worst club still in the field.
      fixed.set(from - MAX_JUMP, won);
      winners.push({ teamId: won, from, to: from - MAX_JUMP, draw: pickNo, capped: true });
      const worst = field.find(id => ![...fixed.values()].includes(id));
      fixed.set(pickNo, worst);
    } else {
      fixed.set(pickNo, won);
      winners.push({ teamId: won, from, to: pickNo, draw: pickNo });
    }
  }

  // Everybody else keeps his order in the gaps the winners left.
  const others = field.filter(id => ![...fixed.values()].includes(id));
  const round = [];
  for (let pos = 1; pos <= field.length; pos++) round.push(fixed.get(pos) ?? others.shift());
  return { order: [...round, ...rest], winners: winners.filter(w => w.to < w.from) };
}

/**
 * The picks that change hands in the first two rounds, worked out when the
 * season ends and kept on its draft record: [{ from, round, to }].
 *
 * A club in its window trades picks for help, and how readily depends on the
 * man in the chair. The picks go mostly to rebuilding clubs, whose general
 * managers would rather have them than a veteran. Top-five picks almost never
 * move: nobody trades a chance at the best player in the draft. Kept by the
 * club that traded the pick rather than by slot, so the order can change once
 * the playoffs are over and every deal still holds.
 */
export function pickTrades(round1, standard, office, leagueState) {
  const strength = (id) => teamStrengthOf(leagueState, id);
  const takers = standard.map(id => ({
    id, weight: Math.pow(1 - strength(id), 2) * (0.6 + (1 - (office?.[id]?.gm?.dealer ?? 0.5)) * 0.4)
  }));
  const traded = [];
  [round1, standard].forEach((order, r) => {
    order.forEach((teamId, i) => {
      const pick = r * ROUND + i + 1;
      const s = strength(teamId);
      const dealer = office?.[teamId]?.gm?.dealer ?? 0.5;
      let p = 0.1 + Math.max(0, s - 0.55) * 2.4 * (0.4 + dealer);
      if (r === 1) p *= 1.25;
      if (pick <= 5) p *= 0.15;
      if (Math.random() >= Math.min(0.55, p)) return;
      const pool = takers.filter(t => t.id !== teamId);
      const total = pool.reduce((a, t) => a + t.weight, 0);
      let roll = Math.random() * total;
      for (const t of pool) {
        roll -= t.weight;
        if (roll <= 0) { traded.push({ from: teamId, round: r + 1, to: t.id }); break; }
      }
    });
  });
  return traded;
}

// Who owns each pick, every round, once the deals are done. The later rounds
// stay home.
function pickOwners(round1, standard, traded) {
  const owners = [];
  [round1, ...Array.from({ length: SIM_ROUNDS - 1 }, () => standard)].forEach((order, r) => {
    order.forEach((teamId, i) => {
      const deal = traded.find(t => t.from === teamId && t.round === r + 1);
      const owner = deal ? deal.to : teamId;
      owners.push({ pick: r * ROUND + i + 1, round: r + 1, team: owner, from: owner !== teamId ? teamId : null });
    });
  });
  return owners;
}

// What a club adds to a prospect's board score, and why, from its pool and its
// general manager.
function taste(office, c, avgGap) {
  const g = poolGroup(c.pos);
  const gm = office?.gm || {};
  const parts = {
    need: ((0.5 - (office?.pool?.[g] ?? 0.5)) * NEED_WEIGHT),
    likes: gm.likes && gm.likes === g ? LIKES : 0,
    nation: gm.nation && gm.nation === c.nat ? NATION : 0,
    route: gm.route && gm.route === c.route ? ROUTE : 0,
    risk: gm.risk === 'upside' ? (c.gap - avgGap) * RISK : gm.risk === 'safe' ? -(c.gap - avgGap) * RISK : 0,
    goalie: c.pos === 'G' ? -GOALIE_PENALTY[gm.goalies || 'normal'] : 0
  };
  return { parts, total: Object.values(parts).reduce((a, v) => a + v, 0) };
}

/**
 * Run the night.
 *
 * player is the player as he walks into the room, with his class on him.
 * combine is his combine score. Returns the picks, the lottery, his own pick
 * and club and the reason they took him, the class with its picks and clubs
 * set, and the front offices.
 */
// classDone: the class was drafted in an earlier year (he was passed over
// then and is in the room again as an over-ager). His classmates already have
// their picks, so they are not on the board a second time and the night leaves
// them as they are.
/**
 * The whole field on draft night: the class in board order, the player, and
 * the prospects of the world around them (utils/world), each with
 * the board score clubs start from. Draft night drafts off it with every
 * club's own taste on top; the scouting board and the projection read it
 * as it is, so all three are looking at the same players.
 */
export function draftField(player, { combine = 0, classDone = false, noise = false, ownSeason = null } = {}) {
  // THE ROOM.
  //
  // The class, in board order, with the board score each club starts from.
  const peers = boardOrderPicks(player.peers || []);
  const live = peers.filter(p => p.pick && !p.retired);
  const cands = (classDone ? [] : live).map(p => ({
    key: p.id, peerId: p.id, name: p.name, nat: p.nat, pos: p.pos, season: p.season,
    // Where he played, which until he's old enough isn't where he's headed.
    juniorTeam: p.season?.team ?? p.juniorTeam, juniorLeague: p.season?.league ?? p.juniorLeague,
    route: routeOf(p.season?.league ?? p.juniorLeague), score: peerBoardScore(p),
    gap: Math.max(0, (p.peak || 0) - (p.ovr || 0))
  }));

  // The player, with the night's nerves on his score.
  const myScore = playerBoardScore(player, ownSeason, combine) + (noise ? gaussianNoise() * DRAFT_DAY_NOISE : 0);
  const me = {
    key: 'me', me: true, name: player.name, nat: player.nat || player.nationality, pos: player.pos, shoots: player.shoots,
    juniorTeam: player.team, juniorLeague: player.league, route: routeOf(player.league),
    score: myScore, gap: Math.max(0, projectedPeak(player.ovr || 0, player.age || 18) - (player.ovr || 0))
  };
  cands.push(me);

  // Everyone else in the draft: the prospects of the world (utils/world), who
  // have played their own junior seasons and are scored the way the class is.
  const gaps = cands.filter(c => !c.me).map(c => c.gap);
  for (const m of prospectsFor(player)) {
    const gap = Math.max(0, m.peak - m.ovr);
    gaps.push(gap);
    cands.push({
      key: `w${m.id}`, worldId: m.id, name: m.name, nat: m.nat, pos: m.pos, season: m.season,
      juniorTeam: m.season?.team ?? m.juniorTeam, juniorLeague: m.season?.league ?? m.juniorLeague,
      route: routeOf(m.season?.league ?? m.juniorLeague), score: m.score, gap
    });
  }
  const avgGap = gaps.reduce((a, v) => a + v, 0) / Math.max(1, gaps.length);

  return { cands, avgGap };
}

/**
 * The field in the order the room would take it if every club read the same
 * board: score less the goalie discount most clubs apply, no taste, no nerves.
 */
export function boardOrder(player, opts = {}) {
  const { cands } = draftField(player, opts);
  return cands
    .map(c => ({ ...c, value: c.score - (c.pos === 'G' ? GOALIE_PENALTY.normal : 0) }))
    .sort((a, b) => b.value - a.value);
}

/**
 * NHL Central Scouting's list, the way Central Scouting publishes it: four
 * lists, North American and International, skaters and goalies, every
 * position on the skaters' one. Rank, name, position, club, league and last
 * season's numbers. His list is the one his league puts him on. It shows the
 * best `limit`, him added below them when he isn't among them, and the five
 * around him. Read off the same field the room drafts from (boardOrder), so
 * the list, the projection and the night agree. His projected pick is his
 * place in the whole field, or null past the last pick.
 */
const northAmerican = (league) => !!league && !LEAGUE_COUNTRY[league];
export function centralScouting(player, { limit = 10, ...opts } = {}) {
  const order = boardOrder(player, opts);
  const at = order.findIndex(c => c.me);
  if (at < 0) return null;
  const goalie = player.pos === 'G';
  const na = northAmerican(player.league);
  const mine = order.filter(c => (c.pos === 'G') === goalie && (c.me || northAmerican(c.juniorLeague) === na));
  const last = opts.ownSeason || (player.seasonHistory || []).at(-1);
  const own = last && {
    gp: last.gp ?? last.games ?? 0, g: last.g ?? last.goals ?? 0, a: last.a ?? last.assists ?? 0, saves: last.saves, shots: last.shots
  };
  // His line for the year: games, goals, assists and points, or a goalie's
  // games and save percentage. Null before anyone has played a season.
  const lineOf = (s) => (s?.gp ? { gp: s.gp, g: s.g || 0, a: s.a || 0, pts: (s.g || 0) + (s.a || 0), sv: s.shots ? (s.saves / s.shots).toFixed(3).replace(/^0/, '') : null } : null);
  const row = (c, i) => ({
    id: c.key, worldId: c.worldId || null, line: lineOf(c.me ? own : c.season), rank: i + 1, me: !!c.me, name: c.name, nat: c.nat, pos: c.pos, shoots: shootsOf(c), flag: flagFor(c.nat),
    team: c.me ? player.team : c.juniorTeam, league: c.me ? player.league : c.juniorLeague
  });
  const myRank = mine.findIndex(c => c.me) + 1;
  const rows = mine.slice(0, limit).map(row);
  if (myRank > limit) rows.push(row(mine[myRank - 1], myRank - 1));
  const from = Math.max(0, Math.min(myRank - 3, mine.length - 5));
  // The stretch he is standing in: two above him, him, two below, clamped so
  // the top and the bottom of the list still show five.
  const near = mine.slice(from, from + 5).map((c, i) => row(c, from + i));
  // Read at the end of a season, before that June's picks are made.
  const thisYear = opts.ownSeason ? seasonYear(player) : null;
  return {
    family: familyLine(player, rows, { thisYear }), nearFamily: familyLine(player, near, { thisYear }),
    rows, myRank, total: mine.length, goalie,
    list: `${na ? 'North American' : 'International'} ${goalie ? 'goalies' : 'skaters'}`,
    ahead: myRank > 1 ? row(mine[myRank - 2], myRank - 2) : null,
    near,
    projectedPick: at + 1 <= SIM_ROUNDS * ROUND ? at + 1 : null
  };
}

export function runDraftNight(player, { combine = 0, year = 2026, classDone = false } = {}) {
  const leagueState = player.leagueState;
  const office = ensureFrontOffices(player.frontOffice, leagueState, year);
  // The order, the lottery and the deals recorded when the season ended (see
  // closeSeason), so this is the draft that season earned. A save from before
  // seasons were recorded projects it from club strength.
  const hist = player.leagueHistory;
  const recorded = hist?.seasons?.[hist.latest]?.NHL?.draft;
  const standard = recorded?.standard || draftOrder(leagueState, nhlTeams || []);
  const lottery = recorded ? { order: recorded.order, winners: recorded.lottery || [] } : runLottery(standard);
  const owners = pickOwners(lottery.order, standard, recorded?.traded || pickTrades(lottery.order, standard, office, leagueState));

  const { cands, avgGap } = draftField(player, { combine, classDone, noise: true });

  // THE PICKS.
  const picks = [];
  let nightOffice = office;
  let available = cands;
  let mine = null;
  for (const slot of owners) {
    const o = nightOffice[slot.team];
    let best = null;
    for (const c of available) {
      const t = taste(o, c, avgGap);
      const v = c.score + t.total + gaussianNoise() * TASTE_NOISE;
      if (!best || v > best.v) best = { c, v, t };
    }
    // Nobody is taken with the last pick for being the last name left. A
    // player no club wants by then goes undrafted, as most of a birth year
    // does, and the caller tells him so.
    if (!best) break;
    available = available.filter(c => c !== best.c);
    nightOffice = addToPool(nightOffice, slot.team, best.c.pos, slot.round);
    const row = {
      pick: slot.pick, round: slot.round, team: slot.team, from: slot.from,
      name: best.c.name, nat: best.c.nat, pos: best.c.pos,
      juniorTeam: best.c.juniorTeam, juniorLeague: best.c.juniorLeague,
      peerId: best.c.peerId || null, worldId: best.c.worldId || null, me: !!best.c.me
    };
    picks.push(row);
    if (best.c.me) mine = { ...row, parts: best.t.parts };
  }

  // AFTER THE LAST PICK.
  //
  // Every round is played now, so anyone in the class still on the board went
  // undrafted, as most of a birth year does.
  const late = [];

  // The class, with the night written onto it.
  const byPeer = new Map([...picks, ...late].filter(r => r.peerId).map(r => [r.peerId, r]));
  const nextPeers = classDone ? (player.peers || []) : (player.peers || []).map(p => {
    const r = byPeer.get(p.id);
    if (r) return { ...p, pick: r.pick, draftedBy: r.team };
    // In the class and not taken.
    return p.pick && !p.retired ? { ...p, pick: null, draftedBy: null } : p;
  });

  return {
    night: {
      year,
      standard,
      lottery: lottery.winners,
      // eslint-disable-next-line no-unused-vars
      picks: [...picks, ...late.filter(r => r.me)].map(({ parts, ...r }) => r),
      // All null when he went undrafted.
      myPick: mine ? mine.pick : null,
      myTeam: mine ? mine.team : null,
      myFrom: mine ? mine.from : null,
      gm: mine ? (office[mine.team]?.gm?.name || null) : null,
      reason: mine ? reasonFor(mine, office[mine.team], lottery.winners) : null,
      undrafted: !mine
    },
    peers: nextPeers,
    // The offices as the night found them, for a save that had none yet.
    office
  };
}

/**
 * Why the club that took him took him, in a sentence or two, for the draft
 * screen. Built from whatever moved him furthest up their list.
 */
function reasonFor(mine, office, winners) {
  const club = mine.team;
  const gm = office?.gm;
  const lines = [];
  const won = winners.find(w => w.teamId === club && w.to === mine.pick);
  if (won) lines.push({ kind: 'lottery', from: won.from });
  if (mine.from) lines.push({ kind: 'traded', from: mine.from });

  const parts = mine.parts;
  if (parts && gm) {
    const g = poolGroup(mine.pos);
    const best = Object.entries(parts)
      .filter(([k, v]) => k !== 'goalie' && v >= 0.5)
      .sort((a, b) => b[1] - a[1])[0];
    if (best) {
      const [k] = best;
      if (k === 'need') lines.push({ kind: 'need', group: GROUP_PLURAL[g] });
      if (k === 'likes') lines.push({ kind: 'likes', group: GROUP_PLURAL[g] });
      if (k === 'nation' && NATION_ADJ[gm.nation]) lines.push({ kind: 'nation', adj: NATION_ADJ[gm.nation] });
      if (k === 'route' && ROUTE_TEXT[gm.route]) lines.push({ kind: 'route', text: ROUTE_TEXT[gm.route] });
      if (k === 'risk') lines.push({ kind: gm.risk === 'upside' ? 'upside' : 'safe' });
    }
  }
  return { gm: gm?.name || null, lines };
}
