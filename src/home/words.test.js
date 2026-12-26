import assert from 'node:assert/strict';
import test from 'node:test';
import { eventTitle, oddsWord, say, titled } from './words.js';

test('titles', () => {
  assert.equal(eventTitle('📉 SENT DOWN TO THE AHL'), 'Sent Down to the AHL');
  assert.equal(eventTitle("🏒 YOUR UNCLE'S RINK"), 'Your Uncle’s Rink');
  assert.equal(eventTitle('🔥 RIVALRY NIGHT: VS THE LONDON KNIGHTS'), 'Rivalry Night');
  assert.equal(eventTitle('⬆️ UP TO THE UNDER-20s'), 'Up to the Under-20s');
  assert.equal(eventTitle('📉 9-GAME TRYOUT CONCLUDED'), '9-Game Tryout Concluded');
  assert.equal(eventTitle('The Endorsement Fork'), 'The Endorsement Fork');
  assert.equal(titled('Call everyone who got you here'), 'Call Everyone Who Got You Here');
  assert.equal(titled('Play it safe, and take the deal'), 'Play It Safe, and Take the Deal');
});
test('quotes and odds', () => {
  assert.equal(say(`"Head down," he said. You're back.`), '“Head down,” he said. You’re back.');
  assert.equal(oddsWord(0.5), 'Coin Flip');
});
