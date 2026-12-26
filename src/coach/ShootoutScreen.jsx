// THE SHOOTOUT ON SCREEN (rules in shootout.js): six men to pick three from,
// numbered in the order he taps them, then what each one did and who took it
// badly.
import { Go, Page, Split, Steps, Title } from '../home/kit';
import { say } from '../home/words';
import { boxes } from './boxes';
import { MOODS } from './shootout';

const Frame = ({ look, steps, at, story, children }) => (
  <Page><Steps steps={steps} at={at} look={look} /><Split look={look} width="web:w-[440px]" className="web:flex web:flex-col web:justify-center" story={story}>{children}</Split></Page>
);

export function ShootoutPick({ look, steps, at, before, text, six, order, stakes, onOrder, onGo }) {
  const need = 3 - order.length;
  const tap = (id) => (order.includes(id) ? onOrder(order.filter(x => x !== id)) : need && onOrder([...order, id]));
  const both = [...boxes(stakes.works).filter(x => !x.bad).map(x => ({ ...x, l: `${x.l} if You Win` })), ...boxes(stakes.fails).filter(x => x.bad).map(x => ({ ...x, l: `${x.l} if You Lose` }))];
  return (
    <Frame look={look} steps={steps} at={at} story={(
      <>
        <p className="mb-1.5 text-[16px] web:text-[19px] leading-[1.25] font-bold">{before}</p>
        <Title size={60} phone={36}>Shootout</Title>
        <p className="mt-2.5 web:mt-3.5 text-[17px] web:text-[21px] leading-[1.45] font-medium">{say(text)}</p>
        <div className="mt-4 web:mt-[34px] flex flex-wrap gap-x-8 gap-y-3 web:gap-x-10 web:gap-y-6">{both.map(x => <div key={x.l}><b className="wide block text-[27px] web:text-[44px] leading-[.95]">{x.v}</b><span className="label block mt-0.5 text-[15px] web:text-[18px] leading-[1.2] font-medium">{x.l}</span></div>)}</div>
      </>
    )}>
      <div className="grid gap-2 web:grid-cols-2">
        {six.map(m => {
          const n = order.indexOf(m.id) + 1, mood = MOODS[m.mood];
          return (
            <button key={m.id} type="button" aria-pressed={n > 0} data-play={!n && need ? '' : undefined} onClick={() => tap(m.id)} className="press w-full min-h-[86px] web:min-h-[116px] px-3 web:px-[18px] py-2.5 flex items-center gap-3 web:gap-4">
              <span className={`wide w-11 h-11 web:w-[58px] web:h-[58px] shrink-0 flex items-center justify-center text-[27px] web:text-[36px] leading-none ${n ? 'bg-ink text-white' : 'bg-[#3A3733]'}`}>{n || ''}</span>
              <span className="flex-1 min-w-0"><b className="head block text-[18px] web:text-[21px] leading-[1.1]">{m.name}</b><span className="block mt-1 text-[15px] leading-[1.25] font-semibold">{m.pos}, {m.ovr}, {m.archetype}</span>{mood && <span className="block mt-0.5 text-[15px] leading-[1.2] font-extrabold">{mood.text}</span>}</span>
              <span className="shrink-0 text-right"><b className="wide block text-[27px] web:text-[36px] leading-[.9]">{m.chance}%</b><span className="text-[14px] font-medium opacity-80">to score</span></span>
            </button>
          );
        })}
      </div>
      <div className="mt-4 web:mt-7 min-h-[66px] web:min-h-[88px] flex items-center">
        {need ? <p className="head text-[20px] web:text-[27px]">Pick {need} {order.length ? 'More' : 'Shooters'}</p> : <Go onClick={onGo}>Send Them Out</Go>}
      </div>
    </Frame>
  );
}

const Took = ({ n }) => (n ? <span className="shrink-0 px-3 web:px-4 self-stretch flex flex-col justify-center text-white" style={{ background: n > 0 ? '#0A7A3D' : '#C2122B' }}><b className="wide text-[20px] web:text-[25px] leading-none">{n > 0 ? '+' : ''}{n}</b><span className="mt-0.5 text-[14px] font-medium">His View</span></span> : null);

export function ShootoutResult({ look, steps, at, result: r, chips, go, onGo }) {
  const gave = boxes(chips);
  return (
    <Frame look={look} steps={steps} at={at} story={(
      <>
        <Title size={60} phone={36}>{r.won ? 'You Won It' : 'You Lost It'}</Title>
        <b className="wide block mt-4 web:mt-[30px] text-[74px] web:text-[150px] leading-[.85]">{r.us}-{r.them}</b>
        <p className="mt-3 web:mt-[18px] text-[17px] web:text-[21px] leading-[1.45] font-medium">{say(r.text)}</p>
        {gave.length > 0 && <div className="mt-4 web:mt-7 flex flex-wrap gap-x-8 gap-y-3 web:gap-x-10">{gave.map(x => <div key={x.l}><b className="wide block text-[27px] web:text-[40px] leading-[.95]">{x.v}</b><span className="label block mt-0.5 text-[15px] web:text-[17px] leading-[1.2] font-medium">{x.l}</span></div>)}</div>}
      </>
    )}>
      <ol className="list-none flex flex-col gap-2">
        {r.shots.map(s => (
          <li key={s.id} className="bg-white min-h-[70px] web:min-h-[84px] flex items-center">
            <b className="head self-stretch w-[86px] web:w-[120px] shrink-0 flex items-center justify-center text-white text-[16px] web:text-[21px]" style={{ background: s.scored === null ? '#46505C' : s.scored ? '#0A7A3D' : '#C2122B' }}>{s.scored === null ? 'Not Needed' : s.scored ? 'Scored' : 'Missed'}</b>
            <span className="flex-1 min-w-0 px-3.5 web:px-5 py-2"><b className="head block text-[17px] web:text-[21px] leading-[1.15]">{s.name}</b><span className="block mt-0.5 text-[15px] web:text-[17px] leading-[1.3] font-medium">{s.line}</span></span>
            <Took n={s.view} />
          </li>
        ))}
        {r.sat && <li className="bg-white min-h-[70px] flex items-center"><span className="flex-1 min-w-0 px-3.5 web:px-5 py-3 text-[16px] web:text-[18px] leading-[1.35] font-semibold">{r.sat.name} sat and watched. He wanted one of those.</span><Took n={r.sat.view} /></li>}
      </ol>
      <Go onClick={onGo} className="mt-4 web:mt-7">{go}</Go>
    </Frame>
  );
}
