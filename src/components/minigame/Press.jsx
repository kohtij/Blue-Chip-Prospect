/**
 * Anything pressed in a minigame. It answers as the finger or the mouse button
 * goes down: a click only comes when it's let go, a tenth of a second later,
 * and never for a second thumb. The click stays for a keyboard or a screen
 * reader, which send one with a detail of 0.
 */
export default function Press({ as: Tag = 'button', onPress, disabled, ...rest }) {
  const button = Tag === 'button' ? { type: 'button', disabled } : null;
  return (
    <Tag {...button} {...rest}
         onPointerDown={(e) => { if (e.button === 0 && !disabled) onPress(); }}
         onClick={(e) => { if (e.detail === 0 && !disabled) onPress(); }} />
  );
}
