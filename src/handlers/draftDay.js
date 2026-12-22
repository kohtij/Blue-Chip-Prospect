// DRAFT DAY.
//
// The night itself: the room runs its draft, he finds out where he went, and
// the club that took him is written onto the career.
//
// It is handed what it reads from App (`app` in App.jsx) and returns the
// handler itself.
import { fanGain } from '../utils/gameHelpers';
import { nhlTeams } from '../data/teams';
import { centralScouting, runDraftNight } from '../utils/draftNight';
import { seasonYear } from '../utils/season';
import { recordNight } from '../utils/world';

// LOSS OF VALUE. A draft-year policy pays when an injury that season cost him
// draft position against where the scouts had him when he took it out:
// $500k a round, up to the $2M it covers.
const lossOfValue = (p, round) => {
  const c = p.cover;
  if (c?.kind !== 'draft') return 0;
  const hurt = (p.injuryHistory || []).some(i => i.season === (p.stats?.seasonsPlayed || 0) - 1 && (i.games || 0) >= 20);
  const lost = round - (c.projRound || 8);
  return hurt && lost > 0 ? Math.min(c.amount || 2000000, lost * 500000) : 0;
};
const paid = (p, amount) => (amount ? { stats: { ...p.stats, earnings: (p.stats?.earnings || 0) + amount } } : {});

// rawCombine is the combine's own -4..+8 score, not a bucketed OVR nudge.
// overridePlayer drafts a player other than the live one; nothing does that
// at the moment, since the over-ager path sets its penalty first.
export const handleDraftDay = ({
  playerRef, setPlayer, setScreen, setSeasonRecap, unlockAchievement
}) => (rawCombine = 0, overridePlayer = null) => {
  const player = playerRef.current; // the live player, see setPlayer
  const who = overridePlayer || player;
  // The combine belongs on the board. Carrying it on the player puts it
  // where the room can see it, and the last board of his draft year is
  // redrawn with it before the pick is made, so "the final board had you
  // third" is the board he was actually taken off.
  const scouted = { ...who, combineRaw: rawCombine };
  // A class already drafted in an earlier year (he was passed over and is
  // back as an over-ager) has no board left to redraw: they have their
  // picks. classDraftYear is the year his class went, which is what
  // "your draft class" means from then on.
  const classDone = !!who.classDraftYear;
  const finalBoard = classDone ? null : centralScouting(scouted, { combine: rawCombine });

  // The room decides. The lottery, the picks that have changed hands and
  // every club's own list, built from its prospect pool and its general
  // manager's habits. See utils/draftNight.js.
  const draftYear = seasonYear(who);
  const result = runDraftNight(scouted, { combine: rawCombine, year: draftYear, classDone });
  const overallPick = result.night.myPick;
  recordNight(who, result.night.picks);

  // PASSED OVER. Seven rounds and no club called his name. He hears it here,
  // on the draft screen, and he is eligible again next summer while his age
  // allows it.
  if (!overallPick) {
    const insured = lossOfValue(who, 8);
    setPlayer(p => ({
      ...p,
      ...paid(p, insured),
      preDraft: null,
      peers: result.peers,
      frontOffice: p.frontOffice && Object.keys(p.frontOffice).length ? p.frontOffice : result.office,
      classDraftYear: p.classDraftYear || draftYear,
      passedOver: [...(p.passedOver || []), draftYear],
      combineRaw: rawCombine,
      scoutRank: finalBoard?.myRank ?? p.scoutRank
    }));
    setSeasonRecap(r => ({ ...r, draftPick: null, draftRound: null, draftedBy: null, undrafted: true, draftYear, projectedPick: finalBoard?.projectedPick ?? null, scoutList: finalBoard?.list ?? null, juniorTeam: who.team, juniorLeague: who.league, insurancePaid: insured }));
    setScreen('draft');
    return;
  }
  const round = Math.ceil(overallPick / 32);
  const draftedBy = (nhlTeams || []).find(t => t.id === result.night.myTeam) || null;

  // Going early is a bigger story than going late.
  const fanBoost = overallPick === 1 ? 25 : overallPick <= 10 ? 20 : overallPick <= 32 ? 15 : overallPick <= 96 ? 8 : 5;

  const insured = lossOfValue(who, round);
  setPlayer(p => ({
    ...p,
    ...paid(p, insured),
    preDraft: null,
    rights: draftedBy?.id,
    draftTeam: draftedBy?.id || null,
    peers: result.peers,
    frontOffice: p.frontOffice && Object.keys(p.frontOffice).length ? p.frontOffice : result.office,
    draftNight: result.night,
    draftLeague: p.league,
    draftPick: overallPick,
    draftRound: round,
    draftYear,
    // How long the club has to sign him. See rightsExpiryYear.
    draftAge: who.age,
    rightsUntil: draftYear + (who.age <= 18 ? 4 : 3),
    classDraftYear: p.classDraftYear || draftYear,
    combineRaw: rawCombine,
    scoutRank: finalBoard?.myRank ?? p.scoutRank,
    fanStatus: fanGain(p.fanStatus || 0, fanBoost)
  }));

  if (overallPick === 1) unlockAchievement('first_overall');
  if (overallPick <= 32) unlockAchievement('first_round_pick');
  // Nothing here for the NCAA: the National Champion achievement is awarded
  // where the title is won.

  setSeasonRecap(r => ({ ...r, draftPick: overallPick, draftRound: round, draftedBy: draftedBy, undrafted: false, draftYear, classDone, projectedPick: finalBoard?.projectedPick ?? null, scoutList: finalBoard?.list ?? null, juniorTeam: who.team, juniorLeague: who.league, insurancePaid: insured }));
  setScreen('draft');
};
