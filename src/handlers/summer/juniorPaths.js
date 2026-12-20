// THE STEPS UP IN JUNIOR.
//
// Up from an under-18 side, up to a men's team in Sweden or Finland, and the
// college offer a seventeen-year-old in junior can get.
import {
  JUNIOR_PARENT_LEAGUE, LEAGUE_COUNTRY, U18_NEXT_LEAGUE, countryProLeagues,
  findClubLeague, getOpponentPool, getTeamData, ncaaTeams, nordicJuniorLeagues,
  ohlTeams, qmjhlTeams, u18Leagues, whlTeams
} from '../../data/teams';
import { getFullTeamName } from '../../utils/appHelpers';
import { leagueWithArticle, withTeamArticle } from '../../utils/gameHelpers';
import { rollOfferPerks } from '../../data/offerPerks';

// ==========================================
// UP FROM THE UNDER-18 SIDE
// ==========================================
// A sixteen-year-old in Sweden, Finland, Denmark or Norway is usually in his
// club's under-18 team. The good ones are moved up to the under-20 side at
// seventeen, and everyone is there by eighteen, because that's where the
// age groups end.
export function juniorPaths({
  currentLeague, enterStage, isCurrentlyAmateur, player, safeJuniorLeagues,
  seasonRecap, setActiveEvent, setPlayer, setScreen, SUMMER_DONE
}) {
  if (u18Leagues.includes(currentLeague) && player.age >= 17) {
    const nextLeague = U18_NEXT_LEAGUE[currentLeague];
    const rating = seasonRecap?.rating || 5;
    const ready = player.ovr >= 57 || rating >= 7;
    const forced = player.age >= 18;
    if (nextLeague && (ready || forced)) {
      const myClub = getTeamData(player.team, currentLeague);
      const nextPool = getOpponentPool(nextLeague) || [];
      // The same club's older side where it has one, and otherwise a club
      // that wants him.
      const own = myClub?.seniorId && nextPool.find(t => t.seniorId === myClub.seniorId);
      const club = own || nextPool[Math.floor(Math.random() * nextPool.length)];
      if (club) {
        const clubName = getFullTeamName(club, nextLeague);
        const step = {
          label: `Move up to ${clubName}`,
          subLabel: own ? 'Same club, older dressing room.' : 'A new club, and a better league to play in.',
          isRisky: false,
          feedback: own
            ? "You moved up a dressing room. Same rink, same badge, bigger and older players."
            : `You packed a bag and signed with ${clubName}.`,
          effect: { fanStatus: 8, ovr: 1, money: 0 },
          action: 'JUNIOR_STEP_UP',
          actionData: { id: club.id, league: nextLeague }
        };
        setActiveEvent({
          title: '⬆️ UP TO THE UNDER-20s',
          desc: forced
            ? `You're too old for the under-18s now, so you're going up. ${own ? `${clubName} have a place for you.` : `Your club had nothing for you at that level, and ${clubName} did.`}`
            : `${own ? `The club wants you up with ${clubName}` : `${clubName} want you in their under-20 team`} a year early. You'd be one of the youngest in the league, against players two years older than you.`,
          choices: forced ? [step] : [
            step,
            {
              label: 'Stay in the under-18s',
              subLabel: 'One more year as the best player in your age group.',
              isRisky: false,
              feedback: player.pos === 'G'
                ? 'You stayed down. The starting job, most of the games, and every big save is yours.'
                : 'You stayed down. Top line, first power play, and the puck on your stick.',
              effect: { fanStatus: 4, ovr: 1, money: 0 }
            }
          ],
          isOffseasonEvent: true
        });
        // At eighteen his first draft is still to come this summer, so the
        // summer carries on once he has answered. Ending it here skipped the
        // draft for every under-18 player, who went at nineteen instead.
        if (player.age < 18) enterStage(SUMMER_DONE);
        setScreen('event');
        return;
      }
    }
  }

  // ==========================================
  // THE STEP UP TO THE MEN'S SIDE (J20 / U20)
  // ==========================================
  // A Swede or a Finn does not get drafted out of junior into a pro contract
  // the way a CHL player does. He plays up: the club's men's team takes him to
  // training camp, and either he holds a place in a professional league at
  // eighteen or he goes back down and dominates his age group for another
  // year. Both are real careers, so both are on offer, and the cost of going
  // up is ice time against men.
  if (nordicJuniorLeagues.includes(currentLeague) && player.age >= 17 && player.age <= 19
      && !player.storylines?.nordicStepUp) {
    const seniorLeague = JUNIOR_PARENT_LEAGUE[currentLeague];
    const rating = seasonRecap?.rating || 5;
    const ready = player.ovr >= 63 || rating >= 7.5;

    if (ready && seniorLeague) {
      // Where he steps up to.
      //
      // Most junior sides are the junior side of a men's club and he simply
      // moves up the corridor. Several are not: AIK, Sodertalje, Mora, Leksand
      // and MoDo field a junior team in this game and no SHL one, which is
      // true to life for 2026-27, and a player there signs
      // somewhere else when he turns professional. Stripping the tier off his
      // club id gave those players a phantom club named after the id.
      //
      // A club's men's team can be in any of its country's tiers, and it moves
      // between them with promotion and relegation, so it's looked up rather
      // than assumed to be in the top league.
      const juniorClub = getTeamData(player.team, currentLeague);
      const ownLeague = juniorClub?.seniorId
        ? findClubLeague(juniorClub.seniorId, countryProLeagues(LEAGUE_COUNTRY[currentLeague]))
        : null;
      const ownClub = !!ownLeague;
      const seniorPool = getOpponentPool(seniorLeague) || [];
      const stepLeague = ownLeague || seniorLeague;
      const seniorId = ownClub
        ? juniorClub.seniorId
        : seniorPool[Math.floor(Math.random() * seniorPool.length)]?.id;
      if (!seniorId) return;
      const seniorClub = getTeamData(seniorId, stepLeague);
      const seniorName = getFullTeamName(seniorClub, stepLeague);

      setPlayer(p => ({ ...p, storylines: { ...p.storylines, nordicStepUp: true } }));
      setActiveEvent({
        title: '⬆️ THE MEN’S TEAM WANTS YOU AT CAMP',
        desc: ownClub
          ? `${seniorName} have asked for you in the senior squad. It's a professional league and you'd be the youngest man in the room, playing against grown men for a place you aren't guaranteed to keep.`
          : `${seniorName} want you in their senior squad. It's a professional league and you'd be the youngest man in the room, playing against grown men for a place you aren't guaranteed to keep.`,
        choices: [
          {
            label: `Go up to ${seniorName}`,
            // The terms, which he signs here: the same two years at $120K
            // that NORDIC_STEP_UP writes.
            subLabel: player.pos === 'G'
              ? `A two-year contract at $120K a season, and a fight for starts in ${leagueWithArticle(stepLeague)}.`
              : `A two-year contract at $120K a season, and a fight for minutes in ${leagueWithArticle(stepLeague)}.`,
            isRisky: false,
            feedback: player.pos === 'G'
              ? `You signed a two-year deal with the senior side. Third goalie, practice reps, and a dressing room where nobody cares how good you were in junior.`
              : `You signed a two-year deal with the senior side. Fourth line, hard minutes, and a dressing room where nobody cares how good you were in junior.`,
            effect: { fanStatus: 25, ovr: 1, money: 0 },
            action: 'NORDIC_STEP_UP',
            actionData: { id: seniorId, league: stepLeague }
          },
          {
            label: 'Stay down another year',
            subLabel: 'Go back to the junior side and be the best player in the league.',
            isRisky: false,
            feedback: player.pos === 'G'
              ? 'You stayed in junior. The starting job, most of the games, and the net is yours every night.'
              : 'You stayed in junior. Top line, first unit, and the puck on your stick every shift.',
            effect: { fanStatus: 10, ovr: 2, money: 0 }
          }
        ],
        isOffseasonEvent: true
      });
      // The same at eighteen and nineteen: he is offered the men's team in a
      // summer that still has his draft in it. nordicStepUp is already set, so
      // coming back in doesn't ask again.
      if (player.age < 18) enterStage(SUMMER_DONE);
      setScreen('event');
      return;
    }
  }

  const getsNCAAOffer = currentLeague === 'USHL' ? true : (safeJuniorLeagues.includes(currentLeague) && Math.random() > 0.6);

  if (player.age === 17 && getsNCAAOffer && !player.rights) {
       let pool = ncaaTeams ? [...ncaaTeams].sort(() => 0.5 - Math.random()) : [];

       const rating = seasonRecap?.rating || 5;
       let numOffers = 1;

       // 17-year-olds typically hover in the 50s-60s OVR.
       // A 62+ OVR or an 8.0+ rating is a blue-chip prospect (3 offers).
       // A 56+ OVR or a 6.5+ rating is a solid prospect (2 offers).
       if (rating >= 8.0 || player.ovr >= 62) {
           numOffers = 3;
       } else if (rating >= 6.5 || player.ovr >= 56) {
           numOffers = 2;
       }

       const offeredTeams = pool.slice(0, numOffers).map(t => {
           // The shared pools, so a scholarship card reads the same as every
           // other offer card in the game.
           const { perks: selectedPerks, flaws: selectedFlaws } =
               rollOfferPerks('NCAA', { maxPerks: 3, maxFlaws: 3, pos: player.pos });

           let totalOvr = 0;
           let totalFans = 0;
           let totalMoney = 0;

           selectedPerks.forEach(p => { totalOvr += p.ovr; totalFans += p.fanStatus; totalMoney += p.money; });
           selectedFlaws.forEach(f => { totalOvr += f.ovr; totalFans += f.fanStatus; totalMoney += f.money; });

           return {
               ...t,
               finalOvr: Math.max(0, totalOvr),
               finalFans: totalFans,
               finalMoney: totalMoney,
               perks: selectedPerks,
               flaws: selectedFlaws
           };
       });

       if (offeredTeams.length > 0) {
         const choices = offeredTeams.map(t => ({
             label: `Commit to ${t.name}`,
             subLabel: t.ncaaConf ? `${t.ncaaConf.toUpperCase()}` : 'NCAA D1 PROGRAM',
             perks: t.perks,
             flaws: t.flaws,
             isRisky: false,
             feedback: `You signed your Letter of Intent to play for ${t.name}.`,
             effect: { fanStatus: t.finalFans, ovr: t.finalOvr, money: t.finalMoney },
             action: 'JOIN_NCAA',
             actionData: t.id
         }));

         // THE OTHER ROUTE.
         //
         // A seventeen-year-old in the USHL is being recruited by college
         // programmes and major junior clubs at the same time, and that is
         // the actual decision of his career: four years and a degree, or
         // sixty-eight games a year and a bus.
         //
         // Only one CHL club can make that offer: the one holding his
         // rights, which is the club that took him in its league's draft. If
         // his rights were recorded (an import pick, say), it's that club;
         // otherwise it's the club that drafted him, chosen here.
         if (currentLeague === 'USHL' && Math.random() < 0.6) {
           const allChl = [
             ...(ohlTeams || []).map(t => ({ ...t, lg: 'OHL' })),
             ...(whlTeams || []).map(t => ({ ...t, lg: 'WHL' })),
             ...(qmjhlTeams || []).map(t => ({ ...t, lg: 'QMJHL' }))
           ];
           const holder = player.chlRights && allChl.find(t => t.id === player.chlRights);
           const chlPool = holder ? [holder] : [allChl[Math.floor(Math.random() * allChl.length)]].filter(Boolean);

           chlPool.forEach(t => {
             const { perks: cPerks, flaws: cFlaws } = rollOfferPerks(t.lg, { maxPerks: 2, maxFlaws: 2, pos: player.pos });
             const tot = [...cPerks, ...cFlaws].reduce((acc, x) => ({
               ovr: acc.ovr + (x.ovr || 0), fans: acc.fans + (x.fanStatus || 0), money: acc.money + (x.money || 0)
             }), { ovr: 0, fans: 0, money: 0 });
             choices.push({
               label: `Report to ${withTeamArticle(getFullTeamName(t.id, t.lg), t.lg)}`,
               subLabel: `They hold your ${t.lg} rights. A full junior schedule, and your college eligibility goes with it.`,
               perks: cPerks,
               flaws: cFlaws,
               isRisky: false,
               feedback: `You signed with ${withTeamArticle(getFullTeamName(t.id, t.lg), t.lg)} and gave up your NCAA eligibility.`,
               effect: { fanStatus: tot.fans + 10, ovr: Math.max(0, tot.ovr + 1), money: tot.money },
               action: 'JOIN_CHL',
               actionData: { id: t.id, league: t.lg }
             });
           });
         }

         choices.push({
             label: `Decline offers and stay in ${leagueWithArticle(currentLeague)}`,
             // The label already says what the button does. This says what it
             // costs: the gate on this event is age === 17, so nobody asks a
             // second time, and the year is spent developing instead.
             subLabel: 'The college route closes, and you spend the year focused on your development instead.',
             isRisky: false,
             feedback: `You decided to stay the course in ${leagueWithArticle(currentLeague)}.`,
             effect: { fanStatus: 0, ovr: 1, money: 0 }
         });

         setActiveEvent({
           title: choices.some(c => c.action === 'JOIN_CHL') ? 'THE RECRUITERS' : 'NCAA RECRUITMENT',
           desc: choices.some(c => c.action === 'JOIN_CHL')
              ? `Your play in ${leagueWithArticle(currentLeague)} has brought both kinds of recruiter to the rink. College programmes are offering scholarships; major junior clubs are offering a roster spot and a sixty-eight game season. Taking the latter closes the former for good.`
              : numOffers > 1
                ? `Your stellar play in ${leagueWithArticle(currentLeague)} has college coaches calling. Some programmes come with nothing but upside, and some come with baggage. Read the fine print.`
                : `The head coach of ${offeredTeams[0].name} has offered you a scholarship. Review their program's perks and flaws before committing.`,
           choices: choices,
           isOffseasonEvent: true
         });
         enterStage(SUMMER_DONE);
         setScreen('event');
         return;
       }
  }

  // Euro Leagues are PRO leagues, not amateurs!
  isCurrentlyAmateur = safeJuniorLeagues.includes(currentLeague) || currentLeague === 'NCAA';
  return { isCurrentlyAmateur };
}
