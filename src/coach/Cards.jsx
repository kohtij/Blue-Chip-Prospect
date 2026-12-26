// THE COACH SCREENS' OWN PIECES: a page of cards to pick from, the league
// table, and a playoff series.
import { Fragment, useState } from 'react';
import { getConferences, getDivisions, getTeamData } from '../data/teams';
import { Band, Crest, Go, Page, Press, Split, Steps, Tag, Title } from '../home/kit';
import { ground } from '../home/look';
import { say, titled } from '../home/words';
import { getFullTeamName, shortClub } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { ordinal } from '../utils/format';

// ── Cards to pick from ──────────────────────────────────────────────────────

const HUE = { good: '#0A7A3D', bad: '#C2122B', paid: '#7A4A00', quiet: '#46505C' };

/** One card: tags over the name, a line, and what it does along its foot. outs is [{ v, l, bad }], or { first, v, bg } for an attribute. */
export function PickCard({ tags = [], title, line, outs = [], picked, short, play, onPick, className = '' }) {
  return (
    <button type="button" data-play={play ? '' : undefined} aria-pressed={picked} disabled={short} onClick={onPick}
            className={`press flex-1 min-w-0 w-full flex flex-col ${short ? '!bg-[#C9D3DE] !text-[#46505C]' : ''} ${className}`}>
      <span className="flex-1 w-full px-4 pt-3.5 pb-3 web:px-[22px] web:pt-[22px] web:pb-[18px]">
        {tags.length > 0 && <span className="flex flex-wrap gap-1.5 mb-2 web:mb-3.5">{tags.map(t => <Tag key={t.text} bg={HUE[t.kind]}>{t.text}</Tag>)}</span>}
        <span className="head block text-[19px] web:text-[24px] leading-[1.06]">{say(titled(title))}</span>
        {line && <span className="block mt-1.5 web:mt-[11px] text-[16px] web:text-[17px] leading-[1.38] font-medium">{say(line)}</span>}
      </span>
      <span className="w-full flex flex-wrap web:flex-col">
        {outs.map((o, i) => (
          <span key={i} className={`flex-1 web:flex-auto ${o.first ? 'max-web:min-w-max' : 'max-web:min-w-[46%]'} flex items-baseline gap-2 px-4 py-2 web:px-[22px] web:pt-[9px] web:pb-2.5 text-white ${o.first ? 'justify-between' : ''}`} style={{ background: o.bg || (o.bad ? HUE.bad : HUE.good) }}>
            {o.first && <span className="head text-[15px] web:text-[17px] leading-[1.1]">{o.first}</span>}
            <b className="wide text-[19px] web:text-[21px] leading-none whitespace-nowrap">{o.v}</b>
            {o.l && <span className="text-[15px] leading-[1.15] font-medium opacity-90">{o.l}</span>}
          </span>
        ))}
      </span>
    </button>
  );
}
export const PickCards = ({ children, tall = true }) => <div className={`flex flex-col web:flex-row gap-2.5 web:gap-3 ${tall ? 'web:min-h-[330px]' : ''}`}>{children}</div>;

/** A page of cards: the title in the club's colours, where he is, the cards, and Back and Next under them. */
export function PickPage({ look, team, league, title, line, steps, at, onStep, children, back, next, note }) {
  return (
    <Page>
      <Band look={look} className="overflow-hidden" inner="py-5 web:py-7 web:min-h-[200px] flex items-center">
        {team && <Crest team={team} league={league} on={look} className="absolute !max-w-none right-4 top-1/2 -translate-y-1/2 w-[84px] h-[76px] web:translate-y-0 web:right-2.5 web:-top-[70px] web:w-[400px] web:h-[330px]" alt="" />}
        <div className={`relative min-w-0 ${team ? 'web:max-w-[830px] max-web:pr-[96px]' : ''}`}><Title size={64} phone={34}>{title}</Title><p className="mt-2 web:mt-3 text-[16px] web:text-[20px] leading-[1.45] font-medium">{say(line)}</p></div>
      </Band>
      {steps && <StepBar steps={steps} at={at} look={look} onStep={onStep} />}
      <Band inner="py-4 web:py-7">
        {children}
        {next && (
          <div className="mt-3.5 web:mt-[18px] flex gap-2 web:gap-2.5 web:justify-end">
            {back && <Press onClick={back} className="web:!px-7 web:min-h-[88px]">Back</Press>}
            {next.ready ? <Go onClick={next.onClick} className="flex-1 web:flex-none web:!w-auto web:min-w-[440px] web:!text-[26px]">{next.label}</Go>
              : <p className="head flex-1 web:flex-none web:min-w-[440px] min-h-[66px] web:min-h-[88px] flex items-center px-4 web:px-0 text-[17px] web:text-[21px]">{next.wait}</p>}
          </div>
        )}
        {note && <p className="mt-3 text-[15px] web:text-[17px] leading-[1.4] font-medium">{say(note)}</p>}
      </Band>
    </Page>
  );
}

/** The steps of the preseason: any one that's been made, or is next, opens with a tap. */
function StepBar({ steps, at, look, onStep }) {
  return (
    <div className="bleed" style={{ '--ground': look.deep.bg, background: look.deep.bg, color: look.deep.fg }}>
      <ol className="list-none w-full max-w-[1280px] mx-auto flex">
        {steps.map((s, i) => (
          <li key={s.name} className={`flex-1 min-w-0 flex ${i === at ? '' : 'border-r-2 border-white/15 last:border-0'}`}>
            <button type="button" onClick={() => onStep(i)} aria-current={i === at ? 'step' : undefined} aria-label={`${s.name}, ${s.sub}`}
                    className={`w-full px-0.5 py-2 web:px-[18px] web:py-3.5 max-web:!text-center cursor-pointer ${i === at ? 'bg-white text-ink' : 'hover:underline underline-offset-4'}`}>
              <b className="head block text-[13.5px] web:text-[19px] leading-[1.15]"><span className="web:hidden">{s.short || s.name}</span><span className="max-web:hidden">{s.name}</span></b>
              <span className={`block mt-0.5 text-[13px] web:text-[16px] leading-[1.15] ${s.done ? 'font-extrabold' : 'font-medium'}`}>{s.shortSub ? <><span className="web:hidden">{s.shortSub}</span><span className="max-web:hidden">{s.sub}</span></> : s.sub}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

// ── The league table ────────────────────────────────────────────────────────

const NUM = ['GP', 'W', 'L', 'OTL', 'PTS'];
function Group({ name, rows, team, league, inside, places, look, target }) {
  return (
    <table className="w-full border-collapse text-left text-[15px] web:text-[16px]">
      <thead><tr className="h-7 text-[13px] web:text-[14px] font-bold"><th colSpan={2} className="head pl-2 web:pl-2.5 !font-extrabold">{name || <span className="sr-only">Club</span>}</th>{NUM.map(n => <th key={n} className="text-right last:pr-2 web:last:pr-2.5">{n}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => {
          const me = r.id === team, on = inside(r);
          return (
            <Fragment key={r.id}>
            <tr className="h-10" style={me ? ground(look) : { background: on ? (i % 2 ? '#CFE4D9' : '#DFEEE6') : i % 2 ? '#F4F7FA' : '#fff' }}>
              <td className="pl-2 web:pl-2.5 w-7 font-bold">{places ? r.place : i + 1}</td>
              <th scope="row" className={`leading-[1.15] ${me ? 'font-extrabold' : 'font-semibold'}`}><span className="flex items-center gap-2"><Crest team={r.id} league={league} on={me ? look : 'light'} className="w-[30px] h-[26px]" alt="" /><span>{me ? 'You' : <><span aria-hidden="true">{shortClub(r.id, league)}</span><span className="sr-only">{getFullTeamName(r.id, league)}</span></>}</span></span></th>
              {[r.w + r.l + r.otl, r.w, r.l, r.otl, r.pts].map((v, k) => <td key={k} className={`text-right tabular-nums w-[30px] web:w-9 [&:nth-last-child(2)]:w-[36px] web:[&:nth-last-child(2)]:w-[42px] last:w-10 web:last:w-[46px] last:pr-2 web:last:pr-2.5 ${k === 4 ? 'font-black' : 'font-medium'}`}>{v}</td>)}
            </tr>
            {places && r.place === target?.place && <tr><td colSpan={7} className="bg-ink text-white px-2 web:px-2.5 py-1 text-[14px] font-bold">{target.l}, {ordinal(target.place)} or Better</td></tr>}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

/** Every club, by division, conference or league where the league has them, open on the nearest. target is { place, l }, the place in the league he's asked for, marked in the league's own table. A league whose divisions are its conferences has no Division view. */
export function StandingsTable({ rows, team, league, spots, field, look, target }) {
  const confs = getConferences(league), divs = getDivisions(league), mine = getTeamData(team, league);
  const inConf = (r) => getTeamData(r.id, league)?.conf === mine?.conf;
  const views = [
    ...(divs.length > 1 && divs.length !== confs.length ? [{ name: 'Division', groups: divs.map(d => ({ name: d, rows: rows.filter(r => getTeamData(r.id, league)?.div === d) })).filter(g => g.rows.length && (confs.length < 2 || g.rows.some(inConf))) }] : []),
    ...(confs.length > 1 ? [{ name: 'Conference', groups: confs.map(c => ({ name: c, rows: rows.filter(r => getTeamData(r.id, league)?.conf === c) })).filter(g => g.rows.length) }] : []),
    // A long league goes in two columns, one table running into the next.
    { name: 'League', places: true, groups: rows.length > 16 ? [{ rows: rows.slice(0, Math.ceil(rows.length / 2)) }, { rows: rows.slice(Math.ceil(rows.length / 2)) }] : [{ rows }] }
  ];
  const [at, setAt] = useState(0);
  const view = views[at];
  const inside = (r) => (field ? field.includes(r.id) : r.place <= spots);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 web:mb-[18px]">
        {views.length > 1 && <div role="group" aria-label="Standings view" className="flex max-web:w-full gap-1.5">{views.map((v, i) => <button key={v.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="press max-web:flex-1 min-h-12 px-2 web:px-5 !text-center text-[16px] web:text-[17px] font-bold">{v.name}</button>)}</div>}
        <p className="flex items-center gap-2 text-[15px] font-semibold"><span aria-hidden="true" className="w-[18px] h-[18px] bg-[#B6D7C5]" />In the playoffs today</p>
      </div>
      <div className={`grid gap-4 items-start ${view.groups.length > 1 ? 'web:grid-cols-2' : ''}`}>{view.groups.map((g, i) => <Group key={i} {...g} places={view.places} team={team} league={league} inside={inside} look={look} target={target} />)}</div>
    </div>
  );
}

// ── A playoff series ────────────────────────────────────────────────────────

function Half({ club, note, n, flip }) {
  const look = clubLook(club.team, club.league);
  return (
    <div className={`flex-1 min-w-0 h-[124px] web:h-[214px] px-2.5 web:px-10 flex items-center justify-between gap-2 web:gap-3 ${flip ? 'flex-row-reverse text-right' : ''}`} style={{ ...ground(look), boxShadow: `${flip ? '' : '-'}100vmax 0 0 0 ${look.bg}`, clipPath: `inset(0 ${flip ? '-100vmax' : '0'} 0 ${flip ? '0' : '-100vmax'})` }}>
      <div className="min-w-0 max-w-[86px] web:max-w-none">
        <Crest team={club.team} league={club.league} on={look} className={`w-[62px] h-[54px] web:w-[136px] web:h-[114px] ${flip ? 'ml-auto' : ''}`} />
        {note && <p className="mt-1.5 text-[13.5px] web:text-[17px] leading-[1.2] font-bold">{note}</p>}
      </div>
      {n != null && <span className="worn text-[74px] web:text-[160px] leading-[.8]" style={{ '--worn': 'clamp(7px, 1vw, 12px)', '--edge': look.edge }}>{n}</span>}
    </div>
  );
}

/**
 * A series: the two clubs and the score, a box a game, then the story and what
 * he does about it, and the rounds along the foot. games holds 'W' or 'L' for
 * each one played, and now is the game he's in, or null once it's over.
 */
export function SeriesPage({ mine, theirs, score, games = [], bestOf, now, rounds, round, before, title, text, after, children }) {
  const look = clubLook(mine.team, mine.league), their = clubLook(theirs.team, theirs.league);
  const size = Math.max(...title.split(' ').map(w => w.length)) > 10 || title.length > 26 ? 44 : 56;
  return (
    <Page>
      <div role="img" aria-label={`${getFullTeamName(mine.team, mine.league)} ${score ? score[0] : 'against'} ${score ? score[1] : ''} ${getFullTeamName(theirs.team, theirs.league)}`} className="w-full max-w-[1280px] mx-auto flex overflow-visible">
        <Half club={mine} note={mine.seed} n={score?.[0]} /><Half club={theirs} note={theirs.seed} n={score?.[1]} flip />
      </div>
      {bestOf > 1 && (
        <div className="bleed" style={{ '--ground': look.deep.bg, background: look.deep.bg }}>
          <ol aria-label="The games of the series" className="list-none w-full max-w-[1280px] mx-auto flex gap-[2px] web:gap-[3px] py-[3px]">
            {Array.from({ length: bestOf }, (_, i) => {
              const g = games[i], here = now === i + 1;
              return (
                <li key={i} className="flex-1 min-w-0 py-1.5 web:pt-2.5 web:pb-3 min-h-[46px] web:min-h-[66px] text-center" style={here ? { background: '#FFC61A', color: '#14120E' } : g === 'W' ? { background: '#fff', color: '#14120E' } : g ? { background: their.bg, color: their.fg } : { background: look.bg, color: look.fg }}>
                  <span className="block text-[13px] web:text-[15px] leading-[1.2] font-semibold"><span className="web:hidden">G</span><span className="max-web:hidden">Game </span>{i + 1}</span>
                  <b className="head text-[14px] web:text-[20px] leading-[1.1]">{here ? 'Now' : g === 'W' ? 'Win' : g ? 'Loss' : ''}</b>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <Split look={look} width="web:w-[520px]" className="web:flex web:flex-col web:justify-center" story={(
        <>
          {before && <p className="mb-1.5 web:mb-2 text-[16px] web:text-[19px] leading-[1.25] font-bold">{say(before)}</p>}
          <Title size={size} phone={31}>{title}</Title>
          <p className="mt-2.5 web:mt-3 text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(text)}</p>
          {after && <p className="mt-3 web:mt-3.5 text-[15px] web:text-[17px] leading-[1.35] font-bold">{say(after)}</p>}
        </>
      )}>{children}</Split>
      <Steps look={look} at={round} steps={rounds} />
    </Page>
  );
}

// ── After a stretch of games ────────────────────────────────────────────────

/** Where the club stands and what the owner asked for on the left, the table and what he can do about it on the right. notes are its lines, false ones left out. */
export function Standings({ look, team, league, steps, at, title, me, size, target, notes, table, children }) {
  return (
    <Page>
      <Steps steps={steps} at={at} look={look} />
      <Split look={look} width="web:w-[400px]" storyClass="web:!pr-8" className="web:!py-7 flex flex-col gap-4 web:gap-[18px]" story={(
        <>
          <div aria-hidden="true" className="max-web:hidden relative h-[210px] -mt-11 mb-7"><Crest team={team} league={league} on={look} className="absolute -left-[70px] bottom-0 !w-[380px] !h-[300px] !max-w-none" /></div>
          <div className="flex items-center justify-between gap-3"><Title size={47} phone={32} className="min-w-0 flex-1">{title}</Title><Crest team={team} league={league} on={look} className="web:hidden w-[92px] h-[76px]" alt="" /></div>
          <div className="mt-3 web:mt-[26px] flex items-end gap-4 web:gap-6">
            <span className={`worn text-[62px] leading-[.8] ${me.place > 9 ? 'web:text-[74px]' : 'web:text-[96px]'}`} style={{ '--worn': 'clamp(6px, .8vw, 8px)', '--edge': look.edge }}>{ordinal(me.place)}</span>
            <p className="web:pb-1"><b className="wide block text-[24px] web:text-[28px] min-[1280px]:text-[32px] leading-none whitespace-nowrap">{me.w}-{me.l}-{me.otl}</b><span className="label block mt-0.5 text-[15px] web:text-[16px] font-medium whitespace-nowrap">of {size}, {me.pts} points</span></p>
          </div>
          <p className="mt-3.5 web:mt-5 px-3 py-2 flex items-center justify-between gap-3 bg-white text-ink leading-[1.2]">
            <span className="text-[15px] web:text-[17px] font-bold">{target.l}<span className="block text-[14px] web:text-[15px] font-medium">{me.place < target.place ? `You’re ${target.place - me.place} ahead of it` : me.place === target.place ? 'You’re right on it' : `You’re ${me.place - target.place} behind it`}</span></span>
            <b className="wide text-[26px] web:text-[32px] leading-none">{ordinal(target.place)}</b>
          </p>
          {notes.filter(Boolean).map((n, i) => <p key={i} className="mt-3 web:mt-3.5 text-[16px] web:text-[18px] leading-[1.45] font-medium">{say(n)}</p>)}
        </>
      )}>
        <div className="max-web:order-2">{table}</div>
        {children}
      </Split>
    </Page>
  );
}

/** Something that wants an answer beside the table. */
export const Office = ({ title, line, foot, children }) => (
  <section className="bg-pale px-4 py-4 web:px-6 web:py-5">
    <h2 className="head text-[18px] web:text-[21px] leading-[1.15]">{title}</h2>
    {line && <p className="mt-1.5 text-[17px] web:text-[19px] leading-[1.35] font-semibold">{say(line)}</p>}
    {children}
    {foot && <p className="mt-2.5 text-[15px] web:text-[16px] leading-[1.4] font-medium">{say(foot)}</p>}
  </section>
);

/** Three answers side by side: what he says, and what it gives and takes under it. */
export const Answers = ({ list }) => (
  <div className="mt-3 web:mt-4 flex flex-col web:flex-row gap-2">
    {list.map(a => (
      <button key={a.label} type="button" data-play onClick={a.onClick} className="press flex-1 min-w-0 flex flex-col">
        <span className="head flex-1 flex items-center px-3.5 py-3 web:min-h-[78px] text-[17px] web:text-[19px] leading-[1.12]">{say(titled(a.label))}</span>
        <span className="w-full flex web:flex-col flex-wrap">{a.gives.map(o => <span key={o.l} className="flex-1 web:flex-auto max-web:min-w-[46%] flex items-baseline gap-2 px-3.5 py-1.5 text-white" style={{ background: o.bad ? HUE.bad : HUE.good }}><b className="wide text-[17px] leading-none">{o.v}</b><span className="text-[15px] leading-[1.15] font-medium">{o.l}</span></span>)}</span>
      </button>
    ))}
  </div>
);
