import { useRef, useState } from 'react';
import { useDialog } from '../utils/a11y';
import { shopItems } from '../data/economy';
import { formatMoney } from '../utils/gameHelpers';
import {
  availability, DRAFT_COVER, familyBudget, feeOf, hasStaff, isPro, SUMMER_GROUPS, yearlyBill
} from '../utils/staff';
import { clubsForSale, clubValue, PLANS, STAKE } from '../utils/juniorClub';
import { getFullTeamName } from '../utils/appHelpers';
import TeamLogo from './TeamLogo';
import LeagueLogo from './LeagueLogo';
import { COACH_STAFF, staffBill, staffFee } from '../coach/extras';

// The store.
//
// Three shelves. Staff are people on his own payroll, paid each summer for the
// season ahead. Cover is the one-off summer at a prep gym and the disability
// policy. Ownership is a majority stake in a junior club. What a row costs is
// always on the row, and so is why he can't take it yet.

const SHELVES = [
  { id: 'staff', label: 'Staff', blurb: 'People on your own payroll. Each one is paid every summer for the season ahead.' },
  { id: 'cover', label: 'Cover', blurb: 'Getting ready for the draft, and insuring what you earn.' },
  { id: 'own', label: 'Ownership', blurb: 'A majority stake in a junior club. Its seasons go on without you, and you take the profit or cover the loss.' }
];

// A coach's store: his own assistants, and the same junior club stake.
const COACH_SHELVES = [
  { id: 'coachstaff', label: 'Staff', blurb: 'Assistants on your own payroll. Each one is paid out of your salary at the end of the season.' },
  SHELVES[2]
];

const ROW = 'w-full text-left p-3.5 rounded-xl border';
const BTN = 'shrink-0 px-3 py-1.5 rounded-lg text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors';

export default function Store({ player, shop, onClose }) {
  const coach = player.coach;
  const shelves = coach ? COACH_SHELVES : SHELVES;
  const [shelf, setShelf] = useState(shelves[0].id);
  // A stake is a lot of money, so buying or selling one takes a second press.
  const [confirm, setConfirm] = useState(null);
  const bank = player.stats?.earnings || 0;
  const salary = coach?.job?.salary || 0;
  const bill = coach ? staffBill(coach.staff, salary) : yearlyBill(player);
  const family = coach ? 0 : familyBudget(player);
  const panelRef = useRef(null);
  useDialog(panelRef, onClose);

  // What the row costs, in words.
  const priceOf = (item) => {
    if (item.share) return isPro(player) ? `${formatMoney(feeOf(player, item))} a year` : `${Math.round(item.share * 100)}% of your salary`;
    if (item.id === 'insurance') {
      return isPro(player) || player.cover?.kind === 'pro' ? `${formatMoney(feeOf(player, item))} a year` : `${formatMoney(Math.round(DRAFT_COVER * item.premium))} once`;
    }
    if (item.shelf === 'cover') return `${formatMoney(item.cost)} once`;
    return `${formatMoney(item.fee)} a year`;
  };
  const costNow = (item) => (item.id === 'insurance' && !isPro(player) ? Math.round(DRAFT_COVER * item.premium) : feeOf(player, item));

  const itemRow = (item) => {
    const hired = hasStaff(player, item.id) || (item.id === 'insurance' && player.cover) || (item.id === 'pre_draft' && player.preDraft);
    const { ok, why } = availability(player, item);
    const short = costNow(item) - bank;
    const live = hired || ok;
    const note = item.id === 'insurance' && player.cover
      ? `Covered for ${formatMoney(player.cover.amount)}`
      : item.id === 'pre_draft' && player.preDraft ? 'Booked for the summer' : null;
    return (
      <div key={item.id} className={`${ROW} ${hired ? 'border-[#22E748]/40 bg-[#22E748]/[0.07]' : live ? 'border-[rgba(255,255,255,0.1)] bg-[#101410]' : 'border-[rgba(255,255,255,0.05)] bg-[#0d100d]'}`}>
        <div className="flex items-start justify-between gap-3">
          <p className={`font-black text-sm sports-font uppercase tracking-wide leading-tight ${hired ? 'text-[#22E748]' : live ? 'text-white' : 'text-slate-500'}`}>{item.name}</p>
          <span className={`shrink-0 font-black number-font text-sm leading-tight text-right ${live ? 'text-slate-200' : 'text-slate-600'}`}>{priceOf(item)}</span>
        </div>
        <p className={`text-[11px] mt-1 leading-snug ${live ? 'text-slate-400' : 'text-slate-600'}`}>{item.desc}</p>
        <div className="flex items-end justify-between gap-3 mt-2">
          <p className={`text-[11px] font-bold leading-snug ${live ? 'text-slate-200' : 'text-slate-500'}`}>{item.effect}</p>
          {hired ? (
            note ? (
              item.id === 'insurance'
                ? <button type="button" onClick={() => shop.letGo(item.id)} className={`${BTN} text-slate-400 hover:text-white bg-[#151b15]`}>Cancel</button>
                : <span className="shrink-0 text-[11px] font-bold text-[#22E748]">{note}</span>
            ) : (
              <button type="button" onClick={() => shop.letGo(item.id)} className={`${BTN} text-slate-400 hover:text-white bg-[#151b15]`}>Let go</button>
            )
          ) : !ok ? (
            <span className="shrink-0 text-[11px] font-bold text-slate-500 text-right">{why}</span>
          ) : short > 0 ? (
            <span className="shrink-0 text-[11px] font-bold text-slate-500 text-right">{formatMoney(short)} short</span>
          ) : (
            <button type="button" onClick={() => shop.hire(item.id)} className={`${BTN} bg-[#22E748] text-black hover:bg-[#4dff6e]`}>
              {item.shelf === 'staff' ? 'Hire' : item.id === 'insurance' ? 'Take out' : 'Book'}
            </button>
          )}
        </div>
        {note && item.id === 'insurance' && <p className="text-[11px] font-bold text-[#22E748] mt-1.5">{note}</p>}
      </div>
    );
  };

  const coachRow = (st) => {
    const hired = (coach.staff || []).includes(st.id);
    const fee = staffFee(st.id, salary);
    const short = fee - bank;
    return (
      <div key={st.id} className={`${ROW} ${hired ? 'border-[#22E748]/40 bg-[#22E748]/[0.07]' : 'border-[rgba(255,255,255,0.1)] bg-[#101410]'}`}>
        <div className="flex items-start justify-between gap-3">
          <p className={`font-black text-sm sports-font uppercase tracking-wide leading-tight ${hired ? 'text-[#22E748]' : 'text-white'}`}>{st.name}</p>
          <span className="shrink-0 font-black number-font text-sm leading-tight text-right text-slate-200">{formatMoney(fee)} a year</span>
        </div>
        <p className="text-[11px] mt-1 leading-snug text-slate-400">{st.line}</p>
        <div className="flex items-end justify-between gap-3 mt-2">
          <p className="text-[11px] font-bold leading-snug text-slate-200">{st.effect}</p>
          {hired
            ? <button type="button" onClick={() => shop.coachLetGo(st.id)} className={`${BTN} text-slate-400 hover:text-white bg-[#151b15]`}>Let go</button>
            : !coach.job
              ? <span className="shrink-0 text-[11px] font-bold text-slate-500 text-right">Needs a job first</span>
              : short > 0
                ? <span className="shrink-0 text-[11px] font-bold text-slate-500 text-right">{formatMoney(short)} short</span>
                : <button type="button" onClick={() => shop.coachHire(st.id)} className={`${BTN} bg-[#22E748] text-black hover:bg-[#4dff6e]`}>Hire</button>}
        </div>
      </div>
    );
  };

  const ownership = () => {
    const c = player.club;
    if (c) {
      const stake = Math.round(clubValue(player, c.team, c.league) * STAKE / 100000) * 100000;
      const selling = confirm === 'sell';
      return (
        <div className={`${ROW} border-[#22E748]/40 bg-[#22E748]/[0.07]`}>
          <div className="flex items-center gap-3">
            <TeamLogo teamId={c.team} league={c.league} size="row" />
            <div className="min-w-0 flex-1">
              <p className="font-black text-sm sports-font uppercase tracking-wide leading-tight text-[#22E748]">{getFullTeamName(c.team, c.league)}</p>
              <p className="text-[11px] mt-1 text-slate-400">51% yours since {c.since}</p>
            </div>
            <LeagueLogo league={c.league} className="w-7 h-7" />
          </div>
          {/* Three figures, a label over each: what the stake is worth, the
              plan this season, and what it has made so far. */}
          <div className="grid grid-cols-3 gap-2 mt-3">
            {[
              ['Stake', formatMoney(stake), 'text-white'],
              ['This season', PLANS[c.plan]?.label, 'text-white'],
              ['So far', c.seasons ? `${c.profit < 0 ? '-' : '+'}${formatMoney(Math.abs(c.profit))}` : 'Nothing yet', c.seasons && c.profit < 0 ? 'text-[#f87171]' : 'text-white']
            ].map(([label, value, tone]) => (
              <div key={label} className="rounded-lg bg-[#0d110d] px-2.5 py-2">
                <p className="text-[10px] font-black uppercase tracking-wider text-slate-400">{label}</p>
                <p className={`mt-0.5 text-[13px] font-black leading-tight ${tone}`}>{value}</p>
              </div>
            ))}
          </div>
          {(c.titles > 0 || c.memCups > 0 || c.drafted > 0) && (
            <p className="text-[11px] mt-2 font-bold text-slate-300">
              {[c.titles && `${c.titles} ${c.league} ${c.titles === 1 ? 'title' : 'titles'}`, c.memCups && `${c.memCups} Memorial ${c.memCups === 1 ? 'Cup' : 'Cups'}`, c.drafted && `${c.drafted} drafted`].filter(Boolean).join(', ')}
            </p>
          )}
          <div className="flex items-center justify-between gap-3 mt-3">
            <p className="text-[11px] text-slate-400">You choose the plan each summer.</p>
            <button type="button" onClick={() => { if (selling) { shop.sellClub(); setConfirm(null); } else setConfirm('sell'); }}
              className={`${BTN} ${selling ? 'bg-[#22E748] text-black' : 'bg-[#151b15] text-slate-300 hover:text-white'}`}>
              {selling ? `Sell for ${formatMoney(stake)}` : 'Sell'}
            </button>
          </div>
        </div>
      );
    }
    return (
      <>
        <p className="text-[11px] text-slate-400 leading-snug px-0.5">These owners will sell you 51% this year. You can own one club at a time.</p>
        {clubsForSale(player).map(o => {
          const key = `${o.league}:${o.team}`;
          const short = o.price - bank;
          const buying = confirm === key;
          return (
            <div key={key} className={`${ROW} ${short > 0 ? 'border-[rgba(255,255,255,0.05)] bg-[#0d100d]' : 'border-[rgba(255,255,255,0.1)] bg-[#101410]'}`}>
              <div className="flex items-center gap-3">
                <TeamLogo teamId={o.team} league={o.league} size="row" />
                <p className={`min-w-0 flex-1 font-black text-sm sports-font uppercase tracking-wide leading-tight ${short > 0 ? 'text-slate-500' : 'text-white'}`}>{o.name}</p>
                <span className={`shrink-0 font-black number-font text-sm leading-tight ${short > 0 ? 'text-slate-600' : 'text-slate-200'}`}>{formatMoney(o.price)}</span>
              </div>
              <div className="flex items-center justify-between gap-3 mt-2">
                <p className="flex items-center gap-2 text-[11px] leading-snug text-slate-500"><LeagueLogo league={o.league} className="w-5 h-5" />{o.mine ? 'Your old club' : ''}</p>
                {short > 0 ? (
                  <span className="shrink-0 text-[11px] font-bold text-slate-500">{formatMoney(short)} short</span>
                ) : (
                  <button type="button" onClick={() => { if (buying) { shop.buyClub(o.team, o.league); setConfirm(null); } else setConfirm(key); }}
                    className={`${BTN} bg-[#22E748] text-black hover:bg-[#4dff6e]`}>
                    {buying ? `Pay ${formatMoney(o.price)}` : 'Buy'}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </>
    );
  };

  const shelfMeta = shelves.find(s => s.id === shelf);
  return (
    <div className="fixed inset-0 z-50 flex justify-start bg-black/50 p-3 sm:p-4 backdrop-blur-[2px]" onClick={onClose}>
      <div
        ref={panelRef} role="dialog" aria-modal="true" aria-labelledby="store-title"
        className="w-full max-w-md game-panel h-full flex flex-col border border-[rgba(255,255,255,0.1)] overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="px-5 pt-5 pb-4 bg-[#101410] shrink-0">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="store-title" className="text-xl font-black text-white sports-font tracking-wide uppercase leading-none">The Store</h2>
              <p className="text-[10px] text-slate-500 font-bold mt-1.5">Career earnings are what you spend here.</p>
            </div>
            <button
              type="button" onClick={onClose}
              className="text-slate-500 hover:text-white text-xl leading-none -mt-2 -mr-2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer"
              aria-label="Close the store"
            >
              ×
            </button>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-black number-font text-[#22E748] leading-none">{formatMoney(bank)}</span>
            <span className="text-[10px] font-black uppercase tracking-[0.18em] text-slate-500">in the bank</span>
          </div>
          {(bill > 0 || family > 0) && (
            <p className="text-[11px] text-slate-400 font-bold mt-2 leading-snug">
              {bill > 0 && <>Your payroll: {formatMoney(bill)} a year. </>}
              {family > 0 && <>Your family puts {formatMoney(family)} toward each summer while you're a prospect.</>}
            </p>
          )}
        </div>

        <div className="px-4 pt-3 shrink-0">
          <div className={`grid ${shelves.length === 2 ? 'grid-cols-2' : 'grid-cols-3'} gap-1 p-1 rounded-xl bg-[#0a0d0a] border border-[rgba(255,255,255,0.06)]`}>
            {shelves.map(s => (
              <button
                key={s.id} type="button" onClick={() => { setShelf(s.id); setConfirm(null); }} aria-pressed={shelf === s.id}
                className={`py-2 rounded-lg text-[10px] font-black uppercase tracking-[0.14em] transition-colors cursor-pointer ${
                  shelf === s.id ? 'bg-[#151b15] text-white shadow-inner' : 'text-slate-500 hover:text-slate-300'}`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <p className="text-[10px] text-slate-500 font-bold mt-2.5 px-0.5 leading-snug">{shelfMeta.blurb}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
          {/* The standing summer plan, changed here and kept from next summer. */}
          {shelf === 'staff' && !coach && isPro(player) && (
            <div className={`${ROW} border-[rgba(255,255,255,0.1)] bg-[#101410]`}>
              <p className="font-black text-sm sports-font uppercase tracking-wide leading-tight text-white">Your Summers</p>
              <p className="text-[11px] mt-1 leading-snug text-slate-400">How you train every summer, from next summer on.</p>
              <div className="grid grid-cols-3 gap-1.5 mt-2.5" role="radiogroup" aria-label="Your summers">
                {SUMMER_GROUPS.map(g => {
                  const on = (player.summerPlan ?? 0) === g.tier;
                  return (
                    <button key={g.tier} type="button" role="radio" aria-checked={on} onClick={() => shop.summerPlan(g.tier)}
                      className={`px-2 py-2 rounded-lg border text-left cursor-pointer transition-colors ${on ? 'border-[#22E748]/60 bg-[#22E748]/[0.08]' : 'border-[rgba(255,255,255,0.08)] hover:border-[#22E748]/40'}`}>
                      <span className={`block text-[11px] font-black uppercase tracking-wide ${on ? 'text-[#22E748]' : 'text-slate-200'}`}>{g.label}</span>
                      <span className="block text-[11px] font-bold text-slate-500 number-font">{g.cost ? `${formatMoney(g.cost)}` : 'Free'}</span>
                    </button>
                  );
                })}
              </div>
              {/* Two lines held for every option, so picking one doesn't move the rows below. */}
              <p className="text-[11px] font-bold leading-snug text-slate-200 mt-2 min-h-[2.75em]">{(SUMMER_GROUPS[player.summerPlan ?? 0] || SUMMER_GROUPS[0]).effect}</p>
            </div>
          )}
          {shelf === 'coachstaff' ? COACH_STAFF.map(coachRow) : shelf === 'own' ? ownership() : shopItems.filter(i => i.shelf === shelf && i.who !== (player.pos === 'G' ? 'skater' : 'goalie')).map(itemRow)}
        </div>

        <div className="p-4 bg-[#101410] shrink-0">
          <button
            type="button" onClick={onClose}
            className="w-full bg-[#151b15] hover:bg-[#1c241c] border border-[rgba(255,255,255,0.065)] text-white py-3 rounded-xl font-black sports-font uppercase tracking-[0.16em] text-xs transition-colors cursor-pointer"
          >
            Back to the rink
          </button>
        </div>
      </div>
    </div>
  );
}
