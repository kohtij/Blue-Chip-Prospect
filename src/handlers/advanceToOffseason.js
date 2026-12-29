import { formatMoney } from '../utils/gameHelpers';
import { salaryParts } from '../utils/bonuses';
import { celebrateTitle } from './summer/celebration';
import { privateLife } from './summer/privateLife';
import { bestFriend, doctorsVerdict, otherGoaltender, rehabilitation, cityTurns } from './summer/storylines';
import { buyout } from './summer/buyout';
import { frontOffices, promotionAndRelegation, clubsAndCoaches } from './summer/clubs';
import { veteranCrossroads } from './summer/crossroads';
import { chlImportDraft, importDraftAtHome } from './summer/importDraft';
import { turnTheYear } from './summer/newYear';
import { juniorPaths } from './summer/juniorPaths';
import { draftEntry, draftRights } from './summer/draft';
import { freeAgency } from './summer/freeAgency';
import { letters } from './summer/letters';
import { campIntroduction, trainingCamp } from './summer/camp';
import { clubOffer, ownersReport, summerBill } from './summer/staffing';
import { relatives } from './summer/relatives';

export function advanceToOffseason(ctx) {
  const { player, seasonRecap, setActiveEvent, setPlayer, setScreen, safeEuroLeagues, safeJuniorLeagues, setSeasonEvents } = ctx;

  // A real offseason runs as a sequence of events. Free agency OPENS it on
  // July 1 and training camp CLOSES it in September.
  // SUMMER is everything from the final whistle to September: the parade, the
  // draft, free agency, endorsements. CAMP always follows it, and camp is what
  // hands the player to the season, whatever happened to his contract.
  // Four beats, in calendar order. A title is celebrated on its own beat so it
  // can never pre-empt the business of the summer: a Cup winner whose contract
  // has expired gets the parade AND his free agency, not one instead of the
  // other.
  // The letter gets a beat of its own, separate from TRAINED (the beat that
  // hands out the training cards), so a year the coach offers an A still shows
  // the cards.
  const FRESH = 0, CELEBRATED = 1, SUMMER_DONE = 2, LETTER = 3, TRAINED = 4, CAMP_DONE = 5;

  // Carried on the player so it survives the round trip through the event
  // screen. The recap is snapshotted because the caller clears it as the new
  // year begins, so stages after the first can't read it off ctx.
  const off = player.offseason || {
    stage: FRESH,
    rating: seasonRecap?.rating || 5,
    wonTitle: seasonRecap?.titleWon === 1,
    wonMemCup: seasonRecap?.memCupStatus === 'won',
    standing: seasonRecap?.standings || null
  };
  const done = off.stage;

  // ONCE-A-SUMMER WORK, MARKED AS DONE.
  //
  // The stage only moves when a beat finishes, and several beats return early
  // to show an event and then come back in, still at the same stage. Work that
  // must happen once a summer (emptying the season's events, ageing the rooms,
  // the coaches' jobs, the staying-with-your-club bonus) is marked on the
  // offseason when it has run, and the mark travels with every stage change so
  // a later beat can't run it again.
  const marks = { ...(off.marks || {}) };
  const mark = (k) => {
    marks[k] = true;
    setPlayer(p => {
      const cur = p.offseason || off;
      return { ...p, offseason: { ...cur, marks: { ...(cur.marks || {}), [k]: true } } };
    });
  };
  const enterStage = (n) => setPlayer(p => ({
    ...p, offseason: { ...off, ...(p.offseason || {}), marks: { ...((p.offseason || off).marks || {}), ...marks }, stage: n }
  }));

  // Park the offseason on the player the moment the summer opens, before any
  // beat has run. Some beats leave for a screen of their own and come back
  // (the combine, the draft, free agency), and coming back has to find the
  // summer where it was rather than start a new one.
  if (!player.offseason) setPlayer(p => ({ ...p, offseason: off }));

  // Camp needs these as well as the summer does, so they live out here.
  let currentTeam = player.team;
  let currentLeague = player.league;
  let updatedContract = player.contract ? { ...player.contract } : null;
  let isCurrentlyAmateur = safeJuniorLeagues.includes(currentLeague) || currentLeague === 'NCAA';

  const opening = done === FRESH && !marks.opened;
  // Bought out this summer: he's a free agent and the market is the only thing
  // left to happen before he signs. The club that just cut him firing its
  // coach, or a talk about retiring, isn't his business any more.
  const boughtOut = !!player.offseason?.boughtOut;
  if (opening) {
    setSeasonEvents([]);
    // The review he's just left has told these.
    setPlayer(p => (p.bought ? { ...p, bought: null } : p));
  }

  // A season with the same club builds a little trust with the coach and the
  // room.
  if (opening && player.seasonHistory && player.seasonHistory.length > 0) {
      const lastSeason = player.seasonHistory[player.seasonHistory.length - 1];
      // If we finished last season on the exact same team we are starting this offseason with
      if (lastSeason.team === player.team) {
          setPlayer(p => ({
              ...p,
              relationships: {
                  ...p.relationships,
                  coach: Math.min(100, (p.relationships?.coach ?? 50) + 2),
                  teammates: Math.min(100, (p.relationships?.teammates ?? 50) + 3)
              }
          }));
      }
  }

  // JULY 1. A deal paid partly as signing bonuses pays next season's lump now,
  // before anything else can happen to it, which is the whole point of asking
  // for one: a buyout later this summer cannot take it back.
  if (opening && (player.contract?.years || 0) > 0 && (player.contract?.sbShare || 0) > 0) {
    const lump = salaryParts(player.contract).bonus;
    if (lump > 0) {
      setPlayer(p => ({ ...p, stats: {
        ...p.stats,
        earnings: (p.stats?.earnings || 0) + lump,
        careerEarnings: (p.stats?.careerEarnings || p.stats?.earnings || 0) + lump
      } }));
      setSeasonEvents(prev => [...prev, {
        title: 'SIGNING BONUS',
        feedback: `Next season's signing bonus landed on July 1: ${formatMoney(lump)}.`,
        effect: { money: lump }
      }]);
    }
  }

  if (opening) mark('opened');

  // THE BEATS, IN ORDER. Each lives in summer/ and is handed what it reads. It
  // hands back true, or what the beats after it need, to carry on. Nothing back
  // means it has stopped the summer to show something, and the summer comes back
  // in here once that is resolved.
  if (!celebrateTitle({
    CELEBRATED, ctx, done, enterStage, player, seasonRecap
  })) return;

  if (!doctorsVerdict({ player, setActiveEvent, setPlayer, setScreen })) return;

  if (!otherGoaltender({
    currentLeague, isCurrentlyAmateur, player, setActiveEvent, setPlayer,
    setScreen
  })) return;

  if (!rehabilitation({ player, setActiveEvent, setPlayer, setScreen })) return;

  const cityTurnsResult = cityTurns({
    mark, marks, player, setActiveEvent, setPlayer, setScreen, setSeasonEvents
  });
  if (!cityTurnsResult) return;
  const { barrenYears, isTheGuy } = cityTurnsResult;

  if (!buyout({
    done, mark, marks, player, setActiveEvent, setScreen, SUMMER_DONE
  })) return;

  if (!boughtOut && !bestFriend({ mark, marks, player, setActiveEvent, setPlayer, setScreen })) return;
  if (!boughtOut && !privateLife({ mark, marks, player, setActiveEvent, setScreen })) return;

  // The rest of the summer runs once. The aging curve, the ELC slide and the
  // contract application all sit inside this block, so coming back for camp can
  // never age the player twice or slide his contract twice.
  // The front offices as they stand this summer. Kept here as well as on the
  // player because an over-ager is drafted further down this same pass, before
  // setPlayer has landed.
  let officeNow = player.frontOffice;

  if (done < SUMMER_DONE) {

    ({ officeNow } = frontOffices({
      mark, marks, officeNow, player, setPlayer, setSeasonEvents
    }));

    if (!promotionAndRelegation({
      mark, marks, off, player, setActiveEvent, setPlayer, setScreen,
      setSeasonEvents
    })) return;

    if (!clubsAndCoaches({
      barrenYears, boughtOut, isTheGuy, mark, marks, player, setActiveEvent,
      setPlayer, setScreen, setSeasonEvents
    })) return;

    if (!relatives({ mark, marks, player, setActiveEvent, setPlayer, setScreen })) return;

    if (!veteranCrossroads({
      boughtOut, enterStage, player, setActiveEvent, setScreen, SUMMER_DONE
    })) return;

    const chlImportDraftResult = chlImportDraft({
      enterStage, player, safeEuroLeagues, setActiveEvent, setPlayer,
      setScreen, SUMMER_DONE
    });
    if (!chlImportDraftResult) return;
    const { importDraftEvent, isImportEligible } = chlImportDraftResult;

    // Once a summer. An agency's call before free agency stops the summer after
    // this and comes back in above it, and he aged a second time.
    if (!marks.yearTurned) {
      ({ currentLeague, currentTeam } = turnTheYear({
        currentLeague, currentTeam, player, setPlayer, setSeasonEvents,
        updatedContract
      }));
      mark('yearTurned');
    }

    if (!importDraftAtHome({
      currentLeague, enterStage, importDraftEvent, isImportEligible, player,
      safeEuroLeagues, setActiveEvent, setPlayer, setScreen, SUMMER_DONE
    })) return;

    const juniorPathsResult = juniorPaths({
      currentLeague, enterStage, isCurrentlyAmateur, player, safeJuniorLeagues,
      seasonRecap, setActiveEvent, setPlayer, setScreen, SUMMER_DONE
    });
    if (!juniorPathsResult) return;
    ({ isCurrentlyAmateur } = juniorPathsResult);

    const draftEntryResult = draftEntry({
      ctx, currentLeague, isCurrentlyAmateur, officeNow, player,
      safeEuroLeagues, setActiveEvent, setPlayer, setScreen
    });
    if (!draftEntryResult) return;
    const {
      amateurAgeOut, hasSignedDeal, isNcaaAgedOut, isUnsignedProspect,
      thisSummer
    } = draftEntryResult;

    if (!draftRights({
      amateurAgeOut, ctx, currentLeague, currentTeam, enterStage,
      hasSignedDeal, isCurrentlyAmateur, isNcaaAgedOut, isUnsignedProspect,
      player, safeEuroLeagues, setActiveEvent, setScreen, SUMMER_DONE,
      thisSummer
    })) return;

    if (!freeAgency({
      ctx, currentLeague, currentTeam, enterStage, isCurrentlyAmateur, mark, marks,
      isUnsignedProspect, player, safeJuniorLeagues, setActiveEvent, setPlayer,
      setScreen, SUMMER_DONE
    })) return;
  } // closes: if (done < SUMMER_DONE)

  // ==========================================================================
  // CAMP (September): the last thing before the season, for everybody,
  // including the player who signed somewhere new in July.
  // ==========================================================================
  // PRE-SEASON (late August): you pick your training before camp opens.
  //
  // The cards are dealt here, and the camp battle waits until you have picked
  // one, so the summer's work is done before the fight for a roster spot it
  // should help you win.
  // The new year may have just moved him up (see turnTheYear), and `player`
  // is still last season's until the next pass, so the letter and camp read
  // where he is now. Read stale, a junior A went to a 69 rated NHL rookie.
  const here = { ...player, team: currentTeam, league: currentLeague };
  if (!letters({
    done, enterStage, LETTER, player: here, setActiveEvent, setPlayer, setScreen
  })) return;

  // The season's fees and how he spends the summer, then the club he owns.
  if (!summerBill({ done, mark, marks, player, setActiveEvent, setPlayer, setScreen, TRAINED })) return;
  if (!ownersReport({ done, mark, marks, player, setActiveEvent, setPlayer, setScreen, TRAINED })) return;
  if (!clubOffer({ done, player, setActiveEvent, setPlayer, setScreen, TRAINED })) return;

  if (done < TRAINED) {
    enterStage(TRAINED);
    // A draft year, or joining a junior club or a college programme, hands out
    // the training card on its own screen before the summer has finished. That
    // sets trainingGiven, and this beat then steps aside rather than offering a
    // second card once the rest of the summer has played out.
    if (!off.trainingGiven) {
      // The live player: the summer plan may have just put him in a group.
      if (ctx.generateTraining) ctx.generateTraining(player.pos, ctx.player || player);
      setScreen('preseason');
      return;
    }
  }

  if (!campIntroduction({
    CAMP_DONE, currentTeam, done, mark, marks, player: here, setActiveEvent,
    setPlayer, setScreen
  })) return;

  if (!trainingCamp({
    CAMP_DONE, ctx, currentTeam, done, enterStage, isCurrentlyAmateur, off,
    player: here, setPlayer, updatedContract
  })) return;

  // Camp is done, and the training was chosen before it, so the offseason is
  // over and the season can start. The chosen card has already been applied to
  // the player, so no training effect is passed here. The season reads the
  // live player, so it starts from everything the summer did.
  setPlayer(p => ({ ...p, offseason: null }));
  if (ctx.handleTrain) ctx.handleTrain(null);
  else setScreen('preseason');
} // Closes the entire advanceToOffseason function