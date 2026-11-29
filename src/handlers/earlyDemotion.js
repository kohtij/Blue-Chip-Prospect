// THE CUT AFTER CAMP.
//
// Whether the club keeps him when camp breaks, sends him to the AHL or sends
// him back to junior.
//
// It is handed what it reads from App (`app` in App.jsx) and returns the
// handler itself.
import { chlLeagues, echlTeams, nhlTeams } from '../data/teams';
import { gamesInLeague, isNineGameCandidate, onNhlContract } from '../utils/gameHelpers';
import { isElc } from '../utils/season';
import { makesNhlRoster, parentOf } from '../utils/rosterMoves';
import { waiverExempt } from '../utils/waivers';

// Takes the player as he leaves camp, so the cut is made on the camp he has
// just had and not on the one before it.
export const checkEarlyDemotion = ({ playerRef, seasonRecap }) => (who = playerRef.current) => {
  const player = who;
  // Holding out, so he isn't at camp to be cut from it.
  if (player.holdout) return null;
  const isUnder20 = player.age < 20;
  const isTop10Pick = seasonRecap?.draftPick <= 10;
  
  const chlSeason = [...(player.seasonHistory || [])].reverse().find(s => chlLeagues.includes(s.league));
  const hasCHLHistory = !!chlSeason;
  
  const played10NhlGames = (player.seasonHistory || []).some(s => gamesInLeague(s, 'NHL') >= 10);
  const isNonELC = !isElc(player.contract) && (player.contract?.salary || 0) !== 0;
  const juniorsEligible = isUnder20 && !played10NhlGames && !isNonELC;

  const lastSeason = player.seasonHistory?.[player.seasonHistory.length - 1];
  const wonRecentTitle = lastSeason?.titleWon === true || (lastSeason?.awards || []).some(a => a.includes('Cup') || a.includes('Championship'));

  // CAMP DECIDES WHERE HE STARTS, AND IT'S THE ONLY THING THAT DOES.
  //
  // Camp makes the call both ways, up to the NHL or down to the AHL, on one
  // rule: whether he's good enough for an NHL job at his age and with his
  // record, which is nhlBar. Nothing re-rolls his placement during the
  // season (see utils/rosterMoves.js). A young player usually needs a year
  // or two in the AHL first, as in real life.
  if (player.league === 'AHL') {
    const parent = parentOf(player.team);
    // Only an NHL contract can be promoted. An AHL deal is with the AHL club.
    if (parent && onNhlContract(player) && makesNhlRoster(player)) return { team: parent.id, lg: 'NHL', reason: 'PROMOTION' };
  }
  if (wonRecentTitle) return null;
  const needsAHLDevelopment = player.league === 'NHL' && !makesNhlRoster(player);
  
  const echlDemoteThresh = player.pos === 'G' ? 65 : 59;
  if (player.league === 'AHL' && player.ovr < echlDemoteThresh && Math.random() < 0.70) {
      const pool = echlTeams || [];
      const echlTeamId = pool.length > 0 ? pool[Math.floor(Math.random() * pool.length)].id : 'UNK';
      return { team: echlTeamId, lg: 'ECHL', reason: 'ECHL_REASSIGNMENT' };
  }

  if (player.league === 'NHL' && needsAHLDevelopment) {
    
    // 🛡️ VETERAN & LEGEND PROTECTIONS 🛡️
    
    // 1. NMC Protection: A player with a No-Movement Clause legally cannot be waived.
    if (player.contract?.nmc) return null;
    
    // 2. Franchise Legend Protection: High fan status keeps you on the NHL roster. You will ride the bench in the NHL out of respect.
    if (player.fanStatus >= 600) return null;
    
    // 3. Veteran Contract Grace: Teams rarely waive high-earning vets just for dropping a few OVR points below the threshold.
    if (player.age >= 32 && (player.contract?.salary || 0) >= 2000000 && player.ovr >= (player.pos === 'G' ? 71 : 64) - 4) return null;

    // A prospect who still has a junior club to go back to gets his nine
    // games first if he hasn't had them, and the club decides on what it saw.
    // If he has, camp decides: the NHL or back to junior. Never the AHL, which
    // a CHL player can't join before he's twenty.
    if (juniorsEligible && hasCHLHistory) {
      if (isNineGameCandidate(player)) return null;
      if (isTop10Pick && isUnder20 && Math.random() < 0.5) return null;
      return { team: chlSeason.team, lg: chlSeason.league, reason: 'JUNIOR_ASSIGNMENT' };
    }
    if (isTop10Pick && isUnder20) return null;
    else {
       const parentNhlTeam = nhlTeams.find(t => t.id === player.team);
       const ahlTeamId = parentNhlTeam ? parentNhlTeam.ahlId : 'UNK';

       // WAIVER EXEMPTION. See utils/waivers.js. Only pro seasons count, so
       // a player in the first year of his entry-level deal can't be put on
       // waivers.
       if (waiverExempt(player)) {
           return { team: ahlTeamId, lg: 'AHL', reason: 'DEVELOPMENT' };
       }

       // A one-way contract resists the demotion.
       // It pays full NHL money in the AHL, so the club eats the whole cap hit
       // to bury him and usually finds another way. A two-way deal costs them
       // very little, and that is why clubs sign them.
       const cRole = player.contract?.role || '';
       const isTwoWay = cRole.includes('Two-Way') || cRole.includes('AHL Start') || cRole.includes('Pro Roster');
       const capHitM = (player.contract?.salary || 0) / 1000000;
       if (!isTwoWay && capHitM >= 1.5 && Math.random() < 0.6) return null;

       // CLAIMED OFF WAIVERS
       // A useful player on a cheap deal is gone before the window closes; an
       // expensive one who has fallen off clears easily. Value, not a coin flip.
       const worthM = Math.max(0.8, (player.ovr - 68) * 0.45);
       const bargain = worthM - capHitM;
       const claimChance = Math.min(0.85, Math.max(0.03, 0.12 + (bargain * 0.18)));

       if (Math.random() < claimChance) {
           const pool = (nhlTeams || []).filter(t => t.id !== player.team);
           return { team: pool[Math.floor(Math.random() * pool.length)].id, lg: 'NHL', reason: 'CLAIMED' };
       }
       // He is not exempt, so he went on the wire whatever the reason for
       // sending him down. Calling it development skipped the waivers.
       return { team: ahlTeamId, lg: 'AHL', reason: 'WAIVERS' };
    }
  }
  return null;
};
