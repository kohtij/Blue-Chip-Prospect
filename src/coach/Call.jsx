// A CALL AND HOW IT WENT: the story on the left in the club's colours, and on
// the right what he can do about it, with what each one gives and takes under
// it. A gamble shows both ways it can go. Once he's picked, the right side
// says what came of it, so the call and its outcome read together.
import { Choices, Gains, Go, Page, Risky, Split, Steps, Story } from '../home/kit';
import { say, titled } from '../home/words';
import { boxes } from './boxes';

const RED = '#C2122B', GREEN = '#0A7A3D';

/** One side of a call's boxes: what it does, under If It Works or If It Fails for a gamble. */
const Side = ({ lead, items, bg }) => {
  // A gamble that fails can still have some good in it, in its own colour.
  const other = lead ? items.filter(o => !!o.bad !== (bg === RED)) : [];
  if (other.length && other.length < items.length) return <span className="flex-1 min-w-0 flex flex-col"><Side lead={lead} items={items.filter(o => !other.includes(o))} bg={bg} /><Side items={other} bg={bg === RED ? GREEN : RED} /></span>;
  return (
    <span className="flex-1 min-w-0 flex flex-col justify-center text-white px-4 py-2.5 web:px-[22px] web:pt-[13px] web:pb-[15px]" style={{ background: bg }}>
    {lead && <span className="block mb-1 text-[15px] web:text-[16px] leading-[1.2] font-bold">{lead}</span>}
    <span className="flex flex-wrap gap-x-7 gap-y-1.5">
      {items.map((o, i) => <span key={i} className="flex max-web:flex-wrap items-baseline gap-x-2">{o.v && <b className={`wide leading-none whitespace-nowrap ${items.length > 2 ? 'text-[20px] web:text-[25px]' : 'text-[24px] web:text-[34px]'}`}>{o.v}</b>}<span className="text-[15px] web:text-[17px] leading-[1.15] font-medium opacity-90">{o.l}</span></span>)}
    </span>
  </span>
  );
};

/** option: { label, line, chance, risky, works, fails }. chance is 0 to 1, shown as a number when exact. */
function Option({ o, onPick }) {
  const works = boxes(o.works), fails = o.risky ? boxes(o.fails) : [];
  const sides = o.risky ? [works.length && { lead: 'If It Works', items: works, bg: GREEN }, fails.length && { lead: 'If It Fails', items: fails, bg: RED }]
    : [works.some(x => !x.bad) && { items: works.filter(x => !x.bad), bg: GREEN }, works.some(x => x.bad) && { items: works.filter(x => x.bad), bg: RED }];
  return (
    <button type="button" data-choice data-play onClick={onPick} className="press block w-full">
      <span className={`flex items-center justify-between gap-3 px-4 web:px-[26px] ${sides.some(Boolean) ? 'py-4 web:pt-6 web:pb-[22px]' : 'py-5 web:py-9'}`}>
        <span className="min-w-0">
          {o.risky && o.exact == null && <Risky chance={o.chance} />}
          <span className="head block text-[20px] web:text-[28px] leading-[1.1]">{say(titled(o.label))}</span>
          {o.line && <span className="block mt-1 text-[15px] web:text-[17px] leading-[1.3] font-semibold">{say(o.line)}</span>}
        </span>
        {o.exact != null && <span className="shrink-0 text-right"><b className="wide block text-[30px] web:text-[46px] leading-[.9]">{Math.round(o.exact * 100)}%</b><span className="text-[14px] font-medium opacity-80">to work</span></span>}
      </span>
      {sides.some(Boolean) && <span className="flex">{sides.filter(Boolean).map(x => <Side key={x.bg} {...x} />)}</span>}
    </button>
  );
}

/** The answers alone, for a page with its own story beside them. */
export const Options = ({ options, onPick }) => <Choices>{options.map((o, i) => <Option key={i} o={o} onPick={() => onPick(o, i)} />)}</Choices>;

/** What came of it: success is true, false, or null for a call with no gamble in it. */
export function Came({ label, result, success, chips, go, onGo }) {
  const word = success === true ? 'It Worked' : success === false ? 'It Didn’t Work' : null;
  const gains = boxes(chips);
  return (
    <div aria-live="polite">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        {word && <b className="px-[9px] pt-1 pb-[5px] text-white text-[15px] web:text-[16px] leading-[1.1] font-extrabold" style={{ background: success ? GREEN : RED }}>{word}</b>}
        <b className="head text-[18px] web:text-[21px] leading-[1.2]">{say(titled(label))}</b>
      </p>
      <p className="mt-3 web:mt-5 text-[19px] web:text-[27px] leading-[1.36] font-bold">{say(result)}</p>
      {gains.length > 0 && <Gains items={gains} className="mt-4 web:mt-7" />}
      <Go onClick={onGo} className="mt-4 web:mt-8">{go}</Go>
    </div>
  );
}

const sizeOf = (t) => { const long = Math.max(...t.split(' ').map(w => w.length)); return long > 11 ? 46 : t.length > 26 ? 50 : t.length > 15 || long > 9 ? 58 : 76; };

/** The page of a call. Give it options and onPick, or children for the right side. */
export function CallPage({ look, team, league, vs, big = true, steps, at, title, text, before, after, options, onPick, children, width }) {
  return (
    <Page>
      {steps && <Steps steps={steps} at={at} look={look} />}
      <Split look={look} width={width} storyClass={big && !vs ? 'web:overflow-hidden' : ''} className="web:flex web:flex-col web:justify-center" story={(
        <Story look={look} team={team} league={league} vs={vs} big={big && !vs} title={title} size={sizeOf(title)} before={before} after={after}>{text}</Story>
      )}>
        {children || <Options options={options} onPick={onPick} />}
      </Split>
    </Page>
  );
}
