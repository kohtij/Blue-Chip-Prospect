// THE NHL DRAFT AND THE RIGHTS IT GIVES.
//
// Whether he is in this summer's draft, and what happens to a pick who hasn't
// signed: the rights running out, ageing out of junior, and the club's offer.
import { generateOffers } from '../generateOffers';
import { getFullTeamName } from '../../utils/appHelpers';
import {
  hasProContract, isUnsignedPick, lastDraftAge, leagueWithArticle,
  rightsExpiryYear
} from '../../utils/gameHelpers';
import { juniorLeagues } from '../../data/teams';
import { seasonYear } from '../../utils/season';

// A career starts with contract: { salary: 0, years: 0 }, meaning "has
// never signed anything", which is not the same as a deal that ran out.
// Nobody is a UFA before he has ever signed, and that includes a drafted
// teenager in Europe. A scholarship is not a signed deal either, so a
// drafted college player is still offered the entry-level contract his NHL
// club holds his rights for. hasProContract draws that line in one place.
export function draftEntry({
  ctx, currentLeague, isCurrentlyAmateur, officeNow, player, safeEuroLeagues,
  setActiveEvent, setPlayer, setScreen
}) {
  const hasSignedDeal = hasProContract(player);
  const isUnsignedProspect = !hasSignedDeal && player.age < 21;

  // Calculate age-out limits before the draft check so we can use them to
  // define the eligible window.
  // You cannot play J20 or U20 past twenty either, and the USHL and the BCHL
  // are twenty-and-under leagues too.
  const amateurAgeOut = juniorLeagues.includes(currentLeague) ? 21 : 22;
  const ncaaSeasons = (player.seasonHistory || []).filter(s => s.league === 'NCAA').length;
  const isNcaaAgedOut = currentLeague === 'NCAA' && ncaaSeasons >= 4;

  // THE DRAFTS HE GETS. Eighteen, nineteen and twenty, and twenty-one as well
  // for a player from outside North America (lastDraftAge). Once per summer,
  // since a player passed over goes on to camp and comes back through here,
  // and would otherwise meet the same test and be drafted again. passedOver
  // and draftYear both carry the summer of the draft.
  const thisSummer = seasonYear(player);
  const draftedOrPassedThisSummer = (player.passedOver || []).includes(thisSummer) || player.draftYear === thisSummer;
  const isDraftEligibleAge = player.age >= 18 && player.age <= lastDraftAge(player)
    && !isNcaaAgedOut && !draftedOrPassedThisSummer;

  // A SIGNED PROFESSIONAL IS NOT IN THE DRAFT.
  //
  // A player who has been through a draft and is now on a professional
  // contract (a pick his club declined to sign, who aged out of junior and
  // signed in the Slovak Extraliga, say) stays out of it.
  //
  // A European club contract on its own is different. Most European
  // prospects are drafted while under contract at home, so a never-drafted
  // player signed in Liiga or the SHL is in his draft at eighteen like
  // anyone else.
  const euroProspect = safeEuroLeagues.includes(currentLeague) && !player.draftPick && !player.draftTeam;
  if (isDraftEligibleAge && (!hasSignedDeal || euroProspect)
      && (isCurrentlyAmateur || safeEuroLeagues.includes(currentLeague)) && !player.rights) {
    // THE RUSSIAN FACTOR.
    //
    // Asked here, before the combine and the draft, so the answer can still
    // move the pick. It reads the player's nation, so a Russian is asked
    // wherever he plays.
    if ((player.nat === 'RUS' || currentLeague === 'KHL') && !player.storylines?.russianFactorHandled) {
      setActiveEvent({
        title: '🇷🇺 THE RUSSIAN FACTOR',
        desc: 'Every club that sits down with you before the draft asks the same thing: will you come over to North America, or stay home and play in the KHL? What do you tell them?',
        choices: [
          { label: 'Commit to the NHL', subLabel: 'Clubs feel safer spending a high pick on you.', isRisky: false,
            feedback: 'You told every club the Stanley Cup is the dream. They wrote it down, and your stock went up.',
            effect: { fanStatus: 20, ovr: 0, money: 0 }, action: 'RUSSIAN_FACTOR', actionData: { choice: 'NHL' } },
          { label: 'Keep the KHL open', subLabel: 'You\'ll drop down boards, but KHL clubs will come calling with big offers later.', isRisky: false,
            feedback: 'You told them you were keeping your options open. A few clubs crossed you off their lists, and the KHL took note.',
            effect: { fanStatus: 35, ovr: 0, money: 0 }, action: 'RUSSIAN_FACTOR', actionData: { choice: 'KHL' } }
        ],
        isOffseasonEvent: true
      });
      setScreen('event');
      return;
    }
    // 18-year-olds go to the Combine. Over-agers skip directly to the draft with a penalty.
    if (player.age === 18) {
        setScreen('combine');
    } else {
        // Penalize draft stock for over-agers (approx 30 spots per year
        // older). He skips the combine, so he tests at neutral. The draft
        // reads the live player, so it drafts him with the penalty and with
        // everything else this summer has already done to him.
        const agePenalty = (player.age - 18) * -30;
        setPlayer(p => ({ ...p, frontOffice: officeNow, draftBonus: (p.draftBonus || 0) + agePenalty }));
        if (ctx.handleDraftDay) ctx.handleDraftDay(0);
        else setScreen('draft');
    }
    return;
  }
  return { amateurAgeOut, hasSignedDeal, isNcaaAgedOut, isUnsignedProspect, thisSummer };
}

// AN UNSIGNED DRAFT PICK.
//
// The club that drafted him holds his rights until rightsExpiryYear (four
// summers for a player taken at eighteen, three for one taken older), and
// until then it's the only NHL club he can sign with, European picks
// included.
export function draftRights({
  amateurAgeOut, ctx, currentLeague, currentTeam, enterStage, hasSignedDeal,
  isCurrentlyAmateur, isNcaaAgedOut, isUnsignedProspect, player,
  safeEuroLeagues, setActiveEvent, setScreen, SUMMER_DONE, thisSummer
}) {
  const unsignedPick = isUnsignedPick(player);
  const rightsEnd = unsignedPick ? rightsExpiryYear(player) : null;
  const inCollege = currentLeague === 'NCAA' && !isNcaaAgedOut;
  const inEurope = safeEuroLeagues.includes(currentLeague);
  const agedOut = isCurrentlyAmateur && (player.age >= amateurAgeOut || isNcaaAgedOut);
  // Aged out of junior with the rights still running: he can't go back, so
  // the club has to sign him now or let him go, the same call as a deadline.
  const rightsRunOut = unsignedPick && player.draftYear !== thisSummer
    && ((rightsEnd && thisSummer >= rightsEnd && !inCollege) || (currentLeague === 'NCAA' && isNcaaAgedOut) || agedOut);
  const isAgingOut = agedOut && !player.rights;
  const clubWantsYou = player.ovr >= (player.pos === 'G' ? 63 : 65);

  if (rightsRunOut) {
     const teamName = getFullTeamName(player.rights, 'NHL');
     // Still under contract in Europe: letting the rights go just means he
     // carries on where he is, and is a free agent when that deal is done.
     const stillSigned = inEurope && hasSignedDeal;
     const here = getFullTeamName(currentTeam, currentLeague);
     const lapseChoice = stillSigned
       ? { label: `Stay with ${here}`, subLabel: "Finish your contract. After that you're free to sign with any NHL club.", isRisky: false,
           feedback: `You let the ${teamName}' rights run out and stayed with ${here}.`, effect: { fanStatus: 0, ovr: 0, money: 0 }, action: 'RIGHTS_LAPSE' }
       : { label: 'Let the rights run out', subLabel: 'Become a free agent and sign with anyone.', isRisky: false,
           feedback: 'You let your draft rights run out to test the open market.', effect: { fanStatus: -5, ovr: 0, money: 0 }, action: 'BECOME_UFA' };
     setActiveEvent({
       // 'RIGHTS DEADLINE' and 'RIGHTS EXPIRED' open the free agent market
       // afterwards (see proceedToNextScreen). 'LAST CHANCE TO SIGN' doesn't,
       // because he's still signed in Europe.
       from: { team: player.rights, league: 'NHL' },
       title: stillSigned ? 'LAST CHANCE TO SIGN' : clubWantsYou ? 'RIGHTS DEADLINE' : 'RIGHTS EXPIRED',
       desc: clubWantsYou
         ? `The ${teamName} have until June 1 to sign you, or their rights to you run out. They've offered you an entry-level contract.${stillSigned ? ` Sign it and they'll settle things with ${here}.` : ''}`
         : `The ${teamName} have decided not to sign you, and their rights to you run out on June 1.${stillSigned ? ` You're still under contract with ${here}, and after that you can sign with any NHL club.` : " You're a free agent, and any club can sign you."}`,
       choices: clubWantsYou
         ? [{ label: `Sign with the ${teamName}`, subLabel: 'Turn pro on your entry-level deal.', isRisky: false, feedback: 'You signed your entry-level contract and are heading to pro camp.', effect: { fanStatus: 10, ovr: 0, money: 0 }, action: 'SIGN_ELC' }, lapseChoice]
         : [stillSigned ? lapseChoice : { label: 'Enter free agency', subLabel: 'Look for a team willing to take a chance on you.', isRisky: false, feedback: 'Time to find a pro team that believes in you.', effect: { fanStatus: 0, ovr: 0, money: 0 }, action: 'BECOME_UFA' }],
       isOffseasonEvent: true
     });
     enterStage(SUMMER_DONE);
     setScreen('event');
     return;
  }

  if (isAgingOut) {
     setActiveEvent({
         title: 'AMATEUR GRADUATION',
         desc: player.draftTeam
           ? `You've aged out of amateur hockey, and no NHL club holds your rights any more. It's time to see which pro teams want you.`
           : `You've aged out of amateur hockey as an undrafted free agent. It's time to see which pro teams want you.`,
         choices: [
             { label: 'Enter free agency', subLabel: 'Try to catch on with a pro team as an undrafted free agent.', isRisky: false, feedback: 'You\'re looking for your first pro contract.', effect: { fanStatus: 0, ovr: 0, money: 0 }, action: 'BECOME_UFA' }
         ],
         isOffseasonEvent: true
     });
     enterStage(SUMMER_DONE);
     setScreen('event');
     return;
  }

  // A European pick whose club contract has run out, with the rights still
  // running. He isn't a free agent: his choice is a new deal in Europe or
  // the drafting club's entry-level contract, and generateOffers builds
  // exactly that board.
  if (unsignedPick && inEurope && !hasSignedDeal && player.draftYear !== thisSummer) {
     if (generateOffers(ctx, false, currentTeam, currentLeague) !== false) {
       enterStage(SUMMER_DONE);
       return;
     }
  }

  // A junior or college pick, or a European one between deals, any summer
  // after the one he was drafted in. The club offers the entry-level deal
  // when it thinks he's ready, and he can say yes or go back for a year.
  if ((isCurrentlyAmateur || isUnsignedProspect) && unsignedPick && !hasSignedDeal && player.age > 18 && player.draftYear !== thisSummer) {
     const teamName = getFullTeamName(player.rights, 'NHL');
     const until = rightsEnd ? ` They hold your rights until the summer of ${rightsEnd}.` : '';
     if (clubWantsYou) {
         setActiveEvent({
           from: { team: player.rights, league: 'NHL' },
           title: 'PRO CONTRACT OFFER',
           desc: `The ${teamName} believe you're ready. They have offered you an Entry-Level Contract. You can turn pro now, or return to ${leagueWithArticle(currentLeague)} for another year of development.${until}`,
           choices: [
             { label: 'Sign your entry-level contract', subLabel: 'Turn pro now and report to NHL training camp.', isRisky: false, feedback: 'You signed your entry-level contract and are off to your first NHL training camp.', effect: { fanStatus: 10, ovr: 0, money: 0 }, action: 'SIGN_ELC' },
             { label: `Return to ${leagueWithArticle(currentLeague)}`, subLabel: 'Spend one more year developing before turning pro.', isRisky: false, feedback: 'You chose to develop for another year.', effect: { fanStatus: 0, ovr: 1, money: 0 } }
           ],
           isOffseasonEvent: true
         });
     } else {
         setActiveEvent({
           from: { team: player.rights, league: 'NHL' },
           title: 'NOT READY FOR PRO',
           desc: `The ${teamName} still hold your rights, but their front office doesn't believe you're ready for pro hockey yet. You must return to ${leagueWithArticle(currentLeague)} for another season.${until}`,
           choices: [
             { label: `Return to ${leagueWithArticle(currentLeague)}`, subLabel: "Keep developing until the organization believes you're ready.", isRisky: false, feedback: 'You\'re determined to prove them wrong next season.', effect: { fanStatus: 0, ovr: 1, money: 0 } }
           ],
           isOffseasonEvent: true
         });
     }
     enterStage(SUMMER_DONE);
     setScreen('event');
     return;
  }
  return true;
}
