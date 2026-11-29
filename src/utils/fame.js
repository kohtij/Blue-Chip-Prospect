// FAN STATUS.
//
// How fame goes up and down, the fame tiers, and what a move between clubs
// does to it.
import { juniorLeagues, euroLeagues, nhlTeams } from '../data/teams';
import { careerHonours } from './honours';

// Fans are people, so the number is a whole one. Rounded here as well as in
// fanGain, because this is the floor every path to the value passes through
// and a save already carrying a fractional count heals on its next write.
export const capFanStatus = (val) => Math.round(Math.min(1000, Math.max(0, val || 0)));

// HOW FAME IS ADDED.
//
// Getting from unknown to known is a good season; getting from icon to legend
// is supposed to be a decade and a trophy case. So gains are damped by how
// much room is left above you. Losses are not: a reputation comes apart faster
// than it is built, which is also true.
export const fanGain = (current, delta) => {
  const now = Math.round(Math.max(0, current || 0));
  if (!delta) return capFanStatus(now);
  if (delta < 0) return capFanStatus(Math.round(now + delta));
  const headroom = Math.max(0, 1 - now / 1000);
  // Rounded, and always worth at least one. The damping multiplier made this
  // fractional, which the card then printed in full: 279.65262403334293 fans.
  // A gain that survives the damping is also never allowed to round away to
  // nothing, or a player near the ceiling would stop moving entirely.
  const scaled = delta * Math.pow(headroom, 0.6);
  return capFanStatus(now + Math.max(scaled > 0 ? 1 : 0, Math.round(scaled)));
};

// And fame fades. A season of ordinary hockey does not keep a name where a
// great one put it, so last year's noise dies down a little every summer
// before this year's is added.
export const fanFade = (current) => Math.max(0, (current || 0) - Math.round((current || 0) * 0.015));

// Fame, and what it takes to be more than famous.
//
// Fan status gets you to Loved on its own, which is right: play long enough in
// the NHL and people know who you are. Past that the game asks what you
// actually won.
//
// Icon wants one real honour. Legend wants a career of them, where a Cup or a
// major individual trophy is the full unit and the rest count for part of one.
export const getFanTier = (pts, player = null) => {
  if (pts < 100) return { label: 'Unknown', next: 100, req: 100 - pts, nextLabel: 'Known' };
  if (pts < 300) return { label: 'Known', next: 300, req: 300 - pts, nextLabel: 'Loved' };
  if (pts < 600) return { label: 'Loved', next: 600, req: 600 - pts, nextLabel: 'Icon' };

  // With no player passed, fan status alone decides, for any caller that only
  // has a number to hand.
  if (!player) {
    if (pts < 1000) return { label: 'Icon', next: 1000, req: 1000 - pts, nextLabel: 'Legend' };
    return { label: 'Legend', next: 1000, req: 0, nextLabel: 'Legend' };
  }

  const h = careerHonours(player);
  const iconWorthy = h.cups > 0 || h.majors > 0 || h.olympicGold > 0 || h.allStars >= 2;
  const legendWeight = h.cups + h.majors + h.olympicGold * 0.5
    + h.worldsGold * 0.25 + h.allStars * 0.25;

  if (!iconWorthy) {
    return {
      label: 'Loved', next: 600, req: 0, nextLabel: 'Icon',
      need: 'You have enough of a fan base to be considered an Icon, but you need a cup, a major trophy or a gold medal to back it up'
    };
  }
  // Said before the points are counted, so a player the résumé rules out is not
  // told he is two hundred fans short of something he cannot reach.
  if (legendWeight < 2) {
    return {
      label: 'Icon', next: 1000, req: 0, nextLabel: 'Legend',
      need: 'You have enough of a fan base to be considered a Legend, but you need to back it up with more hardware'
    };
  }
  // Legend is the full thousand. Once he has been there, the summer fade
  // doesn't take the title away: a legend who drops to 940 fans is still one.
  const beenThere = (player.peakFanStatus || 0) >= 1000 && pts >= 900;
  if (pts < 1000 && !beenThere) return { label: 'Icon', next: 1000, req: 1000 - pts, nextLabel: 'Legend' };
  return { label: 'Legend', next: 1000, req: 0, nextLabel: 'Legend' };
};

export const getTransferImpact = (oldTeamId, newTeamId) => {
  if (!oldTeamId || juniorLeagues.includes(oldTeamId) || euroLeagues.includes(oldTeamId) || oldTeamId === 'NCAA') return 0;
  if (oldTeamId === newTeamId) return 10;
  
  const oldT = nhlTeams.find(t => t.id === oldTeamId);
  const newT = nhlTeams.find(t => t.id === newTeamId);
  
  if (!oldT || !newT) return -5;
  
  if (oldT.div && newT.div && oldT.div === newT.div) return -30;
  if (oldT.conf && newT.conf && oldT.conf === newT.conf) return -15;
  
  return -5;
};
