import { capFanStatus, elcYears, fanGain, recomputeOvr, applyOvrDelta, withLuck, withTeamArticle } from '../utils/gameHelpers';
import { clubMatchesOfferSheet, offerSheetCompLong } from '../utils/contracts';
import { getFullTeamName, getRole } from '../utils/appHelpers';
import { getOpponentPool, isAmateurLeague, JUNIOR_PARENT_LEAGUE, LEAGUE_CONFIG, tradeMarketOf, nhlFarmLeagues } from '../data/teams';
import { elcBonuses, salaryParts, veteranBonuses } from '../utils/bonuses';
import { elcSalaryFor, leagueMinimumFor, seasonYear } from '../utils/season';
import { clubKey, withClub } from '../utils/clubs';
import { hire, joinSummerGroup } from '../utils/staff';
import { buyClub, ownerPush, PLANS, sellClub } from '../utils/juniorClub';
import { brotherJoins, helpBrother } from './summer/relatives';
import { lifeAfter } from './summer/privateLife';
import { moveMan, worldMan } from '../utils/world';


// WHO TRADED HIM. Kept so the club can be told apart from any other on the
// nights he plays them (see grudgeAgainst). A player in the minors on an NHL
// deal was traded by the parent club, which holds his rights.
const tradedAway = (player, toTeam) => {
  const list = player.tradedAwayBy || [];
  const fromNhlParent = nhlFarmLeagues.includes(player.league) && player.rights;
  const from = fromNhlParent ? player.rights : player.team;
  if (!from || from === toTeam) return list;
  return [...list, { team: from, league: fromNhlParent ? 'NHL' : player.league, season: player.stats?.seasonsPlayed || 0 }];
};

export function handleEventChoice(ctx, choice) {
  const { 
    player, setPlayer, setSeasonEvents, setScreen, 
    activeEvent, minigameContext, proceedToNextScreen,
    unlockAchievement, triggerMinigame, generateTraining, setActiveEvent 
  } = ctx;

  if (!activeEvent) return;

  let outcomeEffect;
  let outcomeFeedback;
  let rolledSuccess = false;

  // A choice that starts a minigame is decided by the game, not by a roll, so
  // the outcome of a battle isn't shown before he's fought it.
  const playsGame = /MINIGAME|INTL_RISKY/.test(choice.action || '');

  if (playsGame) {
    outcomeEffect = {};
    outcomeFeedback = null;
  } else if (choice.isRisky) {
    // The player's hidden luck tilts the odds a little (see withLuck).
    const success = Math.random() < withLuck(choice.successChance || 0.5, player);
    rolledSuccess = success;
    outcomeEffect = success ? choice.successEffect : choice.failEffect;
    outcomeFeedback = success ? choice.successFeedback : choice.failFeedback;
    if (success && activeEvent?.title?.includes('RIVALRY NIGHT')) unlockAchievement('rival_slayer');
  } else {
    outcomeEffect = choice.effect;
    outcomeFeedback = choice.feedback;
  }

  // His best friend traded away in the cap fight: he leaves the room, so he
  // isn't on the player's line next season.
  if (choice.action === 'TRADE_FRIEND') {
    const key = clubKey(choice.actionData?.team, choice.actionData?.lg);
    const friend = (player.rooms?.[key]?.men || []).find(m => m.id === player.duoId);
    if (friend && worldMan(player, friend.worldId, friend.name)?.now) moveMan(player, friend.worldId);
    setPlayer(p => {
      const room = p.rooms?.[key];
      if (!room) return { ...p, duoId: null };
      return { ...p, duoId: null, rooms: { ...p.rooms, [key]: { ...room, men: (room.men || []).filter(m => m.id !== p.duoId) } } };
    });
  }

  if (choice.action === 'FORCE_RETIRE') {
    // A disability policy's payout is the one thing it carries. See doctorsVerdict.
    const payout = choice.effect?.money || 0;
    if (payout) setPlayer(p => ({ ...p, stats: { ...p.stats, earnings: (p.stats?.earnings || 0) + payout } }));
    setScreen('retirement');
    return; 
  }

  // The event's own title travels with the outcome, so the recap says which of
  // the season's events a line like "You kept your dignity." belongs to.
  if (!playsGame) setSeasonEvents(prev => [...prev, {
    title: activeEvent?.title || null,
    feedback: outcomeFeedback,
    effect: outcomeEffect || {},
    // The money chips the choice screen adds (Money, If it works, If it
    // fails) only preview the effect. The recap shows the money from the
    // effect itself, so they're dropped here or it would show twice.
    ...(() => {
      const keep = (list) => (list || []).filter(c => !['Money', 'If it works', 'If it fails'].includes(c?.name));
      return { perks: keep(choice.perks), flaws: keep(choice.flaws) };
    })()
  }]);
  
  let updated = { ...player };
  // A risky choice can carry an action that only happens if it comes off: the
  // captaincy vote makes him captain when he wins it, not whatever happens.
  const actionStr = (rolledSuccess && choice.successAction) || choice.action || ''; 
  
  // What it does to his life at home (summer/privateLife).
  const life = choice.isRisky && !rolledSuccess ? choice.failLife : choice.life;
  if (life) updated.life = lifeAfter(player, life);

  if (actionStr === 'HELP_BROTHER') updated = helpBrother(updated);
  else if (actionStr === 'BROTHER_JOINS') updated = brotherJoins(updated);
  else if (actionStr === 'SIGN_EXTENSION') {
    if (choice.actionData) {
      updated.contract = {
        salary: choice.actionData.salary,
        years: choice.actionData.years + 1, // +1 because the current year is still running
        role: choice.actionData.role,
        nmc: true, // Mid-season extensions for core players usually carry an NMC
        startSeason: (player.stats?.seasonsPlayed || 0) + 1,
        ...(typeof player.contract?.nhl === 'boolean' ? { nhl: player.contract.nhl } : {})
      };
    }
  } else if (actionStr === 'INJURY_RETURN') {
    // Rushing back moves the injury itself: a good return takes about a third
    // off the time out, a bad one adds half again and leaves it lingering into
    // next year. The games come off the rest of the season through gamesMissed,
    // so the year still adds up, and the recap line reads the new figure.
    const s0 = updated.season;
    const inj = s0?.injury;
    // Rehab with a physio of his own, hired here: the injury comes down by a
    // fifth now, as it will for every injury while he keeps him. Cover taken
    // out here is for the next one.
    const hired = choice.actionData?.hire;
    if (hired) updated = hire(updated, hired);
    if (inj && hired === 'physio' && updated.staff?.includes('physio')) {
      const delta = -Math.max(1, Math.round(inj.games * 0.2));
      updated.season = { ...s0, gamesMissed: Math.max(0, (s0.gamesMissed || 0) + delta), injury: { ...inj, games: Math.max(1, inj.games + delta) } };
    }
    if (inj && choice.actionData?.plan === 'rush') {
      const worked = outcomeEffect === choice.successEffect;
      const delta = worked
        ? -Math.max(1, Math.round(inj.games * 0.33))
        : Math.max(2, Math.round(inj.games * 0.5));
      updated.season = {
        ...s0,
        gamesMissed: Math.max(0, (s0.gamesMissed || 0) + delta),
        injury: { ...inj, games: Math.max(1, inj.games + delta), lingers: worked ? inj.lingers : true }
      };
    }
  } else if (actionStr === 'BUYOUT') {
    // The deal is over: no years left, no clause, no bonuses. The salary stays
    // on the record because free agency reads it to know he has been a pro.
    // The club that bought him out is not on the list of clubs calling him,
    // and a player who has been bought out is unrestricted at any age.
    const d = choice.actionData || {};
    updated.contract = { salary: updated.contract?.salary || 0, years: 0, role: updated.contract?.role, boughtOut: true };
    updated.buyouts = [...(updated.buyouts || []), {
      team: d.team, perYear: d.perYear || 0, seasonsLeft: d.seasons || 0, total: d.total || 0
    }];
    updated.rightsLapsedBy = d.team || null;
    // Cut loose, so the letter stays behind with the club that bought him out.
    updated.isCaptain = false;
    updated.isAlternate = false;
    // The rest of the summer waits for the market (see advanceToOffseason).
    updated.offseason = { ...(updated.offseason || {}), boughtOut: true };
  } else if (actionStr === 'MIDSEASON_SIGN') {
    // Cut loose in February and signed somewhere else for the rest of the year
    // (see midSeasonTermination). The old deal paid for the games already
    // played, about three quarters of the season, and the new one pays for the
    // rest. One year, so he's a free agent in the summer. The season itself
    // carries on from here with the new club.
    const d = choice.actionData || {};
    const played = d.played ?? 0.733;
    const { wages } = salaryParts(updated.contract || {});
    updated.contract = {
      salary: d.salary || 0, years: 1, role: d.role, nhl: d.league === 'NHL',
      splitYear: { paid: Math.round(wages * played), share: 1 - played }
    };
    updated.team = d.team;
    updated.league = d.league;
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    updated.rightsLapsedBy = d.from || null;
    // He asked for his release and got it, so nobody holds his rights any more.
    if (d.released) updated.rights = d.league === 'NHL' ? d.team : null;
    updated.isCaptain = false;
    updated.isAlternate = false;
  } else if (actionStr === 'WAIVER_CLAIM') {
    // Claimed while his contract was being ended: the contract goes with him.
    updated.team = choice.actionData.team;
    updated.league = 'NHL';
    updated.rights = updated.team;
    updated.contract = { ...updated.contract, nhl: true };
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    updated.isCaptain = false;
    updated.isAlternate = false;
  } else if (actionStr === 'SLUMP_RESPONSE') {
    // The form he carries into the next stretch, in place of the cold one.
    const d = choice.actionData || {};
    const boost = choice.isRisky
      ? (outcomeEffect === choice.successEffect ? d.successBoost : d.failBoost)
      : d.boost;
    if (updated.season && typeof boost === 'number') {
      updated.season = { ...updated.season, formBoost: boost, slumpShown: true };
    }
    if (d.hire) updated = hire(updated, d.hire);
  } else if (actionStr === 'CAP_TRADE_ASK') {
    // He'd rather be moved at the deadline than leave for nothing in July
    // (see the deadline screen's odds).
    updated.storylines = { ...(updated.storylines || {}), capTradeAsk: { team: player.team, salary: player.contract?.salary || 0 } };
  } else if (actionStr === 'DECLINE_EXTENSION') {
    updated.storylines = { ...(updated.storylines || {}), declinedExtension: true };
  } else if (actionStr === 'VETERAN_EXTENSION') {
    // A one-year deal at thirty-five or over is the one veteran contract the
    // league lets carry performance bonuses, and clubs use them to pay for the
    // games he actually plays.
    // The salary is the one the offer showed (see advanceToOffseason). A save
    // with no figure keeps the minimum.
    const vet = choice.actionData || {};
    updated.contract = { salary: vet.salary || leagueMinimumFor(seasonYear(player)), years: 1, ...(vet.role ? { role: vet.role } : {}), ...((player.age || 0) >= 35 ? { bonuses: veteranBonuses() } : {}) };
    updated.justSigned = { salary: updated.contract.salary, years: 1 };
  } else if (actionStr === 'SIGN_TWILIGHT_EUROPE') {
    // No club is chosen here. The deal is torn up, and the European market
    // opens below so he picks the place himself.
    updated.contract = null;
  } else if (actionStr === 'SIGN_TWILIGHT_AHL') {
    let pool = getOpponentPool('AHL') || [];
    if (pool.length === 0) pool = [{ id: 'UNK', name: 'Unknown Team' }];
    const destTeam = pool[Math.floor(Math.random() * pool.length)]?.id || 'UNK';
    
    updated.team = destTeam;
    updated.league = 'AHL';
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    updated.contract = { salary: 150000, years: 1, role: 'Veteran Mentor' };
  } else if (actionStr === 'BECOME_UFA') {
    // Who just let him go. Free agency reads this so the club that declined to
    // sign him is not on the list of clubs offering him a contract days later.
    const heldBy = player.rights || player.draftTeam || null;
    updated.rights = null;
    if (heldBy && ['RIGHTS EXPIRED', 'RIGHTS DEADLINE'].includes(activeEvent?.title)) {
      updated.rightsLapsedBy = heldBy;
      // The summer it happened, so the market can say why he's on it.
      updated.rightsLapsedIn = seasonYear(player);
    }
  } else if (actionStr === 'RIGHTS_LAPSE') {
    // The drafting club's rights ran out while he was signed in Europe. He
    // stays where he is, and when that deal ends any NHL club can sign him.
    updated.rights = null;
    updated.rightsLapsedBy = player.rights || null;
  } else if (actionStr === 'JOIN_NCAA') {
    const teamId = choice.actionData?.id || choice.actionData;
    updated.team = teamId; updated.league = 'NCAA';
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    if ((choice.perks || []).some(perk => String(perk.name || perk.text || '').includes('NIL'))) unlockAchievement('big_nil');
  } else if (actionStr === 'JOIN_CHL') {
    const teamId = choice.actionData?.id || choice.actionData?.teamObj?.id || choice.actionData;
    const lg = choice.actionData?.league || 'OHL';
    updated.team = teamId; updated.league = lg;
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    unlockAchievement('import_draft');
  } else if (actionStr === 'NORDIC_STEP_UP') {
    // Up from the club's junior side to its men's team. A first professional
    // deal in Sweden or Finland is a modest one, and it is still a job.
    // The club's men's team can be in a lower tier, so the event says which
    // league it found it in. An old save passes the id alone.
    const seniorId = choice.actionData?.id || choice.actionData;
    updated.team = seniorId;
    updated.league = choice.actionData?.league || JUNIOR_PARENT_LEAGUE[player.league] || 'SHL';
    // Called up during the season, he's paid for what's left of it, and the
    // letter stays with the room that gave it.
    const share = choice.actionData?.share;
    updated.contract = { salary: 120000, years: 2, role: getRole(120000, player), ...(share ? { splitYear: { paid: 0, share } } : {}) };
    updated.isCaptain = false;
    updated.isAlternate = false;
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
  } else if (actionStr === 'CLUB_LEAGUE_MOVE') {
    // His club was promoted or relegated and he goes with it.
    if (choice.actionData?.league) updated.league = choice.actionData.league;
  } else if (actionStr === 'RELEGATION_EXIT') {
    // Released from the relegated club, to sign wherever the market below
    // takes him. The club has gone down without him.
    updated.contract = null;
    if (choice.actionData?.league) updated.league = choice.actionData.league;
  } else if (actionStr === 'JUNIOR_STEP_UP') {
    // From the under-18s to an under-20 side. Still junior hockey, so no
    // contract changes hands.
    const { id, league } = choice.actionData || {};
    if (id && league) {
      updated.team = id;
      updated.league = league;
      updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    }
  } else if (actionStr === 'SET_BOYHOOD_TEAM') {
    // The club he grew up cheering for. Never shown; free agency reads it.
    updated.boyhoodTeam = choice.actionData || null;
  } else if (actionStr === 'SIGN_ELC') {
    updated.team = player.rights; updated.league = 'NHL'; updated.signedNhl = true;
    updated.contract = { salary: elcSalaryFor(seasonYear(player)), years: elcYears(player.age), role: getRole(elcSalaryFor(seasonYear(player)), player), bonuses: elcBonuses(player.pos), nhl: true, elc: true };
  } else if (actionStr === 'DEMOTE') {
    updated.team = choice.actionData.team; updated.league = choice.actionData.lg;
  } else if (actionStr === 'ACCEPT_TRADE_DEADLINE') {
        const teamId = choice.actionData?.teamObj?.id || choice.actionData?.team?.id || choice.actionData;
        updated.tradedAwayBy = tradedAway(player, teamId);
        updated.team = teamId;
        updated.league = choice.actionData?.lg || player.league;
        updated.arrivedVia = { how: 'traded', team: teamId, season: player.stats?.seasonsPlayed || 0 };
        updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
        
        // The new club's place in the table, which the rest of the season
        // starts from. An AHL assignment is quoted with the parent club's
        // place, which says nothing about the farm team, so it is left out.
        const destStanding = choice.actionData?.teamStandings;
        if (updated.season && typeof destStanding === 'number' && updated.league !== 'AHL') {
           updated.season = { ...updated.season, anchor: { team: teamId, standing: destStanding } };
        }
        // WHO TRADED HIM, FOR THE YEAR'S RECORD.
        //
        // Kept on the season in progress, and the year is filed with it (see
        // handleTrain). The last season in his history is LAST year's at the
        // deadline, because this one isn't filed until it ends. A trade after
        // the season is over (the Breaking Point) belongs to no season he
        // played.
        if (updated.season && (updated.tradedAwayBy || []).length > (player.tradedAwayBy || []).length) {
           const last = updated.tradedAwayBy[updated.tradedAwayBy.length - 1];
           updated.season = { ...updated.season, tradedFrom: last.team, tradedFromLeague: last.league };
        }
        // A three-team deal: the club in the middle that held back part of his
        // salary. Kept for the year's record only; it never traded him.
        if (updated.season && choice.actionData?.via) {
           updated.season = { ...updated.season, tradeVia: choice.actionData.via };
        }
  } else if (actionStr === 'TRADE_REQUEST_ACCEPTED') {
        // A summer trade. The same move as the deadline one without the part
        // that splits the season in two: the year is already filed and he
        // played all of it where he played it.
        const offTeamId = choice.actionData?.teamObj?.id || choice.actionData?.team?.id || choice.actionData;
        updated.tradedAwayBy = tradedAway(player, offTeamId);
        updated.team = offTeamId;
        updated.league = choice.actionData?.lg || 'NHL';
        updated.arrivedVia = { how: 'traded', team: offTeamId, season: player.stats?.seasonsPlayed || 0 };
        updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
  } else if (actionStr === 'HOLDOUT_TRAIN') {
    // Training on his own while camp goes on without him.
    const st = choice.actionData?.stats || {};
    ['shooting', 'skating', 'physicality', 'hockeyIQ', 'stamina'].forEach(k => {
      if (st[k]) updated[k] = Math.min(99, (updated[k] ?? 50) + st[k]);
    });
  } else if (actionStr === 'HOLDOUT_SIGN') {
    // He signs, part of the way into the season. The deal counts this year as
    // its first, it pays only for the share of the season that's left, and the
    // games he's missed come off his year (see holdoutMissed in handleTrain).
    const d = choice.actionData || {};
    updated.contract = {
      salary: d.salary, years: d.years, role: d.role, nhl: true,
      ...(d.nmc ? { nmc: true } : d.ntc ? { ntc: true } : {}),
      splitYear: { paid: 0, share: d.share ?? 1 }
    };
    updated.holdoutMissed = d.missed || 0;
    updated.holdout = null;
    // An offer sheet his club didn't match: he joins the club that wrote it.
    if (d.team && d.team !== updated.team) {
      updated.team = d.team;
      updated.league = 'NHL';
      updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, d.team, 'NHL');
    }
  } else if (actionStr === 'HIRE') {
    // A hire offered inside an event: the agency before the market opens. See utils/staff.
    updated = hire(updated, choice.actionData?.id);
  } else if (actionStr === 'SUMMER_PLAN') {
    // The summer plan: a training group, or a hire with the family's money.
    // See summer/staffing.
    const d = choice.actionData || {};
    if (d.hire) updated = hire(updated, d.hire);
    if (d.tier != null) updated = joinSummerGroup(updated, d.tier);
    if (d.standing) updated.summerPlan = d.tier;
    if (d.offered) updated.coachesOffered = [...(updated.coachesOffered || []), d.offered];
  } else if (actionStr === 'CLUB_PLAN') {
    const plan = choice.actionData?.plan === 'win' ? 'win' : 'build';
    if (updated.club) {
      updated.stats = { ...updated.stats, earnings: (updated.stats?.earnings || 0) - PLANS[plan].cost };
      updated.club = { ...updated.club, plan, planPaid: PLANS[plan].cost };
      updated.leagueState = ownerPush(updated.leagueState, updated.club);
    }
  } else if (actionStr === 'CLUB_BUY') {
    updated = buyClub(updated, choice.actionData.team, choice.actionData.league);
    unlockAchievement('luxury_buyer');
  } else if (actionStr === 'CLUB_SELL') {
    updated = sellClub(updated);
  } else if (actionStr === 'HOLDOUT_WAIT') {
    // Still saying no. The GM calls again before the deadline.
    updated.holdout = { ...(updated.holdout || {}), calls: (updated.holdout?.calls || 0) + 1, last: choice.actionData?.last || updated.holdout?.last };
  } else if (actionStr === 'HOLDOUT_SITOUT') {
    // December 1 passes with nothing signed, and an RFA can't play in the NHL
    // for the rest of the year. The season is written off with no games in it,
    // and next summer he's back at the table with the club that holds his
    // rights. The contract on file is the old one, paid at nothing, and runs
    // out with this season.
    updated.holdout = null;
    updated.holdoutMissed = null;
    // He isn't holding out any more, he's an unsigned RFA. The role read
    // "Holdout" on his card all year and through the summer until he signed.
    if (updated.contract) updated.contract = { ...updated.contract, role: 'Unsigned RFA' };
    updated.season = { stints: [], training: {}, gamesMissed: 999, stage: 3, over: true, satOut: true };
 } else if (actionStr === 'RESOLVE_NINE_GAME') {
    // The club has made its call. If he is going back, move him to the junior club
    // that holds his rights. The contract year is then protected by the ELC slide
    // in the offseason, which keys off finishing the season in junior.
    const t9 = player.trial;
    if (t9 && !t9.verdict?.stays) {
      updated.team = t9.juniorTeam;
      updated.league = t9.juniorLeague;
      updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    }
  } else if (actionStr === 'RESOLVE_DEBUT') {
    // Nothing to change on the player beyond the choice's own effect. The game
    // itself is already banked on player.debut and handleTrain resumes from it.
  } else if (actionStr === 'CHANGE_POSITION') {
    updated.pos = choice.actionData;
  } else if (actionStr === 'EARN_PROMOTION') {
    // Camp reads this off the season just finished. See nhlBar.
    const hist = [...(updated.seasonHistory || [])];
    if (hist.length) hist[hist.length - 1] = { ...hist[hist.length - 1], earnedPromotion: true };
    updated.seasonHistory = hist;
  } else if (actionStr === 'CHANGE_LEAGUE') {
    updated.league = choice.actionData;
    if (choice.actionData === 'NHL' && (!updated.contract || updated.contract.salary < leagueMinimumFor(seasonYear(updated)))) {
      updated.contract = { salary: leagueMinimumFor(seasonYear(updated)), years: 1, role: 'Depth' };
    }
  } else if (actionStr === 'RUSSIAN_FACTOR') {
    // Asked before the draft is run, so the answer moves the board the room
    // drafts off. draftBonus is in draft slots: fifteen up for committing,
    // twenty-five down for keeping the KHL open.
    const toNhl = choice.actionData?.choice !== 'KHL';
    updated.draftBonus = (updated.draftBonus || 0) + (toNhl ? 15 : -25);
    updated.storylines = { ...(updated.storylines || {}), russianFactorHandled: true, russianFactorChoice: toNhl ? 'NHL' : 'KHL' };
  } else if (actionStr === 'MAKE_CAPTAIN') {
    updated.isCaptain = true;
    updated.isAlternate = false;
    // The page that says so (LetterScreen), unless the event was that page.
    if (!activeEvent.title?.includes('PASSING THE TORCH')) updated.newLetter = 'C';
  } else if (actionStr === 'MAKE_ALTERNATE') {
    updated.isAlternate = true;
    updated.isCaptain = false;
    updated.newLetter = 'A';
  } else if (actionStr === 'TEAM_MEETING') {
    updated.storylines = { ...(updated.storylines || {}), lastMeetingYear: ctx.currentYear };
  } else if (actionStr === 'ACCEPT_IMPORT_DRAFT') {
    const teamId = choice.actionData?.id || choice.actionData?.teamObj?.id || choice.actionData?.team || 'UNK';
    const lg = choice.actionData?.league || 'OHL';
    updated.team = teamId; updated.league = lg;
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
    updated.chlRights = teamId; updated.chlRightsLeague = lg;
    unlockAchievement('import_draft');
  } else if (actionStr === 'DECLINE_IMPORT_DRAFT') {
    const teamId = choice.actionData?.id || choice.actionData?.teamObj?.id || choice.actionData?.team || 'UNK';
    const lg = choice.actionData?.league || 'OHL';
    updated.chlRights = teamId; updated.chlRightsLeague = lg;
  } else if (actionStr === 'DEMOTE_TO_JUNIORS') {
    const targetJuniorTeam = player.chlRights || player.juniorTeam || 'UNK';
    const targetJuniorLeague = player.chlRightsLeague || player.juniorLeague || 'OHL';
    
    // Generate the 9-game NHL stint to officially add to history
    const isG = player.pos === 'G';
    const sGames = isG ? (Math.floor(Math.random() * 3) + 2) : 9; // Goalies usually back up and start 2-4 games
    
    let sG = 0, sA = 0, sSaves = 0, sShots = 0, sShutouts = 0, sPM = 0;
    
    if (isG) {
        sShots = sGames * (25 + Math.floor(Math.random() * 10));
        sSaves = Math.floor(sShots * (0.880 + (Math.random() * 0.040)));
    } else {
        sG = Math.floor(Math.random() * 3); // 0-2 goals
        sA = Math.floor(Math.random() * 4); // 0-3 assists
        sPM = Math.floor(Math.random() * 7) - 3; // -3 to +3
    }
    
    const nhlStint = {
        year: ctx.currentYear,
        team: player.team,
        league: player.league,
        games: sGames,
        goals: sG,
        assists: sA,
        points: sG + sA,
        plusMinus: sPM,
        saves: sSaves,
        shots: sShots,
        shutouts: sShutouts,
        awards: []
    };

    // Log the stint in career history
    updated.seasonHistory = [...(updated.seasonHistory || []), nhlStint];
    
    // Add to career totals so they instantly show on the Dashboard
    updated.stats = {
        ...updated.stats,
        games: (updated.stats?.games || 0) + sGames,
        goals: (updated.stats?.goals || 0) + sG,
        assists: (updated.stats?.assists || 0) + sA,
        saves: (updated.stats?.saves || 0) + sSaves,
        shots: (updated.stats?.shots || 0) + sShots,
        shutouts: (updated.stats?.shutouts || 0) + sShutouts
    };

    updated.team = targetJuniorTeam; 
    updated.league = targetJuniorLeague;
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
  } else if (actionStr === 'ACCEPT_ARBITRATION') {
    updated.team = choice.actionData.team; updated.league = 'NHL';
    updated.contract = { salary: choice.actionData.salary, years: choice.actionData.years, role: choice.actionData.role, nhl: true };
    updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
  } else if (actionStr === 'RESOLVE_DOUBLE_DOWN') {
    const isSuccess = outcomeEffect === choice.successEffect;
    if (isSuccess) {
        // You won the power struggle. You are untouchable.
        updated.isAlternate = true; 
    } else {
        // You lost. BANISHMENT.
        if (player.league === 'NHL') {
            // NHL players get buried in the minors (AHL)
            const nhlPool = getOpponentPool('NHL') || [];
            const currentTeamObj = nhlPool.find(t => t.id === player.team);
            const ahlTeamId = currentTeamObj ? currentTeamObj.ahlId : 'UNK';
            updated.team = ahlTeamId;
            updated.league = 'AHL';
            updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
        } else {
            // Junior/Euro players just get spite-traded to a random team
            const pool = (getOpponentPool(player.league) || []).filter(t => t.id !== player.team);
            const destTeam = pool[Math.floor(Math.random() * pool.length)]?.id || 'UNK';
            updated.team = destTeam;
            updated.teamsPlayedFor = withClub(updated.teamsPlayedFor, updated.team, updated.league);
        }
    }
  } else if (actionStr === 'INTL_RISKY') {
     triggerMinigame(ctx.minigameContext || 'wjc');
     return;
  }

  // --- CHANGING CLUBS --------------------------------------------------
  // A letter belongs to the room that gave it, and the people who bought your
  // sweater do not come with you. None of the paths above did any of this, so
  // a deadline trade carried an A across the league and the fanbase never
  // noticed you had gone. The club that gave the letter has also not asked
  // this player anything, so the "already asked" flag resets with it.
  if (updated.team !== player.team) {
    updated.isCaptain = false;
    updated.isAlternate = false;
    updated.storylines = { ...(updated.storylines || {}), alternateGiven: false, lockerRoom: 0 };

    // Being traded costs you standing with the people who followed you here,
    // whether the club moved you or you asked to be moved. It scales with how
    // much you had: a fringe player barely registers, a franchise face leaving
    // is the story of the week.
    // A college transfer is not a trade: the portal choice already carries its
    // own smaller cost, and charging the trade penalty on top doubled it.
    const TRADES = ['ACCEPT_TRADE_DEADLINE', 'TRADE_REQUEST_ACCEPTED'];
    if (TRADES.includes(actionStr) && !choice.actionData?.transfer) {
      const standing = updated.fanStatus || 0;
      updated.fanStatus = capFanStatus(standing - Math.round(Math.min(70, Math.max(12, standing * 0.12))));
    }
  }

  const withOvr = applyOvrDelta(updated, outcomeEffect?.ovr || 0);
  const finalPlayer = {
    ...withOvr,
    fanStatus: fanGain(withOvr.fanStatus, outcomeEffect?.fanStatus || 0),
    // Hospital visits, galas, a day with the Cup at the children's ward: the
    // work a community award is given for.
    communityWork: (withOvr.communityWork || 0) + (outcomeEffect?.community || 0),
    ovr: recomputeOvr(withOvr),
    stats: { ...withOvr.stats, earnings: Math.max(0, (withOvr.stats?.earnings || 0) + (outcomeEffect?.money || 0)) },
    relationships: {
      coach: Math.min(100, Math.max(0, (withOvr.relationships?.coach ?? 50) + (outcomeEffect?.rel?.coach ?? 0))),
      teammates: Math.min(100, Math.max(0, (withOvr.relationships?.teammates ?? 50) + (outcomeEffect?.rel?.teammates ?? 0))),
      media: Math.min(100, Math.max(0, (withOvr.relationships?.media ?? 50) + (outcomeEffect?.rel?.media ?? 0)))
    }
  };

  if (finalPlayer.team !== player.team) {
     let baseTrust = 50;
     let mediaTrust = 50;

     if (ctx.seasonRecap?.wasWaived || actionStr.includes('DEMOTE')) {
         baseTrust = 40; 
         mediaTrust = 45; 
     } 
     else if (ctx.hasDemandedTrade || actionStr === 'TRADE_HOLDOUT') {
         baseTrust = 35; 
         mediaTrust = 70; 
     } 
     else if (finalPlayer.fanStatus >= 800) {
         baseTrust = 75; 
         mediaTrust = 80;
     } 
     else if (finalPlayer.fanStatus >= 400) {
         baseTrust = 60; 
         mediaTrust = 65;
     }
     finalPlayer.relationships = { coach: baseTrust, teammates: baseTrust, media: mediaTrust };
  }
  
  setPlayer(finalPlayer);

  if (choice.next && (!choice.isRisky || rolledSuccess)) {
      // One thing leads to another: a yes from the GM, a day on waivers, a club.
      setActiveEvent(choice.next);
      setScreen('event');
  } else if (actionStr.includes('MINIGAME')) {
      triggerMinigame(minigameContext || 'season', choice.actionData);
  } else if (actionStr === 'SIGN_TWILIGHT_EUROPE') {
      // The market is opened through ctx.generateOffers. If it ever can't be
      // opened from here, hand the event on with the flag that routes it
      // through the same market rather than dropping it, or the player is left
      // at his old club with his contract torn up and no market.
      setActiveEvent(null);
      if (ctx.generateOffers) {
        ctx.generateOffers(false, finalPlayer.team, null, { europeOnly: true });
      } else {
        proceedToNextScreen({ ...activeEvent, euroMarket: true }, minigameContext, finalPlayer);
      }
  } else if (actionStr === 'RELEGATION_EXIT') {
      setActiveEvent(null);
      if (ctx.generateOffers) {
        ctx.generateOffers(false, finalPlayer.team, null, { europeOnly: true, reason: 'relegation' });
      } else {
        proceedToNextScreen(activeEvent, minigameContext, finalPlayer);
      }
  } else if (actionStr === 'JOIN_NCAA' && activeEvent.isPortalEvent) {
      // A transfer from the end-of-season screen happens before the summer,
      // not instead of it, so the draft, the contract talks and the check that
      // his four years are up all still happen.
      proceedToNextScreen(activeEvent, minigameContext, finalPlayer);
  } else if (['JOIN_CHL', 'ACCEPT_IMPORT_DRAFT', 'DECLINE_IMPORT_DRAFT', 'JOIN_NCAA'].includes(actionStr)) {
      // Same trap as the draft: these are summer beats, so the card handed out
      // here has to be marked, or the offseason's own training beat offers a
      // second one once the rest of the summer has played out.
      setActiveEvent(null);
      if (finalPlayer.offseason) {
        setPlayer(p => ({ ...p, offseason: { ...p.offseason, trainingGiven: true } }));
      }
      setScreen('preseason');
      if (generateTraining) generateTraining(finalPlayer.pos, finalPlayer);
  } else if (actionStr === 'ROUTE_ALL_STAR') {
      setActiveEvent(null);
      setScreen('all-star');
  } else if (actionStr === 'ROUTE_SEASON_END') {
      // A milestone shown as the year finishes: the debut, the 500th or the
      // 1000th game. The All-Star break and the deadline are months behind by
      // now, so acknowledging it ends the season instead of routing back.
      setActiveEvent(null);
      if (ctx.finishSeason) ctx.finishSeason(finalPlayer);
      else setScreen('recap');
  } else if (actionStr === 'ROUTE_TRADE_DEADLINE') {
      setActiveEvent(null);
      setScreen('trade-deadline');
  } else if (actionStr === 'TRADE_HOLDOUT') {
      // Chain a resolution event instead of proceeding directly to the playoffs
      const isSuccess = outcomeEffect === choice.successEffect;
      
      // Determine if the player is pro to apply fines and pro-specific text
      // Any pro league. This named four, so a KHL or ECHL holdout wasn't fined.
      const isPro = !isAmateurLeague(finalPlayer.league);
      const fineAmount = isPro ? -250000 : 0;
      
      if (isSuccess) {
          const pool = (getOpponentPool(finalPlayer.league) || []).filter(t => t.id !== player.team);
          const destTeamObj = pool[Math.floor(Math.random() * pool.length)] || { id: 'UNK' };
          
          // A place in his new league's table, out of the number of clubs in
          // it.
          const leagueSize = pool.length + 1;
          const spots = Math.min(leagueSize, LEAGUE_CONFIG[finalPlayer.league]?.playoffSpots ?? Math.floor(leagueSize / 2));
          const willMakePlayoffs = spots > 0 && Math.random() > 0.5;
          const generatedStandings = willMakePlayoffs
              ? Math.floor(Math.random() * spots) + 1
              : spots + 1 + Math.floor(Math.random() * Math.max(1, leagueSize - spots));
          
          // A European club sells a player who won't play. It doesn't trade him.
          const sold = tradeMarketOf(finalPlayer.league) === 'fees';
          setActiveEvent({
              title: sold ? 'HOLDOUT RESOLVED: SOLD!' : 'HOLDOUT RESOLVED: TRADED!',
              desc: sold ? 'Your holdout worked. The club gave in and sold you.' : 'Your holdout worked. Management gave in and traded you.',
              isTradeDeadlineEvent: activeEvent?.isTradeDeadlineEvent, // <-- Keeps the routing intact!
              choices: [
                  { 
                     label: sold ? 'Sign for your new club and pack your bags' : 'Accept the trade and pack your bags', 
                     action: 'ACCEPT_TRADE_DEADLINE', 
                     actionData: { teamObj: destTeamObj, lg: finalPlayer.league, madePlayoffs: willMakePlayoffs, teamStandings: generatedStandings, showTeamCard: true },
                     effect: { fanStatus: 10, ovr: 0, rel: { media: 10 } } 
                  }
              ]
          });
          setScreen('event');
      } else {
          setActiveEvent({
              title: 'HOLDOUT RESOLVED: STALEMATE',
              desc: `Management called your bluff. No one met their asking price, and the GM has demanded a face-to-face meeting. You're staying put.`,
              isTradeDeadlineEvent: activeEvent?.isTradeDeadlineEvent, // <-- Keeps the routing intact!
              choices: [
                  { label: 'Apologize and return to the team', effect: { fanStatus: -25, ovr: 0, money: 0, rel: { coach: -20, teammates: -15 } } },
                  { 
                     label: 'Double down and refuse to play', 
                     action: 'RESOLVE_DOUBLE_DOWN', 
                     isRisky: true, successChance: 0.3, 
                     successFeedback: isPro 
                         ? 'The owner stepped in and fired the GM. You won, and the room is yours now.' 
                         : 'Ownership sided with you. The GM backed off, and nobody in the organization is going to cross you again.', 
                     successEffect: { fanStatus: 15, ovr: 0, rel: { coach: 20 } }, 
                     failFeedback: finalPlayer.league === 'NHL' 
                         ? 'You were suspended, waived, and banished to the AHL for conduct detrimental to the team.' 
                         : tradeMarketOf(finalPlayer.league) === 'fees'
                           ? 'You were suspended indefinitely, then sold to a new club for a fraction of what you were worth.'
                           : 'You were suspended indefinitely, then spite-traded to a new team for pennies on the dollar.', 
                     failEffect: { fanStatus: -40, ovr: -1, money: fineAmount, rel: { media: -30 } } 
                  }
              ]
          });
          setScreen('event');
      }
  } else if (actionStr === 'HOLDOUT_OFFER_SHEET') {
      // Seven days later: his club matches the sheet and keeps him on its
      // terms, or takes the picks and lets him go.
      const d = choice.actionData || {};
      const matched = clubMatchesOfferSheet(d.salary, d.fair, finalPlayer.ovr);
      const holderThe = withTeamArticle(getFullTeamName(d.holder, 'NHL'), 'NHL', true);
      const suitor = getFullTeamName(d.suitor, 'NHL');
      const terms = `${d.years} year${d.years > 1 ? 's' : ''} at $${d.salary.toLocaleString('en-US')} a year`;
      const sign = { salary: d.salary, years: d.years, role: d.role, missed: d.missed, share: d.share };
      setActiveEvent({
          title: matched ? '✍️ OFFER SHEET MATCHED' : '✈️ OFFER SHEET NOT MATCHED',
          desc: matched
            ? `${holderThe} matched it. You're staying, on the terms ${withTeamArticle(suitor, 'NHL')} wrote: ${terms}. Everyone in that room knows you didn't want to come back.`
            : `${holderThe} let the seven days run out and took ${offerSheetCompLong(d.salary, d.year)} from ${withTeamArticle(suitor, 'NHL')}. You're on your way, on a deal for ${terms}.`,
          isMidSeasonEvent: true,
          madePlayoffs: false,
          choices: [matched
            ? {
                label: 'Report to the team',
                subLabel: `You'd be in the lineup for game ${d.missed + 1}.`,
                feedback: 'You were at the rink the next morning. Nobody said much.',
                effect: { fanStatus: -10, ovr: 0, rel: { coach: -10, teammates: -10 } },
                action: 'HOLDOUT_SIGN',
                actionData: sign
              }
            : {
                label: `Join the ${suitor}`,
                subLabel: `You'd be in the lineup for game ${d.missed + 1}.`,
                feedback: 'You flew out that night and met your new teammates at the morning skate.',
                effect: { fanStatus: 10, ovr: 0, rel: { media: 5 } },
                action: 'HOLDOUT_SIGN',
                actionData: { ...sign, team: d.suitor }
              }]
      });
      setScreen('event');
  } else if (actionStr === 'RESOLVE_DOUBLE_DOWN') {
      // The double down is a dice roll with big consequences, so show how the
      // standoff actually ended before moving on. Without this the result is
      // applied silently and the player is dropped straight into the playoffs.
      const wonStandoff = outcomeEffect === choice.successEffect;
      const destName = getFullTeamName(finalPlayer.team, finalPlayer.league);
      const hasDest = destName && destName !== 'UNK' && finalPlayer.team !== player.team;

      setActiveEvent({
          title: wonStandoff ? '✊ HOLDOUT WON' : '🚪 HOLDOUT LOST',
          desc: outcomeFeedback,
          isTradeDeadlineEvent: activeEvent?.isTradeDeadlineEvent,
          choices: [
              {
                  label: wonStandoff ? 'Get back on the ice' : 'Accept the fallout',
                  subLabel: wonStandoff
                      ? 'You kept your spot and the room is yours.'
                      : hasDest
                        ? `You report to ${destName}.`
                        : 'You report wherever they send you.',
                  effect: {}
              }
          ]
      });
      setScreen('event');
  } else if (actionStr === 'TOLD_NO') {
      // The club won't have him back (veteranCrossroads): what's left to choose.
      setActiveEvent({ title: 'THEY SAID NO', desc: outcomeFeedback, choices: choice.actionData.rest, isOffseasonEvent: true });
      setScreen('event');
  } else {
      setActiveEvent(null);
      proceedToNextScreen(activeEvent, minigameContext, finalPlayer);
  }
}