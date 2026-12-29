// LIFE AWAY FROM THE RINK. One thing a summer at most, and it carries on from
// where the last one left it: somebody he meets, a wedding, a child, the
// child's first skates. player.life is { stage, year, child }, where year is
// when he got to that stage and child the year his first was born. The
// stories during the season that need one of these read it too (data/offIce).
import { seasonYear } from '../../utils/season';

const story = (title, desc, choices) => ({ title, desc, choices, isOffseasonEvent: true });
const pick = (label, subLabel, feedback, effect, life) => ({ label, subLabel, isRisky: false, feedback, effect: { fanStatus: 0, ovr: 0, money: 0, ...effect }, ...(life ? { life } : {}) });

/** What comes next for him this summer: [odds, event], or null. */
export function nextInLife(player) {
  const { stage = 'single', year = 0, child = null } = player.life || {};
  const now = seasonYear(player), age = player.age || 0, since = now - year;
  const bank = player.stats?.earnings || 0;

  if (stage === 'single' && age >= 19 && since >= 2) return [0.3, story('💬 SOMEBODY NEW',
    'A friend introduced you to somebody who has never watched a hockey game. That was three weeks ago, and you’ve talked every night since.\nYou have a skating session at seven tomorrow, and you’ve just been asked to dinner.',
    [
      pick('Go to Dinner', 'You can sleep in October.', 'You talked until they put the chairs on the tables. You’re together now, and you’ve explained icing four times.', { rel: { teammates: 5 } }, 'together'),
      pick('Stay In and Sleep', 'There’ll be time for this when you’re older.', 'You said next week, and next week never came. You had a very good summer on the ice.', { ovr: 1 })
    ])];

  if (stage === 'together' && age >= 23 && since >= 2) return [0.5, story('💍 THE RING',
    'You’ve had a ring at the bottom of your equipment bag since January. The trainer found it, so by now the whole team knows.\nYou’re at the lake this weekend, just the two of you.',
    [
      pick('Ask This Weekend', 'On one knee, at the end of the dock.', 'You got a yes before you’d finished the question. The wedding is next summer.', { fanStatus: 10, rel: { teammates: 10 } }, 'engaged'),
      { label: 'Wait Another Year', subLabel: 'You want your career settled first.', isRisky: true, successChance: 0.6,
        successFeedback: 'You talked about it properly, and you both want to wait. The ring went back in the bag.', successEffect: { fanStatus: 0, ovr: 1 },
        failFeedback: 'You had been waiting for the right year, and your partner had stopped waiting. The apartment is very quiet.', failEffect: { fanStatus: 0, ovr: -1 }, failLife: 'single' }
    ])];

  if (stage === 'engaged' && since >= 1) return [0.95, story('💒 THE WEDDING',
    'The date has been set for a year. This morning your skills coach called: the only week he has for you is the week of the wedding.\nHalf the team has already booked flights.',
    [
      pick('Get Married and Go Away After', 'Two weeks with no ice and no phone.', 'Your captain gave a speech that nobody can repeat, and you danced badly for four hours. You came back to the gym two weeks late and happy.', { fanStatus: 15, rel: { teammates: 15 } }, 'married'),
      pick('Get Married, and Train on Monday', 'The honeymoon can wait until the season is over.', 'You got married on Saturday and skated on Monday. You owe somebody a trip, and it’s been mentioned.', { ovr: 1, rel: { coach: 5 } }, 'married')
    ])];

  if (stage === 'married' && since >= 1 && age <= 40) return [0.45, story('👶 ANY DAY NOW',
    'The baby is due the week camp opens. The hospital bag has been by the door since July.\nThe coach says to do what you need to do. The coach also says the first scrimmage is on Thursday.',
    [
      pick('Miss the Start of Camp', 'Be there, and stay a few days.', 'You held your first child at four in the morning. You reported to camp five days late, and you haven’t slept since.', { fanStatus: 20, rel: { teammates: 10, coach: -5 } }, 'parent'),
      { label: 'Go to Camp and Keep Your Phone On', subLabel: 'It’s a forty-minute drive. You’ve timed it.', isRisky: true, successChance: 0.6,
        successFeedback: 'The call came between drills. You drove there in half your equipment, and you made it with ten minutes to spare.', successEffect: { fanStatus: 25, ovr: 1 }, life: 'parent',
        failFeedback: 'Your phone was in your stall for the whole scrimmage. You met your first child two hours after everybody else did.', failEffect: { fanStatus: 0, ovr: 0, rel: { coach: 5 } }, failLife: 'parent' }
    ])];

  const old = child ? now - child : 0;
  if (stage === 'parent' && old >= 4 && old <= 6 && !player.life.skates) return [0.7, story('⛸️ FIRST SKATES',
    'Your kid is old enough to skate, and has asked for the same skates as yours. They don’t make them that small.\nThe rink back home opens for the public on Sunday morning.',
    [
      pick('Go on Sunday Morning', 'One hour, two hands, and a lot of falling down.', 'You held two small hands for an hour. A photo of it ended up in the paper, and it’s on your fridge now.', { fanStatus: 20, rel: { media: 5 } }, 'skates'),
      ...(bank >= 60000 ? [pick('Build a Rink in the Yard', 'You’ve wanted one since you were six.', 'You flooded it yourself, at midnight, for a week. Every kid on the street has been on it, and you can’t get yours off.', { fanStatus: 15, money: -60000, rel: { teammates: 5 } }, 'skates')] : []),
      pick('Let Somebody Else Teach', 'You’d only turn it into practice.', 'You watched from the stands with a coffee, like every other parent, and said nothing. It was the hardest thing you did all summer.', { ovr: 1 }, 'skates')
    ])];
  return null;
}

/** His life after a choice that changes it. */
export function lifeAfter(player, to) {
  const was = player.life || {}, year = seasonYear(player);
  if (to === 'skates') return { ...was, skates: true };
  return { ...was, stage: to, year, ...(to === 'parent' && !was.child ? { child: year } : {}) };
}

export function privateLife({ mark, marks, player, setActiveEvent, setScreen }) {
  if (marks.life) return true;
  mark('life');
  const [odds, event] = nextInLife(player) || [0];
  if (!event || Math.random() >= odds) return true;
  setActiveEvent(event);
  setScreen('event');
}
