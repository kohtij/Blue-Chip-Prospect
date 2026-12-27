// Which division his country plays in this year, at the Worlds or, with
// context 'wjc', at the World Juniors. See utils/iihf.js.
import { divisionOf } from './iihf';
import { seasonYear } from './season';

export const resolveNatDivision = (player, context = null, year = seasonYear(player)) => divisionOf(player, context, year);
