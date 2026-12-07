import { useState } from 'react';
import PerkChip from '../components/PerkChip';
import { useAppContext } from '../AppContext';
import TeamLogo from '../components/TeamLogo';
import { getFullTeamName } from '../utils/appHelpers';
import { LEAGUE_CONFIG, getPrimaryRival, getTeamData, readableAccent, teamAccent } from '../data/teams';
import { kickerClass, TAG_RED, TITLE_SM } from '../utils/ui';
import { formatMoney3, ovrEffectText } from '../utils/gameHelpers';

export default function EventScreen() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { activeEvent, handleEventChoice, player } = useAppContext();

  // SAFEGUARD 1: Reset the click lock whenever a new event appears (chained
  // events, e.g. Rivalry Night resolving into a follow-up event, reuse this
  // same component instance without unmounting, so state doesn't naturally
  // reset. Without this, the second event's buttons render disabled from the
  // previous click's lock.
   const [prevEvent, setPrevEvent] = useState(activeEvent);
   if (activeEvent !== prevEvent) {
       setPrevEvent(activeEvent);
       setIsProcessing(false);
   }

  if (!activeEvent) {
      return (
         <div className="game-panel p-10 mt-2 text-center text-slate-400 animate-pulse font-sans">
            Loading next event...
         </div>
      );
  }

  return (() => {
          const isGenEvent = activeEvent.title === '🌟 THE CHOSEN ONE';
          const isInjuryEvent = activeEvent.title === '🚑 DEVASTATING INJURY';
          const isDemotion = activeEvent.isDemotionEvent || activeEvent.title?.includes('DEMOTED') || activeEvent.title?.includes('SENT DOWN') || activeEvent.title?.includes('ASSIGNED');
          const isRivalryNight = activeEvent.title?.includes('RIVALRY NIGHT');

          // Three kinds of event wear a tint, so the moment reads before the
          // words do. The title stays white on all of them: colour belongs to
          // the panel and the kicker, not to the headline. No glow, since
          // nothing else in the game has one.
          let panelStyles = '';
          let kicker = null;

          if (isGenEvent) {
             panelStyles = 'bg-gradient-to-br from-[#1a1405] to-[#0a0802]';
             kicker = { tone: 'amber', text: 'Generational talent' };
          } else if (isInjuryEvent) {
             panelStyles = 'bg-gradient-to-br from-[#1a0505] to-[#0a0202]';
             kicker = { tone: 'red', text: 'Season-ending injury' };
          } else if (isDemotion) {
             panelStyles = 'bg-gradient-to-br from-[#0f1115] to-[#050608]';
             kicker = null;
          }

          const renderDesc = (text) => {
             if (!text) return null;
             // Split by bold (**...**) OR italic (*...*)
             const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);
             return parts.map((part, i) => {
                if (part.startsWith('**') && part.endsWith('**')) {
                   return <strong key={i} className="text-white font-black">{part.slice(2, -2)}</strong>;
                }
                if (part.startsWith('*') && part.endsWith('*')) {
                   // Renders as subtle, slightly faded italics
                   return <em key={i} className="italic text-slate-400 opacity-90">{part.slice(1, -1)}</em>;
                }
                return part;
             });
          };

          const formatMoney = (amount) => {
             if (!amount) return '$0';
             return amount >= 1000000
                ? `$${(amount / 1000000).toFixed(1)}M`
                : `$${Math.round(amount / 1000)}K`;
          };

          // Shared click path for every choice, card or row.
          const fireChoice = (displayChoice) => {
              if (isProcessing) return;
              setIsProcessing(true);
              const releaseTimeout = setTimeout(() => setIsProcessing(false), 1500);

              try {
                let modChoice = { ...displayChoice };
                if (activeEvent.title?.includes('COMMERCIAL') || activeEvent.title?.includes('SPONSOR') || activeEvent.title?.includes('ENDORSEMENT')) {
                    const tTrust = player.relationships?.teammates ?? 50;
                    let relHit = 0;
                    if (tTrust < 45) relHit = -15;
                    else if (tTrust > 75) relHit = 5;

                    if (relHit !== 0) {
                        modChoice.effect = {
                            ...modChoice.effect,
                            rel: { ...(modChoice.effect?.rel || {}), teammates: (modChoice.effect?.rel?.teammates ?? 0) + relHit }
                        };
                    }
                }
                handleEventChoice(modChoice);
              } catch (e) {
                console.error('[EventScreen] handleEventChoice threw:', e);
                clearTimeout(releaseTimeout);
                setIsProcessing(false);
              }
          };

          // Build a render model for every choice up front, so the premium ones
          // can be laid out as a card grid while the rest stay as full-width rows.
          const prepared = (activeEvent.choices || []).map((c, i) => {
              const isTradeChoice = (c.action === 'ACCEPT_TRADE_DEADLINE' || c.action === 'TRADE_HOLDOUT') && c.actionData?.showTeamCard;
              const isNCAAChoice = c.action === 'JOIN_NCAA' && c.actionData;
              // A major junior club offering a place, from the import draft or
              // from the club holding his rights, drawn as a card like the
              // college programmes beside it, since it's the same kind of
              // decision.
              const isCHLChoice = (c.action === 'ACCEPT_IMPORT_DRAFT' || c.action === 'JOIN_CHL')
                  && c.actionData && typeof c.actionData === 'object' && !!(c.actionData.teamObj?.id || c.actionData.id);
              const isPremiumChoice = isTradeChoice || isNCAAChoice || isCHLChoice;

              let premiumTeamId = '';
              let premiumLeague = '';

              if (isTradeChoice) {
                  premiumTeamId = c.actionData.teamObj.id;
                  premiumLeague = c.actionData.lg;
              } else if (isNCAAChoice) {
                  premiumTeamId = c.actionData;
                  premiumLeague = 'NCAA';
              } else if (isCHLChoice) {
                  premiumTeamId = c.actionData.teamObj?.id || c.actionData.id;
                  premiumLeague = c.actionData.league || 'OHL';
              }

              // CLONE THE CHOICE TO SAFELY INJECT DYNAMIC DATA
              const displayChoice = {
                  ...c,
                  perks: [...(c.perks || [])],
                  flaws: [...(c.flaws || [])],
                  effect: { ...(c.effect || {}) }
              };

              // Money a choice pays shows as a chip, the way the commercials
              // show their fee, unless it already has one. What it costs or
              // puts at risk has its own chip below (WHAT IT COSTS).
              // A gamble whose two outcomes pay differently shows both, and
              // no separate "At risk" chip.
              if (![...displayChoice.perks, ...displayChoice.flaws].some(x => String(x?.effect || '').includes('$'))) {
                  const won = c.isRisky ? (c.successEffect?.money || 0) : (c.effect?.money || 0);
                  const lost = c.isRisky ? (c.failEffect?.money || 0) : won;
                  const chip = (name, m) => (m > 0 ? displayChoice.perks : displayChoice.flaws).push({ name, effect: `${m > 0 ? '+' : '-'}${formatMoney(Math.abs(m))}` });
                  if (won === lost) { if (won > 0) chip('Money', won); }
                  else {
                      displayChoice.splitOutcome = true;
                      if (won) chip('If it works', won);
                      if (lost) chip('If it fails', lost);
                  }
              }

              let isRival = false;

              // APPLY TRADE LOGIC, RIVALRY, AND DETERMINISTIC TRAITS
              if (isTradeChoice) {
                  const rival = getPrimaryRival(player.team, player.league);
                  const tId = premiumTeamId;
                  isRival = !!(rival && rival.id === tId);
                  const charCode = tId.charCodeAt(0) || 0;

                  // Written in the same shape as the free agency perks (a name
                  // and an effect), so the chips line up the same way on both
                  // screens instead of one long shouted string.
                  if (isRival) {
                      displayChoice.flaws.push({ name: 'Arch-rival', effect: '-75 fans' });
                      displayChoice.effect.fanStatus = (displayChoice.effect.fanStatus || 0) - 75;
                  }

                  if (displayChoice.actionData.madePlayoffs) {
                      displayChoice.perks.push({ name: premiumLeague === 'NCAA' ? 'Tournament team' : 'Cup run' });
                      if (charCode % 2 === 0) {
                          displayChoice.perks.push({ name: 'Elite coaching', effect: ovrEffectText(player, 1) });
                          displayChoice.effect.ovr = (displayChoice.effect.ovr || 0) + 1;
                      }
                  } else {
                      displayChoice.perks.push({ name: 'Top-six minutes' });
                      if (charCode % 2 !== 0) {
                          displayChoice.flaws.push({ name: 'Rebuilding', effect: '-10 fans' });
                          displayChoice.effect.fanStatus = (displayChoice.effect.fanStatus || 0) - 10;
                      }
                  }

                  // A club whose market the event already describes (the
                  // Breaking Point's warm, quiet one) doesn't get a second,
                  // contradicting description from the card.
                  if (displayChoice.actionData.keepMarket) {
                       // nothing
                  } else if (charCode % 3 === 0) {
                       displayChoice.perks.push({ name: 'Big market', effect: '+15 fans' });
                       displayChoice.effect.fanStatus = (displayChoice.effect.fanStatus || 0) + 15;
                  } else if (charCode % 3 === 1) {
                       displayChoice.flaws.push({ name: 'Small market', effect: '-5 fans' });
                       displayChoice.effect.fanStatus = (displayChoice.effect.fanStatus || 0) - 5;
                  }
              }

              // Silent Rivalry Penalty for Standard Narrative Trades
              if (!isTradeChoice && c.action === 'ACCEPT_TRADE_DEADLINE' && c.actionData?.teamObj) {
                  const rival = getPrimaryRival(player.team, player.league);
                  if (rival && rival.id === c.actionData.teamObj.id) {
                      displayChoice.effect.fanStatus = (displayChoice.effect.fanStatus || 0) - 75;
                  }
              }

              // WHAT IT COSTS, AND WHETHER HE HAS IT.
              //
              // A choice that spends money was selectable whatever the balance,
              // so the experimental rehab could be taken for a hundred thousand
              // by a junior who had never been paid, and the money simply went
              // negative. The worst case across every branch is the price: a
              // gamble that costs the same win or lose costs that either way.
              const branches = [c.effect?.money, c.successEffect?.money, c.failEffect?.money]
                  .filter(m => typeof m === 'number');
              const cost = branches.length ? -Math.min(0, ...branches) : 0;

              return { key: i, displayChoice, isPremiumChoice, isTradeChoice, isNCAAChoice, isCHLChoice, premiumTeamId, premiumLeague, isRival, cost };
          });

          // Nothing is ever priced out of reach if it would leave the player
          // with no way forward: an event he cannot answer is a dead end, and
          // some of these fire in the offseason with no other way out.
          const bank = player.stats?.earnings || 0;
          const affordable = prepared.filter(x => x.cost <= bank);
          prepared.forEach(x => {
              x.shortBy = affordable.length > 0 && x.cost > bank ? x.cost - bank : 0;
          });

          // Rivalry Night deliberately keeps its plain rows, so its three tactical
          // choices read as equals instead of one being dressed up as a card.
          const premiumChoices = isRivalryNight ? [] : prepared.filter(p => p.isPremiumChoice);
          const plainChoices = prepared.filter(p => !premiumChoices.includes(p));

          // PREMIUM CARD. The same card the Free Agency screen draws, built
          // the same way: one neutral border, the club's colour as a strip
          // across the top, a tag line every card has, the crest and name, a
          // figure in white, labelled rows, the chips, and a real button at
          // the bottom.
          const renderPremiumCard = ({ key, displayChoice, isTradeChoice, isNCAAChoice, isCHLChoice, premiumTeamId, premiumLeague, isRival }) => {
              const data = displayChoice.actionData;
              const money = displayChoice.effect?.money || 0;
              const fanStatus = displayChoice.effect?.fanStatus || 0;
              const isTransfer = !!data?.transfer || premiumLeague === 'NCAA';

              const teamData = getTeamData(premiumTeamId, premiumLeague);
              const accent = teamAccent(teamData);
              const accentText = readableAccent(accent);
              const conference = teamData?.ncaaConf || teamData?.div || null;
              const fullName = getFullTeamName(premiumTeamId, premiumLeague);
              const nameSize = fullName.length > 26 ? 'text-[10px] sm:text-[11px]'
                  : fullName.length > 21 ? 'text-[11px] sm:text-xs'
                    : fullName.length > 16 ? 'text-xs sm:text-sm'
                      : 'text-sm sm:text-base';

              // The headline figure. A free agent is looking at a salary; a
              // traded player keeps the contract he already has, so that is the
              // figure that travels with him. A college offer shows its NIL
              // money. Anything with no money attached leads with where the
              // club is expected to finish.
              const salary = player.contract?.salary || 0;
              const yrsLeft = player.contract?.years || 0;
              let hero;
              if (isCHLChoice) {
                  // Junior clubs pay no salary worth a headline. The import
                  // draft card leads with where he was taken; the club holding
                  // his rights leads with the season he'd be signing up for.
                  hero = data?.importPick
                      ? { value: `#${data.importPick}`, unit: null, caption: 'IMPORT DRAFT PICK' }
                      : { value: `${LEAGUE_CONFIG[premiumLeague]?.games || 68}`, unit: 'GAMES', caption: 'FULL JUNIOR SEASON' };
              } else if (isNCAAChoice || (isTransfer && money > 0)) {
                  hero = { value: formatMoney3(money), unit: '/NIL', caption: isNCAAChoice ? '4-YEAR ELIGIBILITY' : 'NIL PACKAGE' };
              } else if (isTradeChoice && !isTransfer && salary > 0) {
                  hero = { value: formatMoney3(salary), unit: '/YR', caption: `YOUR CONTRACT, ${yrsLeft} ${yrsLeft === 1 ? 'YEAR' : 'YEARS'} LEFT` };
              } else {
                  hero = { value: `#${data?.teamStandings ?? '?'}`, unit: null, caption: 'PROJECTED FINISH' };
              }
              const finishRow = isTradeChoice && data?.teamStandings != null && hero.caption !== 'PROJECTED FINISH';
              const situation = isTradeChoice
                  ? (data?.madePlayoffs ? (premiumLeague === 'NCAA' ? 'Tournament bound' : 'Playoff bound') : 'Rebuilding')
                  : null;

              // As on the free agency cards, the tag line is only for something
              // out of the ordinary, but every card keeps the line so the rows
              // below stay level.
              const tag = isRival ? { text: 'Arch-rival', cls: 'text-[#ef4444]' } : null;

              const ctaText = isCHLChoice ? 'SIGN' : (isNCAAChoice || isTransfer) ? 'COMMIT' : 'ACCEPT TRADE';

              return (
                <div key={key} className="bg-[#0a0d0a] border border-[rgba(255,255,255,0.065)] rounded-xl relative overflow-hidden flex flex-col transition-all hover:scale-[1.02] shadow-lg group">
                  <div className="p-4 sm:p-5 flex flex-col flex-1">

                    <div className="h-4 mb-2 z-10 relative flex items-center">
                      {tag && (
                        <span className={`text-[9px] sm:text-[10px] font-black uppercase tracking-[0.18em] leading-none ${tag.cls}`}>
                          {tag.text}
                        </span>
                      )}
                    </div>

                    <div className="absolute inset-x-0 top-0 h-[3px] z-10" style={{ backgroundColor: accent }} />
                    <div
                      className="absolute inset-x-0 top-0 h-24 z-0 pointer-events-none opacity-[0.14] group-hover:opacity-[0.22] transition-opacity duration-300"
                      style={{ background: `radial-gradient(120% 100% at 50% 0%, ${accent} 0%, transparent 70%)` }}
                    />

                    <div className="flex items-center gap-3 mb-5 z-10 relative min-h-[48px]">
                       <div className="shrink-0">
                         <TeamLogo teamId={premiumTeamId} league={premiumLeague} isAHL={premiumLeague === 'AHL'} size="small" />
                       </div>
                       <div className="min-w-0 flex-1">
                         <h3 className={`${nameSize} font-black text-white sports-font leading-tight uppercase tracking-wide break-words`}
                             title={fullName}>
                           {fullName}
                         </h3>
                         <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest block mt-1" style={{ color: accentText }}>
                           {[premiumLeague, conference].filter(Boolean).join(' · ')}
                         </span>
                       </div>
                    </div>

                    <div className="flex flex-col z-10 relative mb-4">
                       <div className="flex items-baseline gap-1.5">
                         <span className="text-3xl sm:text-4xl font-black text-white sports-font tracking-tighter">
                           {hero.value}
                         </span>
                         {hero.unit && (
                           <span className="text-[10px] sm:text-[11px] font-black text-slate-500 uppercase tracking-widest">{hero.unit}</span>
                         )}
                       </div>
                       <span className="text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
                         {hero.caption}
                       </span>
                    </div>

                    {(finishRow || situation || fanStatus !== 0) && (
                      <div className="z-10 relative mb-4 pt-3 flex flex-col gap-1.5 text-[11px] sm:text-xs font-sans">
                         {finishRow && (
                           <p className="flex items-baseline gap-1 font-bold uppercase tracking-wider">
                             <span className="text-slate-500 shrink-0">Projected finish</span>
                             <span className="ml-auto shrink-0 whitespace-nowrap text-white">#{data.teamStandings}</span>
                           </p>
                         )}
                         {situation && (
                           <p className="flex items-baseline gap-1 font-bold uppercase tracking-wider">
                             <span className="text-slate-500 shrink-0">Situation</span>
                             <span className="ml-auto min-w-0 break-words text-right text-white">{situation}</span>
                           </p>
                         )}
                         {fanStatus !== 0 && (
                           <p className="flex items-baseline gap-1 font-bold uppercase tracking-wider">
                             <span className="text-slate-500 shrink-0">Fan impact</span>
                             <span className={`ml-auto shrink-0 whitespace-nowrap ${fanStatus > 0 ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
                               {fanStatus > 0 ? '+' : ''}{fanStatus} FANS
                             </span>
                           </p>
                         )}
                      </div>
                    )}

                    {(displayChoice.perks?.length > 0 || displayChoice.flaws?.length > 0) && (
                      <div className="flex flex-col gap-1.5 mb-5 z-10 relative">
                             {displayChoice.perks?.length > 0 && (
                               <div className="rounded-lg bg-[#22E748]/[0.07] px-2.5 py-1">
                                 {displayChoice.perks.map((p, pIdx) => <PerkChip key={`perk-${pIdx}`} perk={p} />)}
                               </div>
                             )}
                             {displayChoice.flaws?.length > 0 && (
                               <div className="rounded-lg bg-[#ef4444]/[0.08] px-2.5 py-1">
                                 {displayChoice.flaws.map((f, fIdx) => <PerkChip key={`flaw-${fIdx}`} perk={f} isFlaw />)}
                               </div>
                             )}
                          </div>
                    )}

                    <div className="mt-auto flex flex-col gap-2 z-10 relative">
                      <button
                        disabled={isProcessing}
                        onClick={() => fireChoice(displayChoice)}
                        aria-label={`${ctaText === 'COMMIT' ? 'Commit to' : ctaText === 'SIGN' ? 'Sign with' : 'Accept the trade to'} ${fullName}`}
                        className={`w-full py-3 rounded-xl sports-font tracking-widest text-sm sm:text-base active:scale-[0.98] ${
                          isRival ? 'btn-danger' : 'btn-primary'} ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        {ctaText}
                      </button>
                    </div>
                  </div>
                </div>
              );
          };

          // PLAIN ROW, everything that isn't a club offer keeps the full-width look.
          const renderPlainRow = ({ key, displayChoice, shortBy, cost }) => (
            <button
              key={key}
              disabled={isProcessing || shortBy > 0}
              onClick={() => fireChoice(displayChoice)}
              className={`relative overflow-hidden group p-4 sm:p-5 rounded-xl text-left transition-all flex flex-col justify-center shadow-lg h-full border ${
                shortBy > 0
                  ? 'bg-[#0d100d] text-slate-500 border-[rgba(255,255,255,0.05)] cursor-not-allowed'
                  : `bg-[#101410] hover:bg-[#151b15] text-white border-[rgba(255,255,255,0.08)] hover:border-[rgba(255,255,255,0.22)] ${isProcessing ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}`}
            >
              <div className="flex justify-between items-start w-full gap-4 relative z-10">
                 {displayChoice.logo && (
                   <div className="shrink-0 self-center">
                     <TeamLogo teamId={displayChoice.logo.teamId} league={displayChoice.logo.league} size="small" />
                   </div>
                 )}
                 <div className="flex flex-col min-w-0 flex-1">
                     <span className={`font-bold text-left leading-tight text-sm sm:text-base ${shortBy > 0 ? 'text-slate-500' : 'text-white'}`}>
                         {displayChoice.label}
                     </span>
                     {displayChoice.subLabel && (
                         <span className="text-[10px] sm:text-xs text-slate-400 font-medium mt-0.5">{displayChoice.subLabel}</span>
                     )}
                 </div>
                 {/* Only the risk flag stays up here as a tag. What a choice
                     costs, what he's short and the development boost are
                     tinted cells in the row under the label, with the perks. */}
                 {displayChoice.isRisky && shortBy <= 0 && (
                   <div className="flex flex-col items-end gap-2 shrink-0">
                     <span className={TAG_RED}>Risky</span>
                   </div>
                 )}
              </div>

              {/* A CONTRACT ON OFFER, drawn the way the free agency cards draw
                  one: the salary large in white with /YR beside it, the term
                  under it, then labelled rows for the role and any clause, and
                  the perks and flaws in their tinted blocks. */}
              {displayChoice.contract && (() => {
                const k = displayChoice.contract;
                // As on the free agency cards, except where the offer is
                // exact: the GM's raise during a holdout can be $25,000, which
                // rounds away in millions.
                const salaryText = k.exact ? `$${k.salary.toLocaleString('en-US')}` : formatMoney3(k.salary);
                const rowCls = 'flex items-baseline gap-1 font-bold uppercase tracking-wider';
                return (
                  <div className="mt-4 w-full max-w-sm relative z-10">
                    <div className="flex items-baseline gap-1.5">
                      <span className={`text-3xl sm:text-4xl font-black sports-font tracking-tighter ${shortBy > 0 ? 'text-slate-500' : 'text-white'}`}>{salaryText}</span>
                      {k.years > 0 && <span className="text-[10px] sm:text-[11px] font-black text-slate-500 uppercase tracking-widest">/YR</span>}
                    </div>
                    <span className="block text-[10px] sm:text-xs font-bold text-slate-500 uppercase tracking-widest mt-1">
                      {k.years > 0 ? `${k.years}-YEAR CONTRACT` : (k.caption || 'For the rest of this season')}
                    </span>

                    {(k.role || k.starts || k.ntc || k.nmc) && (
                      <div className="mt-3 pt-3 flex flex-col gap-1.5 text-[11px] sm:text-xs font-sans">
                        {k.role && (
                          <p className={rowCls}>
                            <span className="text-slate-500 shrink-0">Role</span>
                            <span className="ml-auto min-w-0 break-words text-right text-white">{k.role}</span>
                          </p>
                        )}
                        {k.starts && (
                          <p className={rowCls}>
                            <span className="text-slate-500 shrink-0">Starts</span>
                            <span className="ml-auto min-w-0 break-words text-right text-white">{k.starts}</span>
                          </p>
                        )}
                        {(k.nmc || k.ntc) && (
                          <p className={rowCls}>
                            <span className="text-slate-500 shrink-0">Clause</span>
                            <span className="ml-auto shrink-0 text-[#c084fc]">{k.nmc ? 'No-Movement' : 'No-Trade'}</span>
                          </p>
                        )}
                      </div>
                    )}

                    {(k.perks?.length > 0 || k.flaws?.length > 0) && (
                      <div className="flex flex-col gap-1.5 mt-3">
                        {k.perks?.length > 0 && (
                          <div className="rounded-lg bg-[#22E748]/[0.07] px-2.5 py-1">
                            {k.perks.map((pk, i) => <PerkChip key={`kp-${i}`} perk={pk} />)}
                          </div>
                        )}
                        {k.flaws?.length > 0 && (
                          <div className="rounded-lg bg-[#ef4444]/[0.08] px-2.5 py-1">
                            {k.flaws.map((fl, i) => <PerkChip key={`kf-${i}`} perk={fl} isFlaw />)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* What the choice is worth, one tinted cell per perk, so an
                  ordinary event doesn't have to put the number in its own
                  label text. */}
              {(() => {
                // The price comes first: what he's short if he can't afford
                // it, otherwise what it costs (or puts at risk, on a gamble).
                const lead = [];
                if (shortBy > 0) lead.push({ perk: { name: "Can't afford", effect: `${formatMoney(shortBy)} short` }, flaw: true });
                else if (cost > 0 && !displayChoice.splitOutcome) lead.push({ perk: { name: displayChoice.isRisky ? 'At risk' : 'Cost', effect: `-${formatMoney(cost)}` }, flaw: true });
                if (!isRivalryNight && displayChoice.isDevBoost && shortBy <= 0) lead.push({ perk: { name: 'Development boost' }, flaw: false });
                const perks = displayChoice.perks || [];
                const flaws = displayChoice.flaws || [];
                if (!lead.length && !perks.length && !flaws.length) return null;
                return (
                  <div className="flex flex-wrap gap-1.5 mt-3 w-full relative z-10">
                    {lead.map((c, i) => <PerkChip key={`crow-lead-${i}`} perk={c.perk} isFlaw={c.flaw} cell />)}
                    {perks.map((pk, pIdx) => <PerkChip key={`crow-perk-${pIdx}`} perk={pk} cell />)}
                    {flaws.map((fl, fIdx) => <PerkChip key={`crow-flaw-${fIdx}`} perk={fl} isFlaw cell />)}
                  </div>
                );
              })()}
            </button>
          );

          return (
          <div className={`game-panel p-4 sm:p-10 mt-2 relative overflow-hidden ${panelStyles}`}>
            {isGenEvent && <div className="bluechip-foil-overlay opacity-60"></div>}
            {isInjuryEvent && <div className="bluechip-foil-overlay opacity-50 mix-blend-color-dodge" style={{ filter: 'hue-rotate(-45deg) saturate(200%)' }}></div>}
            {isDemotion && <div className="bluechip-foil-overlay opacity-30 mix-blend-overlay grayscale"></div>}

            <div className="relative z-10">
              {kicker && <span className={`${kickerClass(kicker.tone)} mb-2`}>{kicker.text}</span>}
              {/* One icon, the event's own. The icon is decoration and is
                  hidden from screen readers. */}
              <h2 className={`${TITLE_SM} mb-3 sm:mb-4 text-left flex items-center gap-2`}>
                {(() => {
                  const m = /^((?:\p{Extended_Pictographic}|\p{Regional_Indicator}|\uFE0F|\u200D)+)\s*/u.exec(activeEvent.title || '');
                  return m
                    ? <span className="leading-tight"><span aria-hidden="true">{m[1]} </span>{activeEvent.title.slice(m[0].length)}</span>
                    : <span className="leading-tight">{activeEvent.title}</span>;
                })()}
              </h2>
              <p className={`text-sm sm:text-lg text-slate-300 w-full font-sans text-left leading-relaxed pr-2 sm:pr-4 ${activeEvent.bill ? 'mb-4' : 'mb-6 sm:mb-8'}`}>
                {renderDesc(activeEvent.desc)}
              </p>
              {/* The summer plan's payroll: the year's total, a bar split by
                  person and coloured by group, then a line each with its share. */}
              {activeEvent.bill && (() => {
                const { lines, total, salary } = activeEvent.bill;
                const GROUPS = [['biz', 'Business', '#22E748'], ['health', 'Health', '#60a5fa'], ['dev', 'Development', '#f59e0b']];
                const colour = Object.fromEntries(GROUPS.map(([k, , c]) => [k, c]));
                const shown = GROUPS.filter(([k]) => lines.some(l => l.group === k));
                return (
                  <div className="w-full mb-6 sm:mb-8 rounded-xl border border-[rgba(255,255,255,0.08)] bg-[#0d110d] px-4 py-3 text-left flex flex-col gap-3">
                    <div className="flex items-end justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">Your Payroll</p>
                        <p className="mt-1 leading-none"><span className="text-2xl font-black text-white number-font">{formatMoney3(total)}</span> <span className="text-[13px] font-semibold text-slate-400">a year</span></p>
                      </div>
                      {salary > 0 && (
                        <p className="text-xs font-semibold text-slate-400 text-right leading-snug">{(total / salary * 100).toFixed(1)}% of your<br />{formatMoney3(salary)} salary</p>
                      )}
                    </div>
                    {lines.length > 1 && <div className="flex gap-0.5 rounded-md overflow-hidden" role="img" aria-label="Your payroll, split by person">
                      {lines.map(l => <div key={l.label} className="h-3 min-w-[3px]" style={{ flex: `${l.amount} 1 0`, background: colour[l.group] }} />)}
                    </div>}
                    {shown.length > 1 && (
                      <div className="flex flex-wrap gap-x-3.5 gap-y-1 text-[11px] font-bold text-slate-400">
                        {shown.map(([k, name, c]) => (
                          <span key={k} className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-sm" style={{ background: c }} />{name}</span>
                        ))}
                      </div>
                    )}
                    <ul>
                      {lines.map(l => (
                        <li key={l.label} className="flex items-center gap-2 text-[13px] leading-7">
                          <span className="w-2 h-2 rounded-sm shrink-0" style={{ background: colour[l.group] }} />
                          <span className="flex-1 min-w-0 text-slate-300">{l.label}</span>
                          {lines.length > 1 && <span className="w-9 text-right text-slate-400 number-font">{Math.round(l.amount / total * 100)}%</span>}
                          <span className="w-12 text-right font-bold text-slate-200 number-font">{formatMoney3(l.amount)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}

              {/* Two cards a row at most, as on the free agency screen, so the
                  college and trade cards have room for their text. */}
              {premiumChoices.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 font-sans items-stretch">
                  {premiumChoices.map(renderPremiumCard)}
                </div>
              )}

              {plainChoices.length > 0 && (
                <div className={`grid grid-cols-1 gap-3 sm:gap-4 font-sans items-stretch ${premiumChoices.length > 0 ? 'mt-4' : ''}`}>
                  {plainChoices.map(renderPlainRow)}
                </div>
              )}
            </div>
          </div>
          );
        })();
}