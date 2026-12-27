import { useState } from 'react';
import { useAppContext } from '../AppContext';
import TrophyImage from '../components/TrophyImage';
import { getPlayoffTrophyImage } from '../data/awards';
import { ohlTeams, qmjhlTeams, whlTeams } from '../data/teams';
import Champions from '../home/Champions';
import { Crest, Go, Lead, Onward, Page, Split, Steps, Title } from '../home/kit';
import { ground, useLook } from '../home/look';
import { playoffLine } from '../home/stats';
import { useSlide } from '../home/turn';
import { say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { centralScouting } from '../utils/draftNight';
import { ordinal } from '../utils/format';
import { seasonYear } from '../utils/season';

const POOLS = { OHL: ohlTeams || [], WHL: whlTeams || [], QMJHL: qmjhlTeams || [] };

/** Where the scouts have him, and where they had him before the Cup. */
function stock(player) {
  if (player.rights || player.draftTeam) return null;
  const without = { ...player, seasonHistory: (player.seasonHistory || []).map((s, i, all) => (i === all.length - 1 ? { ...s, awards: (s.awards || []).filter(a => !/Memorial Cup/.test(a)) } : s)) };
  const [now, then] = [player, without].map(p => centralScouting(p, { classDone: !!p.classDraftYear })?.projectedPick);
  if (!now) return null;
  const round = (n) => Math.ceil(n / 32);
  if (then && round(then) > round(now)) return { v: `Round ${round(now)}`, l: `Draft Stock, Up From Round ${round(then)}` };
  return { v: ordinal(now), l: then > now ? `Draft Stock, Up From ${ordinal(then)}` : 'Draft Stock' };
}

export default function MemorialCupScreen() {
  const { handleEndMemCup, memCup, player, seasonRecap, setMemCup, triggerMinigame } = useAppContext();
  // The league title he came in on, before the tournament starts.
  const [lifted, setLifted] = useState(false);
  useSlide(lifted);
  const look = useLook();
  const year = seasonYear(player) + 1;

  // The host goes round the three leagues, and the other two clubs are the
  // champions of the leagues he isn't in.
  const n = player.stats?.seasonsPlayed || 0;
  const hostLeague = ['WHL', 'OHL', 'QMJHL'][n % 3];
  const host = { team: POOLS[hostLeague][(n * 3) % POOLS[hostLeague].length].id, league: hostLeague };
  const champ = (league) => {
    if (player.league === league) return { team: player.team, league };
    const others = POOLS[league].filter(t => !(league === host.league && t.id === host.team));
    return { team: others[(n * 5) % others.length].id, league };
  };
  const me = { team: player.team, league: player.league };
  const hosting = host.team === me.team && host.league === me.league;
  const final = champ({ OHL: 'WHL', WHL: 'QMJHL' }[player.league] || 'OHL');
  const semi = hosting ? champ(player.league === 'OHL' ? 'WHL' : 'OHL') : host;
  const fourth = ['OHL', 'WHL', 'QMJHL'].map(champ).find(c => ![me, final, semi].some(o => o.team === c.team && o.league === c.league)) || null;
  const isFinal = memCup.round === 1 || memCup.status === 'semi_won';
  const title = (c) => (c.team === host.team && c.league === host.league && !(c.team === me.team) ? `Host, ${c.league}` : `${c.league} Champion`);
  const city = (c) => { const t = POOLS[c.league].find(x => x.id === c.team); return t?.city || t?.name; };

  if (!lifted && !isFinal && memCup.status === 'playing' && seasonRecap?.titleWon) return (
    <Champions league={player.league} team={player.team} year={year} stats={playoffLine(seasonRecap, player.pos)} go="The Memorial Cup" onGo={() => { setLifted(true); window.scrollTo(0, 0); }} />
  );

  if (memCup.status === 'won') return (
    <Champions league={player.league} team={player.team} year={year} word="Memorial Cup" trophy={getPlayoffTrophyImage('MEM')} go="Season Review" onGo={handleEndMemCup}
               story={`The final horn goes and the gloves go with it. ${city(me)} is the best junior team in the country.`}
               stats={[{ v: '+50', l: 'Fans' }, stock(player)]}
               side={(
                 <ul className="max-web:mt-4 list-none p-0 flex web:flex-col justify-between gap-3">
                   {[[semi, 'Beaten in the Semi-Final'], [final, 'Beaten in the Final']].map(([c, l]) => (
                     <li key={l} className="flex items-center gap-2.5 web:gap-4"><Crest {...c} alt="" className="w-11 h-10 web:w-[72px] web:h-14" /><span><b className="head block text-[16px] web:text-[19px] leading-[1.15]">{city(c)}</b><span className="block text-[14px] web:text-[16px] leading-[1.25] font-medium">{l}</span></span></li>
                   ))}
                 </ul>
               )} />
  );

  const row = (c, mine, beaten) => (
    <li key={c.team + c.league} className={`flex items-center gap-4 web:gap-6 px-4 web:px-6 min-h-[62px] web:min-h-[94px] ${mine ? '' : 'bg-white'} ${beaten ? 'opacity-60' : ''}`} style={mine ? ground(look) : undefined}>
      <Crest {...c} on={mine ? look : 'light'} alt="" className="w-10 h-10 web:w-[62px] web:h-[62px]" />
      <span className="min-w-0"><b className="head block text-[18px] web:text-[23px] leading-[1.15]">{getFullTeamName(c.team, c.league)}</b><span className="block text-[14px] web:text-[17px] leading-[1.25] font-medium">{title(c)}</span></span>
    </li>
  );
  const lost = memCup.status === 'lost';
  const vs = isFinal ? final : semi;
  return (
    <Page>
      <Steps look={look} at={isFinal ? 1 : 0} steps={[{ name: 'Semi-Final', sub: isFinal ? 'Won' : lost ? 'Lost' : 'Now' }, { name: 'Final', sub: isFinal ? (lost ? 'Lost' : 'Now') : 'One Game' }]} />
      <Split look={look} story={(
        <div className="flex flex-col web:items-start max-web:grid max-web:grid-cols-[1fr_120px] max-web:gap-x-4 max-web:items-center">
          <TrophyImage league="MEM" className={`max-web:row-start-2 max-web:col-start-2 w-[120px] h-[150px] web:w-[290px] web:h-[340px] web:mx-auto web:mb-7 ${lost ? 'grayscale opacity-40' : ''}`} />
          <Title size={lost ? 50 : 43} phone={31} className="max-web:col-span-2">{lost ? (isFinal ? 'One Win Short' : 'Out in the Semi-Final') : 'The Memorial Cup'}</Title>
          <Lead className="web:!mt-4">{lost || memCup.status === 'semi_won' ? memCup.lastFeedback : `The ${isFinal ? 'final' : 'semi-final'} is one game, and the loser goes home.`}</Lead>
        </div>
      )}>
        {memCup.status === 'semi_won' && <p className="head mb-4 text-[18px] web:text-[21px] leading-[1.25]">{say(`You beat ${city(semi)}. One more, for the Memorial Cup.`)}</p>}
        <h2 className="head mb-2 web:mb-3 text-[18px] web:text-[21px]">{isFinal ? 'The Final' : 'Your Semi-Final'}</h2>
        <ul className="list-none p-0 flex flex-col gap-0.5">{row(me, true)}{row(vs)}</ul>
        {!isFinal && !lost && (
          <>
            <h2 className="head mt-4 web:mt-6 mb-2 web:mb-3 text-[18px] web:text-[21px]">{fourth ? 'The Winner Plays One of These' : 'The Winner Plays'}</h2>
            <ul className="list-none p-0 flex flex-col gap-0.5">{row(final)}{fourth && row(fourth)}</ul>
          </>
        )}
        <Onward>
          {lost ? <Go onClick={handleEndMemCup}>Season Review</Go>
            : <Go onClick={() => { setMemCup({ round: isFinal ? 1 : 0, status: 'playing', opp: vs }); triggerMinigame('memcup'); }}>Play the {isFinal ? 'Final' : 'Semi-Final'}</Go>}
        </Onward>
      </Split>
    </Page>
  );
}
