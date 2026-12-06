// THE CHAMPIONSHIP CELEBRATION.
//
// The first beat of the summer, before anything else happens.
import { getPlayoffTitles } from '../../utils/appHelpers';

// A title is the biggest thing that happens to a player, so it fires at every
// level, and the celebration matches the level: the NHL has a tradition
// nothing else does, where every man on the winning roster gets the Cup to
// himself for 24 hours over the summer.
export function celebrateTitle({
  CELEBRATED, ctx, done, enterStage, player, seasonRecap
}) {
  const wonMemCup = seasonRecap?.memCupStatus === 'won';
  const wonTitle = seasonRecap?.titleWon === 1;

  if (done < CELEBRATED && (wonTitle || wonMemCup)) {
      const titleLg = seasonRecap?.titleLeague || player.league;
      const trophyName = wonMemCup ? 'Memorial Cup' : getPlayoffTitles(titleLg).cupName;
      const isStanleyCup = !wonMemCup && titleLg === 'NHL';

      // The quiet option is always available. It is what most players actually do.
      const soakItIn = {
          label: 'Soak it in',
          subLabel: 'Ride the parade route, then get off your feet and let the body heal.',
          isRisky: false,
          feedback: `A day you'll tell your grandchildren about. Now time to make the most of the summer.`,
          effect: { fanStatus: 60, ovr: 1, rel: { teammates: 20 } }
      };

      const partyHard = {
          label: 'Party with the boys',
          subLabel: 'Three days with the trophy and no sleep, for better or worse.',
          isRisky: true,
          successChance: 0.70,
          successFeedback: 'The stories from those three days are still talked about in the room. You\'ll be close with these men for life.',
          successEffect: { fanStatus: 30, ovr: 0, money: -25000, rel: { teammates: 45 } },
          failFeedback: 'You went too far and ended up on the local news looking like a fool.',
          failEffect: { fanStatus: -25, ovr: -1, money: -25000, rel: { media: -25 } }
      };

      if (isStanleyCup) {
          ctx.setActiveEvent({
              title: '🏆 YOUR DAY WITH THE CUP',
              desc: `A million people lined the parade route. Then the handler hands you the schedule: the Cup is yours for twenty-four hours this summer, and it goes wherever you take it.`,
              choices: [
                  {
                    label: 'Take it to your hometown rink',
                    subLabel: 'Open the doors and let the kids who grew up watching you put their hands on it.',
                    isRisky: false,
                    feedback: 'The lineup went around the block. Every kid in town touched the Stanley Cup because of you.',
                    effect: { fanStatus: 140, ovr: 0, rel: { teammates: 10, media: 20 }, community: 1 }
                  },
                  {
                    label: 'Spend the day at the children\'s hospital',
                    subLabel: 'Give the twenty-four hours away instead of celebrating with it.',
                    isRisky: false,
                    feedback: 'You wheeled the Cup from room to room until visiting hours ended. Nobody who was there will forget it.',
                    effect: { fanStatus: 90, ovr: 0, rel: { media: 40, teammates: 15 }, community: 1 }
                  },
                  partyHard
              ],
              isOffseasonEvent: true
          });
          enterStage(CELEBRATED);
          ctx.setScreen('event');
          return;
      }

      ctx.setActiveEvent({
          title: wonMemCup ? '🏆 MEMORIAL CUP CHAMPIONS' : '🏆 CHAMPIONSHIP PARADE',
          desc: wonMemCup
            ? `You beat the best junior teams in the country and the ${trophyName} is coming home with you. The city shut down the main street for the parade, and you're on the lead fire truck holding it over your head.`
            : `The city shut down the main street for your ${trophyName} parade. You're on the lead fire truck with the trophy over your head and thousands of people chanting your name.`,
          choices: [soakItIn, partyHard],
          isOffseasonEvent: true
      });
      enterStage(CELEBRATED);
      ctx.setScreen('event');
      return;
  }
  return true;
}
