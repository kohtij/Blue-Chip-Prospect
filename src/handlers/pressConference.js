// THE PRESS CONFERENCE.
//
// Three questions, an answer picked for each, and what the room made of them.
//
// Each one is handed what it reads from App (`app` in App.jsx) and returns
// the handler itself.
import { applyOvrDelta, fanGain, recomputeOvr } from '../utils/gameHelpers';

/** How many of his answers were the kind each question was after. */
export const pressHits = (press) => press.answers.filter((ans, i) => ans === press.journalists?.[i]?.id).length;

export const handlePressAnswer = ({
  activePress, setActivePress
}) => (vibeId) => {
  const answers = [...activePress.answers, vibeId];
  // After the third answer the last question stays up and the verdict comes
  // up over it (see PressScreen).
  setActivePress({ ...activePress, answers, currentQ: Math.min(answers.length, 2) });
};

export const handleEndPress = ({
  activeEvent, activePress, minigameContext, playerRef, proceedToNextScreen,
  setPlayer, setSeasonEvents, unlockAchievement
}) => () => {
  const player = playerRef.current; // the live player, see setPlayer
  const hits = pressHits(activePress);
  
  if (hits === 3) unlockAchievement('press_master');
  if (hits === 0) unlockAchievement('press_disaster');
  
  // What the room took away from it: how many answers landed, what the room
  // made of it, and what it cost, in that order.
  let fanDelta, mediaDelta, resultText, ovrDelta = 0, coachDelta = 0;
  if (hits === 3) {
    fanDelta = 15; ovrDelta = 1; mediaDelta = 15; coachDelta = 5;
    resultText = 'Three questions, three answers that landed. You read the room every time and gave them the quote they came for, and the write-ups the next morning were about you rather than about anything you had to walk back.';
  } else if (hits === 2) {
    fanDelta = 5; mediaDelta = 5;
    resultText = 'Two of the three landed. One answer went somewhere the room wasn\'t expecting and a couple of them led with that, but nothing in it needed correcting and you came out of it fine.';
  } else if (hits === 1) {
    fanDelta = -5; mediaDelta = -5;
    resultText = 'One of the three landed. The other two came out flat and the room stopped writing halfway through. Nothing damaging, but nobody left with anything either.';
  } else {
    fanDelta = -15; ovrDelta = -1; mediaDelta = -15; coachDelta = -10;
    resultText = 'You misread all three. The clips went round by the evening with your name on them, the coach was asked about it before you had left the building, and you\'ll be answering for this one for a while.';
  }

  setSeasonEvents(prevEvents => [...prevEvents, {
    title: '🎙️ The press conference',
    setup: `Three questions from the beat, and you read ${hits === 0 ? 'none' : hits} of them right.`,
    feedback: resultText,
    effect: { fanStatus: fanDelta, ovr: ovrDelta, money: 0 }
  }]);

  const withOvr = applyOvrDelta(player, ovrDelta);
  const updatedPlayer = { 
    ...withOvr, fanStatus: fanGain(withOvr.fanStatus, fanDelta), ovr: recomputeOvr(withOvr),
    relationships: {
      ...withOvr.relationships,
      media: Math.min(100, Math.max(0, (withOvr.relationships?.media ?? 50) + mediaDelta)),
      coach: Math.min(100, Math.max(0, (withOvr.relationships?.coach ?? 50) + coachDelta))
    }
  };
  
  setPlayer(updatedPlayer);
  proceedToNextScreen(activeEvent, minigameContext, updatedPlayer); 
};
