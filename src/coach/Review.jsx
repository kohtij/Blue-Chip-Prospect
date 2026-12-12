// THE SEASON REVIEW, LAID OUT AS THE PLAYER CAREER'S SEASON RECAP
// (screens/RecapScreen): the season's label with the league's logo, a
// headline for the kind of year it was and a line under it, the year in four
// tiles, then one row per thing that happened, each with its own coloured
// rule and label, and the big button at the bottom.
import LeagueLogo from '../components/LeagueLogo';
import { getFullTeamName } from '../utils/appHelpers';
import { formatMoney, ordinal } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { TITLE_MD } from '../utils/ui';
import { ATTRS, CAMP_CARDS } from './data';
import { PLANS } from '../utils/juniorClub';
import { FEDERATION, TOURNEY } from './extras';

const byId = (list, id) => list.find(x => x.id === id);
const sign = (n) => `${n > 0 ? '+' : ''}${n}`;

// The recap's row: one heading style, one left border.
function RecapRow({ accent, label, tint = false, children }) {
  return (
    <li className={`border-l-4 pl-4 pr-3 py-2.5 rounded-r-lg ${tint ? 'bg-white/[0.03]' : ''}`} style={{ borderLeftColor: accent }}>
      {label && <strong className="block text-[10px] font-black tracking-widest uppercase mb-1.5 leading-none" style={{ color: accent }}>{label}</strong>}
      {children}
    </li>
  );
}

// One small coloured tag, as the player recap draws them. Red for a loss.
function Tag({ text, color }) {
  return (
    <span className="text-[10px] sm:text-xs px-2 py-1 rounded font-black tracking-widest uppercase border leading-none whitespace-nowrap number-font"
          style={{ color, borderColor: `${color}55`, backgroundColor: `${color}1a` }}>{text}</span>
  );
}
const barTag = (n, unit, color) => <Tag text={`${sign(n)} ${unit}`} color={n < 0 ? '#ef4444' : color} />;

// A gain as a small coloured tag, in its attribute's colour.
function Gains({ gains }) {
  const list = ATTRS.filter(a => gains?.[a.id]);
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {list.map(a => <Tag key={a.id} text={`+${gains[a.id]} ${a.code}`} color={a.color} />)}
    </span>
  );
}

/** The headline and the owner's line under it, for the kind of year it was. */
function verdictOf(r) {
  if (r.firedMidSeason) return ['Fired', 'Clear out your office by the morning.'];
  if (r.champion) return ['Champions', 'Bring the trophy up to my office. I want a picture with it.'];
  if (r.fired) return ['Let Go', "I'm sorry. I need someone else behind that bench."];
  if (r.delta >= 3) return ['Beat the Target', "I didn't think this team could do that. You did."];
  if (r.delta > 0) return ['Ahead of the Target', 'Better than I asked for. Do it again.'];
  if (r.delta === 0) return ['Right on Target', 'You did what I asked, and no more than that.'];
  if (r.delta >= -2) return ['Just Short', 'Close. Close is not what I pay for.'];
  return ['Well Short', 'That was not the season we talked about in the summer.'];
}

export default function Review({ coach, yearLabel, outgrown, onNext, onOffers, owned = null, bank = 0, onClubPlan, onClubSell, onIntl = () => {} }) {
  const r = coach.review;
  const club = getFullTeamName(r.team, r.league);
  const contractUp = coach.job.years <= 0;
  const [headline, line] = verdictOf(r);
  const asked = `the ${ordinal(r.target)} the owner asked for`;
  const finish = r.delta >= 3 ? `well ahead of ${asked}` : r.delta > 0 ? `ahead of ${asked}`
    : r.delta === 0 ? "right on the owner's target" : r.delta >= -2 ? `just short of ${asked}` : `well short of ${asked}`;
  const ovrGain = r.ovrSeason ?? r.ovrGain;
  const tiles = [
    ['Finish', `${ordinal(r.place)}`, `of ${r.size}`],
    ['Record', r.w != null ? [[r.w, 'W'], [r.l, 'L'], [r.otl, 'OTL']] : '--'],
    ['Target', ordinal(r.target)],
    ['Coach OVR', coach.ovr, ovrGain > 0 ? sign(ovrGain) : null]
  ];
  const camp = byId(CAMP_CARDS, r.camp);
  const gainRows = [
    ...(camp ? [{ why: `Summer camp: ${camp.name}`, gains: camp.boost }] : []),
    ...(Object.values(r.mgGains || {}).some(Boolean) ? [{ why: 'Minigames won', gains: r.mgGains }] : []),
    ...(r.attrGains || [])
  ];
  const playoffs = r.champion ? { accent: '#F59E0B', text: `Champions. You won the ${r.finalRound}.`, tint: true }
    : r.madePlayoffs ? { accent: '#ef4444', text: `Out in the ${r.outIn}.` }
      : r.firedMidSeason ? null : { accent: '#64748b', text: 'No playoffs this year.' };

  return (
    <section className="game-panel p-6 sm:p-10">
      <div className="flex items-center pb-4 mb-6">
        <p className="text-slate-500 font-black uppercase tracking-[0.18em] text-[10px] sm:text-xs">{yearLabel(r.year)} · {club}</p>
        <span className="ml-auto pl-3 flex items-center"><LeagueLogo league={r.league} className="w-9 h-9 sm:w-10 sm:h-10" fallback={false} /></span>
      </div>

      <div className="w-full mb-8">
        <h2 className={`${TITLE_MD} text-left m-0 ${r.champion ? 'text-[#F59E0B]' : ''}`}>{headline}</h2>
        <p className="text-base sm:text-lg text-slate-400 font-sans italic text-left mt-2">"{line}" <span className="not-italic text-slate-500 text-sm">The owner</span></p>
      </div>

      {/* Label, value and the small line under it each sit on their own row
          of fixed height, so all four tiles line up. Beside the coach card, from lg to xl,
          they go two by two. The record is three
          numbers with W, L and OTL under them, which fits where 33-39-12 didn't. */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1.5 sm:gap-2 mb-6">
        {tiles.map(([label, value, small]) => {
          const figure = 'h-7 sm:h-9 flex items-center justify-center number-font font-black text-white leading-none tabular-nums whitespace-nowrap';
          const size = 'text-2xl sm:text-3xl';
          const under = 'mt-1 h-3.5 text-[10px] sm:text-xs font-black leading-none number-font';
          return (
            <div key={label} className="@container min-w-0 rounded-lg bg-[#0a0d0a] border border-[rgba(255,255,255,0.065)] px-2 py-2.5 sm:py-3 text-center flex flex-col items-center">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] text-slate-500 leading-none">{label}</p>
              {Array.isArray(value)
                ? (
                  // Sized off the tile's own width (cqw), so three numbers never
                  // outgrow it at any screen size, zoom or font; at full size
                  // they match the other tiles.
                  <div className="mt-2 flex justify-center gap-[8cqw]">
                    {value.map(([n, what]) => (
                      <div key={what} className="flex flex-col items-center">
                        <p className={`${figure} text-[length:min(1.5rem,17cqw)] sm:text-[length:min(1.875rem,17cqw)]`}>{n}</p>
                        <p className={`${under} text-slate-500`}>{what}</p>
                      </div>
                    ))}
                  </div>
                )
                : <>
                  <p className={`mt-2 ${figure} ${size}`}>{value}</p>
                  <p className={`${under} ${String(small).startsWith('+') ? 'text-[#22E748]' : 'text-slate-500'}`}>{small}</p>
                </>}
            </div>
          );
        })}
      </div>

      <ul className="space-y-3 sm:space-y-4 text-slate-300 text-sm sm:text-base font-sans text-left leading-relaxed">
        <RecapRow accent="#3b82f6" label="🎯 The owner's target">
          {r.firedMidSeason
            ? <p>You were let go in {ordinal(r.place)} place, with {r.gamesLeft} games left and the owner asking for {ordinal(r.target)}.</p>
            : <p>You finished {ordinal(r.place)} of {r.size}, {finish}.</p>}
          {r.ownerGain != null && r.ownerGain !== 0 && (
            <p className="mt-1.5">{barTag(r.ownerGain, 'OWNER', '#60a5fa')}</p>
          )}
        </RecapRow>

        {playoffs && (
          <RecapRow accent={playoffs.accent} tint={playoffs.tint} label={`${r.champion ? '🏆' : '🏒'} The Playoffs`}>
            <p className={playoffs.tint ? 'text-[#F59E0B] font-bold' : ''}>{playoffs.text}</p>
          </RecapRow>
        )}

        {r.special && (
          <RecapRow accent="#60a5fa" label="📊 Special teams">
            <p>
              Power play <span className={`font-black ${r.special.pp >= 22 ? 'text-[#22E748]' : r.special.pp <= 18 ? 'text-[#ef4444]' : 'text-white'}`}>{r.special.pp}%</span>,
              penalty kill <span className={`font-black ${r.special.pk >= 82 ? 'text-[#22E748]' : r.special.pk <= 78 ? 'text-[#ef4444]' : 'text-white'}`}>{r.special.pk}%</span>.
              <span className="text-slate-400"> A league's usual is about 20% and 80%.</span>
            </p>
          </RecapRow>
        )}

        {r.award && (
          <RecapRow accent="#F59E0B" label="🏅 Hardware" tint>
            <p className="text-white font-bold">{r.award === 'Coach of the Year' ? `${leagueLabel(r.league)} Coach of the Year` : r.award}</p>
            <p className="text-sm text-slate-400">
              {r.award === 'Coach of the Year'
                ? `Voted the best coach in the ${leagueLabel(r.league)} this season.`
                : `The ${leagueLabel(r.league)}'s award for the coach of the year, and this season it's yours.`}
            </p>
          </RecapRow>
        )}

        <RecapRow accent="#c084fc" label="📈 Your attributes">
          {gainRows.length > 0
            ? (
              <div className="flex flex-col gap-2">
                {gainRows.map(x => (
                  <p key={x.why} className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                    <span className="break-words text-slate-300">{x.why}</span>
                    <Gains gains={x.gains} />
                  </p>
                ))}
              </div>
            )
            : <p className="text-slate-400">Nothing this year. Hit the owner's target, or win minigames, to grow.</p>}
        </RecapRow>

        <RecapRow accent="#22E748" label="💰 Pay and standing">
          <p>Paid {formatMoney(r.salary)} for the season{r.staffCost ? `, and ${formatMoney(r.staffCost)} of it went to your staff` : ''}. Reputation now {coach.reputation}.</p>
          {!!r.repGain && <p className="mt-1.5">{barTag(r.repGain, 'REP', '#22E748')}</p>}
        </RecapRow>

        {r.news?.length > 0 && (
          <RecapRow accent="#64748b" label="📰 Around the league">
            <div className="flex flex-col gap-1">{r.news.map(n => <p key={n}>{n}</p>)}</div>
          </RecapRow>
        )}

        {r.club && (
          // The junior club he owns: how its season went, what it made, and
          // how to run it next season, as in a player's summer.
          <RecapRow accent="#c084fc" label="🏟️ Your junior club">
            <p>
              {r.club.finish ? `${r.club.name} finished ${ordinal(r.club.finish)} of ${r.club.size}` : `${r.club.name} finished their season`}
              {r.club.memCup ? ', won the league and then the Memorial Cup' : r.club.champion ? ' and won the league' : ''}.
              {r.club.drafted ? ` ${r.club.drafted === 1 ? 'One of your players was' : `${r.club.drafted} of your players were`} picked in the NHL draft.` : ''}
              {' '}{r.club.pnl >= 0 ? `The season made ${formatMoney(r.club.pnl)}.` : `The season lost ${formatMoney(-r.club.pnl)}.`} Your stake is worth about {formatMoney(r.club.value)}.
            </p>
            {owned && !r.clubPlan && (
              <div className="mt-3 flex flex-wrap gap-2">
                {Object.entries(PLANS).map(([key, plan]) => (
                  <button key={key} type="button" disabled={bank < plan.cost} onClick={() => onClubPlan(key)}
                          className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed text-left">
                    <span className="block font-black uppercase tracking-wide">{plan.label}</span>
                    <span className="block text-[11px] text-slate-400 normal-case">{formatMoney(plan.cost)} this season, {key === 'win' ? 'stronger next season' : 'better in a few years'}</span>
                  </button>
                ))}
                <button type="button" onClick={onClubSell} className="btn-secondary px-4 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer text-left">
                  <span className="block font-black uppercase tracking-wide">Sell your stake</span>
                  <span className="block text-[11px] text-slate-400 normal-case">+{formatMoney(r.club.value)}, and a few fans less</span>
                </button>
              </div>
            )}
            {r.clubPlan === 'sold' && <p className="mt-1.5 text-slate-400">You sold your stake.</p>}
            {r.clubPlan && r.clubPlan !== 'sold' && <p className="mt-1.5 text-slate-400">{r.clubPlan === 'win' ? 'You signed off on the budget. The GM went looking for a better coach.' : 'You told the GM to play the kids and keep the costs down.'}</p>}
          </RecapRow>
        )}

        {r.intl && (
          // His country's call for the summer, and how it went.
          <RecapRow accent="#F59E0B" label="🌍 A call from home" tint={r.intlResult?.medal === 'gold'}>
            <p>{FEDERATION[r.intl.nat]} wants you behind the bench at {TOURNEY[r.intl.kind]} this year.</p>
            {!r.intlResult && (
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" data-play onClick={() => onIntl(true)} className="btn-primary px-5 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer">Take It</button>
                <button type="button" onClick={() => onIntl(false)} className="btn-secondary px-5 py-2.5 rounded-xl text-xs sm:text-sm cursor-pointer">Pass</button>
              </div>
            )}
            {r.intlResult?.passed && <p className="mt-1.5 text-slate-400">You passed. Someone else took the job.</p>}
            {r.intlResult?.line && <p className={`mt-1.5 font-bold ${r.intlResult.medal === 'gold' ? 'text-[#F59E0B]' : r.intlResult.medal ? 'text-white' : 'text-slate-300'}`}>{r.intlResult.line}</p>}
            {!!r.intlResult?.rep && <p className="mt-1.5">{barTag(r.intlResult.rep, 'REP', '#22E748')}</p>}
          </RecapRow>
        )}

        {r.fired && !r.firedMidSeason && <RecapRow accent="#ef4444" label="🚪 Your job"><p>The owner has let you go.</p></RecapRow>}
        {!r.fired && contractUp && <RecapRow accent="#F59E0B" label="📝 Your contract"><p>Your contract is up.</p></RecapRow>}
        {!r.fired && !contractUp && outgrown && <RecapRow accent="#60a5fa" label="📞 The phone"><p>Bigger clubs have started calling.</p></RecapRow>}
      </ul>

      <div className="w-full pt-6 mt-8 flex flex-col sm:flex-row gap-4">
        {r.fired && <button type="button" data-play onClick={() => onOffers()} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.fired && contractUp && <button type="button" data-play onClick={() => onOffers({ resign: coach.owner >= 50 })} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.fired && !contractUp && <button type="button" data-play onClick={onNext} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">START NEXT SEASON</button>}
        {!r.fired && !contractUp && outgrown && <button type="button" onClick={() => onOffers()} className="btn-secondary sm:w-auto px-6 py-4 rounded-xl text-base cursor-pointer sports-font tracking-widest">HEAR OTHER OFFERS</button>}
      </div>
    </section>
  );
}
