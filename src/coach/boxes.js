// A perk or a cost as the coach's screens print it: "+8 OWNER" is +8 over
// Owner. The names say what the number is of (labels.js), so the unit goes.
import { titled } from '../home/words';
import { boss } from './data';

const box = ({ name, effect }, bad) => ({ v: effect && String(effect).split(' ')[0], l: /^[a-z]/.test(name) ? boss(name) : titled(boss(name)), bad });
export const boxes = ({ perks = [], flaws = [] } = {}) => [...perks.map(p => box(p)), ...flaws.map(f => box(f, true))];

const WORD = { TEAM: 'team', ROOM: 'room', PLACES: 'places', PLACE: 'place' };
/** The same on a job offer: [what it is, what it's worth]. */
export const offerRow = ({ name, effect }) => {
  const [n, unit] = String(effect || '').split(' ');
  return [boss(name), WORD[unit] && !new RegExp(`\\b${WORD[unit]}\\b`, 'i').test(name.split(',')[0].split(' ').at(-1)) ? `${n} ${WORD[unit]}` : n];
};
