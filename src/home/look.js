// What the home pieces need to know about colours, apart from the pieces
// themselves (kit.jsx).
import { useAppContext } from '../AppContext';
import { clubLook } from '../utils/clubLook';

/** What a band in a club's colour needs on it: the colour, the words' and how quiet a quiet word is. */
export const ground = ({ bg, fg }) => ({ '--ground': bg, background: bg, color: fg, '--label': fg === '#FFFFFF' ? '76%' : '70%' });

/** The game's own blue, where there's no club yet. */
export const BLUE = { bg: '#1443C4', fg: '#FFFFFF', deep: { bg: '#0E318F', fg: '#FFFFFF' } };
export const INK = { bg: '#14120E', fg: '#FFFFFF', deep: { bg: '#14120E', fg: '#FFFFFF' } };

/** The colours of the club you're with. */
export const useLook = () => { const { player } = useAppContext(); return clubLook(player.team, player.league); };

/** The five attributes, in the order everything lists them, each in its colour. */
export const RATINGS = [
  ['shooting', 'Shooting', 'Reflexes', '#1F3B63'], ['skating', 'Skating', 'Position', '#2F6F7E'],
  ['physicality', 'Power', 'Agility', '#9A4F26'], ['hockeyIQ', 'Hockey IQ', 'Hockey IQ', '#6A3A55'],
  ['stamina', 'Stamina', 'Stamina', '#5C6238']
].map(([key, skater, goalie, hue]) => ({ key, hue, name: (g) => (g ? goalie : skater) }));
export const ratingOf = (key) => RATINGS.find(r => r.key === key);
