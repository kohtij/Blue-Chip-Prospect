// WHO'S WHOSE BROTHER, in a sentence, for the lines under the draft boards.
import { getFullTeamName } from './appHelpers';
import { ordinal, withTeamArticle } from './format';
import { brotherOf } from './world';

const club = (id, league) => withTeamArticle(getFullTeamName(id, league), league);

/**
 * One line for the first two families on a board, or null. Each row needs
 * worldId and name. thisYear leaves out a pick made this June, for a board
 * that's read before the draft.
 */
export function familyLine(player, rows, { thisYear = null } = {}) {
  const lines = [];
  const told = new Set();
  for (const r of rows) {
    const b = r.worldId ? brotherOf(player, r.worldId, r.name) : null;
    if (!b || told.has(r.name) || told.has(b.name)) continue;
    told.add(r.name); told.add(b.name);
    if (b.twin) lines.push(`${r.name} and ${b.name} are twins.`);
    else if (b.classmate) lines.push(`${r.name}'s older brother ${b.name} was in your draft year.`);
    else if (b.pick && b.draftYear !== thisYear) lines.push(`${r.name}'s older brother ${b.name} went ${ordinal(b.pick)} overall to ${club(b.draftedBy, 'NHL')} in ${b.draftYear}.`);
    else if (b.team) lines.push(`${r.name}'s older brother ${b.name} plays for ${club(b.team, b.league)}.`);
    if (lines.length === 2) break;
  }
  return lines.length ? lines.join(' ') : null;
}
