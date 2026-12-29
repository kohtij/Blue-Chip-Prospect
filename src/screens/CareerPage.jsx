// YOUR CAREER, a page of its own behind the strip's button: his totals, the
// season he's in or just had, the bars, the trophies, his draft class, the men
// in his room, and every season he's played.
import { useMemo } from 'react';
import { useAppContext } from '../AppContext';
import { Letter } from '../home/Bits';
import { Part, Shelf, Skyline } from '../home/Career';
import { Crest, Go, Page, Stat, Title } from '../home/kit';
import { ground } from '../home/look';
import SeasonTable, { CountryTable } from '../home/SeasonTable';
import { say, signed, titled } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { careerOf, caseOf, gaa2, seasonLabel, sv3 } from '../utils/careerPage';
import { computeCareerScore } from '../utils/careerScore';
import { clubLook, nationLook } from '../utils/clubLook';
import { howYouKnow, relativeRow } from '../utils/family';
import { ordinal, summariseStints } from '../utils/gameHelpers';
import { centralScouting } from '../utils/draftNight';
import { classWord, flagFor, peerValue, playerCareerValue, rivalOf, rivalWhy } from '../utils/peers';
import { isDefence } from '../utils/production';
import { clock } from '../utils/recapStory';
import { captainTaste } from '../utils/letters';
import { CAPTAIN_TASTE_LINE, coachFor, COACH_SYSTEMS, goaliePartner, lineFor, roomFor } from '../utils/roster';
import { seasonYear } from '../utils/season';

/** Four men at most, by what they are to him: his line, the one ahead of him, and the captain. */
function roomOf(player) {
  const room = roomFor(player.rooms, player.team, player.league);
  if (!room) return [];
  const out = [], isG = player.pos === 'G';
  const add = (m, tag) => { if (m && !out.some(x => x.id === m.id)) out.push({ ...m, tag, known: howYouKnow(player, m)?.short }); };
  if (isG) add(goaliePartner(room), 'the other goalie');
  lineFor(room, player.pos).forEach(m => add(m, isG ? 'plays in front of you' : isDefence(player.pos) ? 'your defence partner' : 'your linemate'));
  add(room.men.filter(m => m.pos === player.pos && m.ovr > (player.ovr || 0)).sort((a, b) => a.ovr - b.ovr)[0], isG ? 'ahead of you for the net' : 'ahead of you on the depth chart');
  if (!player.isCaptain) add(room.men.find(m => m.captain && m.pos !== 'G'), 'your captain');
  return out.slice(0, 4);
}

/** Two bars, his and the other man's. */
const Duel = ({ title, mine, his, name, look }) => {
  const top = Math.max(1, mine, his), gap = mine - his;
  const bar = (who, v, bg) => (
    <div className="flex items-center gap-3 web:gap-5"><span className="w-[62px] web:w-[130px] shrink-0 text-[15px] web:text-[18px] leading-[1.1] font-bold break-words">{who}</span>
      <span className="flex-1"><span className="block h-6 web:h-[30px]" style={{ width: `${(v / top) * 100}%`, background: bg }} /></span><b className="head w-[52px] web:w-[72px] text-right text-[20px] web:text-[26px]">{v}</b></div>
  );
  return <div className="mt-4 web:mt-6"><h3 className="head mb-1.5 text-[17px] web:text-[20px] leading-[1.15]">{title}, {gap === 0 ? 'Level' : `${Math.abs(gap)} ${gap > 0 ? 'Up' : 'Down'}`}</h3><div className="flex flex-col gap-1.5">{bar('You', mine, look.bg)}{bar(name, his, '#8492A2')}</div></div>;
};

export default function CareerPage({ onClose }) {
  const { player: live, safeNationalities } = useAppContext();
  const nation = (safeNationalities || []).find(n => n.id === live.nat);
  // The season being played counts as it goes.
  const player = useMemo(() => {
    const now = (live.seasonHistory || []).at(-1)?.year === seasonYear(live) ? null : summariseStints(live.season?.stints);
    return now ? { ...live, seasonHistory: [...(live.seasonHistory || []), { ...now, year: seasonYear(live), team: live.team, league: live.league, stints: live.season.stints, isCaptain: live.isCaptain, isAlternate: live.isAlternate, awards: [], now: true }] } : live;
  }, [live]);
  const c = useMemo(() => careerOf(player, computeCareerScore(live), nation?.name), [player, live, nation]);
  const look = clubLook(player.team, player.league);
  const g = c.isGoalie, d = isDefence(player.pos);
  const t = c.headline || c.all;
  const nhl = c.leagueTotals.find(x => x.league === 'NHL' && x.games > 0);
  const n = c.history.length;
  const last = c.history.at(-1);
  const pts = (s) => (s.goals || 0) + (s.assists || 0);
  const back = <Go onClick={onClose} className="web:!text-[27px] web:!min-h-[78px]">Back to the Rink</Go>;
  const men = roomOf(player), coach = coachFor(player.coaches, player.team, player.league), family = relativeRow(player);

  const rival = rivalOf(player), versus = rival && rival.career.seasons > 1 ? rival : null;
  const surname = versus?.name.split(' ').slice(1).join(' ');
  const undrafted = !player.draftTeam && !player.rights;
  const board = useMemo(() => (undrafted ? centralScouting(live, { classDone: !!live.classDraftYear }) : null), [undrafted, live]);
  const lastBits = last && (g
    ? [[last.games, 'Games'], [`${last.wins || 0}-${last.losses || 0}-${last.otl || 0}`, 'Record'], [sv3(last.saves, last.shots), 'Save %'], [gaa2(last.saves, last.shots, last.games), 'GAA'], [last.shutouts || 0, 'Shutouts']]
    : [[last.games, 'Games'], [last.goals || 0, 'Goals'], [last.assists || 0, 'Assists'], [last.plusMinus ? signed(last.plusMinus) : 0, '+/-'], d ? [last.blocks || 0, 'Blocks'] : [last.sog || 0, 'Shots'], [last.pim || 0, 'PIM'], [clock(last.avgToi), 'Ice Time'], [last.games ? (pts(last) / last.games).toFixed(2) : '0.00', 'Points a Game']]);

  return (
    <Page>
      <section className="relative bleed overflow-hidden" style={{ '--ground': look.bg, ...ground(look) }}>
        <div className="relative max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:py-10 web:min-h-[330px] flex flex-col justify-between gap-6">
          <Crest team={player.team} league={player.league} on={look} className="absolute right-3 top-4 w-[118px] h-[104px] web:-right-[60px] web:-top-10 web:w-[480px] web:h-[412px] !max-w-none" alt="" />
          <div className="relative max-web:pr-[130px]"><Title size={84} phone={40}>Your Career</Title><p className="head mt-3 text-[18px] web:text-[22px]">{n ? `${n} ${n === 1 ? 'Season' : 'Seasons'}${nhl && nhl.seasons.size < n ? `, ${nhl.seasons.size} in the NHL` : ''}` : 'Your first season'}</p></div>
          {n > 0 && <div className="relative flex justify-between web:justify-start gap-3 web:gap-10">{(g
            ? [[t.games, 'Games'], [t.wins, 'Wins'], [sv3(t.saves, t.shots), 'Save %'], [gaa2(t.saves, t.shots, t.games), 'GAA'], [t.shutouts, 'Shutouts']]
            : [[t.games, 'Games'], [t.goals, 'Goals'], [t.assists, 'Assists'], [t.goals + t.assists, 'Points'], ...(d ? [[t.blocks || 0, 'Blocks']] : [])]).map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[25px] web:text-[50px]" />)}</div>}
        </div>
      </section>
      {lastBits && (
        <section className="bleed" style={{ '--ground': look.deep.bg, ...ground(look.deep) }}>
          <div className="max-w-[1280px] mx-auto px-4 py-4 web:px-10 web:py-7">
            <h2 className="head mb-3 text-[18px] web:text-[24px] leading-[1.1]">{last.now ? 'This Season' : 'Last Season'}, {seasonLabel(last.year)}</h2>
            <div className="grid grid-cols-4 gap-y-3 gap-x-2 web:flex web:justify-between">{lastBits.map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[23px] web:text-[42px]" />)}</div>
          </div>
        </section>
      )}
      <div className="web:hidden px-4 pt-4">{back}</div>

      <div className="web:flex web:justify-center"><div className="web:flex web:w-full web:max-w-[1280px]">
        <section className="bleed-left flex-1 min-w-0 px-4 py-6 web:px-10 web:py-9 bg-ice" style={{ '--ground': 'var(--ice)' }}>
          <h2 className="wide text-[26px] web:text-[36px] leading-[.98]">{g ? 'Wins' : 'Points'} Each Season</h2>
          {n > 1 ? <Skyline className="mt-2" unit={g ? 'Wins' : 'Points'} bars={c.history.map(s => ({ year: s.year, team: s.team, league: s.league, value: g ? s.wins || 0 : pts(s) }))} />
            : <p className="mt-3 text-[17px] web:text-[19px] leading-[1.45] font-medium">{n ? 'One season so far. The bars start next year.' : 'Nothing here yet. Play a season first.'}</p>}
        </section>
        <section className="bleed-right web:w-[430px] shrink-0 bg-white px-4 py-6 web:px-8 web:py-9 flex flex-col justify-between gap-6" style={{ '--ground': '#fff' }}>
          <div><h2 className="wide text-[26px] web:text-[36px] leading-[.98]">Trophy Case</h2><Shelf items={caseOf(c)} /></div>
          <div className="max-web:hidden">{back}</div>
        </section>
      </div></div>

      {(versus || board?.myRank || men.length > 0 || coach) && (
        <div className="web:flex web:justify-center"><div className="web:flex web:w-full web:max-w-[1280px]">
          {(versus || board?.myRank) && (
            <section className="bleed-left bg-pale flex-1 min-w-0 px-4 py-6 web:px-10 web:py-9" style={{ '--ground': '#D5DFEE' }}>
              <h2 className="wide text-[26px] web:text-[36px] leading-[.98]">Your {titled(classWord(player))}</h2>
              {versus ? (
                <>
                  <p className="mt-3 text-[16px] web:text-[18px] leading-[1.42] font-medium">{say(`${versus.name}. ${rivalWhy(player, versus)}`)}</p>
                  {g ? <Duel title="Career Shutouts" mine={playerCareerValue(player)} his={peerValue(versus, player.pos)} name={surname} look={look} /> : <>
                    <Duel title="Career Points" mine={pts(player.stats?.nhl || {})} his={(versus.career.g || 0) + (versus.career.a || 0)} name={surname} look={look} />
                    {d && <Duel title="Career Blocks" mine={player.stats?.nhl?.blocks || 0} his={versus.career.blk || 0} name={surname} look={look} />}
                  </>}
                </>
              ) : (
                <>
                  <p className="mt-3 text-[16px] web:text-[18px] leading-[1.42] font-medium">{say(`Central Scouting has you ${ordinal(board.myRank)} of ${board.total} on its list of ${board.list}.${board.myRank > 1 ? ` ${board.ahead?.name || 'The man above you'} is the one to pass.` : ' Nobody in your year is ranked above you.'}`)}</p>
                  <ol className="list-none mt-4 flex flex-col gap-[3px]">
                    {board.near.map(r => (
                      <li key={r.id} className={`flex items-center gap-3 px-3 py-2.5 text-[16px] web:text-[17px] leading-[1.2] ${r.me ? '' : 'bg-white'}`} style={r.me ? ground(look) : undefined}>
                        <b className="head w-7 text-right">{r.rank}</b><span className="flex-1 min-w-0 font-bold">{r.me ? 'You' : r.name}<span className="block text-[15px] font-medium">{[r.pos, r.team && getFullTeamName(r.team, r.league)].filter(Boolean).join(', ')}</span></span>
                        {r.line && <b className="tabular-nums">{board.goalie ? r.line.sv : `${r.line.pts} points`}</b>}
                      </li>
                    ))}
                  </ol>
                </>
              )}
            </section>
          )}
          {(men.length > 0 || coach) && (
            <section className="bleed-right bg-white flex-1 min-w-0 px-4 py-6 web:px-10 web:py-9" style={{ '--ground': '#fff' }}>
              <h2 className="wide text-[26px] web:text-[36px] leading-[.98]">The Room</h2>
              <ul className="list-none mt-4 flex flex-col gap-2">
                {men.map(m => (
                  <li key={m.id} className="bg-ice px-4 py-3 flex items-center gap-4">
                    <div className="flex-1 min-w-0"><p className="head flex items-center gap-2 text-[18px] web:text-[20px] leading-[1.1]">{m.name}{m.captain && m.pos !== 'G' && !player.isCaptain && <Letter letter="C" look={look} />}</p>
                      <p className="mt-1 text-[15px] web:text-[16px] leading-[1.3] font-medium">{say(`${m.pos}, age ${m.age}, ${m.tag}${m.known ? `. ${m.known}` : ''}`)}</p>
                      <p className="mt-1.5 flex items-center gap-2.5 text-[14px] font-bold">What He Thinks of You<span role="meter" aria-label={`What ${m.name} thinks of you`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={m.trust ?? 50} className="flex-1 h-3 bg-[#C3CED9]"><span className="block h-full" style={{ width: `${m.trust ?? 50}%`, background: look.bg }} /></span></p></div>
                    <Stat v={m.ovr} l="Overall" size="text-[26px] web:text-[32px]" small="text-[14px]" className="text-center" />
                  </li>
                ))}
                {coach && <li className="bg-ice px-4 py-3"><p className="head text-[18px] web:text-[20px] leading-[1.1]">{coach.name}</p><p className="mt-1 text-[15px] web:text-[16px] leading-[1.3] font-medium">{say(`Head coach${COACH_SYSTEMS[coach.system] ? `, plays a ${COACH_SYSTEMS[coach.system].label.toLowerCase()} system` : ''}`)}</p></li>}
                {family && <li className="bg-ice px-4 py-3"><p className="head text-[18px] web:text-[20px] leading-[1.1]">{family.name}</p><p className="mt-1 text-[15px] web:text-[16px] leading-[1.3] font-medium">{say(`${family.tag}. ${family.line}`)}</p></li>}
              </ul>
              {men.length > 0 && <p className="mt-3 text-[15px] web:text-[17px] leading-[1.4] font-medium">{say(CAPTAIN_TASTE_LINE[captainTaste(player.team)])}</p>}
            </section>
          )}
        </div></div>
      )}
      {n > 0 && <Part title="Season by Season"><SeasonTable career={c} /><div className="mt-6 web:mt-9 web:w-[390px] web:ml-auto">{back}</div></Part>}
      <CountryTable career={c} look={nationLook(player.nat, flagFor(player.nat))} flag={flagFor(player.nat)} country={nation?.sentenceName || nation?.name || 'Your Country'} />
    </Page>
  );
}
