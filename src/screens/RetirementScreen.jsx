// THE END OF A CAREER, ON ONE PAGE: the send-off in the colours of the club he's
// remembered at, what he's remembered for, and every season he played.
import { useEffect, useMemo, useRef } from 'react';
import { useAppContext } from '../AppContext';
import { canCoach, makeCoachRecord } from '../coach/record';
import { getAwardImage, getPlayoffTrophyImage, MEDAL_IMAGES } from '../data/awards';
import { ChallengeBand } from '../home/Bits';
import { HallPlaque, Part, Rafters, Skyline, TrophyCase } from '../home/Career';
import CareerCard from '../home/CareerCard';
import { Crest, Flag, Go, Page, Press, Stat, Title } from '../home/kit';
import { ground } from '../home/look';
import SeasonTable, { CountryTable } from '../home/SeasonTable';
import { say } from '../home/words';
import { surnameOf } from '../data/names';
import { getFullTeamName } from '../utils/appHelpers';
import { careerOf, caseOf, gaa2, POS_NAME, saveCareer, seasonLabel, sv3, TIERS } from '../utils/careerPage';
import { computeCareerScore, peerCareerScore } from '../utils/careerScore';
import { clubLook, nationLook } from '../utils/clubLook';
import { leagueWithArticle } from '../utils/format';
import { article, formatMoney, ordinal, withTeamArticle } from '../utils/gameHelpers';
import { ownershipLine } from '../utils/juniorClub';
import { legacyLine } from '../utils/legacyBuys';
import { classWord, flagFor, leagueLabel, seatPlayerPick } from '../utils/peers';
import { isDefence } from '../utils/production';
import { formatRecord, RECORD_LABEL } from '../utils/records';
import { seasonYear } from '../utils/season';
import { numberAt } from '../utils/sweater';

const plural = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
/** The player's own position, or just D for either side of the defence. */
const spotOf = (pos) => (isDefence(pos) ? 'D' : pos);

/** Where the score lands: every tier in its own colour, a marker where he stopped, and what got him there as bars. */
export function Ladder({ title = 'Your Career', score, tiers, idx, at }) {
  const hex = tiers[idx].hex, top = Math.max(1, ...(score.breakdown || []).map(b => Math.abs(b.points)));
  return (
    <Part title={title}>
      <div className="mt-3 web:mt-[22px] flex flex-col web:flex-row web:items-center gap-4 web:gap-12">
        <div className="shrink-0"><p className="wide text-[56px] web:text-[124px] leading-[.85]">{score.total.toLocaleString('en-US')}</p><p className="head mt-3 web:mt-4 text-[19px] web:text-[28px] leading-[1.1]">{score.tier}</p></div>
        <div className="flex-1 web:pt-3.5">
          <div className="relative flex gap-[3px] h-7 web:h-10" role="img" aria-label={`${score.total.toLocaleString('en-US')} puts you in the ${score.tier} range`}>
            {tiers.map(t => <span key={t.name} className="flex-1" style={{ background: t.hex }} />)}<span className="absolute -top-1.5 web:-top-2 w-1 -ml-0.5 h-10 web:h-14 bg-ink" style={{ left: `${at}%` }} />
          </div>
          <div className="max-web:hidden mt-5 flex gap-[3px]">{tiers.map((t, i) => <span key={t.name} className={`flex-1 leading-[1.2] ${i === idx ? 'text-[17px] font-black' : 'text-[16px] font-semibold text-[#46505C]'}`}>{t.name}</span>)}</div>
        </div>
      </div>
      {!!score.breakdown?.length && (
        <ul className="list-none mt-6 web:mt-11 flex flex-col gap-2.5 web:gap-[9px]">
          {score.breakdown.map((b, i) => (
            <li key={i} className="web:flex web:items-center web:gap-[18px]"><span className="block web:w-[250px] text-[16px] web:text-[18px] leading-[1.25] font-medium max-web:mb-1">{say(b.label)}</span>
              <span className="flex-1 flex items-center gap-3 web:gap-[18px]"><span aria-hidden="true" className="flex-1"><span className="block h-5 web:h-6" style={{ width: `${(Math.abs(b.points) / top) * 100}%`, background: b.points < 0 ? '#C2122B' : hex }} /></span><b className={`head w-[70px] web:w-[94px] text-right text-[19px] web:text-[24px] ${b.points < 0 ? 'text-bad' : ''}`}>{b.points > 0 ? '+' : ''}{b.points.toLocaleString('en-US')}</b></span></li>
          ))}
        </ul>
      )}
    </Part>
  );
}

/** The way out, at the foot of the page: other is [label, onClick]. */
export const Goodbye = ({ look, go, label, other }) => (
  <section className="bleed" style={ground(look)}>
    <div className="max-w-[1280px] mx-auto px-4 py-5 web:px-10 web:py-9 flex flex-col web:flex-row gap-2 web:gap-2.5">
      <Go onClick={go} className="flex-1 web:!w-auto">{label}</Go>
      {other && <Press onClick={other[1]} className="web:min-h-[88px] web:!px-9">{other[0]}</Press>}
    </div>
  </section>
);

/** The two halves of a career's numbers, side by side in the club's colours. */
export const Halves = ({ look, halves }) => (
  <div className="web:flex">
    {halves.map(({ title, cells, none }, i) => (
      <section key={title} className="flex-1 min-w-0" style={ground(i ? look.deep : look)}>
        <div className={`px-4 py-4 web:px-10 web:py-9 web:max-w-[640px] ${i ? '' : 'web:ml-auto'}`}><h2 className="head text-[18px] web:text-[26px] leading-[1.1]">{title}</h2>
          {none ? <p className="mt-3 text-[16px] web:text-[19px] leading-[1.4] font-medium">{none}</p> : <div className="mt-3 web:mt-5 flex justify-between gap-2">{cells.map(([v, l]) => <Stat key={l} v={v} l={l} size={cells.reduce((n, [x]) => n + (typeof x === 'number' ? x.toLocaleString('en-US') : String(x)).length, 0) > 16 ? 'text-[19px] web:text-[34px]' : 'text-[24px] web:text-[42px]'} />)}</div>}</div>
      </section>
    ))}
  </div>
);

/** The top of the page. banner is his number in the rafters, for a Hall of Famer. */
export function SendOff({ look, team, league, tier, name, line, facts, stats, banner }) {
  return (
    <>
      {banner && <Rafters team={team} league={league} {...banner} />}
      <section className="relative bleed overflow-hidden" style={{ '--ground': look.bg, ...ground(look) }}>
        <div className="relative max-w-[1280px] mx-auto px-4 py-5 web:px-10 web:pt-9 web:pb-[34px]">
          <Crest team={team} league={league} on={look} className="absolute !max-w-none opacity-[.16] -right-14 top-1/2 -translate-y-1/2 w-[330px] h-[300px] web:-right-[60px] web:w-[620px] web:h-[540px]" alt="" />
          <div className="relative web:flex web:gap-10 web:min-h-[300px]">
            <div className="web:w-[440px] shrink-0"><p className="head text-[18px] web:text-[26px] leading-[1.15]">{tier}</p><Title size={84} phone={42} className="mt-1.5 web:mt-3">{name}</Title></div>
            <div className="max-web:mt-4 web:w-[350px]">
              <p className="text-[18px] web:text-[23px] leading-[1.32] font-bold">{say(line)}</p>
              <ul className="list-none mt-3 web:mt-3.5 text-[16px] web:text-[19px] leading-[1.5]">{facts.filter(Boolean).map((f, i) => <li key={i} className={f.strong ? 'font-bold' : 'font-medium'}>{f.strong ? say(f.strong) : f.flag ? <span className="inline-flex items-center gap-2">{f.text}<Flag src={f.flag} className="w-6 h-4" /></span> : say(f)}</li>)}</ul>
            </div>
          </div>
          <div className="relative mt-5 web:mt-8 flex justify-between web:justify-start gap-3 web:gap-11">{stats.map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[25px] web:text-[50px]" />)}</div>
        </div>
      </section>
    </>
  );
}

// past is set when this is an old career opened from the Hall of Records.
export default function RetirementScreen({ past = null }) {
  const { handleNewGame, player, safeNationalities, setPlayer, setScreen } = useAppContext();
  const score = useMemo(() => computeCareerScore(player), [player]);
  const natObj = (safeNationalities || []).find(n => n.id === player.nat);
  const country = natObj?.name || player.nat || '';
  const c = useMemo(() => careerOf(player, score, country), [player, score, country]);
  const { history, home, homeName, headline, isGoalie, span, titles, awards, hof, all } = c;
  const look = clubLook(home.team, home.league);
  const flag = flagFor(player.nat);
  const theClub = withTeamArticle(homeName, home.league);
  const number = numberAt(player, home.team, home.league);
  const tier = TIERS[c.tierIdx];

  // Filed the moment he gets here, not when he leaves: the save is already
  // gone, and closing the page would have lost the career.
  const filed = useRef(false);
  useEffect(() => {
    if (past || filed.current || player.hallId) return;
    filed.current = true;
    const nhl = player.stats?.nhl || {};
    const hallId = saveCareer({
      name: player.name, pos: player.pos, number,
      games: nhl.games || 0,
      points: isGoalie ? sv3(nhl.saves || 0, nhl.shots || 0) : (nhl.goals || 0) + (nhl.assists || 0),
      cups: history.filter(s => s.titleWon && (s.titleLeague || s.league) === 'NHL').length,
      awards, earnings: c.earnings,
      team: homeName, logo: home.team, league: home.league,
      isLegend: c.isLegend, careerScore: score.total,
      // What he built with his own money (utils/legacyBuys).
      built: legacyLine(player)
    }, player);
    setPlayer(p => ({ ...p, hallId }));
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Its Hall of Records entry is remembered, so the coaching career can be
  // added to it when that ends too.
  const takeTheBench = () => {
    setPlayer(p => ({ ...p, coach: { ...makeCoachRecord({ fanStatus: p.fanStatus, year: seasonYear(p) }), hallId: p.hallId } }));
    setScreen('coach');
  };

  const t = headline || all;
  const regular = isGoalie ? [[t.games, 'Games'], [t.wins, 'Wins'], [sv3(t.saves, t.shots), 'Save %'], [gaa2(t.saves, t.shots, t.games), 'GAA'], [t.shutouts, 'Shutouts']]
    : [[t.games, 'Games'], [t.goals, 'Goals'], [t.assists, 'Assists'], [t.goals + t.assists, 'Points'], [t.pim, 'PIM']];
  const playoffs = isGoalie ? [[t.poGames, 'Games'], [sv3(t.poSaves, t.poShots), 'Save %'], [gaa2(t.poSaves, t.poShots, t.poGames), 'GAA'], [t.poShutouts, 'Shutouts']]
    : [[t.poGames, 'Games'], [t.poGoals, 'Goals'], [t.poAssists, 'Assists'], [t.poGoals + t.poAssists, 'Points']];
  const ended = player.storylines?.endedByInjury?.label;
  const years = history.map(s => ({ year: s.year, team: s.team, league: s.league, value: isGoalie ? s.wins || Math.round((s.games || 0) * 0.5) : (s.goals || 0) + (s.assists || 0) }));
  const cups = caseOf(c);
  const first = cups[0]?.cup && history.findLast(s => s.titleWon && (s.titleLeague || s.league) === cups[0].cup);
  if (first && cups[0].years.length === 1) cups[0].team = getFullTeamName(first.team, first.league);

  const card = {
    look, name: player.name, big: c.peakOvr, bigLabel: 'Peak Rating', score: score.total, tier: { name: score.tier, hex: tier.hex }, bars: years.map(y => ({ ...y, v: y.value })),
    lines: [[c.posName, country, span].filter(Boolean).join(', '), `${c.draftLine}.${c.captainYears ? ` Captain for ${plural(c.captainYears, 'season')}.` : ''}`],
    stats: regular.slice(0, 4).map(([v, l], i) => [typeof v === 'number' ? v.toLocaleString('en-US') : v, i === 0 && headline ? `${leagueLabel(headline.league)} Games` : l]),
    trophies: cups.slice(0, 5).map(h => ({ img: h.cup ? getPlayoffTrophyImage(h.cup) : h.metal ? MEDAL_IMAGES[h.metal] : getAwardImage(h.raw) || getAwardImage(h.name), name: `${h.years.length > 1 ? `${h.years.length}× ` : ''}${h.name.replace(/ (Gold|Silver|Bronze)$/, '').replace(/^Olympic$/, 'Olympics').replace(/ Memorial| Trophy$/g, m => (m === ' Memorial' ? '' : m))}` }))
  };

  return (
    <Page alone>
      {past && <div className="max-w-[1280px] mx-auto px-4 web:px-10 py-3"><Press onClick={past.onBack}>Back</Press></div>}
      <SendOff look={look} team={home.team} league={home.league} tier={score.tier} name={player.name} line={c.sendOff}
               banner={c.isLegend && number ? { name: surnameOf(player.name), number, years: span } : null}
               facts={[
                 { text: `${POS_NAME[player.pos] || player.pos}, ${country}`, flag },
                 `Retired at ${player.age}${span ? `, after ${plural(history.length, 'season')}` : ''}${ended ? `. A hard-fought career, cut short by ${article(ended)} ${ended}.` : ''}`,
                 { strong: `${plural(home.games, 'game')} with ${theClub}` }, c.draftLine, ownershipLine(player)
               ]}
               stats={[[c.peakOvr, 'Peak Rating'], [titles, titles === 1 ? 'Title' : 'Titles'], [awards, awards === 1 ? 'Trophy' : 'Trophies'], [formatMoney(c.earnings), 'Earnings']]} />
      <Halves look={look} halves={[{ title: 'Regular Season', cells: regular }, { title: 'Playoffs', cells: playoffs, none: !t.poGames && `You never played a playoff game${headline ? ` in ${leagueWithArticle(headline.league)}` : ''}.` }]} />
      <ChallengeBand player={player} ended past={!!past} />
      {hof?.inducted && (
        <HallPlaque name={player.name} inducted={`Inducted ${hof.classYear}, ${hof.ballot}`}>
          {`${POS_NAME[player.pos] || player.pos}, ${span}. ${plural(all.games, 'game')} across ${plural(history.length, 'season')}${titles > 0 ? `, ${plural(titles, 'championship')}` : ''}${awards > 0 ? `, ${plural(awards, 'trophy', 'trophies')}` : ''}. You made your name with ${theClub}.`}
        </HallPlaque>
      )}
      {hof?.nearMiss && <Part title="So Close to the Hall" bg="#D5DFEE"><p className="mt-3 max-w-[760px] text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(`You were on the ballot from ${hof.eligible} and never got in. There's a space on the wall that stayed empty.`)}</p></Part>}
      <Ladder score={score} tiers={TIERS} idx={c.tierIdx} at={c.ladderAt} />
      <TrophyCase items={cups} empty="You never won anything you could put on a shelf." />
      {history.length > 0 && (
        <Part title="Season by Season" sub={`${isGoalie ? 'Wins' : 'Points'} each season, and who you played for`}>
          <Skyline bars={years} unit={isGoalie ? 'Wins' : 'Points'} />
          <SeasonTable career={c} />
        </Part>
      )}
      <CountryTable career={c} look={nationLook(player.nat, flag)} flag={flag} country={natObj?.sentenceName || country || 'Your Country'} />
      <Records records={c.brokenRecords} />
      <DraftClass titles={titles} awards={awards} player={player} score={score} look={look} />
      <Part title="Your Career Card" bg="#D5DFEE"><CareerCard card={card} fileName={`${(player.name || 'career').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '-').toLowerCase()}-career-card`} /></Part>
      <Goodbye look={look} go={past ? past.onBack : handleNewGame} label={past ? 'Back to the Start' : 'Start a New Career'}
               other={past ? past.onOther && ['See Your Coaching Career', past.onOther] : canCoach(player) && ['Get Behind the Bench', takeTheBench]} />
    </Page>
  );
}

/** Every record he broke, with the man he took it off. Nobody in the simulated league can take one back. */
function Records({ records }) {
  if (!records.length) return null;
  return (
    <Part title="Records Broken" sub={records.length === 1 ? 'Still standing' : `${records.length}, all still standing`} bg="#ffffff">
      <ul className="list-none mt-4 web:mt-6 grid gap-2 web:grid-cols-2">
        {records.map((r, i) => {
          const label = RECORD_LABEL[r.key], more = r.times - 1, o = r.original;
          const raised = more === 1 ? 'once more' : more === 2 ? 'twice more' : `${more} more times`;
          const taken = !o ? '' : more > 0 && r.firstYear != null
            ? ` You took it off ${o.holder}, who had ${o.value} in ${o.year}, in ${seasonLabel(r.firstYear)}, then raised it ${raised}.` : ` You took it off ${o.holder}, who had ${o.value} in ${o.year}.`;
          return (
            <li key={i} className="bg-ice px-4 py-3.5 web:px-6 web:py-5 flex items-start gap-4 web:gap-6">
              <b className="wide shrink-0 min-w-[64px] web:min-w-[96px] text-[28px] web:text-[42px] leading-none">{formatRecord(r.key, r.value)}</b>
              <span><b className="head block text-[17px] web:text-[21px] leading-[1.15]">{label.charAt(0).toUpperCase() + label.slice(1)}</b><span className="block mt-1 text-[16px] web:text-[17px] leading-[1.4] font-medium">{say(`${r.scope === 'league' ? `${leagueLabel(r.league)} record` : `${getFullTeamName(r.club, r.league)} record`}, set in ${seasonLabel(r.year)}.${taken}`)}</span></span>
            </li>
          );
        })}
      </ul>
    </Part>
  );
}

/** The whole class ranked by career score, him included: the first eight, and him wherever he finished. */
function DraftClass({ player, score, look, titles, awards }) {
  const isClass = classWord(player) === 'draft class';
  const seatMe = isClass ? player.draftPick : null;
  const peers = seatPlayerPick(player.peers, seatMe, isClass ? player.draftTeam : null) || [];
  const classmates = peers.filter(c => (c.career?.seasons || 0) > 0 && (!isClass || c.pick));
  if (!classmates.length) return null;
  const nhlOf = (c) => c.career?.nhl || c.career || {};
  const rows = [
    ...classmates.map(c => {
      const n = nhlOf(c);
      return {
        name: c.name, nat: c.nat, pos: c.pos, gp: n.gp || 0, pts: (n.g || 0) + (n.a || 0), sho: n.sho || 0,
        score: peerCareerScore(c), pick: c.pick, team: c.draftedBy,
        cups: c.career.titles || 0, trophies: c.career.trophies || 0, me: false
      };
    }),
    {
      name: 'You', nat: player.nat, pos: player.pos, gp: player.stats?.nhl?.games || 0,
      pts: (player.stats?.nhl?.goals || 0) + (player.stats?.nhl?.assists || 0),
      sho: player.stats?.nhl?.shutouts || 0, score: score.total,
      pick: player.draftPick, team: player.draftTeam,
      cups: titles, trophies: awards, me: true
    }
  ].sort((x, y) => y.score - x.score);
  // The top eight, and him wherever he finished.
  const top = rows.slice(0, 8);
  const shown = top.some(r => r.me) ? top : [...top, rows.find(r => r.me)];
  const honours = (r) => [r.cups > 0 && plural(r.cups, 'title'), r.trophies > 0 && plural(r.trophies, 'trophy', 'trophies')].filter(Boolean).join(', ');
  return (
    <Part title={isClass ? 'Your Draft Class' : 'Your Draft Year'}
          sub={isClass ? (player.classDraftYear ? `Taken in the ${player.classDraftYear} NHL Draft` : 'Taken in your NHL Draft')
            : player.draftPick ? `Eligible in ${player.classDraftYear || 'your first year'}, you went in ${player.draftYear || 'a later draft'}` : 'You went undrafted'}>
      <table className="mt-4 w-full border-collapse text-left text-[15px] web:text-[17px]">
        <thead className="max-web:sr-only text-[14px]"><tr className="h-7"><th className="w-14"><span className="sr-only">Place</span></th><th>Player</th><th className="w-[60px]">Pos</th><th className="w-[118px]">Drafted</th><th>Honours</th><th className="w-[90px] text-right">NHL GP</th><th className="w-[90px] text-right">Points</th><th className="w-[116px] text-right pr-4">Score</th></tr></thead>
        <tbody>
          {shown.map((r, i) => (
            <tr key={`${r.name}-${r.pick}`} className="h-[58px] web:h-12" style={r.me ? ground(look) : { background: i % 2 ? '#F4F7FA' : '#fff' }}>
              <td className="pl-3 web:pl-4 w-9 web:w-14"><b className="head text-[17px] web:text-[20px]">{rows.indexOf(r) + 1}</b></td>
              <th scope="row" className="font-extrabold leading-[1.2] py-1.5"><span className="flex items-center gap-2.5 web:gap-3">{flagFor(r.nat) ? <Flag nat={r.nat} className="w-6 h-[17px] web:w-7 web:h-5" /> : <span className="w-6 web:w-7" />}<span>{r.name}<span className="web:hidden">, {spotOf(r.pos)}</span><span className="web:hidden block text-[14px] font-semibold">{honours(r)}</span></span></span></th>
              <td className="max-web:hidden">{spotOf(r.pos)}</td>
              <td className="max-web:w-10"><span className="flex items-center gap-3"><span className="max-web:hidden w-12 text-right font-semibold">{r.pick ? ordinal(r.pick) : ''}</span>{r.team ? <Crest team={r.team} league="NHL" on={r.me ? look : 'light'} className="w-[34px] h-[30px]" alt={getFullTeamName(r.team, 'NHL')} /> : <span className="max-web:hidden font-medium">Undrafted</span>}</span></td>
              <td className="max-web:hidden font-semibold">{honours(r)}</td>
              <td className="max-web:hidden text-right tabular-nums">{r.gp.toLocaleString('en-US')}</td><td className="max-web:hidden text-right tabular-nums">{r.pos === 'G' ? `${r.sho} SO` : r.pts.toLocaleString('en-US')}</td>
              <td className="text-right pr-3 web:pr-4"><b className="head text-[17px] web:text-[20px]">{r.score.toLocaleString('en-US')}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Part>
  );
}
