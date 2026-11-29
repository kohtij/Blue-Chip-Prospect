// WHAT A CAREER HAS WON.
//
// Every award and title once each, and the count of real trophies.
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

// Everything the career has won, split by whose name is on it. The dashboard
// counted cups plus majors plus medals and called it "trophies"; the saved
// career record ran its own filter over the award list and called that
// "awards". Two definitions, two numbers, no shared code.
export const careerTrophies = (player) => {
  const h = careerHonours(player);
  const individual = h.majors + h.olympicGold + h.worldsGold;
  return { team: h.cups, individual, total: h.cups + individual };
};
