// THE RATING.
//
// The attributes, the overall rating worked out from them, and how a point
// handed out by a moment is paid.
import { isDefence } from './production';

// The lowest an attribute goes. Nobody still playing pro hockey has none of
// any of them, and a stat at zero must never be read back as the default of
// 50.
export const ATTR_FLOOR = 20;
export const cap = (val) => Math.min(100, Math.max(ATTR_FLOOR, val));

export const getActiveStat = (p, stat) => {
  let val = p[stat];
  // A player carries no buffs until the first one lands, and an older save has
  // no buffs array at all, so this read tolerates both.
  (p.buffs || []).forEach(b => { if (b?.effect?.[stat]) val += b.effect[stat]; });
  return cap(val);
};

export const recomputeOvr = (p) => {
  if (!p) return 50;

  if (!p.pos && typeof console !== 'undefined') {
    console.warn('[recomputeOvr] called without pos, will default to forward formula. Caller should pass pos.', p);
  }

  // Missing means 50; a real number, however low, counts as itself, so a stat
  // at zero doesn't rate as an average one.
  const sht = cap(p.shooting ?? 50);
  const skt = cap(p.skating ?? 50);
  const phy = cap(p.physicality ?? 50);
  const iq  = cap(p.hockeyIQ ?? 50);
  const sta = cap(p.stamina ?? 50);

  if (p.pos === 'G') {
    return Math.round((sht * 0.3) + (skt * 0.3) + (phy * 0.2) + (iq * 0.1) + (sta * 0.1));
  }

  if (isDefence(p.pos)) {
    return Math.round((phy * 0.30) + (skt * 0.25) + (iq * 0.25) + (sta * 0.10) + (sht * 0.10));
  }

  return Math.round((sht * 0.30) + (skt * 0.25) + (iq * 0.25) + (phy * 0.10) + (sta * 0.10));
};

// What a rating point handed out by a moment is worth.
//
// Camps, medals, letters, big nights, contract perks: a season is full of
// things that pay "+1 OVR", and four or five of those a year sit on top of the
// player's own development.
//
// Getting better is harder the better you already are. Below the top end a
// point is a point; at the top it is a sliver of one. Nothing is thrown away:
// the remainder is carried on the player and paid out when it adds up to a
// whole point. Losses are never damped, because falling off is easy.
const ovrGainFactor = (ovr) =>
  ovr >= 92 ? 0.02
    : ovr >= 88 ? 0.05
      : ovr >= 84 ? 0.10
        : ovr >= 80 ? 0.12
          : ovr >= 75 ? 0.25
            : ovr >= 70 ? 0.60
              : 0.85;

// What an OVR perk on an offer is really worth to this player. Gains shrink as
// the rating climbs (see ovrGainFactor), so "+2 OVR" to an 84 pays about a
// fifth of a point. The card prints this instead. Losses count in full.
export const realOvrGain = (player, delta) => (delta > 0 ? delta * ovrGainFactor(player?.ovr || 0) : delta);
export const ovrEffectText = (player, delta) => {
  const v = realOvrGain(player, delta);
  if (v > 0 && v < 0.05) return '+<0.1 OVR';
  const r = Math.round(v * 10) / 10;
  return `${r > 0 ? '+' : ''}${r} OVR`;
};

export const applyOvrDelta = (player, delta) => {
  const rawOvr = recomputeOvr(player);
  const hiddenDelta = (player.ovr || rawOvr) - rawOvr;

  const raw = delta || 0;
  const scaled = raw > 0 ? raw * ovrGainFactor(player.ovr || rawOvr) : raw;
  const credit = (player.ovrCredit || 0) + scaled;
  const whole = credit >= 0 ? Math.floor(credit) : Math.ceil(credit);
  const carried = credit - whole;
  const totalDelta = whole + hiddenDelta;

  if (!totalDelta) return { ...player, ovrCredit: carried };

  return {
    ...player,
    ovrCredit: carried,
    shooting: cap(player.shooting + totalDelta),
    skating: cap(player.skating + totalDelta),
    physicality: cap(player.physicality + totalDelta),
    hockeyIQ: cap(player.hockeyIQ + totalDelta),
    stamina: cap(player.stamina + totalDelta),
  };
};
