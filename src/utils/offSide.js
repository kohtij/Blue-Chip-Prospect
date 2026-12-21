// THE OTHER SIDE.
//
// Injuries have left the club short on one side, and the coach asks him to
// cover it for a few weeks: a winger to the other wing, a defenceman to the
// other side of the pairing, a centre out to the wing. Which way he shoots
// decides how that goes. On the side of his stick hand the wall plays come to
// his forehand and it is easy. A winger on his off wing has the wall on his
// backhand but the one-timer from the circle on his forehand. A defenceman on
// his off side has every rim up the boards on his backhand, which is the hard
// one. Pure: the caller passes his hand and the injured men's names.

const OTHER = { LW: 'RW', RW: 'LW', LD: 'RD', RD: 'LD' };
const SIDE = { LW: 'left', RW: 'right', LD: 'left', RD: 'right' };
const ROLE = { LW: 'wing', RW: 'wing', LD: 'side of the blue line', RD: 'side of the blue line' };

/** Where the coach wants him, and how well that suits his hand. */
export function offSideMove(pos, hand) {
  const to = OTHER[pos] || (hand === 'R' ? 'RW' : 'LW');   // a centre goes to his forehand wing
  const natural = SIDE[to] === (hand === 'R' ? 'right' : 'left');
  const fit = pos === 'C' ? 'centre' : natural ? 'natural' : pos.endsWith('D') ? 'backhand' : 'offwing';
  return { to, fit };
}

const ODDS = { natural: 0.8, centre: 0.7, offwing: 0.62, backhand: 0.45 };

const handWord = (hand) => (hand === 'R' ? 'right' : 'left');

const READ = {
  natural: (h) => `You shoot ${h}, so it's your natural side. Pucks along the wall will come to your forehand.`,
  centre: (h) => `You shoot ${h}, so he's putting you on the ${h} side, where the wall plays come to your forehand.`,
  offwing: (h) => `You shoot ${h}, so it's your off wing. Pucks on the wall will come to your backhand, but a one-timer from the circle comes straight onto your forehand.`,
  backhand: (h) => `You shoot ${h}, so every puck rimmed up those boards will land on your backhand, and the first pass out of your own end gets harder.`
};

const WON = {
  natural: 'It felt like you had played there all along. The puck kept coming to your forehand, and he has started to wonder why he ever had you on the other side.',
  centre: 'You didn\'t take a draw for three weeks and didn\'t miss it much. You were on the wall instead, and he liked the work you did there.',
  offwing: 'The one-timers were there. You scored off the seam twice in the first week, and the power play coach has started drawing plays for you on that side.',
  backhand: 'Your backhand got a workout. It took a week, but by the end your breakouts were clean, and he knows he can put you on either side now.'
};

/**
 * The event, or null if he is a goalie. `out` is the injured men's names,
 * which may be empty.
 */
export function offSideEvent(player, hand, out = []) {
  if (!player || player.pos === 'G') return null;
  const { to, fit } = offSideMove(player.pos, hand);
  const side = SIDE[to];
  const where = `${side} ${ROLE[to]}`;
  const who = out.length >= 2 ? `${out[0]} and ${out[1]} are both hurt`
    : out.length === 1 ? `${out[0]} is hurt`
      : 'Two of the regulars are hurt';
  return {
    title: `🔁 SHORT ON THE ${side.toUpperCase()} SIDE`,
    desc: `${who}, and the club is short on the ${side} side. The coach caught you after practice. He needs someone on the ${where} for the next few weeks, and he'd like it to be you. ${READ[fit](handWord(hand))}`,
    choices: [
      {
        label: `Play the ${where}`,
        subLabel: 'A few weeks somewhere new, and he won\'t forget who said yes.',
        isRisky: true,
        successChance: ODDS[fit],
        successFeedback: WON[fit],
        successEffect: { fanStatus: 10, ovr: 1, rel: { coach: 12, teammates: 8 } },
        failFeedback: 'It never clicked. You fought the puck for three weeks, and he moved you back as soon as the injured guys returned. He still noticed that you said yes.',
        failEffect: { fanStatus: -5, ovr: 0, rel: { coach: 5 } }
      },
      {
        label: 'Ask to stay where you are',
        subLabel: 'Tell him you help more on the side you know.',
        isRisky: false,
        feedback: 'He found somebody else. He didn\'t say anything about it, and he didn\'t need to.',
        effect: { fanStatus: 0, ovr: 0, rel: { coach: -8 } }
      }
    ],
    isMidSeasonEvent: true
  };
}
