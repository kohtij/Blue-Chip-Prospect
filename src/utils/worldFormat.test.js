import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pack, unpack } from './worldFormat.js';

const season = { league: 'QMJHL', team: 'RIM', gp: 64, g: 31, a: 40, pts: 71, sho: 0, wins: 0, losses: 0, otl: 0, saves: 0, shots: 0, pm: -12, avgToi: 18.125 };
const man = {
  id: 100, bro: null, name: 'Jean-Philippe Bellefeuille', nat: 'CAN', pos: 'LW', age: 18, ovr: 66, peak: 84, peakAge: 25, scoutBias: -3.625,
  letter: 'A', juniorLeague: 'QMJHL', juniorTeam: 'RIM', pick: 224, draftedBy: 'MTL', draftYear: 2031, nhl: 3, dad: 2, now: { league: 'NHL', team: 'MTL' }, season
};
const goalie = {
  ...man, id: 70000, bro: 100, name: 'Mikko Hakkarainen', nat: 'FIN', pos: 'G', pick: null, draftedBy: null, draftYear: null, juniorTeam: null, nhl: 0, dad: null, now: null,
  season: { ...season, g: 0, a: 0, pts: 0, pm: 0, gp: 40, saves: 1100, shots: 1210, wins: 20, losses: 14, otl: 6, sho: 4, avgToi: 60 }
};
const rookie = { ...man, id: 101, name: 'Tyler Whitfield', season: null, pick: null, draftedBy: null, draftYear: null };

test('a world comes back from its save as it went in', () => {
  const world = { id: 'abc', season: 3, drafted: true, nextId: 70001, men: [man, goalie, rookie], retired: [{ season: 3, id: 7, name: 'Al Testing', nat: 'CAN', pos: 'C', age: 38, nhl: 17, league: 'NHL', team: 'BOS', letter: 'C' }] };
  assert.deepEqual(unpack(pack(world)), world);
});

test('a player is a few dozen bytes', () => {
  const men = Array.from({ length: 1000 }, (_, i) => ({ ...man, id: i + 100 }));
  assert.ok(pack({ id: 'x', season: 0, men }).byteLength / 1000 < 60);
});

test('a name outside the lists comes back as it was', () => {
  const men = [man, { ...man, id: 99, name: 'Wayne van der Nobody' }];
  assert.deepEqual(unpack(pack({ id: 'x', season: 0, men })).men, men);
});
