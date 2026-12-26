// SIGNING A CONTRACT.
//
// Taking an offer, negotiating one, going to arbitration, or holding out.
//
// Each one is handed what it reads from App (`app` in App.jsx) and returns
// the handler itself.
import { clubPerksFrom } from '../utils/clubPerks';
import { SB_SHARE, salaryParts, veteranBonuses } from '../utils/bonuses';
import {
  applyOvrDelta, fanGain, formatMoney3, recomputeOvr, withTeamArticle
} from '../utils/gameHelpers';
import { careerAwardList } from '../utils/awardList';
import { clubMatchesOfferSheet, offerSheetCompLong } from '../utils/contracts';
import { getFullTeamName } from '../utils/appHelpers';
import { getPrimaryRival, nhlFarmLeagues, nhlTeams } from '../data/teams';
import { leagueMinimumFor, seasonYear } from '../utils/season';
import { withClub } from '../utils/clubs';

export const signContract = ({
  advanceToOffseason, pendingSeasonResult, playerRef, runPostSeasonFlow,
  seasonRecap, setPlayer, setPlayoffs, setSeasonEvents, setSeasonRecap,
  signContract, unlockAchievement
}) => (o) => {
  const player = playerRef.current; // the live player, see setPlayer
  // AN OFFER SHEET GOES TO THE CLUB THAT HOLDS HIS RIGHTS.
  //
  // His club has the right to match it. Match, and he stays with them on
  // exactly the sheet's terms; decline, and he goes, and they take draft
  // picks for him.
  if (o.type === 'OFFER SHEET' && !o.matchDecided) {
    const parent = nhlFarmLeagues.includes(player.league)
      ? (nhlTeams || []).find(t => t.ahlId === player.team || t.echlId === player.team) : null;
    const holder = parent ? parent.id : player.team;
    const holderName = withTeamArticle(getFullTeamName(holder, 'NHL'), 'NHL', true);
    const fair = o.market?.anchor || Math.round(o.salary / 1.3);
    if (holder && holder !== o.team && clubMatchesOfferSheet(o.salary, fair, player.ovr)) {
      setSeasonEvents(prev => [...prev, {
        feedback: `${holderName} matched the offer sheet. You stay with them on the same terms: ${o.years} years at ${formatMoney3(o.salary)}.`,
        effect: { fanStatus: 0, ovr: 0, money: 0 }
      }]);
      signContract({ ...o, team: holder, league: 'NHL', type: 'MATCHED OFFER SHEET', fanHit: 10, matchDecided: true });
      return;
    }
    setSeasonEvents(prev => [...prev, {
      feedback: `${holderName} declined to match the offer sheet and take ${offerSheetCompLong(o.salary, seasonYear(player))} as compensation.`,
      effect: { fanStatus: 0, ovr: 0, money: 0 }
    }]);
    signContract({ ...o, matchDecided: true });
    return;
  }

  const rivalObj = getPrimaryRival(player.team, player.league);
  if (rivalObj && (rivalObj.id === o.team || rivalObj.name === o.team)) unlockAchievement('betrayal');
  // Coming back: he played for the club that drafted him, left, and signs with
  // it again. Signing his first deal with the club holding his rights is
  // nothing of the sort.
  const playedForDrafters = (player.seasonHistory || []).some(s => s.team === o.team && s.league === 'NHL');
  if (player.draftTeam === o.team && player.team !== o.team && playedForDrafters) {
     unlockAchievement('return_home');
     setSeasonEvents(prev => [...prev, { feedback: `You're back with ${withTeamArticle(getFullTeamName(o.team, o.league), o.league)}, the team that drafted you.`, effect: { fanStatus: 50, ovr: 0, money: 0 } }]);
  }
  if (o.type === 'FREE AGENCY' && player.age >= 35) unlockAchievement('vet_contract');

  // The signed player is built here, not inside the setPlayer updater. React
  // does not promise to run an updater synchronously, so a value assigned
  // inside one can still be undefined on the next line, and the summer would
  // carry on with the player as he was before he signed.
  const p = player;
  const isNewTeam = p.team !== o.team;
  let newRelationships;
  if (isNewTeam) {
     let baseTrust = 50; let mediaTrust = 50;
     if ((p.fanStatus || 0) >= 800) { baseTrust = 75; mediaTrust = 80; }
     else if ((p.fanStatus || 0) >= 400) { baseTrust = 60; mediaTrust = 65; }
     newRelationships = { coach: baseTrust, teammates: baseTrust, media: mediaTrust };
  } else {
     newRelationships = { coach: Math.min(100, (p.relationships?.coach ?? 50) + 10), teammates: Math.min(100, (p.relationships?.teammates ?? 50) + 10), media: Math.min(100, (p.relationships?.media ?? 50) + 5) };
  }
  const newTeams = withClub(p.teamsPlayedFor, o.team, o.league || 'NHL');

  // What the perks and flaws on the card were actually worth. Without this
  // they are only decoration: the screen would promise elite coaching and
  // warn about a crowded depth chart, and signing would ignore both.
  // The perks' rating points are no longer paid here: they last as long as he
  // plays for this club (see utils/clubPerks). The flaws still land once.
  const bonus = o.perkTotals || { ovr: 0, fanStatus: 0, money: 0 };
  const flawOvr = (o.flaws || []).reduce((n, f) => n + Math.min(0, f.ovr || 0), 0);
  const withPerks = applyOvrDelta(p, flawOvr);

  // A deal paid partly as signing bonuses pays the first of them today. The
  // rest land on each July 1 the deal still runs, and the season's cheques
  // pay what is left. See utils/bonuses.js.
  const nhlDeal = (o.league || 'NHL') === 'NHL';
  const sbShare = nhlDeal && o.sbShare ? o.sbShare : 0;
  const firstLump = salaryParts({ salary: o.salary, sbShare }).bonus;
  // Performance bonuses are only legal on a one-year deal at 35 or over, so
  // a deal that has grown a second year in talks loses them.
  const perfBonuses = nhlDeal && o.bonuses?.length && o.years === 1 && (p.age || 0) >= 35 ? o.bonuses : null;

  const updatedPlayer = {
    ...withPerks, team: o.team, league: o.league || 'NHL',
    // A letter belongs to the room that gave it, so a new club starts him
    // without one.
    ...(isNewTeam ? { isCaptain: false, isAlternate: false } : {}),
    fanStatus: fanGain(p.fanStatus || 0, (o.fanHit || 0) + (bonus.fanStatus || 0)),
    // isScholarship marks this as eligibility rather than a signed pro deal.
    // Without it a scholarship is indistinguishable from a contract once it
    // is in the player object, and everything downstream that asks "is he
    // signed?" gets the wrong answer. See hasProContract in gameHelpers.
    teamsPlayedFor: newTeams,
    // What this club promised him, for as long as he's there. A new deal
    // replaces the old promises, even at the same club.
    clubPerks: clubPerksFrom(o),
    contract: {
      salary: o.salary, years: o.years, role: o.role, nmc: o.nmc, ntc: !o.nmc && !!o.ntc,
      // Whether an NHL club holds this deal, or only the club he signed with.
      // See onNhlContract.
      nhl: nhlDeal,
      ...(sbShare ? { sbShare } : {}),
      ...(perfBonuses ? { bonuses: perfBonuses } : {}),
      ...(o.elc ? { elc: true } : {}),
      isScholarship: o.type === 'SCHOLARSHIP' || (o.league || '') === 'NCAA',
      // The season the deal starts in. See midSeasonTermination.
      startSeason: (p.stats?.seasonsPlayed || 0) + 1
    },
    ...(nhlDeal ? { signedNhl: true } : {}),
    relationships: newRelationships,
    stats: {
      ...p.stats,
      earnings: (p.stats?.earnings || 0) + (bonus.money || 0) + firstLump,
      careerEarnings: (p.stats?.careerEarnings || p.stats?.earnings || 0) + (bonus.money || 0) + firstLump
    },
    // How he got here, so the first camp can say so. A July signing walks
    // into a room he's never seen; a draftee or a trade doesn't arrive the
    // same way. See "A new room" in advanceToOffseason.
    ...(isNewTeam ? { arrivedVia: { how: o.type === 'TRADE' ? 'traded' : 'signed', team: o.team, season: p.stats?.seasonsPlayed || 0 } } : {}),
    isCaptain: isNewTeam ? false : p.isCaptain,
    isAlternate: isNewTeam ? false : p.isAlternate,
    // Signing ends the summer the rights lapsed in, so the club that let him
    // walk is eligible to be interested in him again next time.
    rightsLapsedBy: null,
    // alternateGiven stops one club asking twice. A new club has not asked at
    // all, so the flag is cleared on a move, and a player who turned a letter
    // down once, or wore one and was traded, can be offered another.
    storylines: isNewTeam
      ? { ...(withPerks.storylines || {}), alternateGiven: false }
      : withPerks.storylines
  };

  // The signing gets a page of its own (screens/ArrivalScreen), before whatever comes next.
  updatedPlayer.justSigned = { salary: o.salary, years: o.years, matched: o.type === 'MATCHED OFFER SHEET', traded: o.type === 'TRADE', isNew: isNewTeam };
  const fullyUpdatedPlayer = { ...updatedPlayer, ovr: recomputeOvr(updatedPlayer) };
  setPlayer(fullyUpdatedPlayer);

  if (o.type === 'TRADE') {
      const resToUse = pendingSeasonResult || { recap: seasonRecap };
      const newMadePlayoffs = o.standing ? o.standing <= 16 : false;
      const newStandings = o.standing || 16;

      if (resToUse && resToUse.recap) {
          setSeasonRecap({
              ...resToUse.recap,
              madePlayoffs: newMadePlayoffs,
              standings: newStandings
          });
      }
      if (resToUse) {
          // Read off the signed player, so the dashboard has a whole player
          // during the handoff.
          runPostSeasonFlow(fullyUpdatedPlayer.age, fullyUpdatedPlayer.ovr, o.league || 'NHL', o.team, newMadePlayoffs, seasonYear(fullyUpdatedPlayer), newStandings);
          return; 
      }
  }

  // Signing OPENS the player's year, it does not start the season: he still has
  // training camp to get through. Re-entering the offseason runs camp, and camp
  // is what routes to preseason.
  setPlayoffs({ bracket: [], activeRoundIndex: 0, overallStatus: 'playing' });
  advanceToOffseason(fullyUpdatedPlayer);
};

export const handleArbitration = ({ playerRef, setArbState, setScreen }) => (offer) => {
  const player = playerRef.current; // the live player, see setPlayer
  // The hearing starts from the same market the offers were priced on, so the
  // arbitrator opens near the figure the clubs were offering.
  const anchor = offer?.market?.anchor;
  let baseline;
  // Season trophies live on the history, not on stats.awards, so a Hart is
  // read from the full award list.
  const careerAwards = careerAwardList(player);
  // Nobody is awarded less than the league minimum for the season he'd play,
  // and the club can't table less either. The baseline started from the old
  // $900K minimum, so a 70-rated player's hearing could end near $775K.
  const minimum = leagueMinimumFor(seasonYear(player) + 1);
  const isSuperstar = player.ovr >= 88 || careerAwards.some(a => ['Hart', 'Vezina', 'Norris', 'Art Ross', 'Rocket'].some(aw => a.includes(aw)));

  if (player.ovr >= 85 || isSuperstar) baseline = 7500000 + ((player.ovr - 85) * 1000000);
  else if (player.ovr >= 80) baseline = 4500000 + ((player.ovr - 80) * 600000);
  else if (player.ovr >= 75) baseline = 2000000 + ((player.ovr - 75) * 500000);
  else baseline = minimum + 150000 + ((player.ovr - 70) * 100000);

  if (isSuperstar) baseline = Math.max(baseline, 10500000);
  if (anchor > 0) baseline = anchor;
  baseline = Math.min(13500000, baseline); 

  const teamOffer = Math.max(minimum, Math.round((baseline * 0.70) / 25000) * 25000);
  const playerAsk = Math.max(teamOffer + 100000, Math.round((baseline * 1.35) / 25000) * 25000);
  const startingRuling = Math.max(teamOffer, Math.round(baseline / 25000) * 25000);

  setArbState({ teamOffer, playerAsk, currentRuling: startingRuling, rounds: 3, offerData: offer, log: ["The arbitrator calls the hearing to order."] });
  setScreen('arbitration_minigame');
};

export const startNegotiation = ({ setNegotiation, setScreen }) => (offer) => {
  // Nothing to negotiate on an entry-level deal: the CBA sets its terms.
  if (offer?.elc) return;
  setNegotiation({ originalOffer: offer, currentSalary: offer.salary, currentYears: offer.years || 1, ntc: !!offer.ntc, nmc: !!offer.nmc, sb: !!offer.sbShare, gpBonus: !!offer.bonuses?.length, gmPatience: 100, rounds: 0, maxRounds: 5, history: [], status: 'playing', msg: "He slides the offer across the desk and waits to hear what you want." });
  setScreen('negotiation');
};

export const finishNegotiation = ({
  negotiation, setFreeAgencyOffers, setScreen, signContract
}) => (signNow) => {
  const updatedOffer = { ...negotiation.originalOffer, salary: negotiation.currentSalary, years: negotiation.currentYears, ntc: !!negotiation.ntc && !negotiation.nmc, nmc: !!negotiation.nmc,
    sbShare: negotiation.sb ? SB_SHARE : 0,
    bonuses: negotiation.gpBonus && negotiation.currentYears === 1 ? veteranBonuses() : undefined,
    negotiated: true };
  if (signNow) signContract(updatedOffer);
  else { setFreeAgencyOffers(prev => prev.map(o => (o.team === updatedOffer.team && o.type === updatedOffer.type) ? updatedOffer : o)); setScreen('transfer'); }
};

// AN RFA HOLDING OUT.
//
// He turns down his own club's last offer and signs nothing. The club still
// holds his rights, so he can't play anywhere else: he skips camp, trains on
// his own, and waits for the GM to call back (see holdoutCall in
// handleTrain). Not signed by December 1 and the season is gone.
//
// The contract on file stays his old one, for one more "year", paid at
// nothing. The salary has to stay on it: next summer's qualifying offer is
// worked out from it. Signing replaces the whole thing.
export const startHoldout = ({
  advanceToOffseason, negotiation, playerRef, setPlayer, setPlayoffs
}) => () => {
  const player = playerRef.current; // the live player, see setPlayer
  const n = negotiation;
  const o = n?.originalOffer;
  if (!o) return;
  const lg = o.league || 'NHL';
  const p = player;
  const held = {
    ...p,
    team: o.team, league: lg,
    contract: { salary: p.contract?.salary || 0, years: 1, role: 'Holdout', nhl: true, holdout: true, splitYear: { paid: 0, share: 0 } },
    holdout: {
      team: o.team, league: lg, calls: 0,
      last: { salary: n.currentSalary, years: n.currentYears, role: o.role, ntc: !!n.ntc && !n.nmc, nmc: !!n.nmc }
    },
    fanStatus: fanGain(p.fanStatus || 0, -10),
    relationships: {
      ...(p.relationships || {}),
      coach: Math.max(0, (p.relationships?.coach ?? 50) - 10),
      media: Math.max(0, (p.relationships?.media ?? 50) - 5)
    }
  };
  setPlayer(held);
  setPlayoffs({ bracket: [], activeRoundIndex: 0, overallStatus: 'playing' });
  advanceToOffseason(held);
};
