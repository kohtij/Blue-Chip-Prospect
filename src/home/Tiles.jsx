// A STORY WITH THE FACTS BESIDE IT: the panel on the left, tiles on the right
// and the way on under them. The trade deadline, both season reviews and the
// coach's screens are laid out like this. On a phone it's all one column.
import { ground } from './look';
import { Crest } from './kit';
import { say, titled } from './words';

/** What a tile stands on: plain, the club's colour, its second one, or a pale one. */
const tileLook = (kind, look) => (kind === 'main' ? ground(look) : kind === 'deep' ? ground(look.deep)
  : kind === 'pale' ? { background: '#D5DFEE' } : { background: '#FFFFFF' });

export function Board({ look, story, width = 520, children, foot, className = '' }) {
  return (
    <div className="web:flex web:justify-center w-full">
      <div className="web:flex web:w-full web:max-w-[1280px]">
        <section className="relative overflow-hidden web:overflow-visible bleed-left shrink-0 px-4 py-5 web:px-10 web:pt-11 web:pb-9 web:w-[var(--w)]" style={{ ...ground(look), '--w': `${width}px` }}>{story}</section>
        <section className="flex-1 min-w-0 flex flex-col">
          <div className={`web:flex-1 web:grid ${className}`}>{children}</div>
          {foot && <div className="px-4 py-4 web:px-10 web:py-7">{foot}</div>}
        </section>
      </div>
    </div>
  );
}

/** label over a big word and a line about it. */
export const Tile = ({ label, big, line, kind, look, children, className = '', size = 'text-[25px] web:text-[36px]' }) => (
  <div className={`px-4 py-3.5 web:px-[26px] web:py-6 min-w-0 ${className}`} style={tileLook(kind, look)}>
    {label && <h2 className="head text-[16px] web:text-[18px] leading-[1.15]">{label}</h2>}
    {big && <b className={`wide block mt-1 web:mt-2 leading-[1.02] ${size}`}>{big}</b>}
    {line && <p className="mt-1.5 web:mt-2.5 text-[15px] web:text-[17px] leading-[1.42] font-medium text-balance">{say(line)}</p>}
    {children}
  </div>
);

/**
 * Something that happened this year: a number, a crest or a trophy, what it is,
 * and a line. Only what he won stands in his club's colour. The rest take turns
 * on two quiet ones, n being its place among them.
 */
export const YearTile = ({ n, label, big, img, crest, line, look, won }) => {
  const mark = crest || img || big != null;
  return (
    <li className="flex items-center gap-4 web:block web:min-h-[200px] web:grow web:basis-[31%] min-w-0 px-4 py-3.5 web:px-6 web:py-[22px]" style={won ? ground(look) : { background: n % 2 ? '#E3EAF2' : '#FFFFFF' }}>
      {mark && (
        <div className="max-web:w-[84px] shrink-0 web:h-[72px] web:mb-3 flex items-center">
          {crest ? <Crest {...crest} on={won ? look : 'light'} className="w-[56px] h-[56px] web:w-[74px] web:h-[70px]" />
            : img ? <img src={img} alt="" className="h-[62px] max-w-[70px] web:h-[74px] object-contain object-left" />
              : <b className={`wide leading-none ${String(big).length > 5 ? 'text-[18px] web:text-[34px]' : String(big).length > 4 ? 'text-[21px] web:text-[42px] whitespace-nowrap' : String(big).length > 3 ? 'text-[27px] web:text-[42px] whitespace-nowrap' : 'text-[36px] web:text-[54px] whitespace-nowrap'}`}>{big}</b>}
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h2 className="head text-[19px] web:text-[21px] leading-[1.1]">{titled(label)}</h2>
        <p className="mt-1 web:mt-1.5 text-[15px] web:text-[16px] leading-[1.4] font-medium">{say(line)}</p>
      </div>
    </li>
  );
};

/**
 * What other people did this year, kept apart from the tiles and out of his
 * club's colours: whose news it is, and a line about it. list is [{ name, line,
 * crest: { team, league }, img }], with a trophy at the end of a row that has one.
 */
export const AroundTheLeague = ({ list }) => (list.length ? (
  <section className="bleed bg-white" style={{ '--ground': '#fff' }}>
    <div className="max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:py-9">
      <h2 className="wide text-[26px] web:text-[36px] leading-[.98]">Around the League</h2>
      <ul className="list-none mt-4 web:mt-6 grid gap-2 web:gap-3 web:grid-cols-2">
        {list.map((x, i) => (
          <li key={i} className="bg-ice px-4 py-3 web:px-5 web:py-4 flex items-center gap-3.5 web:gap-5">
            {x.crest && <Crest {...x.crest} alt="" className="w-[46px] h-[42px] web:w-[60px] web:h-[54px]" />}
            <div className="flex-1 min-w-0"><b className="head block text-[17px] web:text-[20px] leading-[1.15]">{say(x.name)}</b><p className="mt-1 text-[15px] web:text-[16px] leading-[1.4] font-medium">{say(x.line)}</p></div>
            {x.img && <img src={x.img} alt="" className="shrink-0 h-[50px] max-w-[46px] web:h-[62px] web:max-w-[60px] object-contain" />}
          </li>
        ))}
      </ul>
    </div>
  </section>
) : null);
