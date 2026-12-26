import { ahlTeams, nhlTeams, echlTeams, sphlTeams, j20Teams, u20Teams, getOpponentPool, getTeamData, isAmateurLeague, euroLeagues, countryProLeagues, findClubLeague, LEAGUE_COUNTRY, nhlFarmLeagues, nhlAndAhl } from '../data/teams';
import { agencyLift, hasStaff } from '../utils/staff';
import { arbitrationEligible, elcYears, gamesInLeague, getTransferImpact, isNhlFreeAgentEligible, isRestricted, isUnsignedPick, onNhlContract, rightsExpiryYear } from '../utils/gameHelpers';
import { nhlGamesIn } from '../utils/rosterMoves';
import { withOfferPerks } from '../data/offerPerks';
import { getRole } from '../utils/appHelpers';
import { clubOutlookOf, placeIn, projectedTable, teamStrengthOf } from '../utils/leagueState';
import { leagueMinimumFor, nhlMarketValue } from '../utils/contracts';
import { veteranBonuses } from '../utils/bonuses';
import { elcSalaryFor } from '../utils/season';
import { playedInLeagues } from '../utils/clubs';
import { capFit } from '../utils/capSheets';
import { keptByClub } from '../utils/challenges';
import { rateSeason } from '../utils/production';

// A club's projected finish, read out of one table for the whole league.
// Ranking every club against every other club once means two clubs can never
// both be projected eleventh: a position is a position.
const standingFromStrength = (leagueState, teamId) => {
  const table = projectedTable(leagueState, nhlTeams || []);
  return placeIn(table, teamId) ?? Math.round(((nhlTeams || []).length || 32) / 2);
};

// WHETHER HIS CLUB WANTS HIM BACK.
//
// null means it does. Otherwise the reason it doesn't: he's a problem in the
// room, the club can't fit what he's worth under the cap, a restricted player
// in the minors it won't qualify, a fringe player it lets go, or a veteran
// it's moving on from. Decided once, either here in July or during his last
// season (see handleTrain), so the hints he's had all year and the summer
// agree. room is the most the club could pay him, moving a contract if it
// had to, and ask what he's worth (see capFit).
export function clubVerdict(player, { isRFA, coachTrust, room = null, ask = 0 }) {
  if (coachTrust < 30 && player.ovr < 88 && Math.random() < 0.75) return 'room';
  if (keptByClub(player)) return !isRFA && room !== null && ask > room ? 'cap' : null;
  // A restricted player is kept anyway, on less (see generateOffers).
  if (!isRFA && room !== null && ask > room && Math.random() < 0.85) return 'cap';
  // A club qualifies the restricted players it means to keep. One who
  // spent the year in the minors and isn't close to a job up top often
  // isn't qualified at all, and becomes unrestricted.
  if (isRFA && nhlGamesIn((player.seasonHistory || []).slice(-1)[0]) < 20 && player.ovr < 70
      && Math.random() < (coachTrust > 75 ? 0.35 : 0.55)) return 'unqualified';
  // High trust saves a fringe player from being cut.
  if (player.ovr < 65 && Math.random() > (coachTrust > 75 ? 0.85 : 0.60)) return 'fringe';
  if (!isRFA && Math.random() > 0.70 && player.ovr < 85 && coachTrust < 70) return 'direction';
  return null;
}

// HOW HE PLAYED FOR THEM. His grade with this club over the seasons he has
// just spent there, up to three, on the recap's 1 to 10 scale, or null if he
// barely played for it.
function formWith(player, team, league) {
  const hist = player.seasonHistory || [];
  const run = [];
  for (let i = hist.length - 1; i >= 0 && run.length < 3; i--) {
    const s = hist[i];
    if (s.team !== team || s.league !== league) break;
    if ((s.games || 0) >= 15) run.push(s);
  }
  if (!run.length) return null;
  const grades = run.map(s => rateSeason({
    league, pos: player.pos, games: s.games, g: s.goals || 0, a: s.assists || 0, pm: s.plusMinus || 0,
    blk: s.blocks ?? null, saves: s.saves || 0, shots: s.shots || 0, toi: s.toi ?? null
  }));
  return grades.reduce((a, b) => a + b, 0) / grades.length;
}

export function generateOffers(ctx, isTradeRequest = false, overrideTeam = null, overrideLeague = null, opts = {}) {
  const { currentYear, player, setEventFeedback, setFreeAgencyOffers, setScreen } = ctx;

    // The backstop. Every caller is meant to have done the gating, and this
    // stops any that hasn't from handing an amateur a page of NHL contract
    // offers. A trade request is a different thing and is exempt. Returns
    // false so the caller can carry on with the offseason instead of stalling
    // on a screen that should never have opened.
    // AN UNSIGNED PICK BETWEEN CONTRACTS IN EUROPE.
    //
    // He isn't a free agent in the NHL sense. One club holds his NHL rights,
    // so it's the only NHL club that can offer him anything, and no AHL club
    // can sign him out from under it. His summer is a choice between a new
    // deal in Europe (his own club, or another) and that club's entry-level
    // contract, if it offers one.
    const rightsHeld = isUnsignedPick(player);
    if (!isTradeRequest && !opts.europeOnly && rightsHeld && euroLeagues.includes(overrideLeague || player.league)) {
      const lg = overrideLeague || player.league;
      const home = overrideTeam || player.team;
      const PAY = { KHL: 1.9, SHL: 1.0, SWISS: 1.35, LIIGA: 0.92, DEL: 1.05, CZECH: 0.8, ICEHL: 0.85, SLOVAK: 0.7 };
      const base = 110000 + Math.max(0, (player.ovr || 50) - 55) * 10500;
      const euroOffer = (team, league, type, state) => ({
        team, league, type, state, fanHit: type === 'EXTENSION' ? 10 : 0, role: 'Pro Roster', rightsSummer: true,
        salary: Math.round((base * (PAY[league] ?? 0.55) * (0.85 + Math.random() * 0.3)) / 5000) * 5000,
        years: 1 + Math.floor(Math.random() * 2)
      });
      const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
      const rightsOffers = [euroOffer(home, lg, 'EXTENSION', 'Current Club')];
      // Another club in his league, and one from the tier above or below at
      // home when there is one.
      const sameLeague = (getOpponentPool(lg) || []).filter(t => t.id !== home);
      if (sameLeague.length) rightsOffers.push(euroOffer(pickOne(sameLeague).id, lg, 'FREE AGENCY', 'Europe'));
      const ladder = countryProLeagues(LEAGUE_COUNTRY[lg]);
      const near = ladder[ladder.indexOf(lg) + ((player.ovr || 0) >= 66 ? -1 : 1)];
      const nearPool = near ? (getOpponentPool(near) || []) : [];
      if (nearPool.length) rightsOffers.push(euroOffer(pickOne(nearPool).id, near, 'FREE AGENCY', 'Europe'));
      // The drafting club, when it thinks he's ready.
      if ((player.ovr || 0) >= (player.pos === 'G' ? 63 : 65)) {
        rightsOffers.push({
          team: player.rights, league: 'NHL', type: 'ENTRY-LEVEL CONTRACT', state: 'Holds your rights',
          salary: elcSalaryFor(currentYear), years: elcYears(player.age), role: getRole(elcSalaryFor(currentYear), { ...player, league: 'NHL' }), elc: true,
          fanHit: 10, rightsSummer: true, rightsUntil: rightsExpiryYear(player)
        });
      }
      setFreeAgencyOffers(rightsOffers.map(o => withOfferPerks(o, { maxPerks: 2, maxFlaws: 2, pos: player.pos })));
      setScreen('transfer');
      return true;
    }

    if (!isTradeRequest && !opts.europeOnly && !isNhlFreeAgentEligible(player, ctx.safeJuniorLeagues)) {
       return false;
    }

    // A farewell tour in Europe.
    //
    // It is the last decision of a career and it ought to be a decision, so it
    // opens the market, with nothing on the board but European clubs.
    if (opts.europeOnly) {
      // Ranked by how hard the league is to get into, hardest first. A faded
      // veteran is not signing in the KHL, but Slovakia, Austria and the Czech
      // league will all take a former NHL player who can still skate, and the
      // old flat list offered every one of them to everybody.
      //
      // The second tiers are the other end of it: they'll take anyone, and a
      // player good enough for a top league doesn't hear from them (maxOvr).
      // Pools are read live, because promotion and relegation move clubs.
      const EURO = [
        { lg: 'KHL', pay: 1.9, minOvr: 74 },
        { lg: 'SHL', pay: 1.00, minOvr: 70 },
        { lg: 'SWISS', pay: 1.35, minOvr: 68 },
        { lg: 'LIIGA', pay: 0.92, minOvr: 65 },
        { lg: 'DEL', pay: 1.05, minOvr: 61 },
        { lg: 'CZECH', pay: 0.80, minOvr: 57 },
        { lg: 'ICEHL', pay: 0.85, minOvr: 50 },
        { lg: 'SLOVAK', pay: 0.70, minOvr: 0 },
        { lg: 'VHL', pay: 0.65, minOvr: 0, maxOvr: 72 },
        { lg: 'ALLSV', pay: 0.55, minOvr: 0, maxOvr: 70 },
        { lg: 'SL', pay: 0.70, minOvr: 0, maxOvr: 68 },
        { lg: 'DEL2', pay: 0.55, minOvr: 0, maxOvr: 68 },
        { lg: 'EIHL', pay: 0.50, minOvr: 0, maxOvr: 70 },
        { lg: 'MESTIS', pay: 0.40, minOvr: 0, maxOvr: 66 },
        { lg: 'MAGNUS', pay: 0.45, minOvr: 0, maxOvr: 66 },
        { lg: 'METAL', pay: 0.45, minOvr: 0, maxOvr: 64 },
        { lg: 'EHL', pay: 0.45, minOvr: 0, maxOvr: 64 },
        { lg: 'ALPS', pay: 0.40, minOvr: 0, maxOvr: 62 }
      ].map(e => ({ ...e, pool: (getOpponentPool(e.lg) || []).filter(t => t.id !== player.team) }))
        // A player leaving a relegated club is looking for a top league, not
        // another second tier.
        .filter(e => e.pool.length && !(opts.reason === 'relegation' && e.maxOvr));

      // The name on the back of the sweater is worth something over there. A
      // long NHL career gets a club to pick up the phone it would not have
      // picked up for the same player with the same rating and no history.
      const nhlGames = player.stats?.nhl?.games || 0;
      const standing = player.ovr + (nhlGames >= 500 ? 6 : nhlGames >= 200 ? 4 : nhlGames >= 40 ? 2 : 0);

      // Who would actually call. Below the bottom of the board there is always
      // somewhere to play, so the list is topped up from the least fussy
      // leagues rather than left short: a market that opens with nothing on it
      // is the bug this whole screen exists to avoid.
      const within = EURO.filter(e => standing >= e.minOvr && standing <= (e.maxOvr ?? 999));
      const spare = EURO.filter(e => standing < e.minOvr).sort((a, b) => a.minOvr - b.minOvr);
      const count = Math.min(EURO.length, standing >= 78 ? 5 : standing >= 68 ? 4 : 3);
      const board = [...within.sort(() => 0.5 - Math.random()), ...spare];
      const picked = board.slice(0, count);
      const base = 110000 + Math.max(0, standing - 55) * 10500;

      const euroOffers = picked.map(entry => {
        const club = entry.pool[Math.floor(Math.random() * entry.pool.length)];
        const salary = Math.round((base * entry.pay * (0.85 + Math.random() * 0.35)) / 5000) * 5000;
        return {
          team: club.id,
          league: entry.lg,
          salary,
          years: 1 + Math.floor(Math.random() * 2),
          role: (player.age || 0) >= 32 ? 'Veteran Leader' : 'Pro Roster',
          fanHit: 0,
          state: 'Europe',
          // A farewell tour rather than a way out of a relegated club, so the
          // screen keeps the option to retire under the offers.
          ...(opts.reason === 'relegation' ? {} : { twilight: true })
        };
      });

      // THE CLUB HE STARTED WITH. A career that began in Europe ends with a
      // call from home: the club he first played for, or the men's team of
      // the junior club he came up through, wherever it plays now.
      const first = (player.seasonHistory || [])[0];
      const country = first && LEAGUE_COUNTRY[first.league];
      if (opts.reason !== 'relegation' && country) {
        const firstClub = getTeamData(first.team, first.league);
        const homeId = firstClub?.seniorId || first.team;
        const homeLeague = findClubLeague(homeId, countryProLeagues(country));
        if (homeLeague && homeId !== player.team) {
          const entry = EURO.find(e => e.lg === homeLeague);
          const best = Math.max(0, ...euroOffers.map(o => o.salary));
          const salary = Math.round(Math.max(best, base * (entry?.pay || 0.6)) * 1.1 / 5000) * 5000;
          euroOffers.unshift({
            team: homeId,
            league: homeLeague,
            salary,
            years: 1 + Math.floor(Math.random() * 2),
            role: 'Veteran Leader',
            fanHit: 0,
            state: 'Coming home',
            twilight: true,
            perks: [{ text: '🏠 Where it started (+50 Fans)', fanStatus: 50, ovr: 0, money: 0, color: 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30' }]
          });
          if (euroOffers.length > count) euroOffers.splice(count, 1);
        }
      }

      setFreeAgencyOffers(euroOffers.map(o => withOfferPerks(o, { pos: player.pos })));
      if (setEventFeedback) {
        setEventFeedback(opts.reason === 'relegation'
          ? 'Your agent made some calls. These are the clubs that want you.'
          : 'Your agent made some calls. These are the clubs that want a veteran presence.');
      }
      setScreen('transfer');
      return true;
    }

    // Safely extract the team ID in case it was accidentally passed as an object
    let rawTeam = overrideTeam || player.team;
    let actingTeam = typeof rawTeam === 'object' && rawTeam !== null ? (rawTeam.id || rawTeam.team || rawTeam.name || 'UNK') : rawTeam;
    let actingLeague = overrideLeague || player.league; 
    
    // Establish an internal rights variable that travels with the player during a trade
    let currentRights = player.rights;

    // WHO HE BELONGS TO. A player in the minors on an NHL deal belongs to the
    // parent club, and that is who gets to extend him. One on an AHL deal
    // belongs to nobody once it ends: the AHL club can re-sign him, and every
    // NHL club can bid. See onNhlContract.
    if (nhlFarmLeagues.includes(actingLeague) && onNhlContract({ ...player, league: actingLeague })) {
       let parent = (nhlTeams || []).find(t => t.ahlId === actingTeam || t.echlId === actingTeam || t.id === actingTeam);
       
       if (!parent && currentRights) {
           parent = (nhlTeams || []).find(t => t.id === currentRights);
       }

       if (parent) {
           actingTeam = parent.id;
           actingLeague = 'NHL';
           currentRights = parent.id; // Sync rights to the actual NHL parent
       }
    } else if (actingLeague === 'NHL' && actingTeam !== 'UNK') {
       currentRights = actingTeam; // Sync rights to the active NHL club
    }

    // A top agency lifts every number a little. See utils/staff.
    const multi = agencyLift(player);

    const leagueMinimum = leagueMinimumFor(currentYear);

    let baseSalary;
    let maxYears;
    let minYears = 1; // NEW: Ensure bridge deals don't roll 1-year terms
    // The comparables this round of offers was priced from, carried onto every
    // offer so the negotiation screen can show the player who he is being
    // measured against rather than just the number that came out.
    let market = null;

    const isRFA = actingLeague === 'NHL' && isRestricted({ ...player, league: 'NHL' });
    const canArbitrate = isRFA && arbitrationEligible(player);

    // Force NHL logic if actingLeague is NHL. Impossible to get $165k here.
    if (actingLeague === 'NHL') {
      // WHAT HE IS WORTH, AND WHO SAYS SO.
      //
      // His recent form priced against the classmates who are actually playing
      // in this league, so there are names and numbers behind the figure. See
      // utils/contracts.js for the whole of it.
      //
      // The agent takes his cut of the argument: multi is the club's appetite
      // and the player's reputation moves it too. The price itself, including
      // the restricted free agent's discount and the maximum contract, comes
      // from nhlMarketValue, so every other offer in the game that quotes him
      // a salary gets the same number.
      const mv = nhlMarketValue(player, currentYear, {
        agentMulti: multi, minimum: leagueMinimum,
        rfa: isRFA ? { canArbitrate } : null
      });
      market = mv.market;
      const tier = mv.tier;
      baseSalary = mv.salary;
      maxYears = tier.maxYears;
      if (isRFA) minYears = tier.rfaMinYears;

      if (player.age >= 37) {
         maxYears = Math.min(maxYears, 1);
         minYears = 1;
      } else if (player.age >= 35) {
         maxYears = Math.min(maxYears, 2);
      } else if (player.age >= 32) {
         maxYears = Math.min(maxYears, 4);
      }
      minYears = Math.min(minYears, maxYears);
    } else {
      // Minor league / amateur fallback pay
      baseSalary = (leagueMinimum + (Math.random() * 150000)) * multi;
      maxYears = 3; 
    }

    baseSalary = Math.max(leagueMinimum, Math.round(baseSalary / 25000) * 25000);
    let offers = [];
    
    const isAmateurGraduating = isAmateurLeague(actingLeague);
    
    const coachTrust = player.relationships?.coach ?? 50;
    let teamDidNotExtend = false;
    // Where he stands with his own club, carried onto the offers so the
    // screen can tell him.
    const form = formWith(player, actingTeam, actingLeague);
    let ownVerdict = null;

    // The club that just bought him out isn't bidding to have him back.
    const cutBy = player.rightsLapsedBy && player.rightsLapsedBy === actingTeam;
    if (cutBy && !isTradeRequest) { teamDidNotExtend = true; ownVerdict = 'bought'; }

    if (!isTradeRequest && !isAmateurGraduating && !cutBy) {
      // Decided during his last season if the club already let him know.
      const planned = player.storylines?.clubIntent;
      const ownFit = actingLeague === 'NHL' ? capFit(player.capSheets, actingTeam, currentYear, baseSalary) : null;
      let verdict = planned && planned.team === actingTeam && planned.salary === (player.contract?.salary || 0)
        ? planned.verdict
        : clubVerdict(player, { isRFA, coachTrust, room: ownFit?.room == null ? null : ownFit.most, ask: baseSalary });
      // A European club keeps a veteran for what he has just done for it.
      // Played well, and it wants him back whatever it thought before; played
      // badly, and it may well let him go.
      if (euroLeagues.includes(actingLeague) && form !== null) {
        if (form >= 6.5 && verdict !== 'room') verdict = null;
        else if (!verdict && form < 5 && Math.random() < (form < 4 ? 0.8 : 0.45)) verdict = 'form';
      }
      ownVerdict = verdict;
      if (verdict === 'form') {
         setEventFeedback("Your club didn't like what it saw from you this year and won't offer a new contract. You're going to the open market.");
         teamDidNotExtend = true;
      } else if (verdict === 'room') {
         setEventFeedback("The front office thinks you're a problem in the room, and they have told your agent there will be no extension. You're going to the open market.");
         teamDidNotExtend = true;
      } else if (verdict === 'unqualified') {
         setEventFeedback("Your club didn't send you a qualifying offer. You're an unrestricted free agent.");
         teamDidNotExtend = true;
      } else if (verdict === 'fringe') {
         setEventFeedback(isRFA ? "Your club didn't send you a qualifying offer. You're an unrestricted free agent." : "Your club decided not to offer you a new contract. You're an unrestricted free agent.");
         teamDidNotExtend = true;
      } else if (verdict === 'direction') {
         setEventFeedback("Your club has decided to go in a different direction and won't offer you a new contract. You're heading to the open market.");
         teamDidNotExtend = true;
      } else {
         // QUALIFYING OFFER MATH
         let qoSalary = baseSalary;
         if (isRFA && player.contract?.salary) {
             const prev = player.contract.salary;
             if (prev <= 660000) qoSalary = prev * 1.10;
             else if (prev <= 1000000) qoSalary = Math.min(1000000, prev * 1.05);
             else qoSalary = prev;
         }

         // Generate the Current Club offer.
         // Your own club's standing, from the same source every other offer
         // reads, so an extension and a rival offer can't describe the same
         // club differently.
         const currentClubStanding = actingLeague === 'NHL' ? standingFromStrength(player.leagueState, actingTeam) : null;
         let ccState = 'Current Club';
         if (actingLeague === 'NHL') {
             ccState = clubOutlookOf(player.leagueState, actingTeam, 'NHL').label;
         } else if (player.league === 'AHL' || player.ovr < 75) {
             ccState = 'Two-Way Contract';
         }

         // A restricted player his club can't afford at full price is kept on
         // a short deal for what it can pay, which is how a squeezed club
         // bridges its kids.
         const bridged = isRFA && ownFit && ownFit.room !== null && baseSalary > ownFit.most;
         // An unrestricted player it wants and can't afford still gets its
         // best offer, however light: whatever it can fit, on a short deal.
         const squeezed = verdict === 'cap';
         const fitPay = ownFit?.most != null ? ownFit.most : baseSalary * 0.6;
         const extSalary = bridged || squeezed ? Math.max(leagueMinimum, Math.min(baseSalary, Math.floor(fitPay / 25000) * 25000)) : baseSalary;
         if (squeezed) setEventFeedback("Your club wants you back but can't fit what you're worth under the cap. The GM told your agent this is the best they can do.");

         // 1. Generate the true Fair-Market Extension (for everyone)
         offers.push({
           team: actingTeam,
           league: actingLeague,
           type: 'EXTENSION', // FIX: Forces the UI to actually render this fair-market offer!
           // Never under the qualifying offer: he could simply take that.
           salary: actingLeague !== 'NHL' ? Math.max(85000, Math.floor(baseSalary * 0.15))
             : isRFA ? Math.max(extSalary, Math.round(qoSalary / 25000) * 25000) : extSalary,
           years: bridged || squeezed ? Math.min(maxYears, 2) : maxYears,
           // A two-way deal for a player in the minors or below an NHL job. It was
           // anyone under 75, which sent NHL regulars' extensions to the AHL.
           role: actingLeague !== 'NHL' ? 'Pro Roster' : ((player.league === 'AHL' || player.ovr < (player.pos === 'G' ? 75 : 68)) ? 'Two-Way Deal (AHL Start)' : getRole(baseSalary, { ...player, league: 'NHL' })),
           fanHit: 10,
           state: ccState,
           standing: currentClubStanding,
           // His own club, and they hold his rights: he can refuse and hold out.
           ...(isRFA ? { rfaHoldout: true } : {})
         });

         // 2. Inject the bare-minimum Qualifying Offer (Legal requirement for RFAs)
         if (isRFA) {
             offers.push({
               team: actingTeam,
               league: actingLeague,
               type: 'QUALIFYING OFFER',
               salary: qoSalary,
               // Whether he can take the club to a hearing instead.
               arbitration: canArbitrate,
               years: 1, // QOs are strictly 1-year deals
               // A qualifying offer is two-way only for a player who hasn't
               // been an NHL regular. Under the CBA it's one-way after 180 NHL
               // games in the last three seasons (60 a year), and the role is
               // what the sim deploys him by, so every RFA who took his QO
               // spent the next season on the AHL-start multiplier.
               role: (player.seasonHistory || []).slice(-3).reduce((n, s) => n + gamesInLeague(s, 'NHL'), 0) >= 180
                 ? getRole(qoSalary, { ...player, league: 'NHL' }) : 'Two-Way Deal',
               fanHit: 0,
               state: ccState,
               standing: currentClubStanding
             });
         }

         // THE HOMETOWN DISCOUNT.
         //
         // Taking less to stay is something a player does for a club that
         // means something to him: the one that drafted him, or the one he
         // grew up cheering for (see utils/boyhood.js). The club that drafted
         // him still has to be one whose fans love him; the boyhood club
         // doesn't. RFAs can take it too, signing long-term for less to help
         // the cap.
         const discountReason = actingLeague !== 'NHL' ? null
           : actingTeam === player.boyhoodTeam ? 'boyhood'
             : actingTeam === player.draftTeam && (player.fanStatus || 0) >= 600 ? 'drafted'
               : null;
         // A squeezed club can only take him at a discount it can still fit.
         if (discountReason && !(squeezed && baseSalary * 0.65 > fitPay)) {
             // We base the cut on the TRUE baseSalary, regardless of if the QO inflated the perceived baseline.
             const discountSalary = Math.max(leagueMinimum, Math.round((baseSalary * 0.65) / 25000) * 25000);
             offers.push({
                 team: actingTeam,
                 league: actingLeague,
                 type: 'HOMETOWN DISCOUNT',
                 discountReason,
                 salary: discountSalary,
                 years: Math.min(8, Math.max(5, maxYears + 2)), // Guaranteed long-term security
                 role: getRole(baseSalary, { ...player, league: 'NHL' }),
                 fanHit: 100, // Massive loyalty boost
                 state: 'Staying Put',
                 nmc: true, // Rewarded with a No-Movement Clause
                 perks: [{ text: '🔒 Absolute Loyalty (+100 Fans)', fanStatus: 100, ovr: 0, money: 0, color: 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30' }]
             });
         }

         // Holding out isn't an offer the club makes. It's what he does when
         // he won't sign theirs, from the negotiation on the extension. See
         // startHoldout in App.
      }
    }

    if (isRFA && !teamDidNotExtend && !isTradeRequest && !isAmateurGraduating) {
      if (player.ovr >= 82 && Math.random() < 0.25) {
        // Only a club with the room to pay him can sign an offer sheet.
        const osSalary = Math.min(13500000, Math.round((baseSalary * 1.3) / 25000) * 25000);
        const pool = (nhlTeams || []).filter(t => t.id !== actingTeam
          && capFit(player.capSheets, t.id, currentYear, osSalary).room >= osSalary);
        if (pool.length > 0) {
          const offerSheetTeam = pool[Math.floor(Math.random() * pool.length)].id;
          offers.push({
            team: offerSheetTeam, league: 'NHL', type: 'OFFER SHEET',
            salary: osSalary, years: 5, role: getRole(osSalary, { ...player, league: 'NHL' }),
            fanHit: getTransferImpact(actingTeam, offerSheetTeam), state: 'Offer Sheet'
          });
        }
      }
    } else {
      // A top agency has one more club on the phone.
      let offerCount = isTradeRequest ? 2 : (player.ovr >= 75 ? 4 : player.ovr >= 65 ? 3 : 2) + (hasStaff(player, 'agency') ? 1 : 0);
      
      for (let i = 0; i < offerCount; i++) {
        let pool = nhlTeams || [];
        let targetLg = 'NHL';
        
        const isUnder18 = player.age < 18;

        // A weak seventeen-year-old isn't offered the SHL and Liiga, the two
        // strongest leagues in Europe, as the market's bottom rung. At that
        // age and level the place for him is a junior team.
        if (player.ovr < 65) {
            if (player.ovr < 55) {
               pool = isUnder18 ? (j20Teams || []) : (sphlTeams || []);
               targetLg = isUnder18 ? 'J20' : 'SPHL';
            } else if (player.ovr < 60) {
               pool = isUnder18 ? (u20Teams || []) : (echlTeams || []);
               targetLg = isUnder18 ? 'U20' : 'ECHL';
            } else {
               const roll = Math.random();
               // An adult at this level also hears from the second tiers in
               // Sweden and Germany, which is where most of them actually go.
               targetLg = isUnder18
                 ? (roll > 0.50 ? 'SHL' : roll > 0.25 ? 'LIIGA' : roll > 0.10 ? 'CZECH' : 'SLOVAK')
                 : (roll > 0.75 ? 'AHL' : roll > 0.62 ? 'SHL' : roll > 0.50 ? 'LIIGA'
                   : roll > 0.36 ? 'CZECH' : roll > 0.24 ? 'SLOVAK' : roll > 0.12 ? 'ALLSV' : 'DEL2');
               pool = getOpponentPool(targetLg) || [];
            }
        } else if (player.ovr < 75 && i === offerCount - 1) {
            const roll = Math.random();
            if (roll > 0.6) {
                pool = getOpponentPool('KHL') || [];
                targetLg = 'KHL';
            } else if (roll > 0.3) {
                pool = getOpponentPool('SWISS') || [];
                targetLg = 'SWISS';
            } else {
                pool = isUnder18 ? (getOpponentPool('SHL') || []) : (ahlTeams || []);
                targetLg = isUnder18 ? 'SHL' : 'AHL';
            }
        }

        // An AHL club can't sign a player whose NHL rights someone else holds.
        if (targetLg === 'AHL' && rightsHeld) {
            pool = [];
        }

        if (targetLg === 'NHL' && currentRights) {
            const playedProNA = playedInLeagues(player, nhlAndAhl);
            if (!playedProNA) {
                pool = pool.filter(t => t.id === currentRights);
            }
        }

        // A club that held his rights and declined to sign him does not then
        // turn up in free agency the same summer bidding for the player it
        // just let walk.
        if (player.rightsLapsedBy) {
          pool = pool.filter(t => t.id !== player.rightsLapsedBy);
        }

        // Only NHL clubs that could fit him are asked. One picked at random
        // with no room used to cost the offer altogether, and a veteran could
        // go through every try with nothing to show for it.
        if (targetLg === 'NHL') {
          pool = pool.filter(t => t.id !== actingTeam && !offers.some(o => o.team === t.id)
            && capFit(player.capSheets, t.id, currentYear, baseSalary, { player }).most >= Math.max(leagueMinimum, baseSalary * 0.72));
        }

        if (pool.length > 0) {
          const t = pool[Math.floor(Math.random() * pool.length)].id;
          if (t !== actingTeam && !offers.find(o => o.team === t)) {
            let offerSalary = Math.round((baseSalary * (0.85 + (Math.random() * 0.35))) / 25000) * 25000; 
            
            let teamState;
            let projectedStanding = null;

            if (targetLg === 'NHL') {
                // Where the club actually is: its persisted strength, the same
                // thing the season is played from, so a club called a
                // Contender in July is one in April too.
                projectedStanding = standingFromStrength(player.leagueState, t);
                
                // One vocabulary for how good a club is. The offer sheet used
                // to say Contender / Competitor / Outsider / Rebuilder while
                // clubOutlook said Contender / In the hunt / Middling /
                // Struggling / Rebuilding, for the same underlying number.
                const strength = teamStrengthOf(player.leagueState, t);
                teamState = clubOutlookOf(player.leagueState, t, 'NHL').label;

                // A good club pays less because players want to be there, a
                // bad one has to pay over the odds to get anyone to come.
                const payMulti = strength >= 0.80 ? 0.85 : strength >= 0.62 ? 1.0
                               : strength >= 0.40 ? 1.08 : strength >= 0.22 ? 1.15 : 1.22;
                offerSalary = Math.round((offerSalary * payMulti) / 25000) * 25000;
            } else {
                teamState = 'Development Roster';
            }

            if (targetLg !== 'NHL') {
                offerSalary = Math.max(85000, Math.floor(offerSalary * 0.15));
            } else {
                offerSalary = Math.max(leagueMinimum, offerSalary);
            }
            
            const getsNMC = targetLg === 'NHL' && player.age >= 26 && player.ovr >= 85 && Math.random() > 0.4;
            
            // Use our new minYears constraint to prevent weird 1-year bridge deals for RFAs
            let offerYears = Math.floor(Math.random() * (maxYears - minYears + 1)) + minYears;
            offerYears = Math.min(7, offerYears);

            // A player under 25 signing his first NHL contract signs an entry-
            // level one, whoever he signs it with: the CBA sets the pay and
            // the term by his age.
            const firstNhlDeal = targetLg === 'NHL' && !isTradeRequest && player.age < 25
              && !onNhlContract(player) && !(player.seasonHistory || []).some(s => gamesInLeague(s, 'NHL') > 0);
            if (firstNhlDeal) {
              offerSalary = elcSalaryFor(currentYear);
              offerYears = elcYears(player.age);
            }

            // A club without the room offers what it can, or nothing at all.
            if (targetLg === 'NHL') {
              const fit = capFit(player.capSheets, t, currentYear, offerSalary, { player });
              if (!fit.fits) {
                if (fit.most < offerSalary * 0.85 || fit.most < leagueMinimum) continue;
                offerSalary = Math.floor(fit.most / 25000) * 25000;
              }
            }
            
            offers.push({
              team: t,
              league: targetLg,
              type: isTradeRequest ? 'TRADE' : 'FREE AGENCY',
              salary: offerSalary,
              years: offerYears,
              ...(firstNhlDeal ? { elc: true } : {}),
              // Named for the league he'd be joining, not the one he's
              // leaving.
              role: targetLg === 'NHL' ? getRole(offerSalary, { ...player, league: 'NHL' }) : 'Pro Roster',
              // Nobody holds it against him that he's too old for junior or done with school.
              fanHit: isAmateurLeague(player.league) ? 0 : getTransferImpact(actingTeam, t),
              state: teamState,
              standing: projectedStanding,
              nmc: getsNMC
            });
          }
        }
      }
    }
    
    // THE CLUB HE GREW UP CHEERING FOR, BIDDING FOR HIM.
    //
    // When they're one of the clubs in his free agency, they come with the
    // same hometown discount his own club would: less a year, more years, the
    // no-movement clause, and a city that already loves him.
    const boyhoodBid = !isTradeRequest && player.boyhoodTeam && player.boyhoodTeam !== actingTeam
      && offers.find(o => o.team === player.boyhoodTeam && o.league === 'NHL' && o.type === 'FREE AGENCY' && !o.elc);
    if (boyhoodBid) {
      const bSalary = Math.max(leagueMinimum, Math.round((boyhoodBid.salary * 0.75) / 25000) * 25000);
      offers.push({
        team: boyhoodBid.team,
        league: 'NHL',
        type: 'HOMETOWN DISCOUNT',
        discountReason: 'boyhood',
        salary: bSalary,
        years: Math.min(8, Math.max(5, (boyhoodBid.years || 1) + 2)),
        role: boyhoodBid.role,
        fanHit: 100,
        state: boyhoodBid.state,
        standing: boyhoodBid.standing,
        nmc: true,
        perks: [{ text: '🔒 Coming home (+100 Fans)', fanStatus: 100, ovr: 0, money: 0, color: 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30' }]
      });
    }

    // RUSSIAN FACTOR KHL MEGADEAL INJECTION
    if (player.storylines?.russianFactorChoice === 'KHL' && !offers.some(o => o.league === 'KHL')) {
      const khlPool = getOpponentPool('KHL') || [];
      const randomKhlTeam = khlPool[Math.floor(Math.random() * khlPool.length)]?.id || 'CSKA';
      
      offers.push({
        team: randomKhlTeam,
        league: 'KHL',
        type: 'FREE AGENCY',
        salary: 2200000,
        years: 2,
        role: '1st Line Core',
        fanHit: 30,
        state: 'KHL Megadeal'
      });
    }

    if (offers.length === 0) {
      const isUnder18 = player.age < 18;
      // A player still good enough for the NHL whom no NHL club can fit goes
      // to Europe's best leagues on real money, not to the AHL on $85k.
      const euroVet = !isUnder18 && (player.ovr || 0) >= 70;
      const fallbackLg = isUnder18 ? 'SHL' : euroVet ? (Math.random() < 0.55 ? 'KHL' : 'SWISS') : 'AHL';
      const fallbackPool = isUnder18 || euroVet ? (getOpponentPool(fallbackLg) || []) : (ahlTeams || []);
      offers = [{
        team: fallbackPool.length > 0 ? fallbackPool[Math.floor(Math.random() * fallbackPool.length)].id : 'UNK',
        league: fallbackLg,
        type: 'FREE AGENCY',
        salary: euroVet ? Math.round((1000000 + Math.max(0, player.ovr - 70) * 120000) / 25000) * 25000 : 85000,
        years: 1,
        role: 'Pro Roster',
        fanHit: 0,
        state: euroVet ? 'Development Roster' : 'Depth Opportunity'
      }];
    }

    offers.sort((a, b) => b.salary - a.salary);
    
    setFreeAgencyOffers(offers.map(o => {
      // A one-year NHL deal for a man of thirty-five or more is the one veteran
      // contract allowed to carry performance bonuses, and the clubs use them:
      // a smaller guarantee, paid up if he stays in the lineup.
      const veteranDeal = o.league === 'NHL' && (player.age || 0) >= 35 && o.years === 1
        && o.type !== 'QUALIFYING OFFER' && o.type !== 'OFFER SHEET';
      // What the club has left under the cap once he signs. Below zero, it
      // has to move a contract to make it work.
      const fit = o.league === 'NHL' ? capFit(player.capSheets, o.team, currentYear, o.salary, { player }) : null;
      const capLeft = fit && fit.room !== null ? fit.room - o.salary : null;
      const oWithPerks = withOfferPerks({ ...o, market, situation: { verdict: ownVerdict, form }, ...(veteranDeal ? { bonuses: veteranBonuses() } : {}), ...(capLeft !== null ? { capLeft } : {}) }, { pos: player.pos });
      
      // Inject NMC / Trade Protection directly into the perk arrays
      if (o.nmc && !oWithPerks.perks?.some(p => p.name?.includes('No-Move'))) {
         oWithPerks.perks = [{ name: '🔒 No-Movement Clause', effect: 'Full Control', ovr: 0, fanStatus: 15, money: 0, color: 'text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30' }, ...(oWithPerks.perks || [])];
      } else if (o.league === 'NHL' && !o.nmc && o.type !== 'QUALIFYING OFFER' && o.type !== 'OFFER SHEET') {
         oWithPerks.flaws = [{ name: 'No trade protection', effect: 'Can be traded', ovr: 0, fanStatus: 0, money: 0 }, ...(oWithPerks.flaws || [])];
      }

      return oWithPerks;
    }));
    
    setScreen('transfer');
    return true;
}