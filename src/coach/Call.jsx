// A CALL AND HOW IT WENT, AS THE PLAYER CAREER'S EVENT SCREEN HAS THEM
// (screens/EventScreen): the title and the story, then one row per option
// with what it gives and costs in green and red cells under its label. A
// gamble shows both ways it can go. Once he's picked, the same panel shows
// what happened in place of the options, so the call and its outcome read
// together.
import { Fragment } from 'react';
import PerkChip from '../components/PerkChip';
import { TAG_RED, TITLE_SM, kickerClass } from '../utils/ui';
import { boss } from './data';

const bossChip = (c) => ({ ...c, name: boss(c.name), effect: boss(c.effect) });

function Cells({ perks = [], flaws = [] }) {
  if (!perks.length && !flaws.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5 mt-2.5 w-full">
      {perks.map((p, i) => <PerkChip key={`p${i}`} perk={p} cell />)}
      {flaws.map((f, i) => <PerkChip key={`f${i}`} perk={f} isFlaw cell />)}
    </div>
  );
}

// A gamble's two ways in one grid: the leads share a column as wide as the
// longer one, so nothing wraps under "If it works" and both rows of chips
// start at the same edge. Each lead sits level with its first row of chips.
function Gamble({ works = {}, fails = {} }) {
  const rows = [['If it works', works], ['If it fails', fails]].filter(([, x]) => x.perks?.length || x.flaws?.length);
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 mt-2.5 w-full items-start">
      {rows.map(([lead, x]) => (
        <Fragment key={lead}>
          <span className="h-[21px] flex items-center whitespace-nowrap text-[10px] font-black uppercase tracking-[0.14em] text-[#8c96a8]">{lead}</span>
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            {(x.perks || []).map((p, i) => <PerkChip key={`p${i}`} perk={bossChip(p)} cell />)}
            {(x.flaws || []).map((f, i) => <PerkChip key={`f${i}`} perk={bossChip(f)} isFlaw cell />)}
          </div>
        </Fragment>
      ))}
    </div>
  );
}

function Head({ kicker, kickerTone, title, text, top, quiet = false }) {
  return (
    <>
      {top}
      <div>
        {kicker && <span className={`${kickerClass(kickerTone)} mb-2`}>{kicker}</span>}
        <h2 className={`${TITLE_SM} mb-3 sm:mb-4 text-left`}>{title}</h2>
        <p className={`w-full font-sans text-left leading-relaxed ${quiet ? 'text-sm sm:text-base text-[#8c96a8]' : 'text-sm sm:text-lg text-slate-300'}`}>{text}</p>
      </div>
    </>
  );
}

/**
 * The call. options: { label, risky, works: { perks, flaws }, fails: { perks, flaws } };
 * a sure thing has works only.
 */
export function CallCard({ kicker, kickerTone, title, text, top, options, onPick, bare = false }) {
  // bare: inside another screen's panel (the playoffs), without a panel of its own.
  return (
    <section className={bare ? 'w-full flex flex-col gap-6' : 'game-panel p-5 sm:p-10 flex flex-col gap-6'}>
      <Head kicker={kicker} kickerTone={kickerTone} title={title} text={text} top={top} />
      <div className="grid grid-cols-1 gap-3 sm:gap-4 font-sans">
        {options.map((o, i) => (
          <button key={i} type="button" data-play onClick={() => onPick(o, i)}
                  className="relative overflow-hidden group p-4 sm:p-5 rounded-xl text-left transition-colors flex flex-col justify-center shadow-lg h-full border bg-[#101319] hover:bg-[#151a22] text-white border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.22)] cursor-pointer">
            <div className="flex justify-between items-start w-full gap-4">
              <span className="font-bold text-left leading-tight text-sm sm:text-base text-white">{o.label}</span>
              {o.risky && <span className={`${o.tagTone || TAG_RED} shrink-0`}>{o.tag || 'RISKY'}</span>}
            </div>
            {o.risky
              ? <Gamble works={o.works} fails={o.fails} />
              : <Cells {...o.works} />}
          </button>
        ))}
      </div>
    </section>
  );
}

/**
 * How it went: the call stays at the top, quieter, and what he chose and what
 * came of it sits under it with a coloured rule, green if it worked, red if
 * it didn't, and blue for a call with no gamble in it.
 */
export function Outcome({ kicker, kickerTone, title, text, top, label, result, success, chips, children }) {
  const accent = success === true ? '#22E748' : success === false ? '#f87171' : '#60a5fa';
  const verdict = success === true ? 'It worked' : success === false ? "It didn't work" : 'Your call';
  return (
    <section className="game-panel p-5 sm:p-10 flex flex-col gap-6">
      <Head kicker={kicker} kickerTone={kickerTone} title={title} text={text} top={top} quiet />
      <div className="rounded-xl px-4 sm:px-5 py-4" style={{ background: `color-mix(in srgb, ${accent} 14%, transparent)` }}>
        <p className="text-[10px] font-black tracking-widest uppercase leading-none" style={{ color: accent }}>{verdict}</p>
        <p className="mt-2 text-sm text-slate-400">{label}</p>
        <p className="mt-1.5 text-base sm:text-lg text-white leading-relaxed">{result}</p>
        <Cells {...chips} />
      </div>
      {children}
    </section>
  );
}
