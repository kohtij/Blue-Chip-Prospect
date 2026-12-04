// CONTRACT STATUS.
//
// The rules the CBA sets on a player: entry-level terms, draft rights, NHL
// contracts, accrued seasons, restricted free agency, arbitration and who is
// an NHL free agent at all.
import { nhlFarmLeagues, chlLeagues, nhlAndAhl, juniorLeagues as allJuniorLeagues } from '../data/teams';
import { seasonYear } from './season';

// How long an entry-level contract runs, by the age he signs it: three years
// from 18 to 21, two at 22 or 23, one at 24 and up.
export const elcYears = (age) => (age <= 21 ? 3 : age <= 23 ? 2 : 1);

// Whether a player has actually signed a professional contract.
//
// signContract writes every accepted offer into player.contract the same way,
// so a college scholarship lands there with the NIL figure as the salary and
// the four years of eligibility as the term. Anything asking "salary > 0 and
// years > 0" therefore counted a freshman on a scholarship as a signed pro, and
// the entry-level offer in the offseason, which fires only for a prospect who
// has NOT signed anything, stopped firing for college players entirely: a
// drafted skater could finish four years at a programme and never once be
// offered the contract his NHL club holds his rights for.
//
// Contracts signed from here carry an explicit isScholarship flag. The league
// check is the fallback for a career already in progress when this shipped,
// and it is safe on its own: NCAA eligibility and a pro contract cannot coexist,
// so a player in the NCAA has not signed one. It deliberately does not key off
// junior leagues, because a prospect on an NHL entry-level deal can be loaned
// back to his junior club and is still very much signed.
export const hasProContract = (p) => {
  const c = p?.contract;
  if (!c) return false;
  if (c.isScholarship || p.league === 'NCAA') return false;
  return (c.salary || 0) > 0 && (c.years || 0) > 0;
};

// WHO HOLDS HIS RIGHTS.
//
// An AHL contract signed with an AHL club is a deal with that club and nobody
// else. Its NHL affiliate owns nothing, so when it runs out he is a free agent
// and the affiliate's parent has no claim on him.
//
// Contracts signed from here record whether they are NHL deals. Older ones are
// read from what they look like: AHL deals are the "Pro Roster" ones, paid in
// the low hundreds of thousands, and an NHL deal assigned to the minors pays
// at least the NHL minimum. An NHL deal can also have him loaned back to
// junior.
// HOW LONG A CLUB HOLDS AN UNSIGNED PICK.
//
// The 2025 CBA, which covers every draft from 2027 on: a club keeps the rights
// to a player it drafted at eighteen until the fourth June 1 after the draft,
// and to one drafted older until the third. It's the same for a junior, a
// college player and a European. Returns the summer they run out in (the club
// has until that June 1 to sign him), or null if nobody holds them.
// A player still in college when it comes round stays the club's until he
// leaves school; the offseason handles that case.
export const rightsExpiryYear = (p) => {
  if (!p?.rights || !p.draftYear) return null;
  if (p.rightsUntil) return p.rightsUntil;
  return p.draftYear + ((p.draftAge ?? 18) <= 18 ? 4 : 3);
};

// HOW MANY DRAFTS HE GETS.
//
// Eligible the summer he's eighteen, and again at nineteen and twenty if
// nobody takes him. A player from outside North America stays eligible one
// more year, at twenty-one. After that, nobody drafts him and he signs where
// he likes.
export const lastDraftAge = (p) => (['CAN', 'USA'].includes(p?.nat) ? 20 : 21);

// AN UNSIGNED PICK. A club holds his draft rights and he has never been under
// an NHL contract. Once he has signed one, or played in the league, the
// drafting club's rights are spent for good, even when a later deal is in the
// minors or in Europe.
export const isUnsignedPick = (p) => !!p?.rights && !p.signedNhl && !onNhlContract(p)
  && !(p.seasonHistory || []).some(s => s.league === 'NHL' || (s.stints || []).some(st => st.league === 'NHL'));

export const onNhlContract = (p) => {
  const c = p?.contract;
  if (!c || !((c.salary || 0) > 0) || c.isScholarship) return false;
  if (typeof c.nhl === 'boolean') return c.nhl;
  if (p.league === 'NHL') return true;
  if (nhlFarmLeagues.includes(p.league)) return c.role !== 'Pro Roster' && c.salary >= 500000;
  if (chlLeagues.includes(p.league)) return c.salary >= 500000;
  return false;
};

// An accrued season is one with at least forty NHL games, or thirty at 18 or
// 19, which is how the CBA counts them for free agency. Junior, college and
// AHL years do not count.
export const accruedSeasons = (p) => {
  const nowYear = seasonYear(p);
  return (p?.seasonHistory || []).filter(s => {
    const nhlGames = Array.isArray(s.stints) && s.stints.length
      ? s.stints.filter(x => (x?.league || s.league) === 'NHL').reduce((n, x) => n + (x?.games || 0), 0)
      : (s.league === 'NHL' ? (s.games || 0) : 0);
    const ageThen = (p.age || 0) - (nowYear - (s.year ?? nowYear));
    return nhlGames >= (ageThen <= 19 ? 30 : 40);
  }).length;
};

// Restricted means an NHL club holds his rights when the deal ends: he is on
// an NHL contract, under 27, and short of seven accrued seasons. A buyout
// makes him unrestricted whatever his age.
export const isRestricted = (p) =>
  onNhlContract(p) && !p.contract?.boughtOut && (p.age || 0) < 27 && accruedSeasons(p) < 7;

// Salary arbitration is a right a restricted free agent earns with
// professional seasons, and how many he needs depends on how old he was when
// he turned pro: four if he was 18 to 20, three at 21, two at 22 or 23 and one
// after that. So most players coming off an entry-level deal signed out of
// junior can't file, which is why their second contracts are bridge deals.
// Seasons in the NHL or the AHL count.
export const arbitrationEligible = (p) => {
  const nowYear = seasonYear(p);
  const pro = (p?.seasonHistory || []).filter(s =>
    nhlAndAhl.includes(s.league) || (s.stints || []).some(x => nhlAndAhl.includes(x?.league)));
  if (!pro.length) return false;
  const ageThen = (p.age || 0) - (nowYear - (pro[0].year ?? nowYear));
  const need = ageThen <= 20 ? 4 : ageThen === 21 ? 3 : ageThen <= 23 ? 2 : 1;
  return pro.length >= need;
};

// Nobody becomes an NHL free agent before he has ever been a professional.
//
// That holds always, so it is checked here rather than handled per route. A
// player is only a free agent if he has actually been a pro whose deal has run
// out, or has exhausted his amateur eligibility. An undrafted teenager still
// inside his junior window is neither.
export function isNhlFreeAgentEligible(player, juniorLeagues = allJuniorLeagues) {
  if (!player) return false;

  const hasSignedDeal = (player.contract?.salary || 0) > 0;
  const wasDrafted = Boolean(player.rights || player.draftLeague);
  const league = player.league;
  const isAmateur = juniorLeagues.includes(league) || league === 'NCAA';

  // Junior players age out at 21, college and everyone else at 22. Every
  // junior league counts, not only the CHL, because the graduation event fires
  // for all of them at 21.
  const ageOut = juniorLeagues.includes(league) ? 21 : 22;
  const agedOut = player.age >= ageOut;

  // Has been a pro and the deal has lapsed.
  if (hasSignedDeal && !isAmateur) return true;

  // Never signed anything: only once the amateur window has actually closed,
  // and then only through the graduation path, which hands him over explicitly.
  if (agedOut) return true;

  // Drafted players still inside their window belong to the club that drafted
  // them. They are not on the open market.
  if (wasDrafted) return false;

  return false;
}
