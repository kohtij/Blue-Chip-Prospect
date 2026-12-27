// THE COACH SCREENS' OWN PIECES: a page of cards to pick from, the league
// table, and a playoff series.
import { Fragment, useState } from 'react';
import { getConferences, getDivisions, getTeamData } from '../data/teams';
import { Art, Band, Crest, Go, Page, Press, Split, Steps, Tag, Title } from '../home/kit';
import { ground } from '../home/look';
import { say, titled } from '../home/words';
import { getFullTeamName, shortClub } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { ordinal } from '../utils/format';

// ── Cards to pick from ──────────────────────────────────────────────────────

const HUE = { good: '#0A7A3D', bad: '#C2122B', paid: '#7A4A00', quiet: '#46505C' };

/** One card: a drawing if it has one (art, in the club's colour us, with its name beside it), tags over the name, a line, and what it does along its foot. outs is [{ v, l, bad }], or { first, v, bg } for an attribute. */
export function PickCard({ tags = [], title, line, art, us, outs = [], picked, short, play, onPick, className = '' }) {
  return (
    <button type="button" data-play={play ? '' : undefined} aria-pressed={picked} disabled={short} onClick={onPick}
            className={`press flex-1 min-w-0 w-full flex flex-col ${short ? '!bg-[#C9D3DE] !text-[#46505C]' : ''} ${className}`}>
      {art && (
        <span className="w-full flex"><Art svg={art} className="w-[136px] web:w-[184px] shrink-0 self-start bg-[#F5F9FC]" style={{ '--us': us }} />
          <span className="flex-1 min-w-0 px-3.5 pt-3 web:px-[18px] web:pt-4"><Tag bg={HUE[tags[0].kind]}>{tags[0].text}</Tag><span className="head block mt-2 text-[18px] web:text-[22px] leading-[1.06]">{say(titled(title))}</span></span></span>
      )}
      <span className="flex-1 w-full px-4 pt-3.5 pb-3 web:px-[22px] web:pt-[22px] web:pb-[18px]">
        {!art && <>{tags.length > 0 && <span className="flex flex-wrap gap-1.5 mb-2 web:mb-3.5">{tags.map(t => <Tag key={t.text} bg={HUE[t.kind]}>{t.text}</Tag>)}</span>}
        <span className="head block text-[19px] web:text-[24px] leading-[1.06]">{say(titled(title))}</span></>}
        {line && <span className={`lines block ${art ? '' : 'mt-1.5 web:mt-[11px]'} text-[16px] web:text-[17px] leading-[1.38] font-medium`}>{say(line)}</span>}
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
export const PickCards = ({ children }) => <div className="flex flex-col web:flex-row gap-2.5 web:gap-3">{children}</div>;

/** A page of cards: the title in the club's colours, where he is, the cards, and Back and Next under them. */
export function PickPage({ look, team, league, title, line, after, steps, at, onStep, children, back, next, note }) {
  return (
    <Page>
      <Band look={look} className="overflow-hidden" inner="py-5 web:py-7 web:min-h-[200px] flex items-center">
        {team && <Crest team={team} league={league} on={look} className="absolute !max-w-none right-4 top-1/2 -translate-y-1/2 w-[84px] h-[76px] web:translate-y-0 web:right-2.5 web:-top-[70px] web:w-[400px] web:h-[330px]" alt="" />}
        <div className={`relative min-w-0 ${team ? 'web:max-w-[830px] max-web:pr-[96px]' : ''}`}><Title size={64} phone={34}>{title}</Title><p className="mt-2 web:mt-3 text-[16px] web:text-[20px] leading-[1.45] font-medium">{say(line)}</p></div>
      </Band>
      {steps && <StepBar steps={steps} at={at} look={look} onStep={onStep} />}
      <Band className="web:flex-1 web:flex" inner="py-4 web:pt-7 web:pb-9 web:flex web:flex-col">
        {children}
        {after}
        {next && (
          <div className="mt-3.5 web:mt-auto web:pt-[18px] flex gap-2 web:gap-2.5 web:justify-end">
            {back && <Press onClick={back} className="web:!px-7 web:min-h-[88px]">Back</Press>}
            <Go disabled={!next.ready} onClick={next.onClick} className="flex-1 web:flex-none web:!w-auto web:min-w-[440px] web:!text-[26px]">{next.ready ? next.label : next.wait || next.label}</Go>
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
    <div data-still className="bleed" style={{ '--ground': look.deep.bg, background: look.deep.bg, color: look.deep.fg }}>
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

const NUM = [['GP', 'w-[30px] web:w-9'], ['W', 'w-[28px] web:w-[34px]'], ['L', 'w-[28px] web:w-[34px]'], ['OTL', 'w-[36px] web:w-[42px]'], ['PTS', 'w-[50px] web:w-[58px]']];
/** One table. Its columns are the same width in every view, so a club's crest and name stay where they are. */
function Group({ name, rows, team, league, inside, places, look, target }) {
  return (
    <table className="w-full table-fixed border-collapse text-left text-[15px] web:text-[16px]">
      <thead><tr className="h-7 text-[13px] web:text-[14px] font-bold"><th className="w-8 web:w-10"><span className="sr-only">Place</span></th><th className="head !font-extrabold">{name || 'Club'}</th>{NUM.map(([n, w]) => <th key={n} className={`${w} text-right last:pr-2 web:last:pr-2.5`}>{n}</th>)}</tr></thead>
      <tbody>
        {rows.map((r, i) => {
          const me = r.id === team, on = inside(r), place = places ? r.place : i + 1;
          return (
            <Fragment key={r.id}>
            <tr className="h-10" style={me ? ground(look) : { background: on ? (i % 2 ? '#CFE4D9' : '#DFEEE6') : i % 2 ? '#F4F7FA' : '#fff' }}>
              <td className="pl-2 web:pl-3 font-bold tabular-nums">{place}</td>
              <th scope="row" className={`leading-[1.15] ${me ? 'font-extrabold' : 'font-semibold'}`}><span className="flex items-center gap-2 web:gap-2.5"><Crest team={r.id} league={league} on={me ? look : 'light'} className="w-[30px] h-[26px]" alt="" /><span className="min-w-0">{me ? 'You' : <><span aria-hidden="true">{shortClub(r.id, league)}</span><span className="sr-only">{getFullTeamName(r.id, league)}</span></>}</span></span></th>
              {[r.w + r.l + r.otl, r.w, r.l, r.otl, r.pts].map((v, k) => <td key={k} className={`text-right tabular-nums last:pr-2 web:last:pr-2.5 ${k === 4 ? 'font-black' : 'font-medium'}`}>{v}</td>)}
            </tr>
            {place === target?.target && <tr><td colSpan={7} className="bg-ink text-white px-2 web:px-3 py-1 text-[14px] font-bold">{target.l}, {ordinal(place)} or Better</td></tr>}
            </Fragment>
          );
        })}
      </tbody>
    </table>
  );
}

/** Every club, by division, conference or league where the league has them, open on the one the owner looks at. target is where he's asked to finish (goal.js), marked in the table it's in: the division, the conference or the league. A league whose divisions are its conferences has no Division view. */
export function StandingsTable({ rows, team, league, spots, field, look, target }) {
  const confs = getConferences(league), divs = getDivisions(league), mine = getTeamData(team, league);
  const inConf = (r) => getTeamData(r.id, league)?.conf === mine?.conf;
  const views = [
    ...(divs.length > 1 && divs.length !== confs.length ? [{ name: 'Division', groups: divs.map(d => ({ name: d, goal: target?.by === 'div' && target.id === d, rows: rows.filter(r => getTeamData(r.id, league)?.div === d) })).filter(g => g.rows.length && (confs.length < 2 || g.rows.some(inConf))) }] : []),
    ...(confs.length > 1 ? [{ name: 'Conference', groups: confs.map(c => ({ name: c, goal: target?.by === 'conf' && target.id === c, rows: rows.filter(r => getTeamData(r.id, league)?.conf === c) })).filter(g => g.rows.length) }] : []),
    { name: 'League', places: true, groups: [{ rows, goal: !target?.by }] }
  ];
  const [at, setAt] = useState(() => Math.max(0, views.findIndex(v => v.groups.some(g => g.goal))));
  const view = views[at];
  const inside = (r) => (field ? field.includes(r.id) : r.place <= spots);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3 web:mb-[18px]">
        {views.length > 1 && <div role="group" aria-label="Standings view" className="flex max-web:w-full gap-1.5">{views.map((v, i) => <button key={v.name} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="press max-web:flex-1 min-h-12 px-2 web:px-5 !text-center text-[16px] web:text-[17px] font-bold">{v.name}</button>)}</div>}
        <p className="flex items-center gap-2 text-[15px] font-semibold"><span aria-hidden="true" className="w-[18px] h-[18px] bg-[#B6D7C5]" />In the playoffs today</p>
      </div>
      <div className={`grid gap-4 items-start ${view.groups.length > 1 ? 'web:grid-cols-2' : ''}`}>{view.groups.map(({ goal, ...g }, i) => <Group key={i} {...g} places={view.places} team={team} league={league} inside={inside} look={look} target={goal ? target : null} />)}</div>
    </div>
  );
}

// ── A playoff series ────────────────────────────────────────────────────────

/** One club of a series: its seed on the outside, its crest, and its wins toward the middle. A long note (OHL champions) goes under the crest on a phone. */
function Half({ club, note, n, flip }) {
  const look = clubLook(club.team, club.league), seed = note?.length < 5;
  return (
    <div className={`flex-1 min-w-0 h-[124px] web:h-[clamp(80px,10svh,130px)] px-2.5 web:px-10 flex items-center justify-between gap-2 web:gap-3 ${flip ? 'bleed-right flex-row-reverse text-right' : 'bleed-left'}`} style={ground(look)}>
      <div className={`min-w-0 web:h-full flex items-center gap-2 web:gap-7 ${flip ? 'flex-row-reverse' : ''}`}>
        {seed && <b aria-label={`Seed ${note.replace('#', '')}`} className="wide text-[20px] web:text-[38px] leading-none">{note}</b>}
        <div className={`min-w-0 max-w-[86px] web:max-w-none web:h-full web:flex web:items-center web:gap-5 ${flip ? 'web:flex-row-reverse' : ''}`}>
          <Crest team={club.team} league={club.league} on={look} className={`w-[56px] h-[50px] web:w-[120px] web:h-[80%] ${flip ? 'max-web:ml-auto' : ''}`} />
          {note && !seed && <p className="mt-1.5 web:mt-0 text-[13.5px] web:text-[17px] leading-[1.2] font-bold">{note}</p>}
        </div>
      </div>
      {n != null && <span className="worn text-[74px] web:text-[clamp(84px,10.5svh,130px)] leading-[.8]" style={{ '--worn': '7px', '--edge': look.edge }}>{n}</span>}
    </div>
  );
}

/**
 * The games he made no call in, and why they went the way they did: the chance
 * his club had in each of them, built up from what it's made of. odds is
 * [[what, the chance with it counted, in per cent]], and games [{ g: 'W' or 'L', n }].
 */
export function TheirGames({ games, odds }) {
  const won = games.filter(x => x.g === 'W').length, one = games.length === 1;
  return (
    <section className="bg-white px-4 py-3.5 web:px-6 web:py-4">
      <h2 className="head text-[17px] web:text-[21px] leading-[1.2]">{one ? `Game ${games[0].n} Was Up to the Players` : `The ${games.length} Games You Left to the Players`}</h2>
      <div className="mt-2.5 web:mt-3 flex flex-col web:flex-row gap-3.5 web:gap-7">
        {odds && (
          <p className="shrink-0 web:w-[136px] max-web:flex max-web:items-end max-web:gap-3"><b className="wide block text-[40px] web:text-[52px] leading-[.9]">{odds.at(-1)[1]}%</b><span className="block web:mt-1.5 text-[15px] web:text-[16px] leading-[1.25] font-medium">{one ? 'your chance in it' : 'your chance in each one'}</span></p>
        )}
        {odds && (
          <ul className="list-none flex-1 min-w-0 flex flex-col gap-1 text-[15px] web:text-[16px] leading-[1.25] font-medium">
            {odds.map(([l, pct], i) => {
              const d = i ? pct - odds[i - 1][1] : pct;
              return (
                <li key={l} className="flex items-center gap-3"><span className="w-[128px] web:w-[142px] shrink-0">{l}</span>
                  <span aria-hidden="true" className="flex-1 h-3 web:h-3.5 bg-pale relative"><span className="absolute inset-y-0" style={i ? { left: `${Math.min(pct, odds[i - 1][1])}%`, width: `${Math.max(1, Math.abs(d))}%`, background: d < 0 ? HUE.bad : HUE.good } : { left: 0, width: `${pct}%`, background: '#14120E' }} /></span>
                  <b className={`w-[46px] text-right font-extrabold tabular-nums ${i && d < 0 ? 'text-bad' : i && d > 0 ? 'text-good' : ''}`}>{i ? `${d > 0 ? '+' : ''}${d}%` : `${d}%`}</b></li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="mt-3 flex flex-wrap items-center gap-1.5 text-[15px] web:text-[16px] font-semibold">
        {games.map(x => <span key={x.n} className="px-2.5 py-1 text-white font-extrabold" style={{ background: x.g === 'W' ? HUE.good : HUE.bad }}>Game {x.n}, {x.g === 'W' ? 'Won' : 'Lost'}</span>)}
        <span className="ml-1.5">{one ? '' : won === 0 ? 'They won none of them.' : won === games.length ? 'They won them all.' : `They won ${won} of ${games.length}.`}</span>
      </p>
    </section>
  );
}

/**
 * A series: the two clubs and the score, a box a game, then the story and what
 * he does about it, and the bracket under it, or the rounds along the foot
 * where there's none. games holds 'W' or 'L' for
 * each one played, and now is the game he's in, or null once it's over.
 */
export function SeriesPage({ mine, theirs, score, games = [], bestOf, now, rounds, round, bracket, before, title, text, after, children }) {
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
                <li key={i} className="flex-1 min-w-0 py-1.5 min-h-[46px] web:min-h-[54px] text-center" style={here ? { background: '#FFC61A', color: '#14120E' } : g === 'W' ? { background: '#fff', color: '#14120E' } : g ? { background: their.bg, color: their.fg } : { background: look.bg, color: look.fg }}>
                  <span className="block text-[13px] web:text-[15px] leading-[1.2] font-semibold"><span className="web:hidden">G</span><span className="max-web:hidden">Game </span>{i + 1}</span>
                  <b className="head text-[14px] web:text-[19px] leading-[1.1]">{here ? 'Now' : g === 'W' ? 'Win' : g ? 'Loss' : ''}</b>
                </li>
              );
            })}
          </ol>
        </div>
      )}
      <Split look={look} storyClass="web:!py-4" className="web:!py-4" story={(
        <>
          {before && <p className="mb-1.5 web:mb-2 text-[16px] web:text-[19px] leading-[1.25] font-bold">{say(before)}</p>}
          <Title size={size} phone={31}>{title}</Title>
          <p className="mt-2.5 web:mt-3 text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(text)}</p>
          {after && <p className="mt-3 web:mt-3.5 text-[15px] web:text-[17px] leading-[1.35] font-bold">{say(after)}</p>}
        </>
      )}>{children}</Split>
      {bracket || <Steps look={look} at={round} steps={rounds} />}
    </Page>
  );
}

// ── After a stretch of games ────────────────────────────────────────────────

/** Where the club stands and what the owner asked for on the left, the table and what he can do about it on the right. notes are its lines, false ones left out. */
export function Standings({ look, team, league, steps, at, title, me, size, target, notes, table, children }) {
  return (
    <Page>
      <Steps steps={steps} at={at} look={look} />
      <Split look={look} width="web:w-[400px]" storyClass="web:!pr-8" className="flex flex-col gap-4 web:gap-[18px]" story={(
        <>
          <Crest team={team} league={league} on={look} className="max-web:hidden w-[104px] h-[104px] mb-8" alt="" />
          <div className="flex items-center justify-between gap-3"><Title size={47} phone={32} className="min-w-0 flex-1">{title}</Title><Crest team={team} league={league} on={look} className="web:hidden w-[92px] h-[76px]" alt="" /></div>
          <div className="mt-3 web:mt-[26px] flex items-end gap-4 web:gap-6">
            <span className={`worn text-[62px] leading-[.8] ${target.place > 9 ? 'web:text-[74px]' : 'web:text-[96px]'}`} style={{ '--worn': 'clamp(6px, .8vw, 8px)', '--edge': look.edge }}>{ordinal(target.place)}</span>
            <p className="web:pb-1"><b className="wide block text-[24px] web:text-[28px] min-[1280px]:text-[32px] leading-none whitespace-nowrap">{me.w}-{me.l}-{me.otl}</b><span className="label block mt-0.5 text-[15px] web:text-[16px] font-medium whitespace-nowrap">{target.name ? `${me.pts} points` : `of ${size}, ${me.pts} points`}</span></p>
          </div>
          {target.name && <p className="mt-2.5 web:mt-3 text-[16px] web:text-[18px] leading-[1.25] font-bold">{target.name}, {ordinal(me.place)} in the league</p>}
          <p className="mt-3.5 web:mt-5 px-3 py-2 flex items-center justify-between gap-3 bg-white text-ink leading-[1.2]">
            <span className="text-[15px] web:text-[17px] font-bold">{target.l}<span className="block text-[14px] web:text-[15px] font-medium">{target.place < target.target ? `You’re ${target.target - target.place} ahead of it` : target.place === target.target ? 'You’re right on it' : `You’re ${target.place - target.target} behind it`}</span></span>
            <b className="wide text-[26px] web:text-[32px] leading-none">{ordinal(target.target)}</b>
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
