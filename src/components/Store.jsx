// THE SHOP.
//
// Staff are people on his own payroll, paid each summer for the season ahead.
// Cover is the one-off summer at a prep gym and the disability policy.
// Ownership is a majority stake in a junior club, and Legacy is what only
// years at the top can pay for. What a thing costs is always on it, and so is
// why he can't take it yet.
import { useState } from 'react';
import { COACH_STAFF, staffBill, staffFee } from '../coach/extras';
import { shopItems } from '../data/economy';
import { Crest, Go, Page, Title } from '../home/kit';
import { ground } from '../home/look';
import { say, titled } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { formatMoney } from '../utils/gameHelpers';
import { clubsForSale, clubValue, PLANS, STAKE } from '../utils/juniorClub';
import { LEGACY_BUYS, owns } from '../utils/legacyBuys';
import { leagueLabel } from '../utils/peers';
import { availability, DRAFT_COVER, familyBudget, feeOf, hasStaff, isPro, SUMMER_GROUPS, yearlyBill } from '../utils/staff';

const SHELVES = [
  { id: 'staff', label: 'Staff', blurb: 'People on your own payroll. Each one is paid every summer for the season ahead.' },
  { id: 'cover', label: 'Cover', blurb: 'Getting ready for the draft, and insuring what you earn.' },
  { id: 'own', label: 'Ownership', blurb: 'A majority stake in a junior club. Its seasons go on without you, and you take the profit or cover the loss.' },
  { id: 'legacy', label: 'Legacy', blurb: 'What only years at the top can pay for. Each one is yours for good, and it changes the rest of your career.' }
];
// A coach's shop: his own assistants, and the same junior club stake.
const COACH_SHELVES = [
  { id: 'coachstaff', label: 'Staff', blurb: 'Assistants on your own payroll. Each one is paid out of your salary at the end of the season.' },
  SHELVES[2], SHELVES[3]
];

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
  const club = coach ? { team: coach.job?.team || coach.team || player.team, league: coach.job?.league || coach.league || player.league } : { team: player.team, league: player.league };
  const look = clubLook(club.team, club.league);

  /** One thing on the shelf. button is [label, press], and why stands in its place when there's nothing to press. */
  const item = ({ key, name, price, desc, effect, mine, button, why, crest, children }) => (
    <li key={key} className={`px-4 py-3.5 web:px-[22px] web:py-5 flex flex-col ${mine ? '' : 'bg-white'}`} style={mine ? ground(look) : undefined}>
      <div className="flex items-start justify-between gap-3">
        {crest && <Crest {...crest} on={mine ? look : 'light'} className="w-12 h-11 -my-1" />}
        <h3 className="head flex-1 min-w-0 text-[18px] web:text-[21px] leading-[1.12]">{say(name)}</h3>
        {price && <b className="head shrink-0 text-[17px] web:text-[20px] leading-[1.12]">{price}</b>}
      </div>
      {desc && <p className="mt-1.5 text-[15px] web:text-[16px] leading-[1.4] font-medium">{say(desc)}</p>}
      {children}
      <div className="mt-auto pt-3 flex items-end justify-between gap-4">
        <p className="text-[15px] web:text-[16px] leading-[1.3] font-bold text-balance">{say(effect)}</p>
        {button ? (
          <button type="button" onClick={button[1]} className={`press min-h-12 px-[18px] !text-center text-[16px] web:text-[17px] font-bold whitespace-nowrap shrink-0 ${mine ? '!bg-white !text-ink hover:!bg-picked' : ''}`}>{button[0]}</button>
        ) : why && <span className="max-w-[55%] shrink-0 text-right text-[15px] web:text-[16px] leading-[1.3] font-bold text-[#4A5560]" style={mine ? { color: 'inherit' } : undefined}>{say(why)}</span>}
      </div>
    </li>
  );
  const shortOf = (cost) => (cost > bank ? `${formatMoney(cost - bank)} short` : null);

  // What it costs, in words.
  const priceOf = (it) => {
    if (it.share) return isPro(player) ? `${formatMoney(feeOf(player, it))}/year` : `${Math.round(it.share * 100)}% of your salary`;
    if (it.id === 'insurance') return isPro(player) || player.cover?.kind === 'pro' ? `${formatMoney(feeOf(player, it))}/year` : `${formatMoney(Math.round(DRAFT_COVER * it.premium))} once`;
    return it.shelf === 'cover' ? `${formatMoney(it.cost)} once` : `${formatMoney(it.fee)}/year`;
  };
  const costNow = (it) => (it.id === 'insurance' && !isPro(player) ? Math.round(DRAFT_COVER * it.premium) : feeOf(player, it));
  const staffRow = (it) => {
    const mine = !!(hasStaff(player, it.id) || (it.id === 'insurance' && player.cover) || (it.id === 'pre_draft' && player.preDraft));
    const { ok, why } = availability(player, it);
    const booked = it.id === 'pre_draft' && player.preDraft;
    const no = !mine && (ok ? shortOf(costNow(it)) : why);
    return item({
      key: it.id, name: it.name, price: priceOf(it), desc: it.desc, mine,
      effect: it.id === 'insurance' && player.cover ? `Covered for ${formatMoney(player.cover.amount)}` : it.effect,
      why: booked ? 'Booked for the summer' : no,
      button: mine ? !booked && [it.id === 'insurance' ? 'Cancel' : 'Let Go', () => shop.letGo(it.id)]
        : !no && [it.shelf === 'staff' ? 'Hire' : it.id === 'insurance' ? 'Take It Out' : 'Book', () => shop.hire(it.id)]
    });
  };
  const coachRow = (st) => {
    const mine = (coach.staff || []).includes(st.id);
    const fee = staffFee(st.id, salary);
    const no = !mine && (!coach.job ? 'Needs a job first' : shortOf(fee));
    return item({
      key: st.id, name: st.name, price: `${formatMoney(fee)}/year`, desc: st.line, effect: st.effect, mine, why: no,
      button: mine ? ['Let Go', () => shop.coachLetGo(st.id)] : !no && ['Hire', () => shop.coachHire(st.id)]
    });
  };
  // A once-in-a-career buy, two presses to pay for it.
  const legacyRow = (b) => {
    const mine = owns(player, b.id);
    const no = mine ? `Yours since ${player.built[b.id]}` : shortOf(b.cost);
    return item({
      key: b.id, name: b.name, price: formatMoney(b.cost), desc: b.desc, effect: coach ? b.coachEffect : b.effect, mine, why: no,
      button: !no && (confirm === b.id ? [`Pay ${formatMoney(b.cost)}`, () => { shop.build(b.id); setConfirm(null); }] : ['Build', () => setConfirm(b.id)])
    });
  };
  const ownership = () => {
    const c = player.club;
    if (!c) return clubsForSale(player).map(o => {
      const key = `${o.league}:${o.team}`;
      const no = shortOf(o.price);
      return item({
        key, name: o.name, crest: { team: o.team, league: o.league }, price: formatMoney(o.price), effect: o.mine ? `${leagueLabel(o.league)}, your old club` : leagueLabel(o.league), why: no,
        button: !no && (confirm === key ? [`Pay ${formatMoney(o.price)}`, () => { shop.buyClub(o.team, o.league); setConfirm(null); }] : ['Buy', () => setConfirm(key)])
      });
    });
    const stake = Math.round(clubValue(player, c.team, c.league) * STAKE / 100000) * 100000;
    const won = [c.titles && `${c.titles} ${leagueLabel(c.league)} ${c.titles === 1 ? 'title' : 'titles'}`, c.memCups && `${c.memCups} Memorial ${c.memCups === 1 ? 'Cup' : 'Cups'}`, c.drafted && `${c.drafted} drafted`].filter(Boolean).join(', ');
    return item({
      key: 'mine', name: getFullTeamName(c.team, c.league), crest: { team: c.team, league: c.league }, mine: true, desc: `51% yours since ${c.since}. You choose the plan each summer.`, effect: won,
      button: confirm === 'sell' ? [`Sell for ${formatMoney(stake)}`, () => { shop.sellClub(); setConfirm(null); }] : ['Sell', () => setConfirm('sell')],
      children: (
        <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
          {[['Your Stake', formatMoney(stake)], ['This Season', PLANS[c.plan]?.label], ['So Far', c.seasons ? `${c.profit < 0 ? '-' : '+'}${formatMoney(Math.abs(c.profit))}` : 'Nothing yet']].map(([l, v]) => (
            <div key={l} className="flex flex-col-reverse"><dt className="label text-[14px] web:text-[15px]">{l}</dt><dd className="head text-[19px] web:text-[22px] leading-[1.1]">{v}</dd></div>
          ))}
        </dl>
      )
    });
  };
  const rows = shelf === 'coachstaff' ? COACH_STAFF.map(coachRow) : shelf === 'own' ? ownership() : shelf === 'legacy' ? LEGACY_BUYS.map(legacyRow)
    : shopItems.filter(i => i.shelf === shelf && i.who !== (player.pos === 'G' ? 'skater' : 'goalie')).map(staffRow);

  const back = (className, light) => <Go onClick={onClose} light={light} className={className}>{coach ? 'Back to the Bench' : 'Back to the Rink'}</Go>;
  return (
    <Page data-nosnippet>
      <div className="web:flex web:max-w-[1280px] web:mx-auto web:min-h-svh">
        <section className="bleed-left web:w-[380px] web:shrink-0 px-4 py-5 web:px-10 web:py-10" style={ground(look)}>
          {club.team && <Crest {...club} on={look} className="max-web:hidden w-[140px] h-[124px] mb-7" />}
          <div className="flex items-start justify-between gap-3"><Title size={46}>The Shop</Title>{club.team && <Crest {...club} on={look} className="web:hidden w-[70px] h-[60px]" />}</div>
          <div className="mt-3 web:mt-6 flex web:flex-col justify-between items-end web:items-start gap-3">
            <p><b className="wide block text-[40px] web:text-[58px] leading-[.95]">{formatMoney(bank)}</b><span className="label text-[15px] web:text-[18px]">in the bank</span></p>
            {bill > 0 && <p className="text-right web:text-left"><b className="head text-[19px] web:text-[23px]">{formatMoney(bill)}</b><span className="label block web:inline web:ml-2 text-[15px] web:text-[18px]">payroll/year</span></p>}
          </div>
          {family > 0 && <p className="mt-3 text-[15px] web:text-[17px] leading-[1.35] font-medium">Your family puts {formatMoney(family)} toward each summer while you’re a prospect.</p>}
          <div role="group" aria-label="What to buy" className="mt-4 web:mt-7 flex web:flex-col gap-1.5">
            {shelves.map(s => (
              <button key={s.id} type="button" onClick={() => { setShelf(s.id); setConfirm(null); }} aria-pressed={shelf === s.id}
                      className="press head flex-auto min-w-0 min-h-12 web:min-h-16 px-1.5 min-[360px]:px-2 web:px-[22px] max-web:!text-center text-[15px] web:text-[19px]">{s.label}</button>
            ))}
          </div>
          {back('max-web:hidden mt-8 !min-h-[84px] web:!text-[21px] !pl-7', true)}
        </section>
        <section className="flex-1 min-w-0 px-4 py-4 web:px-10 web:py-10">
          <p className="text-[16px] web:text-[19px] leading-[1.4] font-medium">{shelves.find(s => s.id === shelf).blurb}{shelf === 'own' && !player.club ? ' These owners will sell you 51% this year, and you can own one club at a time.' : ''}</p>
          {/* The standing summer plan, changed here and kept from next summer. */}
          {shelf === 'staff' && !coach && isPro(player) && (
            <div className="mt-3 web:mt-5 bg-pale px-4 py-3.5 web:px-[22px] web:py-5">
              <h3 className="head text-[18px] web:text-[21px] leading-[1.12]">Your Summers</h3>
              {owns(player, 'centre') ? <p className="mt-1.5 text-[15px] web:text-[16px] leading-[1.4] font-medium">At your own training centre, the same as an elite group, every summer and for nothing.</p> : (
                <>
                  <p className="mt-1 text-[15px] web:text-[16px] leading-[1.4] font-medium">How you train every summer, from next summer on.</p>
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5" role="group" aria-label="Your summers">
                    {SUMMER_GROUPS.map(g => (
                      <button key={g.tier} type="button" aria-pressed={(player.summerPlan ?? 0) === g.tier} onClick={() => shop.summerPlan(g.tier)} className="press min-h-[60px] px-3 web:px-4 py-2 max-web:!text-center">
                        <span className="head block text-[15px] web:text-[18px] leading-[1.15]">{titled(g.label)}</span><span className="block text-[15px] font-semibold">{g.cost ? formatMoney(g.cost) : 'Free'}</span>
                      </button>
                    ))}
                  </div>
                  {/* Two lines held for every option, so picking one doesn't move the rows below. */}
                  <p className="mt-2.5 min-h-[42px] web:min-h-[22px] text-[15px] web:text-[16px] leading-[1.35] font-bold">{say((SUMMER_GROUPS[player.summerPlan ?? 0] || SUMMER_GROUPS[0]).effect)}</p>
                </>
              )}
            </div>
          )}
          <ul className="mt-3 list-none p-0 grid web:grid-cols-2 gap-2 web:gap-3">{rows}</ul>
          {back('web:hidden mt-4')}
        </section>
      </div>
    </Page>
  );
}
