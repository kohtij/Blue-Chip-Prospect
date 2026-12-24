// THE SUMMER'S KIDS, ON ONE SCREEN.
//
// One row for each decision his club makes (draft.js, intakeOf): a CHL draft
// and the Import Draft, both USHL phases, the NTDP's camp, the NHL Draft or a
// European academy. Each row shows its three kids, one compact card each, with
// their size, last season's line and the scouts' grades. He backs one, and the
// result takes the cards' place, the way the player's own draft night reads
// (screens/DraftScreen): the selection, the way on, then the picks around it.
import TeamLogo from '../components/TeamLogo';
import { chlLeagues, getOpponentPool, getTeamData, nationalities, readableAccent, teamAccent } from '../data/teams';
import { getFullTeamName } from '../utils/appHelpers';
import { familyLine } from '../utils/family';
import { ordinal, withTeamArticle } from '../utils/format';
import { kickerClass } from '../utils/ui';
import { swapPicks, worldMan } from '../utils/world';
import { DRAFTS, WILL, academyOf, draftPick, offerTender, transferBlocked } from './draft';
import { PerksAndFlaws, Row, ScreenHead } from './Cards';

const WILL_TONE = { green: '#22E748', amber: '#F59E0B', red: '#ef4444' };
const CEILING_TONE = { 'Star potential': '#F59E0B', 'Top-six potential': '#22E748', 'A regular one day': '#60a5fa', 'A long shot': '#94a3b8' };
const POSITION = { C: 'Centre', LW: 'Left wing', RW: 'Right wing', LD: 'Defence', RD: 'Defence', G: 'Goaltender' };
const flagOf = (nat) => (nationalities || []).find(n => n.id === nat);
// A grade's colour: the game's stat colours, green for the best.
const gradeTone = (v) => (v >= 80 ? '#22E748' : v >= 70 ? '#60a5fa' : v >= 60 ? '#F59E0B' : '#94a3b8');

/**
 * The other two kids go a few picks later, to other clubs: in the Import Draft,
 * to clubs in any of the three leagues, and in the NHL's, where they really went.
 */
// Where he played last season: the club and its league where there is a club.
const whereFrom = (profile) => [profile?.club, profile?.from].filter(Boolean).join(', ');

function picksAround(player, row, chosen, team, league) {
  const clubOf = () => {
    const lg = row.key === 'IMPORT' ? chlLeagues[Math.floor(Math.random() * chlLeagues.length)] : league;
    const pool = getOpponentPool(lg).map(t => t.id).filter(id => id !== team);
    return { team: pool[Math.floor(Math.random() * pool.length)], league: lg };
  };
  let at = row.pick;
  const later = row.prospects.filter(p => p.man.id !== chosen?.man.id).map(p => {
    at += 1 + Math.floor(Math.random() * (row.key === 'IMPORT' ? 5 : 3));
    const called = row.key === 'NHL' && worldMan(player, p.man.worldId, p.man.name);
    return { pick: called ? called.pick : at, ...(called ? { team: called.draftedBy, league } : clubOf()), name: p.man.name, pos: p.man.pos, nat: p.man.nat, from: whereFrom(p.profile) };
  }).sort((a, b) => a.pick - b.pick);
  return [...(chosen ? [{ pick: row.pick, team, league, name: chosen.man.name, pos: chosen.man.pos, nat: chosen.man.nat, from: whereFrom(chosen.profile), mine: true }] : []), ...later];
}

function ProspectCard({ pr, team, league, onBack, onTender, tag, cta = 'BACK HIM' }) {
  const accent = teamAccent(getTeamData(team, league));
  const nat = flagOf(pr.man.nat);
  const p = pr.profile;
  const g = pr.man.pos === 'G';
  const line = p && (g ? [['GP', p.line.gp], ['SV%', p.line.sv], ['GAA', p.line.gaa]] : [['GP', p.line.gp], ['G', p.line.g], ['A', p.line.a], ['PTS', p.line.pts]]);
  return (
    <article className="bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] rounded-xl p-4 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_17rem] gap-x-6 gap-y-3">
      <div className="min-w-0 flex flex-col gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-11 shrink-0 text-center">
            <p className="text-3xl font-black text-white sports-font tracking-tighter leading-none">{pr.man.ovr}</p>
            <p className="mt-1 text-[9px] font-black uppercase tracking-[0.14em] text-[#8c96a8]">OVR</p>
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-black uppercase tracking-[0.18em] leading-none" style={{ color: CEILING_TONE[pr.ceiling] || '#94a3b8' }}>{pr.ceiling}</p>
            <h3 className="mt-1 flex items-center gap-2 text-base font-black text-white sports-font leading-tight uppercase tracking-wide">
              {nat?.img && <img src={nat.img} alt={nat.name} title={nat.name} className="w-6 h-[17px] object-cover rounded-sm shrink-0" />}
              <span className="min-w-0 break-words">{pr.man.name}</span>
            </h3>
            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-widest break-words" style={{ color: readableAccent(accent) }}>
              {[POSITION[pr.man.pos], g ? null : pr.man.archetype].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
        <p className="text-xs font-semibold text-[#aab4c8] leading-snug">{[`Age ${pr.man.age}`, p?.height, p?.weight, p?.hand].filter(Boolean).join(' · ')}</p>
        {p && (
          <div className="flex items-start gap-1.5 text-xs font-semibold text-[#aab4c8] leading-snug">
            {p.clubId && <TeamLogo teamId={p.clubId} league={p.clubLeague} size="tiny" />}
            <span className="min-w-0">{whereFrom(p)}: {line.map(([label, value], i) => <span key={label} className="whitespace-nowrap">{i > 0 && ', '}<span className="font-black text-white tabular-nums">{value}</span> {label}</span>)}</span>
          </div>
        )}
        {/* Another league's club holding his rights, and whether he wants to come. */}
        {pr.rights?.map(r => (
          <div key={r.league} className="flex items-start gap-1.5 text-xs text-slate-300 leading-snug">
            {r.team && <TeamLogo teamId={r.team} league={r.league} size="tiny" />}
            <span className="min-w-0"><span className="font-black text-white">{getFullTeamName(r.team, r.league)}</span> hold his {r.league} rights. <span className="text-[#8c96a8]">{r.label}.</span></span>
          </div>
        ))}
        {pr.will && <p className="text-xs text-slate-300 leading-snug"><span className="font-black" style={{ color: WILL_TONE[WILL[pr.will.level].tone] }}>{WILL[pr.will.level].label}.</span> {pr.will.reason}</p>}
      </div>
      <div className="min-w-0 flex flex-col gap-2.5">
        {p
          ? (
            <dl className="grid grid-cols-5 gap-1" aria-label="Scouts' grades">
              {p.grades.map(x => (
                <div key={x.name} className="rounded-lg bg-[#101319] py-1.5 text-center flex flex-col-reverse">
                  <dt className="mt-1 text-[10px] font-bold leading-none text-[#aab4c8]">{x.name.replace('Hockey IQ', 'IQ')}</dt>
                  <dd className="m-0 number-font text-base font-black leading-none tabular-nums" style={{ color: gradeTone(x.value) }}>{x.value}</dd>
                </div>
              ))}
            </dl>
          )
          : <Row label="Plays" value={g ? 'Goaltender' : pr.man.archetype} />}
        <PerksAndFlaws lines perks={(pr.perks || []).map(name => ({ name }))} flaws={(pr.flaws || []).map(name => ({ name }))} />
        {tag && <p className="text-[11px] font-black uppercase tracking-widest text-[#f87171]">{tag}</p>}
        <div className="mt-auto flex gap-2">
          <button type="button" data-play onClick={onBack} className="flex-1 min-h-11 rounded-xl cursor-pointer sports-font tracking-widest text-sm active:scale-[0.98] btn-primary">{cta}</button>
          {onTender && <button type="button" onClick={onTender} className="flex-1 min-h-11 px-2 rounded-xl cursor-pointer sports-font tracking-widest text-xs btn-secondary">OFFER A TENDER</button>}
        </div>
      </div>
    </article>
  );
}

// What the screen is called and what it says, by kind: when the draft is,
// which pick he's asked about, and what the kids are.
function headOf(row, { league }) {
  const d = DRAFTS[row.key];
  if (row.key === 'ACADEMY') return { title: 'Call-Up Day', line: academyOf(league)?.line };
  if (row.key === 'NTDP') return { title: 'Evaluation Camp', line: d.line };
  const at = `${d.when}. The scouts want your word on the ${ordinal(row.round)}-round pick, ${ordinal(row.pick)} overall.`;
  if (row.key === 'IMPORT') {
    return {
      title: d.name,
      line: `${at} Europeans from sixteen to twenty, goalies too, across all three leagues. You have ${['', 'one import spot', 'two import spots', 'three import spots'][row.free]} left.${row.noSixteen ? (row.round > 1 ? ' Sixteen-year-olds can only go in the first round.' : ' You already carry a sixteen-year-old import, so the sixteen-year-olds are off your board.') : ''}`
    };
  }
  return { title: d.name, line: `${at} ${d.line}` };
}

// What happened, in words: whose call it was, and when he plays for the club.
function resultLine(row, r, club) {
  const first = r.arrives === r.year;
  const when = row.key === 'NHL' ? "He'll join the club once he's good enough, and that can take a few years."
    : row.key === 'USHL1' ? `He stays with his ${r.bridge} team for ${r.arrives - r.year === 1 ? 'one more season' : 'two more seasons'} first.`
      : r.bridge ? `He plays this season in ${r.bridge}, with up to ten games for you as an affiliate, and joins full time next year.`
        : row.key === 'IMPORT' ? 'He flies over for camp.' : row.key === 'ACADEMY' ? 'He trains with the first team from the first day of camp.'
          : row.key === 'NTDP' ? 'He joins the U17 team this season.' : first ? 'He makes the team now.' : 'He joins next season.';
  if (r.refused) {
    return row.key === 'IMPORT'
      ? "He's staying in Europe. The club keeps his CHL rights in case he changes his mind."
      : "He's going elsewhere, to the club that holds his other rights. You keep yours in case he changes his mind.";
  }
  if (r.blocked) return `His club in Europe wouldn't sign the transfer. He's under contract with its men's team, and an IIHF transfer needs their signature, so the pick goes to waste.`;
  if (r.tender) return `He signed the tender, so he's yours. ${withTeamArticle(club, row.league, true)} give up their ${row.key === 'USHL1' ? 'first- and second-round picks in Phase I' : 'first-round pick in Phase II'} for him. ${when}`;
  if (row.key === 'ACADEMY') return `You called him up. ${when}`;
  if (row.key === 'NTDP') return `USA Hockey took your word for it. ${when}`;
  return r.follows ? `He was the kid you backed, and the GM listened. ${when}` : `You backed ${row.prospects[r.backed].man.name}, but the GM went his own way. ${when}`;
}

function Result({ row, r, team, league, club, children }) {
  const accent = readableAccent(teamAccent(getTeamData(team, league)));
  const chosen = row.prospects.find(pr => pr.man.id === r.id);
  const label = r.refused ? 'He said no' : r.blocked ? 'The transfer fell through' : r.tender ? `${withTeamArticle(club, row.league, true)} sign` : row.key === 'ACADEMY' ? 'Called up to the first team' : row.key === 'NTDP' ? 'Into the program' : `${withTeamArticle(club, row.league, true)} select`;
  return (
    <div className="flex flex-col items-center text-center">
      {!r.blocked && !r.refused && <div className="mb-4"><TeamLogo teamId={team} league={league} size="hero" /></div>}
      <p className="text-[11px] sm:text-xs font-black uppercase tracking-[0.18em]" style={{ color: r.blocked || r.refused ? '#ef4444' : accent }}>{label}</p>
      {chosen && <h3 className="text-2xl sm:text-3xl font-black text-white sports-font uppercase tracking-wide mt-1">{chosen.man.name}</h3>}
      {chosen && <p className="mt-1 text-[11px] font-black uppercase tracking-widest text-slate-400">{[chosen.man.nat, chosen.man.pos, whereFrom(chosen.profile)].filter(Boolean).join(' · ')}</p>}
      <p className="mt-3 text-slate-300 max-w-xl leading-relaxed">{resultLine(row, r, club)}</p>
      {children}
      {r.around?.length > 0 && (
        <div className="w-full max-w-xl mt-5 text-left">
          <p className={`${kickerClass('neutral')} mb-2 px-1`}>Around Your Pick</p>
          <div className="rounded-xl overflow-hidden bg-[#0a0d12]">
            {r.around.map((x, i) => {
              const nat = flagOf(x.nat);
              return (
                <div key={`${x.pick}-${x.name}`} className={`flex items-center gap-3 px-3 sm:px-4 py-2.5 ${x.mine ? 'bg-[rgba(63,108,245,0.32)]' : i % 2 ? 'bg-[#0d1016]' : 'bg-[#101319]'}`}>
                  <span className={`w-8 shrink-0 text-right text-xs font-black number-font tabular-nums ${x.mine ? 'text-[#9FB4FF]' : 'text-[#8c96a8]'}`}>{x.pick}</span>
                  <span className="shrink-0 w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center">{x.team && <TeamLogo teamId={x.team} league={x.league || league} size="row" />}</span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 min-w-0">
                      {nat?.img ? <img src={nat.img} alt="" className="w-[18px] h-[13px] object-cover rounded-[1px] shrink-0" /> : <span className="w-[18px] h-[13px] shrink-0" />}
                      <span className={`break-words text-sm ${x.mine ? 'text-white font-black' : 'text-slate-200 font-medium'}`}>{x.name}</span>
                    </span>
                    <span className={`flex items-center flex-wrap gap-x-1.5 text-[11px] ${x.mine ? 'text-slate-300' : 'text-[#8c96a8]'} leading-snug mt-0.5`}>
                      <span className={`font-black ${x.mine ? 'text-[#9FB4FF]' : 'text-slate-400'}`}>{x.pos}</span>
                      <span className="text-[#7f899b]">·</span><span>{getFullTeamName(x.team, x.league || league)}</span>
                      {x.from && <><span className="text-[#7f899b]">·</span><span>From {x.from}</span></>}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Combine({ player, coach, save, onStart, yearLabel }) {
  const { team, league } = coach.job;
  const clubKey = `${league}:${team}`;
  const c = coach.combine;
  // A combine saved before rows existed is one row.
  const rows = c.rows || [{ key: league === 'NHL' ? 'NHL' : league, pick: c.pick, prospects: c.prospects, result: c.result }];
  const club = getFullTeamName(team, league);
  const done = rows.every(r => r.passed || r.result);

  const setRow = (k, patch, entry) => save({
    ...coach,
    prospects: entry ? [...(coach.prospects || []), entry] : coach.prospects,
    combine: { ...c, rows: rows.map((r, i) => (i === k ? { ...r, ...patch } : r)) }
  });
  const back = (k, i) => {
    const row = rows[k];
    const d = draftPick({ key: row.key, prospects: row.prospects, backed: i, owner: coach.owner, year: c.year, men: coach.menClub === clubKey ? coach.men : [], club: clubKey });
    if (row.key === 'NHL' && d.chosen.man.worldId) swapPicks(player, d.chosen.man.worldId, row.pick);
    const blocked = !d.refused && row.key === 'IMPORT' && transferBlocked(d.chosen);
    setRow(k, {
      result: {
        backed: i, follows: d.follows, id: d.chosen.man.id, name: d.chosen.man.name, year: c.year, arrives: d.entry?.arrives, bridge: d.bridge, blocked, refused: d.refused,
        around: ['ACADEMY', 'NTDP'].includes(row.key) ? [] : picksAround(player, row, d.chosen, team, league)
      }
    }, blocked || d.refused ? null : d.entry);
  };
  const tender = (k, i) => {
    const row = rows[k];
    const t = offerTender({ key: row.key, prospects: row.prospects, i, reputation: coach.reputation, year: c.year, club: clubKey });
    if (!t.signs) return setRow(k, { tender: false, declined: t.chosen.man.id });
    setRow(k, { tender: false, result: { tender: true, backed: i, follows: true, id: t.chosen.man.id, name: t.chosen.man.name, year: c.year, arrives: t.entry.arrives, bridge: t.bridge, around: [] } }, t.entry);
  };
  // The way on, right under what happened and above the picks around it.
  const start = <button type="button" data-play onClick={onStart} className="self-center mt-5 btn-primary px-10 py-4 rounded-xl text-base sm:text-lg sports-font tracking-widest cursor-pointer">START THE SEASON</button>;

  return (
    <section className="game-panel p-6 sm:p-10 flex flex-col gap-1 sm:gap-2">
      <ScreenHead kicker={`${yearLabel(c.year)} · ${club}`} title={rows.length === 1 ? headOf(rows[0], { league }).title : 'Draft Week'}
                  line={rows.length === 1 && !done ? headOf(rows[0], { league }).line : null} />
      {rows.map((row, k) => {
        const head = headOf(row, { league });
        const family = familyLine(player, row.prospects.map(p => p.man), { thisYear: c.year });
        return (
          <section key={row.key} aria-label={head.title} className="flex flex-col gap-4">
            {!row.result && <div className="empty:hidden">
              {rows.length > 1 && <h3 className="text-lg sm:text-xl font-black text-white sports-font uppercase tracking-wide">{head.title}</h3>}
              {rows.length > 1 && head.line && <p className="text-slate-400 mt-1">{head.line}</p>}
              {row.lottery && <p className="text-sm text-[#F59E0B] mt-1.5">{row.lottery}</p>}
              {row.ntdp && <p className="text-sm text-[#8c96a8] mt-1.5">{row.ntdp}, the best sixteen-year-old you saw, is going to the US National Team Development Program. By agreement, no club drafts him.</p>}
              {row.tender && !row.result && <p className="text-sm text-[#8c96a8] mt-1.5">Before the draft you can offer one of them a tender. If he signs, he's yours, and {row.key === 'USHL1' ? 'your first two picks in Phase I go' : 'it takes the place of your first-round pick'}.</p>}
            </div>}
            {!row.passed && !row.result && (
              <div className="grid grid-cols-1 gap-3 w-full">
                {row.prospects.map((pr, i) => (
                  <ProspectCard key={pr.man.id || i} pr={pr} team={team} league={league}
                                cta={row.key === 'ACADEMY' ? 'CALL HIM UP' : 'BACK HIM'}
                                tag={row.declined === pr.man.id ? 'Turned down your tender' : null}
                                onBack={() => back(k, i)}
                                onTender={row.tender ? () => tender(k, i) : null} />
                ))}
              </div>
            )}
            {family && !row.result && <p className="text-sm text-[#8c96a8]">{family}</p>}
            {row.result && <Result row={row} r={row.result} team={team} league={league} club={club}>{done && k === rows.length - 1 && start}</Result>}
          </section>
        );
      })}
      {done && !rows.at(-1).result && start}
    </section>
  );
}
