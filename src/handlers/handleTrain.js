import { simulateSeason, isNineGameCandidate, nineGameVerdict, madeAllStarGame, gamesInLeague, nhlSeasonsOf, ordinal, summariseStints, withTeamArticle, formatMoney, isRestricted, arbitrationEligible } from '../utils/gameHelpers';
import { resolveNatDivision } from '../utils/international';
import { buildRun } from '../utils/intlRun';
import { getFullTeamName, getRole } from '../utils/appHelpers';
import { priceOf, payRate, majorCount, agentMultiOf, leagueMinimumFor, nhlMarketValue, offerSheetCompLong } from '../utils/contracts';
import { getOpponentPool, inIihfEvents, isAmateurLeague, LEAGUE_CONFIG, chlLeagues, deadlineInJanuary, nhlAndAhl, nhlTeams, tradeMarketOf } from '../data/teams';
import { rollInjury, injuryLine, injuryEvent } from '../utils/injuries';
import { coachFor, coachOpening, ensureClub, fileCoach, oldCoachesOf, playerArchetype, recordSeason, roomFor, roomTrust } from '../utils/roster';
import { teamStrengthOf } from '../utils/leagueState';
import { shootsOf, teammatesFrom } from '../utils/peers';
import { offSideEvent, offSideMove } from '../utils/offSide';
import { askForRelease } from './release';
import { runPostSeasonFlow } from './runPostSeasonFlow';
import { clubVerdict } from './generateOffers';
import { capFit } from '../utils/capSheets';
import { waiverExempt } from '../utils/waivers';
import { formTrust, inSlump, slumpEvent } from '../utils/form';
import { affiliateOf, conditioningEvent, isCorePlayer, midSeasonMove, moveEvent } from '../utils/rosterMoves';
import { isElc, seasonYear } from '../utils/season';
import { ncaaSelection } from '../utils/ncaaTournament';
import { isDefence } from '../utils/production';
import { clubKey, withClub } from '../utils/clubs';
import { thousandGames } from '../utils/careerStats';
import { slumpOdds } from '../utils/staff';
import { signer } from '../utils/world';

// --- CUT LOOSE IN FEBRUARY -------------------------------------------------
//
// An overpaid veteran with term left and nothing in his numbers to justify it.
// The odds follow how far his pay is above what his form is worth, as the
// summer buyout's do (see advanceToOffseason), and a coach who has given up on
// him adds to them. The choices are the clubs that call: an NHL club on a cheap
// one-year deal if he's still good enough for one, a European club for the
// rest of the year, or turning the club down and sitting.

function midSeasonTermination(p, seg, year) {
  const c = p.contract || {};
  if (p.league !== 'NHL' || p.storylines?.terminated) return null;
  if ((p.age || 0) < 29 || (c.years || 0) < 2 || (c.salary || 0) < 2500000 || isElc(c)) return null;
  // Nobody tears up a deal in its first two seasons, and a man who is still
  // scoring isn't cut loose whatever he's paid.
  if (c.startSeason != null && (p.stats?.seasonsPlayed || 0) - c.startSeason < 2) return null;
  if ((seg?.games || 0) >= 10) {
    if (p.pos === 'G') {
      if (seg.shots > 0 && seg.saves / seg.shots >= 0.9) return null;
    } else if (((seg.g || 0) + (seg.a || 0)) / seg.games >= (isDefence(p.pos) ? 0.3 : 0.45)) return null;
  }
  const fair = priceOf(payRate(p), year, { age: p.age, awards: majorCount(p) });
  const ratio = fair > 0 ? c.salary / fair : 0;
  const coach = p.relationships?.coach ?? 50;
  const base = Math.max(0, (ratio - 2.2) * 0.2);
  const odds = base > 0 ? Math.min(0.25, base + (coach < 35 ? 0.06 : 0)) : 0;
  if (!(odds > 0) || Math.random() >= odds) return null;

  const club = getFullTeamName(p.team, 'NHL');
  const choices = [];
  const nhlPool = (getOpponentPool('NHL') || []).filter(t => t.id !== p.team);
  if (p.ovr >= 74 && nhlPool.length) {
    const t = nhlPool[Math.floor(Math.random() * nhlPool.length)];
    const salary = Math.max(leagueMinimumFor(year), Math.round(Math.min(2000000, fair * 0.5) / 25000) * 25000);
    const name = getFullTeamName(t.id, 'NHL');
    const role = getRole(salary, { ...p, league: 'NHL' });
    choices.push({
      label: `Sign with the ${name}`,
      subLabel: 'Then free agency in the summer.',
      contract: { salary, role },
      isRisky: false,
      feedback: `You cleared waivers in the morning and signed with the ${name} that afternoon. You're in their lineup tomorrow night.`,
      effect: { fanStatus: 5, ovr: 0, rel: { coach: 10 } },
      action: 'MIDSEASON_SIGN',
      actionData: { from: p.team, team: t.id, league: 'NHL', salary, role }
    });
  }
  const euroLg = Math.random() < 0.55 ? 'KHL' : 'SWISS';
  const euroPool = getOpponentPool(euroLg) || [];
  if (euroPool.length) {
    const t = euroPool[Math.floor(Math.random() * euroPool.length)];
    const salary = Math.round((1000000 + Math.max(0, p.ovr - 70) * 120000) / 25000) * 25000;
    const name = getFullTeamName(t.id, euroLg);
    const role = getRole(salary, { ...p, league: euroLg });
    choices.push({
      label: `Sign with ${name} in the ${euroLg === 'KHL' ? 'KHL' : 'Swiss league'}`,
      subLabel: 'Then free agency in the summer.',
      contract: { salary, role },
      isRisky: false,
      feedback: p.pos === 'G'
        ? `You were on a plane two days later. ${name} started you the night you landed.`
        : `You were on a plane two days later. ${name} put you on their top line the night you landed.`,
      effect: { fanStatus: 0, ovr: 0, rel: { coach: 15 } },
      action: 'MIDSEASON_SIGN',
      actionData: { from: p.team, team: t.id, league: euroLg, salary, role }
    });
  }
  choices.push({
    label: 'Refuse and stay',
    subLabel: 'Keep the contract and the money, and sit in the press box.',
    isRisky: false,
    feedback: `You told the GM you weren't going anywhere. You've watched every game since from the press box, and the ${club} will try again in the summer.`,
    effect: { fanStatus: -5, ovr: -1, rel: { coach: -15, media: -5 } }
  });

  const calls = choices.length - 1;
  return {
    title: '✂️ CUT LOOSE',
    desc: `The GM called you in before practice. The ${club} are done with you.\nIf you agree, they'll tear up your contract today. You give up the rest of the money, but you can sign anywhere.\nYour agent already has ${calls === 1 ? 'a club' : 'two clubs'} on the phone.`,
    choices,
    madePlayoffs: false,
    isMidSeasonEvent: true
  };
}

// --- THE LEADERSHIP GROUP, MID-SEASON ---------------------------------------
// Camp, in advanceToOffseason, is the normal way a letter gets handed out, and
// it asks the player to have finished last season in this room. That is the
// right bar for September, but it means a deadline pickup, a waiver claim or a
// July signing sits a full extra year before anybody will even discuss it, no
// matter how he plays.
//
// What camp was really waiting for was time in the building, and by late
// December he has thirty-odd games of it. Two things can then put a letter in
// play: he arrived since last season and the room has made its mind up about
// him, or the year is getting away from the club and the coach starts
// rearranging who he leans on. Either way he has to be playing well himself.
// Handing an A to a passenger on a bad team shakes nothing up.
//
// Returns the event to show, or null when nothing happens, as in most years.
export function midSeasonLetter(player, seg) {
  if (!seg || player.league !== 'NHL') return null;
  if (player.isCaptain || player.isAlternate || player.storylines?.alternateGiven) return null;

  const trust = player.relationships?.coach ?? 50;
  // NHL seasons, not seasons of any kind. See the camp letter.
  const proSeasons = nhlSeasonsOf(player);
  // Same head start a generational talent gets in September, applied to the
  // mid-season route as well, or the two paths would disagree about how long
  // a club waits before putting a letter on the man it built the team around.
  const gen = !!player.isGenerational;
  // A first-round pick the club built around gets there sooner, the same as
  // in September. See isCorePlayer.
  const core = isCorePlayer(player);
  if (proSeasons < (gen ? 1 : core ? 2 : 3) || trust < (core ? 60 : 65) || player.ovr < (core ? 77 : 80)) return null;
  // Thirty games of a sixty-five game stretch is the room seeing him play. A
  // player who has been hurt since October has not been in it.
  if ((seg.games || 0) < 20) return null;

  const hist = player.seasonHistory || [];
  const lastSeason = hist[hist.length - 1];
  const newArrival = !!lastSeason && lastSeason.team !== player.team;
  // Bottom third of the league, in December, with nothing to point at.
  const strugglingClub = (seg.standings || 16) >= 22;
  if (!newArrival && !strugglingClub) return null;

  // His own half of it. The club is not handing a letter to someone having a
  // bad year, whatever the standings say.
  if ((seg.rating || 0) < 7.0) return null;

  const base = trust >= 80 ? 0.35 : trust >= 70 ? 0.22 : 0.12;
  const odds = gen ? Math.min(0.70, base * 1.75) : core ? Math.min(0.55, base * 1.5) : base;
  if (Math.random() >= odds) return null;

  const clubName = withTeamArticle(getFullTeamName(player.team, player.league), player.league, true);
  const desc = newArrival
    ? `You weren't here last season, but thirty games in, the room has made up its mind about you.\nThe coach caught you before you got to the locker room after the morning skate. There's an "A" going spare, and he'd like it on your sweater.`
    : `The year is getting away from this team. ${clubName} sit ${ordinal(seg.standings)} coming out of December, and the coach has started rearranging the furniture, beginning with who he leans on.\nHe wants a letter on the sweater of someone who has actually been playing, and in this room right now, that's you.`;

  return {
    title: '🅰️ THE LEADERSHIP GROUP',
    desc,
    choices: [
      {
        label: 'Accept the responsibility',
        subLabel: newArrival
          ? 'Wear the letter for the rest of the season and make the room yours.'
          : 'Take the letter with the club in trouble, and own whatever comes next.',
        isRisky: false,
        feedback: 'You\'re an alternate captain. The letter goes on the sweater for the rest of the season.',
        effect: { fanStatus: 20, ovr: 1, rel: { coach: 12, teammates: 12 } },
        action: 'MAKE_ALTERNATE'
      },
      {
        label: 'Tell him to give it to someone else',
        subLabel: 'Not in the middle of a season, and not over the heads of the people already here.',
        isRisky: false,
        feedback: 'You turned the letter down mid-season and told him to give it to someone who has been here longer. The room noticed that too.',
        effect: { fanStatus: 8, ovr: 0, rel: { teammates: 18 } }
      }
    ],
    isMidSeasonEvent: true
  };
}

// --- THE HOLDOUT --------------------------------------------------------
//
// An RFA who wouldn't sign his club's offer in the summer (see startHoldout in
// App). They hold his rights, so he sits at home while the season starts, and
// the GM calls back twice: a couple of weeks in, and in the last days of
// November, because under the CBA an RFA who hasn't signed by December 1 can't
// play in the NHL that season. Clubs rarely move much on a holdout, so the
// number goes up a little, if at all.
//
// Until the deadline another club can still sign him to an offer sheet, and
// his own club then has seven days to match it or take the picks. A good
// young player sitting at home is exactly who that's for.
const round25k = (n) => Math.round(n / 25000) * 25000;
function holdoutOfferSheet(player, holder, last) {
  if (player.ovr < 76) return null;
  if (Math.random() > (player.ovr >= 84 ? 0.75 : player.ovr >= 80 ? 0.55 : 0.35)) return null;
  const year = seasonYear(player);
  const value = nhlMarketValue(player, year);
  const salary = Math.min(value.cap * 0.2, round25k(Math.max(last.salary * 1.12, value.salary * (1 + Math.random() * 0.2))));
  // Short, because the point of it is getting out.
  const years = 1 + Math.floor(Math.random() * 3);
  const pool = (nhlTeams || []).filter(t => t.id !== holder && capFit(player.capSheets, t.id, year, salary).room >= salary);
  if (!pool.length) return null;
  return { team: pool[Math.floor(Math.random() * pool.length)].id, salary, years, fair: value.market?.anchor || Math.round(salary / 1.3) };
}
export function holdoutCall(player) {
  const ho = player.holdout;
  if (!ho) return null;
  const final = (ho.calls || 0) >= 1;
  const schedule = LEAGUE_CONFIG?.[ho.league || 'NHL']?.games || 82;
  const missed = Math.round(schedule * (final ? 0.29 : 0.08));
  const last = ho.last || { salary: 900000, years: 1 };
  const improved = Math.random() < (final ? 0.4 : 0.55);
  const salary = improved
    ? Math.max(last.salary + 25000, round25k(last.salary * (1 + (final ? 0.005 + Math.random() * 0.015 : 0.01 + Math.random() * 0.025))))
    : last.salary;
  const offer = { ...last, salary };
  const years = offer.years || 1;
  // To the dollar, because a raise of twenty-five thousand rounds away in
  // millions and "he found a little more money" sat beside the same figure.
  const terms = `${years}-year deal at $${salary.toLocaleString('en-US')} a year`;
  const club = getFullTeamName(ho.team || player.team, ho.league || 'NHL');
  const sign = {
    label: final ? 'Sign before the deadline' : 'Sign it',
    subLabel: `You'd be in the lineup for game ${missed + 1}.`,
    // Drawn as a contract block on the event screen. To the dollar, for the
    // same reason as the line above.
    contract: {
      salary, years, exact: true, role: offer.role, ntc: !!offer.ntc, nmc: !!offer.nmc,
      flaws: [{ name: 'Missed games', effect: `${missed} unpaid` }]
    },
    isRisky: false,
    feedback: final
      ? `You signed with days to spare and skated with the team the next morning. ${missed} games in, the room is just glad to have you back.`
      : 'You signed that afternoon and were on the ice for practice the next morning. Your legs felt every minute of it.',
    effect: { fanStatus: final ? 0 : 5, ovr: 0, rel: { coach: 5, teammates: final ? -5 : 0 } },
    action: 'HOLDOUT_SIGN',
    actionData: { salary, years, role: offer.role, ntc: !!offer.ntc, nmc: !!offer.nmc, missed, share: Math.max(0, 1 - missed / schedule) }
  };
  if (!final) {
    return {
      title: '📞 THE GM CALLS',
      desc: `The ${club} are two weeks into the season and you've missed ${missed} games. This morning the GM called your agent. He's offering a ${terms}. ${improved ? 'It\'s a little more than he offered in the summer.' : 'It\'s the same deal he offered in the summer, to the dollar.'}`,
      choices: [
        sign,
        {
          label: 'Keep holding out',
          subLabel: 'Wait for a better number. If you\'re not signed by December 1, you miss the season.',
          isRisky: false,
          feedback: 'You told your agent to keep saying no. October turned into November, and you watched the games from your couch.',
          effect: { fanStatus: -10, ovr: 0, rel: { coach: -5, teammates: -5 } },
          action: 'HOLDOUT_WAIT',
          actionData: { last: offer }
        }
      ],
      madePlayoffs: false,
      isMidSeasonEvent: true
    };
  }
  const holder = ho.team || player.team;
  const os = (ho.league || 'NHL') === 'NHL' ? holdoutOfferSheet(player, holder, last) : null;
  const osClub = os && withTeamArticle(getFullTeamName(os.team, 'NHL'), 'NHL');
  // "The Edmonton Oilers' offer sheet", not "Oilers's".
  const osClubs = os && (osClub.endsWith('s') ? `${osClub}'` : `${osClub}'s`);
  // Seven days for the club to decide is another few games gone.
  const osMissed = missed + 3;
  const sheet = os && {
    label: `Sign ${osClubs} offer sheet`,
    subLabel: `The ${club} get seven days to match it, or they take ${offerSheetCompLong(os.salary, seasonYear(player))} and you go.`,
    contract: {
      salary: os.salary, years: os.years, exact: true, role: getRole(os.salary, { ...player, league: 'NHL' }),
      flaws: [{ name: 'Missed games', effect: `${osMissed} unpaid` }]
    },
    isRisky: true,
    feedback: `You signed it the morning of the deadline. Now it's up to the ${club}.`,
    effect: { fanStatus: -10, ovr: 0, rel: { coach: -10, teammates: -5 } },
    action: 'HOLDOUT_OFFER_SHEET',
    actionData: {
      suitor: os.team, holder, salary: os.salary, years: os.years, fair: os.fair, year: seasonYear(player),
      role: getRole(os.salary, { ...player, league: 'NHL' }), missed: osMissed, share: Math.max(0, 1 - osMissed / schedule)
    }
  };
  return {
    title: '🗓️ THE DECEMBER 1 DEADLINE',
    desc: `It's the last week of November and you've missed ${missed} games. An RFA who hasn't signed by December 1 can't play in the NHL this season, and the GM knows it as well as you do.\nHe's called with what he says is his final offer: a ${terms}. ${improved ? 'He found a little more money.' : 'He hasn\'t moved a dollar.'}${os ? `\nYour agent has another call on hold: ${osClub} will sign you to an offer sheet, ${os.years} year${os.years > 1 ? 's' : ''} at $${os.salary.toLocaleString('en-US')} a year.` : ''}`,
    choices: [
      sign,
      ...(sheet ? [sheet] : []),
      {
        label: 'Sit out the season',
        subLabel: 'Don\'t sign. You won\'t play this year, and the club still holds your rights next summer.',
        isRisky: false,
        feedback: `December 1 came and went. You won't play this season, and next summer you'll be back at the same table with the ${club}.`,
        effect: { fanStatus: -40, ovr: -1, rel: { coach: -20, teammates: -15, media: -10 } },
        action: 'HOLDOUT_SITOUT'
      }
    ],
    madePlayoffs: false,
    isMidSeasonEvent: true
  };
}

export function handleTrain(ctx, t) {
  const {
    player, setHasDemandedTrade, setPendingSeasonResult,
    setPlayer, setSeasonRecap, setStatChanges, unlockAchievement
  } = ctx;

  setHasDemandedTrade(false);

  // WHAT HIS BODY COSTS HIM THIS YEAR.
  //
  // See utils/injuries.js: most seasons have something in them, most of those
  // somethings are small, and a body that has been through it before breaks
  // more easily and heals slower.
  let gamesMissed = 0;
  if (player.storylines?.injury === 1) gamesMissed += 60; // the season-ending one keeps its own script
  if (player.storylines?.suspended) gamesMissed += 5;
  // The games a holdout missed before he signed.
  if (player.holdoutMissed) gamesMissed += player.holdoutMissed;

  // Last year's injury, if it was the sort that lingers.
  const lingering = player.storylines?.lingering || null;
  if (lingering) gamesMissed += Math.min(18, Math.round((lingering.games || 10) * 0.4));

  // And this year's, unless the storyline has already ended his season.
  //
  // Rolled once per season and then carried on the season object, because
  // handleTrain is re-entered several times a year (the deadline, an event, the
  // run-in) and a fresh roll on each pass would both compound the games lost
  // and file an injury that never actually happened.
  const thisYearInjury = player.season
    ? (player.season.injury || null)
    : ((player.storylines?.injury === 1)
        ? null
        : rollInjury(player, { games: LEAGUE_CONFIG?.[player.league]?.games || 82 }));
  if (thisYearInjury && !player.season) gamesMissed += thisYearInjury.games;

  // THE ROOM HE WALKS INTO.
  //
  // Built the first time he plays for a club and untouched after that, so
  // leaving at twenty-four and coming back at thirty-one finds it changed in
  // the ways a decade changes a dressing room. Classmates already on the club
  // are folded in rather than duplicated, so a man he came up with is the same
  // man. See utils/roster.js.
  //
  // The sim reads it off the player the same way it already reads leagueState,
  // which is why it has to be on the object handed to simulateSeason rather
  // than merely scheduled with setPlayer.
  const club = ensureClub(player, {
    teamId: player.team,
    league: player.league,
    strength: teamStrengthOf(player.leagueState, player.team, player.league),
    classmates: teammatesFrom(player.peers, player.team), find: signer(player)
  });
  if (club?.fresh) {
    // A club he has just joined comes with a coach who has an opinion of him
    // already, formed out of whether he is the sort of player that coach wants.
    // A defensive man does not trust a sniper on day one and a sniper does not
    // flourish for him, which happens to real careers constantly.
    const opening = coachOpening(coachFor(club.coaches, player.team, player.league), playerArchetype(player));
    setPlayer(p => ({
      ...p, rooms: club.rooms, coaches: club.coaches,
      relationships: { ...(p.relationships || {}), coach: opening }
    }));
  }
  const withRoom = club ? { ...player, rooms: club.rooms, coaches: club.coaches } : player;

  // Holding out. Nothing is played until he signs or the deadline passes.
  if (player.holdout && !player.season) {
    const call = holdoutCall(player);
    if (call) {
      ctx.setActiveEvent(call);
      ctx.setScreen('event');
      return;
    }
  }

  // --- THE NINE-GAME TRIAL -----------------------------------------------
  // An eighteen or nineteen year old on an entry-level deal gets nine NHL
  // games before game ten burns the first year of that contract. He plays them
  // for real and the club decides on what it saw. The trial rides on the
  // player so it survives the trip through the event screen, and the rest of
  // the season resumes from it.
  const trial = player.trial || null;
  // Read here as well as below: once the season is past the deadline the trial is
  // long settled, and without this the nine-game look would fire a second time.
  const alreadyMidSeason = !!player.season;

  if (!trial && !alreadyMidSeason && isNineGameCandidate(player)) {
    const seg = simulateSeason(withRoom, t?.effect, 0,
      { forceGames: 9, lockPlacement: true, segmentOnly: true })?.segment;

    if (seg) {
      const isTop10Pick = (player.draftPick || 99) <= 10;
      const verdict = nineGameVerdict(player, seg, isTop10Pick);
      // Where he goes back to. The rights fields are not always set on a
      // career that reached the NHL by another route, so the last junior
      // season he actually played is the honest answer, and a real club from
      // that league is a better last resort than nothing.
      const lastJunior = [...(player.seasonHistory || [])].reverse()
        .find(s => chlLeagues.includes(s.league));
      const juniorLeague = player.chlRightsLeague || player.juniorLeague || lastJunior?.league || 'OHL';
      const fallbackClub = (getOpponentPool(juniorLeague) || [])[0]?.id;
      const juniorTeam = player.chlRights || player.juniorTeam || lastJunior?.team || fallbackClub || 'OHL';

      // Spent the moment it fires, not when it resolves: going back to junior
      // still used the look up, and this is the flag that keeps it from coming
      // round again next season.
      setPlayer(prev => ({
        ...prev,
        nineGameUsed: true,
        trial: { segment: seg, verdict, training: t?.effect || {}, juniorTeam, juniorLeague }
      }));

      const line = player.pos === 'G'
        ? `a ${(seg.saves / Math.max(1, seg.shots)).toFixed(3).replace('0.', '.')} save percentage across ${seg.games} appearances`
        : `${seg.g} goal${seg.g === 1 ? '' : 's'} and ${seg.a} assist${seg.a === 1 ? '' : 's'} in ${seg.games} games`;

      ctx.setActiveEvent({
        title: verdict.stays ? '\u2705 THEY ARE KEEPING YOU' : '\ud83d\udce9 RETURNED TO JUNIOR',
        desc: verdict.stays
          ? `Nine games up, and you put together ${line}. Game ten burns the first year of your entry-level contract, and the club has decided you're worth it. You're staying in the NHL.`
          : `Nine games up, and you managed ${line}. Game ten would burn the first year of your entry-level contract, and the club isn't ready to spend it. You're going back to junior to keep developing.`,
        choices: [{
          label: verdict.stays ? 'You belong here' : 'Go back and dominate',
          subLabel: verdict.stays
            ? "The first year of the deal is gone. Now show you're worth it."
            : 'The contract slides. Go and make the decision look foolish.',
          isRisky: false,
          feedback: verdict.stays
            ? 'They burned the year on you. Now you have to be worth it.'
            : 'You cleaned out your stall and caught the bus back to junior.',
          effect: verdict.stays ? { fanStatus: 25, ovr: 0 } : { fanStatus: -5, ovr: 0 },
          action: 'RESOLVE_NINE_GAME'
        }],
        isNineGameEvent: true
      });
      ctx.setScreen('event');
      return;
    }
  }

  // --- THE FIRST NHL GAME -------------------------------------------------
  // The debut can't be detected after the fact; it has to be played. So it
  // works the way the nine-game trial does: one game is simulated, the moment
  // is shown, and the rest of the season resumes from it with that game
  // already in the bank.
  const debut = player.debut || null;
  if (!debut && !trial && !alreadyMidSeason
      && player.league === 'NHL' && (player.stats?.nhl?.games || 0) === 0) {
    const seg = simulateSeason(withRoom, t?.effect, 0,
      { forceGames: 1, lockPlacement: true, segmentOnly: true })?.segment;

    if (seg) {
      setPlayer(prev => ({ ...prev, debut: { segment: seg, training: t?.effect || {} } }));

      const isG = player.pos === 'G';
      ctx.setActiveEvent({
        title: '\ud83c\udfd2 NHL DEBUT',
        desc: isG
          ? `Warm-ups are over. You scrape your crease, the anthem finishes, and you're about to take your first official start in the National Hockey League. The puck drops.`
          : `Warm-ups are over. The anthem finishes, you step over the boards, and you're lining up across from players you grew up watching. The puck drops.`,
        choices: isG
          ? [
              { label: 'Keep it simple', subLabel: 'Stick to the fundamentals and don\'t give up a bad one.', isRisky: false, feedback: 'A quiet, mistake-free night. The coach gave you an approving nod.', effect: { fanStatus: 15, ovr: 0, rel: { coach: 15 } }, action: 'RESOLVE_DEBUT' },
              { label: 'Make a statement', subLabel: 'Challenge shooters and go for the highlight save. It can backfire.', isRisky: true, successChance: 0.5, successFeedback: 'You stood tall, stopping an early barrage including a highlight-reel glove save. The building chanted your name.', successEffect: { fanStatus: 50, ovr: 1, rel: { teammates: 20 } }, failFeedback: 'You fought the puck early and let in a soft one. Welcome to the NHL.', failEffect: { fanStatus: 0, ovr: -1, rel: { coach: -15 } }, action: 'RESOLVE_DEBUT' }
            ]
          : [
              { label: 'Play it safe', subLabel: 'Keep your first shift simple and avoid a costly mistake.', isRisky: false, feedback: 'A quiet, mistake-free night. The coach gave you an approving nod.', effect: { fanStatus: 15, ovr: 0, rel: { coach: 15 } }, action: 'RESOLVE_DEBUT' },
              { label: 'Make a statement', subLabel: 'Force the issue early and go looking for a moment. It can backfire.', isRisky: true, successChance: 0.5, successFeedback: 'You delivered a massive hit on a veteran on your first shift, and even put up a point. The arena went wild.', successEffect: { fanStatus: 50, ovr: 1, rel: { teammates: 20 } }, failFeedback: 'You tried to do too much and got caught out of position for a goal against. Welcome to the NHL.', failEffect: { fanStatus: 0, ovr: -1, rel: { coach: -15 } }, action: 'RESOLVE_DEBUT' }
            ],
        isDebutEvent: true
      });
      ctx.setScreen('event');
      return;
    }
  }

  // --- SEGMENTING THE SEASON ---------------------------------------------
  // Four things happen inside a hockey season rather than after it, so the
  // year is simulated in stretches with each one in its place:
  //   ~40%  World Juniors, late December, under-20, club releases you for a
  //   fortnight
  //   ~60%  the All-Star Game in late January, or the Olympics in February
  //   every
  //         fourth year, when there is no All-Star Game and the league pauses
  //   ~70%  the trade deadline, early March
  // The World Championship is the only one that really is a post-season event,
  // and it stays in runPostSeasonFlow where it belongs.
  //   stage 0 -> nothing played yet
  //   stage 1 -> played to the World Juniors
  //   stage 2 -> played to the break
  //   stage 3 -> played to the deadline
  const season = player.season || null;
  const stage = season ? season.stage : 0;
  const carried = season ? season.stints : (trial ? [trial.segment] : (debut ? [debut.segment] : []));
  const carriedGames = carried.reduce((n, s) => n + (s.games || 0), 0);
  const effect = season ? season.training : (trial ? trial.training : (debut ? debut.training : t?.effect));
  const baseMissed = season ? season.gamesMissed : gamesMissed;

  const partialResult = (stints) => {
    const last = stints[stints.length - 1];
    // The same summary the dashboard draws, so the two can never disagree again.
    const sum = summariseStints(stints) || {};
    const tot = {
      games: sum.games || 0, g: sum.goals || 0, a: sum.assists || 0, pm: sum.plusMinus || 0,
      saves: sum.saves || 0, shots: sum.shots || 0, sho: sum.shutouts || 0, avgToi: sum.avgToi || 0,
      // The goalie's record and his powerplay minutes, which every screen
      // reading this partial needs and none of them were getting: the deadline
      // leads its goalie tiles with W-L-OTL and was showing 0-0-0 to a goalie
      // forty games into his season.
      wins: sum.wins || 0, losses: sum.losses || 0, otl: sum.otl || 0,
      ppToi: sum.ppToi || 0,
      // And the skater stats, for exactly the same reason. Note the rename:
      // summariseStints calls it blocks and every recap in the game calls it
      // blk.
      blk: sum.blocks || 0,
      sog: sum.sog || 0, fot: sum.fot || 0, fow: sum.fow || 0, pim: sum.pim || 0
    };
    // The league's own number of playoff spots. Sixteen was the NHL's, and a
    // table with fewer clubs than that had everybody in.
    const ncaa = last.league === 'NCAA'
      ? ncaaSelection({ leagueState: player.leagueState, team: last.team, standing: last.standings, salt: seasonYear(player) }).player
      : null;
    const inPlayoffs = ncaa ? ncaa.in : last.standings <= (LEAGUE_CONFIG?.[last.league]?.playoffSpots ?? 16);
    return {
      recap: { ...tot, standings: last.standings, madePlayoffs: inPlayoffs, ncaa, awards: [] },
      currentLg: last.league, currentTeam: last.team,
      madePlayoffs: inPlayoffs, partial: true, stints
    };
  };

  // Whether the slump event has had its turn this year, which has to survive
  // every one of the rewrites of the season object below.
  const slumpShown = (prev) => !!(prev.season?.slumpShown || season?.slumpShown);
  // The CHL's deadline comes before its February, so what it settled has to
  // last through the rewrites after it: where the new club stands, and who
  // traded him.
  const settled = (prev) => Object.fromEntries(['deadlineDone', 'anchor', 'tradedFrom', 'tradedFromLeague', 'tradeVia']
    .filter(k => prev.season?.[k] != null).map(k => [k, prev.season[k]]));
  const advanceTo = (stints, nextStage) => {
    setPlayer(prev => ({ ...prev, trial: null, debut: null, season: { ...settled(prev), stints, training: effect || {}, gamesMissed: prev.season?.gamesMissed ?? baseMissed, stage: nextStage, injury: prev.season?.injury ?? thisYearInjury, injuryShown: !!season?.injuryShown, slumpShown: slumpShown(prev), moves: prev.season?.moves || 0, lastMove: prev.season?.lastMove || null, conditioned: !!prev.season?.conditioned } }));
    setPendingSeasonResult(partialResult(stints));
  };

  // The season stops here, with whatever has been played already.
  //
  // It parks at stage three with the year marked over, so the next call falls
  // through to the tail and finishes the season properly, on the forty-odd
  // games he actually played: a history entry written, the totals committed
  // and a real recap.
  const endSeasonNow = (stints) => {
    setPlayer(prev => ({
      ...prev, trial: null, debut: null,
      season: { stints, training: effect || {}, gamesMissed: baseMissed, stage: 3, over: true, injury: thisYearInjury, injuryShown: !!season?.injuryShown, slumpShown: slumpShown(prev), moves: prev.season?.moves || 0, lastMove: prev.season?.lastMove || null, conditioned: !!prev.season?.conditioned }
    }));
    setPendingSeasonResult(partialResult(stints));
  };

  // Sends the player to a tournament and parks the season until he is back.
  const goToTournament = (stints, nextStage, context, isWJC, isOlympicYear) => {
    const run = buildRun({
      player,
      context,
      division: resolveNatDivision(player, context, ctx.currentYear + 1),
      // Named for the year it's played in: the World Juniors over New Year and
      // the Olympics in February both fall in the second half of the season.
      year: ctx.currentYear + 1
    });
    advanceTo(stints, nextStage);
    setPlayer(prev => ({ ...prev, intlRun: run, isOlympicYear }));
    ctx.setMinigameContext(context);
    ctx.setScreen('intl-tournament');
  };

  // setPlayer does not land inside this call, so the stints accumulate locally as
  // the stages fall through. Reading them back off the player would lose whatever
  // the previous stage just played.
  let stints = [...carried];
  let played = carriedGames;
  // How good the club is this year is decided once, on the first segment, and
  // every later segment inherits it. Without this the team was re-rolled at the
  // World Juniors, the All-Star break, the deadline and the run-in, so the
  // standings the deadline screen showed had no bearing on where the season
  // actually finished.
  let seasonTeamFactor = carried.find(s => typeof s.teamFactor === 'number')?.teamFactor;
  // Whose strength that is. It belongs to one club, and a player who changes
  // clubs mid-year does not take his old team's record with him.
  let factorTeam = carried.find(s => typeof s.teamFactor === 'number')?.team || null;
  const clubFactor = (team) => (typeof seasonTeamFactor === 'number' && (!factorTeam || factorTeam === team))
    ? { teamFactor: seasonTeamFactor } : {};
  // WHERE HE IS RIGHT NOW.
  //
  // Every segment of the year was simulated against the player as he was in
  // September, so a demotion in November produced a stint in the American
  // League and changed nothing the player could see: the card beside the
  // screen kept the NHL crest on it all year and the next segment rolled
  // placement again from the NHL. The first he knew of the move was a line of
  // AHL games in the recap months later. The club moves under him now, as it
  // happens, and the segment after it starts from where he actually is.
  let livePlayer = withRoom;
  // The form he takes into the next stretch: whatever the answer to a slump
  // set, or else how the last stretch went. See FORM CARRIES in simulateSeason.
  const lastFormed = [...carried].reverse().find(s => typeof s.formIndex === 'number');
  let nextCarry = typeof season?.formBoost === 'number' ? season.formBoost : (lastFormed?.formIndex ?? 1);
  const playNext = (fraction) => {
    const seg = simulateSeason(livePlayer, effect, baseMissed + played, {
      gamesFraction: fraction, segmentOnly: true, formCarry: nextCarry,
      ...(season?.anchor?.team === livePlayer.team ? { standingAnchor: season.anchor.standing } : clubFactor(livePlayer.team)),
      // Where he plays is decided at camp and by the moves below, each of
      // which he's told about. A stretch of games never moves him on its own.
      lockPlacement: true
    })?.segment;
    if (seg && seg.games > 0) {
      if (typeof seg.teamFactor === 'number' && (typeof seasonTeamFactor !== 'number' || (factorTeam && factorTeam !== seg.team))) {
        seasonTeamFactor = seg.teamFactor;
        factorTeam = seg.team;
      }
      if (seg.team && (seg.team !== livePlayer.team || seg.league !== livePlayer.league)) {
        livePlayer = { ...livePlayer, team: seg.team, league: seg.league };
        setPlayer(prev => ({
          ...prev,
          team: seg.team,
          league: seg.league,
          teamsPlayedFor: withClub(prev.teamsPlayedFor, seg.team, seg.league)
        }));
      }
      nextCarry = seg.formIndex ?? 1;
      // The coach notices a streak either way, a little.
      const nudge = formTrust(seg);
      if (nudge) {
        setPlayer(prev => ({
          ...prev,
          relationships: { ...(prev.relationships || {}), coach: Math.max(0, Math.min(100, (prev.relationships?.coach ?? 50) + nudge)) }
        }));
      }
      stints = [...stints, seg]; played += seg.games; return seg;
    }
    return null;
  };

  // A ROSTER MOVE, WHEN IT HAPPENS. See utils/rosterMoves.js. The club moves
  // him, the season parks at the next stage, and he's shown the screen
  // before another game is played.
  const tryRosterMove = (seg, nextStage) => {
    if (!seg) return false;
    const move = midSeasonMove(livePlayer, seg, { movesThisYear: season?.moves || 0, lastMove: season?.lastMove || null });
    if (!move) return false;
    // Where a full season stands at each stage (see the stretches below).
    // The men's coach goes by his whole year with the juniors so far.
    const year = move.type !== 'MENS' ? seg : stints.filter(s => s.team === livePlayer.team).reduce((sum, s) =>
      Object.fromEntries(['games', 'g', 'a', 'saves', 'shots'].map(k => [k, (sum[k] || 0) + (s[k] || 0)])), {});
    const ev = {
      ...moveEvent(move, livePlayer, year, getFullTeamName, 1 - [0, 0.4, 0.733, 0.85][nextStage]),
      // The two crests the screen shows, unless the answer is still to come.
      ...(move.type === 'MENS' || move.type === 'CLAIMED' || move.why === 'WAIVERS' ? {}
        : { move: { from: { team: livePlayer.team, league: livePlayer.league }, to: { team: move.team, league: move.lg } } })
    };
    if (move.type === 'MENS') {
      // The men's team asks, and he answers on the event.
      advanceTo(stints, nextStage);
      setPlayer(prev => ({ ...prev, season: { ...(prev.season || {}), moves: (prev.season?.moves || 0) + 1 } }));
      ctx.setActiveEvent(ev);
      ctx.setScreen('event');
      return true;
    }
    livePlayer = { ...livePlayer, team: move.team, league: move.lg };
    advanceTo(stints, nextStage);
    setPlayer(prev => ({
      ...prev, team: move.team, league: move.lg,
      teamsPlayedFor: withClub(prev.teamsPlayedFor, move.team, move.lg),
      // A letter belongs to the room that gave it. Claimed, sent down or
      // recalled, he walks into another dressing room without it.
      isCaptain: false, isAlternate: false,
      season: { ...(prev.season || {}), moves: (prev.season?.moves || 0) + 1, lastMove: move.type === 'RECALL' ? 'UP' : 'DOWN' }
    }));
    ctx.setActiveEvent(ev);
    ctx.setScreen('event');
    return true;
  };

  if (stage === 0) {
    // Late December. An under-20 is released for the World Juniors, unless he is
    // a full-time NHL player, because NHL clubs do not let those go.
    const seg = playNext(0.40);
    if (seg && player.age <= 19 && seg.league !== 'NHL' && inIihfEvents(player.nat) && Math.random() > 0.4) {
      goToTournament(stints, 1, 'wjc', true, false);
      return;
    }
    // Not going, so the tournament passes him by and the season runs straight on.

    // A junior from a suspended federation would have been in the mix. He's
    // told once, the first December it would have mattered, why there's no
    // call coming.
    if (seg && player.age <= 19 && seg.league !== 'NHL' && !inIihfEvents(player.nat) && !player.storylines?.iihfBanNoted) {
      const country = player.nat === 'BLR' ? 'Belarus' : 'Russia';
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), iihfBanNoted: true } }));
      ctx.setActiveEvent({
        title: '🚫 NO WORLD JUNIORS',
        desc: `The World Juniors start on Boxing Day, and ${country} isn't in them.\nThe IIHF has kept Russia and Belarus out of its tournaments since 2022. No international hockey while the suspension stands.\nAny teammates who made their own country's team fly out tomorrow, and you stay behind.`,
        choices: [{ label: 'Back to work', subLabel: 'The season keeps going without the break.', isRisky: false,
          feedback: 'You stayed with your club over the holidays while the tournament went on without you.',
          effect: { fanStatus: 0, ovr: 0, money: 0 } }],
        isMidSeasonEvent: true
      });
      ctx.setScreen('event');
      return;
    }

    if (tryRosterMove(seg, 1)) return;

    // December, with the first third of the year on the board: the other way
    // into the leadership group, for the player camp could not consider.
    const letter = midSeasonLetter(player, seg);
    if (letter) {
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), alternateGiven: true } }));
      ctx.setActiveEvent(letter);
      ctx.setScreen('event');
      return;
    }

    // He's had enough of it, and asks the GM to end his contract (handlers/release).
    const release = askForRelease(livePlayer, seg, ctx.currentYear);
    if (release) {
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), askedOut: true } }));
      ctx.setActiveEvent(release);
      ctx.setScreen('event');
      return;
    }

    // MID-SEASON EVENTS: December
    // Devastating Injury (moved from post-season)
    if (!player.storylines?.injury && player.pos !== 'G' && player.league !== 'NCAA' && player.age > 18 && Math.random() < 0.04) {
      endSeasonNow(stints);
      setPlayer(p => ({ ...p, storylines: {
        ...p.storylines,
        injury: 1,
        injurySeason: p.stats?.seasonsPlayed || 0,
        injuryLeague: player.league,
        injuryTeam: player.team
      } }));
      ctx.setActiveEvent({
        title: '🚑 DEVASTATING INJURY',
        desc: `A fourth-line enforcer caught you with your head down. You left the ice on a stretcher with a torn ACL, and your season is over.`,
        choices: [
          {
            label: 'Begin recovery',
            subLabel: 'Start the long road back. You\'ll miss the rest of the season and the playoffs.',
            isRisky: false,
            feedback: 'The surgery went well, and the rehab will be long.',
            effect: { fanStatus: 15, ovr: -3, money: 0 }
          }
        ],
        madePlayoffs: false,
        playerSidelined: true
      });
      ctx.setScreen('event');
      return;
    }

    // Nagging Injury (moved from post-season)
    if (player.league !== 'NCAA' && Math.random() < 0.05 && !player.storylines?.lingering) {
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, storylines: { ...p.storylines,
        lingering: { key: 'nag', label: 'nagging injury', games: 14, lingers: true } } }));
      ctx.setActiveEvent({
        title: '🤕 THE NAGGING INJURY',
        desc: `You took a nasty slash to the wrist and the team doctor says it's a hairline fracture.\nYou can sit out for 4 weeks to let it heal. Or you can take painkillers and play through it, to help the team keep pace in the standings.`,
        choices: [
          {
            label: 'Rest and heal',
            subLabel: 'Take the full four weeks and miss the games.',
            isRisky: false,
            feedback: 'You took the time. The wrist healed, and the team struggled while you were out.',
            effect: { fanStatus: -10, ovr: 0, rel: { coach: -10, teammates: -10 } }
          },
          {
            label: 'Play through the pain',
            subLabel: 'Mask the pain with medication to stay in the lineup.',
            isRisky: true,
            successChance: 0.50,
            successFeedback: 'You played through it, and the room hasn\'t stopped talking about it.', 
            successEffect: { fanStatus: 30, ovr: 1, rel: { teammates: 40, coach: 20 } }, 
            failFeedback: player.pos === 'G'
              ? 'You played through it, the fracture got worse, and your blocker hand hasn\'t been the same since.'
              : 'You played through it, the fracture got worse, and your shot hasn\'t been the same since.', 
            failEffect: { fanStatus: 10, ovr: -2, rel: { teammates: 20 } } 
          }
        ],
        isDemotionEvent: false,
        madePlayoffs: false,
        // Without this the answer fell through to "no recap yet, so open the
        // preseason", which in a first season meant choosing an archetype
        // again, and in any later one sent him to last year's recap.
        isMidSeasonEvent: true
      });
      ctx.setScreen('event');
      return;
    }

    // THE SLUMP. A stretch bad enough that the reporters are counting, once a
    // year at most. Whatever he does about it sets the form he carries on.
    if (inSlump(seg) && !season?.slumpShown && Math.random() < slumpOdds(livePlayer)) {
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, season: { ...(p.season || {}), slumpShown: true } }));
      ctx.setActiveEvent(slumpEvent(livePlayer, seg));
      ctx.setScreen('event');
      return;
    }

    // SHORT ON ONE SIDE. Injuries, and the coach asks him to cover the other
    // wing or the other side of the pairing for a few weeks. Once a season at
    // most; how it goes depends on his hand (utils/offSide).
    const year = player.stats?.seasonsPlayed || 0;
    if (seg && player.pos !== 'G' && player.storylines?.offSideSeason !== year && Math.random() < 0.06) {
      const hand = shootsOf(player);
      const { to } = offSideMove(player.pos, hand);
      const out = (roomFor(player.rooms, player.team, player.league)?.men || []).filter(m => m.pos === to).map(m => m.name);
      advanceTo(stints, 1);
      setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), offSideSeason: year } }));
      ctx.setActiveEvent(offSideEvent(player, hand, out));
      ctx.setScreen('event');
      return;
    }
  }

  if (stage <= 1) {
    // THIS YEAR'S INJURY, TOLD WHEN IT HAPPENS.
    //
    // An event, raised once, after the December games and before the second
    // half: the season parks at this stage and comes straight back here, so
    // nothing after it is skipped.
    if (thisYearInjury && !season?.injuryShown) {
      const ev = injuryEvent(thisYearInjury, livePlayer);
      // Out for the season means out: no deadline, no more games, and the
      // playoffs from the press box. Parked over, like the devastating injury.
      if (ev && thisYearInjury.careerEnding) {
        endSeasonNow(stints);
        // Every game left is a game missed, so the recap's count is the real one.
        const seasonGames = thisYearInjury.seasonGames || LEAGUE_CONFIG?.[player.league]?.games || 82;
        const playedSoFar = stints.reduce((n, st) => n + (st.games || 0), 0);
        setPlayer(prev => ({ ...prev, season: { ...prev.season, injuryShown: true,
          injury: { ...prev.season.injury, games: Math.max(prev.season.injury?.games || 0, seasonGames - playedSoFar) } } }));
        ctx.setActiveEvent(ev);
        ctx.setScreen('event');
        return;
      }
      if (ev) {
        setPlayer(prev => ({
          ...prev, trial: null, debut: null,
          season: { stints, training: effect || {}, gamesMissed: baseMissed, stage: 1, injury: thisYearInjury, injuryShown: true, slumpShown: slumpShown(prev), formBoost: prev.season?.formBoost, moves: prev.season?.moves || 0, lastMove: prev.season?.lastMove || null, conditioned: !!prev.season?.conditioned }
        }));
        setPendingSeasonResult(partialResult(stints));
        ctx.setActiveEvent(ev);
        ctx.setScreen('event');
        return;
      }
    }

    // A CONDITIONING STINT. An NHL player coming back from a long injury
    // (six weeks or more) often plays a few games in the AHL first, to get his legs and timing
    // back, and then rejoins the big club. Three games with the affiliate,
    // shown, then straight back up.
    if (thisYearInjury && season?.injuryShown && !season?.conditioned && !season?.over
        && livePlayer.league === 'NHL' && (thisYearInjury.games || 0) >= 20
        && Math.random() < 0.6) {
      const ahlId = affiliateOf(livePlayer.team);
      const condSeg = ahlId ? simulateSeason({ ...livePlayer, team: ahlId, league: 'AHL' }, effect, baseMissed + played,
        { forceGames: 3, lockPlacement: true, segmentOnly: true, formCarry: nextCarry })?.segment : null;
      if (condSeg && condSeg.games > 0) {
        // Marked, so the recap can say what these three games were.
        stints = [...stints, { ...condSeg, conditioning: true }];
        played += condSeg.games;
        advanceTo(stints, 1);
        setPlayer(prev => ({ ...prev, season: { ...(prev.season || {}), conditioned: true } }));
        ctx.setActiveEvent(conditioningEvent(livePlayer, condSeg, getFullTeamName(ahlId, 'AHL'), getFullTeamName(livePlayer.team, 'NHL')));
        ctx.setScreen('event');
        return;
      }
    }

    // THE CHL'S DEADLINE, in the second week of January with the World Juniors
    // just over and a little more than half the schedule played. The season
    // parks here and comes back for the rest of the winter.
    const january = deadlineInJanuary(livePlayer.league);
    if (january && !season?.deadlineDone) {
      playNext(0.27);
      advanceTo(stints, 1);
      setPlayer(prev => ({ ...prev, season: { ...prev.season, deadlineDone: true } }));
      ctx.setScreen('trade-deadline');
      return;
    }

    // Late January, or February every fourth year. In Olympic years the
    // Olympics replace the All-Star Game outright, as they do in the NHL.
    const seg = playNext(january ? 0.47 : 0.333);
    if (seg) {
      if (tryRosterMove(seg, 2)) return;
      const isOlympicYear = (ctx.currentYear + 1) % 4 === 2;

      if (isOlympicYear) {
        const isTopDiv = resolveNatDivision(player, 'olympics', ctx.currentYear + 1) === 'Top Division';
        const goes = inIihfEvents(player.nat) && player.age > 19 && player.ovr >= 78 && (isTopDiv ? Math.random() > 0.35 : Math.random() > 0.75);
        if (goes) { goToTournament(stints, 2, 'olympics', false, true); return; }
      } else if (madeAllStarGame(player, seg)) {
        // Mark the selection so the end-of-season awards can tell a player who
        // actually went from one who merely had the numbers for it.
        setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), allStarSelected: true } }));
        advanceTo(stints, 2);
        ctx.setScreen('all-star');
        return;
      }

      // MID-SEASON EVENTS: February
      // The Coaching Carousel (moved from post-season)
      const coachTrustLvl = player.relationships?.coach ?? 50;
      const isBottomFeeder = (seg.standings || 16) >= 27;
      
      if (player.league === 'NHL' && player.pos !== 'G' && isBottomFeeder && coachTrustLvl < 50 && Math.random() < 0.40) {
        advanceTo(stints, 2);
        ctx.setActiveEvent({
            title: '👔 THE COACHING CAROUSEL',
            desc: `The front office fired the head coach after a bad first half. His replacement has called you into his office to talk about your role.`,
            choices: [
                { label: 'Pledge to play a 200-foot defensive game', subLabel: 'Commit to a team-first, defensively responsible role.', isRisky: false, feedback: 'He likes that, and he tells you so.', effect: { fanStatus: 0, ovr: 0, rel: { coach: 30 } } },
                { label: 'Demand the offence runs through you', subLabel: 'Push for the green light to be the focal point of the attack.', isRisky: true, successChance: (player.ovr >= 85 ? 0.7 : 0.3), successFeedback: 'He likes the confidence and gives you the green light.', successEffect: { fanStatus: 15, ovr: 1, rel: { coach: 20 } }, failFeedback: 'He hates your ego. You start the second half in his doghouse.', failEffect: { fanStatus: -15, ovr: -1, rel: { coach: -30 } } }
            ],
            madePlayoffs: false,
            isMidSeasonEvent: true
        });
        ctx.setScreen('event');
        return;
      }

      const isExpiring = (player.contract?.years || 0) === 1;

      // THE CALL THAT DOESN'T COME.
      //
      // A club that isn't keeping a player past his deal knows it well before
      // July, and so does he, a little. So the decision is made here, in his
      // last February, and kept on him for the summer to carry out (see
      // clubVerdict), and if it's no he hears the silence now rather than
      // finding out on July 1.
      const expiringNhl = livePlayer.league === 'NHL' && isExpiring && !isRestricted(livePlayer);
      const intentNow = player.storylines?.clubIntent;
      const decided = intentNow && intentNow.team === livePlayer.team && intentNow.salary === (player.contract?.salary || 0);
      if (expiringNhl && !decided) {
        // What he'd ask for in July, against what the club will have left next
        // season once this year's deals run out and its kids get paid.
        const askYear = (ctx.currentYear || 2026) + 1;
        const ask = nhlMarketValue(livePlayer, askYear, { agentMulti: agentMultiOf(livePlayer), minimum: leagueMinimumFor(askYear) }).salary;
        const fit = capFit(livePlayer.capSheets, livePlayer.team, ctx.currentYear || 2026, ask, { next: true });
        const verdict = clubVerdict(livePlayer, {
          isRFA: false, coachTrust: coachTrustLvl, room: fit.room === null ? null : fit.most, ask
        });
        setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}),
          clubIntent: { team: p.team, salary: p.contract?.salary || 0, verdict } } }));
        if (verdict) {
          const club = withTeamArticle(getFullTeamName(livePlayer.team, 'NHL'), 'NHL');
          advanceTo(stints, 2);
          // A club that wants him and can't pay him says so, and the GM has
          // the talk himself: get something for him now, or try to squeeze
          // him in for less in July. Any other no is the silence.
          ctx.setActiveEvent(verdict === 'cap' ? {
            title: '📝 A TALK WITH THE GM',
            desc: `Your contract runs out in July, and the GM calls you and your agent into his office.\nHe's straight with you: they want to keep you, but next season's money is mostly spoken for. The most he could do is well under what you'll be worth on the open market.\nHe'd rather trade you now and get something back than lose you for nothing in the summer, if that's what you want.${player.isCaptain ? " You wear the C here, and he says that's what makes this call so hard." : ''}`,
            choices: [
              { label: 'Ask him to move you at the deadline', subLabel: 'He takes calls, and you finish the year somewhere that can pay you.', isRisky: false,
                feedback: "He said he'd see what's out there, and he'd tell you before anyone else did.",
                effect: { fanStatus: -5, ovr: 0 }, action: 'CAP_TRADE_ASK' },
              { label: 'Stay and see what he can find', subLabel: "Finish the year here, and take his best offer in July, even if it's light.", isRisky: false,
                feedback: "He said he'd find what he could in the summer. He didn't promise it would be much.",
                effect: { fanStatus: 0, ovr: 0, rel: { coach: 3 } } }
            ],
            madePlayoffs: false,
            isMidSeasonEvent: true
          } : {
            title: "📝 THE CALL THAT DOESN'T COME",
            desc: `Your contract runs out in July. Your agent has asked ${club} about a new one three times since Christmas, and every time the answer has been "after the season", a little shorter each time.${player.isCaptain ? " You wear the C here, and nobody keeps the captain's agent waiting like that by accident." : ''}`,
            choices: [
              { label: 'Ask the GM yourself', subLabel: 'Get a straight answer before the deadline.', isRisky: false,
                feedback: "He said they love what you bring and nothing's been decided. He didn't look at you much while he said it.",
                effect: { fanStatus: 0, ovr: 0, rel: { coach: -2 } } },
              { label: 'Leave it with your agent', subLabel: 'Play, and let the summer sort itself out.', isRisky: false,
                feedback: 'You left it with your agent. The rest of the season is the best case you can make.',
                effect: { fanStatus: 0, ovr: 0 } }
            ],
            madePlayoffs: false,
            isMidSeasonEvent: true
          });
          ctx.setScreen('event');
          return;
        }
      }

      // IN-SEASON EXTENSION
      if (player.league === 'NHL' && isExpiring && coachTrustLvl >= 70 && player.ovr >= 82 && Math.random() < 0.25 && !player.storylines?.declinedExtension) {
        // What he'd be worth in July, priced the way free agency prices him
        // (see nhlMarketValue) against next season's cap, less a little for
        // the certainty of signing now. It was its own formula on his rating
        // against a fixed $88M cap, so an 89 was offered $6.8M here and his
        // own club offered him $20.2M in the summer once he'd turned it down.
        const nextYear = (ctx.currentYear || 2026) + 1;
        const mv = nhlMarketValue(livePlayer, nextYear, {
          agentMulti: agentMultiOf(livePlayer),
          minimum: leagueMinimumFor(nextYear),
          rfa: isRestricted(livePlayer) ? { canArbitrate: arbitrationEligible(livePlayer) } : null
        });
        const extSalary = Math.round((mv.salary * 0.93) / 25000) * 25000;
        // A club without the room next season doesn't offer one now.
        const affordable = capFit(livePlayer.capSheets, livePlayer.team, ctx.currentYear || 2026, extSalary, { next: true }).fits;
        if (affordable) {
          // The term, which the offer never said and was always five years. A
          // club signs a young core player for as long as it's allowed to (eight
          // years, re-signing its own) and an older one for less, and never for
          // longer than his market would give him.
          const age = player.age || 25;
          const extYears = Math.min(mv.tier.maxYears, age <= 26 ? 6 + Math.floor(Math.random() * 3)
            : age <= 29 ? 5 + Math.floor(Math.random() * 3)
              : age <= 32 ? 3 + Math.floor(Math.random() * 3)
                : 1 + Math.floor(Math.random() * 3));
          const extRole = getRole(extSalary, { ...livePlayer, league: 'NHL' });
          const extTerm = `${extYears} ${extYears === 1 ? 'year' : 'years'}`;
        
          // Under twenty-seven his club keeps his rights when the deal runs out,
          // so the summer is qualifying offers and arbitration, not open market.
          const restrictedNext = isRestricted(livePlayer);
          const summerWord = restrictedNext
            ? ['"We\'d rather not leave this to qualifying offers in the summer.', 'or bet on yourself and negotiate as a restricted free agent this summer']
            : ['"We don\'t want you hitting free agency in July.', 'or bet on yourself and hit the open market this summer'];
          advanceTo(stints, 2);
          ctx.setActiveEvent({
              title: '📝 MID-SEASON EXTENSION',
              desc: `The GM pulls you into the office before practice. ${summerWord[0]} We want you here."\nThey slide a contract across the desk: ${extTerm} at ${formatMoney(extSalary)} a year, ${formatMoney(extSalary * extYears)} in all, starting next season.\nYou can lock in your future right now, ${summerWord[1]}.`,
              choices: [
                  { 
                    label: 'Sign the extension', 
                    subLabel: restrictedNext ? 'Lock in your future now and skip the summer talks.' : 'Lock in your future now and skip free agency in July.',
                    contract: { salary: extSalary, years: extYears, role: extRole, starts: 'Next season' },
                    isRisky: false, 
                    feedback: restrictedNext ? 'You signed the extension. The city loves you for staying, and there\'s nothing left to settle in the summer.' : 'You signed the extension. The city loves you for staying, and you don\'t have to worry about July 1st.', 
                    effect: { fanStatus: 50, ovr: 0, rel: { coach: 25, teammates: 15 } },
                    action: 'SIGN_EXTENSION',
                    actionData: { salary: extSalary, years: extYears, role: extRole }
                  },
                  { 
                    label: 'Bet on yourself', 
                    subLabel: restrictedNext ? 'Decline it. Negotiate as a restricted free agent this summer and try to get more.' : 'Decline the offer. Go to free agency this summer and try to get more.', 
                    isRisky: false, 
                    feedback: restrictedNext ? 'You turned it down politely. The GM wasn\'t happy, and you\'ll be back at the table this summer.' : 'You turned it down politely. The GM wasn\'t happy, and you\'re going to market this summer.', 
                    effect: { fanStatus: 0, ovr: 0, rel: { coach: -15 } },
                    action: 'DECLINE_EXTENSION'
                  }
              ],
              madePlayoffs: false,
              isMidSeasonEvent: true
          });
          ctx.setScreen('event');
          return;
        }
      }

      // CUT LOOSE IN FEBRUARY. NHL buyouts only happen in the summer windows.
      // During the season, a club that's done with an overpaid veteran puts
      // him on unconditional waivers to terminate the deal, by agreement with
      // him: he gives up what's left on it and is free to sign anywhere that
      // day, for the rest of the year. Most go to Europe, and a few catch on
      // with another NHL club on a cheap deal. Once a career at most.
      const term = midSeasonTermination(livePlayer, seg, ctx.currentYear);
      if (term) {
        advanceTo(stints, 2);
        setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), terminated: true } }));
        ctx.setActiveEvent(term);
        ctx.setScreen('event');
        return;
      }

      // THE SLUMP. A stretch bad enough that the reporters are counting, once a
      // year at most. Whatever he does about it sets the form he carries on.
      if (inSlump(seg) && !season?.slumpShown && Math.random() < slumpOdds(livePlayer)) {
        advanceTo(stints, 2);
        setPlayer(p => ({ ...p, season: { ...(p.season || {}), slumpShown: true } }));
        ctx.setActiveEvent(slumpEvent(livePlayer, seg));
        ctx.setScreen('event');
        return;
      }
    }
  }

  if (stage <= 2 && !season?.deadlineDone) {
    // Early March. The deadline, and the last cut of the year.
    const seg = playNext(0.25);
    // Nobody changes clubs at the deadline in junior hockey in Europe, so a
    // call from the men's team takes its place.
    if (!tradeMarketOf(livePlayer.league) && tryRosterMove(seg, 3)) return;
    advanceTo(stints, 3);
    ctx.setScreen('trade-deadline');
    return;
  }


  // 1. Play out the rest of the year. Everything already played this season comes
  //    off the remainder and is carried into the final recap.
  const priorStints = stints;
  const playedGames = priorStints.reduce((n, s) => n + (s.games || 0), 0);
  const result = simulateSeason(
    withRoom,
    effect,
    baseMissed + playedGames,
    // lockPlacement: the deadline has just settled where this player is for the
    // rest of the year, so the usual mid-season demotion roll does not overrule
    // it. It also keeps a kept prospect out of the AHL, which a CHL-eligible
    // teenager cannot play in.
    // The run-in finishes the same season, so it inherits the same club rather
    // than drawing a new one.
    {
      ...(priorStints.length ? { priorStints } : {}),
      lockPlacement: true,
      formCarry: nextCarry,
      // A deadline trade fixed where the new club stands; otherwise the club
      // he has been with all year carries on from where it was.
      ...((season?.anchor && season.anchor.team === withRoom.team)
        ? { standingAnchor: season.anchor.standing }
        : clubFactor(withRoom.team)),
      // A season marked over has no run-in to play: he is in a brace watching
      // it from the press box. The stints already on the board are the whole
      // of his year, and everything below still runs on them.
      ...(season?.over ? { forceGames: 0 } : {})
    }
  );
  if (!result) return;

  const { updatedPlayer, recap, statChanges, isDemoted, currentLg, currentTeam } = result;
  // Where the year finished, which is not always where he is going next: a big
  // spring in the AHL can earn an NHL start for next season. The season, its
  // playoffs and the room he shared it with all belong to the club he finished
  // it with, so an AHL season ending in a promotion is filed as an AHL one.
  const lastStint = (recap.stints || [])[(recap.stints || []).length - 1];
  const playedTeam = result.playedTeam || lastStint?.team || currentTeam;
  const playedLg = result.playedLg || lastStint?.league || currentLg;

  // 2. Award Achievements
  // These three are NHL achievements, and they read the whole year's line in
  // any league: fifty goals in the OHL was a "50-goal NHL season", and the
  // first-point one fired for anyone heading to the NHL next year.
  const nhlStints = (recap.stints || []).filter(st => st.league === 'NHL');
  const nhlSum = (k) => nhlStints.reduce((n, st) => n + (st[k] || 0), 0);
  if (nhlSum('games') > 0 && (nhlSum('g') + nhlSum('a') > 0 || nhlSum('wins') > 0)) unlockAchievement('first_nhl_goal');
  if (nhlSum('g') >= 50) unlockAchievement('fifty_goal_season');
  if ((nhlSum('g') + nhlSum('a')) >= 100) unlockAchievement('hundred_pt_season');
  if (recap.sho >= 8) unlockAchievement('shutout_king');
  if (updatedPlayer.ovr >= 90) unlockAchievement('max_ovr');

  // ONLY award demotion if you actually dropped from the NHL to the AHL mid-season
  if (player.league === 'NHL' && isDemoted) unlockAchievement('demoted');

  // 3. Commit State and Push to History
  const historyEntry = {
      year: seasonYear(player),
      // How good he was this season, for the career panel.
      ovr: player.ovr,
      team: playedTeam,
      league: playedLg,
      games: recap.games,
      goals: recap.g,
      assists: recap.a,
      saves: recap.saves,
      shots: recap.shots,
      shutouts: recap.sho,
      // A goalie's year, the way a goalie's year is actually quoted.
      wins: recap.wins || 0,
      losses: recap.losses || 0,
      otl: recap.otl || 0,
      plusMinus: recap.pm,
      // The season's shot blocking, under the same name the career totals use,
      // so the card can read one key whether the year is finished or in
      // progress.
      blocks: recap.blk || 0,
      // A forward's own three, under the names the career totals use, so the
      // card reads one key whether the year is finished or in progress.
      sog: recap.sog || 0,
      fot: recap.fot || 0,
      fow: recap.fow || 0,
      pim: recap.pim || 0,
      // Whether this year ended before it was supposed to, because somebody
      // got hurt. The season object knew and the history never recorded it, so
      // a career looked back on a thirteen-game year with no explanation in
      // it. Next season's Masterton reads this.
      injuryEnded: (!!season?.over && !season?.satOut) || !!player.storylines?.injury,
      // An RFA holdout: the games he missed before signing, or the whole year
      // when he never did.
      ...(season?.satOut ? { heldOut: 'season' } : player.holdoutMissed ? { heldOut: player.holdoutMissed } : {}),
      // A tournament played inside the season finishes months before this
      // entry exists: the World Juniors in December, the Olympics in February.
      // The run parks its line on the player and the season picks it up here,
      // so a December tournament is filed against the season it was played in.
      ...(player.pendingIntl ? { intlData: player.pendingIntl.intlData, intl: [player.pendingIntl.intlData] } : {}),
      awards: [...(recap.awards || []), ...(player.pendingIntl?.awards || [])],
      // The letter on the sweater belongs to the season, not to the playoffs,
      // so it's written here whether or not he made the postseason.
      //
      // Read off the player as he was during the season, not off
      // updatedPlayer: a player claimed off waivers in the same breath has his
      // letter stripped there, and taking it from there would wipe the A off a
      // year he spent wearing one.
      isCaptain: !!player.isCaptain,
      isAlternate: !!player.isAlternate,
      titleWon: false,
      avgToi: recap.avgToi,
      // The share of his shifts the coach started in the attacking end.
      ozPct: recap.ozPct ?? null,
      // Where the year was actually played. A split season carries one entry per
      // club, so the recap can say nine games here and fifty there.
      stints: recap.stints,
      // A deadline trade, if there was one this year: the club that made it
      // and the one he finished with, and how the games split between them,
      // counted off the stints rather than guessed.
      ...(season?.tradedFrom ? (() => {
        const st = recap.stints || [];
        const withOld = st.filter(x => x.team === season.tradedFrom).reduce((n, x) => n + (x.games || 0), 0);
        const all = st.reduce((n, x) => n + (x.games || 0), 0);
        return { tradedFrom: season.tradedFrom, tradedFromLeague: season.tradedFromLeague, tradedTo: playedTeam, gamesWithOriginal: withOld, gamesWithNew: Math.max(0, all - withOld), ...(season.tradeVia ? { tradeVia: season.tradeVia } : {}) };
      })() : {}),
      // A big year in the AHL that earned an NHL start for next season. Camp
      // reads it, so the promotion he was promised isn't taken back in September.
      earnedPromotion: recap.waiverEvent === 'EARNED_PROMOTION',
      // The records this season took. The book only keeps the latest mark, so
      // without this the retirement screen couldn't say when a record first
      // fell or how many times he raised it afterwards.
      recordsBroken: (recap.recordsBroken || []).map(r => ({
        scope: r.scope, key: r.key, value: r.value, league: r.league, club: r.club || null,
        previous: r.previous, previousHolder: r.previousHolder, previousYear: r.previousYear,
        previousMine: !!r.previousMine
      }))
  };

  updatedPlayer.seasonHistory = [...(player.seasonHistory || []), historyEntry];

  // WHAT THE YEAR DID TO HIM, FILED.
  //
  // Every injury he has had makes the next likelier and slower to come back
  // from, and a shoulder or a back can follow him into the next season rather
  // than being gone by September.
  if (thisYearInjury) {
      updatedPlayer.injuryHistory = [...(player.injuryHistory || []), thisYearInjury];
  }
  updatedPlayer.storylines = {
      ...updatedPlayer.storylines,
      naggingInjury: false,
      suspended: false,
      // Last year's lingering trouble is behind him; this year's may not be.
      lingering: thisYearInjury?.lingers ? thisYearInjury : null
  };
  // WHAT THE SEASON DID TO THE ROOM.
  //
  // Games shared accrue, which is the whole basis of the retirement line about
  // the man he played the most alongside, and trust moves on how the year
  // went. For a goaltender it moves on the one thing that genuinely divides a
  // dressing room: there is one net, and the split of starts decides who is in
  // it. See recordSeason in utils/roster.js.
  const playedForClub = playedTeam;
  const roomNow = roomFor(updatedPlayer.rooms || club?.rooms, playedForClub, playedLg);
  if (roomNow) {
      const updatedRoom = recordSeason(roomNow, {
          pos: updatedPlayer.pos,
          games: recap.games || 0,
          scheduleGames: LEAGUE_CONFIG?.[updatedPlayer.league]?.games || 82,
          // A winning team is the top quarter of its own league.
          won: (recap.standings || 32) <= Math.ceil(((getOpponentPool(updatedPlayer.league) || []).length || 32) / 4),
          titleWon: !!recap.titleWon
      });
      updatedPlayer.rooms = { ...(updatedPlayer.rooms || club?.rooms || {}), [clubKey(playedForClub, playedLg)]: updatedRoom };
      // The single number every existing screen reads stays, as the average of
      // what the room actually thinks, so nothing that depended on it breaks.
      const avg = roomTrust(updatedRoom);
      if (avg != null) {
          updatedPlayer.relationships = { ...(updatedPlayer.relationships || {}), teammates: avg };
      }
  }
  updatedPlayer.oldCoaches = fileCoach(oldCoachesOf(player), coachFor(updatedPlayer.coaches || club?.coaches, playedForClub, playedLg),
    updatedPlayer.relationships?.coach, { team: playedForClub, league: playedLg });

  if (season?.satOut) recap.holdout = `You held out all season. December 1 passed without a deal, so you didn't play, and the ${getFullTeamName(player.team, player.league)} still hold your rights.`;
  else if (player.holdoutMissed) recap.holdout = `You held out into the season and signed after missing ${player.holdoutMissed} games.`;
  if (thisYearInjury) recap.injury = injuryLine(thisYearInjury, thisYearInjury.seasonGames || LEAGUE_CONFIG?.[player.league]?.games || 82);
  else if (lingering) recap.injury = `The ${lingering.label} from last season was still bothering you in October, and it cost you the start of this one.`;

  // The season is finished, so the trial is spent.
  setPlayer({
    ...updatedPlayer,
    // pendingIntl has been written into the season above, so it is spent too.
    trial: null, debut: null, season: null, pendingIntl: null, holdoutMissed: null,
    storylines: { ...(updatedPlayer.storylines || {}), allStarSelected: false }
  });
  setStatChanges(statChanges);
  setTimeout(() => setStatChanges(null), 3000);

  // 4. Route to the correct screen
  let isWaiverClaim = recap.waiverEvent === 'CLAIMED';
  let customWaiverEvent = recap.waiverEvent;

  if (recap.waiverEvent === '9_GAME_RULE' || (isDemoted && chlLeagues.includes(currentLg))) {
     const draftTeamName = player.draftTeam ? player.draftTeam : "The team that drafted you";
     customWaiverEvent = `${draftTeamName} decided you need another year to fill out, and sent you back to the junior club that holds your rights.`;
  }

  // The nights a career is remembered by, carried onto the recap so the screen
  // can say them. Worked out in the simulator, which is the one place holding
  // the career totals from both before and after the year.
  recap.milestones = updatedPlayer.seasonMilestones || [];

  // WHETHER HE IS IN THE PLAYOFFS, CARRIED ON THE RESULT.
  //
  // A season ended by the December injury routes through here with the year
  // marked over, and the two calls below pass that on. The third route (a
  // milestone or a demotion shown as the year finishes) parks the result and
  // hands off to finishSeason, so the flag travels on the result, which is the
  // only thing that survives that round trip.
  result.sidelined = !!season?.over;

  if (isDemoted || isWaiverClaim || customWaiverEvent === 'DEVELOPMENT' || customWaiverEvent) {
     setSeasonRecap({
        ...recap,
        wasDemotedTo: currentLg,
        wasWaived: isWaiverClaim,
        waiverEvent: customWaiverEvent
     });
  } else {
     setSeasonRecap(recap);
  }

  if (currentLg === 'NCAA') {
     runPostSeasonFlow(ctx, updatedPlayer.age, updatedPlayer.ovr, playedLg, playedTeam, result.madePlayoffs, seasonYear(updatedPlayer), recap?.standings || 16, { sidelined: !!season?.over });
  } else {
     setPendingSeasonResult(result);

     // Winter Olympics fall in February 2030, 2034, 2038 (year % 4 === 2).
     // The All-Star GAME already happened, back at the break in January. The
     // All-Star TEAM in recap.awards is a post-season honour, reported in the
     // recap, not a reason to send the player to an exhibition played two months
     // ago.

     const wasAHLtoNHL = player.league === 'AHL' && currentLg === 'NHL';
     const wasECHLtoAHL = player.league === 'ECHL' && currentLg === 'AHL';
     const wasJuniorToPro = isAmateurLeague(player.league) && nhlAndAhl.includes(currentLg);
     const wasNHLtoAHL = player.league === 'NHL' && currentLg === 'AHL';
     const wasAHLtoECHL = player.league === 'AHL' && currentLg === 'ECHL';
     const wasJuniorReturn = recap.waiverEvent === '9_GAME_RULE';

     // 🌟 MILESTONE INTERCEPTOR (NEW)
     const oldNhlGames = player.stats?.nhl?.games || 0;
     const newNhlGames = updatedPlayer.stats?.nhl?.games || 0;
     const isWaiverExempt = waiverExempt(player);

     let moveTitle = null;
     let moveDesc = null;
     let moveChoices = null;

     // The debut is played as its own game at the top of this function, so it
     // isn't reported here. A ceremony is a night at the rink, and a man whose
     // season ended in December is not at the rink. The 500th and the 1000th
     // still happened, and both are listed in the recap's milestones either
     // way, but the standing ovation isn't shown to someone who was
     // stretchered off six weeks earlier.
     const quietYear = !!season?.over;

     if (!quietYear && oldNhlGames < 1000 && newNhlGames >= 1000 && currentLg === 'NHL') {
         moveTitle = '🏒 THE SILVER STICK';
         moveDesc = thousandGames({ ...updatedPlayer, name: player.name });
         moveChoices = [
             { label: 'Thank Everybody', subLabel: 'You wrote a speech on the plane. Read all of it.', isRisky: false, feedback: 'You got through your parents, your billets and your first coach before your voice went. The room tapped their sticks until you could finish.', effect: { fanStatus: 150, ovr: 1, rel: { teammates: 30, coach: 20 } }, action: 'ROUTE_SEASON_END' },
             { label: 'Call the Room Out', subLabel: 'Get your teammates on the carpet with you.', isRisky: false, feedback: "All of them came out in their socks and skate guards, and the picture is up in the rink now. You're in it somewhere.", effect: { fanStatus: 120, ovr: 1, rel: { teammates: 45, coach: 10 } }, action: 'ROUTE_SEASON_END' },
             { label: 'Keep It Short', subLabel: "Say thanks and get on with it. There's a game tonight.", isRisky: false, feedback: 'You said thank you, somebody in the crowd yelled for more, and you were already putting your helmet on.', effect: { fanStatus: 100, ovr: 1, rel: { teammates: 20, coach: 35 } }, action: 'ROUTE_SEASON_END' }
         ];
     } else if (!quietYear && oldNhlGames < 500 && newNhlGames >= 500 && currentLg === 'NHL') {
         moveTitle = '💯 500 CAREER GAMES';
         moveDesc = `That's 500 NHL games. Nobody calls you a kid any more, and the rookies have started asking you where to eat on the road.`;
         moveChoices = [
             { label: 'Acknowledge the milestone', subLabel: 'Acknowledge it and get on with the game.', isRisky: false, feedback: 'You tipped your helmet to the crowd. Halfway to the Silver Stick.', effect: { fanStatus: 50, ovr: 0, rel: { teammates: 10 } }, action: 'ROUTE_SEASON_END' }
         ];
     } else if (isWaiverClaim || (customWaiverEvent === 'WAIVERS' && wasNHLtoAHL && !isWaiverExempt)) {
         // WAIVER WIRE 24-HOUR INTERCEPT
         moveTitle = '⏳ THE WAIVER WIRE';
         moveDesc = `The GM called you into the office. You have been placed on waivers. You now have 24 agonizing hours to see if another NHL club claims your contract, or if you clear and report to the AHL.`;
         moveChoices = [
             { 
                 label: 'Wait for 2:00 PM', 
                 subLabel: 'Sit by your phone and wait for the league deadline to pass.', 
                 isRisky: false, 
                 feedback: isWaiverClaim 
                     ? `Your phone rang. You were claimed off waivers by ${withTeamArticle(getFullTeamName(updatedPlayer.team, 'NHL'), 'NHL', false)}, and you're heading to a new city.`
                     : `2:00 PM passed in silence. You cleared waivers and are heading to the AHL.`,
                 effect: { fanStatus: isWaiverClaim ? 10 : -10, ovr: 0, rel: { coach: -15 } },
                 action: 'ROUTE_SEASON_END' 
             }
         ];
     } else if (wasJuniorReturn) {
         if (player.storylines?.hadNineGameTryout) {
             moveTitle = '📉 REASSIGNED TO JUNIORS';
             moveDesc = `For the second year running, you didn't make the NHL roster out of camp. You spent the season back with your junior club, using up the last of your junior eligibility.`;
         } else {
             moveTitle = '📉 9-GAME TRYOUT CONCLUDED';
             moveDesc = `You started the year in the NHL, but after your 9-game tryout, the front office decided you needed more physical development. You spent the remainder of the season ${player.pos === 'G' ? 'as the starter in juniors' : isDefence(player.pos) ? 'playing top-pairing minutes in juniors' : 'playing top-line minutes in juniors'}.`;
             ctx.setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), hadNineGameTryout: true } }));
         }
     } else if (wasNHLtoAHL) {
         moveTitle = '📉 REASSIGNED TO AHL';
         moveDesc = `The GM called you into his office. You've been reassigned to the AHL affiliate. "Head down, work on your game, and you'll be back," he said.`;
     } else if (wasAHLtoECHL) {
         moveTitle = '📉 SENT TO THE COAST';
         moveDesc = `You have been sent down to the ECHL. It stings, and the only way back up is to find your game again.`;
     } else if (player.league === 'NHL' && currentLg === 'NHL'
                && !(season?.moves > 0) && !season?.conditioned
                && (recap.stints || []).length > 1
                && (recap.stints || []).some(st => st.league === 'AHL' && (st.games || 0) > 0)) {
         // SENT DOWN AND BROUGHT BACK.
         //
         // A demotion gets a message even when he's recalled before the season
         // ends, so a stretch in the AHL in the middle of the year doesn't
         // turn up unannounced in the career table.
         const ahlGames = (recap.stints || [])
             .filter(st => st.league === 'AHL')
             .reduce((n, st) => n + (st.games || 0), 0);
         // Waiver exemption is real and the game already knows who has it: a
         // player on an entry-level deal is sent down, not waived, and telling
         // him he cleared waivers on his ELC is wrong twice over.
         const exempt = waiverExempt(player);
         moveTitle = '🔁 DOWN AND BACK';
         moveDesc = exempt
             ? `It wasn't a good autumn. They sent you down without a phone call to anybody else, because at your age and on your contract they don't need one. You spent ${ahlGames} games in the American League before the call came to go back up.\nYou finished the year in the NHL. Nobody in the room brings it up.`
             : `It wasn't a good autumn. You were put on waivers, you cleared, and you spent ${ahlGames} games in the American League before the call came to go back up.\nYou finished the year in the NHL, and you know now exactly how quickly it can go the other way.`;
     } else if (wasAHLtoNHL) {
         const isFirst = !(player.seasonHistory || []).some(s => gamesInLeague(s, 'NHL') > 0);
         moveTitle = isFirst ? '🚨 WELCOME TO THE SHOW' : '📈 CALLED UP';
         // Earned over the whole year rather than in one phone call: he
         // finishes the season with the farm club and starts the next one up.
         const forNextYear = recap.waiverEvent === 'EARNED_PROMOTION';
         moveDesc = forNextYear
             ? (isFirst
                 ? `The GM came down to see you after the last regular-season game. You'll finish the year here, playoffs and all, and when camp opens in September you'll be in the NHL locker room.\nEverybody you have ever played with is already texting you.`
                 : `The parent club has seen enough. You finish the year with the farm team, and next season starts with you back in the NHL.`)
             : isFirst
             ? `The call came at eight in the morning. Pack a bag, be at the airport by noon, you're in the lineup tomorrow night. Everybody you have ever played with is already texting you, and your mother is crying down the phone.`
             : `You have been recalled. You know the drill this time, and you know how quickly it goes the other way again.`;
         // This is the single biggest night in most of these careers, so it
         // gets a decision, like everything else does.
         moveChoices = isFirst
             ? [
                 {
                   label: 'Call everyone who got you here',
                   subLabel: 'Your parents, the billet family, the junior coach who kept playing you.',
                   isRisky: false,
                   feedback: 'You spent the whole night on the phone. Half of them couldn\'t speak. Neither could you, really.',
                   effect: { fanStatus: 40, ovr: 0, rel: { teammates: 10 } },
                   action: 'ROUTE_SEASON_END'
                 },
                 {
                   label: 'Tell nobody until the lineup is posted',
                   subLabel: 'You have been sent back down before. Say nothing until the sheet says your name.',
                   isRisky: false,
                   feedback: 'You said nothing to anyone. When the lineup went up with your name on it, you stood and looked at it for a while.',
                   effect: { fanStatus: 15, ovr: 1, rel: { coach: 10 } },
                   action: 'ROUTE_SEASON_END'
                 }
               ]
             : [
                 {
                   label: 'Go up and stay up',
                   subLabel: 'No sightseeing this time. Play like a man who isn\'t going back.',
                   isRisky: false,
                   feedback: 'You went up with a plan this time, and you played like somebody who had no intention of returning.',
                   effect: { fanStatus: 20, ovr: 0, rel: { coach: 8 } },
                   action: 'ROUTE_SEASON_END'
                 }
               ];
     } else if (wasECHLtoAHL) {
         moveTitle = '📈 PROMOTED TO AHL';
         moveDesc = `The work in the ECHL paid off, and you have been called up to the AHL.`;
     } else if (wasJuniorToPro) {
         moveTitle = '🚨 TURNING PRO';
         moveDesc = `Your amateur career is over and you're on a pro roster now. The veterans will want to see what you have.`;
     }

     if (moveTitle) {
         ctx.setActiveEvent({
             title: moveTitle,
             desc: moveDesc,
             // The two crests the screen shows, unless the answer is still to come.
             ...(/WAIVER WIRE/.test(moveTitle) ? {} : { move: { from: { team: player.team, league: player.league }, to: { team: updatedPlayer.team, league: updatedPlayer.league } } }),
             choices: moveChoices || [{
                 label: 'Take it on the chin',
                 subLabel: 'Nothing to decide here. Pack the bag and get to work.',
                 effect: { fanStatus: 0, ovr: 0 },
                 action: 'ROUTE_SEASON_END'
             }],
             madePlayoffs: false
         });
         ctx.setScreen('event');
         return;
     }

     {
         // The break and the deadline are both long past by now, so the end of the
         // year goes to the post-season rather than back to either of them.
         setSeasonRecap(recap);
         runPostSeasonFlow(ctx, updatedPlayer.age, updatedPlayer.ovr, playedLg, playedTeam, result.madePlayoffs, seasonYear(updatedPlayer), recap.standings || 16, { sidelined: !!season?.over });
     }
  }
}