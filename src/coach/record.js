// What the game keeps about a retired player who has taken up coaching. It
// lives on player.coach, so the career save carries it.

export const canCoach = (player) => player?.age >= 25;

// The five kinds of coach as the creation screen lists them, here rather than
// read from data.js so the first page doesn't load the whole coaching career.
export const COACH_TYPES = [
  { id: 'tactician', name: 'Tactician', line: 'Your system does more. The room is slow to buy in.' },
  { id: 'players', name: "Players' Coach", line: 'The room starts higher and falls slower. Your system does less.' },
  { id: 'taskmaster', name: 'Taskmaster', line: 'A jump in your first two seasons at a club. The room wears down after that.' },
  { id: 'developer', name: 'Developer', line: 'Young rosters play up. Veteran rosters respond less.' },
  { id: 'benchboss', name: 'Bench Boss', line: 'Better odds in game moments and the playoffs. Little help before them.' }
];

/**
 * A coach's first day. A well-known name gets a small head start. archetype is
 * set for a man who went straight to the bench and picked it on the way in.
 */
export const makeCoachRecord = ({ fanStatus, year, archetype = null }) => ({
  ovr: 50,
  reputation: 20 + Math.round((fanStatus || 0) / 10),
  since: year,
  seasons: 0,
  archetype,
  job: null,
  history: [],
  // The three bars on the card, 0 to 100.
  room: 55,
  owner: 60,
  press: 50,
  // Where he is in the coaching year, so a reload lands him back there.
  phase: 'archetype',
  offers: [],
  season: null,
  // When he last had each event, so a season doesn't repeat the last few.
  seen: {},
  review: null
});
