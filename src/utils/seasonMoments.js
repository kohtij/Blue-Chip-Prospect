// MOMENTS INSIDE A SEASON.
//
// The nine-game trial, the All-Star Game, and a grudge against a club.
import { isElc } from './season';
import { chlLeagues, nhlAndAhl } from '../data/teams';
import { gamesInLeague } from './careerStats';

// has a junior club to go back to, so a European or college prospect goes to
// the AHL instead and never sees this.
export const isNineGameCandidate = (p) => {
  if (!p || p.league !== 'NHL') return false;
  // Goalies are never given the look (see the camp placement): nine starts
  // would take a backup half the season.
  if (p.pos === 'G') return false;
  if ((p.age ?? 99) > 19) return false;
  if (!isElc(p.contract)) return false;
  const hasJuniorRights = !!p.chlRights
    || (p.seasonHistory || []).some(s => chlLeagues.includes(s.league));
  if (!hasJuniorRights) return false;
  // The nine-game look happens once in a career, not once a season. The flag
  // settles it; any NHL games at all on the record are the fallback for a
  // career that started before the flag existed, since the only way to have
  // them this young is to have had the look.
  if (p.nineGameUsed) return false;
  return !(p.seasonHistory || []).some(s => gamesInLeague(s, 'NHL') > 0);
};

// The club's read on those nine games. This is a judgement call, not a formula
// with a cut-off: two identical nine-game lines can genuinely go different ways,
// so it returns the probability the club keeps him and rolls it once. Production
// carries it, the rating says whether he is NHL calibre yet, and a high pick buys
// rope a late one does not. Ice time is deliberately left out: a nine-game look
// is roughly fourth-line minutes for everybody, so it separates nobody.
export const nineGameVerdict = (p, seg, isTop10Pick = false) => {
  const pts = (seg?.g || 0) + (seg?.a || 0);
  const isG = p?.pos === 'G';
  const svp = (seg?.shots || 0) > 0 ? seg.saves / seg.shots : 0.880;

  // Most nineteen-year-olds go back, as they do in the real thing.
  let chance = isG ? 0.24 + ((svp - 0.900) * 10) : 0.10 + (pts * 0.14);
  chance += ((p?.ovr || 60) - 70) * 0.028;
  if (isTop10Pick) chance += 0.25;
  chance = Math.min(0.95, Math.max(0.02, chance));

  return {
    stays: Math.random() < chance,
    chance: Math.round(chance * 100),
    pts,
    svp: isG ? svp : null
  };
};

// --- THE ALL-STAR GAME ------------------------------------------------------
// Two different things share this name. The First and Second All-Star Teams
// are post-season awards, voted once the year is scored, and those live
// elsewhere. The All-Star GAME is an exhibition in late January, picked on how
// the first half has actually gone and on how many people want to watch you,
// so fan status counts towards it.
// There is no All-Star Game in an Olympic year, so the caller gates on that.
export const madeAllStarGame = (p, seg) => {
  if (!seg || !nhlAndAhl.includes(seg.league)) return false;
  const gp = seg.games || 0;
  if (gp < 15) return false; // too little of a half season to be judged on

  let chance;
  if (p?.pos === 'G') {
    const svp = (seg.shots || 0) > 0 ? seg.saves / seg.shots : 0.880;
    chance = (svp - 0.908) * 16;
  } else {
    const ppg = ((seg.g || 0) + (seg.a || 0)) / Math.max(1, gp);
    chance = (ppg - 0.78) * 1.9;
  }

  chance += ((p?.ovr || 60) - 84) * 0.05;
  chance += Math.min(0.12, (p?.fanStatus || 0) / 5000); // the fan vote
  return Math.random() < Math.min(0.90, Math.max(0, chance));
};


/**
 *
 * WHY A CLUB IS PERSONAL.
 *
 * The club that traded him away, or the club that drafted him and that he's
 * no longer with. Beating either is a different night from beating anyone
 * else. Returns 'traded', 'drafted' or null, for the club in this league.
 *
 * Trades are kept on tradedAwayBy, and each season filed since knows the club
 * that traded him away that year (tradedFrom).
 *
 */
export function grudgeAgainst(player, teamId, league = player?.league) {
  if (!player || !teamId || teamId === player.team) return null;
  // Only the two records written at the moment of a trade count. Older saves
  // can carry a tradedTo written onto the wrong year (the one before the
  // trade), so the club they name is whoever he played for the season before,
  // and they're not read for this.
  const traded = (player.tradedAwayBy || []).some(t => t.team === teamId && (t.league || 'NHL') === league)
    || (player.seasonHistory || []).some(s => s.tradedFrom === teamId && (s.tradedFromLeague || s.league || league) === league);
  if (traded) return 'traded';
  if (league === 'NHL' && player.draftTeam === teamId && player.rights !== teamId) return 'drafted';
  return null;
}
