// How much a live-play moment is worth, and how hard it should be.
//
// This is the one place that decides both, so a shootout in the Stanley Cup
// Final and a shootout in a meaningless February game are not the same event.
//
//   rewardMulti - scales the fan status, rating and money a result is worth
//   difficulty  - 0 routine, 1 as hard as the game gets

const STAKES = {
  // Camp and the preseason. Low pressure, small reward.
  camp:      { label: 'TRAINING CAMP',      rewardMulti: 0.6, difficulty: 0.10 },
  preseason: { label: 'PRESEASON',          rewardMulti: 0.6, difficulty: 0.10 },

  // An ordinary moment inside a season.
  season:    { label: 'REGULAR SEASON',     rewardMulti: 0.8, difficulty: 0.20 },

  // Junior and club finals.
  memcup:    { label: 'MEMORIAL CUP',       rewardMulti: 1.8, difficulty: 0.65 },
  finals:    { label: 'STANLEY CUP FINAL',  rewardMulti: 3.5, difficulty: 0.95 },

  // International. The round matters far more than the tournament: a group game
  // and a gold medal game are nothing alike.
  wjc:       { label: 'WORLD JUNIORS',      rewardMulti: 1.1, difficulty: 0.35 },
  olympics:  { label: 'WINTER OLYMPICS',    rewardMulti: 1.4, difficulty: 0.45 },
  worlds:    { label: 'WORLD CHAMPIONSHIP', rewardMulti: 1.2, difficulty: 0.40 },
};

// Knockout rounds escalate on top of whichever tournament is being played.
// The keys match the stake names the tournament simulation produces, so a round
// is read straight off the player with no translation table in between.
const ROUNDS = {
  QUARTERFINAL: { suffix: 'QUARTER-FINAL',     rewardMulti: 1.7, difficulty: 0.60 },
  SEMIFINAL:    { suffix: 'SEMI-FINAL',        rewardMulti: 2.3, difficulty: 0.75 },
  BRONZE:       { suffix: 'BRONZE MEDAL GAME', rewardMulti: 2.6, difficulty: 0.80 },
  GOLD:         { suffix: 'GOLD MEDAL GAME',   rewardMulti: 3.5, difficulty: 0.95 },
  // Not glamorous, but losing it costs a nation its place in the division.
  SURVIVAL:     { suffix: 'RELEGATION GAME',   rewardMulti: 1.6, difficulty: 0.70 },
  PROMOTION:    { suffix: 'PROMOTION FINAL',   rewardMulti: 1.6, difficulty: 0.65 },
  CONSOLATION:  { suffix: 'PLACEMENT GAME',    rewardMulti: 1.0, difficulty: 0.45 },
};

const DEFAULT = { label: 'LIVE PLAY', rewardMulti: 1.0, difficulty: 0.30 };

// How much a tournament is worth in its own right. Olympic gold is the biggest
// thing in the sport; a World Juniors medal is won by teenagers and carries less.
export const PRESTIGE = { wjc: 0.7, worlds: 1.0, olympics: 1.35 };


// Who you are up against. Nations run from tier 1 (Canada, the United States)
// down to tier 4, and a quarter-final against Canada should not play like one
// against Latvia. Clubs pass no tier and are unaffected.
function opponentShift(tier) {
  if (!tier) return { reward: 1, difficulty: 0 };
  const t = Math.max(1, Math.min(4, tier));
  return { reward: 1 + (3 - t) * 0.08, difficulty: (3 - t) * 0.05 };
}

const INTL = ['wjc', 'olympics', 'worlds'];

export function getStakes(context, round = null, oppTier = null) {
  const base = STAKES[context] || DEFAULT;
  // The round and the opponent live on the player and are not cleared the moment
  // a tournament ends, so a career that won gold in December would otherwise
  // still be playing gold-medal difficulty in a February road game. Only an
  // international context is allowed to read them.
  const isIntl = INTL.includes(context);
  const step = isIntl && round ? ROUNDS[round] : null;
  const opp = opponentShift(isIntl ? oppTier : null);

  // The round sets the floor; a tournament already worth more keeps its value.
  const rewardMulti = step ? Math.max(base.rewardMulti, step.rewardMulti) : base.rewardMulti;
  const difficulty = step ? Math.max(base.difficulty, step.difficulty) : base.difficulty;

  return {
    key: step ? `${context || 'default'}:${round}` : (context || 'default'),
    label: step ? step.suffix : base.label,
    rewardMulti: Math.round(rewardMulti * opp.reward * 100) / 100,
    difficulty: Math.max(0, Math.min(1, difficulty + opp.difficulty))
  };
}

// Difficulty is applied to each game's own timings, not to the player's ratings.
//
// The first version of this dulled every rating by up to ten points before handing
// the player to the game. That was a blunt instrument, and it broke things: the
// games compute their windows from raw ratings with formulas that were never
// bounded, so feeding them a lower number than the designer ever tested could push
// a timing window to zero or past it. The deflection game's window was already
// negative at 50 physicality in a final, meaning no input could win it, and dulling
// ratings only pushed more players into that hole. A game should get the player's
// real ratings and a separate difficulty, and decide for itself what to tighten,
// with a floor it can never cross.
//
// easy is the value at difficulty 0, hard the value at difficulty 1.
export function lerpDifficulty(easy, hard, difficulty = 0) {
  const d = Math.max(0, Math.min(1, difficulty || 0));
  return easy + (hard - easy) * d;
}

// The shortest reaction window the game is ever allowed to give you. A simple
// visual reaction takes a person about 250ms, so anything under this comes down
// to luck rather than skill.
export const MIN_REACTION_MS = 320;

// Scales a reward payout. Relationship changes are left alone: a coach does not
// think twice as much of you because the game was a final.
export function applyStakesToReward(payout, rewardMulti = 1) {
  if (!payout || rewardMulti === 1) return payout;
  const scale = (v) => (typeof v === 'number' ? Math.round(v * rewardMulti) : v);
  return {
    ...payout,
    fanStatus: scale(payout.fanStatus),
    money: scale(payout.money),
    ovr: payout.ovr
  };
}
// WHAT THIS GAME IS FOR.
//
// The regular-season moment comes in the last week, when the table is all but
// set, so the table says what the game means: first place, a playoff spot,
// home ice, or a run out of it that can still ruin someone else's. The other
// side is often the rival, and otherwise a club from the same race. `pool` is
// the league's clubs and `rival` the club's rival, both from data/teams, passed
// in so this file stays free of it. div is his place in his own division, in a
// league that has them: first place is the division's there, and the club he's
// racing for it is in it. The recap prints the same table, so nothing here says
// a thing the table won't. Null where a table means something else (the NCAA
// picks its tournament by index), or with nothing to read.
export function seasonMoment({ league, team, standings, spots, pool = [], rival = null, div = null }) {
  if (!league || !team || !standings || league === 'NCAA') return null;
  const place = div ? div.place : standings;
  const racing = place <= 3;
  const mine = pool.find(t => t.id === team)?.div;
  const others = pool.filter(t => t.id !== team && (!div || !racing || t.div === mine)).map(t => t.id);
  if (!others.length) return null;
  const opp = rival && others.includes(rival) && Math.random() < 0.4
    ? rival
    : others[Math.floor(Math.random() * others.length)];
  const top = spots || 16;
  const inside = standings <= top;
  const kind = place === 1 ? 'first'
    : inside && racing ? 'chase'
      : inside && standings >= top - 1 ? 'spot'
        : inside ? 'home'
          : standings <= top + 2 ? 'hopes' : 'spoiler';
  return { opp, kind, label: MOMENT_LABEL[kind], race: div && racing ? `first in the ${div.name} Division` : 'first place' };
}

const MOMENT_LABEL = {
  first: 'FIRST PLACE ON THE LINE', chase: 'CHASING FIRST PLACE', spot: 'A PLAYOFF SPOT ON THE LINE',
  home: 'HOME ICE ON THE LINE', hopes: 'PLAYOFF HOPES ON THE LINE', spoiler: 'PLAYING SPOILER'
};

// One sentence, with the other club's name in it: opp as it's said mid
// sentence and Opp at the start of one, since only some clubs take a "the".
export function momentLine(kind, opp, Opp, race = 'first place') {
  return {
    first: `Last week of the regular season, and ${opp} are two points behind you for ${race}. Beat them and they can't catch you.`,
    chase: `Last week of the regular season, two points behind ${opp} for ${race}. A win puts you level.`,
    spot: `Last week of the regular season, and you're holding one of the last playoff spots. ${Opp} are a point behind you and want it.`,
    home: `Last week of the regular season. ${Opp} are right behind you, and the winner starts the playoffs at home.`,
    hopes: `Last week of the regular season, two points out of the last playoff spot. ${Opp} are the team holding it.`,
    spoiler: `Last week of the regular season, and you're out of it. ${Opp} aren't. Beat them and their playoff hopes go with yours.`
  }[kind];
}
