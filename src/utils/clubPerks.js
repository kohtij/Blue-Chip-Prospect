// WHAT A CLUB PROMISED HIM, FOR AS LONG AS HE'S THERE.
//
// The perks on a free agency card used to pay once, at signing: "+2 OVR" was a
// single damped bump, worth a fifth of a point to an 84. Now they last. A club
// with development coaches keeps developing him every season he plays there,
// and a club that promised top-six minutes plays him there. Both stop the day
// he leaves. Flaws still land once, at signing.
import { ovrGainFactor } from './ovrGain.js';

// The perks that are a role, and the least the club plays him at, on
// utils/role's scale (0.90 is a second line, 0.95 a starter, 1.12 a first line).
export const ROLE_FLOOR = {
  'Top-six minutes': 0.90,
  'The starting job': 0.95,
  'Power-play role': 0.90,
  "Starter's workload": 0.95,
  'Top-line minutes': 1.12,
  'Number-one goalie': 0.95
};

/** What an offer's perks keep giving at this club: { team, league, dev, floor }, or null. */
export function clubPerksFrom(offer) {
  const perks = offer?.perks || [];
  const dev = perks.filter(p => p.ovr > 0 && !ROLE_FLOOR[p.name]).reduce((n, p) => n + p.ovr, 0);
  const floor = Math.max(0, ...perks.map(p => ROLE_FLOOR[p.name] || 0));
  return dev || floor ? { team: offer.team, league: offer.league || 'NHL', dev, ...(floor ? { floor } : {}) } : null;
}

/** The club perks that apply where he plays now, if he's still at that club. */
export const clubPerksHere = (player, team = player?.team, league = player?.league) => {
  const c = player?.clubPerks;
  return c && c.team === team && c.league === league ? c : null;
};

/**
 * What a development perk adds in a season, in rating points: half its value,
 * and never less than a quarter of that at the top, where every other gain is
 * a sliver of a point. So "+2 OVR" is about +0.6 a season to a 70 and +0.25 to
 * an 88.
 */
export const lastingGain = (ovr, dev) => (dev > 0 ? dev * 0.5 * Math.max(0.25, ovrGainFactor(ovr)) : 0);

/** The card's line for a development perk: "+0.3 OVR a season". */
export const lastingText = (ovr, dev) => {
  const v = Math.round(lastingGain(ovr, dev) * 10) / 10;
  return `+${v < 0.1 ? '<0.1' : v} OVR a season`;
};
