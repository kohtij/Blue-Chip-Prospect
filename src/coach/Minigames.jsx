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
import { StakesChip } from '../components/minigame/Shell';
import { Sides } from '../components/rink/sides';
import { COACH_CLIPS } from '../data/filmClips';
import { matchKits } from '../utils/kits';
import { TITLE_LG } from '../utils/ui';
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
  leave: 'BACK TO THE BENCH',
  late: "Too slow. The players are waiting, and you moved on."
};

function FilmGame({ onComplete, difficulty }) {
  // A coach's clips carry a longer question and longer answers, so they get
  // more time on the tape than a player's.
  return <FilmRoomGame onComplete={onComplete} difficulty={difficulty} pool={COACH_CLIPS} copy={FILM_COPY} clipTime={[15000, 12000]} />;
}

// ── Before each game: what it is and what it's worth ────────────────────────

// Which attribute a win raises (engine MINIGAME_ATTR), as the brief names it.
const WIN_ATTR = { film: 'Tactics', challenge: 'Game Management', whiteboard: 'Tactics', linechange: 'Game Management', pullgoalie: 'Game Management', matchups: 'Tactics' };

const COACH_GAMES = {
  film: { title: GAME_TITLES.film, blurb: 'Three clips of what they like to do, and the players are waiting to hear the plan.', read: 'Read each clip and make the call a coaching staff would make.', component: FilmGame },
  challenge: { title: GAME_TITLES.challenge, blurb: 'They just scored, and your video coach thinks the zone entry was offside.', read: "It's offside if the attacker has both skates past your blue line while the puck is still on it. He skates left to right. Scrub to the last frame with the puck on the line and check his back skate. A wrong challenge costs you a penalty.", component: ChallengeGame },
  whiteboard: { title: GAME_TITLES.whiteboard, blurb: "You've used your timeout, and you have thirty seconds to draw up a play.", read: "Their coverage is cheating one way, and one of your three has been left alone. Pick the play that finds him.", component: TimeoutGame },
  linechange: { title: GAME_TITLES.linechange, blurb: "You're protecting a lead, and every shift has to end with fresh legs coming on.", read: "Change once your man has dumped the puck in past their blue line, and before their defenceman gets to it. Not while your man still has it, even deep in their end, and not when they've picked it off and are coming back. Get two of the three right.", component: LineChangeGame },
  pullgoalie: { title: GAME_TITLES.pullgoalie, blurb: 'Down a goal with two and a half minutes left, and the extra attacker is your last card.', read: "Pull him when you have the puck in their end with between two minutes and one minute left. Not when they have it, and not in your own end. Too early and they have all the time in the world to score into the empty net. Wait past a minute and it's too late.", component: PullGoalieGame },
  matchups: { title: GAME_TITLES.matchups, blurb: "They have the last change tonight, and you're chasing the matchups every time they change.", read: 'Your checking line goes out against their top line, your fourth line against their checkers, and your top line against their fourth line. Never send a line that just came off. Get two of the three right.', component: MatchupsGame }
};

// In these two his club is on the road, in white: the other coach has the last
// change, and the man on the replay is theirs.
const ON_THE_ROAD = ['matchups', 'challenge'];

/** A game's brief, then the game, against opp or whoever's next in the league. */
export function CoachMinigame({ kind, stakes = 'Regular season', difficulty = 0.3, title, blurb, reward, onComplete, brief = null, team, league, opp }) {
  const [started, setStarted] = useState(false);
  const [clubs] = useState(() => matchKits(team, league, opp, !ON_THE_ROAD.includes(kind)));
  const g = COACH_GAMES[kind];
  const Game = g.component;
  // A screen with its own way of introducing the game (the playoffs, drawn
  // as the Memorial Cup) passes brief, and gets the game's words to use.
  if (!started && brief) return brief({ start: () => setStarted(true), title: title || g.title, blurb: blurb || g.blurb, read: g.read, reward: reward || WIN_ATTR[kind] });
  if (!started) {
    return (
      <div className="flex flex-col items-center text-center py-4 sm:py-8 fade-up">
        <StakesChip label={stakes} difficulty={difficulty} />
        <h2 className={`${TITLE_LG} mt-5`}>{title || g.title}</h2>
        <p className="mt-4 text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed">{blurb || g.blurb}</p>
        <p className="mt-3 text-sm text-[#8c96a8] max-w-xl leading-relaxed">{g.read}</p>
        <p className="mt-5 text-[10px] sm:text-xs font-black uppercase tracking-[0.2em] text-[#8c96a8]">
          A win adds <span className="text-[#22E748]">+1 {reward || WIN_ATTR[kind]}</span>
        </p>
        <button type="button" data-play onClick={() => setStarted(true)}
                className="mt-7 btn-primary py-4 px-10 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-[0.18em] transition-transform hover:scale-[1.03]">
          START
        </button>
      </div>
    );
  }
  return <div data-minigame={kind}><Sides.Provider value={clubs}><Game onComplete={onComplete} difficulty={difficulty} /></Sides.Provider></div>;
}
