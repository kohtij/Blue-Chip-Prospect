// WORDING.
//
// How numbers, money and names are written out: ordinals, salaries, league
// names, and whether a team or league takes "the".
import { EXTRA_LEAGUES } from '../data/teams';

// A placing, written the way it is said. Appending a flat "th" to the number
// produced "the Toronto Maple Leafs sit 23th". The teens are the exception that
// catches naive versions of this: 11, 12 and 13 all take "th" despite ending in
// 1, 2 and 3, and that holds at 111, 112, 113 as well.
export const ordinal = (n) => {
  const num = Math.trunc(Number(n));
  if (!Number.isFinite(num)) return `${n}`;
  const lastTwo = Math.abs(num) % 100;
  const last = Math.abs(num) % 10;
  const suffix = (lastTwo >= 11 && lastTwo <= 13) ? 'th'
    : last === 1 ? 'st'
      : last === 2 ? 'nd'
        : last === 3 ? 'rd'
          : 'th';
  return `${num}${suffix}`;
};

// "a" or "an", by how the next word is said: an ankle, an 18-year-old, an
// 8-1 loss, a 21-year-old. Numbers go by their first spoken word, so 8, 11,
// 18 and the eighties take "an".
export const article = (next) => {
  const s = String(next ?? '').trim();
  const num = s.match(/^\d+/);
  if (num) {
    const n = num[0];
    return /^8/.test(n) || n === '11' || n === '18' ? 'an' : 'a';
  }
  return /^[aeiou]/i.test(s) ? 'an' : 'a';
};

// Contract figures, never more than three digits: $15.1M, $7.15M, $985K. Three
// significant figures with trailing zeros dropped, the same on every screen.
// The sign is the caller's.
export const formatMoney3 = (amount) => {
  const v = Math.abs(amount || 0);
  // Rounded from the whole-dollar figure, so $1,775,000 is $1.78M: rounding
  // 1.775 as a decimal gives 1.77, because 1.775 can't be stored exactly.
  const sig = (unit) => {
    const x = v / unit;
    const f = x >= 100 ? 1 : x >= 10 ? 10 : 100;
    return String(Math.round(v / (unit / f)) / f);
  };
  if (v >= 999500) return `$${sig(1000000)}M`;
  if (v >= 1000) return `$${sig(1000)}K`;
  return `$${Math.round(v)}`;
};

export const formatMoney = (amount) => {
  if (amount < 0) return `-${formatMoney(-amount)}`;
  if (amount >= 1000000) return `$${(amount / 1000000).toFixed(1)}M`;
  if (amount >= 1000) return `$${(amount / 1000).toFixed(0)}K`;
  return `$${amount}`;
};

export const formatLeagueName = (league) => {
  if (league === 'LIIGA') return 'Liiga';
  if (league === 'SWISS') return 'Swiss National League';
  if (league === 'CZECH') return 'Czech Extraliga';
  if (league === 'SLOVAK') return 'Slovak Extraliga';
  return EXTRA_LEAGUES[league]?.label || league;
};

// European clubs don't take "the", junior sides included.
// British and Australian club names do ("the Belfast Giants"), so the EIHL and
// the AIHL are left out.
export const NO_ARTICLE_LEAGUES = ['SHL', 'LIIGA', 'KHL', 'SWISS', 'DEL', 'ICEHL', 'CZECH', 'SLOVAK', 'J20', 'U20',
  ...Object.keys(EXTRA_LEAGUES).filter(id => !['EIHL', 'AIHL'].includes(id))];

// The league's own name is a separate question from its clubs'. Leksands IF
// takes no "the", but you play in the SHL, the KHL and the Czech Extraliga.
// The names that are a word rather than an initialism go without: in Liiga,
// in HockeyAllsvenskan, in Mestis.
const LEAGUE_NAME_NO_THE = ['LIIGA', 'ALLSV', 'ETTAN', 'MESTIS', 'SUOMI', 'U20M', 'U18M', 'METAL', 'MAGNUS',
  'DEN1', 'DENU20', 'DENU18', 'NORU20', 'NORU18'];

export const leagueWithArticle = (league) => {
  const formatted = formatLeagueName(league);
  return LEAGUE_NAME_NO_THE.includes(league) ? formatted : `the ${formatted}`;
};

// The same no-article rule applied to club names. Takes an already-resolved
// name so this file never has to import the team data. The recap hand-rolled
// this rule three times against two different league lists, so a KHL rival
// read "the Dynamo" while the standings line two rows down read "Dynamo".
export const withTeamArticle = (fullName, league, capitalize = false) => {
  if (NO_ARTICLE_LEAGUES.includes(league)) return fullName;
  return `${capitalize ? 'The' : 'the'} ${fullName}`;
};
