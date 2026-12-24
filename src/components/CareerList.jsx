import { useState } from 'react';
import { getFullTeamName } from '../utils/appHelpers';
import { leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { TAG_AMBER } from '../utils/ui';
import { Cell, Heading } from './Dashboard';
import TeamLogo from './TeamLogo';

const RECENT_SEASONS = 5;
const yearLabel = (y) => `${y}/${String(y + 1).slice(2)}`;

/**
 * A career season by season, oldest first, the same for a player
 * (CareerPanel) and a coach (coach/CoachDashboard): one big number, the
 * totals under it ([label, value, tone]), and a tile a season. A row is
 * { key, year, league, team, result, tone, stat, gold }: result and stat are
 * the right-hand side of its two lines, gold tints a year with a title, and
 * letter and won are the player's.
 */
export default function CareerList({ title, big, bigLabel, totals, rows }) {
  // The last few seasons, with the early ones a tap away.
  const [early, setEarly] = useState(false);
  const hidden = early ? 0 : Math.max(0, rows.length - RECENT_SEASONS);
  return (
    <div>
      <Heading>{title}</Heading>
      <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden shadow-lg text-center">
        <div className="pt-3 pb-1">
          <p className="text-2xl font-black number-font leading-none text-white">{big}</p>
          <p className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8] mt-1">{bigLabel}</p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[rgba(255,255,255,0.05)]">
          {totals.map(([label, value, tone]) => <Cell key={label} label={label} value={value} tone={tone} />)}
        </div>
      </div>
      {!!rows.length && (
        <ol className="mt-2.5 space-y-1.5">
          {rows.length > RECENT_SEASONS && (
            <li>
              <button type="button" onClick={() => setEarly(!early)} aria-expanded={early}
                className="w-full rounded-md px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 bg-white/[0.025] hover:text-slate-200 cursor-pointer">
                {early ? 'Hide earlier seasons' : `Show ${hidden} earlier season${hidden === 1 ? '' : 's'}`}
              </button>
            </li>
          )}
          {rows.slice(hidden).map(r => (
            <li key={r.key} className={`rounded-md px-2 py-1.5 font-bold ${r.gold ? 'bg-[#F59E0B]/[0.08]' : 'bg-white/[0.025]'}`}>
              <div className="flex items-baseline justify-between gap-2 text-[10px]">
                <span className="whitespace-nowrap">
                  <span className="text-[#8c96a8] number-font">{yearLabel(r.year)}</span>
                  <span className="ml-1.5 text-[9px] font-black" style={{ color: leagueHue(r.league) }}>{leagueLabel(r.league)}</span>
                </span>
                <span className={`text-right font-black ${r.tone}`}>{r.result}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px]">
                <TeamLogo teamId={r.team} league={r.league} isAHL={r.league === 'AHL'} size="tiny" />
                <span className="min-w-0 flex-1 break-words text-slate-200 leading-tight">{getFullTeamName(r.team, r.league)}{r.letter && <span className="ml-1.5 font-black text-white" title={r.letter === 'C' ? 'Captain' : 'Alternate captain'}>{r.letter}</span>}</span>
                {r.stat && <span className="shrink-0 number-font text-[10px] text-[#8c96a8]">{r.stat}</span>}
              </div>
              {!!r.won?.length && <div className="mt-1.5 flex flex-wrap gap-1">{r.won.map(w => <span key={w} className={TAG_AMBER}>{w}</span>)}</div>}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
