import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { getFullTeamName } from '../utils/appHelpers';
import { isDefence } from '../utils/production';
import { LEAGUE_CONFIG, LEAGUE_LEVEL, getOpponentPool, getTeamData, juniorLeagues, nhlTeams, readableAccent, teamAccent, tradeMarketOf } from '../data/teams';
import { handleTradeRequest as _handleTradeRequest } from '../handlers/handleTradeRequest';
import { handleTransferPortal as _handleTransferPortal } from '../handlers/handleTransferPortal';
import { hasProContract as _hasProContract, leagueWithArticle, withTeamArticle } from '../utils/gameHelpers';
import { leagueLabel } from '../utils/peers';
import TeamLogo from '../components/TeamLogo';
import { ACTION, CONTRACT, OUTLOOK, RUMOUR, SEASON, SEASON_AMATEUR, STAKES, SUBTITLE, TRADE_FEEDBACK, TRADE_TITLE, TRANSFER_TITLE, pickFlavor, tradeStanding, tradeStory } from '../data/deadlineFlavor';
import { TITLE_MD } from '../utils/ui';
import { capFor } from '../utils/contracts';
import { placeIn, projectedTable, teamStrengthOf } from '../utils/leagueState';
import { capRoom } from '../utils/capSheets';
import { isElc, seasonYear } from '../utils/season';
import { ordinal } from '../utils/format';
import { makeMan } from '../utils/roster';

export default function TradeDeadlineScreen() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { advanceToOffseason, handleTrain, hasDemandedTrade, pendingSeasonResult, player, runPostSeasonFlow, setActiveEvent, setHasDemandedTrade, setScreen, setSeasonRecap, unlockAchievement } = useAppContext();
  return (() => {
          const res = pendingSeasonResult;
          if (!res || !res.recap) {
             return (
               <div className="game-panel p-6 sm:p-10 mt-2 text-center">
                 <button onClick={() => advanceToOffseason()} className="btn-primary py-4 px-8 rounded-xl font-black sports-font">
                   CONTINUE CAREER
                 </button>
               </div>
             );
          }
          
          // Whether this league moves players in March at all, and how: trades
          // paid in picks, trades with no draft behind them, or transfers for
          // a fee (tradeMarketOf in data/teams.js). A league with no draft
          // can't trade a player for a pick.
          const market = tradeMarketOf(res.currentLg);
          const isPro = !!market;
          const isFees = market === 'fees';
          const playoffSpots = LEAGUE_CONFIG[res.currentLg]?.playoffSpots ?? 16;
          const standings = res.recap?.standings || 16;
          const isContender = standings <= playoffSpots;

          // One test drives both the label and the odds, so a club shown as
          // SELLING / REBUILDING is one the trade logic treats as a seller.
          const isSelling = !isContender;
          // A junior has no professional contract to expire, so calling him an
          // expiring asset was wrong twice over: the row said EXPIRING for a player
          // who had never signed anything, and the trade odds treated every junior
          // as a rental. What moves a junior at the deadline is his club's position
          // and how good he is, which is handled below.
          // A scholarship is written into player.contract exactly like a pro deal
          // (signContract stores the NIL figure as the salary and the four years
          // of eligibility as the term), so every college player looked like he
          // was signed through 2030 and got told that "a club trading for you is
          // trading for more than a few months". Nobody trades in the NCAA, and a
          // scholarship is not a contract. hasProContract is the shared test.
          const isCollege = res.currentLg === 'NCAA';
          const hasProContract = !isCollege && _hasProContract(player);
          const isExpiring = hasProContract && player.contract.years === 1;
          // What counts as a star depends on the league. Only three leagues had
          // their own bar, so a 75 in the ECHL or the Czech league was held to
          // the NHL's 82 and could never be a deadline target.
          const ELITE_BY_LEAGUE = {
            NHL: 82, AHL: 72, KHL: 74, SHL: 72, LIIGA: 72, SWISS: 72,
            DEL: 70, CZECH: 70, ICEHL: 68, SLOVAK: 68, ECHL: 66, SPHL: 60
          };
          // The new leagues by how strong they are: a second tier's star is a
          // 66, a part-time league's a 58.
          const extraLevel = LEAGUE_LEVEL[res.currentLg];
          const eliteThreshold = ELITE_BY_LEAGUE[res.currentLg]
            ?? (extraLevel != null ? Math.max(56, 80 - extraLevel) : 62);
          const isElite = player.ovr >= eliteThreshold;

          // Who actually gets moved in March. An expiring contract on a club that is
          // out of the race is the classic rental, and the better the player the more
          // certain it is. A signed player on a seller still gets shopped. A player on
          // a buyer is rarely the one leaving. The old gate gave a flat 5% to
          // everyone who was not the perfect rental, so a thirty-year-old on an
          // expiring deal on the worst team in the league had the same odds as a
          // signed depth forward on the best one.
          // He asked his GM to move him rather than walk for nothing in July
          // (the talk in February), and the GM went looking.
          const ask = player.storylines?.capTradeAsk;
          const askedOut = isExpiring && ask?.team === res.currentTeam && ask.salary === (player.contract?.salary || 0);
          const tradeChance = (res.currentTeam === 'NTDP' || !market) ? 0
            : askedOut ? 0.85
            : (isExpiring && isSelling && isElite) ? 0.40
            : (isExpiring && isSelling) ? 0.18
            : (isSelling && isElite) ? 0.10
            : 0.03;

          // A player at the deadline knows three things: his contract status, whether
          // the club is buying or selling, and whether his name is in the rumour mill.
          // The screen worked all of this out and then showed him none of it, so the
          // choice in front of him was a blind one.
          const rumourTier = tradeChance >= 0.40 ? 'blazing'
            : tradeChance >= 0.18 ? 'warm'
              : tradeChance >= 0.10 ? 'cool'
                : 'cold';
          const HEAT = { blazing: 4, warm: 3, cool: 2, cold: 1 };

          // Neither a college programme nor the national programme trades its
          // players, and tradeChance already says so for the NTDP by returning
          // zero. The DEMAND TRADE button did not know that, so an NTDP player
          // could ask for a move the rest of the game says cannot happen, and
          // the request handler would happily find him a USHL club.
          // A league that doesn't trade gets the same quiet screen: no rumours,
          // no button, a stretch run rather than a deadline.
          const noMarket = !market && !isCollege;
          const isProgram = isCollege || res.currentTeam === 'NTDP' || noMarket;
          const canBeTraded = isPro && res.currentTeam !== 'NTDP';
          const teamData = getTeamData(res.currentTeam, res.currentLg);
          const accent = teamAccent(teamData);
          // The strip and the glow can take the club's real colour; 9px
          // uppercase text cannot. Tri-City purple and Devils red both vanish
          // against the panel at that size.
          const accentText = readableAccent(accent);

          // The same club in the same season reads the same way every time the
          // screen is drawn; a different season, club or league reads differently.
          // Seeding it rather than rolling means the copy does not flicker as the
          // component re-renders.
          const seed = `${res.currentTeam}|${res.currentLg}|${player.stats?.seasonsPlayed || 0}|${standings}|${player.age}`;

          // How the year has gone, which is what the season note talks about. A
          // goalie is judged on save percentage, everyone else on points.
          const gp = res.recap?.games || 0;
          let seasonTier = 'steady';
          if (gp >= 5) {
            if (player.pos === 'G') {
              const sv = (res.recap?.shots || 0) > 0 ? (res.recap.saves || 0) / res.recap.shots : 0;
              seasonTier = sv >= 0.915 ? 'strong' : sv <= 0.890 ? 'quiet' : 'steady';
            } else {
              const ppg = ((res.recap?.g || 0) + (res.recap?.a || 0)) / gp;
              seasonTier = ppg >= 0.95 ? 'strong' : ppg <= 0.40 ? 'quiet' : 'steady';
            }
          }

          // "2G 9A, 11 PTS IN 23 GP" packed four numbers and four abbreviations
          // into one run of text, so telling the goals from the assists meant
          // reading it rather than glancing at it. Each number gets its own tile
          // with its label underneath.
          // A goalie's year to date, led by the thing a goalie is quoted by.
          // The tiles were games, save percentage and shutouts, and the one
          // number anybody asks a goalie about was not among them.
          const seasonStats = player.pos === 'G'
            ? [
                // GP alongside the record, the way the skater line has carried
                // it all along. A goalie had no games figure on this screen at
                // all, so when his record read 0-0-0 there was nothing next to
                // it to say whether he had played.
                { label: 'GP', value: res.recap?.games || 0 },
                { label: 'W-L-OTL', value: `${res.recap?.wins || 0}-${res.recap?.losses || 0}-${res.recap?.otl || 0}`, lead: true },
                { label: 'SV%', value: ((res.recap?.saves || 0) / Math.max(1, res.recap?.shots || 0)).toFixed(3).replace('0.', '.') },
                { label: 'GAA', value: (res.recap?.games || 0) > 0
                    ? (((res.recap?.shots || 0) - (res.recap?.saves || 0)) / res.recap.games).toFixed(2)
                    : '--' },
                { label: 'SO', value: res.recap?.sho || 0 }
              ]
            // THE SKATER LINE WAS FOUR COLUMNS FOR THREE POSITIONS.
            //
            // A goalie has had his own tiles here for a while and every skater
            // read the same four, so a defenceman's blocked shots and a
            // centre's draws, which are now the numbers his position is
            // actually judged by, were missing from the one screen that asks
            // what he is worth. Points stays the lead everywhere, because
            // that is still what a deadline conversation opens with.
            : isDefence(player.pos)
              ? [
                  { label: 'GP', value: res.recap?.games || 0 },
                  { label: 'PTS', value: (res.recap?.g || 0) + (res.recap?.a || 0), lead: true },
                  { label: 'BLK', value: res.recap?.blk || 0 },
                  { label: 'TOI', value: res.recap?.avgToi
                      ? `${Math.floor(res.recap.avgToi)}:${Math.round((res.recap.avgToi % 1) * 60).toString().padStart(2, '0')}`
                      : '--' }
                ]
              : [
                  { label: 'GP', value: res.recap?.games || 0 },
                  { label: 'G', value: res.recap?.g || 0 },
                  { label: 'PTS', value: (res.recap?.g || 0) + (res.recap?.a || 0), lead: true },
                  player.pos === 'C'
                    ? { label: 'FO%', value: (res.recap?.fot || 0) > 0
                        ? (((res.recap?.fow || 0) / res.recap.fot) * 100).toFixed(1)
                        : '--' }
                    : { label: 'S%', value: (res.recap?.sog || 0) > 0
                        ? (((res.recap?.g || 0) / res.recap.sog) * 100).toFixed(1)
                        : '--' }
                ];

          const rumour = pickFlavor(RUMOUR[rumourTier], seed, 'rumour');

          // Out of the playoffs is not the same as out of it. Only the bottom
          // quarter of the league gets the fire sale; a club a few points out
          // is undecided.
          const leagueSize = (getOpponentPool(res.currentLg) || []).length || playoffSpots * 2;
          const bottomTierFrom = leagueSize - Math.max(4, Math.round(leagueSize / 4));
          const isBottomTier = standings > bottomTierFrom;
          const outlookKey = isContender ? 'contender' : isBottomTier ? 'seller' : 'fringe';
          // European clubs sell players and pay transfer fees; they do not deal
          // draft picks. The old seller lines put "pays in one currency, and that
          // currency is draft picks" on a Skellefteå card.
          const sellerKey = isFees ? 'sellerEuro' : market === 'players' ? 'sellerPlayers' : 'seller';
          const outlookPool = OUTLOOK[isContender ? 'contender' : isBottomTier ? sellerKey : 'fringe'];

          // Two of the three lower blocks only make sense in some careers. A
          // college skater has no contract to expire and cannot be traded, and
          // an NTDP player cannot be traded either. Each block has to earn its
          // place, and when neither does, something about the run-in takes
          // their spot.
          // The league minimum entry-level number. A player on one of these is
          // not "signed beyond this season" in any sense he can act on.
          const isELC = isElc(player.contract);
          const contractKey = isExpiring
            ? (isELC ? 'elcExpiring' : 'expiring')
            : (isELC ? 'elc' : 'signed');

          const showContract = hasProContract;
          const showRumour = canBeTraded && tradeChance > 0;
          const stakes = pickFlavor(STAKES[isContender ? 'inRace' : 'outOfRace'], seed, 'stakes');

          const handleSkip = () => {
             if (isProcessing) return;
             setIsProcessing(true);

             try {
               const currentLg = res.currentLg;

               if (isPro && Math.random() < tradeChance) {
                    const isAHL = currentLg === 'AHL';
                    let tradeLg = isAHL ? 'NHL' : currentLg;

                    let pool = (getOpponentPool(tradeLg) || []).filter(t => t.id !== res.currentTeam && t.id !== 'NTDP');
                    if (isAHL) {
                       const pTeam = (nhlTeams||[]).find(t => t.ahlId === res.currentTeam);
                       if (pTeam) pool = pool.filter(t => t.id !== pTeam.id);
                    }

                    if (pool.length === 0) pool = [{ id: 'UNK', name: 'Unknown Team' }];

                    // THE BUYERS. In the NHL it's a club in a playoff spot, and one
                    // with the cap room to take his contract, or at least half of
                    // it with a third club holding back the rest.
                    const year = seasonYear(player);
                    const salary = player.contract?.salary || 0;
                    const roomOf = (id) => capRoom(player.capSheets, id, year);
                    if (tradeLg === 'NHL' && !isAHL && player.capSheets && salary > 0) {
                       const table = projectedTable(player.leagueState, nhlTeams || [], 'NHL');
                       const buyers = pool.filter(t => (placeIn(table, t.id) ?? 99) <= playoffSpots);
                       const fit = buyers.filter(t => roomOf(t.id) >= salary * 0.5);
                       if (fit.length) pool = fit;
                       else if (buyers.length) pool = buyers;
                    }
                    const destTeam = pool[Math.floor(Math.random() * pool.length)];
                    const destStandings = Math.floor(Math.random() * (playoffSpots - 2)) + 1;

                    let targetTeamObj = destTeam;
                    let targetLg = tradeLg;
                    // A seller cashing in and a buyer paying a price make
                    // different phone calls, and it matters whether you were
                    // the best player on the roster or the contract that made
                    // the money balance, which is the thing a traded player
                    // cares about most. tradeStanding works out which of the
                    // three you were and the story is drawn to match.
                    const assetTier = tradeStanding({
                      elite: isElite,
                      seasonTier,
                      fanStatus: player.fanStatus || 0,
                      games: gp
                    });
                    // THE THIRD CLUB.
                    //
                    // A contender that wants him and can't fit his contract
                    // under the cap finds a third club, nearly always a
                    // rebuilding one, to hold back part of the salary for a
                    // pick: a club can retain up to half of a player's salary,
                    // and it holds back a quarter when that's enough. His pay
                    // doesn't change (the clubs split it between them), and
                    // the middle club never had him, so it's no grudge of his
                    // (see grudgeAgainst). A save from before the cap was kept
                    // does it for one big contract in five.
                    const bigContract = salary >= capFor(year) * 0.06;
                    const destRoom = tradeLg === 'NHL' && player.capSheets ? roomOf(destTeam.id) : null;
                    const needsHelp = destRoom !== null ? destRoom < salary : bigContract && Math.random() < 0.2;
                    let via = null;
                    if (!isAHL && tradeLg === 'NHL' && needsHelp) {
                       const others = pool.filter(t => t.id !== destTeam.id && t.id !== 'UNK');
                       const weakest = [...others]
                         .sort((x, y) => teamStrengthOf(player.leagueState, x.id) - teamStrengthOf(player.leagueState, y.id))
                         .slice(0, 8);
                       const mid = weakest[Math.floor(Math.random() * weakest.length)];
                       if (mid) {
                          const PICKS = ['a third-round pick', 'a fourth-round pick', 'a fourth-round pick', 'a fifth-round pick', 'a sixth-round pick'];
                          via = {
                            team: mid.id, league: 'NHL',
                            retained: destRoom !== null ? (destRoom >= salary * 0.75 ? 25 : 50) : Math.random() < 0.6 ? 50 : 25,
                            pick: PICKS[Math.floor(Math.random() * PICKS.length)]
                          };
                       }
                    }
                    const viaName = via ? getFullTeamName(via.team, 'NHL') : null;
                    const viaShare = via ? (via.retained === 50 ? 'half' : 'a quarter') : null;

                    let eventDesc = tradeStory({
                      standing: assetTier,
                      selling: isSelling,
                      market: tradeMarketOf(tradeLg),
                      junior: juniorLeagues.includes(tradeLg),
                      capped: ['NHL', 'ECHL', 'SPHL'].includes(tradeLg),
                      // The destination's position goes in the same sentence
                      // as the name of the club, because that is the sentence
                      // a player listens for.
                      destLine: via
                        ? `It took three clubs. The **${viaName}** are holding back ${viaShare} of your salary for ${via.pick}, and you're going to ${withTeamArticle(`**${getFullTeamName(destTeam.id, tradeLg)}**`, tradeLg)}. They're ${ordinal(destStandings)} in the standings and in a playoff spot.`
                        : `You've been traded to ${withTeamArticle(`**${getFullTeamName(destTeam.id, tradeLg)}**`, tradeLg)}. They're ${ordinal(destStandings)} in the standings and in a playoff spot.`,
                      seed: `${seed}|trade|${destTeam.id}`,
                      // The star or top-six forward coming back, made up once
                      // for this trade: a name and a line for the season so far.
                      incoming: (() => {
                        if (isSelling || (assetTier !== 'prize' && assetTier !== 'solid')) return null;
                        const prize = assetTier === 'prize';
                        // His age fits the league: a junior is 17 to 20, a college player
                        // 19 to 23, a pro in his prime 26 to 30.
                        const [lo, span] = juniorLeagues.includes(tradeLg) ? [17, 4] : tradeLg === 'NCAA' ? [19, 5] : [26, 5];
                        const man = makeMan(`in${Date.now()}`, { pos: ['C', 'LW', 'RW'][Math.floor(Math.random() * 3)], strength: prize ? 0.9 : 0.7, slot: 0, size: 7, league: tradeLg, age: lo + Math.floor(Math.random() * span) });
                        const gp = Math.round((LEAGUE_CONFIG[tradeLg]?.games || 82) * (0.62 + Math.random() * 0.08));
                        const ppg = prize ? 0.95 + Math.random() * 0.3 : 0.6 + Math.random() * 0.2;
                        return { name: man.name, age: man.age, gp, pts: Math.round(gp * ppg) };
                      })()
                    });
                    let eventTitle = pickFlavor((isFees ? TRANSFER_TITLE : TRADE_TITLE)[assetTier], `${seed}|${destTeam.id}`, 'tradeTitle');
                    let feedback = pickFlavor(TRADE_FEEDBACK, `${seed}|${destTeam.id}`, 'tradeFeedback');

                    if (isAHL && destTeam.ahlId) {
                        const ahlName = getFullTeamName(destTeam.ahlId, 'AHL');
                        targetTeamObj = { id: destTeam.ahlId, name: ahlName };
                        targetLg = 'AHL';
                        eventDesc = `Your NHL parent club traded your rights to the **${getFullTeamName(destTeam.id, 'NHL')}**. You have been assigned to their AHL affiliate, the **${ahlName}**. They're ${ordinal(destStandings)} in the NHL standings, but you won't be part of that playoff run yet.`;
                        eventTitle = 'YOUR RIGHTS HAVE MOVED';
                        feedback = `You packed your bags and reported to your new AHL club, the ${ahlName}.`;
                    }

                    // A no-trade clause stops a trade exactly as a no-movement
                    // clause does. The difference between them is waivers and
                    // the minors, which do not come into a deadline deal.
                    const clauseName = player.contract?.nmc ? 'No-Movement Clause' : 'No-Trade Clause';
                    const clauseShort = player.contract?.nmc ? 'NMC' : 'NTC';
                    if (player.contract?.nmc || player.contract?.ntc) {
                        setActiveEvent({
                           title: `🔒 WAIVE YOUR ${clauseName.toUpperCase()}?`,
                           // The club is not always struggling. A contender asking a
                           // player to waive a clause is asking him to be the price of
                           // somebody else's arrival, which is a different question.
                           desc: isSelling
                             ? `Your GM called you in. The season is gone and ${withTeamArticle(`**${getFullTeamName(destTeam.id, tradeLg)}**`, tradeLg)} have put a package on the table he can't ignore.${via ? ` It's a three-team deal: the **${viaName}** are retaining ${viaShare} of your salary so it fits.` : ''} You hold a ${clauseName}. Will you waive it?`
                             : `Your GM called you in. The club has a deal agreed with ${withTeamArticle(`**${getFullTeamName(destTeam.id, tradeLg)}**`, tradeLg)} for the player it has been chasing all year, and you're what they want back.${via ? ` It's a three-team deal: the **${viaName}** are retaining ${viaShare} of your salary so it fits.` : ''} You hold a ${clauseName}. Will you waive it?`,
                           choices: [
                              // showTeamCard gives this the full team card (logo, rank, perks and
                              // flaws) so the destination can be judged before waiving the clause.
                              { label: `Waive your ${clauseName}`, subLabel: 'Accept the trade and report to your new club.', isRisky: false, feedback: 'You waived your clause to chase a Cup elsewhere.', effect: { fanStatus: -10, ovr: 0, money: 0 }, action: 'ACCEPT_TRADE_DEADLINE',
                                ...(via ? { perks: [{ name: `Via the ${viaName}`, effect: `${via.retained}% retained` }] } : {}),
                                actionData: { teamObj: targetTeamObj, lg: targetLg, teamStandings: destStandings, madePlayoffs: destStandings <= playoffSpots, showTeamCard: true, ...(via ? { via } : {}) } },
                              { label: 'Veto the trade', subLabel: `Use your ${clauseName}. You're not going anywhere.`, isRisky: false, feedback: `You used your ${clauseShort}. The GM was frustrated, and you're staying put.`, effect: { fanStatus: 20, ovr: 0, rel: { coach: -15 } } }
                           ],
                           isTradeDeadlineEvent: true
                        });
                    } else {
                        setActiveEvent({
                           title: eventTitle,
                           desc: eventDesc,
                           choices: [
                              // No showTeamCard here on purpose: the trade has already happened and
                              // both choices go to the same club, so two identical team cards would
                              // just repeat the destination twice. These choices are about how you
                              // react, so they stay as plain choices with a subLabel.
                              { label: 'Embrace the fresh start', subLabel: 'Report on good terms and leave the bridge standing.', isRisky: false, feedback: feedback, effect: { fanStatus: 0, ovr: 0, money: 0 }, action: 'ACCEPT_TRADE_DEADLINE', actionData: { teamObj: targetTeamObj, lg: targetLg, teamStandings: destStandings, madePlayoffs: destStandings <= playoffSpots, ...(via ? { via } : {}) } },
                              { label: 'Trash your old GM to the press', subLabel: 'Burn the bridge and try to win over your new fan base.', isRisky: true, successChance: 0.4, successFeedback: 'The fans at your new club loved it. You arrived with a chip on your shoulder.', successEffect: { fanStatus: 20, ovr: 1, money: 0 }, failFeedback: 'You came off bitter and unprofessional, which isn\'t how anyone wants to arrive.', failEffect: { fanStatus: -20, ovr: -1, money: 0 }, action: 'ACCEPT_TRADE_DEADLINE', actionData: { teamObj: targetTeamObj, lg: targetLg, teamStandings: destStandings, madePlayoffs: destStandings <= playoffSpots, ...(via ? { via } : {}) } }
                           ],
                           isTradeDeadlineEvent: true
                        });
                    }
                    setScreen('event');
               } else if (res.partial) {
                   // Nobody called. The deadline passes and the season carries on
                   // from here, because this is March, not June.
                   handleTrain(null);
               } else {
                   setSeasonRecap(res.recap);
                   try {
                      runPostSeasonFlow(player.age, player.ovr, res.currentLg, res.currentTeam, res.madePlayoffs, seasonYear(player), standings);
                   } catch (e) {
                      // If postseason flow throws, log it and let the failsafe below rescue the click.
                      console.error('[TradeDeadlineScreen] runPostSeasonFlow threw:', e);
                   }
               }
             } finally {
                // FAILSAFE: no matter what happened above, release the lock and guarantee a
                // visible screen transition. If runPostSeasonFlow or the event branch already
                // set screen to something else, this leaves it alone. If they didn't (or threw),
                // this forces recap. Also always resets isProcessing so a stuck click can never
                // permanently lock the buttons on this screen.
                setTimeout(() => {
                   setIsProcessing(false);
                   setScreen(currentScreen => currentScreen === 'trade-deadline'
                  ? (res.partial ? 'preseason' : 'recap')
                  : currentScreen);
                }, 100);
             }
          };

          const handleTradeRequest = () => {
             if (isProcessing) return;
             setIsProcessing(true);
             _handleTradeRequest(
               { hasDemandedTrade, setHasDemandedTrade, unlockAchievement, player, setActiveEvent, setScreen },
               { res, playoffSpots }
             );
          };

          const handleTransferPortal = () => {
             if (isProcessing) return;
             setIsProcessing(true);
             _handleTransferPortal(
               { hasDemandedTrade, setHasDemandedTrade, unlockAchievement, player, setActiveEvent, setScreen },
               { res }
             );
          };

          return (
  <div className="w-full max-w-[420px] md:max-w-4xl lg:max-w-5xl mx-auto game-panel p-5 sm:p-8 mt-2 text-center relative overflow-hidden">
    {/* The club paints the whole panel: its colour along the top edge and
        washed in behind the title, with no card of its own inside it. */}
    <div className="absolute inset-x-0 top-0 h-[3px] z-10" style={{ backgroundColor: accent }} />
    <div
      className="absolute inset-x-0 top-0 h-40 z-0 pointer-events-none opacity-[0.14]"
      style={{ background: `radial-gradient(120% 100% at 50% 0%, ${accent} 0%, transparent 70%)` }}
    />

    <div className="relative z-10">
    <h2 className={`${TITLE_MD} mb-2`}>
      {isProgram ? 'THE STRETCH RUN' : isFees ? 'TRANSFER DEADLINE' : 'TRADE DEADLINE'}
    </h2>
    <p className="text-slate-300 mb-6 text-sm sm:text-base max-w-xl mx-auto leading-relaxed">
      {pickFlavor(SUBTITLE[isCollege ? 'college'
        : noMarket ? (juniorLeagues.includes(res.currentLg) ? 'noMarketJunior' : 'noMarketPro')
          : isProgram ? 'program' : outlookKey], seed, 'subtitle')}
    </p>

    {/* The club, its outlook and your place in it, straight on the panel. */}
    <div className="mb-7 max-w-lg mx-auto text-left">
      <div>
        <div className="flex items-center gap-3 mb-5">
          <div className="shrink-0">
            <TeamLogo teamId={res.currentTeam} league={res.currentLg || 'NHL'} isAHL={res.currentLg === 'AHL'} size="small" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm sm:text-base font-black text-white sports-font leading-tight uppercase tracking-wide break-words">
              {getFullTeamName(res.currentTeam, res.currentLg)}
            </h3>
            <span className="text-[9px] sm:text-[10px] font-bold uppercase tracking-widest block mt-1" style={{ color: accentText }}>
              {[leagueLabel(res.currentLg), teamData?.ncaaConf || teamData?.div].filter(Boolean).join(' · ')}
            </span>
          </div>
        </div>

        {/* The outlook is the one thing on this screen that changes what today
            means, so it gets the colour and the space rather than a grey label. */}
        <div
          className={`rounded-lg border px-4 py-3 ${isContender
            ? 'bg-[#22E748]/[0.07] border-[#22E748]/25'
            : isBottomTier
              ? 'bg-[#ef4444]/[0.07] border-[#ef4444]/25'
              : 'bg-[#F59E0B]/[0.07] border-[#F59E0B]/25'}`}
        >
          {/* The playoff position is the same fact as the standing, so it sits
              on the standing's line and the outlook beside it gets the full
              width. */}
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
              {isProgram ? 'WHERE YOU STAND' : 'TEAM OUTLOOK'}
            </p>
            <p className={`text-xl sm:text-2xl font-black sports-font uppercase leading-tight ${isContender ? 'text-[#22E748]' : isBottomTier ? 'text-[#ef4444]' : 'text-[#F59E0B]'}`}>
              {isProgram
                ? (isContender ? (noMarket ? 'PLAYOFF PACE' : 'TOURNAMENT PACE') : 'ON THE BUBBLE')
                : isContender ? 'BUYING / CONTENDING'
                  : isBottomTier ? 'SELLING / REBUILDING'
                    : 'UNDECIDED / ON THE EDGE'}
            </p>
            <p className="text-xs sm:text-sm font-bold uppercase text-slate-400 mt-0.5">
              #{standings} in {leagueWithArticle(res.currentLg)}
              {' · '}
              <span className={isContender ? 'text-[#22E748]' : 'text-[#ef4444]'}>
                {isCollege
                  ? (isContender ? 'In the field' : 'Outside the field')
                  : (isContender ? 'In playoffs' : 'Out of playoffs')}
              </span>
            </p>
          </div>
          {!isProgram && (
            <p className="text-[11px] sm:text-xs text-slate-400 font-sans leading-snug mt-2">
              {pickFlavor(outlookPool, seed, 'outlook')}
            </p>
          )}
        </div>

        {res.partial && (
          <div className="mt-6">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-2">
              YOUR SEASON SO FAR
            </p>
            {/* Each tile is as wide as what's in it, and the spare width is
                shared out after that, so a goalie's record (12-9-3, under a
                W-L-OTL label) stays on one line on a phone. Nothing in the row
                wraps, and a row of five sets its numbers a size smaller on a
                phone. */}
            <div className="flex gap-1.5 sm:gap-2">
              {seasonStats.map(s => (
                <div
                  key={s.label}
                  className={`flex-auto rounded-lg border px-1.5 sm:px-2 py-2 text-center ${s.lead
                    ? 'bg-[rgba(255,255,255,0.08)] border-[rgba(255,255,255,0.22)]'
                    : 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.07)]'}`}
                >
                  <p className={`font-black sports-font leading-none text-white tracking-tight whitespace-nowrap ${
                    String(s.value).length > 6 ? 'text-[15px] sm:text-base' : seasonStats.length >= 5 ? 'text-base sm:text-xl' : 'text-lg sm:text-xl'}`}>
                    {s.value}
                  </p>
                  <p className="text-[9px] font-black uppercase tracking-wider sm:tracking-widest text-slate-400 mt-1.5 leading-none whitespace-nowrap">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
            <p className="text-[11px] sm:text-xs text-slate-400 font-sans leading-snug mt-2">
              {pickFlavor((isProgram ? SEASON_AMATEUR : SEASON)[seasonTier], seed, 'season')}
            </p>
          </div>
        )}

        <div className={`grid gap-4 mt-6 ${showContract && showRumour ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'}`}>
          {showContract && (
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                YOUR CONTRACT
              </p>
              <p className={`text-base sm:text-lg font-black sports-font uppercase leading-tight ${isExpiring ? 'text-[#F59E0B]' : 'text-white'}`}>
                {isELC && <span className="text-[#3b82f6]">ELC · </span>}
                {isExpiring ? 'EXPIRING' : `${player.contract.years} ${player.contract.years === 1 ? 'YEAR' : 'YEARS'} LEFT`}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-sans leading-snug mt-0.5">
                {pickFlavor(CONTRACT[contractKey], seed, 'contract')}
              </p>
            </div>
          )}

          {showRumour && (
            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  THE RUMOUR MILL
                </p>
                {/* How loud it actually is. The screen already knew the odds and
                    only ever hinted at them in prose. */}
                <span className="flex gap-[3px] shrink-0" title={`${Math.round(tradeChance * 100)}% chance of being moved`}>
                  {[1, 2, 3, 4].map(n => (
                    <span
                      key={n}
                      className={`w-3 h-[3px] rounded-full ${n <= HEAT[rumourTier]
                        ? (HEAT[rumourTier] >= 3 ? 'bg-[#ef4444]' : 'bg-[#F59E0B]')
                        : 'bg-[rgba(255,255,255,0.1)]'}`}
                    />
                  ))}
                </span>
              </div>
              <p className={`text-base sm:text-lg font-black sports-font uppercase leading-tight ${HEAT[rumourTier] >= 3 ? 'text-[#ef4444]' : HEAT[rumourTier] === 2 ? 'text-[#F59E0B]' : 'text-slate-300'}`}>
                {rumour.label}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-sans leading-snug mt-0.5">
                {rumour.note}
              </p>
            </div>
          )}

          {!showContract && !showRumour && (
            <div>
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1">
                WHAT IS LEFT
              </p>
              <p className={`text-base sm:text-lg font-black sports-font uppercase leading-tight ${isContender ? 'text-white' : 'text-slate-300'}`}>
                {stakes.label}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-400 font-sans leading-snug mt-0.5">
                {stakes.note}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>

    <div className="flex flex-col sm:flex-row gap-3 justify-center max-w-md sm:max-w-lg mx-auto">
      <button
        onClick={handleSkip}
        className="btn-primary py-3.5 px-6 sm:px-8 rounded-xl sports-font tracking-widest text-lg w-full sm:w-auto flex-1 cursor-pointer"
      >
        {pickFlavor(ACTION[isProgram ? 'program' : outlookKey], seed, 'action')}
      </button>

      {/* The college equivalent of demanding a trade. A player who cannot be
          traded still has a way out, and the portal is the one that exists in
          his world. */}
      {isCollege && (
        <button
          onClick={handleTransferPortal}
          disabled={hasDemandedTrade}
          className={`py-3 px-6 sm:px-8 rounded-xl font-black sports-font tracking-widest transition-all w-full sm:w-auto flex-1 flex flex-col items-center justify-center gap-1.5 ${
            hasDemandedTrade
              ? 'btn-secondary cursor-not-allowed opacity-50'
              : 'btn-danger cursor-pointer'
          }`}
        >
          <span className="text-lg leading-none">{hasDemandedTrade ? 'NAME IS IN' : 'ENTER THE PORTAL'}</span>
          {!hasDemandedTrade && (
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.16em] uppercase leading-none opacity-80">
              Risky, no guarantees
            </span>
          )}
        </button>
      )}

      {canBeTraded && (
        <button
          onClick={handleTradeRequest}
          disabled={hasDemandedTrade}
          className={`py-3 px-6 sm:px-8 rounded-xl font-black sports-font tracking-widest transition-all w-full sm:w-auto flex-1 flex flex-col items-center justify-center gap-1.5 ${
            hasDemandedTrade
              ? 'btn-secondary cursor-not-allowed opacity-50'
              : 'btn-danger cursor-pointer'
          }`}
        >
          <span className="text-lg leading-none">{hasDemandedTrade ? 'REQUEST SUBMITTED' : isFees ? 'ASK TO LEAVE' : 'DEMAND TRADE'}</span>
          {!hasDemandedTrade && (
            <span className="text-[10px] sm:text-xs font-bold tracking-[0.16em] uppercase leading-none opacity-80">
              Risky
            </span>
          )}
        </button>
      )}
    </div>
    </div>
  </div>
);
})();
}