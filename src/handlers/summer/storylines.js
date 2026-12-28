// WHAT CARRIES OVER FROM THE SEASON.
//
// The doctors' verdict on a career-ending injury, a falling-out with the other
// goaltender, the rehabilitation after a bad one, and a city running out of
// patience with its best player.
import { capFor } from '../../utils/contracts';
import { careerEndingVerdict, endingLabel } from '../../utils/injuries';
import { getFullTeamName } from '../../utils/appHelpers';
import { formatMoney } from '../../utils/gameHelpers';
import { getOpponentPool, tradeMarketOf } from '../../data/teams';
import { goaliePartner, roomFor } from '../../utils/roster';
import { seasonYear } from '../../utils/season';

// THE DOCTORS' VERDICT.
//
// A career-ending injury is a season-ending one in December and a verdict in
// June, straight after any parade. Nothing else in the summer happens: no
// offers, no camp, no new coach to meet. See utils/injuries.js.
export function doctorsVerdict({
  player, setActiveEvent, setPlayer, setScreen
}) {
  const lastInjury = (player.injuryHistory || []).slice(-1)[0];
  if (lastInjury?.careerEnding && lastInjury.season === (player.stats?.seasonsPlayed ?? 0) - 1) {
    setPlayer(p => ({ ...p, storylines: { ...(p.storylines || {}), endedByInjury: { key: lastInjury.key, label: endingLabel(lastInjury), age: lastInjury.age } } }));
    // His disability policy, if he kept one, pays out now.
    const payout = player.cover?.kind === 'pro' ? player.cover.amount : 0;
    setActiveEvent({
      title: '🩺 THE DOCTORS\' VERDICT',
      desc: careerEndingVerdict(lastInjury) + (payout ? ` Your disability policy pays out in full: ${formatMoney(payout)}.` : ''),
      choices: [
        { label: 'Announce your retirement', subLabel: 'Walk away while you still can.', isRisky: false,
          feedback: 'You told the room first, then everybody else. Nobody knew what to say, and neither did you.',
          effect: { fanStatus: 40, ovr: 0, money: payout }, action: 'FORCE_RETIRE' }
      ],
      isOffseasonEvent: true
    });
    setScreen('event');
    return;
  }
  return true;
}

// THE OTHER GOALTENDER.
//
// Two goalies on one club are the closest pair in the room and the only pair
// whose interests are directly opposed: there is one net. recordSeason moves
// his partner's trust against the split of starts every year, and this is
// where it surfaces, once it has gone far enough to be a thing rather than a
// mood. Nothing else in a dressing room works like this, which is why it is
// the only relationship that gets its own event.
export function otherGoaltender({
  currentLeague, isCurrentlyAmateur, player, setActiveEvent, setPlayer,
  setScreen
}) {
  if (player.pos === 'G' && !player.storylines?.netRift) {
    const myRoom = roomFor(player.rooms, player.team, player.league);
    const partner = goaliePartner(myRoom);
    if (partner && (partner.trust ?? 50) <= 28 && (partner.years || 0) >= 2) {
      // How a goalie who wants out gets out depends on where they are. A pro
      // has an agent and gets traded or sold, a college goalie has the
      // transfer portal, a North American junior's family asks for a trade,
      // and a European junior just moves clubs in the summer.
      const market = tradeMarketOf(currentLeague);
      const route = currentLeague === 'NCAA' ? 'college'
        : isCurrentlyAmateur ? (market ? 'naJunior' : 'euroJunior')
          : market === 'fees' ? 'euroPro' : 'naPro';
      const exit = {
        college: { why: "He's told people he'll enter the transfer portal if nothing changes.", stays: 'He played six weeks, went 11-4, and decided to stay.', leaves: "You said nothing. He entered the transfer portal in the spring and didn't say goodbye.", knew: 'He knew the depth chart when he committed. Say nothing.' },
        naJunior: { why: 'His family has been on the phone to the GM asking for a trade.', stays: 'He played six weeks, went 11-4, and the GM stopped taking calls about him.', leaves: "You said nothing. He was traded in November and didn't shake your hand on the way out.", knew: 'He knew the depth chart when he got here. Say nothing.' },
        euroJunior: { why: "He's been telling people he'll move to another club next season.", stays: 'He played six weeks, went 11-4, and decided to stay another season.', leaves: "You said nothing. He left for another club at the end of the season without saying goodbye.", knew: 'He knew the depth chart when he got here. Say nothing.' },
        euroPro: { why: 'His agent has been talking to other clubs about a move.', stays: 'He played six weeks, went 11-4, and signed his extension in March.', leaves: "You said nothing. He left for another club in November and didn't shake your hand on the way out.", knew: 'He knew what it was when he signed. Say nothing.' },
        naPro: { why: 'His agent has been briefing reporters about a club that would actually play him.', stays: 'He played six weeks, went 11-4, and signed his extension in March.', leaves: "You said nothing. He was traded in November and didn't shake your hand on the way out.", knew: 'He knew what it was when he signed. Say nothing.' }
      }[route];
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, netRift: true } }));
      setActiveEvent({
        title: '🥅 THE MAN AT THE OTHER END',
        desc: `You have taken the net off ${partner.name} for ${partner.years === 2 ? 'two years' : `${partner.years} years`} now, and he has spent them in a ball cap at the end of the bench. Goalies are supposed to be the closest two men in a room and you haven't had a real conversation since training camp. ${exit.why}`,
        choices: [
          { label: 'Go and talk to him', subLabel: 'Say the thing nobody in the room wants to say out loud.', isRisky: false, feedback: 'You drove to his place in July and the two of you had it out over three hours. The depth chart stayed the same, and the two of you have been fine since.', effect: { fanStatus: 0, ovr: 0, rel: { teammates: 18 } } },
          { label: 'Let him have the net for a stretch', subLabel: 'Tell the coach to run him for a month and take the games back after.', isRisky: true, successChance: 0.5, successFeedback: `${exit.stays} He has told anyone who will listen whose idea it was.`, successEffect: { fanStatus: 10, ovr: 0, rel: { teammates: 25, coach: -8 } }, failFeedback: 'He played six weeks and the coach liked what he saw rather more than you intended. You spent February earning your own net back.', failEffect: { fanStatus: -10, ovr: 0, rel: { coach: -12 } } },
          { label: isCurrentlyAmateur ? 'It\'s hockey' : 'It\'s a job', subLabel: exit.knew, isRisky: false, feedback: exit.leaves, effect: { fanStatus: 0, ovr: 1, rel: { teammates: -20 } } }
        ],
        isOffseasonEvent: true
      });
      setScreen('event');
      return;
    }
  }
  return true;
}

// THE REHABILITATION.
//
// The first beat of the summer for a man whose year ended on a stretcher. It
// sits here, after the playoffs, so the surgery and the recovery come in the
// summer and not in the same breath as the hit. The arc advances itself, so
// coming back into the summer for the next beat cannot show it twice and no
// stage of its own is needed.
export function rehabilitation({
  player, setActiveEvent, setPlayer, setScreen
}) {
  if ((player.storylines?.injury || 0) === 1) {
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, injury: 2 } }));
      setActiveEvent({
          title: '🏥 THE REHABILITATION',
          desc: `The rehab has taken the whole summer. Your physios have given you two options: the team's standard recovery plan, which the club pays for, or an experimental treatment in Germany that you pay for yourself.`,
          choices: [
              { label: 'Experimental rehab', subLabel: 'Fly to Germany and pay for the treatment yourself.', isRisky: true, successChance: 0.75, successFeedback: 'It worked. You came back feeling quicker and stronger than before the injury.', successEffect: { fanStatus: 20, ovr: 4, money: -100000 }, failFeedback: 'It did nothing. You lost the money and still feel a step slow.', failEffect: { fanStatus: 0, ovr: 1, money: -100000 } },
              { label: 'Standard rehab', subLabel: 'Stick with the team\'s recovery program, no cost, no guarantees.', isRisky: false, feedback: 'You\'re cleared to play, and you have lost a step.', effect: { fanStatus: 0, ovr: 1, money: 0 } }
          ],
          isOffseasonEvent: true
      });
      setScreen('event');
      return;
  }
  return true;
}

// THE CITY TURNS ON ITS BEST PLAYER.
//
// A fanbase does not stay patient forever, and when it runs out it does not
// pick the fourth-line centre. It picks the man on the biggest contract, and
// once that has gone on long enough the front office stops being able to
// ignore it. Toronto and Mitch Marner is the shape of it: years of the same
// ending, the same name on the radio every morning, and eventually a club
// that had no intention of moving him moving him anyway.
//
// What counts as a barren year is deliberately not "missed the playoffs". A
// first-round exit is the thing that actually wears a city down, because it
// keeps happening and keeps being described as progress. Twelve playoff
// games is two rounds won: anything short of that is another spring of the
// same conversation.
// Rounds won, because that is what a city counts. Reaching a conference
// final is a spring people remember fondly; anything short of it is the one
// they argue about on the radio all summer. Games played would have been the
// wrong measure twice over, since it cannot separate two sweeps from a long
// first-round loss and it reads zero for a man who watched from the box.
export function cityTurns({
  mark, marks, player, setActiveEvent, setPlayer, setScreen, setSeasonEvents
}) {
  const sourYear = (s) => !s.titleWon && (s.playoffRounds || 0) < 2;
  let barrenYears = 0;
  const histForSour = player.seasonHistory || [];
  for (let i = histForSour.length - 1; i >= 0; i--) {
      const s = histForSour[i];
      if (s.league !== 'NHL' || s.team !== player.team || !sourYear(s)) break;
      barrenYears++;
  }
  // A city that has had a parade is patient. Two quiet springs after three
  // Cups in a row is a dynasty getting old, and nobody calls the radio about
  // the man who won them. Each Cup he won here buys two years before the
  // barren ones start to count.
  const cupsHere = histForSour.filter(s => s.titleWon && s.team === player.team
      && (s.titleLeague || s.league) === 'NHL').length;
  barrenYears = Math.max(0, barrenYears - Math.min(8, cupsHere * 2));

  const sourStage = player.storylines?.fanSour || 0;
  const sourYearNum = seasonYear(player);
  // The highest-paid man in the room, which is the one qualification that
  // matters here. Priced off the cap rather than a written figure so it still
  // means the same thing in 2048.
  const isTheGuy = player.league === 'NHL' && player.ovr >= 84
      && (player.contract?.salary || 0) >= capFor(sourYearNum) * 0.055;

  // THE PATIENCE RUNNING OUT, A SUMMER AT A TIME.
  // Every barren spring from the second on costs him with the fans, a little
  // more each time, and the recap says so, so by the time the radio has his
  // name (the two events below) the slide is already there in his numbers.
  if (isTheGuy && barrenYears >= 2 && sourStage < 2 && !marks.sourDrip) {
      const drop = Math.min(45, 10 * (barrenYears - 1));
      setPlayer(p => ({ ...p, fanStatus: Math.max(0, (p.fanStatus || 0) - drop) }));
      setSeasonEvents(prev => [...prev, {
          title: '📻 THE CALLERS',
          feedback: barrenYears === 2
            ? 'Two springs in a row ended early, and the radio shows have started asking what the big contract is buying.'
            : barrenYears === 3
              ? 'Another early exit. Your name comes up on the radio before the coach\'s does now.'
              : `${barrenYears} springs in a row now. Some people in this city have stopped buying your jersey.`,
          effect: { fanStatus: -drop }
      }]);
      mark('sourDrip');
  }

  // A deep run buys the goodwill back, and so does a change of address. The
  // arc can run again somewhere else, from the beginning.
  if (sourStage > 0 && barrenYears === 0) {
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, fanSour: 0 } }));
  }

  if (isTheGuy && sourStage === 0 && barrenYears >= 3) {
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, fanSour: 1 } }));
      setActiveEvent({
          title: '📻 THE CITY HAS FOUND ITS NAME',
          desc: `${barrenYears} springs in a row now, and every one of them has ended the same way. The callers have stopped blaming the coach. They have your cap hit memorized, they have a shift of yours from a Tuesday in November on a loop, and for the first time there are people in this city who would rather watch somebody else wear your number.`,
          choices: [
              { label: 'Wear it', subLabel: 'Stand at your stall and say the losing is on you before anyone asks.', isRisky: false, feedback: 'You took it all on yourself in front of the cameras. The room won\'t forget that. The callers were back the next morning anyway.', effect: { fanStatus: -10, ovr: 0, rel: { teammates: 25, media: 20, coach: 10 } } },
              { label: 'Point at the roster', subLabel: 'Say out loud that one player can\'t be the whole problem.', isRisky: true, successChance: 0.40, successFeedback: 'You said what everyone in that room was thinking, and the front office spent a week answering for it instead of you.', successEffect: { fanStatus: 25, ovr: 0, rel: { media: 10, coach: -25, teammates: -10 } }, failFeedback: 'It came out as a franchise player blaming his teammates. The clip ran for four days.', failEffect: { fanStatus: -70, ovr: -1, rel: { teammates: -35, media: -25 } } },
              { label: 'Say nothing', subLabel: 'Stop doing any media that isn\'t mandatory and let it burn out.', isRisky: false, feedback: 'You went quiet. In this city silence reads as an admission, and the summer was long.', effect: { fanStatus: -35, ovr: 1, rel: { media: -20 } } }
          ],
          isOffseasonEvent: true
      });
      setScreen('event');
      return;
  }

  // A club can only be forced into trading a man it still has under contract.
  // With the deal expiring there is nothing to force: he walks in July and the
  // summer's own free agency is the story instead.
  // Four, not five. A top seed in this engine reaches its conference final
  // about three years in five, so five in a row at one club is a career that
  // never happens; the arc would have been written and never seen. Four is
  // rare for an elite club and perfectly ordinary for the one this story is
  // actually about: good enough to be there every April and not good enough
  // to do anything once it is.
  if (isTheGuy && sourStage === 1 && barrenYears >= 4 && (player.contract?.years || 0) >= 2) {
      const sourPool = (getOpponentPool('NHL') || []).filter(t => t.id !== player.team);
      const sourDest = sourPool[Math.floor(Math.random() * sourPool.length)] || { id: 'UNK', name: 'a club out west' };
      const sourDestName = getFullTeamName(sourDest.id, 'NHL') || sourDest.name;
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, fanSour: 2 } }));
      setActiveEvent({
          title: '🧨 THE FRONT OFFICE HAS RUN OUT OF ROAD',
          desc: `The GM asked you to meet him in his office. He didn't want to do this and he said so twice. The building is half empty by the third period, the season-ticket renewals are the worst they have been in a decade, and ownership has decided that something has to visibly change. ${sourDestName} have an offer on the table and he's asking you to let it happen, for the sake of the franchise.`,
          choices: [
              { label: 'Let it happen', subLabel: `Waive your protection and report to ${sourDestName}.`, isRisky: false, feedback: `You signed off on it. The statement went out at nine the next morning and by lunchtime half the city was thanking you and the other half was arguing about who they just lost.`, effect: { fanStatus: -30, ovr: 0, rel: { media: 10, coach: -5 } }, action: 'TRADE_REQUEST_ACCEPTED', actionData: { teamObj: sourDest, lg: 'NHL' } },
              { label: 'Refuse', subLabel: 'You have the protection in your deal. Make them live with the room they built.', isRisky: true, successChance: 0.45, successFeedback: 'You told him no and then you went out and had the best year of your life. By Christmas they were chanting your name again.', successEffect: { fanStatus: 60, ovr: 2, rel: { coach: -15, teammates: 15 } }, failFeedback: 'You told him no, and the whole miserable business followed you into the season. The boos started in the home opener.', failEffect: { fanStatus: -90, ovr: -2, rel: { coach: -30, media: -20 } } }
          ],
          isOffseasonEvent: true
      });
      setScreen('event');
      return;
  }
  return { barrenYears, isTheGuy };
}

// THE SUMMER WITH HIS BEST FRIEND. The linemate from the franchise duo
// (runPostSeasonFlow), once each: his wedding, and the ad the two of them are
// asked to do. Both are weeks out of a summer's training, so they come in the
// summer, before camp, while the two are still at the same club.
export function bestFriend({ mark, marks, player, setActiveEvent, setPlayer, setScreen }) {
  if (marks.friend) return true;
  mark('friend');
  const story = player.storylines || {};
  if (story.franchiseDuo !== 1 || !player.duoId || (story.duoTeam && story.duoTeam !== player.team)) return true;
  const friend = roomFor(player.rooms, player.team, player.league)?.men?.find(m => m.id === player.duoId);
  if (!friend) return true;

  if (!story.duoWedding && Math.random() < 0.3) {
    setPlayer(p => ({ ...p, storylines: { ...p.storylines, duoWedding: true } }));
    setActiveEvent({
        title: '💍 THE BEST MAN',
        desc: `${friend.name} is getting married this summer, and he asked you to be his best man. The wedding is in the middle of your summer training block, and your trainer wants you to skip it.`,
        choices: [
            { label: 'Be there', subLabel: 'Stand next to him and give the speech.', isRisky: false, feedback: `You stood next to ${friend.name} at the altar and gave a speech that had his grandmother in tears. Your training started a week late.`, effect: { fanStatus: 10, ovr: 0, money: 0, rel: { teammates: 25 } } },
            { label: 'Stay and train', subLabel: 'Send a gift and a video message.', isRisky: false, feedback: `You sent a gift and a video message. ${friend.name} said he understood, but he didn't call much that summer.`, effect: { fanStatus: 0, ovr: 1, money: 0, rel: { teammates: -15 } } }
        ],
        isOffseasonEvent: true
    });
    setScreen('event');
    return;
  }
  // The nickname the fans gave them sells.
  if (!story.duoAd && Math.random() < 0.25) {
    setPlayer(p => ({ ...p, storylines: { ...p.storylines, duoAd: true } }));
    setActiveEvent({
        title: '📺 THE NICKNAME SELLS',
        desc: `The nickname the fans gave you and ${friend.name} is on T-shirts all over the city, and a local car dealer wants the two of you in a TV ad. It's two days of filming in August, and the money is good.`,
        choices: [
            { label: 'Do it together', subLabel: 'Two days on set with your best friend.', isRisky: false, feedback: `You did eleven takes of the same line because ${friend.name} couldn't stop laughing. The ad runs during every home game, and people shout the line at you in the street.`, effect: { fanStatus: 25, ovr: 0, money: 60000, rel: { teammates: 8 } } },
            { label: 'Let him do it alone', subLabel: 'Summers are for training.', isRisky: false, feedback: `${friend.name} did it on his own and made it look easy. He sent you the cheque for dinner anyway.`, effect: { fanStatus: 0, ovr: 0, money: 0 } }
        ],
        isOffseasonEvent: true
    });
    setScreen('event');
    return;
  }
  return true;
}
