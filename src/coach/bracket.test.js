import test from 'node:test';
import assert from 'node:assert/strict';
import { getOpponentPool, getPlayoffRounds } from '../data/teams.js';
import { bracketTree } from '../utils/bracketTree.js';
import { asBracket, drawBracket, opponentIn, playRound, startRound } from './bracket.js';

test('the bracket on the screen follows the draw to the final, byes included', () => {
  for (const league of ['NHL', 'AHL', 'OHL', 'U20', 'LIIGA']) {
    const rounds = getPlayoffRounds(league).map(r => ({ name: r.name, bestOf: r.gamesPerMatchup || 7, teams: r.teams }));
    const ids = getOpponentPool(league).map(t => t.id), team = ids[0];
    let draw = drawBracket(league, ids, team);
    assert.ok(draw, league);
    const opts = (r) => ({ strengths: {}, per: 1, bestOf: rounds[r].bestOf });
    let r = startRound(draw, team);
    if (r) draw = playRound(draw, 0, opts(0));
    for (; r < rounds.length; r++) {
      const now = asBracket(draw, { rounds, round: r, league, team, series: null });
      assert.ok(now[r].some(m => [m.team1.id, m.team2.id].includes(team) && [m.team1.id, m.team2.id].includes(opponentIn(draw, r, team))), `${league} round ${r}`);
      const wins = Math.ceil(rounds[r].bestOf / 2);
      draw = playRound(draw, r, { ...opts(r), mine: { team, won: true, score: `${wins}-0` } });
    }
    const tree = bracketTree(asBracket(draw, { rounds, round: rounds.length, league, team }), k => Math.ceil(rounds[k].bestOf / 2));
    assert.ok([tree.left, tree.right].some(s => s.at(-1).teams[0]?.id === team), `${league} finalist`);
  }
});
