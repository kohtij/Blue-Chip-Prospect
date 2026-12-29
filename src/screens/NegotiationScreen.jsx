import { hasStaff } from '../utils/staff';
import { useAppContext } from '../AppContext';
import { Choice, Crest, Go, Onward, Page, Press, Split, Stat } from '../home/kit';
import { oddsWord, say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { proSeasonsOf } from '../utils/waivers';
import { formatMoney3 } from '../utils/gameHelpers';
import { leagueMinimumFor, seasonYear } from '../utils/season';
import { bonusCeiling, veteranBonuses } from '../utils/bonuses';

// CONTRACT TALKS.
//
// The deal as it stands on the left with the GM's patience under it, and the
// asks on the right, grouped by what they change.
//
// A no-trade clause stops the club trading him without his say. A no-movement
// clause goes further: no trade, no waivers, no sending him down. The real rule
// only lets either take effect once a player is eligible for unrestricted free
// agency, and the game follows it.
//
// Half of each year as a signing bonus lands on July 1 and can't be taken back
// by a buyout. Games-played bonuses are only allowed on a one-year deal at
// thirty-five or older.

const round25k = (n) => Math.round(n / 25000) * 25000;
// How much a money ask moves the number. Never the same twice: a GM doesn't
// add an exact percentage, he gives what he decides to give in the moment.
const between = (lo, hi) => lo + Math.random() * (hi - lo);

// Three significant figures, so a negotiation's steps still show ($3.15M
// against $3.1M) without a big deal reading $15.13M. See formatMoney3.
const money = (n) => formatMoney3(n);

const MOOD = [
  { at: 70, word: 'Patient' },
  { at: 45, word: 'Getting Short' },
  { at: 20, word: 'Close to Walking Out' },
  { at: 0, word: 'About to Leave' }
];
const moodOf = (p) => MOOD.find(m => p > m.at) || MOOD[MOOD.length - 1];

// What the GM says back, by move and outcome. One line each, in his voice.
const REPLY = {
  safe: ['He wrote a slightly bigger number down without much argument.'],
  hardball: ['He didn\'t like it, and he moved anyway.'],
  bluff_ok: ['He believed you had another offer. The number went up a long way.'],
  bluff_no: ['He asked to see the other offer. There was no other offer.'],
  term_up_ok: ['He agreed to add a year.'],
  term_up_no: ['He wouldn\'t go a year longer, and it cost you some goodwill asking.'],
  term_down_ok: ['He took a year off the deal.'],
  term_down_no: ['He wants the term he offered, and said so.'],
  ntc_ok: ['He agreed to a no-trade clause, and took a little off the money for it.'],
  ntc_no: ['He won\'t give up the right to trade you, at least not yet.'],
  nmc_ok: ['He gave you a full no-movement clause, took real money off for it, and still looked like he regretted it.'],
  nmc_no: ['He laughed, then saw you were serious, and stopped laughing.'],
  sb_ok: ['He agreed to pay half of each year up front, and shaved a little off for the trouble.'],
  sb_no: ['He said the owner pays salary, not lump sums, and that was the end of it.'],
  gp_ok: ['He agreed to pay for games played: ten, forty and sixty.'],
  gp_no: ['He wants to see you play before he pays you for it.']
};
const answer = (key) => REPLY[key][Math.floor(Math.random() * REPLY[key].length)];

// Everything random about a move, kept outside the component so a render can
// never roll it.
function rollMove(type, { hasAgent, base, currentSalary, currentYears, ntcOdds, nmcOdds, sbOdds, gpOdds }) {
  const dmgMult = hasAgent ? 0.4 : 1.0;
  const succBoost = hasAgent ? 0.25 : 0;
  let damage = 0, dSalary = 0, dYears = 0, ok = true, trustHit = 0, reply = '', label = '';
  let grant = null;

  if (type === 'safe') {
    damage = (Math.floor(Math.random() * 10) + 5) * dmgMult;
    dSalary = Math.max(25000, round25k(base * between(0.02, 0.045)));
    label = 'Asked for a bit more'; reply = answer('safe'); trustHit = 2;
  } else if (type === 'hardball') {
    damage = (Math.floor(Math.random() * 25) + 15) * dmgMult;
    dSalary = Math.max(50000, round25k(base * between(0.055, 0.105)));
    label = 'Pushed hard'; reply = answer('hardball'); trustHit = -15;
  } else if (type === 'bluff') {
    ok = Math.random() < (0.40 + succBoost);
    damage = (ok ? 5 : 45) * dmgMult;
    dSalary = ok ? Math.max(75000, round25k(base * between(0.11, 0.19))) : 0;
    label = 'Bluffed another offer'; reply = answer(ok ? 'bluff_ok' : 'bluff_no'); trustHit = ok ? -10 : -25;
  } else if (type === 'term_up') {
    ok = Math.random() < (0.50 + succBoost) && currentYears < 8;
    damage = (ok ? 10 : 25) * dmgMult; dYears = ok ? 1 : 0;
    label = 'Asked for another year'; reply = answer(ok ? 'term_up_ok' : 'term_up_no'); trustHit = ok ? -5 : -10;
  } else if (type === 'term_down') {
    ok = Math.random() < (0.60 + succBoost) && currentYears > 1;
    damage = (ok ? 5 : 15) * dmgMult; dYears = ok ? -1 : 0;
    label = 'Asked for a shorter deal'; reply = answer(ok ? 'term_down_ok' : 'term_down_no'); trustHit = ok ? -5 : -10;
  } else if (type === 'ntc') {
    ok = Math.random() < ntcOdds;
    damage = (ok ? 10 : 22) * dmgMult;
    dSalary = ok ? -round25k(currentSalary * 0.03) : 0;
    grant = ok ? 'ntc' : null;
    label = 'Asked for a no-trade clause'; reply = answer(ok ? 'ntc_ok' : 'ntc_no'); trustHit = ok ? -3 : -8;
  } else if (type === 'nmc') {
    ok = Math.random() < nmcOdds;
    damage = (ok ? 15 : 32) * dmgMult;
    dSalary = ok ? -round25k(currentSalary * 0.06) : 0;
    grant = ok ? 'nmc' : null;
    label = 'Asked for a no-movement clause'; reply = answer(ok ? 'nmc_ok' : 'nmc_no'); trustHit = ok ? -5 : -12;
  } else if (type === 'sb') {
    ok = Math.random() < sbOdds;
    damage = (ok ? 8 : 18) * dmgMult;
    dSalary = ok ? -round25k(currentSalary * 0.02) : 0;
    grant = ok ? 'sb' : null;
    label = 'Asked for money up front'; reply = answer(ok ? 'sb_ok' : 'sb_no'); trustHit = ok ? -2 : -6;
  } else if (type === 'gp') {
    ok = Math.random() < gpOdds;
    damage = (ok ? 5 : 12) * dmgMult;
    grant = ok ? 'gp' : null;
    label = 'Asked for games-played bonuses'; reply = answer(ok ? 'gp_ok' : 'gp_no'); trustHit = ok ? 0 : -4;
  }

  return { damage, dSalary, dYears, ok, trustHit, reply, label, grant };
}

export default function NegotiationScreen() {
  const { finishNegotiation, startHoldout, negotiation, setNegotiation, player, setPlayer } = useAppContext();
  const hasAgent = hasStaff(player, 'agency');
  const n = negotiation;
  const offer = n.originalOffer;
  // The one-off cash bonus from the offer's perks, if it carried one.
  const cashBonus = (offer?.perks || []).filter(pk => /signing bonus/i.test(pk.name || '')).reduce((t, pk) => t + (pk.money || 0), 0);
  const lg = offer.league || 'NHL';
  const look = clubLook(offer.team, lg);

  const live = n.status === 'playing';
  // A restricted free agent talking to the club that holds his rights can
  // refuse to sign anything and wait for a better offer. See startHoldout.
  const canHoldOut = !!offer.rfaHoldout && !!startHoldout;
  const ntc = !!n.ntc;
  const nmc = !!n.nmc;

  // Clauses only exist in the NHL here, and only take effect for a player who
  // could otherwise walk as an unrestricted free agent: 27, or seven seasons.
  const clauseLeague = lg === 'NHL';
  // The lowest the deal can go: the NHL's minimum for an NHL contract, and
  // otherwise nothing, since a European or minor-league deal is already below
  // it and a move must never lift it there.
  const salaryFloor = lg === 'NHL' ? leagueMinimumFor(seasonYear(player)) : 0;
  const ufaEligible = (player.age || 0) >= 27 || proSeasonsOf(player) >= 7;
  const ovr = player.ovr || 70;

  // How likely a clause is to be granted. Mostly how good he is, a little the
  // agent, and the no-movement clause is a much bigger ask than the no-trade.
  const ntcOdds = Math.min(0.9, Math.max(0.08, 0.30 + (ovr - 76) * 0.03 + (hasAgent ? 0.15 : 0)));
  const nmcOdds = Math.min(0.85, Math.max(0.04, 0.12 + (ovr - 80) * 0.035 + (hasAgent ? 0.15 : 0)));
  // Signing bonuses cost the club nothing extra, only cash sooner, so a good
  // player usually gets them. Games-played bonuses cost it nothing unless he
  // plays, so most GMs say yes.
  const sbOdds = Math.min(0.9, Math.max(0.15, 0.45 + (ovr - 78) * 0.03 + (hasAgent ? 0.15 : 0)));
  const gpOdds = Math.min(0.95, 0.75 + (hasAgent ? 0.15 : 0));
  const sb = !!n.sb;
  const gp = !!n.gpBonus && n.currentYears === 1;
  const gpBlocked = !clauseLeague
    ? 'Only NHL deals carry them.'
    : (player.age || 0) < 35
      ? 'Only on a one-year deal at 35 or older.'
      : n.currentYears !== 1
        ? 'Only on a one-year deal.'
        : null;

  const push = (type) => {
    if (!live) return;
    const { damage, dSalary, dYears, ok, trustHit, reply, label, grant } = rollMove(type, {
      hasAgent, base: offer.salary, currentSalary: n.currentSalary, currentYears: n.currentYears, ntcOdds, nmcOdds, sbOdds, gpOdds
    });
    const base = offer.salary;

    if (trustHit !== 0) {
      setPlayer(p => ({
        ...p,
        relationships: {
          ...p.relationships,
          coach: Math.min(100, Math.max(0, (p.relationships?.coach ?? 50) + trustHit))
        }
      }));
    }

    const patience = n.gmPatience - damage;
    const nextRound = n.rounds + 1;

    if (patience <= 0) {
      const penalty = round25k(base * 0.15);
      setPlayer(p => ({
        ...p,
        stats: { ...p.stats, reputation: Math.max(50, (p.stats?.reputation ?? 100) - 5) },
        relationships: { ...p.relationships, coach: Math.max(0, (p.relationships?.coach ?? 50) - 40) }
      }));
      setNegotiation(prev => ({
        ...prev, gmPatience: 0, currentSalary: Math.max(salaryFloor, prev.currentSalary - penalty),
        status: 'busted', history: [...prev.history, { label, success: false }],
        msg: `He walked out of the room, and the offer he left on the table is ${money(penalty)} a year lower. Word is getting around the league that you're greedy.`
      }));
      return;
    }

    setNegotiation(prev => ({
      ...prev,
      gmPatience: patience,
      currentSalary: Math.max(salaryFloor, prev.currentSalary + dSalary),
      currentYears: prev.currentYears + dYears,
      ntc: grant === 'ntc' ? true : prev.ntc,
      // A no-movement clause includes everything a no-trade clause does.
      nmc: grant === 'nmc' ? true : prev.nmc,
      sb: grant === 'sb' ? true : prev.sb,
      gpBonus: grant === 'gp' ? true : prev.gpBonus,
      rounds: nextRound,
      history: [...prev.history, { label, success: ok }],
      status: nextRound >= prev.maxRounds ? 'maxed' : 'playing',
      msg: nextRound >= prev.maxRounds ? `${reply} That's as far as he'll go.` : reply
    }));
  };

  const mood = moodOf(n.gmPatience);
  const change = n.currentSalary - offer.salary;
  const odds = { up: 0.50 + (hasAgent ? 0.25 : 0), down: 0.60 + (hasAgent ? 0.25 : 0), bluff: 0.40 + (hasAgent ? 0.25 : 0) };

  const clauseBlocked = !clauseLeague
    ? 'Clauses are an NHL thing. Nobody here will put one in.'
    : !ufaEligible
      ? 'Not until you\'re UFA-eligible: 27, or seven pro seasons.'
      : null;

  const Ask = ({ type, title, line, off, explain }) => (off ? (
    <p className="flex-1 min-w-0 bg-white px-3.5 py-3 web:px-[18px] web:py-4 flex flex-col justify-center"><b className="head text-[18px] web:text-[20px] leading-[1.1]">{title}</b><span className="mt-1 text-[15px] web:text-[16px] leading-[1.25] font-medium">{say(off)}</span></p>
  ) : (
    <button type="button" data-choice title={explain} onClick={() => push(type)} className="press !bg-white !text-ink hover:!bg-picked border-[3px] border-ink flex-1 min-w-0 px-3 py-2.5 web:px-[15px] web:py-[13px] flex flex-col justify-center">
      <span className="head text-[18px] web:text-[20px] leading-[1.1]">{title}</span><span className="mt-1 text-[15px] web:text-[16px] leading-[1.25] font-semibold">{line}</span>
    </button>
  ));
  const Group = ({ title, children }) => (
    <section className="mt-3 web:mt-[18px]"><h2 className="head mb-1.5 web:mb-2 text-[16px] web:text-[18px] leading-[1.1]">{title}</h2><div className="flex items-stretch gap-1.5 web:gap-2">{children}</div></section>
  );

  return (
    <Page>
      <Split look={look} story={(
        <>
          <Crest team={offer.team} league={lg} on={look} className="max-web:hidden w-[150px] h-[110px] [object-position:left]" />
          <h1 className="head text-[21px] web:text-[30px] leading-[1.1] web:mt-6">The {getFullTeamName(offer.team, lg)} Offer You</h1>
          <div className="flex items-start justify-between gap-3 mt-2 web:mt-4">
            <Stat v={money(n.currentSalary)} l="a year" size="text-[46px] web:text-[86px]" small="text-[15px] web:text-[19px]" />
            <Crest team={offer.team} league={lg} on={look} className="web:hidden w-[92px] h-[72px]" />
          </div>
          {change !== 0 && <p className="mt-1.5 text-[16px] web:text-[18px] font-semibold">{`${money(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than his first offer`}</p>}
          <div className="mt-4 web:mt-6 grid grid-cols-2 gap-x-4 gap-y-3 web:gap-y-5">
            <Stat v={`${n.currentYears} ${n.currentYears === 1 ? 'Year' : 'Years'}`} l="on the deal" size="text-[23px] web:text-[33px]" />
            <Stat v={money(n.currentSalary * n.currentYears)} l="in all" size="text-[23px] web:text-[33px]" />
            {clauseLeague && <Stat v={nmc ? 'No-Move' : ntc ? 'No-Trade' : 'None'} l="trade protection" size="text-[23px] web:text-[33px]" />}
            {clauseLeague && <Stat v={sb ? 'Half' : 'Nothing'} l="paid up front" size="text-[23px] web:text-[33px]" />}
            {gp && <Stat v={money(bonusCeiling(veteranBonuses()))} l="for games played" size="text-[23px] web:text-[33px]" />}
            {/* One payment the day he signs, from the offer's perks. */}
            {cashBonus > 0 && <Stat v={money(cashBonus)} l="when you sign" size="text-[23px] web:text-[33px]" />}
          </div>
          <div className="mt-5 web:mt-8">
            <p className="flex items-baseline justify-between gap-3 text-[16px] web:text-[18px] font-bold"><span>His Patience</span><span>{n.status === 'busted' ? 'Gone' : mood.word}</span></p>
            <div role="meter" aria-label="His patience" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.max(0, Math.round(n.gmPatience))} className="mt-2 h-4 web:h-5" style={{ background: 'color-mix(in srgb, currentColor 28%, transparent)' }}><div className="h-full" style={{ width: `${Math.max(0, n.gmPatience)}%`, background: 'currentColor', transition: 'width .3s' }} /></div>
            <p className="mt-2 text-[16px] web:text-[17px] font-medium">{`${Math.min(n.rounds, n.maxRounds)} of ${n.maxRounds} asks used${hasAgent ? ', with your agent in the room' : ''}`}</p>
          </div>
        </>
      )}>
        <p role="status" className="text-[17px] web:text-[21px] leading-[1.4] font-semibold web:min-h-[60px]">{say(n.msg)}</p>
        {live ? (
          <>
            {Group({ title: 'Money', children: <>
              {Ask({ type: 'safe', title: 'A Bit More', line: 'He rarely minds', explain: 'A little more a year. Most GMs will give you this much without a fight.' })}
              {Ask({ type: 'hardball', title: 'Push Hard', line: 'Tests him', explain: 'A real bump. He gives some of it, but it costs a lot of his patience.' })}
              {Ask({ type: 'bluff', title: 'Bluff', line: `${oddsWord(odds.bluff)}, he might walk`, explain: "Tell him you have another offer. A big jump if he believes you. If he doesn't, he nearly walks." })}
            </> })}
            {Group({ title: 'Years', children: <>
              {Ask({ type: 'term_up', title: 'One More', line: oddsWord(odds.up), off: n.currentYears >= 8 && 'Eight is the most.', explain: "One more year of security, if he'll go there." })}
              {Ask({ type: 'term_down', title: 'One Fewer', line: oddsWord(odds.down), off: n.currentYears <= 1 && "It's one year already.", explain: "One year shorter, so you're back on the market sooner." })}
            </> })}
            {/* Clauses and bonus structure only exist on NHL deals here. */}
            {clauseLeague && Group({ title: 'Protection', children: clauseBlocked ? <p className="flex-1 bg-white px-3.5 py-3 web:px-[18px] web:py-4 text-[15px] web:text-[16px] leading-[1.35] font-medium">{say(clauseBlocked)}</p> : <>
              {Ask({ type: 'ntc', title: 'No-Trade', line: oddsWord(ntcOdds), off: (ntc || nmc) && 'In the deal', explain: "He can't trade you without your say. Takes about 3% off the money." })}
              {Ask({ type: 'nmc', title: 'No-Movement', line: oddsWord(nmcOdds), off: nmc && 'In the deal', explain: 'No trade, no waivers, no sending you down. Takes about 6% off the money.' })}
            </> })}
            {clauseLeague && Group({ title: 'How It’s Paid', children: <>
              {Ask({ type: 'sb', title: 'Half Up Front', line: oddsWord(sbOdds), off: sb && 'In the deal', explain: "Half of each year paid on July 1, where a buyout can't touch it. Takes about 2% off the money." })}
              {(gp || !gpBlocked) && Ask({ type: 'gp', title: 'Games Bonus', line: oddsWord(gpOdds), off: gp && 'In the deal', explain: `Up to ${money(bonusCeiling(veteranBonuses()))} more for playing 10, 40 and 60 games.` })}
            </> })}
          </>
        ) : (
          <p className="mt-3 web:mt-5 text-[17px] web:text-[20px] leading-[1.45] font-medium">{say(n.status === 'busted'
            ? 'The talks are over. You can still sign what he left on the table, or go back to your other offers.' : "He's gone as far as he'll go. Sign it, or go back to your other offers.")}</p>
        )}
        {/* A restricted free agent talking to the club that holds his rights. */}
        {canHoldOut && <Choice className="mt-3" title="Hold Out for a Better Offer" risk="No Hockey Until You Sign" onClick={startHoldout}
                               line="You skip camp and wait for the GM to call back. They hold your rights, so you can't play anywhere else, and if you haven't signed by December 1 you miss the whole season." />}
        <Onward className="flex gap-1.5 web:gap-2">
          <Press onClick={() => finishNegotiation(false)} className="web:!px-7 shrink-0">Back</Press>
          <Go onClick={() => finishNegotiation(true)} className="flex-1 !w-auto">Sign This Deal</Go>
        </Onward>
      </Split>
    </Page>
  );
}
