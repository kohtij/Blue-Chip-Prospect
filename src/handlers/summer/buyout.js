// THE BUYOUT.
//
// Late June, before the market opens.
import { buyoutTerms } from '../../utils/bonuses';
import { formatMoney } from '../../utils/gameHelpers';
import { getFullTeamName } from '../../utils/appHelpers';
import { isElc, seasonYear } from '../../utils/season';
import { majorCount, payRate, priceOf } from '../../utils/contracts';
import { keptByClub } from '../../utils/challenges';

// THE BUYOUT.
//
// Late June, before the market opens. A club with a veteran it is paying far
// more than he is now worth can buy out what is left of the deal: he gets two
// thirds of the remaining salary (a third if he is under twenty-six), spread
// over twice as many years, and he is a free agent on July 1. Signing bonuses
// are not salary, so they are paid in full regardless, and a deal built out
// of them is a deal a club rarely bothers to buy out. A no-movement clause
// does not stop it; nothing in a contract does. Rolled once a summer.
export function buyout({
  done, mark, marks, player, setActiveEvent, setScreen, SUMMER_DONE
}) {
  if (done < SUMMER_DONE && !marks.buyout) {
    mark('buyout');
    const c = player.contract || {};
    const yearsLeft = c.years || 0;
    const year = seasonYear(player);
    const eligible = player.league === 'NHL' && !keptByClub(player) && yearsLeft >= 1 && (c.salary || 0) >= 2500000
      && !isElc(c) && !c.isScholarship && (player.age || 0) >= 28
      // Not a deal that has only just started. See midSeasonTermination.
      && !(c.startSeason != null && (player.stats?.seasonsPlayed || 0) + 1 - c.startSeason < 2)
      // Clubs almost never buy out their captain. The last was Lecavalier in
      // 2013, at 33, with seven years left.
      && !(player.isCaptain && (player.age || 0) < 32);
    if (eligible) {
      const fair = priceOf(payRate(player), year, { age: player.age, awards: majorCount(player) });
      const ratio = fair > 0 ? c.salary / fair : 0;
      const letter = player.isCaptain ? 0.25 : player.isAlternate ? 0.5 : 1;
      const odds = Math.min(0.55, Math.max(0, (ratio - 1.6) * 0.35)) * (1 - 0.6 * (c.sbShare || 0)) * letter;
      if (odds > 0 && Math.random() < odds) {
        const terms = buyoutTerms(c, player.age);
        const clubName = getFullTeamName(player.team, 'NHL');
        const bonusNote = (c.sbShare || 0) > 0
          ? ' Your signing bonuses aren\'t part of it. Those are paid in full, on the dates in the contract.'
          : '';
        setActiveEvent({
          title: '✂️ BOUGHT OUT',
          desc: `The GM called the morning the buyout window opened. The ${clubName} are buying out the last ${yearsLeft === 1 ? 'year' : `${yearsLeft} years`} of your contract. You'll be paid ${terms.fractionWord} of what was left, ${formatMoney(terms.perYear)} a year for the next ${terms.seasons} years, and you're a free agent as of today.${bonusNote}`,
          choices: [
            {
              label: 'Thank the fans and move on',
              subLabel: 'A short statement, then start taking calls from other clubs.',
              isRisky: false,
              feedback: 'You thanked the city in a short statement and spent the evening on the phone with your agent.',
              effect: { fanStatus: 10, ovr: 0, rel: { media: 5 } },
              action: 'BUYOUT', actionData: { team: player.team, ...terms }
            },
            {
              label: 'Say what you think of it',
              subLabel: 'Tell the reporters the club has given up on you, and train like it.',
              isRisky: false,
              feedback: 'You told the reporters exactly what you thought of the decision. It made the papers in every city you might sign in, and you haven\'t trained this hard in years.',
              effect: { fanStatus: 0, ovr: 1, rel: { media: -15 } },
              action: 'BUYOUT', actionData: { team: player.team, ...terms }
            }
          ],
          isOffseasonEvent: true
        });
        setScreen('event');
        return;
      }
    }
  }
  return true;
}
