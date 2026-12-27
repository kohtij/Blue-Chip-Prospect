// WHAT A CAREER HAS WON.
//
// The big ones, which is what fame goes by.
import { careerAwardList } from './awardList';

// What a career actually won. The trophies live in two places: stats.awards
// holds the Cups and the international medals, and every season award is
// written onto that season's history entry, so both are read.
export const careerHonours = (player) => {
  // Once each: see careerAwardList.
  const awards = careerAwardList(player);
  const count = (str) => awards.filter(a => a.includes(str)).length;

  const cups = count('Stanley Cup');
  const majors = count('Hart') + count('Conn Smythe') + count('Vezina')
    + count('Norris') + count('Art Ross') + count('Maurice Richard');
  const olympicGold = awards.filter(a => a.includes('Gold') && a.includes('Olympics')).length;
  const worldsGold = awards.filter(a => a.includes('Gold') && !a.includes('Olympics')).length;
  const allStars = count('All-Star');

  return { cups, majors, olympicGold, worldsGold, allStars };
};
