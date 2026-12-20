// What NHL clubs think of you on draft day.
//
// A continuous scouting score. Everything a scout would actually look at
// contributes, nothing is a cliff, and two careers that differ slightly are
// drafted slightly apart.
//
// The slot itself comes from the draft class: see projectDraftPick. What lives
// here is the scouting file, which is what the combine screen shows him.

import { boardOrder } from './draftNight';
import { D_WEIGHT, defensiveHalf, isDefence, NHLE_STAR, nhleOf, POS_PACE } from './production';
import { careerAwardList } from './awardList';

export const PICKS_PER_ROUND = 32;
export const DRAFT_ROUNDS = 7;
export const LAST_PICK = PICKS_PER_ROUND * DRAFT_ROUNDS; // 224

const clamp01 = (v) => Math.max(0, Math.min(1, v));

// How much each part of the file can be worth. They total roughly 100 before the
// combine and the scouts' own uncertainty are added.
const MAX_ABILITY    = 52; // raw ability, the spine of any ranking
const MAX_PRODUCTION = 20; // what you did on the ice, per game rather than in total
const MAX_VOLUME     = 6;  // durability and a body of work to judge
const MAX_HONOURS    = 12; // trophies, titles and international medals

// The combine is four events worth -1 to +2 each, so a raw score of -4 to +8.
// It carries real weight, around a round and a half of movement for a mid-
// range prospect, without being able to turn a fourth-liner into a first-
// overall pick: the curve below is steep at the top, so the closer you already
// are to the top of the board, the less any single week in June can move you.
const COMBINE_BEST = 16;
const COMBINE_WORST = -8;
const COMBINE_MAX_RAW = 8;
const COMBINE_MIN_RAW = -4;

// Scouting is not precise. Two clubs rank the same player differently.
const SCOUT_NOISE = 5;

// THE FILE AND THE BOARD NOW AGREE.
//
// This read one pooled bucket of junior stats with no league attached to it.
// App.jsx tips the OHL, the WHL, the QMJHL, the USHL, Sweden's J20, Finland's
// U20, the NCAA, the SHL and Liiga into the same pile, and the bar below was a
// flat 1.5 points a game whatever was in it. So a prospect who spent two years
// in the SHL, where half a point a game is a strong eighteen-year-old season,
// scored almost nothing on the one line of his file that is about what he did
// on the ice, while the board that actually drafts him gave him full credit.
// He could read that he was the best centre in his class and that his
// production was a third of what it should be, in the same week.
//
// It walks his season history instead, translating each year through the same
// NHL equivalency the board uses and weighting by games. The pooled bucket is
// still the fallback for a career that has no history to walk.
const ELITE_NHLE = NHLE_STAR;

// Points per game a scout would call a top prospect's season, by position.
// Only the fallback now, for a prospect with no season history to walk.
const ELITE_PPG = { C: 1.5, LW: 1.5, RW: 1.5, LD: 1.0, RD: 1.0 };

function juniorNhlePerGame(player) {
  const hist = (player.seasonHistory || []).filter(h => (h.gp ?? h.games ?? 0) > 0 && h.league && h.league !== 'NHL');
  if (!hist.length) return null;
  let nhlePts = 0, games = 0;
  for (const h of hist) {
    const gp = h.gp ?? h.games ?? 0;
    const pts = h.pts != null ? h.pts : (h.goals || 0) + (h.assists || 0);
    nhlePts += pts * nhleOf(h.league);
    games += gp;
  }
  return games > 0 ? nhlePts / games : null;
}

function productionScore(player) {
  const s = player.stats?.chl || {};
  const games = s.games || 0;
  if (games < 5) return 0;

  if (player.pos === 'G') {
    // A goalie is judged on save percentage, not points.
    const shots = s.shots || 0;
    if (shots < 100) return 0;
    const savePct = (s.saves || 0) / shots;
    return clamp01((savePct - 0.880) / 0.060) * MAX_PRODUCTION;
  }

  const nhle = juniorNhlePerGame(player);
  const ppg = ((s.goals || 0) + (s.assists || 0)) / games;
  const elite = ELITE_PPG[player.pos] || 1.3;

  if (isDefence(player.pos)) {
    // The scouting file says the same thing the board does.
    //
    // A defenceman is scouted on defence too: the goal difference he was on
    // the ice for and the minutes he was trusted with, banked every junior
    // season, count alongside his points. Weighted as rateSeason weights the
    // two halves of his year, so the file, the board and the season grade
    // cannot tell him three different stories.
    const toi = (s.toiGames || 0) > 0 ? s.toiGames / games : null;
    const off = nhle != null
      ? clamp01(nhle / (ELITE_NHLE * POS_PACE.star))
      : clamp01(ppg / elite);
    const def = clamp01((defensiveHalf((s.plusMinus || 0) / games, toi) + 1) / 2);
    const w = D_WEIGHT.off + D_WEIGHT.def;
    return ((off * D_WEIGHT.off + def * D_WEIGHT.def) / w) * MAX_PRODUCTION;
  }

  return clamp01(nhle != null ? nhle / ELITE_NHLE : ppg / elite) * MAX_PRODUCTION;
}

function honoursScore(player) {
  const history = player.seasonHistory || [];
  // Once each: a junior title sits in both lists. See careerAwardList.
  const awards = careerAwardList(player);

  let pts = 0;
  for (const a of awards) {
    if (/Memorial Cup|National Championship|Championship/i.test(a)) pts += 4;
    else if (/Gold/i.test(a)) pts += 4;
    else if (/Silver|Bronze/i.test(a)) pts += 2;
    else pts += 2; // a league or individual trophy
  }
  // Winning your league counts even when it was not recorded as a named award.
  pts += history.filter(s => s.titleWon).length * 3;

  return Math.min(MAX_HONOURS, pts);
}

export function combineScore(raw = 0) {
  if (raw >= 0) return (Math.min(raw, COMBINE_MAX_RAW) / COMBINE_MAX_RAW) * COMBINE_BEST;
  return (Math.max(raw, COMBINE_MIN_RAW) / Math.abs(COMBINE_MIN_RAW)) * Math.abs(COMBINE_WORST);
}

/**
 * The full scouting file. `rawCombine` is the combine's own -4..+8 score.
 * Pass applyNoise false for a deterministic read. The UI uses that to show a
 * projection before the draft happens.
 */
export function computeScoutingScore(player, rawCombine = 0, applyNoise = true) {
  const ability = clamp01(((player.ovr || 50) - 46) / 32) * MAX_ABILITY;
  const production = productionScore(player);
  const games = player.stats?.chl?.games || 0;
  const volume = clamp01(games / 120) * MAX_VOLUME;
  const honours = honoursScore(player);
  const combine = combineScore(rawCombine);

  const noise = applyNoise ? (Math.random() * 2 - 1) * SCOUT_NOISE : 0;

  const total = ability + production + volume + honours + combine + noise;

  return {
    score: total,
    parts: { ability, production, volume, honours, combine, noise }
  };
}

/**
 * Where that score puts you on the board.
 *
 * The curve is steep at the top because the top of a draft is crowded: the gap
 * between the best prospect in the world and the tenth best is small in talent
 * and large in draft position, while the gap between the 150th and the 180th is
 * the reverse.
 */
export function projectDraftPick(player, rawCombine = 0, applyNoise = true) {
  // The class is the draft.
  //
  // This curve and the scouting board the player reads every winter were two
  // unrelated calculations of the same thing, and they did not agree: the best
  // centre in a draft class, first of eleven on his own board, came off it
  // fortieth, and the combine fed this and never touched the board. So a
  // player watched himself rise all winter and then slide on the night for no
  // reason anyone had given him.
  //
  // It is settled against the whole draft field now: the classmates, the
  // prospects around them and him, scored the way the room scores them.
  // Everything that used to feed this curve feeds that score, the combine
  // included.
  // The same field and the same order the scouting board and draft night
  // use (see draftNight), so the projection here is his place in it. Past
  // the last pick reads as an eighth round, which is undrafted.
  const order = (player?.peers || []).some(p => p.pick)
    ? boardOrder(player, { combine: rawCombine, noise: applyNoise, classDone: !!player?.classDraftYear })
    : [];
  const at = order.findIndex(c => c.me);
  if (at >= 0) {
    const pick = at + 1;
    return {
      pick,
      round: pick > LAST_PICK ? DRAFT_ROUNDS + 1 : Math.ceil(pick / PICKS_PER_ROUND),
      score: order[at].score,
      ahead: order.slice(0, at).filter(c => c.peerId).length,
      parts: computeScoutingScore(player, rawCombine, false).parts
    };
  }

  // No class to be drafted against, which happens only to a save written
  // before the draft class existed. The old absolute curve still covers it.
  const { score, parts } = computeScoutingScore(player, rawCombine, applyNoise);
  const t = clamp01(score / 100);
  let pick = Math.round(1 + (LAST_PICK - 1) * Math.pow(1 - t, 2.2));
  pick -= (player.draftBonus || 0);
  pick = Math.max(1, Math.min(LAST_PICK, pick));
  const round = Math.min(DRAFT_ROUNDS, Math.ceil(pick / PICKS_PER_ROUND));

  return { pick, round, score, parts };
}