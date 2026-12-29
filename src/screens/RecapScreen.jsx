import { useState } from 'react';
import { useAppContext } from '../AppContext';
import golf from '../art/ends/golf.svg?raw';
import { getPlayoffTrophyImage } from '../data/awards';
import { ncaaTeams } from '../data/teams';
import { Crest, Go, Page, Press, Title } from '../home/kit';
import Champions from '../home/Champions';
import { ENDINGS, endingArt } from '../home/endings';
import { FeedbackNote } from '../home/Bits';
import Moments from '../home/Moments';
import { playoffLine } from '../home/stats';
import { ground } from '../home/look';
import { useSlide } from '../home/turn';
import { AroundTheLeague, Board, YearTiles } from '../home/Tiles';
import { say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook, crestOn } from '../utils/clubLook';
import { capFanStatus, ordinal, summariseStints, withTeamArticle } from '../utils/gameHelpers';
import { isDefence } from '../utils/production';
import { clock, longWait, recapStory } from '../utils/recapStory';
import { recapTiles, roundTheLeague } from '../utils/recapTiles';

/** The year in numbers, by position. */
function numbers(r, pos) {
  const gp = r.games || 0, pts = (r.g || 0) + (r.a || 0);
  if (pos === 'G') return [
    { v: gp, l: 'Games' }, { v: `${r.wins || 0}-${r.losses || 0}-${r.otl || 0}`, l: 'Record' },
    { v: r.shots ? (r.saves / r.shots).toFixed(3).slice(1) : '.000', l: 'Save %' }, { v: r.sho || 0, l: 'Shutouts' }
  ];
  const pm = { v: `${(r.pm || 0) > 0 ? '+' : ''}${r.pm || 0}`, l: 'Plus-Minus', short: '+/-' };
  return isDefence(pos)
    ? [{ v: gp, l: 'Games' }, { v: pts, l: 'Points' }, { v: r.blk || 0, l: 'Blocks' }, { v: clock(r.avgToi), l: 'Ice Time' }, pm]
    : [{ v: gp, l: 'Games' }, { v: r.g || 0, l: 'Goals' }, { v: r.a || 0, l: 'Assists' }, { v: pts, l: 'Points' }, { v: clock(r.avgToi), l: 'Ice Time' }];
}

/** In a year split between clubs, the one he played most for, with its numbers. */
function mostlyWith(stints) {
  const clubs = new Map();
  for (const s of stints) {
    const key = `${s.league}:${s.team}`, c = clubs.get(key) || { team: s.team, league: s.league, games: 0, stints: [] };
    c.games += s.games; c.stints.push(s); clubs.set(key, c);
  }
  if (clubs.size < 2) return null;
  const top = [...clubs.values()].sort((a, b) => b.games - a.games)[0], sum = summariseStints(top.stints);
  return { ...top, r: { games: sum.games, g: sum.goals, a: sum.assists, pm: sum.plusMinus, blk: sum.blocks, saves: sum.saves, shots: sum.shots, sho: sum.shutouts, wins: sum.wins, losses: sum.losses, otl: sum.otl, avgToi: sum.avgToi } };
}

/** NHL Central Scouting's list, the first five and him. The rest of the ten are one press away. */
function Scouting({ b, before }) {
  const [all, setAll] = useState(false);
  const moved = before ? before - b.myRank : 0;
  const cell = 'shrink-0 text-right';
  return (
    <section className="bg-white px-4 py-5 web:px-10 web:py-8">
      <h2 className="head text-[21px] web:text-[25px] leading-[1.1]">NHL Central Scouting</h2>
      <p className="mt-1.5 max-w-[640px] text-[16px] web:text-[18px] leading-[1.42] font-medium">
        {say(`You're ${ordinal(b.myRank)} among ${b.list}${moved > 0 ? `, up ${moved} ${moved === 1 ? 'place' : 'places'} from last winter` : moved < 0 ? `, down ${-moved} ${moved === -1 ? 'place' : 'places'} from last winter` : before ? ', exactly where you were last winter' : ''}. ${b.ahead ? `${b.ahead.name} is the one directly in front of you. ` : ''}${b.projectedPick ? `That projects to the ${ordinal(Math.ceil(b.projectedPick / 32))} round, around pick ${b.projectedPick}.` : 'As things stand, that is outside the seven rounds.'}`)}
      </p>
      <div className="label mt-4 flex items-center gap-2 web:gap-4 px-2 pb-1.5 text-[14px] web:text-[15px]" aria-hidden="true">
        <span className="w-5 shrink-0 text-right">#</span><span className="w-[24px] shrink-0" /><span className="flex-1">Player</span>
        <span className="w-7 web:w-10 text-center">Pos</span><span className="w-9 web:w-12 text-center">{b.goalie ? 'Catch' : 'Shot'}</span>
        <span className={`max-web:hidden w-10 ${cell}`}>GP</span>
        {!b.goalie && ['G', 'A'].map(k => <span key={k} className={`max-web:hidden w-10 ${cell}`}>{k}</span>)}
        <span className={`w-10 ${cell}`}>{b.goalie ? 'SV%' : 'Pts'}</span>
      </div>
      <ol className="list-none">
        {b.rows.filter(r => all || r.rank <= 5 || r.me).map(r => (
          <li key={r.id} className={`flex items-center gap-2 web:gap-4 px-2 py-2 text-[15px] web:text-[17px] leading-[1.2] font-medium ${r.me ? 'bg-picked font-bold' : 'odd:bg-ice'}`}>
            <b className="w-5 shrink-0 text-right">{r.rank}</b>
            {r.flag ? <img src={r.flag} alt="" className="w-[24px] h-[16px] shrink-0 object-cover" /> : <span className="w-[24px] shrink-0" />}
            <span className="min-w-0 flex-1 web:flex web:items-baseline web:gap-3"><b className="block">{r.me ? 'You' : r.name}</b><span className={`block text-[14px] web:text-[15px] ${r.me ? '' : 'label'}`}>{getFullTeamName(r.team, r.league)}</span></span>
            <span className="w-7 web:w-10 shrink-0 text-center">{r.pos}</span><span className="w-9 web:w-12 shrink-0 text-center">{r.shoots}</span>
            <span className={`max-web:hidden w-10 ${cell}`}>{r.line?.gp ?? ''}</span>
            {!b.goalie && ['g', 'a'].map(k => <span key={k} className={`max-web:hidden w-10 ${cell}`}>{r.line?.[k] ?? ''}</span>)}
            <b className={`w-10 ${cell}`}>{(b.goalie ? r.line?.sv : r.line?.pts) ?? ''}</b>
          </li>
        ))}
      </ol>
      {b.rows.some(r => r.rank > 5 && !r.me) && <Press onClick={() => setAll(v => !v)} aria-expanded={all} className="mt-3">{all ? 'Show the Top Five' : 'Show the Top Ten'}</Press>}
      {b.family && <p className="mt-3 text-[16px] leading-[1.4] font-medium">{say(b.family)}</p>}
    </section>
  );
}

export default function RecapScreen() {
  const { advanceToOffseason, isJunior, player, playoffs, seasonEvents, seasonRecap, setActiveEvent, setPlayer, setScreen, unlockAchievement } = useAppContext();
  const [seen, setSeen] = useState(false);
  useSlide(seen);
  const [open, setOpen] = useState(false);
  const r = seasonRecap || {};
  const story = recapStory({ player, playoffs, seasonRecap, isJunior });
  const last = player.seasonHistory?.[player.seasonHistory.length - 1];
  const team = last?.team || player.team, league = last?.league || player.league;
  const look = clubLook(team, league);

  // Winning it all is a page of its own, before the year. The Memorial Cup has already had one.
  if (r.titleWon === 1 && !seen && !['won', 'lost'].includes(r.memCupStatus)) {
    const mvp = (last?.awards || []).some(a => /conn smythe|playoff mvp|most valuable player in the playoffs/i.test(String(a)));
    const y = last?.year;
    return (
      <Champions league={story.titleLg} team={playoffs?.currentTeamId || team} year={y ? `${y}-${String((y + 1) % 100).padStart(2, '0')}` : null}
                 story={[story.streak > 1 || longWait(r) || (story.titleLg === 'NHL' && player.isCaptain) ? story.text : null, mvp && 'You were named playoff MVP as well.'].filter(Boolean).join(' ') || null}
                 first={!(player.seasonHistory || []).slice(0, -1).some(s => s.titleWon)}
                 stats={playoffLine(r, player.pos)} go="Season Review" onGo={() => { setSeen(true); window.scrollTo(0, 0); }} />
    );
  }

  const most = mostlyWith((r.stints || last?.stints || []).filter(s => s && s.games > 0));
  const row = numbers(most ? most.r : r, player.pos);
  const tiles = recapTiles(player, r, story);
  // News about a dressing room belongs here only if this season was played in
  // that room, so nobody is told about his old club's departures by his new one.
  const playedFor = new Set([last?.team, last?.tradedTo, ...((last?.stints || []).map(s => s?.team))].filter(Boolean));
  const moments = seasonEvents.filter(ev => ev && ev.feedback && (!ev.club || !playedFor.size || playedFor.has(ev.club)));

  const enterPortal = () => {
    unlockAchievement('transfer_portal'); 
    setPlayer(p => ({ ...p, fanStatus: capFanStatus((p.fanStatus || 0) - 15) }));

    let pool = ncaaTeams?.filter(t => t.id !== player.team) || [];
    pool = [...pool].sort(() => 0.5 - Math.random()).slice(0, 3);
    if (pool.length === 0) pool = [{ id: 'UNK', name: 'Unknown Program' }];

    const offeredTeams = pool.map(t => {
        const possiblePerks = [
            { name: 'Elite Coaching', effect: '+2 OVR', ovr: 2, fanStatus: 0, money: 0 },
            { name: 'National Spotlight', effect: '+25 fans', ovr: 0, fanStatus: 25, money: 0 },
            { name: 'Sponsorship deal', effect: '$100K', ovr: 0, fanStatus: 0, money: 100000 },
            { name: 'Run & Gun', effect: '+1 OVR, +10 fans', ovr: 1, fanStatus: 10, money: 0 }
        ];

        const possibleFlaws = [
            { name: 'Crowded Depth', effect: '-1 OVR', ovr: -1, fanStatus: 0, money: 0 },
            { name: 'Rebuilding', effect: '-10 fans', ovr: 0, fanStatus: -10, money: 0 },
            { name: 'Strict System', effect: '-5 fans', ovr: 0, fanStatus: -5, money: 0 }
        ];

        const perkCount = Math.floor(Math.random() * 2) + 1; 
        const flawCount = Math.floor(Math.random() * 2);     

        const selectedPerks = [...possiblePerks].sort(() => 0.5 - Math.random()).slice(0, perkCount);
        const selectedFlaws = [...possibleFlaws].sort(() => 0.5 - Math.random()).slice(0, flawCount);

        let totalOvr = 0, totalFans = 0, totalMoney = 0;
        selectedPerks.forEach(p => { totalOvr += p.ovr; totalFans += p.fanStatus; totalMoney += p.money; });
        selectedFlaws.forEach(f => { totalOvr += f.ovr; totalFans += f.fanStatus; totalMoney += f.money; });

        return {
            ...t,
            finalOvr: Math.max(0, totalOvr),
            finalFans: totalFans,
            finalMoney: totalMoney,
            perks: selectedPerks,
            flaws: selectedFlaws
        };
    });

    const choices = offeredTeams.map(t => ({
        label: `Commit to ${t.name}`, 
        perks: t.perks,
        flaws: t.flaws,
        isRisky: false, 
        feedback: `You signed the transfer paperwork. You play for ${t.name} now.`, 
        effect: { fanStatus: t.finalFans, ovr: t.finalOvr, money: t.finalMoney }, 
        action: 'JOIN_NCAA', 
        actionData: t.id
    }));

    setActiveEvent({
        title: 'Transfer Portal Offers',
        desc: `You entered the transfer portal. It cost you 15 fans where you're leaving, and several programs called the same day with scholarships and sponsorship money.`,
        choices: choices,
        isPortalEvent: true
    });

    setScreen('event');
  };

  const drawn = ENDINGS[story.ending];
  const amateur = story.season == null;
  const art = story.ending === 'missed' && !amateur ? golf : endingArt[story.ending];
  return (
    <Page className="no-foot-write">
      <Board look={look} story={(
        <div className="flex items-center web:sticky web:top-9 web:h-[min(100%,100svh_-_72px_-_max(var(--dash),108px),640px)] web:flex-col web:items-stretch gap-4">
          <div className="max-web:order-2 shrink-0 web:shrink web:flex-1 web:min-h-0 flex items-center justify-center" aria-hidden="true">
            {art ? <span className="block [&>svg]:block w-[118px] h-[150px] web:w-[262px] web:h-full web:max-h-[338px] [&>svg]:w-full [&>svg]:h-full [&>svg]:overflow-visible" style={{ '--club': look.bg }} dangerouslySetInnerHTML={{ __html: art.replaceAll('__CREST__', crestOn(team, league, look.fg === '#FFFFFF' && story.ending === 'swept') || '') }} />
              : r.titleWon === 1 || story.ending === 'short' ? <img src={getPlayoffTrophyImage(story.titleLg)} alt="" className="h-[150px] max-w-[110px] web:h-full web:max-h-[330px] web:max-w-[280px] object-contain" />
                : <Crest team={team} league={league} on={look} className="w-[100px] h-[100px] web:w-[230px] web:h-full web:max-h-[230px]" />}
          </div>
          <div className="min-w-0 max-web:flex-1">
            {drawn ? <h1 tabIndex={-1} className="leading-none"><span className="sr-only">{story.title}</span><span aria-hidden="true" className="block max-w-[260px] web:max-w-[348px] [&>svg]:block [&>svg]:w-full [&>svg]:h-auto [&>svg]:overflow-visible" dangerouslySetInnerHTML={{ __html: drawn }} /></h1>
              : <Title size={62} phone={32}>{story.title}</Title>}
            <p className="mt-3 web:mt-4 text-[16px] web:text-[20px] leading-[1.45] font-medium">{say(story.text)}</p>
            {!amateur && <p className="head mt-2 web:mt-3.5 text-[15px] web:text-[18px] leading-[1.2]">{`${ordinal(story.season)} season as a pro`}</p>}
          </div>
        </div>
      )} foot={(
        <div className="flex flex-col web:flex-row gap-2 web:gap-2.5">
          {moments.length > 0 && <Press onClick={() => setOpen(v => !v)} aria-expanded={open} aria-controls="moments" className="web:!px-6 web:min-h-[86px]">{/* Both texts are always there, one over the other, so the button keeps its size. */}
            <span className="grid [&>*]:[grid-area:1/1] items-center"><span className={open ? 'invisible' : ''}>{`${moments.length} ${moments.length === 1 ? 'Moment' : 'Moments'} From the Year`}</span><span className={open ? '' : 'invisible'}>Hide the Moments</span></span></Press>}
          {/* Only with eligibility left: a transfer doesn't buy a fifth year. */}
          {player.league === 'NCAA' && (player.seasonHistory || []).filter(s => s.league === 'NCAA').length < 4 && <Press onClick={enterPortal} className="web:!px-6 web:min-h-[86px]">Enter the Transfer Portal</Press>}
          <Go onClick={() => advanceToOffseason()} className="web:flex-1 web:!w-auto max-web:!text-[21px] web:!text-[28px]">Go to the Offseason</Go>
        </div>
      )}>
        <div className="web:col-span-full flex flex-col min-w-0">
          <div className="web:bleed-right px-4 py-4 web:px-10 web:py-0 web:min-h-[122px] flex flex-wrap items-center gap-y-3" style={ground({ bg: '#FFFFFF', fg: '#14120E' })}>
            {most && <p className="w-full web:pt-5 flex items-center gap-2 text-[15px] web:text-[17px] font-medium"><Crest team={most.team} league={most.league} className="w-7 h-7" />{`With ${withTeamArticle(getFullTeamName(most.team, most.league), most.league)}`}</p>}
            <dl className={`w-full flex justify-between gap-2 ${most ? 'web:pb-5' : ''}`}>
              {row.map(s => (
                <div key={s.l} className="flex flex-col-reverse"><dt className="label mt-1 text-[14px] web:text-[16px] leading-[1.15]">{s.short ? <><span className="web:hidden">{s.short}</span><span className="max-web:hidden">{s.l}</span></> : s.l}</dt><dd className="wide text-[25px] web:text-[46px] leading-[.95]">{s.v}</dd></div>
              ))}
            </dl>
          </div>
          <YearTiles tiles={tiles} look={look} />
        </div>
      </Board>
      {open && <Moments id="moments" list={moments} goalie={player.pos === 'G'} />}
      {r.scoutBoard?.myRank && <div className="bleed bg-white" style={{ '--ground': '#fff' }}><div className="max-w-[1280px] mx-auto"><Scouting b={r.scoutBoard} before={player.prevScoutRank} /></div></div>}
      <AroundTheLeague list={roundTheLeague(player, r)} />
      <FeedbackNote />
    </Page>
  );
}
