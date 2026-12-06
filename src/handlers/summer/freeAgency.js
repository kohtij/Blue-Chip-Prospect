// JULY 1.
//
// A player whose contract has run out goes to the market.
import { generateOffers } from '../generateOffers';
import { formatMoney, isNhlFreeAgentEligible } from '../../utils/gameHelpers';
import { availability, bankOf, feeOf, hasStaff, itemOf } from '../../utils/staff';

// July 1. This OPENS the offseason, it does not end it: the pass stops here
// so the transfer screen is not overwritten, and camp follows the signing.
// The eligibility check is the same invariant generateOffers enforces, so if
// anything slips through here the market simply does not open and the summer
// carries on into camp rather than stalling.
export function freeAgency({
  ctx, currentLeague, currentTeam, enterStage, isCurrentlyAmateur, mark, marks = {},
  isUnsignedProspect, player, safeJuniorLeagues, setActiveEvent, setPlayer,
  setScreen, SUMMER_DONE
}) {
  const contractExpired = (player.contract?.years || 0) <= 0;
  const canHitTheMarket = !isCurrentlyAmateur && !isUnsignedProspect && contractExpired
      && isNhlFreeAgentEligible(player, safeJuniorLeagues);

  // Before the market opens, a bigger agency asks to represent him, once a
  // summer. See utils/staff.
  const agency = itemOf('agency');
  if (canHitTheMarket && !marks.agencyPitch && !hasStaff(player, 'agency') && availability(player, agency).ok
      && bankOf(player) >= feeOf(player, agency)) {
    mark('agencyPitch');
    setActiveEvent({
      title: '📞 A BIGGER AGENCY CALLS',
      desc: `Your deal is up, and one of the big agencies wants to represent you before the market opens July 1. They talk to every GM in the league. They'd take 4% of your salary, about ${formatMoney(feeOf(player, agency))} on what you earn now.`,
      choices: [
        { label: 'Sign with them', subLabel: 'Better offers, and one more club bidding for you. They take 4% of every season you play.',
          isRisky: false, flaws: [{ name: 'Every year', effect: `-${formatMoney(feeOf(player, agency))}` }], feedback: 'You signed with the agency. Your phone started ringing that afternoon.',
          effect: { fanStatus: 0, ovr: 0 }, action: 'HIRE', actionData: { id: 'agency' } },
        { label: 'Stay with your agent', subLabel: 'He knows you, and he costs less.',
          isRisky: false, feedback: 'You told them you were happy where you were.', effect: { fanStatus: 0, ovr: 0 } }
      ],
      isOffseasonEvent: true
    });
    setScreen('event');
    return;
  }

  if (canHitTheMarket && generateOffers(ctx, false, currentTeam, currentLeague) !== false) {
    enterStage(SUMMER_DONE);
    return;
  } else {
    const fanStatus = player.fanStatus || 0;

    // Thresholds measured against what a career actually produces. Over
    // sixteen NHL seasons the fan number peaks near 210 for a journeyman,
    // 290 for a regular, 395 for a star and 515 for a superstar. These land
    // where the real equivalents do: a local commercial is something any
    // established pro gets, a national campaign belongs to genuine stars,
    // and a signature line goes to the handful of players who carry the
    // sport. A local spot does not need the NHL, a brand launch does.
    const isProLeague = !isCurrentlyAmateur;

    if (fanStatus >= 200 && !player.storylines?.endLocal && isProLeague) {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, endLocal: true } }));
        setActiveEvent({
            title: '🤝 LOCAL SPONSORSHIP',
            desc: `A local car dealership wants you for a TV commercial. It's easy money, but your teammates will never let you hear the end of it.`,
            choices: [
                // The money is a chip, the way every other event in the game
                // shows what a choice is worth, so it can be compared at a
                // glance.
                { label: 'Do the commercial', subLabel: 'Easy money, but expect some ribbing in the room.', isRisky: false,
                  perks: [{ name: 'Appearance fee', effect: '+$50K' }, { name: 'Fans', effect: '+5' }],
                  flaws: [{ name: 'Teammates', effect: '-10' }],
                  feedback: 'You shot the dealership commercial and cashed the cheque. The boys haven\'t stopped roasting your acting since.', effect: { fanStatus: 5, ovr: 0, money: 50000, rel: { teammates: -10 } } },
                { label: 'Pass on it', subLabel: 'Skip the payday and stay out of the group chat.', isRisky: false,
                  feedback: 'You turned the dealership commercial down. No cheque, but no clip of you in a bad suit either.', effect: { fanStatus: 0, ovr: 0, money: 0 } }
            ],
            isOffseasonEvent: true
        });
        enterStage(SUMMER_DONE);
        setScreen('event');
        return;
    }

    if (fanStatus >= 420 && !player.storylines?.endNational && currentLeague === 'NHL') {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, endNational: true } }));
        setActiveEvent({
            title: '📺 NATIONAL BRAND CAMPAIGN',
            desc: `An equipment brand wants you as the face of its new stick. That means a long photo shoot and a summer of media days.`,
            choices: [
                { label: 'Sign the deal', subLabel: 'Become a household name, at the cost of some ice time this summer.', isRisky: false,
                  perks: [{ name: 'Endorsement', effect: '+$250K' }, { name: 'Fans', effect: '+50' }, { name: 'Media', effect: '+20' }],
                  flaws: [{ name: 'Lost summer training', effect: '-1 OVR' }],
                  feedback: 'You signed the stick deal and spent the summer on billboards. The shoots ate the training time you\'d normally have had.', effect: { fanStatus: 50, ovr: -1, money: 250000, rel: { media: 20 } } },
                { label: 'Focus on hockey', subLabel: 'Turn the campaign down and keep the summer for your game.', isRisky: false,
                  perks: [{ name: 'Full summer of training', effect: '+1 OVR' }],
                  feedback: 'You turned the stick campaign down and spent the summer training instead. No billboards, a better player.', effect: { fanStatus: 0, ovr: 1, money: 0 } }
            ],
            isOffseasonEvent: true
        });
        enterStage(SUMMER_DONE);
        setScreen('event');
        return;
    }

    // The SIGNATURE ATHLETE event stood here: at 700 fan status it offered a
    // signature skate line with one choice and no downside, worth 150 fan
    // status and $2.5M for a single click. It existed to reward fame and it
    // mostly just shoved a player over the line into the top tier at exactly
    // the point the tiers are supposed to start asking for silverware.

// ==========================================
    // RANDOM CAREER TRAJECTORY EVENTS (3% Chance)
    // ==========================================
    const eventRoll = Math.random();

    // LATE BLOOMER BREAKOUT
    if (currentLeague === 'NHL' && player.age >= 22 && player.age <= 28 && eventRoll < 0.03 && !player.storylines?.hadBreakout) {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, hadBreakout: true } }));
        setActiveEvent({
            title: '🔥 LATE BLOOMER BREAKOUT',
            desc: `Something clicked over the summer. The game has slowed down, you feel strong, and you're running the informal scrimmages. The papers are predicting a breakout year.`,
            choices: [
                { label: 'Embrace the spotlight', subLabel: 'Lean into the hype for a bigger immediate boost.', isRisky: false, feedback: 'You told everyone who asked that this is your year.', effect: { fanStatus: 50, ovr: 4, money: 0 } },
                { label: 'Keep your head down', subLabel: 'Stay humble and let your game do the talking.', isRisky: false, feedback: 'You kept quiet and got on with it.', effect: { fanStatus: 10, ovr: 5, money: 0 } }
            ],
            isOffseasonEvent: true
        });
        enterStage(SUMMER_DONE);
        setScreen('event');
        return;
    }

    // FLUKE REGRESSION
    if (currentLeague === 'NHL' && player.ovr >= 80 && player.age < 30 && eventRoll > 0.97 && !player.storylines?.hadFluke) {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, hadFluke: true } }));
        setActiveEvent({
            title: '📉 OFF-YEAR REGRESSION',
            desc: `You spent the summer enjoying the money and not training. You turned up to camp out of shape, and people are calling last season a fluke.`,
            choices: [
                { label: 'Ignore the haters', subLabel: 'Save the money, but your game stays sluggish.', isRisky: false, feedback: 'You brushed off the media, and your game still looks sluggish.', effect: { fanStatus: -20, ovr: -3, money: 0 } },
                { label: 'Hire a private trainer', subLabel: 'Spend to get back in shape and limit the damage.', isRisky: false, feedback: 'It cost a fortune, and you got most of the way back.', effect: { fanStatus: 10, ovr: -1, money: -250000 } }
            ],
            isOffseasonEvent: true
        });
        enterStage(SUMMER_DONE);
        setScreen('event');
        return;
    }

} // closes the branch for players who already have a contract
  return true;
}
