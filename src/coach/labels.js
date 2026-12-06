// THE LABELS ON A PERK OR FLAW.
//
// One rule everywhere: the name says what changes and when, and the number is
// signed and carries its unit, in the names the coach card uses.
//
//   TEAM      the Team rating on the card
//   ROOM      the Dressing Room bar
//   OWNER     the Owner bar
//   PRESS     the Press & Fans bar
//   REP       Reputation
//   TAC, MOT, DEV, GAME, SCO  the coach's five attributes
//   PLACES    places in the owner's target (PLACE for one)
//   %         a share of the thing the name says (pay, losses, odds)
import { ATTRS, systemFit } from './engine.js';

export const METRIC = /^[+-]\d+(\.\d+)?(%( (PAY|REP))?| (TEAM|ROOM|OWNER|PRESS|REP|PLACES?|TAC|MOT|DEV|GAME|SCO))$/;

const sign = (n) => `${n > 0 ? '+' : ''}${n}`;
// Strength is in club strength; the card's Team rating moves fifty times as much.
export const teamMetric = (x) => `${sign(Math.round(x * 500) / 10)} TEAM`;

/** What a staff perk does. */
export function perkChips(p) {
  const perks = [
    p.strength && { name: 'Every game', effect: teamMetric(p.strength) },
    p.room && { name: 'Straight away', effect: `${sign(p.room)} ROOM` },
    p.owner && { name: 'Straight away', effect: `${sign(p.owner)} OWNER` },
    p.press && { name: 'Straight away', effect: `${sign(p.press)} PRESS` },
    p.moments && { name: 'Bench call odds', effect: `+${Math.round(p.moments * 100)}%` },
    p.playoffs && { name: 'In the playoffs', effect: teamMetric(p.playoffs) },
    p.growth && { name: 'After a good season', effect: `+${p.growth * 3} TAC` },
    p.growth && { name: 'After a good season', effect: `+${p.growth * 2} DEV` }
  ].filter(Boolean);
  const [label, tone] = p.playoffs ? ['Playoffs', 'amber'] : p.growth ? ['Growth', 'purple'] : p.strength ? ['Team', 'green']
    : p.moments ? ['Bench', 'blue'] : p.owner ? ['Owner', 'blue'] : p.press ? ['Press', 'blue'] : ['Room', 'green'];
  return { label, tone, perks };
}

const UNIT = { forwards: 'forwards', defence: 'defence', goaltending: 'goaltending' };
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);

/** What a system does with this roster, and a line on what it leans on and leaves open. */
export function systemChips(sys, ratings, archetype) {
  const fit = systemFit(sys.id, ratings) * (archetype === 'tactician' ? 1.5 : archetype === 'players' ? 0.6 : 1);
  const round = Math.round(fit * 500) / 10;
  const perks = [
    ...(round > 0 ? [{ name: 'With this roster', effect: teamMetric(fit) }] : []),
    ...(sys.room > 0 ? [{ name: 'Straight away', effect: `${sign(sys.room)} ROOM` }] : []),
    ...(sys.playoffs ? [{ name: 'In the playoffs', effect: teamMetric(sys.playoffs) }] : [])
  ];
  const flaws = [
    ...(round < 0 ? [{ name: 'With this roster', effect: teamMetric(fit) }] : []),
    ...(sys.room < 0 ? [{ name: 'Straight away', effect: `${sign(sys.room)} ROOM` }] : []),
    ...(sys.start ? [{ name: 'First stretch, learning it', effect: teamMetric(sys.start) }] : [])
  ];
  const leans = sys.leans.length ? `Leans on your ${list(sys.leans.map(k => UNIT[k]))}` : null;
  const risk = sys.risk.length ? `leaves your ${list(sys.risk.map(k => UNIT[k]))} exposed` : null;
  const reads = [leans, risk].filter(Boolean).join(', and ');
  const note = reads ? `${reads.charAt(0).toUpperCase()}${reads.slice(1)}.` : null;
  const [label, tone] = fit >= 0.015 ? ['Suits your roster', 'green'] : fit < 0.005 ? ['Poor fit', 'red'] : ['Workable', 'blue'];
  return { label, tone, perks, flaws, note };
}

/** What each answer to the owner's target does. gap is how many places promise and patience move it. */
export function targetChips(kind, gap, nhl = false) {
  // Names stay short: the three target cards are narrow.
  const places = (n) => `${n} ${n === 1 ? 'PLACE' : 'PLACES'}`;
  if (kind === 'promise') return {
    perks: [{ name: 'A veteran', effect: '+0.8 TEAM' }, { name: 'Right away', effect: '+8 OWNER' }],
    // A missed promise costs twice the usual per place, and more in the NHL.
    flaws: [...(gap ? [{ name: 'Harder target', effect: `-${places(gap)}` }] : []), { name: 'Each place short', effect: `-${nhl ? 18 : 12} OWNER` }]
  };
  if (kind === 'patience') return {
    perks: gap ? [{ name: 'Easier target', effect: `+${places(gap)}` }] : [],
    flaws: [{ name: 'Right away', effect: '-8 OWNER' }]
  };
  return { perks: [], flaws: [] };
}

/** Attribute gains as the review and the cards print them: "+1 TAC +2 GAME". */
export const gainsText = (gains = {}) => ATTRS.filter(a => gains[a.id]).map(a => `+${gains[a.id]} ${a.code}`).join(' ');

/** Two tallies of attribute gains added together. */
export const addGains = (a = {}, b = {}) => {
  const out = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = (out[k] || 0) + n;
  return out;
};
