// THE SHOOTOUT ON SCREEN (rules in shootout.js): six men to pick three from,
// numbered in the order he taps them, then what each one did and who took it
// badly. His design, 24 December.
import { TAG_GREEN, TAG_RED, TITLE_MD } from '../utils/ui';
import PerkChip from '../components/PerkChip';
import { MOODS } from './shootout';

const Panel = ({ top, kicker, tone, text, children }) => (
  <section className="game-panel p-5 sm:p-10 flex flex-col gap-5 sm:gap-6">
    {top}
    <div className="sm:min-h-[118px]">
      <span className="block text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.12em] mb-2" style={{ color: tone }}>{kicker}</span>
      <h2 className={TITLE_MD}>Shootout</h2>
      <p className="mt-2.5 text-sm sm:text-lg leading-relaxed text-slate-300">{text}</p>
    </div>
    {children}
  </section>
);

const Chips = ({ works, fails, leads }) => {
  const group = (lead, list = [], isFlaw = false) => !!list.length && (
    <div className="flex flex-wrap items-center gap-1.5">
      {leads && <span className="text-[13px] font-bold text-[#aab4c8]">{lead}</span>}
      {list.map(p => <PerkChip key={p.name} perk={p} isFlaw={isFlaw} cell />)}
    </div>
  );
  return <div className="flex flex-wrap items-center gap-x-4 gap-y-2">{group('Win', works?.perks)}{group('Lose', fails?.flaws, true)}</div>;
};

export function ShootoutPick({ top, kicker, tone, text, six, order, stakes, onOrder, onGo }) {
  const need = 3 - order.length;
  const tap = (id) => (order.includes(id) ? onOrder(order.filter(x => x !== id)) : need && onOrder([...order, id]));
  return (
    <Panel top={top} kicker={kicker} tone={tone} text={text}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {six.map(m => {
          const at = order.indexOf(m.id);
          const on = at >= 0;
          const mood = MOODS[m.mood];
          return (
            <button key={m.id} type="button" aria-pressed={on} data-play={!on && need ? '' : undefined} onClick={() => tap(m.id)}
                    className={`rounded-xl px-3.5 sm:px-4 py-2.5 sm:py-3.5 min-h-[78px] sm:min-h-[100px] flex items-center gap-3 sm:gap-3.5 text-left cursor-pointer transition-colors ${on ? 'bg-[rgba(63,108,245,0.34)]' : 'bg-white/[0.045] hover:bg-white/[0.09]'}`}>
              <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center text-base font-black text-white ${on ? 'bg-[#3F6CF5]' : 'bg-white/[0.07]'}`}>{on ? at + 1 : ''}</span>
              <span className="flex-1 min-w-0 flex flex-col gap-0.5">
                <span className="text-[15px] sm:text-base font-extrabold leading-tight text-white break-words">{m.name}</span>
                <span className="text-[13px] font-semibold leading-snug text-[#c3cbdb]">{m.pos}, {m.ovr} OVR, {m.archetype}</span>
                {mood && <span className={`text-[13px] font-bold leading-snug ${mood.good ? 'text-[#22E748]' : 'text-[#F59E0B]'}`}>{mood.text}</span>}
              </span>
              <span className="shrink-0 flex flex-col items-end gap-1">
                <span className="text-[22px] font-black leading-none text-white tabular-nums">{m.chance}%</span>
                <span className="text-xs font-semibold text-[#c3cbdb]">to score</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="h-14 flex items-center justify-center sm:justify-start sm:w-56 shrink-0">
          {need
            ? <span className="text-base font-bold text-[#aab4c8]">Pick {need} {order.length ? 'more' : 'shooters'}</span>
            : <button type="button" data-play onClick={onGo} className="btn-primary w-full h-14 rounded-xl text-base sports-font tracking-widest uppercase cursor-pointer">Send Them Out</button>}
        </div>
        <Chips {...stakes} leads />
      </div>
    </Panel>
  );
}

function Mark({ scored }) {
  if (scored === null) return <span className="w-9 h-9 shrink-0 rounded-full bg-white/[0.07]" />;
  return (
    <span className={`w-9 h-9 shrink-0 rounded-full flex items-center justify-center ${scored ? 'bg-[#22E748]' : 'bg-[#ef4444]'}`}>
      <svg role="img" aria-label={scored ? 'Scored' : 'Missed'} width="18" height="18" viewBox="0 0 18 18" fill="none" stroke={scored ? '#07130a' : '#ffffff'} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d={scored ? 'M3.5 9.5 L7.5 13.5 L14.5 5' : 'M4.5 4.5 L13.5 13.5 M13.5 4.5 L4.5 13.5'} />
      </svg>
    </span>
  );
}
const View = ({ n }) => (n ? <span className={`${n > 0 ? TAG_GREEN : TAG_RED} shrink-0`}>{n > 0 ? '+' : ''}{n} VIEW</span> : null);

export function ShootoutResult({ top, result: r, chips, children }) {
  return (
    <Panel top={top} kicker={`You ${r.won ? 'won' : 'lost'} it ${r.won ? `${r.us}-${r.them}` : `${r.them}-${r.us}`}`} tone={r.won ? '#22E748' : '#f87171'} text={r.text}>
      <div className="flex flex-col gap-2 sm:min-h-[316px]">
        {r.shots.map(s => (
          <div key={s.id} className={`rounded-xl px-3.5 sm:px-4 py-3 bg-white/[0.045] flex items-center gap-3 sm:gap-3.5`}>
            <Mark scored={s.scored} />
            <span className="flex-1 min-w-0 flex flex-col gap-0.5">
              <span className="text-[15px] sm:text-base font-extrabold leading-tight text-white break-words">{s.name}</span>
              <span className="text-[13px] font-semibold leading-snug text-[#aab4c8]">{s.line}</span>
            </span>
            <View n={s.view} />
          </div>
        ))}
        {r.sat && (
          <div className="rounded-xl px-3.5 sm:px-4 py-3 bg-[#ef4444]/[0.09] flex items-center gap-3 sm:gap-3.5">
            <span className="flex-1 min-w-0 text-sm sm:text-[15px] font-semibold leading-relaxed text-slate-300">{r.sat.name} sat and watched. He wanted one of those.</span>
            <View n={r.sat.view} />
          </div>
        )}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">{children}<Chips works={chips} fails={chips} /></div>
    </Panel>
  );
}
