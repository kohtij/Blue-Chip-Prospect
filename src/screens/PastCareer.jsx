import { useState } from 'react';
import { lazyScreen } from '../utils/lazyScreen';
import RetirementScreen from './RetirementScreen';

const CoachRetirement = lazyScreen(() => import('../coach/CoachRetirement'));

/**
 * A finished career, opened again from the Hall of Records: his send-off, and
 * the coaching one if he went on to the bench. past is { player, coach }, each
 * the career as it was the day it ended. App hands both screens that player in
 * place of the live one.
 */
export default function PastCareer({ past, onBack }) {
  // A man who went straight to the bench has only the one.
  const [coaching, setCoaching] = useState(!past.player);
  const turn = (to) => { setCoaching(to); window.scrollTo(0, 0); };
  return (
    <>
      {coaching ? (
        <CoachRetirement player={past.coach} coach={past.coach.coach} past={{ onBack, onOther: past.player ? () => turn(false) : null }} />
      ) : <RetirementScreen past={{ onBack, onOther: past.coach ? () => turn(true) : null }} />}
    </>
  );
}
