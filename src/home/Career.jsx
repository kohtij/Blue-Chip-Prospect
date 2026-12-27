// THE PIECES A CAREER PAGE IS MADE OF, a player's and a coach's: the banners in
// the rafters, a bar a season, the season table, the trophy case and the plaque.
import { bannerColours } from '../data/bannerColours';
import { bannersOf } from '../data/retiredNumbers';
import { getAwardImage, getPlayoffTrophyImage, MEDAL_IMAGES } from '../data/awards';
import { getFullTeamName, shortClub } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { leagueHue } from '../utils/statColors';
import { Letter } from './Bits';
import { Crest, Title } from './kit';
import { say } from './words';

const mix = (hue, pct) => `color-mix(in srgb, ${hue} ${pct}%, #fff)`;
const seasonLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;

/** A part of the page in one colour, with its heading. */
export const Part = ({ title, sub, bg = '#EAF0F5', fg, children, before, className = '' }) => (
  <section className={`bleed ${className}`} style={{ '--ground': bg, background: bg, color: fg }}>
    <div className="max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:pt-11 web:pb-12">
      <div className="flex items-center gap-3">{before}<h2 className="wide text-[26px] web:text-[44px] leading-[.98]">{say(title)}</h2></div>
      {sub && <p className="mt-1.5 web:mt-2.5 text-[15px] web:text-[18px] leading-[1.35] font-semibold">{say(sub)}</p>}
      {children}
    </div>
  </section>
);

// ── In the rafters ──────────────────────────────────────────────────────────

/** The stripes at the foot of a banner. White never goes last, where it would vanish against the roof. */
const Foot = ({ stripes, h }) => {
  const cols = [...stripes.filter(c => c === '#FFFFFF'), ...stripes.filter(c => c !== '#FFFFFF')];
  return <span className="w-full block">{cols.map((c, i) => <i key={c} className="block" style={{ background: c, height: h * (c === '#FFFFFF' ? 0.8 : i === cols.length - 1 ? 1.6 : 1) }} />)}</span>;
};
const Truss = ({ className }) => (
  <svg aria-hidden="true" className={`absolute left-0 w-full ${className}`} height="18"><defs><pattern id="truss" width="34" height="18" patternUnits="userSpaceOnUse"><path d="M0 2H34M0 16H34" stroke="#8FA0B4" strokeWidth="4" /><path d="M-1 16L17 2L35 16" fill="none" stroke="#8FA0B4" strokeWidth="2.5" /></pattern></defs><rect width="100%" height="18" fill="url(#truss)" /></svg>
);
const Hung = ({ b, c }) => (
  <li className="relative shrink-0 w-[72px] h-[92px] web:w-[var(--w)] web:h-[var(--h)] flex flex-col items-center justify-between" style={{ background: c.cloth, color: c.words }}>
    {['left-[14%]', 'right-[14%]'].map(x => <i key={x} aria-hidden="true" className={`absolute bottom-full w-0.5 h-[60px] bg-[#8FA0B4] ${x}`} />)}
    <span className="mt-1.5 web:mt-3 px-0.5 text-center text-[11.5px] web:text-[15px] leading-[1.1] font-bold whitespace-nowrap" style={{ fontStretch: b.name.length > 9 ? '75%' : '90%' }}>{b.name}</span>
    <b className="wide text-[36px] web:text-[length:var(--n)] leading-[.9]">{b.number}</b>
    <Foot stripes={c.stripes} h={5} />
  </li>
);

/** The roof of the building: his own banner in front, and the ones that were there before it. */
export function Rafters({ team, league, name, number, years, under }) {
  const c = bannerColours(team, league);
  const all = bannersOf(team, league);
  const n = String(number).length;
  const half = Math.ceil(all.length / 2), two = all.length > 7;
  const rows = two ? [all.slice(0, half), all.slice(half)] : [all];
  const phone = all.length > 3 ? [all.slice(0, half), all.slice(half)] : [all];
  const size = two ? { '--w': `${Math.min(122, (924 - (half - 1) * 12) / half)}px`, '--h': '112px', '--n': '46px' } : { '--w': '120px', '--h': '178px', '--n': '62px' };
  const line = (list, i) => <ul key={i} className="flex list-none gap-[7px] web:gap-[var(--gap)] pt-[34px] web:pt-[52px]" style={{ '--gap': two ? '12px' : all.length === 7 ? '26px' : '34px' }}>{list.map(b => <Hung key={`${b.number}${b.name}`} b={b} c={c} />)}</ul>;
  return (
    <div className="relative bleed overflow-hidden bg-pale" style={{ '--ground': '#D5DFEE' }}>
      <Truss className="top-0" />
      <div className="relative max-w-[1280px] mx-auto pl-4 web:pl-10 flex gap-3 web:gap-9 h-[240px] web:h-[336px]">
        <figure className="relative z-10 shrink-0 w-[122px] h-[228px] web:w-[200px] web:h-[324px] flex flex-col" style={{ color: c.words }} aria-label={`${name}, ${under ? `${number} ${under.toLowerCase()}` : `number ${number}`}, hanging from the rafters`}>
          <span aria-hidden="true" className="flex justify-between px-[12%] h-[18px] web:h-7"><i className="w-[3px] bg-ink" /><i className="w-[3px] bg-ink" /></span>
          <span className="flex-1 flex flex-col items-center" style={{ background: c.cloth }}>
            <b className={`head mt-2.5 web:mt-[18px] px-1 text-center leading-[1.1] ${name.length > 11 ? 'text-[14px] web:text-[19px]' : 'text-[17px] web:text-[26px]'}`}>{name}</b>
            <span className="flex-1 flex flex-col items-center justify-center gap-1.5 web:gap-3">
              <b className={`worn leading-[.8] ${n === 1 ? 'text-[102px] web:text-[150px]' : n === 2 ? 'text-[79px] web:text-[116px]' : 'text-[53px] web:text-[78px]'}`} style={{ '--worn': n < 3 ? 'clamp(8px, 1vw, 12px)' : 'clamp(6px, .8vw, 9px)', '--edge': c.edge, color: c.words }}>{number}</b>
              {under && <span className="head text-[16px] web:text-[23px] leading-none">{under}</span>}
            </span>
            <b className="head mb-2 web:mb-3.5 text-[15px] web:text-[22px] leading-[1.1]">{years}</b>
            <Foot stripes={c.stripes} h={11} />
          </span>
        </figure>
        {all.length > 0 && (
          <>
            <div role="group" aria-label={`Retired by the club: ${all.map(b => `${b.number} ${b.name}`).join(', ')}`} className="max-web:hidden relative" style={size}>{two && <Truss className="top-[164px] w-[200vw]" />}{rows.map(line)}</div>
            <div tabIndex={phone[0].length > 3 ? 0 : undefined} role="region" aria-label={`Retired by the club: ${all.map(b => `${b.number} ${b.name}`).join(', ')}`} className="web:hidden relative flex-1 min-w-0 overflow-x-auto overflow-y-hidden [scrollbar-width:none]">
              {phone.map((list, i) => <div key={i} className={`relative pr-4 w-max ${i ? '-mt-3' : ''}`}>{i > 0 && <Truss className="top-[18px]" />}{line(list, i)}</div>)}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

/** A place in the Hockey Hall of Fame: a player's, or a coach's, who goes in as a builder. */
export function HallPlaque({ name, inducted, children }) {
  return (
    <section style={{ background: 'linear-gradient(#5B3A12, #2E1B06)' }} className="p-1.5 web:p-[18px] web:my-11 web:mx-auto web:w-[820px]">
      <div className="relative overflow-hidden px-6 py-8 web:px-16 web:py-16 text-center text-[#2B1903]"
           style={{ background: 'repeating-linear-gradient(92deg, rgba(255,255,255,.1) 0 1px, rgba(90,50,0,.07) 1px 3px), linear-gradient(112deg, #B98436 0%, #E3B45C 13%, #FFF0BF 24%, #DDA94E 34%, #BC8738 50%, #D9A64C 62%, #FFEAB0 73%, #E0B058 82%, #B98436 100%)',
             boxShadow: 'inset 0 2px 0 rgba(255,250,225,.9), inset 2px 0 0 rgba(255,246,214,.5), inset 0 -3px 0 rgba(84,48,4,.55), inset -2px 0 0 rgba(84,48,4,.35)', textShadow: '0 1px 0 rgba(255,246,214,.85), 0 -1px 0 rgba(70,38,0,.28)' }}>
        <span aria-hidden="true" className="sheen" />
        {[['left-2 top-2 web:left-[18px] web:top-[18px]', 40], ['right-2 top-2 web:right-[18px] web:top-[18px]', 115], ['left-2 bottom-2 web:left-[18px] web:bottom-[18px]', 80], ['right-2 bottom-2 web:right-[18px] web:bottom-[18px]', 10]].map(([at, deg]) => (
          <span key={at} aria-hidden="true" className={`absolute w-3.5 h-3.5 web:w-[22px] web:h-[22px] rounded-full ${at}`} style={{ background: `linear-gradient(${deg}deg, transparent 44%, #5A3809 44% 56%, transparent 56%), radial-gradient(circle at 35% 30%, #FFF4CE, #D29C42 55%, #7A4E14)`, boxShadow: '0 1px 2px rgba(60,30,0,.6)' }} />
        ))}
        <p className="relative head text-[18px] web:text-[26px]">Hockey Hall of Fame</p>
        <p className="relative mt-1 text-[14px] web:text-[18px] font-bold">{inducted}</p>
        <Title as="p" size={72} phone={34} className="relative mt-3 web:mt-7 !leading-none">{name}</Title>
        <p className="relative mx-auto mt-3 web:mt-7 max-w-[760px] text-[15px] web:text-[21px] leading-[1.45] font-bold">{children}</p>
      </div>
    </section>
  );
}

// ── A bar a season ──────────────────────────────────────────────────────────

/** bars: [{ year, team, league, value, show }], one run of seasons over each crest. unit says what a bar is. */
export function Skyline({ bars, unit, className = '' }) {
  if (bars.length < 2) return null;
  const top = Math.max(1, ...bars.map(b => b.value));
  const runs = [];
  bars.forEach(b => { const last = runs.at(-1); if (last && last.team === b.team && last.league === b.league) last.bars.push(b); else runs.push({ team: b.team, league: b.league, bars: [b] }); });
  const peak = bars.reduce((a, b) => (b.value > a.value ? b : a));
  return (
    <div className={className}>
      <div className="flex gap-[3px] web:gap-1.5" role="img" aria-label={`${unit} each season: ${bars.map(b => `${seasonLabel(b.year)}, ${b.show ?? b.value} with ${getFullTeamName(b.team, b.league)}`).join('; ')}`}>
        {runs.map((r, i) => {
          const look = clubLook(r.team, r.league);
          return (
            <div key={i} className="min-w-0" style={{ flex: `${r.bars.length} 1 0` }}>
              <div className="flex items-end gap-[3px] web:gap-1.5 h-[160px] web:h-[250px]">
                {r.bars.map(b => (
                  <div key={b.year} className="flex-1 min-w-0">
                    <b className={`head block -mx-4 text-center leading-[1.4] ${b === peak ? 'text-[17px] web:text-[26px]' : 'max-web:hidden text-[16px] web:text-[18px]'}`}>{b.show ?? b.value}</b>
                    <div className="h-[calc(var(--v)*1.3px)] web:h-[calc(var(--v)*2.08px)] min-h-1.5" style={{ '--v': (b.value / top) * 100, background: look.bg }} />
                  </div>
                ))}
              </div>
              <div className="h-10 web:h-[74px] flex items-center justify-center"><Crest team={r.team} league={r.league} className={r.bars.length > 1 ? 'w-7 h-7 web:w-[62px] web:h-[62px]' : 'w-full max-w-7 h-7 web:max-w-[50px] web:h-[50px]'} alt="" /></div>
            </div>
          );
        })}
      </div>
      <div className="flex justify-between text-[14px] web:text-[15px] font-bold"><span>{seasonLabel(bars[0].year)}</span><span>{seasonLabel(bars.at(-1).year)}</span></div>
    </div>
  );
}

// ── The table ───────────────────────────────────────────────────────────────

/**
 * Season by season, each row in its league's colour with a total for each
 * league under it. cols is [{ h, bold, gap, wide }], and a row's cells go in
 * the same order. The season and the club stay in sight when it's swiped. gap starts a new group, wide is left off a phone, where a
 * row's under says it below the club's name. last is the wide column at the end.
 */
export function Ledger({ groups, cols, rows, totals = [], last, hint, label = 'Season by Season' }) {
  const letters = rows.some(r => r.letter);
  const cell = (c, v, k, total) => <td key={k} className={`${c.wide ? 'max-web:hidden' : ''} text-right tabular-nums whitespace-nowrap ${c.gap ? 'pl-7 web:pl-12' : 'pl-2.5 web:pl-3'} ${c.bold || total ? 'font-extrabold' : 'font-medium'}`}>{typeof v === 'number' ? v.toLocaleString('en-US') : v}</td>;
  return (
    <div className="mt-6 web:mt-[34px]">
      {hint && <p className="web:hidden mb-1.5 text-[15px] font-medium">{hint}</p>}
      <div tabIndex={0} role="region" aria-label={`${label}, scrolls sideways`} className="max-web:-mx-4 overflow-x-auto">
        <table className="w-full border-collapse text-left text-[15px] web:text-[16px]">
          <thead className="text-[14px] font-bold">
            {groups && <tr><td className="sticky left-0 bg-ice" />{groups.map(g => <th key={g.h} colSpan={g.span} className="text-right font-extrabold whitespace-nowrap">{g.h}</th>)}{last && <td />}</tr>}
            <tr className="h-[30px]"><th className="sticky left-0 z-[1] bg-ice pl-4"><span className={`inline-block ${letters ? 'w-[108px]' : 'w-[86px]'} web:w-[148px]`}>Season</span>Team</th>{cols.map((c, i) => <th key={i} className={`${c.wide ? 'max-web:hidden' : ''} text-right whitespace-nowrap ${c.gap ? 'pl-7 web:pl-12' : 'pl-2.5 web:pl-3'}`}>{c.h}</th>)}{last ? <th className="pl-7 web:pl-9 pr-4 web:min-w-[250px]">{last}</th> : <th className="pl-4" />}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const look = clubLook(r.team, r.league);
              const paint = r.cup ? { background: look.bg, color: look.fg } : { background: mix(leagueHue(r.league), i % 2 ? 22 : 13) };
              return (
                <tr key={r.key ?? i} className={`${r.under ? 'h-[54px]' : 'h-10'} web:h-11`} style={paint}>
                  <th scope="row" className="sticky left-0 z-[1] p-0 font-semibold" style={paint}>
                    {/* Its width is written out: Safari counts a picture that could shrink as none. */}
                    <span className={`flex items-center pl-4 pr-1.5 ${letters ? 'w-[226px]' : r.under ? 'w-[262px]' : 'w-[204px]'} web:w-[440px]`}><span className="w-[50px] web:w-[82px] shrink-0"><span className="web:hidden">{String(r.year).slice(2)}-{String((r.year + 1) % 100).padStart(2, '0')}</span><span className="max-web:hidden">{seasonLabel(r.year)}</span></span>
                      <span className={`${letters ? 'w-[22px]' : 'w-0'} web:w-[30px] shrink-0 inline-flex`}>{r.letter && <Letter letter={r.letter} look={r.cup ? { bg: look.fg, fg: look.bg } : look} className="w-[17px] h-[17px] text-[12px] web:w-[18px] web:h-[18px] web:text-[13px]" />}</span>
                      <Crest team={r.team} league={r.league} on={r.cup ? look : 'light'} className="w-[30px] h-[27px] max-w-none shrink-0" alt="" />
                      <span className="flex-1 min-w-0 ml-1.5 web:ml-2.5 max-web:py-1.5 font-bold leading-[1.1]"><span className="web:hidden">{shortClub(r.team, r.league)}{r.under && <span className="block text-[14px] leading-[1.2] font-medium">{r.under}</span>}</span><span className="max-web:hidden">{getFullTeamName(r.team, r.league)}</span></span></span>
                  </th>
                  {cols.map((c, k) => cell(c, r.cells[k], k))}
                  {last ? <td className="pl-7 web:pl-9 pr-4"><span className="flex items-center gap-x-5 whitespace-nowrap">{r.extra}</span></td> : <td className="pl-4" />}
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            {totals.map(t => (
              <tr key={t.label} className="h-10 web:h-[42px] text-white border-t-[3px] border-ice" style={{ background: t.hue }}>
                <th scope="row" className="sticky left-0 z-[1] pl-4 font-extrabold whitespace-nowrap" style={{ background: t.hue }}>{t.label}, {t.n}</th>
                {cols.map((c, k) => cell(c, t.cells[k], k, true))}
                <td />
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    </div>
  );
}

const STAR = 'M12 2.500l2.900 6.100 6.600.8-4.900 4.500 1.300 6.600L12 17.200l-5.900 3.300 1.300-6.600L2.500 9.400l6.600-.8z';
/** A trophy or a medal in a table's last column: its picture and its name. */
export const Won = ({ img, star, name }) => (
  <span className="flex items-center gap-2">
    <span className="w-[23px] shrink-0 inline-flex items-center justify-center">{img ? <img src={img} alt="" className="max-w-[24px] h-7 web:h-[31px] object-contain" /> : star ? <svg viewBox="0 0 24 24" aria-hidden="true" className="w-[18px] h-[18px]"><path d={STAR} fill="currentColor" /></svg> : null}</span>
    <span className="font-medium">{name}</span>
  </span>
);

// ── The trophy case ─────────────────────────────────────────────────────────

const yearsOf = (list) => (list.length > 4 ? `${list.length} times` : list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : String(list[0] ?? ''));

const pic = (t) => (t.cup ? getPlayoffTrophyImage(t.cup) : t.metal ? MEDAL_IMAGES[t.metal] : getAwardImage(t.raw) || getAwardImage(t.name));

// HockeyAllsvenskan is too long a word to stand under a trophy.
const nameOf = (t) => say(t.name.replace('HockeyAllsvenskan', 'Allsvenskan'));

/** The same trophies, small enough for the side of a page. A name with a long word in it is set smaller, so it stays in its column. */
export const Shelf = ({ items, empty = 'Empty, for now.' }) => (items.length ? (
  <ul className="list-none mt-5 grid grid-cols-3 gap-x-2">
    {items.map(t => (
      <li key={t.name} className="min-w-0 pb-5 row-span-3 grid grid-rows-subgrid items-start text-center"><span className="h-[92px] web:h-[118px] flex items-end justify-center">{pic(t) && <img src={pic(t)} alt="" className="max-h-full max-w-[96px] object-contain" />}</span>
        <b className={`head block mt-2.5 leading-[1.1] ${/\S{11}/.test(nameOf(t)) ? 'text-[13px] web:text-[14px]' : 'text-[15px] web:text-[17px]'}`}>{nameOf(t)}</b><span className="block mt-1 text-[14px] web:text-[16px] leading-[1.2] font-semibold">{yearsOf(t.years)}</span></li>
    ))}
  </ul>
) : <p className="mt-3 text-[17px] web:text-[19px] leading-[1.45] font-medium">{empty}</p>);

/** items: [{ name, years, img, metal, cup, team }], the biggest first. It stands on the left with the rest beside it. */
export function TrophyCase({ items, empty }) {
  if (!items.length) return <Part title="Trophy Case" bg="#ffffff"><p className="mt-3 text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(empty)}</p></Part>;
  const [first, ...rest] = items;
  const big = !!(first.cup && pic(first));
  const others = big ? rest : items;
  return (
    <section className="bleed bg-white" style={{ '--ground': '#fff' }}>
      <div className="max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:pt-11 web:pb-12 web:flex web:items-center web:gap-[60px]">
        <h2 className="web:hidden wide text-[26px] leading-[.98]">Trophy Case</h2>
        {big && <img src={pic(first)} alt="" className="shrink-0 max-web:mx-auto max-web:mt-4 h-[230px] web:h-[390px] web:w-[330px] object-contain" />}
        <div className="flex-1 min-w-0">
          <h2 className="max-web:hidden wide text-[44px] leading-[.98]" aria-hidden="true">Trophy Case</h2>
          {big && <div className="max-web:text-center web:mt-6"><p className="wide mt-3 text-[26px] web:text-[54px] leading-none">{say(first.name)}</p><p className="mt-1.5 text-[16px] web:text-[20px] leading-[1.3] font-bold">{[yearsOf(first.years), first.team].filter(Boolean).join(', ')}</p></div>}
          {others.length > 0 && (
            <ul className="list-none mt-5 web:mt-[34px] grid gap-3 web:gap-x-4 web:gap-y-0 web:grid-cols-4">
              {others.map(t => (
                <li key={t.name} className="flex items-center gap-4 web:gap-0 web:pb-8 web:row-span-3 web:grid web:grid-rows-subgrid web:items-start web:text-center">
                  <span className="w-[62px] web:w-auto h-[66px] web:h-[134px] shrink-0 flex items-center web:items-end justify-center">{pic(t) && <img src={pic(t)} alt="" className="max-h-full max-w-full web:max-w-[130px] object-contain" />}</span>
                  <span className="min-w-0 web:contents"><b className="head block web:mt-4 text-[17px] web:text-[20px] leading-[1.1]">{nameOf(t)}</b><span className="block mt-1 text-[15px] web:text-[18px] leading-[1.25] font-semibold">{yearsOf(t.years)}</span></span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
