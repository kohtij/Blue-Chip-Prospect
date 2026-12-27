// THE PART OF THE TABLE AN OWNER LOOKS AT. The playoffs are drawn by division
// in the NHL and the leagues under it, and by conference in junior and the
// KHL, so that's where he's asked to finish. A league that's one table has the
// whole of it. The rest of the game still counts in places in the league: one
// place in eight is worth more of them than one in fourteen (gap).
import { getOpponentPool, getTeamData } from '../data/teams';
import { placeIn } from '../utils/leagueState';

const SIDE = { East: 'Eastern', West: 'Western', US: 'U.S.', BC: 'B.C.' };
export function goalGroup(league, team) {
  const me = getTeamData(team, league);
  if (!me) return null;
  const pool = getOpponentPool(league) || [];
  const count = (k) => pool.filter(t => t[k] === me[k]).length;
  const by = me.div && count('div') >= 7 ? 'div' : me.conf ? 'conf' : me.div ? 'div' : null;
  if (!by || count(by) === pool.length) return null;
  const name = by === 'conf' ? `${SIDE[me.conf] || me.conf} Conference` : `${['US', 'BC'].includes(me.div) ? SIDE[me.div] : me.div} Division`;
  return { by, id: me[by], name, size: count(by) };
}
const inGoal = (goal, league) => (id) => getTeamData(id, league)?.[goal.by] === goal.id;
/** A place in the league as a place in that part of it. rows is the table, best first. */
export const goalTarget = (goal, { league, team, rows, place }) =>
  Math.min(goal.size - 1, 1 + rows.map(r => r.id).filter(id => id !== team).slice(0, place - 1).filter(inGoal(goal, league)).length);
/** Where he stands against the target: his place, out of how many, and how many league places short of it he is (gap, under zero when he's ahead). */
export function goalNow(season, table) {
  const { goal, league, team, target } = season;
  const place = goal ? table.filter(r => inGoal(goal, league)(r.id)).findIndex(r => r.id === team) + 1 : placeIn(table, team);
  const off = place - target;
  return { place, size: goal?.size ?? season.size, target, name: goal?.name || null, gap: goal ? Math.sign(off) * Math.round(Math.abs(off) * Math.min(1.5, Math.max(1, 12 / goal.size))) : off };
}
