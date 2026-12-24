// HIS CAREER, YEAR BY YEAR.
//
// The player's side of the coach's career panel: on a wide screen it sits on
// the right of the page and gains a line every season. Totals on top, then
// every season with where he played, what he did, how good he was and what he
// won. The season being played counts as it goes. Assists aren't in the totals:
// they're the points without the goals.
import { useAppContext } from '../AppContext';
import { careerTrophies, statBucketOf, summariseStints } from '../utils/gameHelpers';
import { seasonYear } from '../utils/season';
import { Cell, Heading, Strip } from './Dashboard';
import TeamLogo from './TeamLogo';

const yearLabel = (y) => `${String(y).slice(2)}/${String(y + 1).slice(2)}`;
const pct = (saves, shots) => (shots > 0 ? (saves / shots).toFixed(3).replace(/^0/, '') : '--');
// "2042 Stanley Cup" is just the Stanley Cup on the line of that season, and
// "Gold, World Juniors 2029" is World Juniors gold.
const wonIn = (s) => [
  s.isCaptain ? 'Captain' : s.isAlternate ? 'Alternate captain' : null,
  ...new Set((s.awards || []).map(a => String(a).replace(/\s*\b20\d\d\b\s*/g, ' ').trim()
    .replace(/^(Gold|Silver|Bronze), (.+)$/, (_, medal, where) => `${where} ${medal.toLowerCase()}`)))
].filter(Boolean);

export default function CareerPanel() {
  const { player } = useAppContext();
  const goalie = player.pos === 'G';
  const past = player.seasonHistory || [];
  const year = seasonYear(player);
  const live = past.at(-1)?.year === year ? null : summariseStints(player.season?.stints);
  const rows = [...past, ...(live ? [{ ...live, year, team: player.team, league: player.league, ovr: player.ovr, now: true }] : [])];
  // Seasons from before 3.26 didn't write down how good he was.
  const rated = rows.some(s => s.ovr && !s.now) || (!!live && !past.length);

  // His NHL totals once he has any, the level he's at until then.
  const inNhl = (player.stats?.nhl?.games || 0) > 0;
  const t = player.stats?.[inNhl ? 'nhl' : statBucketOf(player.league, player.age)] || {};
  const head = goalie ? ['GP', 'W', 'SV%'] : ['GP', 'G', 'A', 'PTS'];
  const line = (s) => (goalie
    ? [s.games, s.wins, pct(s.saves, s.shots)]
    : [s.games, s.goals, s.assists, (s.goals || 0) + (s.assists || 0)]).map(v => v ?? 0);
  const totals = line(t);
  const trophies = careerTrophies(player).total;
  const cell = 'shrink-0 text-right tabular-nums';
  const width = (h) => (h === 'SV%' ? 'w-9' : h === 'PTS' ? 'w-8' : 'w-6');

  return (
    <div className="border border-[rgba(255,255,255,0.08)] rounded-[14px] p-5 flex flex-col gap-4">
      <Strip title={inNhl ? 'NHL Career' : 'Your Career'} cols={4}>
        {head.map((h, i) => h !== 'A' && <Cell key={h} value={totals[i]} label={h} tone={h === 'PTS' || h === 'SV%' ? 'text-[#22E748]' : 'text-white'} />)}
        <Cell value={trophies} label="Trophies" tone="text-[#F59E0B]" />
      </Strip>
      <div>
        <Heading>Year by Year</Heading>
        {rows.length ? (
          <>
            <div aria-hidden="true" className="px-2 pb-1 flex items-center gap-1 text-[11px] font-bold text-[#8c96a8]">
              <span className="flex-1" />
              {head.map(h => <span key={h} className={`${cell} ${width(h)}`}>{h}</span>)}
              {rated && <span className={`${cell} w-8`}>OVR</span>}
            </div>
            <ol className="flex flex-col gap-1">
              {rows.map((s, i) => {
                const won = wonIn(s);
                return (
                  <li key={`${s.year}-${i}`} className={`rounded-lg px-2 py-1.5 ${s.titleWon ? 'bg-[#F59E0B]/[0.14]' : s.now ? 'bg-[#3F6CF5]/25' : 'bg-white/[0.045]'}`}>
                    <div className="flex items-center gap-1 text-xs font-bold text-slate-300">
                      <span className="flex-1 flex items-center gap-2 tabular-nums">
                        {yearLabel(s.year)}
                        <TeamLogo teamId={s.team} league={s.league} isAHL={s.league === 'AHL'} size="tiny" />
                      </span>
                      {line(s).map((v, k) => <span key={head[k]} className={`${cell} ${width(head[k])} ${k === head.length - 1 ? 'text-white font-black' : ''}`}>{v}</span>)}
                      {rated && <span className={`${cell} w-8 text-[#9FB4FF]`}>{s.ovr ?? ''}</span>}
                    </div>
                    {!!won.length && <p className="mt-0.5 text-[11px] font-semibold leading-snug text-[#F59E0B] break-words">{won.join(', ')}</p>}
                  </li>
                );
              })}
            </ol>
          </>
        ) : <p className="px-0.5 text-xs text-slate-400 leading-snug">Your first season goes here once it starts.</p>}
      </div>
    </div>
  );
}
