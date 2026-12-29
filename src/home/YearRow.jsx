// WHERE IN THE YEAR YOU ARE, over the events, camp and the deadline: from camp
// in September round to the summer after it. A demotion at camp and a call-up
// in December are two screens apart, and this is what says so.
import { useAppContext } from '../AppContext';
import { LEAGUE_CONFIG, deadlineInJanuary, tradeMarketOf } from '../data/teams';
import { clubLook } from '../utils/clubLook';
import { Steps } from './kit';

/** Which of the six he's in. The season's stages are the ones in handleTrain, the summer's in advanceToOffseason. */
function yearAt(player, { screen, over }) {
  if (player.offseason) return player.offseason.stage >= 4 ? 0 : 5;
  if (player.season) {
    const { stage, deadlineDone } = player.season;
    return deadlineInJanuary(player.league) ? (stage >= 2 ? 3 : deadlineDone ? 2 : 1) : Math.min(3, Math.max(1, stage || 1));
  }
  return over && screen !== 'preseason' ? 4 : 0;
}

export default function YearRow({ screen }) {
  const { player, seasonRecap, activeEvent } = useAppContext();
  const { team, league } = player;
  const games = LEAGUE_CONFIG[league]?.games || 82;
  // The nine-game trial and the first call-up are in October, before anything else.
  const first = player.trial ? player.trial.segment?.games || 9 : player.debut ? 1 : null;
  // The letters are handed out at camp, a stage before camp itself.
  const at = screen === 'event' && /LEADERSHIP GROUP|THE CAPTAINCY/.test(activeEvent?.title) && player.offseason ? 0 : yearAt(player, { screen, over: !!seasonRecap });
  const steps = [
    first ? { name: 'October', short: 'Oct', sub: `Game ${first}` } : { name: 'September', short: 'Sep', sub: 'Camp' },
    // How far in: the shares of the schedule handleTrain plays before each stop.
    { name: 'December', short: 'Dec', sub: `Game ${Math.round(games * 0.4)}` },
    ...(deadlineInJanuary(league) ? [
      { name: 'January', short: 'Jan', sub: 'Deadline' },
      { name: 'February', short: 'Feb', sub: `Game ${Math.round(games * 0.77)}` }
    ] : [
      { name: 'February', short: 'Feb', sub: `Game ${Math.round(games * 0.6)}` },
      { name: 'March', short: 'Mar', sub: tradeMarketOf(league) ? 'Deadline' : 'Stretch' }
    ]),
    // An event here is from the last games before them.
    { name: 'April', short: 'Apr', sub: at === 4 ? 'Run-In' : 'Playoffs' },
    { name: 'June to August', short: 'Jun-Aug', sub: 'Summer' }
  ];
  return <div data-still className="home"><Steps steps={steps} at={at} look={clubLook(team, league)} /></div>;
}
