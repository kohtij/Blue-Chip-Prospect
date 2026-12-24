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
//   VIEW      one player's view of the coach
//   %         a share of the thing the name says (pay, losses, odds)
import { ATTRS, systemFit } from './engine.js';

export const METRIC = /^[+-]\d+(\.\d+)?(%( (PAY|REP))?| (TEAM|ROOM|OWNER|PRESS|REP|PLACES?|VIEW|TAC|MOT|DEV|GAME|SCO))$/;

const sign = (n) => `${n > 0 ? '+' : ''}${n}`;
// Strength is in club strength; the card's Team rating moves fifty times as much.
export const teamMetric = (x) => `${sign(Math.round(x * 500) / 10)} TEAM`;

/** What a staff perk does. */
export function perkChips(p) {
  const perks = [
    p.strength && { name: 'Team rating, every game', effect: teamMetric(p.strength) },
    p.room && { name: 'Dressing room, straight away', effect: `${sign(p.room)} ROOM` },
    p.owner && { name: 'Owner, straight away', effect: `${sign(p.owner)} OWNER` },
    p.press && { name: 'Press & fans, straight away', effect: `${sign(p.press)} PRESS` },
    p.moments && { name: 'Odds in bench calls', effect: `+${Math.round(p.moments * 100)}%` },
    p.playoffs && { name: 'Team rating in the playoffs', effect: teamMetric(p.playoffs) },
    p.growth && { name: 'Tactics after a good season', effect: `+${p.growth * 3} TAC` },
    p.growth && { name: 'Development after a good season', effect: `+${p.growth * 2} DEV` }
  ].filter(Boolean);
  // Each kind its own colour, the bars' where it has one: the room green, the
  // owner blue, the press amber, and the bench the purple of Game Management.
  const [label, tone] = p.playoffs ? ['Playoffs', 'gold'] : p.growth ? ['Growth', 'teal'] : p.strength ? ['Team', 'sky']
    : p.moments ? ['Bench', 'purple'] : p.owner ? ['Owner', 'blue'] : p.press ? ['Press', 'amber'] : ['Room', 'green'];
  return { label, tone, perks };
}

const UNIT = { forwards: 'forwards', defence: 'defence', goaltending: 'goaltending' };
const list = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);

/** What a system does with this roster, and a line on what it leans on and leaves open. */
export function systemChips(sys, ratings, archetype) {
  const fit = systemFit(sys.id, ratings) * (archetype === 'tactician' ? 1.5 : archetype === 'players' ? 0.6 : 1);
  const round = Math.round(fit * 500) / 10;
  const perks = [
    ...(round > 0 ? [{ name: 'Team rating with this roster', effect: teamMetric(fit) }] : []),
    ...(sys.room > 0 ? [{ name: 'Dressing room, straight away', effect: `${sign(sys.room)} ROOM` }] : []),
    ...(sys.later ? [{ name: 'Team rating once they know it', effect: teamMetric(sys.later) }] : []),
    ...(sys.playoffs ? [{ name: 'Team rating in the playoffs', effect: teamMetric(sys.playoffs) }] : [])
  ];
  const flaws = [
    ...(round < 0 ? [{ name: 'Team rating with this roster', effect: teamMetric(fit) }] : []),
    ...(sys.room < 0 ? [{ name: 'Dressing room, straight away', effect: `${sign(sys.room)} ROOM` }] : []),
    ...(sys.start ? [{ name: 'Team rating while they learn it', effect: teamMetric(sys.start) }] : [])
  ];
  const leans = sys.leans.length ? `Leans on your ${list(sys.leans.map(k => UNIT[k]))}` : null;
  const risk = sys.risk.length ? `leaves your ${list(sys.risk.map(k => UNIT[k]))} exposed` : null;
  const reads = [leans, risk].filter(Boolean).join(', and ');
  const note = reads ? `${reads.charAt(0).toUpperCase()}${reads.slice(1)}.` : null;
  const [label, tone] = fit >= 0.015 ? ['Suits your roster', 'green'] : fit < 0.005 ? ['Poor fit', 'red'] : ['Workable', 'blue'];
  return { label, tone, perks, flaws, note };
}

/** What each answer to the owner's target does. gap is how many places promise and patience move it. */
export function targetChips(kind, gap, league = null) {
  const nhl = league === 'NHL';
  // Names stay short: the three target cards are narrow.
  const places = (n) => `${n} ${n === 1 ? 'PLACE' : 'PLACES'}`;
  if (kind === 'promise') return {
    // College adds players through the transfer portal.
    perks: [{ name: league === 'NCAA' ? 'A transfer comes in' : 'The GM adds a veteran', effect: '+0.8 TEAM' }, { name: 'Owner, right away', effect: '+8 OWNER' }],
    // A missed promise costs twice the usual per place, and more in the NHL.
    flaws: [...(gap ? [{ name: 'Harder target', effect: `-${places(gap)}` }] : []), { name: 'Owner, each place short', effect: `-${nhl ? 18 : 12} OWNER` }]
  };
  if (kind === 'patience') return {
    perks: gap ? [{ name: 'Easier target', effect: `+${places(gap)}` }] : [],
    flaws: [{ name: 'Owner, right away', effect: '-8 OWNER' }]
  };
  return { perks: [], flaws: [] };
}

/**
 * The two effects a preseason tile has room for, as [number, unit, flaw]: what
 * a pick gives and what it costs, or its first two when it's all one or the other.
 */
export function tileEffects({ perks = [], flaws = [] }) {
  const all = [...perks.map(p => [p, false]), ...flaws.map(f => [f, true])];
  const two = perks.length && flaws.length ? [[perks[0], false], [flaws[0], true]] : all.slice(0, 2);
  return two.map(([c, flaw]) => {
    // Only the odds in bench calls come without a unit.
    const [n, ...unit] = c.effect.split(' ');
    return [n, unit.join(' ') || 'ODDS', flaw];
  });
}

/** Attribute gains as the review and the cards print them: "+1 TAC +2 GAME". */
export const gainsText = (gains = {}) => ATTRS.filter(a => gains[a.id]).map(a => `+${gains[a.id]} ${a.code}`).join(' ');

/** Two tallies of attribute gains added together. */
export const addGains = (a = {}, b = {}) => {
  const out = { ...a };
  for (const [k, n] of Object.entries(b)) out[k] = (out[k] || 0) + n;
  return out;
};

// What a call does, as chips: green for what it gives, red for what it costs.
const BAR_NAMES = [['room', 'Dressing room', 'ROOM'], ['owner', 'Owner', 'OWNER'], ['press', 'Press & fans', 'PRESS']];
const split = (chips) => ({ perks: chips.filter(c => !c.flaw), flaws: chips.filter(c => c.flaw) });

/**
 * An option's effects before it's picked. names fills in who a player is by
 * his role in the event; a Players' Coach loses room at half the rate.
 */
export function effectChips(effects = {}, { names = {}, archetype } = {}) {
  const chips = [];
  for (const [k, name, unit] of BAR_NAMES) {
    let v = effects[k] || 0;
    if (k === 'room' && v < 0 && archetype === 'players') v = Math.round(v / 2);
    if (v) chips.push({ name, effect: `${sign(v)} ${unit}`, flaw: v < 0 });
  }
  if (effects.edge) chips.push({ name: 'Team form', effect: teamMetric(effects.edge / 100), flaw: effects.edge < 0 });
  if (effects.rep) chips.push({ name: 'Reputation', effect: `${sign(effects.rep)} REP`, flaw: effects.rep < 0 });
  for (const [role, d] of Object.entries(effects.trust || {})) {
    if (d && names[role]) chips.push({ name: `${names[role]}'s view`, effect: `${sign(d)} VIEW`, flaw: d < 0 });
  }
  if (effects.leaves && names[effects.leaves]) chips.push({ name: `${names[effects.leaves]} leaves the club`, flaw: true });
  if (effects.stripC && names[effects.stripC]) chips.push({ name: `${names[effects.stripC]} loses the C`, flaw: true });
  if (effects.giveC && names[effects.giveC]) chips.push({ name: `${names[effects.giveC]} gets the C` });
  return split(chips);
}

/** What a call did, from the change it made (diffOf) and any attribute it raised. */
export function diffChips(diff = {}) {
  const chips = [];
  for (const [k, name, unit] of BAR_NAMES) if (diff[k]) chips.push({ name, effect: `${sign(diff[k])} ${unit}`, flaw: diff[k] < 0 });
  if (diff.edge) chips.push({ name: 'Team form', effect: teamMetric(diff.edge / 100), flaw: diff.edge < 0 });
  if (diff.rep) chips.push({ name: 'Reputation', effect: `${sign(diff.rep)} REP`, flaw: diff.rep < 0 });
  for (const a of ATTRS) if (diff.gains?.[a.id]) chips.push({ name: a.name, effect: `+${diff.gains[a.id]} ${a.code}` });
  for (const t of diff.trust || []) chips.push({ name: `${t.name}'s view`, effect: `${sign(t.d)} VIEW`, flaw: t.d < 0 });
  return split(chips);
}
