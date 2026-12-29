import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { getFullTeamName } from '../utils/appHelpers';
import { keptByClub } from '../utils/challenges';
import { isDefence } from '../utils/production';
import { LEAGUE_CONFIG, LEAGUE_LEVEL, deadlineInJanuary, getOpponentPool, getTeamData, juniorLeagues, nhlTeams, tradeMarketOf } from '../data/teams';
import { handleTradeRequest as _handleTradeRequest } from '../handlers/handleTradeRequest';
import { handleTransferPortal as _handleTransferPortal } from '../handlers/handleTransferPortal';
import { hasProContract as _hasProContract, isRestricted, withTeamArticle } from '../utils/gameHelpers';
import { ACTION, COLLEGE_STAKES, CONTRACT, OUTLOOK, RUMOUR, SEASON, SEASON_AMATEUR, STAKES, SUBTITLE, TRADE_FEEDBACK, TRADE_TITLE, TRANSFER_TITLE, inJanuary, pickFlavor as pickLine, tradeStanding, tradeStory } from '../data/deadlineFlavor';
import { Bit } from '../home/Strip';
import { Go, Page, Press, Story } from '../home/kit';
import { useLook } from '../home/look';
import { Board, Tile } from '../home/Tiles';
import { calm } from '../home/words';
import { capFor } from '../utils/contracts';
import { placeIn, projectedTable, teamStrengthOf } from '../utils/leagueState';
import { capRoom } from '../utils/capSheets';
import { isElc, seasonYear } from '../utils/season';
import { leagueWithArticle, ordinal } from '../utils/format';
import { makeMan } from '../utils/roster';

export default function TradeDeadlineScreen() {
  const [isProcessing, setIsProcessing] = useState(false);
  const { advanceToOffseason, handleTrain, hasDemandedTrade, pendingSeasonResult, player, runPostSeasonFlow, setActiveEvent, setHasDemandedTrade, setScreen, setSeasonRecap, unlockAchievement } = useAppContext();
  const look = useLook();
  return (() => {
          const res = pendingSeasonResult;
          if (!res || !res.recap) {
             return (
               <Page className="p-4 web:p-10"><Go onClick={() => advanceToOffseason()}>Carry On</Go></Page>
             );
          }
          
          const january = deadlineInJanuary(res.currentLg);
          const pickFlavor = (pool, seed, salt) => pickLine(january ? inJanuary(pool) : pool, seed, salt);
          // Whether this league moves players at its deadline at all, and how: trades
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
            : keptByClub(player) ? 0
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

          // His season so far, in the numbers his position is judged by.
          const rc = res.recap;
          const gaa = gp > 0 ? (((rc.shots || 0) - (rc.saves || 0)) / gp).toFixed(2) : '0.00';
          const points = (rc.g || 0) + (rc.a || 0);
          const seasonStats = [{ v: gp, l: 'Games' }, ...(player.pos === 'G' ? [
            { v: `${rc.wins || 0}-${rc.losses || 0}-${rc.otl || 0}`, l: 'Record' },
            { v: ((rc.saves || 0) / Math.max(1, rc.shots || 0)).toFixed(3).replace('0.', '.'), l: 'Save %' },
            { v: gaa, l: 'GAA' }, { v: rc.sho || 0, l: 'Shutouts' }
          ] : isDefence(player.pos) ? [
            { v: rc.g || 0, l: 'Goals' }, { v: points, l: 'Points' }, { v: rc.blk || 0, l: 'Blocks' },
            rc.avgToi && { v: `${Math.floor(rc.avgToi)}:${String(Math.round((rc.avgToi % 1) * 60)).padStart(2, '0')}`, l: 'Ice Time' }
          ] : [
            { v: rc.g || 0, l: 'Goals' }, { v: points, l: 'Points' },
            player.pos === 'C' ? rc.fot > 0 && { v: `${(((rc.fow || 0) / rc.fot) * 100).toFixed(1)}%`, l: 'Faceoffs' } : rc.sog > 0 && { v: `${(((rc.g || 0) / rc.sog) * 100).toFixed(1)}%`, l: 'Shooting' }
          ])].filter(Boolean);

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
          const independent = getTeamData(res.currentTeam, res.currentLg)?.ncaaConf === 'Independent';
          // The bubble is the few places just outside. Further back than that he's a long way off.
          const onBubble = standings <= playoffSpots + Math.max(2, Math.round(playoffSpots / 2));
          const stakes = isCollege && !isContender && !independent ? COLLEGE_STAKES[onBubble ? 'bubble' : 'back'] : pickFlavor(STAKES[isContender ? 'inRace' : 'outOfRace'], seed, 'stakes');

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
                        const gp = Math.round((LEAGUE_CONFIG[tradeLg]?.games || 82) * ((january ? 0.52 : 0.62) + Math.random() * 0.08));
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
                           move: { from: { team: res.currentTeam, league: currentLg }, to: { team: targetTeamObj.id, league: targetLg } },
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
                   // from here.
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

          const where = `${ordinal(standings)} in ${leagueWithArticle(res.currentLg)}`;
          const outlook = isProgram ? (isContender ? (noMarket ? 'Playoff Pace' : 'Tournament Pace') : onBubble ? 'On the Bubble' : 'Off the Pace')
            : isContender ? 'Buying' : isBottomTier ? 'Selling' : 'Undecided';
          const spot = isCollege ? (isContender ? 'in the field' : onBubble ? 'just outside the field' : 'a long way outside the field') : isContender ? 'in a playoff spot' : 'out of the playoffs';
          const contractLine = contractKey === 'expiring' && res.currentLg === 'NHL' && !isRestricted(player)
            ? 'On July 1 you’re a free agent, and any club can sign you.' : pickFlavor(CONTRACT[contractKey], seed, 'contract');
          const tiles = [
            { label: isProgram ? 'Where You Stand' : 'Your Club', big: outlook, line: `You’re ${where}, ${spot}.${isProgram ? '' : ` ${pickFlavor(outlookPool, seed, 'outlook')}`}` },
            showRumour && { kind: 'main', label: 'The Rumour Mill', big: calm(rumour.label), line: rumour.note, heat: HEAT[rumourTier] },
            showContract && { kind: 'pale', label: 'Your Contract', big: isExpiring ? 'Expiring' : `${player.contract.years} ${player.contract.years === 1 ? 'Year' : 'Years'} Left`, line: contractLine },
            { kind: 'deep', label: 'What’s Left', big: calm(stakes.label), line: stakes.note }
          ].filter(Boolean);
          // One of them leads: the rumour mill, or the first where there's none.
          const lead = Math.max(0, tiles.findIndex(t => t.kind === 'main'));
          tiles.unshift(...tiles.splice(lead, 1));
          tiles.forEach((t, i) => { t.kind = i ? (t.kind === 'deep' ? 'pale' : undefined) : 'deep'; });
          const leave = isCollege ? [handleTransferPortal, hasDemandedTrade ? 'Your Name Is In' : 'Enter the Portal']
            : canBeTraded && [handleTradeRequest, hasDemandedTrade ? 'Request Submitted' : isFees ? 'Ask to Leave' : 'Demand a Trade'];

          return (
            <Page>
              <Board look={look} className="web:grid-cols-2" foot={(
                <div className="flex flex-col-reverse web:flex-row gap-2">
                  {leave && (hasDemandedTrade ? <p className="web:w-[210px] shrink-0 min-h-14 flex items-center justify-center text-center text-[17px] font-bold bg-[#C9D3DE] text-[#46505C] px-4">{leave[1]}</p>
                    : <Press onClick={leave[0]} className="web:w-[210px] shrink-0 !min-h-[60px] !text-left"><span className="w-fit mb-1.5 block px-2 pt-0.5 pb-1 bg-bad text-white text-[14px] leading-none font-extrabold">Risky</span>{leave[1]}</Press>)}
                  <Go onClick={handleSkip}>{calm(pickFlavor(ACTION[isProgram ? 'program' : outlookKey], seed, 'action'))}</Go>
                </div>
              )} story={(
                <Story look={look} team={res.currentTeam} league={res.currentLg} size={64}
                       title={isProgram ? 'The Stretch Run' : isFees ? 'Transfer Deadline' : 'Trade Deadline'}
                       after={res.partial && (
                         <div className="mt-4 web:mt-6 flex gap-6 web:gap-8">{seasonStats.map(b => <Bit key={b.l} {...b} />)}</div>
                       )}>
                  {pickFlavor(SUBTITLE[isCollege ? 'college' : noMarket ? (juniorLeagues.includes(res.currentLg) ? 'noMarketJunior' : 'noMarketPro') : isProgram ? 'program' : outlookKey], seed, 'subtitle')}
                  {res.partial ? ` ${pickFlavor((isProgram ? SEASON_AMATEUR : SEASON)[seasonTier], seed, 'season')}` : ''}
                </Story>
              )}>
                {tiles.map(({ heat, ...t }, i) => (
                  <Tile key={t.label} look={look} {...t} size={i ? 'text-[20px] web:text-[25px]' : 'text-[30px] web:text-[56px]'} className={`${i ? 'max-web:order-3 web:min-h-[160px]' : 'max-web:order-1 web:min-h-[220px]'} ${!i || (tiles.length % 2 === 0 && i === tiles.length - 1) ? 'web:col-span-2' : ''} ${!i || i % 2 === 0 || i === tiles.length - 1 ? 'web:bleed-right web:!pr-10' : ''}`}>
                    {/* How loud it is: the screen knows the odds. */}
                    {heat && <div role="img" aria-label={`${Math.round(tradeChance * 100)}% chance of being moved`} className="mt-3 flex gap-[3px]">{[1, 2, 3, 4].map(n => <span key={n} className={`h-3 web:h-4 flex-1 ${n <= heat ? 'bg-picked' : 'bg-current/25'}`} />)}</div>}
                  </Tile>
                ))}
              </Board>
            </Page>
          );
        })();
}
