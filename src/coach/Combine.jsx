// THE SUMMER'S KIDS, ON ONE SCREEN.
//
// One row for each decision his club makes (draft.js, intakeOf): a CHL draft
// and the Import Draft, both USHL phases, the NTDP's camp, the NHL Draft or a
// European academy. Each row shows its three kids, one compact card each, with
// their size, last season's line and the scouts' grades. He backs one, and the
// result takes the cards' place, the way the player's own draft night reads
// (screens/DraftScreen): the selection, the way on, then the picks around it.
import { chlLeagues, getOpponentPool, LEAGUE_CONFIG } from '../data/teams';
import { Band, Crest, Flag, Go, Page, Press, Tag, Title } from '../home/kit';
import { ground, INK } from '../home/look';
import { say, titled } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { familyLine } from '../utils/family';
import { ordinal, withTeamArticle } from '../utils/format';
import { clubLook } from '../utils/clubLook';
import { flagFor, leagueLabel } from '../utils/peers';
import { swapPicks, worldMan } from '../utils/world';
import { DRAFTS, WILL, academyOf, draftPick, offerTender, transferBlocked } from './draft';

const POSITION = { C: 'Centre', LW: 'Left Wing', RW: 'Right Wing', LD: 'Defence', RD: 'Defence', G: 'Goaltender' };

/**
 * The other two kids go a few picks later, to other clubs: in the Import Draft,
 * to clubs in any of the three leagues, and in the NHL's, where they really went.
 */
// Where he played last season: the club and its league where there is a club.
const whereFrom = (profile) => [profile?.club, profile?.from && (LEAGUE_CONFIG[profile.from] ? leagueLabel(profile.from) : profile.from)].filter(Boolean).join(', ');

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

const Mark = ({ good }) => <svg viewBox="0 0 18 18" aria-hidden="true" className={`w-[15px] h-[15px] shrink-0 mt-[4px] ${good ? 'text-good' : 'text-bad'}`}><path d={good ? 'M1 9H17M9 1V17' : 'M1 9H17'} stroke="currentColor" strokeWidth="4" /></svg>;

// How high he could go, and whether he'd come, as tags.
const CEILING = { 'Star potential': '#0A7A3D', 'Top-six potential': '#1443C4' };
const WILL_HUE = { eager: '#0A7A3D', open: '#46505C', reluctant: '#C2122B' };

function ProspectCard({ pr, onBack, onTender, tag, cta }) {
  const p = pr.profile, g = pr.man.pos === 'G';
  const look = p?.clubId ? clubLook(p.clubId, p.clubLeague) : INK;
  const line = p && (g ? `${p.line.gp} GP, ${p.line.sv}, ${p.line.gaa} GAA` : `${p.line.gp} GP, ${p.line.g} G, ${p.line.a} A`);
  return (
    <article className="flex-1 min-w-0 bg-white flex flex-col">
      <div className="px-3.5 py-3 web:px-5 web:py-[18px] web:min-h-[114px] flex items-center gap-3 web:gap-3.5" style={ground(look)}>
        {p?.clubId ? <Crest team={p.clubId} league={p.clubLeague} on={look} className="w-[60px] h-[60px] web:w-[74px] web:h-[78px]" /> : flagFor(pr.man.nat) && <Flag nat={pr.man.nat} className="w-[56px] h-[38px]" />}
        <div className="flex-1 min-w-0"><h3 className="head text-[19px] web:text-[21px] leading-[1.05]">{pr.man.name}</h3><p className="mt-1 text-[15px] web:text-[16px] leading-[1.25] font-bold">{[POSITION[pr.man.pos], g ? null : pr.man.archetype].filter(Boolean).join(', ')}</p></div>
        <p className="text-center"><b className="wide block text-[36px] web:text-[44px] leading-[.9]">{pr.man.ovr}</b><span className="label text-[14px]">Overall</span></p>
      </div>
      <div className="flex-1 px-3.5 py-3.5 web:px-5 web:py-[18px]">
        <p className="flex flex-wrap gap-1.5"><Tag bg={CEILING[pr.ceiling] || WILL_HUE.open}>{titled(pr.ceiling)}</Tag>{pr.will && <Tag bg={WILL_HUE[pr.will.level]}>{titled(WILL[pr.will.level].label)}</Tag>}</p>
        {p && <dl className="mt-3 web:mt-3.5 flex justify-between gap-1 text-center" aria-label="The scouts’ grades">{p.grades.map(x => <div key={x.name} className="flex flex-col-reverse"><dt className="text-[14px] text-[#46505C]">{x.name.replace('Hockey IQ', 'IQ')}</dt><dd className="head text-[21px] web:text-[25px] leading-[1.1]">{x.value}</dd></div>)}</dl>}
        <p className="mt-3 text-[15px] web:text-[16px] leading-[1.4] font-medium">{p && <span className="block"><b className="font-extrabold">{line}</b>{whereFrom(p) && `, ${whereFrom(p)}`}</span>}<span className="flex items-center gap-2">{[`Age ${pr.man.age}`, p?.height, p?.weight, p?.hand].filter(Boolean).join(', ')}{p?.clubId && <Flag nat={pr.man.nat} className="w-6 h-4" />}</span></p>
        <ul className="list-none mt-3 flex flex-col gap-1.5 text-[15px] web:text-[16px] leading-[1.35] font-medium">
          {[...(pr.perks || []).slice(0, pr.will ? 1 : 2).map(t => [t, true]), ...(pr.flaws || []).slice(0, 1).map(t => [t, false]), ...(pr.will ? [[pr.will.reason, pr.will.level === 'eager']] : [])].map(([t, good]) => <li key={t} className="flex gap-2.5"><Mark good={good} />{say(t)}</li>)}
        </ul>
        {tag && <p className="mt-2.5 text-[16px] font-extrabold text-bad">{tag}</p>}
      </div>
      {/* Another league's club has a claim on him, in that club's colours. */}
      {pr.rights?.map(r => {
        const theirs = clubLook(r.team, r.league);
        return (
          <div key={r.league} className="px-3.5 py-2.5 web:px-5 web:py-3 flex items-center gap-3" style={ground(theirs)}>
            <Crest team={r.team} league={r.league} on={theirs} className="w-[42px] h-[38px] web:w-[50px] web:h-[44px]" alt="" />
            <p className="min-w-0 text-[14px] web:text-[15px] leading-[1.25] font-medium"><b className="block text-[15px] web:text-[17px] font-extrabold">{getFullTeamName(r.team, r.league)}</b>Hold his {r.league} rights<span className="block">{r.label}</span></p>
          </div>
        );
      })}
      <div className="flex gap-1.5">
        <Press data-play onClick={onBack} className="flex-1 !min-h-[62px] web:!min-h-[68px] web:!text-[20px]">{cta}</Press>
        {onTender && <Press onClick={onTender} className="flex-1 !min-h-[62px] web:!min-h-[68px]">Offer a Tender</Press>}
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
  const at = `${d.when}. The scouts want your word on the ${ordinal(row.round)}-round pick.`;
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

function Result({ row, r, team, league, club, look, children }) {
  const chosen = row.prospects.find(pr => pr.man.id === r.id);
  const label = r.refused ? 'He Said No' : r.blocked ? 'The Transfer Fell Through' : r.tender ? `${withTeamArticle(club, row.league, true)} sign` : row.key === 'ACADEMY' ? 'Called up to the first team' : row.key === 'NTDP' ? 'Into the program' : `${withTeamArticle(club, row.league, true)} select`;
  return (
    <>
      <Band look={look} className="overflow-hidden" inner="py-5 web:py-0 web:h-[340px] flex flex-col web:flex-row web:items-center gap-4 web:gap-12">
        {!r.blocked && !r.refused && <Crest team={team} league={league} on={look} className="w-[120px] h-[104px] web:w-[330px] web:h-[280px]" />}
        <div className="min-w-0 flex-1">
          <p className="head text-[17px] web:text-[23px] leading-[1.2]">{label}</p>
          {chosen && <Title size={74} phone={38} className="mt-1.5 web:mt-2.5">{chosen.man.name}</Title>}
          {chosen && <p className="mt-2 flex items-center gap-2.5 text-[16px] web:text-[19px] leading-[1.3] font-bold">{flagFor(chosen.man.nat) && <Flag nat={chosen.man.nat} className="w-7 h-5" />}{[POSITION[chosen.man.pos], whereFrom(chosen.profile)].filter(Boolean).join(', ')}</p>}
          <p className="mt-2.5 web:mt-3.5 max-w-[700px] text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(resultLine(row, r, club))}</p>
        </div>
      </Band>
      {(children || r.around?.length > 0) && (
        <Band inner="py-4 web:py-7">
          {children}
          {r.around?.length > 0 && (
            <>
              <h2 className="head mt-5 web:mt-7 mb-2.5 text-[20px] web:text-[26px]">Around Your Pick</h2>
              <ol className="list-none flex flex-col gap-[3px]">
                {r.around.map(x => {
                  const lg = x.league || league, paint = x.mine ? look : null;
                  return (
                    <li key={`${x.pick}-${x.name}`} className={`min-h-[60px] flex items-center gap-3 web:gap-4 px-3 web:px-5 ${x.mine ? '' : 'bg-white'}`} style={paint ? ground(paint) : undefined}>
                      <b className="wide w-11 web:w-14 text-[20px] web:text-[26px]">{x.pick}</b>
                      <Crest team={x.team} league={lg} on={paint || 'light'} className="w-10 h-9 web:w-12 web:h-11" />
                      <span className="flex-1 min-w-0 py-2"><b className="flex items-center gap-2 text-[17px] web:text-[19px] leading-[1.15] font-extrabold">{flagFor(x.nat) && <Flag nat={x.nat} className="w-6 h-4" />}{x.name}, {x.pos}</b>{x.from && <span className="block mt-0.5 text-[15px] web:text-[16px] leading-[1.3] font-medium">From {x.from}</span>}</span>
                    </li>
                  );
                })}
              </ol>
            </>
          )}
        </Band>
      )}
    </>
  );
}

export default function Combine({ player, coach, save, onStart }) {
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
  const look = clubLook(team, league);
  // The way on, right under what happened and above the picks around it.
  const start = <Go onClick={onStart} className="web:!w-[560px] web:ml-auto">Go to Pre-Season</Go>;

  return (
    <Page>
      {rows.map((row, k) => {
        const head = headOf(row, { league });
        const family = familyLine(player, row.prospects.map(p => p.man), { thisYear: c.year });
        const notes = [row.lottery,
          row.ntdp && `${row.ntdp}, the best sixteen-year-old you saw, is going to the US National Team Development Program. By agreement, no club drafts him.`,
          row.tender && `Before the draft you can offer one of them a tender. If he signs, he's yours, and ${row.key === 'USHL1' ? 'your first two picks in Phase I go' : 'it takes the place of your first-round pick'}.`, family].filter(Boolean);
        if (row.result) return <Result key={row.key} row={row} r={row.result} team={team} league={league} club={club} look={look}>{done && k === rows.length - 1 && start}</Result>;
        if (row.passed) return null;
        const picks = !['ACADEMY', 'NTDP'].includes(row.key);
        return (
          <section key={row.key} aria-label={head.title}>
            <Band look={look} className="overflow-hidden" inner="py-5 web:py-7 web:min-h-[250px] web:flex web:items-center">
              <div className="flex items-center justify-between web:contents">
                <Crest team={team} league={league} on={look} className="w-[104px] h-[88px] web:absolute !max-w-none web:-left-[60px] web:-top-[68px] web:w-[470px] web:h-[386px]" alt="" />
                {picks && row.pick && <span className="worn text-[84px] web:text-[150px] leading-[.8] web:absolute web:right-[calc(100%-590px)]" style={{ '--worn': 'clamp(8px, 1vw, 11px)', '--edge': look.edge }}>{row.pick}</span>}
              </div>
              <div className="relative max-web:mt-4 web:ml-[570px] min-w-0 flex-1">
                {picks && row.pick && <p className="head text-[16px] web:text-[20px]">{row.round ? `Round ${row.round}, ` : ''}Pick {row.pick}</p>}
                <Title size={head.title.length > 14 ? 48 : 60} phone={34} className="mt-1 web:mt-2">{head.title}</Title>
                <p className="mt-2 web:mt-3 text-[16px] web:text-[18px] leading-[1.45] font-medium">{say(head.line)}</p>
              </div>
            </Band>
            <Band inner="py-4 web:pt-[26px] web:pb-7">
              {notes.length > 0 && <p className="mb-3.5 web:mb-5 max-w-[980px] text-[16px] web:text-[18px] leading-[1.45] font-medium">{say(notes.join(' '))}</p>}
              <div className="flex flex-col web:flex-row gap-3 web:gap-3.5">
                {row.prospects.map((pr, i) => (
                  <ProspectCard key={pr.man.id || i} pr={pr} cta={row.key === 'ACADEMY' ? 'Call Him Up' : 'Back Him'} tag={row.declined === pr.man.id ? 'He turned down your tender' : null}
                                onBack={() => { back(k, i); window.scrollTo(0, 0); }} onTender={row.tender ? () => tender(k, i) : null} />
                ))}
              </div>
            </Band>
          </section>
        );
      })}
      {done && !rows.at(-1).result && <Band inner="py-5">{start}</Band>}
    </Page>
  );
}
