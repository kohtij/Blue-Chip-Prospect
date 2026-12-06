// THE COMBINE, AND THE PICK, ON ONE SCREEN.
//
// Three kids on free agency's cards, each with his size, last season's line
// and the scouts' grades. He backs one, and the result comes in under the
// cards the way the player's own draft night reads (screens/DraftScreen):
// the club's selection, then the picks around it.
import { useEffect, useRef } from 'react';
import TeamLogo from '../components/TeamLogo';
import { LEAGUE_CONFIG, getOpponentPool, getTeamData, nationalities, readableAccent, teamAccent } from '../data/teams';
import { getFullTeamName } from '../utils/appHelpers';
import { ordinal } from '../utils/format';
import { TITLE_LG, kickerClass } from '../utils/ui';
import { draftPick } from './draft';
import { PerksAndFlaws, Row, ScreenHead } from './Cards';

const CEILING_TONE = { 'Star potential': '#F59E0B', 'Top-six potential': '#22E748', 'A regular one day': '#60a5fa', 'A long shot': '#94a3b8' };
const POSITION = { C: 'Centre', LW: 'Left wing', RW: 'Right wing', LD: 'Defence', RD: 'Defence', G: 'Goaltender' };
const flagOf = (nat) => (nationalities || []).find(n => n.id === nat);
// A grade's colour: the game's stat colours, green for the best.
const gradeTone = (v) => (v >= 80 ? '#22E748' : v >= 70 ? '#60a5fa' : v >= 60 ? '#F59E0B' : '#94a3b8');

/** The other two kids go a few picks later, to other clubs. */
function picksAround(c, chosen, team, league) {
  const clubs = getOpponentPool(league).map(t => t.id).filter(id => id !== team).sort(() => Math.random() - 0.5);
  let at = c.pick;
  const later = c.prospects.filter(p => p.man.id !== chosen.man.id).map((p, i) => {
    at += 1 + Math.floor(Math.random() * 3);
    return { pick: at, team: clubs[i], name: p.man.name, pos: p.man.pos, nat: p.man.nat, from: p.profile?.from };
  });
  return [{ pick: c.pick, team, name: chosen.man.name, pos: chosen.man.pos, nat: chosen.man.nat, from: chosen.profile?.from, mine: true }, ...later];
}

function Tile({ label, value }) {
  return (
    <div className="rounded-lg bg-[#101410] border border-[rgba(255,255,255,0.065)] px-1 py-2 text-center">
      <p className="number-font font-black text-white leading-none tabular-nums text-base sm:text-lg whitespace-nowrap">{value}</p>
      <p className="mt-1 text-[8px] sm:text-[9px] font-black uppercase tracking-[0.14em] text-slate-500">{label}</p>
    </div>
  );
}

function ProspectCard({ pr, team, league, status, onBack }) {
  const accent = teamAccent(getTeamData(team, league));
  const nat = flagOf(pr.man.nat);
  const p = pr.profile;
  const g = pr.man.pos === 'G';
  const tiles = p && (g ? [['GP', p.line.gp], ['SV%', p.line.sv], ['GAA', p.line.gaa]] : [['GP', p.line.gp], ['G', p.line.g], ['A', p.line.a], ['PTS', p.line.pts]]);
  const ceiling = CEILING_TONE[pr.ceiling] || '#94a3b8';
  return (
    <div className={`bg-[#0a0d0a] border rounded-xl relative overflow-hidden flex flex-col shadow-lg transition-opacity ${status === 'drafted' ? 'border-[#22E748]' : 'border-[rgba(255,255,255,0.065)]'} ${status === 'passed' ? 'opacity-50' : ''}`}>
      <div className="absolute inset-x-0 top-0 h-[3px] z-10" style={{ backgroundColor: accent }} />
      <div className="absolute inset-x-0 top-0 h-24 z-0 pointer-events-none opacity-[0.14]" style={{ background: `radial-gradient(120% 100% at 50% 0%, ${accent} 0%, transparent 70%)` }} />
      <div className="p-4 sm:p-5 flex flex-col flex-1 relative z-10">
        {/* The ceiling, once, on the card's top line. */}
        <div className="h-4 mb-2 flex items-center">
          <span className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] leading-none" style={{ color: ceiling }}>{pr.ceiling}</span>
        </div>
        <div className="flex items-center gap-3 mb-4 min-h-[48px]">
          {nat?.img ? <img src={nat.img} alt="" className="w-10 h-7 object-cover rounded-sm shrink-0" /> : <span className="w-10 h-7 shrink-0" />}
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-black text-white sports-font leading-tight uppercase tracking-wide break-words">{pr.man.name}</h3>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest block mt-1 break-words" style={{ color: readableAccent(accent) }}>
              {[POSITION[pr.man.pos], g ? null : pr.man.archetype, nat?.name].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>
        <div className="flex flex-col mb-4">
          <div className="flex items-baseline gap-1.5">
            <span className="text-3xl sm:text-4xl font-black text-white sports-font tracking-tighter">{pr.man.ovr}</span>
            <span className="text-[10px] sm:text-[11px] font-black text-slate-500 uppercase tracking-widest">OVR today</span>
          </div>
          <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
            {[`Age ${pr.man.age}`, p?.height, p?.weight, p?.hand].filter(Boolean).join(' · ')}
          </span>
        </div>
        {p && (
          <>
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 mb-1.5">Last season · {p.from}</p>
            <div className={`grid ${tiles.length === 3 ? 'grid-cols-3' : 'grid-cols-4'} gap-1 mb-4`}>
              {tiles.map(([label, value]) => <Tile key={label} label={label} value={value} />)}
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 mb-1.5">Scouts' grades</p>
            <div className="flex flex-col gap-1.5 mb-4">
              {p.grades.map(x => (
                <div key={x.name} className="flex items-center gap-2 text-[11px] sm:text-xs">
                  <span className="w-24 shrink-0 text-slate-300 font-semibold">{x.name}</span>
                  <span className="flex-1 h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <span className="block h-full rounded-full" style={{ width: `${x.value}%`, backgroundColor: gradeTone(x.value) }} />
                  </span>
                  <span className="w-6 text-right number-font font-black text-white">{x.value}</span>
                </div>
              ))}
            </div>
          </>
        )}
        {!p && <div className="mb-4 flex flex-col gap-1.5 text-[11px] sm:text-xs"><Row label="Plays" value={g ? 'Goaltender' : pr.man.archetype} /></div>}
        <div className="mb-5"><PerksAndFlaws perks={(pr.perks || []).map(name => ({ name }))} flaws={(pr.flaws || []).map(name => ({ name }))} /></div>
        {/* Before the pick, the button. After it, where he went, in the same
            place, so the card keeps its size. */}
        {status
          ? <p className={`mt-auto w-full py-3 rounded-xl text-center sports-font tracking-widest text-sm sm:text-base border ${status === 'drafted' ? 'text-[#22E748] border-[#22E748]/40 bg-[#22E748]/[0.08]' : status === 'backed' ? 'text-[#F59E0B] border-[#F59E0B]/40 bg-[#F59E0B]/[0.08]' : 'text-slate-500 border-[rgba(255,255,255,0.08)]'}`}>
              {status === 'drafted' ? 'DRAFTED' : status === 'backed' ? 'YOU BACKED HIM' : 'PASSED ON'}
            </p>
          : <button type="button" data-play onClick={onBack} className="mt-auto w-full py-3 rounded-xl cursor-pointer sports-font tracking-widest text-sm sm:text-base active:scale-[0.98] btn-primary">BACK HIM</button>}
      </div>
    </div>
  );
}

export default function Combine({ coach, save, onStart, yearLabel }) {
  const c = coach.combine;
  const { team, league } = coach.job;
  const club = getFullTeamName(team, league);
  const draft = league === 'NHL' ? 'NHL Draft' : `${LEAGUE_CONFIG[league]?.name || league} Draft`;
  const r = c.result;
  const resultRef = useRef(null);
  // The result comes in under the cards; bring it into view once.
  useEffect(() => { if (r) resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, [r]);

  const back = (i) => {
    const d = draftPick({ prospects: c.prospects, backed: i, owner: coach.owner, league, year: c.year });
    save({
      ...coach, prospects: [...(coach.prospects || []), d.entry],
      combine: { ...c, result: { backed: i, follows: d.follows, name: d.chosen.man.name, id: d.chosen.man.id, arrives: d.entry.arrives, around: picksAround(c, d.chosen, team, league) } }
    });
  };
  const statusOf = (pr, i) => {
    if (!r) return null;
    const drafted = r.id ? pr.man.id === r.id : pr.man.name === r.name;
    return drafted ? 'drafted' : i === r.backed ? 'backed' : 'passed';
  };
  const chosen = r && c.prospects.find(pr => (r.id ? pr.man.id === r.id : pr.man.name === r.name));

  return (
    <section className="game-panel p-6 sm:p-10">
      <ScreenHead kicker={`${yearLabel(c.year)} · ${draft}`} title="The Combine"
                  line={`The ${club} pick ${ordinal(c.pick)}. The scouts have it down to three kids, and the GM wants to know which one you'd take.`} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 w-full">
        {c.prospects.map((pr, i) => <ProspectCard key={pr.man.id || i} pr={pr} team={team} league={league} status={statusOf(pr, i)} onBack={() => back(i)} />)}
      </div>

      {r && (
        <div ref={resultRef} className="mt-10 pt-2 flex flex-col items-center text-center scroll-mt-6">
          <TeamLogo teamId={team} league={league} size="large" />
          <p className="mt-4 text-[11px] sm:text-xs font-black uppercase tracking-[0.18em]" style={{ color: readableAccent(teamAccent(getTeamData(team, league))) }}>
            The {club} select
          </p>
          <h2 className={`${TITLE_LG} mt-1`}>{r.name}</h2>
          {chosen && <p className="mt-2 text-[11px] font-black uppercase tracking-widest text-slate-300">{[chosen.man.nat, chosen.man.pos, chosen.profile?.from].filter(Boolean).join(' · ')}</p>}
          <p className="mt-5 text-slate-300 max-w-xl leading-relaxed">
            {r.follows
              ? `He was the kid you backed, and the GM listened. ${r.arrives === c.year + 1 ? "He'll be in camp next season." : 'He has a couple of years to grow before he joins the club.'}`
              : `You backed ${c.prospects[r.backed].man.name}, but the GM went his own way. ${r.arrives === c.year + 1 ? 'His pick will be in camp next season.' : 'His pick has a couple of years to grow before he joins the club.'}`}
          </p>
          {r.around?.length > 0 && (
            <div className="w-full max-w-xl mt-8 text-left">
              <p className={`${kickerClass('neutral')} mb-2 px-1`}>Around Your Pick</p>
              <div className="rounded-xl overflow-hidden bg-[#0a0d0a]">
                {r.around.map((x, i) => {
                  const nat = flagOf(x.nat);
                  return (
                    <div key={x.pick} className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 ${x.mine ? 'bg-[rgba(34,231,72,0.08)]' : i % 2 ? 'bg-[#0d110d]' : 'bg-[#101410]'}`}>
                      <span className={`w-7 shrink-0 text-right text-xs font-black number-font tabular-nums ${x.mine ? 'text-[#22E748]' : 'text-slate-500'}`}>{x.pick}</span>
                      <span className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center">{x.team && <TeamLogo teamId={x.team} league={league} size="row" />}</span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2 min-w-0">
                          {nat?.img ? <img src={nat.img} alt="" className="w-[18px] h-[13px] object-cover rounded-[1px] shrink-0" /> : <span className="w-[18px] h-[13px] shrink-0" />}
                          <span className={`break-words text-sm ${x.mine ? 'text-white font-black' : 'text-slate-200 font-medium'}`}>{x.name}</span>
                        </span>
                        <span className="flex items-center flex-wrap gap-x-1.5 text-[11px] text-slate-500 leading-snug mt-0.5">
                          <span className={`font-black ${x.mine ? 'text-[#22E748]' : 'text-slate-400'}`}>{x.pos}</span>
                          <span className="text-slate-600">·</span><span>{getFullTeamName(x.team, league)}</span>
                          {x.from && <><span className="text-slate-600">·</span><span>From {x.from}</span></>}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
          <button type="button" data-play onClick={onStart} className="btn-primary mt-8 px-10 py-4 rounded-xl text-base sm:text-lg cursor-pointer sports-font tracking-widest">START THE SEASON</button>
        </div>
      )}
    </section>
  );
}
