// THE YEAR TURNS OVER.
//
// Buffs wear off, a player on an NHL contract reports to NHL camp, an
// entry-level deal slides, and age starts to take its share.
import { ATTR_FLOOR, applyOvrDelta, fanGain, gamesInLeague, onNhlContract, ovrGainFactor, recomputeOvr } from '../../utils/gameHelpers';
import { legacySummer, owns } from '../../utils/legacyBuys';
import { clubPerksHere, lastingGain } from '../../utils/clubPerks';
import { chlLeagues, nhlFarmLeagues, nhlTeams } from '../../data/teams';
import { isElc, seasonYear } from '../../utils/season';

export function turnTheYear({
  currentLeague, currentTeam, player, setPlayer, setSeasonEvents,
  updatedContract
}) {


  // Always report to NHL Training Camp if you are on an NHL contract.
  // In the minors that means the parent of the club he plays for, which is
  // the one holding his contract, not necessarily the club that drafted him.
  // An AHL deal signed with the AHL club is not an NHL contract at all, and
  // its holder goes to the AHL club's camp. See onNhlContract.
  const minors = nhlFarmLeagues.includes(currentLeague);
  if (minors && onNhlContract({ ...player, league: currentLeague })) {
      const parent = (nhlTeams || []).find(t => t.ahlId === currentTeam || t.echlId === currentTeam);
      const club = parent?.id || player.rights;
      if (club) {
          currentTeam = club;
          currentLeague = 'NHL';
      }
  } else if (!minors && [...chlLeagues, 'USHL', 'NCAA', 'SHL', 'LIIGA'].includes(currentLeague) && (player.contract?.salary || 0) >= 500000 && player.rights) {
      currentTeam = player.rights;
      currentLeague = 'NHL';
  }

  // 1. ELC SLIDE RULE
  // The real rule: an entry-level deal slides a year when the player was 18
  // or 19 that season and played fewer than ten NHL games, wherever he
  // played the rest. We restore the year that simulateSeason decremented.
  const lastSeason = (player.seasonHistory || []).slice(-1)[0];
  const onElc = isElc(updatedContract);
  const slides = onElc && player.age <= 20 && gamesInLeague(lastSeason, 'NHL') < 10;

  if (updatedContract && slides) {
      updatedContract.years = Math.min(3, updatedContract.years + 1);
  }

  // 2. AGING CURVE DECLINE
  let declineSkt = 0;
  let declinePhy = 0;

  if (player.age >= 32) {
      declineSkt = Math.random() > 0.4 ? 1 : 2; // 1-2 point drop to skating
      declinePhy = Math.random() > 0.6 ? 1 : 0; // 0-1 point drop to physicality

      // Decline accelerates harshly in the late 30s!
      if (player.age >= 35) {
          declineSkt += 1;
          declinePhy += 1;
      }

      // His own training centre: he loses half as much.
      if (owns(player, 'centre')) { declineSkt = Math.floor(declineSkt / 2); declinePhy = Math.floor(declinePhy / 2); }

      if (declineSkt > 0 || declinePhy > 0) {
          // Calculate the actual OVR drop for the UI pills
          const tempPlayer = {
              ...player,
              skating: Math.max(ATTR_FLOOR, (player.skating ?? 50) - declineSkt),
              physicality: Math.max(ATTR_FLOOR, (player.physicality ?? 50) - declinePhy)
          };
          const newOvr = recomputeOvr(tempPlayer);
          const ovrDiff = newOvr - player.ovr;

          const declineMsg = `You aren't as quick as you used to be. Your body couldn't handle training as hard over the summer, and you felt it in the first week of camp.`;

          // The rating drop and the raw stat drops go on the event's effect.
          setSeasonEvents(prev => [...prev, {
              feedback: declineMsg,
              effect: { ovr: ovrDiff, fanStatus: 0, money: 0, skating: -declineSkt, physicality: -declinePhy }
          }]);
      }
  }

  // What he built with his own money, a year on: the rink's following, and
  // the kids from the rink and the academy he hears about (utils/legacyBuys).
  const built = player.built ? legacySummer(player, seasonYear(player)) : null;
  if (built?.lines.length) {
      setSeasonEvents(prev => [...prev, ...built.lines.map(feedback => ({ feedback, effect: { ovr: 0, fanStatus: 0, money: 0 } }))]);
  }

  // Apply team changes, contract updates, AND physical decline
  setPlayer(p => {
      // A floor of 30 here lifted a stat already under 30 back up to it.
      const nextSkt = Math.max(ATTR_FLOOR, (p.skating ?? 50) - declineSkt);
      const nextPhy = Math.max(ATTR_FLOOR, (p.physicality ?? 50) - declinePhy);

      const updatedPlayer = {
          ...p,
          team: currentTeam,
          league: currentLeague,
          contract: updatedContract || p.contract,
          skating: nextSkt,
          physicality: nextPhy,
          // A letter belongs to the room that gave it: a junior A stays in junior.
          ...(currentTeam !== p.team || currentLeague !== p.league ? { isCaptain: false, isAlternate: false } : {}),
          ...(built ? { fanStatus: fanGain(p.fanStatus || 0, built.fans), legacy: built.legacy } : {})
      };

      // If the player aged out and lost stats, force an immediate OVR recalculation
      if (declineSkt > 0 || declinePhy > 0) {
          updatedPlayer.ovr = recomputeOvr(updatedPlayer);
      }

      // What his club promised when he signed keeps paying while he's still
      // there: a development perk adds its share every summer (see
      // utils/clubPerks). Read against the club he played for, before camp
      // moves him to a parent club.
      const perks = clubPerksHere(p);
      if (perks?.dev) {
          const factor = ovrGainFactor(updatedPlayer.ovr);
          const grown = applyOvrDelta(updatedPlayer, lastingGain(updatedPlayer.ovr, perks.dev) / factor);
          return { ...grown, ovr: recomputeOvr(grown) };
      }

      return updatedPlayer;
  });
  return { currentLeague, currentTeam };
}
