import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bracketTree, nextLine, playGame, seedMark, seriesWinner } from './bracketTree.js';

const T = (id, seed) => ({ id, seed });
const TBD = { id: 'TBD', name: 'TBD' };
const M = (a, b, wins1 = 0, wins2 = 0, more = {}) => ({ team1: a, team2: b, wins1, wins2, status: 'playing', ...more });
const four = () => 4;
const ids = (col) => col.teams.map(t => t?.id || null);
const say = (parts) => parts.map(p => p.text || p).join('');
const line = (bracket, r, rival, needs = four, reseed = false) =>
  say(nextLine({ bracket, activeRoundIndex: r, overallStatus: 'playing' }, 'ME', rival, needs, t => t.id, reseed));

const eight = () => [
  [M(T('A'), T('B'), 4, 1), M(T('C'), T('D'), 1, 2), M(T('E'), T('F'), 2, 2), M(T('ME'), T('G'), 3, 1)],
  [M(TBD, TBD), M(TBD, TBD)],
  [M(TBD, TBD)]
];

test('his side is on the left, wherever he was drawn', () => {
  const t = bracketTree(eight(), 'ME', four);
  assert.deepEqual(ids(t.left[0]), ['E', 'F', 'ME', 'G']);
  assert.deepEqual(ids(t.right[0]), ['A', 'B', 'C', 'D']);
});

test('a club is through as soon as it wins, and stays in its own slot', () => {
  const b = eight();
  assert.deepEqual(ids(bracketTree(b, 'ME', four).right[1]), ['A', null]);
  assert.equal(bracketTree(b, 'ME', four).last, 1);
  // The game puts his club first in a series; the drawing keeps the slot he came from.
  b[0][2] = M(T('E'), T('F'), 4, 2); b[0][3] = M(T('ME'), T('G'), 4, 1);
  b[1][1] = M(T('ME'), T('E'), 1, 0);
  assert.deepEqual(ids(bracketTree(b, 'ME', four).left[1]), ['E', 'ME']);
});

test('a play-in: the seeds with a bye wait in the second round', () => {
  const b = [
    [M(T('ME'), T('X'), 1, 0), M(T('Y'), T('Z'), 0, 2)],
    [M(T('S1'), TBD, 0, 0, { feed: 0 }), M(T('S4'), T('S5')), M(T('S2'), TBD, 0, 0, { feed: 1 }), M(T('S3'), T('S6'))],
    [M(TBD, TBD), M(TBD, TBD)], [M(TBD, TBD)]
  ];
  const needs = r => (r ? 4 : 2);
  const t = bracketTree(b, 'ME', needs);
  assert.deepEqual(ids(t.left[0]), [null, null, 'ME', 'X', null, null, null, null]);
  assert.deepEqual(ids(t.left[1]), ['S1', null, 'S4', 'S5']);
  assert.deepEqual(ids(t.right[1]), ['S2', 'Z', 'S3', 'S6']);
  assert.equal(line(b, 0, null, needs), 'Win and you play S1 next.');
  // Once the round is drawn he's team1, and the seed keeps its slot.
  b[0][0] = M(T('ME'), T('X'), 2, 0); b[1][0] = M(T('ME'), T('S1'), 1, 0, { feed: 0 });
  assert.deepEqual(ids(bracketTree(b, 'ME', needs).left[1]).slice(0, 2), ['S1', 'ME']);
});

test('a league that reseeds promises nothing before the next round is drawn', () => {
  const b = eight();
  assert.deepEqual(ids(bracketTree(b, 'ME', four, true).right[1]), [null, null]);
  assert.equal(line(b, 0, 'E', four, true), '');
});

test('the line under the bracket says who is next, rivals last', () => {
  const b = eight();
  assert.equal(line(b, 0, 'E'), "You'd play F or your rivals E next.");
  b[0][2] = M(T('E'), T('F'), 4, 2);
  assert.equal(line(b, 0, 'E'), 'Win and you play your rivals E next.');
  b[0][3] = M(T('ME'), T('G'), 4, 1); b[1] = [M(T('A'), T('C'), 2, 1), M(T('ME'), T('E'), 0, 0)];
  assert.equal(line(b, 0, 'E'), "You'll play your rivals E next.");
  assert.equal(line(b, 1, 'E'), "Beat E and you're in the final.");
  assert.equal(line(b, 1, null), "You'd play A or C in the final.");
  b[2] = [M(T('ME'), T('A'))];
  assert.equal(line(b, 2, 'E'), 'You put your rivals E out to get here.');
  assert.equal(line(b, 2, 'A'), "It's your rivals A for the title.");
  assert.equal(line(b, 2, null), '');
});

test('seeds read A1 and WC2 in the NHL and as a number elsewhere', () => {
  assert.deepEqual([seedMark('Metropolitan 3', 6), seedMark('WC2', 8), seedMark(null, 12), seedMark()], ['M3', 'WC2', '12', '']);
});

test('another series plays one game at a time and stops when it is won', () => {
  let m = M(T('A'), T('B'));
  for (let i = 0; i < 3; i++) m = playGame(m, 4, () => 0.9);
  assert.deepEqual([m.wins1, m.wins2, m.status], [3, 0, 'playing']);
  m = playGame(m, 4, () => 0.9);
  assert.equal(m.status, 'simulated');
  assert.equal(seriesWinner(m, 4).id, 'A');
});
