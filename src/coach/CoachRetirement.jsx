// THE END OF A COACHING CAREER, ON ONE PAGE.
//
// Built from the player's send-off (screens/RetirementScreen), in the colours
// of the club where his coaching mattered most.
import { getAwardImage, getPlayoffTrophyImage, MEDAL_IMAGES } from '../data/awards';
import { surnameOf } from '../data/names';
import { nationalities } from '../data/teams';
import { ChallengeBand } from '../home/Bits';
import { HallPlaque, Part, TrophyCase } from '../home/Career';
import CareerCard from '../home/CareerCard';
import { Crest, Page, Stat } from '../home/kit';
import { ground } from '../home/look';
import { Goodbye, Ladder, SendOff } from '../screens/RetirementScreen';
import { getFullTeamName } from '../utils/appHelpers';
import { countCase, seasonLabel } from '../utils/careerPage';
import { computeCareerScore, hallOfFame } from '../utils/careerScore';
import { clubLook } from '../utils/clubLook';
import { formatMoney, withTeamArticle } from '../utils/format';
import { flagFor } from '../utils/peers';
import { COACH_TIERS, coachingRecords, coachingSummary, coachingTier, shelfOf, signatureClub, sumBy } from './legacy';
import CoachSeasons from './SeasonTable';

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const clubName = (s) => getFullTeamName(s.team, s.league);
const record = (s) => `${s.w}-${s.l}-${s.otl}`;
const points = (s) => s.w * 2 + (s.otl || 0);
// The NHL marks every coach is measured against: Scotty Bowman's.
const BOWMAN = { games: 2141, wins: 1244, cups: 9 };

const SEND_OFF = {
  'Coaching Legend': 'Few coaches anywhere have won more.',
  'Hall of Famer': 'The Hall of Fame has a place for what you did behind a bench.',
  'Proven Winner': 'You won wherever they gave you a bench.',
  'Respected Bench Boss': 'Players wanted to play for you, and owners kept hiring you.',
  Journeyman: 'Not every bench came with a chance, but you made the most of the ones that did.'
};

export default function CoachRetirement({ player, coach, onNewCareer, onKeepCoaching, past = null }) {
  const h = coach.history || [];
  const sum = coachingSummary(coach), tier = coachingTier(coach), records = coachingRecords(coach);
  const natObj = nationalities.find(n => n.id === player.nat);
  const sig = signatureClub(h) || { team: coach.job?.team, league: coach.job?.league, seasons: 0, titles: 0 };
  const look = clubLook(sig.team, sig.league);
  const theClub = withTeamArticle(getFullTeamName(sig.team, sig.league), sig.league);
  // Where the career lands on the ladder, as the player's does.
  const idx = COACH_TIERS.findIndex(t => t.name === tier.name), next = COACH_TIERS[idx + 1];
  const inHall = !!h.length && idx >= COACH_TIERS.findIndex(t => t.name === 'Hall of Famer');
  const asPlayer = !coach.direct && hallOfFame(computeCareerScore(player), null)?.inducted;
  const at = ((idx + (next ? Math.min(1, Math.max(0, (tier.score - COACH_TIERS[idx].from) / (next.from - COACH_TIERS[idx].from))) : 1)) / COACH_TIERS.length) * 100;
  const benches = sumBy(h, s => `${s.league}:${s.team}`).sort((a, b) => b.seasons - a.seasons || b.titles - a.titles);
  const there = h.filter(s => s.team === sig.team && s.league === sig.league);
  const winsThere = there.reduce((a, s) => a + (s.w || 0), 0);
  const spell = `${plural(sig.seasons, 'season')}${sig.titles ? ` and ${plural(sig.titles, 'title')}` : ''} with ${theClub}`;
  const trophies = shelfOf(coach), { titles, awards } = countCase(trophies);
  const paid = player.stats?.careerEarnings || player.stats?.earnings;
  const gp = sum.w + sum.l + sum.otl;

  const card = {
    look, name: player.name, big: coach.ovr, bigLabel: 'Coach Rating', score: tier.score, tier: { name: tier.name, hex: tier.hex },
    bars: h.map(s => ({ v: s.w || 0, team: s.team, league: s.league })),
    lines: [['Head coach', natObj?.name, h.length && `${h[0].year} to ${h.at(-1).year + 1}`].filter(Boolean).join(', '), ...(sig.seasons ? [`${spell}.`] : [])],
    stats: [[sum.w.toLocaleString('en-US'), 'Wins'], [sum.seasons, sum.seasons === 1 ? 'Season' : 'Seasons'], [titles, titles === 1 ? 'Title' : 'Titles'], [gp ? ((points(sum) / (gp * 2)) * 100).toFixed(1) : '0.0', 'Points %']],
    trophies: trophies.slice(0, 5).map(t => ({ img: t.cup ? getPlayoffTrophyImage(t.cup) : t.metal ? MEDAL_IMAGES[t.metal] : getAwardImage(t.name), name: `${t.years.length > 1 ? `${t.years.length}× ` : ''}${t.name.replace(/ (Gold|Silver|Bronze|Trophy|Award)$/, '')}` }))
  };

  return (
    <Page alone>
      <SendOff look={look} team={sig.team} league={sig.league} tier={tier.name} name={player.name} line={SEND_OFF[tier.name]}
               banner={inHall && winsThere ? { name: surnameOf(player.name), number: winsThere, under: 'Wins', years: `${there[0].year}-${there.at(-1).year + 1}` } : null}
               facts={[
                 { text: `Head coach${natObj ? `, ${natObj.name}` : ''}`, flag: flagFor(player.nat) },
                 `Retired at ${player.age}, after ${plural(sum.seasons, 'season')} behind the bench`,
                 sig.seasons > 0 && { strong: spell },
                 paid > 0 && `Earned ${formatMoney(paid)} ${coach.direct ? 'behind the bench' : 'as a player and a coach'}`
               ]}
               stats={[[coach.ovr, 'Coach Rating'], [sum.w, 'Wins'], [titles, titles === 1 ? 'Title' : 'Titles'], [awards, awards === 1 ? 'Trophy' : 'Trophies']]} />
      <ChallengeBand player={player} ended past={!!past} />
      {/* Coaches go in as builders, four years after the last season as a player does. */}
      {inHall && (
        <HallPlaque name={player.name} inducted={`Inducted ${h.at(-1).year + 4}, Builder Category`}>
          {`Head coach, ${h[0].year} to ${h.at(-1).year + 1}. ${sum.w.toLocaleString('en-US')} wins in ${plural(sum.seasons, 'season')}${titles > 0 ? `, ${plural(titles, 'championship')}` : ''}${awards > 0 ? `, ${plural(awards, 'trophy', 'trophies')}` : ''}. You made your name behind the bench with ${theClub}.${asPlayer ? ' Your plaque as a player hangs in the same room.' : ''}`}
        </HallPlaque>
      )}
      <Ladder title="Your Coaching Career" score={{ total: tier.score, tier: tier.name }} tiers={COACH_TIERS} idx={idx} at={at} />
      {benches.length > 0 && (
        <ul className="list-none web:flex web:flex-wrap" aria-label="The benches you held">
          {benches.map(b => {
            const l = clubLook(b.team, b.league);
            return (
              <li key={`${b.league}${b.team}`} className="web:flex-auto web:min-w-[30%] px-4 py-3.5 web:px-9 web:py-7 flex items-center gap-4 web:gap-6" style={ground(l)}>
                <Crest team={b.team} league={b.league} on={l} className="w-[74px] h-[66px] web:w-[100px] web:h-[92px] shrink-0" alt="" />
                <span><span className="head block text-[17px] web:text-[22px] leading-[1.1]">{clubName(b)}</span><b className="wide block mt-1 text-[24px] web:text-[34px] leading-none whitespace-nowrap">{record(b)}</b><span className="block mt-1.5 text-[15px] web:text-[17px] leading-[1.2] font-semibold">{plural(b.seasons, 'season')}{b.titles > 0 && `, ${plural(b.titles, 'title')}`}</span></span>
              </li>
            );
          })}
        </ul>
      )}
      <TrophyCase items={trophies} empty="No banners, but a lot of players who are better for having played for you." />
      {records.mostWins && (
        <div className="web:flex web:justify-center bg-white"><div className="web:flex web:w-full web:max-w-[1280px]">
          <section className="flex-1 min-w-0 bg-white px-4 py-6 web:px-10 web:py-11">
            <h2 className="wide text-[26px] web:text-[44px] leading-[.98]">The Record Book</h2>
            <div className="mt-4 web:mt-7 grid grid-cols-2 gap-x-4 gap-y-5 web:gap-y-8">
              {[
                [records.mostWins.w, 'Most wins in a season', `${clubName(records.mostWins)}, ${seasonLabel(records.mostWins.year)}`],
                records.biggestBeat.delta > 0 ? [records.biggestBeat.delta, `${records.biggestBeat.delta === 1 ? 'Place' : 'Places'} better than the target`, seasonLabel(records.biggestBeat.year)] : [0, 'Seasons better than the target'],
                [records.longestSpell.seasons, `${records.longestSpell.seasons === 1 ? 'Season' : 'Seasons'} at one club`, clubName(records.longestSpell)],
                [records.seriesWon, 'Playoff series won']
              ].map(([v, l, note]) => <div key={l}><Stat v={v} l={l} size="text-[36px] web:text-[62px]" />{note && <p className="mt-1 text-[15px] web:text-[16px] leading-[1.25] font-semibold">{note}</p>}</div>)}
            </div>
          </section>
          {records.nhl && (
            <section className="bleed-right flex-1 min-w-0 px-4 py-6 web:px-10 web:py-11" style={ground(look)}>
              <h2 className="wide text-[26px] web:text-[44px] leading-[.98]">Chasing the NHL Records</h2>
              <p className="mt-2 web:mt-4 text-[16px] web:text-[19px] leading-[1.35] font-medium">Scotty Bowman holds all three.</p>
              {[['NHL Wins', records.nhl.wins, BOWMAN.wins], ['NHL Games', records.nhl.games, BOWMAN.games], ['Stanley Cups', records.nhl.cups, BOWMAN.cups]].map(([l, v, top]) => (
                <div key={l} className="mt-4 web:mt-6">
                  <p className="flex items-baseline justify-between text-[16px] web:text-[19px] font-medium"><span>{l}</span><span><b className="head text-[22px] web:text-[30px]">{v.toLocaleString('en-US')}</b> of {top.toLocaleString('en-US')}</span></p>
                  <span aria-hidden="true" className="block mt-1.5 h-5 web:h-7" style={{ background: 'color-mix(in srgb, currentColor 24%, transparent)' }}><span className="block h-full bg-current" style={{ width: `${Math.min(100, (v / top) * 100)}%` }} /></span>
                </div>
              ))}
            </section>
          )}
        </div></div>
      )}
      {h.length > 0 && (
        <Part title="Season by Season">
          <CoachSeasons history={h} />
        </Part>
      )}
      <Part title="Your Career Card" bg="#D5DFEE"><CareerCard card={card} fileName={`${(player.name || 'career').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '-').toLowerCase()}-coaching-card`} /></Part>
      <Goodbye look={look} go={past ? past.onBack : onNewCareer} label={past ? 'Back to the Start' : 'Start a New Career'}
               other={past ? past.onOther && ['See Your Playing Career', past.onOther] : onKeepCoaching && ['Keep Coaching', onKeepCoaching]} />
    </Page>
  );
}
