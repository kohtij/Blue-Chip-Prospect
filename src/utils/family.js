// WHO'S WHOSE BROTHER, and how he knows the men around him, in a sentence.
import { getFullTeamName } from './appHelpers';
import { ordinal, withTeamArticle } from './format';
import { BROTHER_ID, brotherOf, fatherOf, worldMan } from './world';

const playedInNhl = (dad) => `played ${dad.nhl} seasons in the NHL${dad.team ? `, the last of them with ${club(dad.team, 'NHL')}` : ''}`;
const club = (id, league) => withTeamArticle(getFullTeamName(id, league), league);

/**
 * One line for the first two families on a board, or null: brothers, and the
 * sons of men who played in the NHL. Each row needs
 * worldId and name. thisYear leaves out a pick made this June, for a board
 * that's read before the draft.
 */
export function familyLine(player, rows, { thisYear = null } = {}) {
  const lines = [];
  const told = new Set();
  for (const r of rows) {
    const b = r.worldId ? brotherOf(player, r.worldId, r.name) : null;
    const dad = !b && r.worldId ? fatherOf(player, r.worldId, r.name) : null;
    if (dad) lines.push(`${r.name}'s father ${dad.name} ${playedInNhl(dad)}.`);
    if (lines.length === 2) break;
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

/**
 * How he knows a man in his room, or null: short for a label, line for a
 * sentence. near is how many picks apart they went, for a man from his draft.
 */
export function howYouKnow(player, man) {
  if (!man) return null;
  if (man.worldId === BROTHER_ID) return { short: 'Your brother', line: "He's your brother." };
  if (man.with) {
    const where = getFullTeamName(man.with.team, man.with.league);
    return { old: true, short: `Old teammate, ${where}`, line: `You were teammates with ${club(man.with.team, man.with.league)}.` };
  }
  const peer = man.peerId && player.classDraftYear === player.draftYear ? (player.peers || []).find(p => p.id === man.peerId) : null;
  const pick = peer?.pick || (man.draftYear === player.draftYear ? man.pick : null);
  if (pick && player.draftPick && pick !== player.draftPick) {
    const n = Math.abs(pick - player.draftPick);
    const apart = `${n} pick${n === 1 ? '' : 's'} ${pick < player.draftPick ? 'before' : 'after'} you`;
    return n <= 40 ? { near: n, short: `Went ${apart}`, line: `He went ${apart} in the ${player.draftYear} draft.` }
      : { near: n, short: `Your draft year, ${ordinal(pick)} overall`, line: `He went ${ordinal(pick)} overall in your draft.` };
  }
  const b = man.worldId ? brotherOf(player, man.worldId, man.name) : null;
  const dad = man.worldId ? fatherOf(player, man.worldId, man.name) : null;
  if (dad) return { short: `Son of ${dad.name}`, line: `His father ${dad.name} ${playedInNhl(dad)}.` };
  if (b?.team) return { short: `${b.twin ? 'Twin' : 'Brother'} ${b.name} plays for ${club(b.team, b.league)}`, line: `His ${b.twin ? 'twin' : 'brother'} ${b.name} plays for ${club(b.team, b.league)}.` };
  return null;
}

/** His own relative, for the dashboard: a name, who he is, and a line on him. */
export function relativeRow(player) {
  const f = player.family;
  if (!f) return null;
  if (f.kind !== 'brother') return { name: f.name, tag: f.kind === 'father' ? 'Your father' : 'Your uncle', line: f.kind === 'father' ? `Played ${f.gp} NHL games, most of them for ${club(f.team, 'NHL')}` : 'Runs a rink back home' };
  const tag = `Your ${f.gap < 0 ? 'younger' : 'older'} brother`;
  const b = worldMan(player, BROTHER_ID);
  if (!b) return { name: f.name, tag, line: 'Out of the game now' };
  const s = b.season;
  const at = b.now?.team ? b.now : s;
  const line = !s ? `${b.age} years old, still in minor hockey`
    : `${club(at.team, at.league)}, ${b.pos === 'G' ? `${s.wins} wins` : `${s.pts} points`} last season`;
  return { name: f.name, tag, line: `${line.charAt(0).toUpperCase()}${line.slice(1)}${b.pick ? `. Drafted ${ordinal(b.pick)} overall` : ''}` };
}
