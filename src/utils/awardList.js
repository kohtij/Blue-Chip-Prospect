// EVERY AWARD A CAREER HAS, ONCE EACH.
//
// Trophies are kept in two places. Every season award is written onto that
// season's history entry. Cups, playoff MVPs and international medals are
// written there too, and also onto stats.awards with the year in front. This
// merges the two and drops the history copy of anything the career list
// already has, so nothing that reads the career's awards (the dashboard's
// trophy count, the Icon and Legend tiers, the contract price, the draft
// scouts' honours score) counts a trophy twice.
export function careerAwardList(player) {
  const career = Array.from(new Set((player?.stats?.awards || []).map(String)));
  const inCareer = new Set(career);
  const seasons = (player?.seasonHistory || []).flatMap(s =>
    Array.from(new Set((s.awards || []).map(String))).filter(a => !inCareer.has(a)));
  return [...career, ...seasons];
}
