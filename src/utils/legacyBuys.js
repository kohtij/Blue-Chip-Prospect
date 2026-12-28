// WHAT A LONG CAREER AT THE TOP CAN BUY.
//
// Three things real players have paid for once the money was there: a
// training centre of their own, a rink in their hometown with their name on
// it, and an academy. They're priced so a career third-liner never gets near
// one and a steady first-liner can buy one in his thirties (set from simulated
// careers' savings: in ten played careers a Middle Six forward retired with
// about $27M saved, and first-liners had $33M to $49M at 30 and $80M to $97M
// at 33). Each one changes the game for good,
// for the player and for the coach he becomes: they stay on player.built, so a
// rink he built as a player is still his when he's behind a bench.
//
// No imports, so the tests can load it. The callers apply Fan Status and
// Reputation, which have their own rules.

export const LEGACY_BUYS = [
  {
    id: 'centre', name: 'Your Own Training Centre', cost: 40000000,
    desc: 'Ice, a gym and a full staff in your hometown, open to you all summer.',
    effect: 'Elite summer training every year at no cost, an extra point most summers, and half the decline after 30',
    coachEffect: 'Your young players grow faster every summer'
  },
  {
    id: 'rink', name: 'A Rink With Your Name on It', cost: 55000000,
    desc: 'A community rink in your hometown, paid for by you and named after you.',
    effect: '+150 fans when it opens and +10 every season, and kids who learned to skate there turn up in later drafts',
    coachEffect: '+60 REP when it opens and +5 REP every season, and kids from it turn up in later drafts'
  },
  {
    id: 'academy', name: 'Your Own Hockey Academy', cost: 75000000,
    desc: 'A school in your name for the best young players you can find, with your coaches and your way of playing.',
    effect: 'Graduates come through every few years, and the fans follow every one of them',
    coachEffect: 'Now and then one of your graduates is ready for your roster'
  }
];

export const legacyOf = (id) => LEGACY_BUYS.find(b => b.id === id) || null;
export const owns = (p, id) => p?.built?.[id] != null;

/** Buy it: the money comes out and it's his from this season on. Returns the player, unchanged if he can't. */
export function buildOn(p, id, season) {
  const item = legacyOf(id);
  const bank = p?.stats?.earnings || 0;
  if (!item || owns(p, id) || bank < item.cost) return p;
  return {
    ...p,
    built: { ...(p.built || {}), [id]: season },
    // For the next season review (recapTiles boughtTiles).
    bought: [...(p.bought || []), { id, cost: item.cost }],
    stats: { ...p.stats, earnings: bank - item.cost }
  };
}

const ROUNDS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh'];

/**
 * One summer of what he owns: { fans, rep, lines, legacy }. fans is the Fan
 * Status a player gains, rep the Reputation a coach gains, lines what he
 * hears about, and legacy the running counts kept on player.legacy.
 */
export function legacySummer(p, season, { coach = false, rand = Math.random } = {}) {
  const built = p?.built || {};
  const legacy = { rinkKids: 0, grads: 0, ...(p?.legacy || {}) };
  let fans = 0, rep = 0;
  const lines = [];
  if (built.rink != null) {
    if (coach) rep += 5; else fans += 10;
    // A kid takes about five years to get from the rink to the draft.
    if (season - built.rink >= 5 && rand() < 0.3) {
      legacy.rinkKids += 1;
      lines.push(`A kid who learned to skate at your rink went in the ${ROUNDS[Math.floor(rand() * 7)]} round of the NHL Draft.`);
      if (!coach) fans += 5;
    }
  }
  if (built.academy != null && season - built.academy >= 3 && rand() < 0.4) {
    legacy.grads += 1;
    lines.push(legacy.grads === 1
      ? 'Your academy\'s first graduate signed his first pro contract.'
      : `Another of your academy's graduates turned pro, the ${legacy.grads === 2 ? 'second' : legacy.grads === 3 ? 'third' : `${legacy.grads}th`} so far.`);
    if (!coach) fans += 8;
  }
  return { fans, rep, lines, legacy };
}

/** The line on his Hall of Records entry, or null if he built nothing. */
export function legacyLine(p) {
  const built = p?.built || {};
  const l = p?.legacy || {};
  const parts = [];
  if (built.centre != null) parts.push('Training centre');
  if (built.rink != null) parts.push(`Rink in his name${l.rinkKids ? `, ${l.rinkKids} ${l.rinkKids === 1 ? 'kid' : 'kids'} drafted` : ''}`);
  if (built.academy != null) parts.push(`Academy${l.grads ? `, ${l.grads} ${l.grads === 1 ? 'graduate' : 'graduates'}` : ''}`);
  return parts.length ? parts.join(' · ') : null;
}
