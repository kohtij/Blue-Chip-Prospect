// THE PLAYOFF CARDS.
//
// The deck a series is played with, and the score of a single game.
import { shuffleArray } from './luck';

// Exact odds of taking a series from a nine card grid holding `wins` win cards,
// when you need `needed` of them before `needed` losses. Picks are blind, so this
// is just the race between the nth win and the nth loss in a shuffled deck.
function seriesOdds(wins, needed) {
  const memo = new Map();
  const walk = (w, l, nw, nl) => {
    if (nw <= 0) return 1;
    if (nl <= 0) return 0;
    const total = w + l;
    if (total <= 0) return 0;
    const key = `${w},${l},${nw},${nl}`;
    if (memo.has(key)) return memo.get(key);
    const v = (w / total) * walk(w - 1, l, nw - 1, nl)
            + (l / total) * walk(w, l - 1, nw, nl - 1);
    memo.set(key, v);
    return v;
  };
  return walk(wins, 9 - wins, needed, needed);
}

export function generatePlayoffDeck(standings, playoffSpots, round, gamesPerMatchup = 7) {
  const seedStrength = Math.max(0, Math.min(1, 1 - (standings - 1) / Math.max(1, playoffSpots - 1)));

  // Single elimination is still one game, but the player picks a square out
  // of a 4x4 grid rather than being handed one predetermined result. Only
  // the clicked square ever decides the game, since one win ends it, so
  // each of the sixteen gets its own independent roll at the game's win
  // chance.
  if (gamesPerMatchup === 1) {
    const tighten = Math.max(0, round - 1) * 0.03;
    const chance = Math.max(0.30, Math.min(0.80, 0.40 + (seedStrength * 0.35) - tighten));
    return Array.from({ length: 16 }, () => {
      const isWin = Math.random() < chance;
      return { isWin, ...singleGameScore(isWin) };
    });
  }

  // A series is always a three by three grid of nine cards, and it always
  // holds at least the wins the format asks for: four in a best-of-seven,
  // three in a best-of-five, two in a best-of-three. Without that floor the
  // series could not be won at all.
  //
  // Seeding buys cards above that floor. A nine card grid is coarse, though. A
  // best-of-seven has only two possible shapes, four wins or five, worth 28%
  // and 73%, with nothing in between, so handing the extra card to every top-
  // half seed would make the top eight identical and the bottom eight
  // identical, with a cliff down the middle. Instead the seed sets a target
  // win rate and the extra card is given with whatever probability hits that
  // target on average, giving a smooth ladder from first to last out of a grid
  // that cannot express one.
  const winsNeeded = Math.ceil(gamesPerMatchup / 2);
  const tighten = Math.max(0, round - 1) * 0.015;
  const target = Math.max(0.28, Math.min(0.70, 0.30 + (seedStrength * 0.38) - tighten));

  // The compositions available, weakest first, with the odds each one gives.
  const options = [];
  for (let w = winsNeeded; w <= 9 - winsNeeded; w++) options.push({ w, p: seriesOdds(w, winsNeeded) });

  let winCards = options[0].w;
  const top = options[options.length - 1];
  if (target >= top.p) {
    winCards = top.w;
  } else {
    for (let i = 0; i < options.length - 1; i++) {
      const lo = options[i], hi = options[i + 1];
      if (target <= lo.p) { winCards = lo.w; break; }
      if (target < hi.p) {
        // Split between the two shapes that bracket the target so the average
        // lands on it exactly.
        const share = (target - lo.p) / (hi.p - lo.p);
        winCards = Math.random() < share ? hi.w : lo.w;
        break;
      }
    }
  }

  const cards = [];
  for (let i = 0; i < winCards; i++) cards.push({ isWin: true });
  for (let i = 0; i < 9 - winCards; i++) cards.push({ isWin: false });
  return shuffleArray(cards);
}
// --- THE NINE-GAME RULE -----------------------------------------------------
// A drafted 18 or 19 year old on an entry-level contract can play nine NHL games
// before game ten burns the first year of that deal. Clubs use those nine games
// as a look: produce and you stay, and the year is gone; struggle and you are
// returned to junior with the contract intact. It only applies to a player who
// A plausible hockey scoreline for a one-off game whose winner is already known.
//
// The playoff engine decides matches as win or lose and never produces a score,
// which is fine for a best-of-seven shown as 4-2 in games. Single elimination
// has no games column to show, so a round reads as "1-0" in series wins, which
// means nothing to anybody. This invents the result on the scoreboard instead.
//
// Weighted towards the margins hockey actually produces: most elimination games
// are one-goal affairs, blowouts are rare, and a one-goal game is sometimes
// settled in overtime.
export function singleGameScore(isWin) {
  const r = Math.random();
  const margin = r < 0.46 ? 1 : r < 0.76 ? 2 : r < 0.92 ? 3 : 4;
  // The loser's total. A 1-0 shutout happens; a 6-5 does not happen often.
  const conceded = Math.min(5, Math.floor(Math.random() * (margin === 1 ? 5 : 4)));
  const winner = conceded + margin;
  // Only a one-goal game can have been decided in overtime.
  const ot = margin === 1 && Math.random() < 0.30;
  return isWin
    ? { score1: winner, score2: conceded, ot }
    : { score1: conceded, score2: winner, ot };
}
