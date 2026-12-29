// THE COACH'S MINIGAMES.
//
// Six tests of what a coach knows, drawn on the same ice and in the same
// frame as the player career's games (components/rink, components/minigame):
//
//   film        the film room, with a coach's clips: read their system, call the counter
//   challenge   the coach's challenge: scrub the replay, then challenge or let it stand (ChallengeGame)
//   whiteboard  a timeout: read their coverage and draw up the play that beats it (TimeoutGame)
//   linechange  change on the fly: send the next line out when the puck is deep (LineChangeGame)
//   pullgoalie  pull the goalie: get the extra man on at the right moment (PullGoalieGame)
//   matchups    the matchups: send the right line out against theirs (MatchupsGame)
//
// Each takes onComplete(won) and a difficulty from 0 to 1, as the player
// career's games do.
import { useState } from 'react';
import FilmRoomGame from '../components/FilmRoomGame';
import { GameFrame } from '../components/minigame/Shell';
import { SHAPES } from '../components/minigame/frame';
import { Sides } from '../components/rink/sides';
import { COACH_CLIPS } from '../data/filmClips';
import { matchKits } from '../utils/kits';
import { clubLook, crestOn } from '../utils/clubLook';
import ChallengeGame from './ChallengeGame';
import LineChangeGame from './LineChangeGame';
import MatchupsGame from './MatchupsGame';
import PullGoalieGame from './PullGoalieGame';
import TimeoutGame from './TimeoutGame';
import { GAME_TITLES } from './minigameLogic';

// ── The film room, a coach's clips ──────────────────────────────────────────
const FILM_COPY = {
  three: 'Three from three. The room watched you take their system apart, and they believe in the plan.',
  two: 'You found what mattered, and the players went out knowing what to do.',
  fail: "You didn't find much on the tape, and the players could tell.",
  late: "Too slow. The players are waiting, and you moved on."
};

function FilmGame({ onComplete, difficulty }) {
  // A coach's clips carry a longer question and longer answers, so they get
  // more time on the tape than a player's.
  return <FilmRoomGame onComplete={onComplete} difficulty={difficulty} pool={COACH_CLIPS} copy={FILM_COPY} clipTime={[15000, 12000]} />;
}

const COACH_GAMES = {
  film: { Play: FilmGame, story: 'Watch three clips of what they like to do, and pick the play that beats each one. Get two right and you win.' },
  challenge: { Play: ChallengeGame, story: 'They just scored, and your video coach thinks the zone entry was offside. Find the last frame with the puck on the line and look at his back skate. A wrong challenge costs you a penalty.' },
  whiteboard: { Play: TimeoutGame, story: 'Pick a play before the time runs out. Their coverage leans one way, and one of your three players is open.' },
  linechange: { Play: LineChangeGame, story: 'Change once your man has dumped it in deep and before their defenceman gets to it. Two of the three have to be right.' },
  pullgoalie: { Play: PullGoalieGame, story: 'You’re a goal down. Pull your goalie when you have the puck in their end. You get one chance.' },
  matchups: { Play: MatchupsGame, story: 'Send the Shutdown line against their top line, your Grinders against their checking line, and your Scorers against their fourth line. Never send a line that just came off.' }
};

// In these two his club is on the road, in white: the other coach has the last
// change, and the man on the replay is theirs.
const ON_THE_ROAD = ['matchups', 'challenge'];

/** The game behind its way in, then the game, against opp or whoever's next in the league. versus is their name, on the panel. lead sets the scene, where there's room. */
export function CoachMinigame({ kind, stakes = 'Regular Season', difficulty = 0.3, title, lead, onComplete, team, league, opp, versus }) {
  const [started, setStarted] = useState(false);
  const [clubs] = useState(() => matchKits(team, league, opp, !ON_THE_ROAD.includes(kind)));
  const { Play, story } = COACH_GAMES[kind], club = clubLook(team, league);
  return (
    <div data-minigame={started ? kind : undefined}>
      <Sides.Provider value={clubs}>
        <GameFrame name={title || GAME_TITLES[kind]} story={story} lead={lead} when={stakes} club={club} versus={versus && { name: versus, crest: crestOn(opp, league, club.fg === '#FFFFFF') }} shape={SHAPES[kind]}
                   started={started} onStart={() => setStarted(true)} onComplete={onComplete}>
          {(done) => <Play onComplete={done} difficulty={difficulty} />}
        </GameFrame>
      </Sides.Provider>
    </div>
  );
}
