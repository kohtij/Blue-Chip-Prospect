import { useAppContext } from '../AppContext';
import { getPrimaryRival, getTeamData, isAmateurLeague, nhlFarmLeagues, nhlTeams } from '../data/teams';
import { Band } from '../home/kit';
import Offer, { OfferPage, Stay } from '../home/Offer';
import { say, signed } from '../home/words';
import { getFullTeamName, shortClub } from '../utils/appHelpers';
import { bonusCeiling } from '../utils/bonuses';
import { clubLook } from '../utils/clubLook';
import { ROLE_FLOOR, lastingText } from '../utils/clubPerks';
import { hasPlayedFor } from '../utils/clubs';
import { formatComp, offerSheetCompLong } from '../utils/contracts';
import { formatLeagueName, formatMoney, formatMoney3, isRestricted, onNhlContract, ordinal, rightsExpiryYear, withTeamArticle } from '../utils/gameHelpers';
import { seasonYear } from '../utils/season';

const EXTENSIONS = ['EXTENSION', 'QUALIFYING OFFER', 'RFA EXTENSION', 'HOMETOWN DISCOUNT'];
const years = (n) => `${n} ${n === 1 ? 'year' : 'years'}`;

export default function TransferScreen() {
  const { freeAgencyOffers, player, signContract, startNegotiation, handleArbitration, setScreen } = useAppContext();

  let owningTeam = player.team;
  let owningLeague = player.league;
  
  // Only an NHL deal belongs to the parent club. See onNhlContract.
  if (nhlFarmLeagues.includes(owningLeague) && onNhlContract(player)) {
     const parent = (nhlTeams || []).find(t => t.ahlId === player.team || t.echlId === player.team);
     if (parent) {
         owningTeam = parent.id;
         owningLeague = 'NHL';
     }
  }
  
  const owningTeamName = getFullTeamName(owningTeam, owningLeague);
  const teamDidNotOffer = !freeAgencyOffers.some(o => o.team === owningTeam);
  // "The Luleå HF" read wrong. European clubs take no article.
  const OwnerThe = withTeamArticle(owningTeamName, owningLeague, true);
  // The Europe-only market: a farewell tour, or a way out of a relegated club.
  const europeBoard = freeAgencyOffers.length > 0 && freeAgencyOffers.every(o => o.state === 'Europe');
  // The farewell tour. He chose Europe over retiring, and seeing the offers
  // shouldn't take retiring away.
  const twilightBoard = europeBoard && freeAgencyOffers.some(o => o.twilight);
  // A player leaving amateur hockey with nobody holding his rights: aged out
  // of junior or done with college undrafted, or a pick whose club let the
  // rights run out this summer. A junior club can't sign a player to a pro
  // deal, and nobody passed on anything, so the copy doesn't say a club
  // elected not to offer one.
  const summerNow = seasonYear(player);
  const leavingAmateur = (() => {
    if (player.rightsLapsedBy && player.rightsLapsedIn === summerNow) {
      return `The ${getFullTeamName(player.rightsLapsedBy, 'NHL')} let their rights to you run out, so you're a free agent and any club can sign you. These are the clubs that want you.`;
    }
    if (!isAmateurLeague(player.league) || player.rights) return null;
    return player.league === 'NCAA'
      ? "Your college hockey is done and nobody drafted you, so you're free to sign with any club. These are the clubs that want you."
      : "You've aged out of junior hockey without being drafted, so you're free to sign with any club. These are the clubs that want you.";
  })();
  // A perk as the card shows it. A promised role names the line he's kept on;
  // a development perk says what it adds each season he stays.
  const perkShown = (p) => {
    const floor = ROLE_FLOOR[p.name];
    if (floor) return { ...p, effect: player.pos === 'G' ? 'Starts in net' : floor >= 1.12 ? '1st line' : '2nd line' };
    return p.ovr > 0 ? { ...p, effect: lastingText(player.ovr, p.ovr) } : p;
  };
  // WHERE HE STANDS. His own club's side first, then the market's, read off
  // what generateOffers decided and the offers on the table.
  const situationText = (() => {
    const s = freeAgencyOffers.find(o => o.situation)?.situation;
    if (!s) return null;
    const club = withTeamArticle(owningTeamName, owningLeague);
    const own = freeAgencyOffers.find(o => o.team === owningTeam && !['HOMETOWN DISCOUNT', 'QUALIFYING OFFER'].includes(o.type));
    const discount = freeAgencyOffers.some(o => o.team === owningTeam && o.type === 'HOMETOWN DISCOUNT');
    const outside = freeAgencyOffers.filter(o => o.team !== owningTeam);
    const n = new Set(outside.map(o => o.team)).size;
    const best = Math.max(0, ...outside.map(o => o.salary || 0));
    const last = player.contract?.salary || 0;
    const f = s.form;

    let first;
    // A junior or college club can't sign him to a pro deal, so it hasn't
    // passed on anything.
    if (isAmateurLeague(owningLeague)) first = `Your ${owningLeague === 'NCAA' ? 'college' : 'junior'} hockey with ${club} is done.`;
    else if (s.verdict === 'room') first = `${OwnerThe} told your agent you won't be back. They think you've become a problem in the room.`;
    else if (s.verdict === 'cap') first = own
      ? `${OwnerThe} want to keep you, but they can't fit what you're worth under the cap. Their offer is the most they can find.`
      : `${OwnerThe} wanted to keep you but couldn't fit you under the cap.`;
    else if (s.verdict === 'form') first = `${OwnerThe} didn't like what they saw from you this year and didn't offer a new contract.`;
    else if (s.verdict === 'fringe') first = `${OwnerThe} don't see a place for you next season and didn't offer a new contract.`;
    else if (s.verdict === 'direction') first = `${OwnerThe} are going in a different direction and didn't offer you a new contract.`;
    else if (s.verdict === 'bought') first = `${OwnerThe} bought you out, so they won't be bidding.`;
    else if (!own) first = `${OwnerThe} didn't offer you a new contract.`;
    else {
      const pay = !last ? '' : own.salary >= last * 1.1 ? ', with a raise'
        : own.salary <= last * 0.8 ? `, but for less than the ${formatMoney3(last)} you were making` : '';
      first = f != null && f >= 7
        ? `${OwnerThe} made it clear they want you back${pay}${discount ? ", and they'd sign you long-term at a discount if you'd take it" : ''}.`
        : f != null && f < 4.5
          ? `${OwnerThe} offered you a new contract, but after the year you had, they aren't fighting to keep you.`
          : `${OwnerThe} offered you a new contract${pay}.`;
    }

    const words = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'];
    let second;
    if (n === 0) second = 'Nobody else has called.';
    else if (owningLeague === 'NHL' && !outside.some(o => o.league === 'NHL')) {
      second = `No other NHL club has called. ${n === 1 ? 'The other offer is' : 'The others are'} from the minors or overseas.`;
    } else {
      const other = isAmateurLeague(owningLeague) ? '' : 'other ';
      second = n >= 4 ? `Your phone hasn't stopped: ${(words[n] || String(n)).toLowerCase()} ${other}clubs want you.`
        : n === 1 ? `One ${other}club has called.` : `${words[n]} ${other}clubs have called.`;
    }
    if (own && best > own.salary * 1.15) second += ` The best of them pays ${formatMoney3(best - own.salary)} a year more than ${club}.`;

    return `${first} ${second}`;
  })();

  // An unsigned draft pick between contracts in Europe. Not a free agent: one
  // NHL club holds his rights. See generateOffers.
  const rightsBoard = freeAgencyOffers.some(o => o.rightsSummer);
  const rightsText = (() => {
    if (!rightsBoard || !player.rights) return null;
    const nhlName = getFullTeamName(player.rights, 'NHL');
    const until = rightsExpiryYear(player);
    const here = getFullTeamName(player.team, player.league);
    const offered = freeAgencyOffers.some(o => o.league === 'NHL');
    return offered
      ? `Your contract with ${here} is up, and the ${nhlName} want you over here. They've offered you your entry-level contract, and they hold your NHL rights${until ? ` until the summer of ${until}` : ''}, so no other NHL club can. Sign it, or give Europe another season and they keep your rights while they wait.`
      : `Your contract with ${here} is up. The ${nhlName} hold your NHL rights${until ? ` until the summer of ${until}` : ''}, but they haven't offered you a contract this year. Pick where you play next season.`;
  })();

  const has = (...types) => freeAgencyOffers.some(o => types.includes(o.type));
  // By its short name: two clubs can share a city, and both can be bidding.
  const nick = (team, league, cap) => withTeamArticle(shortClub(team, league), league, cap);
  const home = nick(owningTeam, owningLeague), Home = nick(owningTeam, owningLeague, true);
  const title = has('TRADE') ? 'Trade Request' : rightsBoard ? 'Your Next Contract' : has('SCHOLARSHIP', 'PRO CONTRACT') || leavingAmateur ? 'Open Market' : 'Free Agency';
  const qualified = freeAgencyOffers.find(o => o.type === 'QUALIFYING OFFER');
  const line = has('TRADE') ? 'Your agent has several trade offers. Pick where you want to go.'
    : rightsText ? rightsText
      : has('SCHOLARSHIP', 'PRO CONTRACT') ? "You're looking at other routes: an NCAA scholarship, or a pro contract in Europe."
        : europeBoard ? 'Every club here is in Europe. Pick where you play next season.'
          : has('QUALIFYING OFFER', 'RFA EXTENSION') ? (qualified
            // What a qualifying offer is, said once, so taking it isn't a button with no explanation.
            ? `You're a restricted free agent, so ${home} can match any offer you get. They offered you one year at ${formatMoney3(qualified.salary)} to keep that right. Sign a longer deal, or take the year and be in the same place next summer.`
            : `You're a restricted free agent. Another club can send you an offer sheet, but ${home} can match it and keep you.`)
            : leavingAmateur ? leavingAmateur
              : teamDidNotOffer && isRestricted(player) ? `${OwnerThe} didn't give you a qualifying offer, so you're an unrestricted free agent and any club can sign you.`
                : situationText ? situationText
                  : teamDidNotOffer ? `${OwnerThe} didn't offer you a new contract. You're on the open market.`
                    : "You're an unrestricted free agent. Sign with your own club again, or see what else is out there.";

  // One row a club. A qualifying offer and a discount go under the row of the club that made them.
  const groups = {};
  freeAgencyOffers.forEach(o => {
    const g = groups[o.team] ||= {};
    g[o.type === 'QUALIFYING OFFER' ? 'qo' : o.type === 'HOMETOWN DISCOUNT' ? 'discount' : 'main'] = o;
  });
  const rival = getPrimaryRival(player.team, player.league);
  const isRival = (o) => !!rival && (rival.id === o.team || rival.name === o.team);
  const isOwn = (o) => o.team === owningTeam || EXTENSIONS.includes(o.type);
  const isDrafter = (o) => (player.draftTeam || player.rights) === o.team;
  // His own club leads, since every other offer is measured against it, then the ones with a story.
  const weight = (o) => (isOwn(o) ? 0 : isRival(o) ? 1 : isDrafter(o) ? 2 : o.type === 'OFFER SHEET' ? 3 : 4);
  const rows = Object.values(groups).map(g => (g.main ? g : g.qo ? { ...g, main: g.qo, qo: null } : null)).filter(Boolean)
    .sort((a, b) => weight(a.main) - weight(b.main) || (b.main.salary || 0) - (a.main.salary || 0));
  const own = rows.find(g => isOwn(g.main))?.main;

  const row = ({ main: o }) => {
    const nhl = o.league === 'NHL', college = o.type === 'SCHOLARSHIP', sheet = o.type === 'OFFER SHEET';
    const club = nick(o.team, o.league || 'NHL');
    const back = isDrafter(o) && player.team !== o.team && player.fanStatus >= 400 && hasPlayedFor(player, o.team, o.league || 'NHL');
    const plus = [], minus = [];
    // What the move itself does, in a row of its own.
    const fans = o.fanHit || 0;
    if (fans) (fans > 0 ? plus : minus).push([isOwn(o) ? `Staying with ${club}` : fans < 0 ? `Leaving ${home}` : college ? 'Going to college' : o.type === 'PRO CONTRACT' ? 'Turning pro' : `Playing for ${club}`, `${signed(fans)} fans`]);
    if (own && o !== own && !isOwn(o) && nhl && own.league === 'NHL') {
      const more = o.salary - own.salary, longer = o.years - own.years;
      if (Math.abs(more) >= 25000) (more > 0 ? plus : minus).push([`A year ${more > 0 ? 'more' : 'less'} than ${home}`, `${more > 0 ? '+' : '-'}${formatMoney3(Math.abs(more))}`]);
      if (longer > 0) plus.push([`Longer than ${home} offered`, `+${years(longer)}`]);
    }
    if (college && o.salary > 0) plus.push(['Sponsorship money', formatMoney3(o.salary)]);
    // The clause in the contract has a line of its own below.
    plus.push(...(o.perks || []).filter(p => !/no-move/i.test(p.name || '')).map(perkShown));
    if (o.sbShare > 0) plus.push(['Paid up front each July 1', `${Math.round(o.sbShare * 100)}%`]);
    if (o.bonuses?.length) plus.push(['In games bonuses, at most', formatMoney(bonusCeiling(o.bonuses))]);
    if (o.nmc) plus.push(["No-movement clause, so they can't trade you or send you down", '']); else if (o.ntc) plus.push(["No-trade clause, so they can't trade you without asking", '']);
    minus.push(...(o.flaws || []).filter(f => !(o.ntc && f.effect === 'Can be traded')).map(f => (f.effect === 'Can be traded' ? { name: 'No trade protection' } : f)));
    if (sheet) minus.push([`${Home} can match it`, '']);
    const talk = !o.negotiated && !o.elc && !college && o.type !== 'QUALIFYING OFFER';
    const league = nhl ? null : [formatLeagueName(o.league), getTeamData(o.team, o.league)?.ncaaConf].filter(Boolean).join(', ');
    return (
      <Offer key={o.team} team={o.team} league={o.league || 'NHL'}
             sub={isOwn(o) ? (o.type === 'QUALIFYING OFFER' ? 'Your club’s qualifying offer' : `Stay with ${club}`) : sheet ? 'Offer Sheet' : back ? 'Where you started' : isRival(o) ? 'Your arch-rivals' : league}
             big={college ? years(o.years).replace('y', 'Y') : formatMoney3(o.salary)} small={college ? null : `/year, ${years(o.years)}`}
             lines={[college ? 'Full scholarship' : o.role?.replace(/ [A-Z](?=[a-z])/g, w => w.toLowerCase()), o.standing && `Projected to finish ${ordinal(o.standing)} in the standings`,
               o.capLeft < 0 && 'They’d have to move a contract to fit you', sheet && `${Home} would get ${offerSheetCompLong(o.salary, summerNow)}`]}
             perks={plus} flaws={minus}
             go={{ label: sheet ? 'Sign Offer Sheet' : college ? 'Commit' : o.type === 'TRADE' ? 'Accept Trade' : back ? 'Go Back' : 'Sign Deal', onClick: () => signContract(o) }}
             second={talk ? { label: 'Negotiate', onClick: () => startNegotiation(o) } : null} />
    );
  };

  const arb = rows.map(g => g.qo || g.main).find(o => o.arbitration && (o.type === 'QUALIFYING OFFER'));
  const market = freeAgencyOffers.find(o => o.market?.comps?.length)?.market;
  return (
    <OfferPage look={clubLook(owningTeam, owningLeague)} title={title} line={line} after={market && <Comparables market={market} best={Math.max(...freeAgencyOffers.map(o => o.salary || 0))} restricted={isRestricted(player)} />}>
      {rows.map(row)}
      {rows.filter(g => g.discount).map(({ discount: d }) => (
        <Stay key={`d-${d.team}`} onClick={() => signContract(d)}>{`Take ${formatMoney3(d.salary)}/year for ${years(d.years)} ${d.discountReason === 'boyhood' ? 'with the team you grew up on' : `to stay with ${home}`}, +100 fans`}</Stay>
      ))}
      {rows.filter(g => g.qo).map(({ qo }) => <Stay key={`q-${qo.team}`} onClick={() => signContract(qo)}>{`Sign for 1 Year at ${formatMoney3(qo.salary)}`}</Stay>)}
      {arb && <Stay onClick={() => handleArbitration(arb)}>File for Arbitration and Let a Judge Set 1 Year</Stay>}
      {/* He chose Europe over retiring, and seeing the offers shouldn't take retiring away. */}
      {twilightBoard && <Stay onClick={() => setScreen('retirement')}>Say No to All of Them and Retire</Stay>}
    </OfferPage>
  );
}

/** The classmates the price was built from, so the best offer can be read as short or generous. */
function Comparables({ market, best, restricted }) {
  const short = market.anchor - best;
  return (
    <Band style={{ background: '#fff', '--ground': '#fff' }} inner="py-6 web:py-9 web:flex web:gap-14">
      <div className="web:w-[420px] shrink-0">
        <h2 className="head text-[21px] web:text-[26px] leading-[1.1]">Your Agent’s Comparables</h2>
        <p className="mt-2 text-[16px] web:text-[18px] leading-[1.45] font-medium">
          {say(`He puts your market value at ${formatComp(market.anchor)} a year. ${short > market.anchor * 0.08
            ? `Your best offer is ${formatComp(short)} under that${restricted ? ', which is normal for a restricted free agent' : ''}.`
            : short >= 0 ? 'Your best offer is close to it.' : `Your best offer is ${formatComp(-short)} over it.`}${market.rightShot ? " You're a right-shot defenceman, and there aren't many of those, so he added 5%." : ''}`)}
        </p>
      </div>
      <ul className="max-web:mt-4 flex-1 list-none">
        {market.comps.map(c => (
          <li key={c.id || c.name} className="flex items-center gap-3 px-3 py-2.5 odd:bg-ice text-[16px] web:text-[17px] leading-[1.2] font-medium">
            <b className="flex-1 min-w-0">{c.name}<span className="label">, {c.pos}</span></b>
            <span className="text-right">{market.group === 'G' ? `${(c.sv || 0).toFixed(3).slice(1)} in ${c.gp} games` : `${c.pts} points in ${c.gp} games`}</span>
            <b className="w-[68px] text-right">{formatComp(c.salary)}</b>
          </li>
        ))}
      </ul>
    </Band>
  );
}
