// What the game keeps about a retired player who has taken up coaching. It
// lives on player.coach, so the career save carries it.

export const canCoach = (player) => player?.age >= 25;

/** A coach's first day. A well-known name gets a small head start. */
export const makeCoachRecord = ({ fanStatus, year }) => ({
  ovr: 50,
  reputation: 20 + Math.round((fanStatus || 0) / 10),
  since: year,
  seasons: 0,
  archetype: null,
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
