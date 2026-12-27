// How a night at a tournament went, in the words of somebody who was there.
// {play} is the play he picked, by name. The score and his own line stand
// beside it, so none of these says anything about goals.
import { titled } from '../home/words';

const SKATER = {
  won: [
    "You called {play} on your second shift and they looked like they'd never seen it before. You kept going back to it until the horn.",
    '{play} was there all night. Somebody on their bench was yelling about it by the second period, and it didn’t help them.',
    'Their coach burned his timeout trying to sort out {play}. It worked again on the very next shift.',
    'You got a good look off {play} early, so you ran it again, and then again. They never got a stick on it.',
    "Whatever their video guy showed them this morning, it wasn't {play}.",
    'It was ugly for ten minutes. Then {play} started working and the ice opened up for everybody.',
    'Your linemates were laughing on the way back to the bench. {play} isn’t supposed to be that easy.',
    "They were ready for a lot of things tonight. {play} wasn't one of them.",
    'Their defence kept backing off, so you kept running {play} right at them.',
    'The first try at {play} went nowhere. The second one worked, and they chased the game from there.',
    'The boys wanted {play} and you gave them {play}. You could hear the singing from the parking lot.',
    'One of their defencemen asked you in the handshake line where {play} came from. You told him summer hockey.',
    "You weren't sure about {play} in the warm-up. By the first intermission nobody wanted to run anything else."
  ],
  read: [
    'They knew {play} was coming. Every time you started it, two of them were already standing there.',
    'Their centre was waiting for {play} before you’d even made up your mind.',
    '{play} was on their video, no question. You tried it three times and got nothing out of any of them.',
    'You could hear their bench call out {play} before the puck got to you. It was that kind of night.',
    'You went to {play} and they took it away. By the third you were just throwing pucks at the net.',
    'Somebody over there had done his homework. You’d given up on {play} by the first intermission.',
    'You stayed with {play} too long, and the coach said so on the way off the ice.',
    'They’d seen {play} before, and they didn’t give you an inch of it.'
  ]
};
const GOALIE = {
  won: [
    'You trusted {play} from the first shot, and it held up until the last one.',
    'They spent all night looking for a way past {play} and never found one they liked.',
    'Two early stops with {play}, and you could see their shooters start to think about it.',
    '{play} was the right read. Their best chance of the night hit you square in the chest.',
    'Your goalie coach had {play} circled this morning. He was pointing at you from the bench after the horn.',
    'They kept trying the same thing, so you kept going to {play}.',
    '{play} took away the shot they wanted, and they had to settle for worse ones.',
    'It got loud in front of you in the third. {play} got you through it, and your defence cleaned up the rest.',
    "Whatever their video guy had on you, it wasn't {play}.",
    'You could hear them on the bench asking each other what to do about {play}.',
    'Their top scorer broke his stick over the crossbar in the second. {play} will do that to a man.'
  ],
  read: [
    'They’d watched {play} on video, and they shot around it all night.',
    'They knew exactly where you’d be. The first one came right off {play}.',
    'You went to {play} and they waited you out. It took them about a period to figure out they could keep doing it.',
    'They wanted you to try {play}. The puck was going the other way before your feet were set.',
    '{play} was the one thing they’d worked on in practice, and you could tell.',
    'You got caught in {play} at the worst possible time.'
  ]
};
const RESCUED = [
  'They had {play} scouted and took it away, and you still found a way to win it.',
  '{play} got you nowhere. Then it came down to one play, and you made it.',
  'They sat on {play} all night and it nearly sent you home. You got one last chance and you took it.',
  'Nothing came of {play}. You’ll remember the end of this one a lot longer than the rest of it.'
];

/** The line for a game he played. at counts on through the tournament, so nothing is said twice in one. */
export function nightLine({ goalie, clean, rescued, play, at }) {
  const list = rescued ? RESCUED : (goalie ? GOALIE : SKATER)[clean ? 'won' : 'read'];
  // "Butterfly, seal the ice" is the Butterfly in a sentence.
  return list[at % list.length].replaceAll('{play}', titled(play.split(',')[0]));
}
