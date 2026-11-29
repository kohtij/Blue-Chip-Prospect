// THE VETERAN'S CROSSROADS.
//
// Late in a career, the summer asks whether he wants to keep going.
import { agentMultiOf, leagueMinimumFor, nhlMarketValue } from '../../utils/contracts';
import { bonusCeiling, veteranBonuses } from '../../utils/bonuses';
import { formatMoney3 } from '../../utils/gameHelpers';
import { getFullTeamName, getRole } from '../../utils/appHelpers';
import { isAmateurLeague } from '../../data/teams';
import { seasonYear } from '../../utils/season';

// VETERAN CAREER CROSSROADS
export function veteranCrossroads({
  boughtOut, enterStage, player, setActiveEvent, setScreen, SUMMER_DONE
}) {
  if (!boughtOut && (player.age >= 37 || (player.age >= 34 && player.ovr < 76))) {
     const choices = [
       { label: 'Hang up the skates', subLabel: 'End your career on your own terms.', isRisky: false, feedback: 'You announced your retirement to a standing ovation.', effect: { fanStatus: 50, ovr: 0, money: 0 }, action: 'FORCE_RETIRE' }
     ];

     const hasContract = (player.contract?.years || 0) > 0;

     // WHEN THE GAME DECIDES. A career ends on its own when nobody wants it:
     // out of contract and under 52, nobody calls, Europe included. Under
     // contract and under 48, the club ends the deal. And at 46 it's over
     // whatever the numbers say.
     const clubName = getFullTeamName(player.team, player.league);
     const forced = player.age >= 46 ? 'AGE'
       : hasContract && player.ovr < 48 ? 'RELEASED'
         : !hasContract && player.ovr < 52 ? 'NO_CALLS'
           : null;

     if (hasContract && !forced) {
         choices.push({ label: 'Play out current contract', subLabel: 'Honour the deal and give it one more year.', isRisky: false, feedback: 'You\'ll play out the last year of your contract.', effect: { fanStatus: 10, ovr: -2, money: 0 } });
     } else {
         if (player.ovr >= 76 && player.league === 'NHL') {
             // What the year is worth. A one-year deal for a veteran is
             // priced on what he still does, the way free agency prices him
             // (see nhlMarketValue), a little under it because he's the one
             // asking.
             const vetYear = seasonYear(player);
             const vetMin = leagueMinimumFor(vetYear);
             const vetValue = nhlMarketValue(player, vetYear, { agentMulti: agentMultiOf(player), minimum: vetMin }).salary;
             const vetSalary = Math.max(vetMin, Math.round((vetValue * 0.9) / 25000) * 25000);
             const vetRole = getRole(vetSalary, { ...player, league: 'NHL' });
             // Shown as a contract like every other offer in an event.
             choices.push({ label: 'Push for one more NHL season', subLabel: 'Sign a one-year veteran extension to chase one more shot.',
               contract: { salary: vetSalary, years: 1, role: vetRole,
                 perks: (player.age || 0) >= 35 ? [{ name: 'Games bonuses', effect: `Up to ${formatMoney3(bonusCeiling(veteranBonuses()))}` }] : [] },
               isRisky: false, feedback: 'You signed a one-year extension for one more run at it.', effect: { fanStatus: 10, ovr: -2, money: 0 }, action: 'VETERAN_EXTENSION',
               actionData: { salary: vetSalary, role: vetRole } });
         } else if (player.ovr >= 68) {
             choices.push({ label: 'Attempt a comeback in the AHL', subLabel: 'Sign a two-way deal and grind it out for a shot back up.',
               contract: { salary: 150000, years: 1, role: 'Veteran Mentor' },
               isRisky: false, feedback: 'You signed a two-way deal to grind it out in the AHL.', effect: { fanStatus: 0, ovr: -1, money: 0 }, action: 'SIGN_TWILIGHT_AHL' });
         }
     }

     // Europe is for a player who is free to go. A man with years left on an
     // NHL contract cannot take a farewell tour in Finland: the club holds
     // him.
     //
     // There's no rating floor. Eight leagues over there sign former NHL
     // players every summer and the bottom few are not fussy. Any
     // professional out of contract gets the option; how good he still is
     // decides which leagues ring, not whether any of them do.
     const isPro = !isAmateurLeague(player.league);
     if (isPro && !hasContract && !forced) {
         choices.push({ label: 'Sign a twilight contract in Europe', subLabel: 'Wind down your career overseas on a bigger ice surface.', isRisky: false, feedback: 'You signed in Europe for one last stretch. Less travel, bigger ice, and nobody asking about your cap hit.', effect: { fanStatus: 15, ovr: 0, money: 0 }, action: 'SIGN_TWILIGHT_EUROPE' });
     }

     // Only the one way out, and the event says why.
     if (forced || choices.length === 1) {
         const why = forced === 'RELEASED'
           ? `The ${clubName} told your agent they're ending the last of your contract. They paid you to stay home, and nobody else has asked about you.`
           : forced === 'AGE'
             ? `You're ${player.age}. Your agent made a few calls this summer, more out of habit than hope. Every answer was polite, and every answer was no.`
             : `You're ${player.age}. Your agent spent the summer calling the AHL and every league in Europe, and nobody called back.`;
         setActiveEvent({
           title: 'THE LAST CALL',
           desc: why,
           choices: [
             { label: 'Announce your retirement', subLabel: 'Say goodbye on your own terms.', isRisky: false,
               feedback: 'You called the people who mattered first, then told everybody else. The tributes came in for days.',
               effect: { fanStatus: 40, ovr: 0, money: 0 }, action: 'FORCE_RETIRE' }
           ],
           isOffseasonEvent: true
         });
         enterStage(SUMMER_DONE);
         setScreen('event');
         return;
     }

     setActiveEvent({
       title: 'CAREER CROSSROADS',
       desc: `You're ${player.age} years old. The miles are adding up and the league keeps getting younger. Is this the year you stop?`,
       choices: choices,
       isOffseasonEvent: true
     });
     enterStage(SUMMER_DONE);
     setScreen('event');
     return;
  }
  return true;
}
