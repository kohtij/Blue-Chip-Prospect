// THE MOMENTS OF THE SEASON: the smaller things that happened along the way,
// behind one press on both season reviews, in the order they happened.
import { formatMoney } from '../utils/gameHelpers';
import { ratingOf } from './look';
import { perkRow } from './perks';
import { eventTitle, say, signed, titled } from './words';

/** Everything one moment paid out: [{ text, bad }]. */
function paid({ effect, perks, flaws }, goalie) {
  const out = [];
  const add = (v, label) => { const n = Number(v); if (n) out.push({ text: `${signed(n)} ${label}`, bad: n < 0 }); };
  add(effect?.ovr, 'OVR');
  add(effect?.fanStatus, 'fans');
  if (Number(effect?.money)) out.push({ text: `${effect.money > 0 ? '+' : '-'}${formatMoney(Math.abs(effect.money))}`, bad: effect.money < 0 });
  ['shooting', 'skating', 'physicality', 'hockeyIQ', 'stamina'].forEach(k => add(effect?.[k], ratingOf(k)?.name(goalie) || k));
  add(effect?.rel?.coach, 'with your coach'); add(effect?.rel?.teammates, 'with your teammates'); add(effect?.rel?.media, 'with the media');
  const named = (list, bad) => (list || []).forEach(pk => { const [name, eff] = perkRow(pk); if (name) out.push({ text: `${titled(name)}${eff ? ` ${eff}` : ''}`, bad }); });
  named(perks, false); named(flaws, true);
  return out;
}

export default function Moments({ list, goalie, id }) {
  return (
    <section id={id} aria-label="Moments from the year" className="bleed bg-ice">
      <ul className="max-w-[1280px] mx-auto web:px-10 web:py-7 grid gap-[3px] web:gap-2.5 web:grid-cols-2 list-none">
        {list.map((ev, i) => (
          <li key={i} className="bg-white px-4 py-3.5 web:px-6 web:py-5 web:last:odd:col-span-2">
            <h3 className="head text-[18px] web:text-[20px] leading-[1.15]">{eventTitle(ev.title || 'In the News')}</h3>
            {ev.stakes && <p className="label mt-0.5 text-[15px] leading-[1.3]">{say(ev.stakes)}</p>}
            {ev.setup && <p className="mt-1.5 text-[15px] web:text-[16px] leading-[1.4] label">{say(ev.setup)}</p>}
            <p className="mt-1.5 text-[16px] web:text-[17px] leading-[1.42] font-medium">{say(ev.feedback)}</p>
            <Paid items={paid(ev, goalie)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

const Paid = ({ items }) => items.length > 0 && (
  <p className="mt-2.5 flex flex-wrap gap-1.5">{items.map((p, i) => <b key={i} className={`px-2.5 py-1 text-[15px] leading-[1.2] text-white ${p.bad ? 'bg-bad' : 'bg-good'}`}>{p.text}</b>)}</p>
);
