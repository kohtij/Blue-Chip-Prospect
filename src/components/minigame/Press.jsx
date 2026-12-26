import { useContext } from 'react';
import { Still } from '../../utils/still';

/**
 * Anything pressed in a minigame. It answers as the finger or the mouse button
 * goes down, where a click waits for it to lift. It does nothing before the start.
 */
export default function Press({ as: Tag = 'button', onPress, disabled, ...rest }) {
  const still = useContext(Still);
  const off = disabled || still;
  const more = Tag === 'button' ? { type: 'button', disabled: off } : {
    role: 'button', tabIndex: off ? undefined : 0,
    onKeyDown: (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat && !off) { e.preventDefault(); onPress(); } }
  };
  return (
    <Tag {...more} {...rest}
         onPointerDown={(e) => { if (e.button === 0 && !off) onPress(); }}
         onClick={(e) => { if (e.detail === 0 && !off) onPress(); }} />
  );
}
