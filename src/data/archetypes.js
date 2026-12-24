// THE ARCHETYPES.
//
// What kind of player he is. He picks one from three cards at his first
// preseason (PreseasonScreen), drawn from the eight for his position, and
// keeps it for the whole career. Before that, creation fills one in from his
// starting stats, and every name it can give is on this list.
//
// A card is a stat boost and a set of tendencies the engine reads:
//
//   caps        a rating his own development stops adding to once it's there
//   sog, pim    how often he shoots, and how often he's in the box
//   zone        whether his shifts start in the attacking end or his own
//   goals,      how his points split between the two
//   assists
//   blocks      how many shots he gets in front of
//   coach       the kind of coach who likes him, and the kind who doesn't
//   moments     the minigames he's better at (the rating they read counts as
//               MOMENT_EDGE higher)
//
// A goalie's are his save percentage (sv), how much it swings from year to
// year (svSwing), how many shots get through to him (shotsAgainst), how
// often he plays (starts) and how many shutouts he adds (shutouts).
//
// A specialist card is worth ten rating points, most of it in one place, and
// he lives with the limits that come with it. The all-rounder spreads three
// across everything, fifteen in all: no specialty, nothing it's better at in
// particular, and no rating that grows past ninety.

export const MOMENT_EDGE = 12;

const DEFAULTS = {
  caps: {}, sog: 1, pim: 1, zone: null, goals: 1, assists: 1, blocks: 1,
  coach: null, clashes: null, moments: [],
  sv: 0, svSwing: 1, shotsAgainst: 1, starts: 1, shutouts: 0
};

const ALL_THREE = { shooting: 3, skating: 3, physicality: 3, hockeyIQ: 3, stamina: 3 };
const ALL_NINETY = { shooting: 90, skating: 90, physicality: 90, hockeyIQ: 90, stamina: 90 };

const FORWARDS = [
  { id: 'arch_snp', archetype: 'Sniper', name: 'Pure Sniper', noun: 'pure sniper',
    flavor: 'You have a quick release, and you want the puck in the net more than anyone else on the ice.',
    boost: { shooting: 8, skating: 2 },
    caps: { physicality: 75 }, sog: 1.18, pim: 0.78, zone: 'off', goals: 1.06, assists: 0.96,
    coach: 'attacking', clashes: 'defensive', moments: ['onetimer', 'shootout'] },
  { id: 'arch_ply', archetype: 'Playmaker', name: 'Elite Playmaker', noun: 'playmaker',
    flavor: 'You see the ice early and move defenders where you want them, so the passing lanes open up.',
    boost: { hockeyIQ: 8, skating: 2 },
    caps: { physicality: 75 }, sog: 0.97, pim: 0.5, zone: 'off', goals: 0.95, assists: 1.06,
    coach: 'attacking', moments: ['faceoff', 'deke'] },
  { id: 'arch_spd', archetype: 'Speedster', name: 'Speed Demon', noun: 'speedster',
    flavor: 'You\'re the fastest player on the ice most nights, and defenders back off the moment you pick up the puck.',
    boost: { skating: 8, shooting: 2 },
    caps: { physicality: 78 }, sog: 1.06, pim: 0.85, zone: 'off', goals: 1.04,
    coach: 'attacking', moments: ['deke'] },
  { id: 'arch_pwf', archetype: 'Power Forward', name: 'Power Forward', noun: 'power forward',
    flavor: 'You drop your shoulder, drive hard to the net, and overpower anyone who stands in your way.',
    boost: { physicality: 8, shooting: 2 },
    caps: { skating: 85 }, sog: 1.06, pim: 1.45, goals: 1.04,
    coach: 'defensive', moments: ['deflect', 'zone_battle'] },
  { id: 'arch_grd', archetype: 'Grinder', name: 'Grinder', noun: 'grinder',
    flavor: 'You win the puck along the boards, finish every check and kill penalties, and the coach sends you out when a shift has to go right.',
    boost: { stamina: 8, physicality: 2 },
    caps: { shooting: 78 }, sog: 0.9, pim: 1.1, zone: 'def', goals: 0.92, assists: 0.92, blocks: 1.25,
    coach: 'defensive', moments: ['zone_battle', 'hit'] },
  { id: 'arch_enf', archetype: 'Enforcer', name: 'Enforcer', noun: 'enforcer',
    flavor: 'You answer for anything done to your teammates, and the other bench knows exactly who it\'ll have to deal with.',
    boost: { physicality: 8, stamina: 2 },
    caps: { shooting: 72, skating: 82 }, sog: 0.75, pim: 2.2, zone: 'def', goals: 0.85, assists: 0.85, blocks: 1.05,
    coach: 'defensive', clashes: 'attacking', moments: ['hit'] },
  { id: 'arch_dng', archetype: 'Dangler', name: 'Dangler', noun: 'dangler',
    flavor: 'You beat people one-on-one with your hands, and in a shootout you\'re the first name on the coach\'s list.',
    boost: { shooting: 6, hockeyIQ: 4 },
    caps: { physicality: 75 }, sog: 1.04, pim: 0.7, zone: 'off', assists: 1.02,
    coach: 'attacking', clashes: 'defensive', moments: ['shootout', 'deke'] },
  { id: 'arch_all_f', archetype: 'Two-Way', name: 'Two-Way Forward', noun: 'two-way player',
    flavor: 'You play a complete 200-foot game. You\'re just as comfortable backchecking as you are leading the rush.',
    boost: ALL_THREE,
    caps: ALL_NINETY, zone: 'def', blocks: 1.1,
    coach: 'defensive', moments: ['faceoff', 'zone_battle'] }
];

const DEFENCE = [
  { id: 'arch_ofd', archetype: 'Offensive Dynamo', name: 'Offensive Dynamo', noun: 'offensive defenceman',
    flavor: 'You act as a fourth forward, driving the rush and running the power play from the blue line.',
    boost: { skating: 8, shooting: 2 },
    caps: { physicality: 75 }, sog: 1.12, zone: 'off', goals: 1.06, assists: 1.02, blocks: 0.85,
    coach: 'attacking', clashes: 'defensive', moments: ['onetimer', 'shootout'] },
  { id: 'arch_pmv', archetype: 'Puck-Mover', name: 'Puck-Mover', noun: 'puck-mover',
    flavor: 'You get the puck out of your own end on the first pass, and the forwards never have to come back for it.',
    boost: { skating: 5, hockeyIQ: 5 },
    caps: { physicality: 78 }, sog: 1.15, zone: 'off', assists: 1.05,
    coach: 'attacking', moments: ['breakout'] },
  { id: 'arch_qb', archetype: 'Powerplay QB', name: 'Powerplay QB', noun: 'powerplay quarterback',
    flavor: 'You see the ice well and move the puck to the forwards who can do something with it.',
    boost: { hockeyIQ: 8, skating: 2 },
    caps: { physicality: 75 }, sog: 0.95, pim: 0.6, zone: 'off', goals: 0.95, assists: 1.08,
    coach: 'attacking', moments: ['breakout', 'onetimer'] },
  { id: 'arch_bom', archetype: 'Point Bomber', name: 'Point Bomber', noun: 'point shooter',
    flavor: 'You have a heavy slapshot, and forwards think twice before stepping in front of it.',
    boost: { shooting: 8, physicality: 2 },
    caps: { skating: 82 }, sog: 1.25, zone: 'off', goals: 1.12, assists: 0.95,
    coach: 'attacking', moments: ['onetimer'] },
  { id: 'arch_dfd', archetype: 'Shutdown', name: 'Shutdown Defender', noun: 'shutdown defenceman',
    flavor: 'You clear the crease, block shots, and make life miserable for opposing forwards.',
    boost: { physicality: 8, hockeyIQ: 2 },
    caps: { shooting: 78 }, sog: 0.7, pim: 1.3, zone: 'def', goals: 0.9, assists: 0.92, blocks: 1.2,
    coach: 'defensive', clashes: 'attacking', moments: ['block', 'zone_battle'] },
  { id: 'arch_blk', archetype: 'Shot Blocker', name: 'Shot Blocker', noun: 'shot blocker',
    flavor: 'You\'ll get in front of anything, and you go to the rink every night knowing it\'s going to hurt.',
    boost: { physicality: 6, hockeyIQ: 4 },
    caps: { shooting: 75 }, sog: 0.8, pim: 0.9, zone: 'def', goals: 0.92, assists: 0.95, blocks: 1.4,
    coach: 'defensive', moments: ['block'] },
  { id: 'arch_enf_d', archetype: 'Enforcer', name: 'Enforcer', noun: 'enforcer',
    flavor: 'You make the front of your net the worst place in the building, and anyone who runs your goalie hears from you.',
    boost: { physicality: 8, stamina: 2 },
    caps: { shooting: 70, skating: 82 }, sog: 0.75, pim: 2.0, zone: 'def', goals: 0.85, assists: 0.88, blocks: 1.1,
    coach: 'defensive', clashes: 'attacking', moments: ['hit', 'zone_battle'] },
  { id: 'arch_all_d', archetype: 'Two-Way', name: 'Two-Way Defender', noun: 'two-way player',
    flavor: 'You pride yourself on a complete 200-foot game. You can jump into the rush or lock down the opponent\'s top line.',
    boost: ALL_THREE,
    caps: ALL_NINETY, zone: 'def', blocks: 1.1,
    coach: 'defensive', moments: ['breakout', 'block'] }
];

// A goalie's ratings sit on the skater fields: shooting is REF, skating is
// POS and physicality is AGI.
const GOALIES = [
  { id: 'arch_bfly', archetype: 'Butterfly', name: 'Butterfly Specialist', noun: 'butterfly goalie',
    flavor: 'You rely on perfect positioning and dropping to the ice efficiently to take away the lower half of the net.',
    boost: { skating: 8, physicality: 2 },
    caps: { shooting: 85 }, sv: 0.001, moments: ['breakaway', 'rebound'] },
  { id: 'arch_hyb', archetype: 'Hybrid', name: 'Athletic Hybrid', noun: 'hybrid goalie',
    flavor: 'You combine technical positioning with explosive, athletic desperation saves when the play breaks down.',
    boost: { shooting: 5, skating: 5 },
    sv: 0.001, moments: ['breakaway', 'screened'] },
  { id: 'arch_trk', archetype: 'Puck Tracker', name: 'Puck Tracker', noun: 'puck tracker',
    flavor: 'You read the play early, find the puck through traffic, and are often across before the pass is made.',
    boost: { hockeyIQ: 8, skating: 2 },
    caps: { physicality: 85 }, sv: 0.003, moments: ['screened', 'crease'] },
  { id: 'arch_acr', archetype: 'Reflex', name: 'Acrobatic', noun: 'reflex goalie',
    flavor: 'You rely on flexibility and athleticism, and you make saves that shouldn\'t be possible.',
    boost: { physicality: 8, shooting: 2 },
    caps: { skating: 85 }, svSwing: 1.25, moments: ['breakaway', 'crease'] },
  { id: 'arch_phd', archetype: 'Puck Handler', name: 'Puck Handler', noun: 'puck-handling goalie',
    flavor: 'You stop the dump-ins behind your net and move the puck before the forecheck gets there, so your team spends less time in its own end.',
    boost: { hockeyIQ: 6, stamina: 4 },
    shotsAgainst: 0.97, coach: 'attacking' },
  { id: 'arch_wrk', archetype: 'Workhorse', name: 'Workhorse', noun: 'workhorse',
    flavor: 'You want the net every night, and you\'re still sharp in your fourth start in six days.',
    boost: { stamina: 8, physicality: 2 },
    starts: 1.08, moments: ['crease'] },
  { id: 'arch_rbc', archetype: 'Rebound Control', name: 'Rebound Control', noun: 'goalie who controls rebounds',
    flavor: 'You kill the puck on the first shot, so there\'s rarely a second one.',
    boost: { skating: 6, shooting: 4 },
    sv: 0.001, shotsAgainst: 0.98, shutouts: 1, moments: ['rebound'] },
  { id: 'arch_all_g', archetype: 'Technician', name: 'Fundamentally Sound', noun: 'technician',
    flavor: 'You do everything in the crease well enough and nothing badly, and coaches like how little changes from night to night.',
    boost: ALL_THREE,
    caps: ALL_NINETY, svSwing: 0.75, moments: ['rebound'] }
];

const CODE = { shooting: 'SHT', skating: 'SKT', physicality: 'PHY', hockeyIQ: 'IQ', stamina: 'STM' };
const describe = (boost) => {
  const parts = Object.entries(boost);
  if (parts.length === 5 && parts.every(([, v]) => v === parts[0][1])) return `+${parts[0][1]} ALL`;
  return parts.map(([k, v]) => `+${v} ${CODE[k]}`).join(', ');
};

const groupOf = (pos) => (pos === 'G' ? 'G' : pos === 'LD' || pos === 'RD' ? 'D' : 'F');
const BY_GROUP = { F: FORWARDS, D: DEFENCE, G: GOALIES };

// Older careers saved a defenceman's Powerplay QB as Playmaker.
const ALIASES = { D: { Playmaker: 'Powerplay QB' } };

/** The eight cards for his position, ready for the preseason screen. */
export function archetypeCards(pos) {
  return BY_GROUP[groupOf(pos)].map(c => ({
    id: c.id, archetype: c.archetype, name: c.name, flavor: c.flavor,
    desc: describe(c.boost), effect: { ...c.boost }, allRound: c.boost === ALL_THREE
  }));
}

/** What the engine reads for an archetype. Unknown or missing ones read as none. */
export function archetypeTraits(archetype, pos) {
  const group = groupOf(pos);
  const name = ALIASES[group]?.[archetype] || archetype;
  const card = BY_GROUP[group].find(c => c.archetype === name);
  return card ? { ...DEFAULTS, ...card } : { ...DEFAULTS, archetype: null };
}

/**
 * Whether a training card suits the kind of player he is: it raises a rating
 * his archetype is built on or, for an all-rounder, the lowest one he has.
 */
export function suitsPlayer(card, player) {
  const { boost } = archetypeTraits(player?.archetype, player?.pos);
  if (!boost) return false;
  const rating = (k) => player[k] ?? 50;
  const keys = Object.keys(boost);
  const his = boost === ALL_THREE ? keys.filter(k => keys.every(o => rating(k) <= rating(o))) : keys.filter(k => boost[k] >= 4);
  return his.some(k => card?.effect?.[k]);
}

/** How much higher a minigame counts his rating for, given what kind of player he is. */
export function momentEdge(player, gameType) {
  return archetypeTraits(player?.archetype, player?.pos).moments.includes(gameType) ? MOMENT_EDGE : 0;
}

/** Every archetype a coach of this kind likes, or can't stand. */
export function archetypesFor(field, system) {
  const all = [...FORWARDS, ...DEFENCE, ...GOALIES];
  return [...new Set(all.filter(c => c[field] === system).map(c => c.archetype))];
}

/** How a coach's line about him names his kind of player, with its article. */
export function archetypeNoun(archetype) {
  const card = [...FORWARDS, ...DEFENCE, ...GOALIES].find(c => c.archetype === archetype);
  const noun = card?.noun || (archetype || '').toLowerCase();
  return `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}`;
}
