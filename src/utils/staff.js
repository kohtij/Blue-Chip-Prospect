// THE PEOPLE A PLAYER PAYS FOR.
//
// Staff are hired once and paid every season until they're let go: the fee for
// a season is taken when it's hired, and again each summer for the season
// after (see chargeSummer). Each one changes something the game already runs,
// and nothing here adds rating points on the day it's bought:
//
// - development: a coach gives a chance of one extra point a season in his
//   area, until an age, and never past the player's archetype ceiling
//   (staffGrowth, read by seasonSim)
// - the ageing curve: the strength coach halves the fall in skating, stamina
//   and power after 30, the nutritionist takes a little more off stamina's
//   (declineMods)
// - injuries: the physio and the nutritionist lower the odds, the physio the
//   games lost (injuryOddsFactor, injuryGamesFactor)
// - form: the mental coach halves how far a cold stretch carries into the next
//   one, and the slump event comes up less often (softenColdCarry, SLUMP_ODDS)
// - contracts: the agency lifts offers and finds one more club in free agency,
//   for a share of every season's pay (agencyLift)
// - community work: the foundation does some every season
//
// A junior has no pay, so before his first pro contract a family whose son is
// projected in the first three rounds puts a little toward his summer
// (familyBudget). Anyone projected lower pays his own way, which means going
// without.
import { shopItems } from '../data/economy';
import { archetypeTraits } from '../data/archetypes';
import { isAmateurLeague } from '../data/teams';
import { gamesInLeague } from './careerStats';
import { projectDraftPick } from './draftScouting';
import { fanGain } from './fame';
import { owns } from './legacyBuys';

export const itemOf = (id) => shopItems.find(i => i.id === id) || null;
export const hasStaff = (p, id) => (p?.staff || []).includes(id);

// The season counter the fees are kept against: the number of seasons he has
// finished. A fee paid now covers the season he's in, or the one the summer
// leads into.
const seasonKey = (p) => p?.stats?.seasonsPlayed || 0;

/** Whether he has turned pro: a paid contract outside junior and college. */
export const isPro = (p) => (p?.contract?.salary || 0) > 0 && !p?.contract?.isScholarship
  && !isAmateurLeague(p?.league);

const nhlSeasons = (p) => (p?.seasonHistory || []).filter(s => gamesInLeague(s, 'NHL') >= 20).length;
const hadLongInjury = (p) => (p?.injuryHistory || []).some(i => (i.games || 0) >= 25);

// THE FAMILY'S HELP. Only before his first pro contract, and only for a
// prospect the scouts have in the first three rounds: $40k for a first-rounder,
// $25k for a second or third.
export function familyBudget(p) {
  if (isPro(p)) return 0;
  let round = null;
  if (p?.draftPick) round = Math.ceil(p.draftPick / 32);
  else if (!p?.rights && !p?.draftTeam && (p?.age || 0) <= 17 && (p?.peers || []).length) {
    round = projectDraftPick(p, 0, false)?.round ?? null;
  }
  if (!round || round > 3) return 0;
  return round === 1 ? 40000 : 25000;
}

/** Cover for a career-ending injury: three seasons of pay, between $2M and $30M. */
export const proCoverFor = (p) => Math.min(30000000, Math.max(2000000, Math.round((p?.contract?.salary || 0) * 3 / 100000) * 100000));
export const DRAFT_COVER = 2000000;

/** What an item costs him a season, or once for the one-off kind. */
export function feeOf(p, item) {
  if (!item) return 0;
  if (item.share) return Math.round((p?.contract?.salary || 0) * item.share / 1000) * 1000;
  if (item.premium) return Math.round((p?.cover?.amount || (isPro(p) ? proCoverFor(p) : DRAFT_COVER)) * item.premium);
  return item.fee || item.cost || 0;
}

/** Every staff fee and the insurance premium, for one season. */
export function yearlyBill(p) {
  const staff = (p?.staff || []).reduce((n, id) => n + feeOf(p, itemOf(id)), 0);
  const premium = p?.cover?.kind === 'pro' ? feeOf(p, itemOf('insurance')) : 0;
  return staff + premium;
}

/**
 * Whether he can take this on now. Returns { ok, why }, where why is the
 * reason he can't, in a few words for the store row.
 */
export function availability(p, item) {
  if (!item) return { ok: false, why: '' };
  const goalie = p?.pos === 'G';
  if (item.who === 'skater' && goalie) return { ok: false, why: 'Skaters only' };
  if (item.who === 'goalie' && !goalie) return { ok: false, why: 'Goalies only' };
  if (item.id === 'pre_draft') {
    if (p?.preDraft) return { ok: false, why: 'Booked for the summer' };
    const draftYear = (p?.age || 0) === 17 && !p?.rights && !p?.draftTeam && isAmateurLeague(p?.league);
    return draftYear ? { ok: true } : { ok: false, why: 'The season before your draft' };
  }
  if (item.id === 'insurance') {
    if (p?.cover) return { ok: false, why: 'Covered' };
    if (isPro(p)) return { ok: true };
    const draftYear = (p?.age || 0) === 17 && !p?.rights && !p?.draftTeam;
    return draftYear ? { ok: true } : { ok: false, why: 'From your draft year' };
  }
  if (item.pro && !isPro(p)) return { ok: false, why: 'Once you turn pro' };
  if (item.id === 'physio' && !p?.signedNhl && !hadLongInjury(p) && (p?.season?.injury?.games || 0) < 25) return { ok: false, why: 'From your first NHL contract' };
  if (item.id === 'foundation' && nhlSeasons(p) < 3) return { ok: false, why: 'After three NHL seasons' };
  return { ok: true };
}

/** The money he can spend: his earnings, and the family's help before he turns pro. */
export const bankOf = (p) => p?.stats?.earnings || 0;

const pay = (p, amount) => ({ ...p, stats: { ...p.stats, earnings: bankOf(p) - amount } });

/** Hire someone, or buy cover or the pre-draft summer. Returns the player, unchanged if he can't. */
export function hire(p, id) {
  const item = itemOf(id);
  if (!availability(p, item).ok) return p;
  // Someone let go and hired back in the same season is already paid for.
  const repaid = item.shelf === 'staff' && (p.staffPaid || {})[id] === seasonKey(p);
  const cost = repaid ? 0 : id === 'insurance' && !isPro(p) ? Math.round(DRAFT_COVER * item.premium) : feeOf(p, item);
  if (bankOf(p) < cost) return p;
  const paid = pay(p, cost);
  if (id === 'pre_draft') return { ...paid, preDraft: true };
  if (id === 'insurance') {
    const cover = isPro(p)
      ? { kind: 'pro', amount: proCoverFor(p), paidFor: seasonKey(p) }
      : { kind: 'draft', amount: DRAFT_COVER, projRound: projectDraftPick(p, 0, false)?.round ?? 8, paidFor: seasonKey(p) };
    return { ...paid, cover };
  }
  if (hasStaff(p, id)) return p;
  return { ...paid, staff: [...(p.staff || []), id], staffPaid: { ...(p.staffPaid || {}), [id]: seasonKey(p) } };
}

/** Let someone go, or drop the cover. Nothing is refunded. */
export function letGo(p, id) {
  if (id === 'insurance') return { ...p, cover: null };
  return { ...p, staff: (p.staff || []).filter(x => x !== id) };
}

/**
 * The summer's bill: the family's help in, then each fee for the season ahead
 * that isn't already paid. Whoever he can't pay goes, dearest first. The
 * foundation does its season's work. Returns { player, credited, charged,
 * dropped }.
 */
export function chargeSummer(p) {
  const key = seasonKey(p);
  const credited = familyBudget(p);
  let next = credited ? { ...p, stats: { ...p.stats, earnings: bankOf(p) + credited } } : { ...p };
  // Draft cover runs out once he's drafted or turns pro; pro cover follows his pay.
  if (next.cover?.kind === 'draft' && (next.draftTeam || next.rights || isPro(next))) next.cover = null;
  if (next.cover?.kind === 'pro') next.cover = { ...next.cover, amount: proCoverFor(next) };

  const due = (next.staff || []).filter(id => (next.staffPaid || {})[id] !== key)
    .map(id => ({ id, fee: feeOf(next, itemOf(id)) }))
    .sort((a, b) => a.fee - b.fee);
  if (next.cover?.kind === 'pro' && next.cover.paidFor !== key) due.push({ id: 'insurance', fee: feeOf(next, itemOf('insurance')) });

  let charged = 0;
  const dropped = [];
  const staffPaid = { ...(next.staffPaid || {}) };
  for (const d of due) {
    if (bankOf(next) - charged >= d.fee) {
      charged += d.fee;
      if (d.id === 'insurance') next.cover = { ...next.cover, paidFor: key };
      else staffPaid[d.id] = key;
    } else dropped.push(d.id);
  }
  next = pay({ ...next, staffPaid }, charged);
  for (const id of dropped) next = letGo(next, id);
  // Anyone no longer allowed (a skating coach for a man who's become a goalie,
  // say) stays on the books; nothing in the game makes one disallowed later.
  if (hasStaff(next, 'foundation')) {
    next = { ...next, communityWork: (next.communityWork || 0) + 1, fanStatus: fanGain(next.fanStatus, 15) };
  }
  return { player: next, credited, charged, dropped };
}

// DEVELOPMENT. A coach is a chance of one extra point a season in his area,
// until an age. The archetype's ceiling still stops it, as it stops training.
const GROWTH = [
  { id: 'skating_coach', stat: 'skating', until: 26, chance: 0.35, who: 'skater' },
  { id: 'goalie_coach', stat: 'skating', until: 26, chance: 0.35, who: 'goalie' },
  { id: 'strength', stat: 'physicality', until: 28, chance: 0.25 },
  { id: 'strength', stat: 'stamina', until: 28, chance: 0.25 },
  { id: 'video', stat: 'hockeyIQ', until: 30, chance: 0.3 }
];
export function staffGrowth(p, newAge) {
  const st = {};
  const { caps } = archetypeTraits(p?.archetype, p?.pos);
  // His own training centre: most summers, a point on whatever is weakest
  // and still under his ceiling, at any age (utils/legacyBuys).
  if (owns(p, 'centre') && Math.random() < 0.6) {
    const open = ['shooting', 'skating', 'physicality', 'hockeyIQ', 'stamina'].filter(k => caps?.[k] == null || (p[k] ?? 0) < caps[k]);
    const weakest = open.sort((a, b) => (p[a] ?? 0) - (p[b] ?? 0))[0];
    if (weakest) st[weakest] = 1;
  }
  for (const g of GROWTH) {
    if (!hasStaff(p, g.id) || newAge > g.until) continue;
    if (g.who === 'skater' && p.pos === 'G') continue;
    if (g.who === 'goalie' && p.pos !== 'G') continue;
    if (caps?.[g.stat] != null && (p[g.stat] ?? 0) >= caps[g.stat]) continue;
    if (Math.random() < g.chance) st[g.stat] = (st[g.stat] || 0) + 1;
  }
  return st;
}

/** How much of each attribute's yearly fall after 30 he keeps taking. */
export function declineMods(p) {
  const m = { skating: 1, stamina: 1, physicality: 1, shooting: 1, hockeyIQ: 1 };
  if (hasStaff(p, 'strength')) { m.stamina = 0.5; m.physicality = 0.5; }
  if (hasStaff(p, 'nutritionist')) m.stamina *= 0.7;
  // His own training centre halves what's left.
  if (owns(p, 'centre')) for (const k of Object.keys(m)) m[k] *= 0.5;
  return m;
}

export const injuryOddsFactor = (p) => (hasStaff(p, 'physio') ? 0.8 : 1) * (hasStaff(p, 'nutritionist') ? 0.88 : 1);
export const injuryGamesFactor = (p) => (hasStaff(p, 'physio') ? 0.8 : 1);

/** A cold stretch carries half as far into the next one with a mental coach. */
export const softenColdCarry = (p, carry) => (hasStaff(p, 'mental') && carry < 1 ? 1 - (1 - carry) * 0.5 : carry);
/** How often the slump event comes up, against the usual 0.7. */
export const slumpOdds = (p) => (hasStaff(p, 'mental') ? 0.42 : 0.7);

/** What the agency adds to every offer, and the club it adds in free agency. */
export const agencyLift = (p) => (hasStaff(p, 'agency') ? 1.06 : 1);

/**
 * This summer's group, as the number of preseason options it guarantees are
 * among the stronger ones: one for a training group, two for an elite group.
 */
export const summerGroupTier = (p) => (owns(p, 'centre') ? 2 : p?.summerGroup?.season === seasonKey(p) ? p.summerGroup.tier || 0 : 0);
// The summer plan is a standing choice, made once and kept every summer until
// he changes it in the store or can't pay for it. See summer/staffing.
export const SUMMER_GROUPS = [
  { tier: 0, label: 'At home', cost: 0, effect: "The club's program and your own work." },
  { tier: 1, label: 'Training group', cost: 25000, effect: 'You pick one of three workouts at camp. One of the three is always Rare or Epic, which means a bigger boost.' },
  { tier: 2, label: 'Elite group', cost: 60000, effect: 'You pick one of three workouts at camp. Two of the three are always Rare or Epic, which means a bigger boost.' }
];
export const joinSummerGroup = (p, tier) => {
  const g = SUMMER_GROUPS[tier] || SUMMER_GROUPS[0];
  if (bankOf(p) < g.cost) return { ...p, summerGroup: { tier: 0, season: seasonKey(p) } };
  return pay({ ...p, summerGroup: { tier: g.tier, season: seasonKey(p) } }, g.cost);
};

// OLD SAVES. The store used to sell one-off items. Staff carry over to their
// new versions with this season paid; everything else is refunded at what it
// cost, and the season boosts are dropped with it.
const OLD = {
  physio: 'physio', psych: 'mental', agent: 'agency', coach: 'strength'
};
const OLD_PRICES = {
  watch: 25000, sports_car: 180000, charity_gala: 75000, hyperbaric: 120000, penthouse: 2500000,
  junior_team: 8000000, cryo: 15000, chef: 45000, skills_camp: 80000, video_coach: 30000
};
export function upgradeOldShop(p) {
  if (!p || p.staff) return p;
  const inv = p.inventory || [];
  const staff = [...new Set(inv.map(id => OLD[id]).filter(Boolean))];
  const refund = inv.reduce((n, id) => n + (OLD_PRICES[id] || 0), 0)
    + (p.buffs || []).reduce((n, b) => n + (OLD_PRICES[b?.id] || 0), 0);
  const key = seasonKey(p);
  return {
    ...p, staff, inventory: [], buffs: [],
    staffPaid: Object.fromEntries(staff.map(id => [id, key])),
    stats: { ...p.stats, earnings: bankOf(p) + refund }
  };
}
