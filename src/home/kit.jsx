// THE PIECES EVERY SCREEN IS MADE OF, HOME ICE.
//
// A screen is one or two bands: a club's colour with the story in it, and
// pale ice with what you press. On a phone they stack, with room they stand
// side by side. Under them on the web, and over them on a phone, is the player
// strip (home/Strip.jsx), which App puts there unless the page is alone.
//
// On the web every screen stands in the same frame: the story is 520 px wide,
// the page is at least 620 px high and runs down to the strip, and the button
// that carries you on is at the bottom right (Onward).
import { useLayoutEffect, useRef } from 'react';
import { crestOn } from '../utils/clubLook';
import { getFullTeamName } from '../utils/appHelpers';
import { flagFor } from '../utils/peers';
import { BLUE, ground } from './look';
import { oddsWord, say, titled } from './words';

export const Arrow = ({ className = '', back }) => (
  <svg aria-hidden="true" viewBox="0 0 24 24" className={`w-6 h-6 shrink-0 ${back ? '-scale-x-100' : ''} ${className}`}>
    <path d="M7 3 L16 12 L7 21" fill="none" stroke="currentColor" strokeWidth="4" />
  </svg>
);
export const Tick = ({ className = 'w-5 h-5' }) => (
  <svg aria-hidden="true" viewBox="0 0 20 20" className={`shrink-0 ${className}`}><path d="M3 10.5L8 15.5L17 5" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg>
);

/** The page. alone leaves the player strip off it. */
export function Page({ alone, className = '', children, ...rest }) {
  return <div className={`home w-full overflow-x-clip web:flex-1 web:flex web:flex-col ${alone ? 'alone' : 'web:min-h-[620px]'} ${className}`} {...rest}>{children}</div>;
}

/** A band across the page in one colour, with the page's own margins inside it. */
export function Band({ look, className = '', inner = '', style, children, as: Tag = 'section', ...rest }) {
  return (
    <Tag className={`relative bleed ${className}`} style={{ '--ground': 'var(--ice)', ...(look && ground(look)), ...style }} {...rest}>
      <div className={`relative w-full max-w-[1280px] mx-auto px-4 web:px-10 ${inner}`}>{children}</div>
    </Tag>
  );
}

/** The story on the left in the club's colour and what you do about it on the right. */
export function Split({ look, story, storyClass = '', width = 'web:w-[520px]', className = '', children }) {
  return (
    <div className="web:flex-1 web:flex web:justify-center w-full">
      <div className="web:flex web:w-full web:max-w-[1280px]">
        <section className={`relative overflow-hidden web:overflow-visible bleed-left shrink-0 px-4 py-5 web:px-10 web:py-9 ${width} ${storyClass}`} style={ground(look)}>{story}</section>
        <section className={`flex-1 min-w-0 px-4 py-4 web:px-10 web:py-9 web:flex web:flex-col ${className}`}>{children}</section>
      </div>
    </div>
  );
}

/** Where the way on goes in a Split: under the rest on a phone, at the bottom of the page with room. */
export const Onward = ({ children, className = '' }) => <div className={`mt-4 web:mt-auto web:pt-5 ${className}`}>{children}</div>;

/** A screen's title. size is for the web, by how long the words are. A word too long for the room brings the size down with it. */
export function Title({ children, size = 88, phone = 36, className = '', as: Tag = 'h1' }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const fit = () => {
      el.style.fontSize = '';
      if (el.clientWidth && el.scrollWidth > el.clientWidth) el.style.fontSize = `${Math.floor(parseFloat(getComputedStyle(el).fontSize) * el.clientWidth / el.scrollWidth)}px`;
    };
    fit();
    const seen = new ResizeObserver(() => requestAnimationFrame(fit));
    seen.observe(el.parentElement);
    document.fonts?.ready.then(fit);
    return () => seen.disconnect();
  }, [children, size]);
  return <Tag ref={ref} tabIndex={-1} className={`wide leading-[.98] web:leading-[.95] text-[length:var(--phone)] web:text-[length:var(--size)] ${className}`} style={{ '--size': `${size}px`, '--phone': `${phone}px` }}>{say(children)}</Tag>;
}

/** A text with a line break in it is that many paragraphs. */
const paragraphs = (x) => (typeof x === 'string' ? x.split('\n') : [x]).map((p, i) => <p key={i}>{say(p)}</p>);

export const Lead = ({ children, className = '' }) => <div className={`mt-3 web:mt-6 text-[17px] web:text-[21px] leading-[1.45] font-medium flex flex-col gap-[.7em] ${className}`}>{Array.isArray(children) && children[0]?.type === 'p' ? children : paragraphs(children)}</div>;

/** A button there's nothing to press for yet. */
export const OFF = '!bg-[#C9D3DE] !text-[#46505C]';

/** The button that carries you on: one to a screen, with the round end. disabled keeps its place until there's something to carry on with. */
export function Go({ children, onClick, className = '', big = false, light = false, ...rest }) {
  return (
    <button type="button" data-play={rest.disabled ? undefined : ''} onClick={onClick}
            className={`press ${rest.disabled ? OFF : ''} wide w-full flex items-center justify-between gap-4 rounded-r-full pl-[22px] pr-6 web:pl-[34px] web:pr-8 min-h-[66px] ${big ? 'web:min-h-[104px]' : 'web:min-h-[80px]'} text-[22px] web:text-[30px] leading-[1.05] ${light ? 'web:!bg-white web:!text-ink web:hover:!bg-picked' : ''} ${className}`} {...rest}>
      <span className="min-w-0">{children}</span><Arrow className="web:w-[30px] web:h-[30px]" />
    </button>
  );
}

/** Any other button. */
export function Press({ children, className = '', on, ...rest }) {
  return (
    <button type="button" aria-pressed={on} className={`press min-h-12 px-4 py-2 text-[16px] web:text-[17px] leading-[1.15] font-bold !text-center ${className}`} {...rest}>{children}</button>
  );
}

/** The red tag on a roll of the dice, with the odds as a word. chance is 0 to 1. */
export const Risky = ({ chance, word }) => (
  <span className="flex items-center gap-[9px] mb-[9px]">
    <span className="inline-block px-[9px] pt-1 pb-[5px] bg-bad text-white text-[14px] leading-[1.1] font-extrabold">Risky</span>
    {(word || chance != null) && <b className="text-[15px] web:text-[16px] !font-bold">{word || oddsWord(chance)}</b>}
  </span>
);
export const Tag = ({ children, bg = '#0A7A3D', fg = '#fff' }) => (
  <span className="inline-block px-[9px] pt-1 pb-[5px] text-[14px] leading-[1.1] font-extrabold" style={{ background: bg, color: fg }}>{children}</span>
);

/** What a choice gives and takes: outs is [{ v: '+$5K', l: 'If it works', bad, bg }], up to two on the web's right edge, more in rows. */
export function Outs({ outs, className = '' }) {
  const many = outs.length > 2;
  return (
    <span className={`flex web:flex-col web:shrink-0 web:w-[232px] text-white max-web:flex-wrap ${className}`}>
      {outs.map((o, i) => (
        <span key={i} className={`flex-1 max-web:!basis-[46%] flex px-3.5 py-2 web:px-5 ${o.first || many ? `items-center justify-between gap-2 ${many ? 'max-web:!px-3 web:!px-3.5 web:!py-1' : ''}` : 'items-baseline gap-2 web:flex-col web:items-start web:justify-center web:gap-1'}`}
              style={{ background: o.bg || (o.bad ? '#C2122B' : '#0A7A3D') }}>
          {o.first && <span className={`head leading-[1.1] ${many ? 'text-[16px] web:text-[17px]' : 'text-[16px] web:text-[21px]'}`}>{say(o.first)}</span>}
          <b className={`wide leading-none whitespace-nowrap ${many ? 'text-[19px] web:text-[21px]' : 'text-[21px] web:text-[30px]'}`}>{o.v}</b>
          {o.l && <span className={`font-medium leading-[1.1] opacity-90 ${many ? 'text-[15px] text-right' : 'text-[15px] web:text-[17px]'}`}>{o.l}</span>}
        </span>
      ))}
    </span>
  );
}

/** One answer: what it is, a line about it, and what it gives and takes. club is one it's about, whose crest goes beside it. */
export function Choice({ title, line, outs = [], risk, tag, picked, className = '', lead, club, ...rest }) {
  return (
    <button type="button" data-choice aria-pressed={picked}
            className={`press w-full ${club ? 'flex' : 'block web:flex'} web:items-stretch ${className}`} {...rest}>
      {club && <Crest {...club} on="dark" className="self-center w-[58px] h-[52px] ml-4 web:w-[92px] web:h-[80px] web:ml-6" alt="" />}
      <span className={`flex-1 min-w-0 px-4 py-[15px] web:px-6 web:min-h-[72px] flex flex-col justify-center ${tag ? 'web:py-3' : 'web:py-[22px]'}`}>
        {risk != null && <Risky {...(typeof risk === 'number' ? { chance: risk } : { word: risk })} />}
        {tag}
        <span className={`head leading-[1.14] ${line ? `text-[20px] ${tag ? 'web:text-[23px]' : 'web:text-[25px]'}` : 'text-[18px] web:text-[22px]'}`}>{titled(title)}</span>
        {line && <span className={`lines mt-[5px] web:max-w-[600px] text-[16px] web:text-[17px] leading-[1.35] font-medium ${tag ? '' : 'web:mt-2'}`}>{say(line)}</span>}
        {lead}
      </span>
      {outs.length > 0 && <Outs outs={outs} />}
    </button>
  );
}

export const Choices = ({ children, picking, className = '' }) => (
  <div className={`flex flex-col gap-2 web:gap-3.5 ${picking ? 'picking' : ''} ${className}`}>{children}</div>
);

/** A number and what it is. */
export function Stat({ v, l, size = 'text-[24px] web:text-[36px]', small = 'text-[14px] web:text-[17px]', className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <b className={`wide block leading-none whitespace-nowrap ${size}`}>{typeof v === 'number' ? v.toLocaleString('en-US') : v}</b>
      <span className={`label block mt-1 leading-[1.15] ${small}`}>{l}</span>
    </div>
  );
}

/** A club's crest. on is the ground it's on: dark, light, or a club's look. */
export function Crest({ team, league, on = 'light', className = 'w-12 h-12', alt, ...rest }) {
  const src = crestOn(team, league, on === 'dark' || on?.fg === '#FFFFFF' || (on?.bg === '#F47A38' && team === 'ANA'));
  if (!src) return <span className={`inline-flex items-center justify-center shrink-0 wide text-[13px] leading-none ${className}`}>{team}</span>;
  return <img src={src} alt={alt ?? getFullTeamName(team, league)} className={`object-contain shrink-0 ${className}`} {...rest} />;
}
export const Flag = ({ nat, src, className = 'w-7 h-[18px]' }) => <img src={src || flagFor(nat)} alt={nat || ''} className={`object-cover shrink-0 ${className}`} />;

/** Where you are in something with steps: [{ name, sub }]. short is the name on a phone. */
export function Steps({ steps, at, look = BLUE }) {
  return (
    <ol data-still className="bleed" style={{ '--ground': look.deep.bg, background: look.deep.bg, color: look.deep.fg }}>
      <li className="w-full max-w-[1280px] mx-auto list-none">
        <ol className="flex">
          {steps.map((s, i) => (
            <li key={s.name} aria-current={i === at ? 'step' : undefined}
                className={`flex-1 min-w-0 px-1 py-1.5 web:px-0 web:py-3 web:first:pl-10 web:last:pr-10 max-web:text-center ${i === at ? '' : 'opacity-75 [&_b]:!font-semibold'}`}>
              <b className={`head block w-fit max-web:mx-auto web:text-[19px] leading-[1.15] border-b-[3px] ${i === at ? 'border-picked' : 'border-transparent'} ${steps.length > 3 ? 'text-[13.5px] max-web:[font-stretch:96%]' : 'text-[14px]'}`}>{s.short ? <><span className="web:hidden">{s.short}</span><span className="max-web:hidden">{s.name}</span></> : s.name}</b>
              {s.sub && <span className="block mt-[3px] text-[13px] web:text-[16px] leading-[1.15] font-medium">{s.sub}</span>}
            </li>
          ))}
        </ol>
      </li>
    </ol>
  );
}

/** A drawing from src/art that takes the club's colours: import it with ?raw. */
export const Art = ({ svg, className = '', style }) => <span aria-hidden="true" className={`block [&>svg]:block [&>svg]:w-full [&>svg]:h-full ${className}`} style={style} dangerouslySetInnerHTML={{ __html: svg }} />;

/** What you've just gained or lost, as boxes: [{ v: '+15', l: 'Fans', bad }]. */
export const Gains = ({ items, className = '' }) => (
  <div className={`flex flex-wrap gap-1.5 ${className}`}>
    {items.map(o => (
      <span key={o.l + o.v} className="max-web:flex-1 web:min-w-[132px] min-h-[64px] web:min-h-[92px] px-4 web:px-[22px] flex flex-col justify-center text-white" style={{ background: o.bg || (o.bad ? '#C2122B' : '#0A7A3D') }}>
        <b className="wide text-[22px] web:text-[32px] leading-none whitespace-nowrap">{o.v}</b>
        <span className="mt-1 text-[14px] web:text-[16px] leading-[1.1] font-medium opacity-90">{o.l}</span>
      </span>
    ))}
  </div>
);

/** A crest as big as the screen allows, for the moment a club takes you. off lets it run off the edge. */
export const BigCrest = ({ team, league, look, off }) => (
  <Crest team={team} league={league} on={look} className={off ? 'w-[250px] h-[190px] web:w-[620px] web:h-[560px] web:-mr-32' : 'w-[230px] h-[160px] web:w-[470px] web:h-[440px]'} />
);

/**
 * A whole-page moment, with no player strip: the story across the page and the
 * drawing beside it, or above it on a phone. Under them a note or what it
 * gives you, and the way on, or more than one of them in choices. lettered is
 * the title drawn as a picture (home/endings).
 */
export function Moment({ look, art, title, lettered, size = 76, children, before, note, gains, go, choices, picking, band = {}, inner = '', behind, text = 'web:max-w-[650px]' }) {
  return (
    <Page alone>
      <Band look={look} className="web:flex-1 web:flex" inner={`py-5 web:py-0 web:min-h-[560px] flex flex-col web:flex-row-reverse web:items-center web:justify-between gap-4 web:gap-8 ${inner}`} {...band}>
        {behind}
        <div className="relative shrink-0 flex justify-center web:justify-end max-web:min-h-[150px] max-web:items-center">{art}</div>
        <div className={`relative min-w-0 web:flex-1 ${text}`}>
          {before}
          {lettered ? <h1 tabIndex={-1}><span className="sr-only">{title}</span><Art svg={lettered} className="max-w-[340px] web:max-w-[560px] [&>svg]:!h-auto [&>svg]:overflow-visible" /></h1> : <Title size={size}>{title}</Title>}
          <div className="mt-3 web:mt-5 flex flex-col gap-3 web:gap-4 text-[16px] web:text-[20px] leading-[1.45] font-medium">{typeof children === 'string' ? paragraphs(children) : say(children)}</div>
        </div>
      </Band>
      <Band inner="py-4 web:py-[26px]">
        {choices ? <div className={`flex flex-col web:flex-row gap-2 web:gap-3 [&>*]:flex-1 ${picking ? 'picking' : ''}`}>{choices}</div> : (
          <div className="flex flex-col web:flex-row web:items-center web:justify-between gap-3.5 web:gap-10">
            {gains?.length ? <Gains items={gains} /> : <p className="head flex-1 text-[17px] web:text-[20px] leading-[1.25]">{say(note)}</p>}
            {go && <div className="web:w-[560px] shrink-0">{go}</div>}
          </div>
        )}
      </Band>
    </Page>
  );
}

/** How long a text is, whatever it's wrapped in. */
const lengthOf = (n) => (Array.isArray(n) ? n.reduce((t, x) => t + lengthOf(x), 0) : typeof n === 'string' ? n.length : n?.props ? lengthOf(n.props.children) : 0);

/** The story panel of a Split: a crest, a title and what happened. vs is the other club of a game. A long text is set smaller, to stay on the page. */
export function Story({ look, team, league, vs, title, size = 80, phone, children, before, after }) {
  const long = lengthOf(children) > 250;
  return (
    <>
      {vs ? (
        <div className="flex items-center gap-4 web:gap-[22px]">
          <Crest team={team} league={league} on={look} className="w-14 h-14 web:w-[104px] web:h-[104px]" /><b className="head text-[17px] web:text-[26px]">vs.</b><Crest {...vs} on={look} className="w-14 h-14 web:w-[104px] web:h-[104px]" />
        </div>
      ) : team && <Crest team={team} league={league} on={look} className="max-web:hidden w-[104px] h-[104px]" />}
      <div className={`flex items-center justify-between gap-3 ${vs ? 'mt-3.5' : ''} ${vs || team ? 'web:mt-8' : ''}`}>
        <div className="min-w-0 flex-1">{before}<Title size={long ? Math.min(size, 52) : size} phone={phone}>{title}</Title></div>
        {!vs && team && <Crest team={team} league={league} on={look} className="web:hidden w-[84px] h-[84px]" />}
      </div>
      <Lead className={long ? 'web:!mt-4 web:!text-[19px] web:!leading-[1.42]' : 'web:!mt-5'}>{children}</Lead>
      {after}
    </>
  );
}

/** From one club to another: a crest, an arrow, a crest. */
export const FromTo = ({ from, to, look }) => (
  <div className="flex items-center gap-4 web:gap-[18px] mb-4 web:mb-7">
    <Crest {...from} on={look} className="w-11 h-10 web:w-[84px] web:h-[70px]" /><Arrow className="web:w-9 web:h-9" /><Crest {...to} on={look} className="w-11 h-10 web:w-[84px] web:h-[70px]" />
  </div>
);

/** A row of white cards or list lines on ice: what it is on the left, how it went on the right. */
export function Verdict({ title, line, word, good, className = '' }) {
  return (
    <div className={`flex items-stretch bg-white ${className}`}>
      <div className="flex-1 min-w-0 px-4 py-3 web:px-6 web:py-4">
        <p className="head text-[17px] web:text-[21px] leading-[1.2]">{title}</p>
        {line && <p className="mt-1 text-[16px] web:text-[17px] leading-[1.35] font-medium">{line}</p>}
      </div>
      <b className="head w-[92px] web:w-[130px] shrink-0 px-2 web:px-4 flex items-center justify-center text-center text-white text-[17px] web:text-[20px] leading-[1.1]" style={{ background: good ? '#0A7A3D' : good === null ? '#46505C' : '#C2122B' }}>{word}</b>
    </div>
  );
}
