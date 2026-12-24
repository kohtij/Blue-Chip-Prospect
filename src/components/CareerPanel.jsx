// HIS CAREER, YEAR BY YEAR.
//
// The player's side of the coach's career panel, in the same layout
// (CareerList): on a wide screen it sits on the right of the page and gains a
// season every year. The season being played counts as it goes.
import { useAppContext } from '../AppContext';
import { careerTrophies, statBucketOf, summariseStints } from '../utils/gameHelpers';
import { seasonYear } from '../utils/season';
import CareerList from './CareerList';

const pct = (saves, shots) => (shots > 0 ? (saves / shots).toFixed(3).replace(/^0/, '') : '--');
const points = (s) => (s.goals || 0) + (s.assists || 0);

// What he won that year, and only that: trophies, medals and All-Star picks,
// not the records he broke. The year and the note in brackets go, since the
// line has the year already: "Gold, World Juniors 2029" is World Juniors gold.
const wonIn = (s) => [...new Set((s.awards || []).map(String).filter(a => !/broke/i.test(a))
  .map(a => a.replace(/\s*\([^)]*\)/g, '').replace(/\s*\b20\d\d\b\s*/g, ' ').trim()
    .replace(/^(Gold|Silver|Bronze), (.+)$/, (_, medal, where) => `${where} ${medal}`)))];

export default function CareerPanel() {
  const { player } = useAppContext();
  const goalie = player.pos === 'G';
  const past = player.seasonHistory || [];
  const year = seasonYear(player);
  const live = past.at(-1)?.year === year ? null : summariseStints(player.season?.stints);
  const seasons = [...past, ...(live ? [{ ...live, year, team: player.team, league: player.league, ovr: player.ovr }] : [])];
  const rows = seasons.map((s, i) => {
    // His OVR that year, green when it went up and red when it came down.
    // Seasons from before 3.26 didn't write it down.
    const step = s.ovr && seasons[i - 1]?.ovr ? s.ovr - seasons[i - 1].ovr : 0;
    return {
      key: `${s.year}-${i}`, year: s.year, league: s.league, team: s.team, gold: s.titleWon, won: wonIn(s),
      letter: s.isCaptain ? 'C' : s.isAlternate ? 'A' : null,
      result: s.ovr ? `${s.ovr} OVR` : '', tone: step > 0 ? 'text-[#22E748]' : step < 0 ? 'text-[#ef4444]' : 'text-slate-300',
      stat: `${s.games || 0} GP, ${goalie ? pct(s.saves, s.shots) : `${points(s)} PTS`}`
    };
  });

  // His NHL totals once he has any, the level he's at until then.
  const inNhl = (player.stats?.nhl?.games || 0) > 0;
  const t = player.stats?.[inNhl ? 'nhl' : statBucketOf(player.league, player.age)] || {};
  const trophies = ['Trophies', careerTrophies(player).total, 'text-[#F59E0B]'];

  return (
    <div className="border border-[rgba(255,255,255,0.08)] rounded-[14px] p-4 sm:p-5">
      <CareerList title={inNhl ? 'NHL Career' : 'Your Career'} rows={rows}
                  big={goalie ? t.wins || 0 : points(t)} bigLabel={goalie ? 'Wins' : 'Points'}
                  totals={goalie ? [['Games', t.games || 0], ['SV%', pct(t.saves, t.shots)], trophies] : [['Games', t.games || 0], ['Goals', t.goals || 0], trophies]} />
    </div>
  );
}
