// THE SCORE ACROSS THE TOP OF A PLAYOFF GAME, the player's and the coach's: two
// clubs in their colours, with the wins or the goals toward the middle. The seed
// has a strip of its own, down the outside on the web and along the
// foot on a phone.
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { Crest } from './kit';
import { ground } from './look';

// Darker under white words, lighter under black ones, so the seed can be read either way.
const shadeOf = (look) => (look.fg === '#FFFFFF' ? 'rgb(0 0 0 / .26)' : 'rgb(255 255 255 / .3)');

/** club is { team, league, seed, note }: a note is words, OHL champions, where there's no seed. */
function Half({ club, n, flip }) {
  const { team, league, seed, note } = club, look = clubLook(team, league), foot = seed || note, shade = shadeOf(look);
  return (
    <div className={`flex-1 min-w-0 h-[132px] web:h-[clamp(84px,10.5svh,130px)] flex flex-col ${flip ? 'web:flex-row-reverse bleed-right' : 'web:flex-row bleed-left'}`} style={ground(look)}>
      {seed && <b aria-label={`Seed ${seed.replace('#', '')}`} className={`max-web:hidden head w-[84px] shrink-0 flex items-center justify-center text-[24px] leading-none ${flip ? 'bleed-right' : 'bleed-left'}`} style={{ '--ground': shade, background: shade }}>{seed}</b>}
      <div className={`flex-1 min-w-0 flex items-center justify-center gap-3 web:gap-11 ${flip ? 'flex-row-reverse' : ''}`}>
        <Crest team={team} league={league} on={look} className="w-[60px] h-[54px] web:w-[130px] web:h-[80%]" />
        {note && <p className={`max-web:hidden text-[17px] leading-[1.2] font-bold ${flip ? 'text-right' : ''}`}>{note}</p>}
        {n != null && <span className="worn text-[84px] web:text-[clamp(84px,10.5svh,130px)] leading-[.8] min-w-[52px] web:min-w-[90px] text-center" style={{ '--worn': '8px', '--edge': look.edge }}>{n}</span>}
      </div>
      {foot && <b className="web:hidden head h-[30px] shrink-0 flex items-center justify-center text-[15px] leading-none" style={{ background: shade }}>{foot}</b>}
    </div>
  );
}

export default function Scoreboard({ mine, theirs, score }) {
  return (
    <div role="img" aria-label={`${getFullTeamName(mine.team, mine.league)} ${score?.[0] ?? 'against'} ${score?.[1] ?? ''} ${getFullTeamName(theirs.team, theirs.league)}`} className="w-full max-w-[1280px] mx-auto flex">
      <Half club={mine} n={score?.[0]} /><Half club={theirs} n={score?.[1]} flip />
    </div>
  );
}
