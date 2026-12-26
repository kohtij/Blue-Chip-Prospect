// THE LAST CALL OF THE PRESEASON: a power play and a penalty kill, each drawn
// on the ice with what it should give this roster.
import box from '../art/units/box.svg?raw';
import diamond from '../art/units/diamond.svg?raw';
import netfront from '../art/units/netfront.svg?raw';
import overload from '../art/units/overload.svg?raw';
import pressure from '../art/units/pressure.svg?raw';
import umbrella from '../art/units/umbrella.svg?raw';
import { Art, Tag } from '../home/kit';
import { say } from '../home/words';

const DRAWN = { umbrella, overload, netfront, pressure, box, diamond };

/** pp and pk are the setups with their expected pct, us is the club's colour, and card(key, id) is what a card needs to be picked. */
export default function SpecialTeams({ pp, pk, card, us }) {
  return [['pp', 'Power Play', pp, 20], ['pk', 'Penalty Kill', pk, 80]].map(([key, name, list, average], n) => {
    const best = Math.max(...list.map(x => x.pct));
    return (
      <section key={key} className={n ? 'mt-5 web:mt-[26px]' : ''}>
        <h2 className="flex flex-wrap items-baseline gap-x-3.5 mb-2 web:mb-2.5"><span className="head text-[21px] web:text-[26px] leading-[1.1]">{name}</span><span className="text-[15px] web:text-[17px] font-semibold">{average}% is about average</span></h2>
        <div className="flex flex-col web:flex-row gap-2 web:gap-3">
          {list.map(x => {
            const { picked, play, onPick } = card(key, x.id);
            return (
              <button key={x.id} type="button" aria-pressed={picked} data-play={play ? '' : undefined} onClick={onPick} className="press flex-1 min-w-0 flex flex-col web:min-h-[212px]">
                <span className="w-full flex"><Art svg={DRAWN[x.id]} className="w-[124px] web:w-[168px] shrink-0 self-start bg-[#F5F9FC]" style={{ '--us': us }} />
                  <span className="flex-1 min-w-0 pl-3.5 pr-3 pt-3 web:pt-4 web:pl-[18px]"><span className="head block text-[18px] web:text-[21px] leading-[1.05]">{x.name}</span>
                    <span className="mt-1.5 web:mt-[9px] flex flex-wrap web:block items-center gap-x-2.5 gap-y-1"><b className="wide block text-[26px] web:text-[32px] leading-none">{x.pct}%</b>{x.pct === best && <span className="web:block web:mt-2"><Tag>Best Fit</Tag></span>}</span></span>
                </span>
                <span className="px-4 py-3 web:px-[18px] web:pt-3.5 web:pb-4 text-[16px] leading-[1.38] font-medium">{say(x.line)}</span>
              </button>
            );
          })}
        </div>
      </section>
    );
  });
}
