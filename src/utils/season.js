// THE CALENDAR, AND THE NHL MONEY THE CBA FIXES.
//
// The year and the minimum and entry-level salaries are worked out here, once,
// and everything reads them from here, so every part of the game prices off
// the same year and the same CBA figures.

// A career opens in the 2026-27 season, and a season is named by the year it
// starts in.
export const FIRST_SEASON = 2026;

/** The season he's in, or the summer after it, by the year it starts. */
export const seasonYear = (player) => FIRST_SEASON + (player?.stats?.seasonsPlayed || 0);

// The league minimum under the 2025 CBA, by season. It reaches $1M in 2029-30
// and stays there.
const MINIMUM_BY_SEASON = { 2026: 850000, 2027: 900000, 2028: 950000 };
export const MINIMUM_FROM_2029 = 1000000;

/** The NHL league minimum salary in a given season. */
export const leagueMinimumFor = (year) => MINIMUM_BY_SEASON[year] ?? (year < FIRST_SEASON ? MINIMUM_BY_SEASON[FIRST_SEASON] : MINIMUM_FROM_2029);

// The salary cap's upper limit by season, as the league and the players'
// association set it through 2027-28, and four per cent a year after that.
// The floor is set at about 74 per cent of it.
const CAP_BY_SEASON = { 2025: 95500000, 2026: 104000000, 2027: 113500000 };
const CAP_GROWTH = 0.04;

/** The salary cap in a given season. */
export const capFor = (year) => {
  const y = year || FIRST_SEASON;
  if (CAP_BY_SEASON[y]) return CAP_BY_SEASON[y];
  if (y < 2025) return CAP_BY_SEASON[2025];
  return Math.round(CAP_BY_SEASON[2027] * Math.pow(1 + CAP_GROWTH, y - 2027) / 100000) * 100000;
};

/** The salary floor in a given season. */
export const capFloorFor = (year) => Math.round(capFor(year) * 0.74 / 100000) * 100000;

/**
 * What an entry-level contract pays. The 2025 CBA caps it at $1M for the 2026
 * draft and at the league minimum plus $175K after that. Every ELC in the game
 * is signed at the cap.
 */
export const elcSalaryFor = (year) => (year <= FIRST_SEASON ? 1000000 : leagueMinimumFor(year) + 175000);

// A contract says itself whether it's an ELC. Older saves can only be told
// apart by the $925K figure, so that is still recognised.
const OLD_ELC_SALARY = 925000;

/** Whether a contract is an entry-level deal. */
export const isElc = (contract) => !!contract?.elc || contract?.salary === OLD_ELC_SALARY;
