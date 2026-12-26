// One of the player's minigames on its page, by its kind. App hands the games
// down, loaded when they're first needed.
import { useAppContext } from '../../AppContext';
import { Sides } from '../rink/sides';
import { GameFrame } from './Shell';
import { SHAPES } from './frame';

export default function LivePlay({ type, clubs, difficulty, six, ...frame }) {
  const {
    BreakawayGame, BreakoutGame, CreaseGame, DeflectionGame, DekeGame, FaceoffGame, FilmRoomGame, OneTimerGame,
    OpenIceHitGame, ReboundGame, ScreenedShotGame, ShootoutGame, ShotBlockGame, ZoneBattleGame, player
  } = useAppContext();
  const Play = {
    shootout: ShootoutGame, faceoff: FaceoffGame, crease: CreaseGame, film: FilmRoomGame, deflect: DeflectionGame,
    block: ShotBlockGame, breakaway: BreakawayGame, onetimer: OneTimerGame, breakout: BreakoutGame, screened: ScreenedShotGame,
    zone_battle: ZoneBattleGame, hit: OpenIceHitGame, deke: DekeGame, rebound: ReboundGame
  }[type];
  if (!Play) return null;
  return (
    <Sides.Provider value={clubs}>
      <GameFrame shape={SHAPES[type]} {...frame}>
        {(onComplete) => <Play player={player} difficulty={difficulty} clubs={clubs} six={six} onComplete={onComplete} />}
      </GameFrame>
    </Sides.Provider>
  );
}
