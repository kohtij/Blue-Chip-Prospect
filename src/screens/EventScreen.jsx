import { useState } from 'react';
import { useAppContext } from '../AppContext';
import bag from '../art/bag.svg?raw';
import crutches from '../art/crutches.svg?raw';
import silverStick from '../art/silver-stick.svg?raw';
import torch from '../art/torch.svg?raw';
import { LEAGUE_CONFIG, getPrimaryRival, getTeamData } from '../data/teams';
import { Art, BigCrest, Choice, Choices, Crest, FromTo, Go, Moment, OFF, Onward, Page, Split, Story } from '../home/kit';
import Offer, { OfferPage, Stay } from '../home/Offer';
import { outOf } from '../home/perks';
import { eventTitle, say, titled } from '../home/words';
import { ENDINGS, endingArt } from '../home/endings';
import { leagueLabel } from '../utils/peers';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook, crestOn } from '../utils/clubLook';
import { formatMoney, formatMoney3, ordinal, ovrEffectText } from '../utils/gameHelpers';
import { isDefence } from '../utils/production';

/** **bold** and *quiet* inside a story. */
const words = (text) => String(text || '').split(/(\*\*.*?\*\*|\*.*?\*)/g).map((part, i) => (
  part.startsWith('**') ? <b key={i}>{say(part.slice(2, -2))}</b> : part.startsWith('*') && part.length > 1 ? <em key={i}>{say(part.slice(1, -1))}</em> : say(part)
));
/** One paragraph for each line of the text. */
const paragraphs = (text) => String(text || '').split('\n').map((p, i) => <p key={i}>{words(p)}</p>);

const GROUPS = { biz: 'Business', health: 'Health', dev: 'Development' };
/** The summer's payroll: the year's total, a bar split by person, and a line each with its share. */
function Bill({ bill: { lines, total, salary } }) {
  return (
    <div className="mt-5 web:mt-7">
      <div className="flex items-end justify-between gap-3">
        <p><span className="label block text-[15px] web:text-[17px]">Your Payroll</span><b className="wide text-[28px] web:text-[40px] leading-none">{formatMoney3(total)}</b><span className="label text-[16px] web:text-[18px]">/year</span></p>
        {salary > 0 && <p className="text-right text-[15px] web:text-[16px] leading-[1.3] font-medium">{(total / salary * 100).toFixed(1)}% of your<br />{formatMoney3(salary)} salary</p>}
      </div>
      {lines.length > 1 && <div className="mt-3 flex gap-[3px]" role="img" aria-label="Your payroll, split by person">{lines.map(l => <span key={l.label} className="h-3.5 min-w-[4px]" style={{ flex: `${l.amount} 1 0`, background: 'currentColor' }} />)}</div>}
      <ul className="mt-3 list-none p-0 flex flex-col gap-1.5">
        {lines.map(l => (
          <li key={l.label} className="flex items-baseline gap-3 text-[16px] web:text-[17px] leading-[1.3]">
            <span className="flex-1 min-w-0 font-medium">{l.label}<span className="label">, {GROUPS[l.group]}</span></span>
            {lines.length > 1 && <span className="label">{Math.round(l.amount / total * 100)}%</span>}
            <b className="w-16 text-right">{formatMoney3(l.amount)}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A contract on the table, inside the choice that signs it. */
function Deal({ k }) {
  // Exact where the offer is: the GM's raise during a holdout can be $25,000,
  // which rounds away in millions.
  const salary = k.exact ? `$${k.salary.toLocaleString('en-US')}` : formatMoney3(k.salary);
  const facts = [k.role && titled(k.role), k.starts && `Starts ${k.starts.charAt(0).toLowerCase()}${k.starts.slice(1)}`, k.nmc ? 'No-movement clause' : k.ntc && 'No-trade clause'].filter(Boolean);
  return (
    <span className="block mt-3">
      <b className="wide text-[28px] web:text-[38px] leading-none">{salary}</b>
      <span className="text-[16px] web:text-[18px] font-medium">{k.years > 0 ? `/year, ${k.years} ${k.years === 1 ? 'year' : 'years'}` : ` ${(k.caption || 'for the rest of this season').toLowerCase()}`}</span>
      {facts.length > 0 && <span className="block mt-1.5 text-[16px] web:text-[17px] leading-[1.35] font-medium">{facts.join(', ')}</span>}
    </span>
  );
}

export default function EventScreen() {
  const [picked, setPicked] = useState(null);
  const { activeEvent, handleEventChoice, player } = useAppContext();

  // One event can run straight into the next (Rivalry Night into its
  // follow-up) on this same screen, and the next one starts with nothing picked.
  const [prevEvent, setPrevEvent] = useState(activeEvent);
  if (activeEvent !== prevEvent) {
    setPrevEvent(activeEvent);
    setPicked(null);
  }
  if (!activeEvent) return <Page className="p-10 text-[18px]">One moment.</Page>;

  const raw = activeEvent.title || '';
  const title = eventTitle(raw);
  // Some are about another club than the one he's with: the one that drafted him, say.
  const who = activeEvent.from || { team: player.team, league: player.league };
  const look = clubLook(who.team, who.league);
  const isRivalryNight = raw.includes('RIVALRY NIGHT');

  // Shared click path for every choice, card or row.
  const fireChoice = (choice, key) => {
    if (picked !== null) return;
    setPicked(key);
    const release = setTimeout(() => setPicked(null), 1500);
    try {
      let modChoice = { ...choice };
      if (/COMMERCIAL|SPONSOR|ENDORSEMENT/.test(raw)) {
        const trust = player.relationships?.teammates ?? 50;
        const relHit = trust < 45 ? -15 : trust > 75 ? 5 : 0;
        if (relHit) modChoice.effect = { ...modChoice.effect, rel: { ...(modChoice.effect?.rel || {}), teammates: (modChoice.effect?.rel?.teammates ?? 0) + relHit } };
      }
      handleEventChoice(modChoice);
    } catch (e) {
      console.error('[EventScreen] handleEventChoice threw:', e);
      clearTimeout(release);
      setPicked(null);
    }
  };

  // Every choice worked out up front, so a club's offer can be drawn as a card
  // and the rest as rows.
  const prepared = (activeEvent.choices || []).map((c, key) => {
    const isTrade = (c.action === 'ACCEPT_TRADE_DEADLINE' || c.action === 'TRADE_HOLDOUT') && c.actionData?.showTeamCard;
    const isCollege = c.action === 'JOIN_NCAA' && c.actionData;
    // A major junior club offering a place, from the import draft or from the
    // club holding his rights: the same kind of decision as the colleges beside it.
    const isJunior = (c.action === 'ACCEPT_IMPORT_DRAFT' || c.action === 'JOIN_CHL')
      && c.actionData && typeof c.actionData === 'object' && !!(c.actionData.teamObj?.id || c.actionData.id);
    const club = isTrade ? { team: c.actionData.teamObj.id, league: c.actionData.lg }
      : isCollege ? { team: c.actionData, league: 'NCAA' }
        : isJunior ? { team: c.actionData.teamObj?.id || c.actionData.id, league: c.actionData.league || 'OHL' } : null;

    const choice = { ...c, perks: [...(c.perks || [])], flaws: [...(c.flaws || [])], effect: { ...(c.effect || {}) } };

    // Money a choice pays shows as a box, unless it already has one. A gamble
    // whose two outcomes pay differently shows both, and no separate price.
    const outs = [];
    let split = false;
    if (![...choice.perks, ...choice.flaws].some(x => String(x?.effect || '').includes('$'))) {
      const won = c.isRisky ? (c.successEffect?.money || 0) : (c.effect?.money || 0);
      const lost = c.isRisky ? (c.failEffect?.money || 0) : won;
      const box = (l, m) => outs.push({ v: `${m > 0 ? '+' : '-'}${formatMoney(Math.abs(m))}`, l, bad: m < 0 });
      if (won !== lost) {
        split = true;
        if (won) box('If it works', won);
        if (lost) box('If it fails', lost);
      } else if (won > 0) box('in the bank', won);
    }

    const rival = getPrimaryRival(player.team, player.league);
    let isRival = false;
    if (isTrade) {
      isRival = rival?.id === club.team;
      const charCode = club.team.charCodeAt(0) || 0;
      const fans = (n) => { choice.effect.fanStatus = (choice.effect.fanStatus || 0) + n; };
      if (isRival) { choice.flaws.push({ name: 'Arch-rival', effect: '-75 fans' }); fans(-75); }
      if (c.actionData.madePlayoffs) {
        choice.perks.push({ name: club.league === 'NCAA' ? 'Tournament team' : 'Cup run' });
        if (charCode % 2 === 0) {
          choice.perks.push({ name: 'Elite coaching', effect: ovrEffectText(player, 1) });
          choice.effect.ovr = (choice.effect.ovr || 0) + 1;
        }
      } else {
        choice.perks.push({ name: player.pos === 'G' ? 'More starts' : isDefence(player.pos) ? 'Top-pair minutes' : 'Top-six minutes' });
        if (charCode % 2 !== 0) { choice.flaws.push({ name: 'Rebuilding', effect: '-10 fans' }); fans(-10); }
      }
      // A club whose market the event already describes (the Breaking Point's
      // warm, quiet one) doesn't get a second, contradicting description.
      if (!c.actionData.keepMarket) {
        if (charCode % 3 === 0) { choice.perks.push({ name: 'Big market', effect: '+15 fans' }); fans(15); }
        else if (charCode % 3 === 1) { choice.flaws.push({ name: 'Small market', effect: '-5 fans' }); fans(-5); }
      }
    } else if (c.action === 'ACCEPT_TRADE_DEADLINE' && c.actionData?.teamObj && rival?.id === c.actionData.teamObj.id) {
      // A trade told as a story still costs him the fans when it's the rival.
      choice.effect.fanStatus = (choice.effect.fanStatus || 0) - 75;
    }

    // What it costs is the worst case across every branch: a gamble that costs
    // the same win or lose costs that either way.
    const branches = [c.effect?.money, c.successEffect?.money, c.failEffect?.money].filter(m => typeof m === 'number');
    const cost = branches.length ? -Math.min(0, ...branches) : 0;
    return { key, choice, club, isTrade, isCollege, isJunior, isRival, cost, split, outs };
  });

  // Nothing is priced out of reach if that would leave him with no way
  // forward: some of these fire in the offseason with no other way out.
  const bank = player.stats?.earnings || 0;
  const canPay = prepared.some(x => x.cost <= bank);
  for (const x of prepared) {
    x.shortBy = canPay && x.cost > bank ? x.cost - bank : 0;
    if (x.shortBy > 0) x.outs = [{ v: `-${formatMoney(x.cost)}`, l: `You’re ${formatMoney(x.shortBy)} short`, bad: true }];
    else if (x.cost > 0 && !x.split) x.outs.unshift({ v: `-${formatMoney(x.cost)}`, l: x.choice.isRisky ? 'At risk' : 'What it costs', bad: true });
    x.outs.push(...x.choice.perks.map(p => outOf(p)), ...x.choice.flaws.map(p => outOf(p, true)));
    if (!isRivalryNight && x.choice.isDevBoost && x.shortBy <= 0) x.outs.push({ first: 'Development', l: undefined });
  }

  const only = prepared.length === 1 ? prepared[0] : null;
  const carryOn = (x) => <Go onClick={() => fireChoice(x.choice, x.key)}>{titled(x.choice.label)}</Go>;
  const row = (x) => {
    const c = x.choice;
    return (
      <Choice key={x.key} title={c.label} line={c.subLabel} club={c.logo && { team: c.logo.teamId, league: c.logo.league }} picked={picked === null ? undefined : picked === x.key}
              risk={c.isRisky ? (typeof c.successChance === 'number' ? c.successChance : '') : undefined}
              outs={x.outs} lead={c.contract && <Deal k={c.contract} />} disabled={x.shortBy > 0}
              className={x.shortBy > 0 ? OFF : ''}
              onClick={() => fireChoice(c, x.key)} />
    );
  };

  // THE MOMENTS, with the page to themselves.
  if (raw.includes('CHOSEN ONE') && only) {
    const gold = { bg: '#E3AC36', fg: '#14120E' };
    return (
      <Moment look={gold} title={title} size={69} text="web:max-w-[760px]" go={carryOn(only)} gains={[{ v: '+200', l: 'Fans' }, { v: '+$50K', l: 'in the Bank' }]}
              behind={<><svg viewBox="0 0 1280 580" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-screen max-w-none h-full"><path d="M0 0H1280V580H0Z" fill="#E3AC36" /><path d="M150 0H330L130 580H0V435Z" fill="#F3CC63" /><path d="M700 0H860L660 580H500Z" fill="#CE9425" /><path d="M900 0H960L760 580H700Z" fill="#F3CC63" /><path d="M1130 0H1280V210L1152 580H930Z" fill="#CE9425" /></svg><span className="sheen" /></>}
              before={<div className="flex items-center gap-4 mb-4 web:mb-6"><Crest team={player.team} league={player.league} on={gold} className="w-12 h-12 web:w-[92px] web:h-[92px]" /><b className="head text-[18px] web:text-[28px] leading-[1.1]">Generational Talent</b></div>}
              art={<span className="worn text-[190px] web:text-[600px] leading-[.8]" style={{ '--worn': 'clamp(20px, 4vw, 46px)' }}>{player.number}</span>}>
        {activeEvent.desc}
      </Moment>
    );
  }
  if (raw.includes('DEVASTATING INJURY') && only) {
    return (
      <Moment look={look} title={title} go={carryOn(only)} gains={[{ v: '-3', l: 'OVR', bad: true }, { v: '+15', l: 'Fans' }]}
              before={<div className="mb-3 web:mb-6"><Crest team={player.team} league={player.league} on={look} className="w-12 h-11 web:w-[84px] web:h-[70px]" /></div>}
              art={<Art svg={crutches} className="w-[130px] h-[160px] web:w-[360px] web:h-[440px]" />}>
        <p>{activeEvent.desc}</p><p>You’ll miss the rest of the schedule and the playoffs.</p>
      </Moment>
    );
  }
  // The old captain wants him to have the C.
  if (raw.includes('PASSING THE TORCH') && only) {
    return (
      <Moment look={look} title={title} go={carryOn(only)} gains={[{ v: '+100', l: 'Fans' }, { v: '+2', l: 'OVR' }]}
              before={<div className="mb-3 web:mb-6"><Crest {...who} on={look} className="w-12 h-11 web:w-[84px] web:h-[70px]" /></div>}
              art={<Art svg={torch} className="w-[164px] h-[180px] web:w-[420px] web:h-[462px]" />}>
        {paragraphs(activeEvent.desc)}
      </Moment>
    );
  }
  // A thousand games in the NHL: the award itself, on its stand.
  if (raw.includes('SILVER STICK')) {
    return (
      <Moment look={look} title={title} size={64} text="web:max-w-[620px]" choices={prepared.map(row)} picking={picked !== null}
              before={<div className="mb-3 web:mb-6"><Crest {...who} on={look} className="w-12 h-11 web:w-[84px] web:h-[70px]" /></div>}
              art={<Art svg={silverStick} className="w-[290px] h-[214px] web:w-[540px] web:h-[400px]" />}>
        {paragraphs(activeEvent.desc)}
      </Moment>
    );
  }
  const waiting = raw.includes('WAIVER WIRE');
  if ((activeEvent.move && activeEvent.move.to.team) || waiting) {
    const { from, to } = activeEvent.move || {};
    const l = to ? clubLook(to.team, to.league) : look;
    const plain = only && !only.outs.length && !only.choice.isRisky;
    return (
      <Moment look={l} title={title} size={waiting ? 64 : title.length > 22 ? 62 : 76}
              before={from && from.team !== to.team && <FromTo from={from} to={to} look={l} />}
              art={waiting ? <Art svg={bag} className="w-[230px] web:w-[460px]" style={{ '--bag': l.deep.bg }} /> : <BigCrest {...to} look={l} />}
              note={plain ? only.choice.subLabel : null} go={plain && carryOn(only)} choices={plain ? null : prepared.map(row)} picking={picked !== null}>
        {paragraphs(activeEvent.desc)}
      </Moment>
    );
  }

  // A CLUB THAT GOES UP OR DOWN, drawn as the endings of a season are.
  const moved = /RELEGATED$/.test(raw) ? 'down' : /PROMOTED$/.test(raw) ? 'up' : null;
  if (moved) {
    const league = leagueLabel(moved === 'up' ? activeEvent.to || player.league : player.league);
    const size = Math.min(32, Math.floor(240 / league.length)); // The sign is drawn for a short name.
    return (
      <Moment look={look} title={title} lettered={ENDINGS[moved]} note={only?.choice.subLabel} go={only && carryOn(only)} choices={only ? null : prepared.map(row)} picking={picked !== null}
              art={<Art svg={endingArt[moved].replaceAll('__CREST__', crestOn(player.team, player.league, false) || '').replaceAll('__LG__', league).replace('font-size="32"', `font-size="${size}" dy="${(size - 32) * 0.36}"`)} className="w-[190px] h-[190px] web:w-[420px] web:h-[440px]" style={{ '--club': look.bg }} />}>
        {paragraphs(activeEvent.desc)}
      </Moment>
    );
  }

  // CLUBS THAT WANT HIM.
  const cards = isRivalryNight ? [] : prepared.filter(x => x.club);
  if (cards.length) {
    const rest = prepared.filter(x => !cards.includes(x));
    return (
      <OfferPage look={look} title={title} size={title.length > 16 ? 60 : 76} line={words(activeEvent.desc)}>
        {cards.map(({ key, choice, club, isTrade, isCollege, isJunior, isRival }) => {
          const d = choice.actionData;
          const money = choice.effect?.money || 0;
          const college = club.league === 'NCAA';
          const transfer = !!d?.transfer || college;
          const c = player.contract || {};
          // The number that leads. A traded player keeps the contract he has,
          // so that travels with him. A college offers its sponsorship money.
          // Anything with no money in it leads with where the club will finish.
          const place = d?.teamStandings != null && ordinal(Number(d.teamStandings));
          const [big, small] = isJunior ? (d.importPick ? [`${ordinal(d.importPick)}`, 'in the import draft'] : [LEAGUE_CONFIG[club.league]?.games || 68, 'games a season'])
            : isCollege || (transfer && money > 0) ? (money > 0 ? [formatMoney3(money), 'in sponsorships'] : ['4 Years', null])
              : isTrade && !transfer && c.salary > 0 ? [formatMoney3(c.salary), `/year, ${c.years} ${c.years === 1 ? 'year' : 'years'} left`]
                : place ? [place, 'projected finish'] : [null, null];
          const word = isJunior ? 'Sign' : transfer ? 'Commit' : 'Accept Trade';
          return (
            <Offer key={key} {...club} big={big} small={small} tag={isRival ? 'Arch-Rival' : null}
                   sub={isTrade ? (d.madePlayoffs ? (college ? 'Tournament Bound' : 'Playoff Bound') : 'Rebuilding') : `${college ? 'College' : 'Junior'}, ${conferenceOf(club) || leagueLabel(club.league)}`}
                   lines={[isCollege && 'Full scholarship', isTrade && place && small !== 'projected finish' && `Projected to finish ${place} in the standings`]}
                   perks={choice.perks} flaws={choice.flaws} disabled={picked !== null} go={{ label: word, onClick: () => fireChoice(choice, key) }}
                   label={`${word === 'Commit' ? 'Commit to' : word === 'Sign' ? 'Sign with' : 'Accept the trade to'} ${getFullTeamName(club.team, club.league)}`} />
          );
        })}
        {rest.map(x => (x.outs.length || x.choice.isRisky || x.choice.contract ? <div key={x.key} className="max-web:px-4">{row(x)}</div>
          : <Stay key={x.key} disabled={picked !== null} onClick={() => fireChoice(x.choice, x.key)}>{titled(x.choice.label)}</Stay>))}
      </OfferPage>
    );
  }

  // AND EVERYTHING ELSE: the story on the left, what he can do on the right.
  const rival = isRivalryNight && getPrimaryRival(player.team, player.league);
  const vs = activeEvent.against || (rival ? { team: rival.id, league: player.league } : null);
  const long = Math.max(...title.split(' ').map(w => w.length));
  const simple = only && !only.outs.length && !only.choice.isRisky && !only.choice.contract;
  return (
    <Page key={raw}>
      <Split look={look} story={(
        <Story look={look} {...who} vs={vs} title={title}
               size={long > 11 ? 50 : title.length > 24 ? 54 : title.length > 14 || long > 9 ? 62 : 80} after={activeEvent.bill && <Bill bill={activeEvent.bill} />}>
          {paragraphs(activeEvent.desc)}
        </Story>
      )}>
        {simple ? (
          <Onward>
            {only.choice.subLabel && <p className="head mb-3 web:mb-5 text-[18px] web:text-[22px] leading-[1.25]">{only.choice.subLabel}</p>}
            {carryOn(only)}
          </Onward>
        ) : <Choices picking={picked !== null}>{prepared.map(row)}</Choices>}
      </Split>
    </Page>
  );
}

const conferenceOf = ({ team, league }) => { const t = getTeamData(team, league); return league === 'NCAA' ? t?.ncaaConf : league; };
