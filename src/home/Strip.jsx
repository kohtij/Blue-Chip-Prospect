// THE PLAYER STRIP.
//
// Who you are and how you're doing, on every screen of a career but the big
// moments: under the story on the web, and the first thing on a phone. Past the
// attributes it folds away, and on the web some screens start with it open. The coach has
// the same strip (coach/CoachDashboard.jsx), made of the pieces here.
import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { LEAGUE_COUNTRY, juniorLeagues, nationalities, nhlAndAhl } from '../data/teams';
import { bonusCeiling, salaryParts } from '../utils/bonuses';
import { clubPerksHere } from '../utils/clubPerks';
import { clubLook, nationLook } from '../utils/clubLook';
import { nationalTrust } from '../utils/intlRun';
import { accruedSeasons, formatMoney, getActiveStat, isRestricted, onNhlContract, resolveRole, summariseStints } from '../utils/gameHelpers';
import { getFullTeamName } from '../utils/appHelpers';
import { leagueLabel, shootsOf } from '../utils/peers';
import { depthAhead, roomFor } from '../utils/roster';
import { isElc, seasonYear } from '../utils/season';
import { ChallengeBand, Letter } from './Bits';
import Fit from './Fit';
import { Crest, Flag, Press } from './kit';
import { RATINGS, ground } from './look';
import { seasonBits } from './stats';

const ONE = { web: [26, 23, 20], phone: [21, 19, 17] };
const TWO = { web: [20, 18, 16], phone: [17, 16, 15, 14] };
// The NHL, the AHL, the ECHL, the CHL, the USHL and college go without a flag. The AlpsHL is three countries'.
const FLAG = { ...LEAGUE_COUNTRY, SPHL: 'USA', BCHL: 'CAN', ALPS: 'EU' };

// The crests come in pictures with empty space of all sizes round them. That goes, so each one is as big as its room allows.
const drawn = {};
function trimOf(img) {
  // The NHL's are cropped in clubLook, and a picture from another site can't be read.
  if (/\.svg/.test(img.src) || !img.src.startsWith(window.location.origin)) return null;
  const n = 60;
  const ctx = Object.assign(document.createElement('canvas'), { width: n, height: n }).getContext('2d');
  ctx.drawImage(img, 0, 0, n, n);
  const { data } = ctx.getImageData(0, 0, n, n);
  const solid = (x, y) => data[(y * n + x) * 4 + 3] > 20;
  const all = [...Array(n).keys()];
  const rows = all.filter(y => all.some(x => solid(x, y))), cols = all.filter(x => all.some(y => solid(x, y)));
  if (!rows.length) return null;
  const [t, b, l, r] = [rows[0], n - 1 - rows.at(-1), cols[0], n - 1 - cols.at(-1)].map(v => v / n);
  const ratio = img.naturalWidth / img.naturalHeight;
  const part = (v) => `calc(var(--h) * ${-v})`;
  return { '--h': `min(calc(var(--most) / ${1 - t - b}), calc(var(--w) / ${ratio * (1 - l - r)}))`, height: 'var(--h)', width: `calc(var(--h) * ${ratio})`, maxWidth: 'none', margin: [t, r * ratio, b, l * ratio].map(part).join(' ') };
}
/**
 * The club's crest with its league under it. Every crest has the same room, whatever its shape, and sits in the middle
 * of it, so the league is always in the same place. A national team's has nothing under it, so it sits in the middle of it all. The column is as wide as the longest league, for the same reason.
 */
function ClubCrest({ team, league, src }) {
  const key = src || `${league}.${team}`, nat = FLAG[league];
  const [trim, setTrim] = useState(drawn[key]);
  const box = { onLoad: e => setTrim(drawn[key] = trimOf(e.currentTarget)), className: 'w-(--w) h-(--most)', style: trim };
  return (
    <div className={`shrink-0 max-web:self-start w-[98px] max-[379px]:w-[93px] h-[72px] web:w-[116px] web:max-[1259px]:w-[102px] web:h-[87px] flex flex-col items-center ${src ? 'justify-center' : ''} gap-1 web:gap-2.5 [--w:68px] [--most:54px] web:[--w:88px] web:[--most:60px]`}>
      <span className="w-(--w) h-(--most) flex items-center justify-center">
        {src ? <img src={src} alt="" {...box} className={`${box.className} object-contain shrink-0`} /> : <Crest team={team} league={league} {...box} />}
      </span>
      {team && !src && <span className="label flex items-center gap-[5px] web:gap-1.5 text-[13px] max-[379px]:text-[12px] web:text-[15px] web:max-[1259px]:text-[13px] leading-[1.1] whitespace-nowrap">
        {nat && <Flag nat={nat} src={nat === 'EU' ? '/img/flags/eu.svg' : null} className="w-auto h-3 web:h-3.5 outline-1 -outline-offset-1 outline-ink/20" />}{leagueLabel(league).replace(/^(Czech|Slovak) /, '')}
      </span>}
    </div>
  );
}

/** One small number of a band: 61 Games. short is what a phone has room for. */
export function Bit({ v, l, short, className = '' }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <b className="head block text-[17px] web:text-[24px] leading-[1.05] web:leading-none !font-black whitespace-nowrap">{v}</b>
      <span className="label block mt-0.5 web:mt-1 text-[13px] web:text-[14px] leading-[1.2] whitespace-nowrap">{short ? <><span className="web:hidden">{short}</span><span className="max-web:hidden">{l}</span></> : l}</span>
    </div>
  );
}
export const Bits = ({ title, items, note, className = '' }) => (
  <div className={`min-w-0 ${className}`}>
    <h3 className="head text-[14px] web:text-[16px] leading-[1.2] mb-1.5 web:mb-[11px]">{title}</h3>
    <div className="flex flex-wrap justify-between gap-x-1.5 gap-y-2 web:gap-x-2.5 web:gap-y-3">{items.filter(Boolean).map(b => <Bit key={b.l} {...b} />)}</div>
    {note && <p className="label mt-2 text-[13px] web:text-[14px] leading-[1.35]">{note}</p>}
  </div>
);

/** What a number has just moved by, beside it. */
const Up = ({ n, className = '' }) => <span className={`px-1 mr-1 text-[12px] web:text-[13px] leading-[1.35] font-extrabold text-white whitespace-nowrap ${n > 0 ? 'bg-good' : 'bg-bad'} ${className}`}>{n > 0 ? '+' : '-'}{Math.abs(n)}</span>;

/** A bar with a name and a number, for the people who have an opinion of you. */
export const Meter = ({ name, v, up, wide }) => (
  <div className="flex-1 min-w-0 flex flex-col justify-end web:flex-row web:items-center web:gap-2.5">
    <span className={`flex items-baseline justify-between gap-2 text-[13px] web:text-[15px] leading-[1.1] ${wide ? "web:w-[122px]" : "web:w-[84px]"}`}><span className="label">{name}</span><b className="head web:hidden text-[14px]">{up ? <Up n={up} /> : null}{v}</b></span>
    <span aria-hidden="true" className="block max-web:mt-1 h-[7px] web:h-3.5 web:flex-1" style={{ background: `linear-gradient(90deg, currentColor ${v}%, color-mix(in srgb, currentColor 28%, transparent) 0)` }} />
    <b className="head max-web:hidden w-[34px] text-right text-[17px] leading-none relative">{up ? <Up n={up} className="absolute right-full mr-1 -top-0.5" /> : null}{v}</b>
  </div>
);
export const Behind = ({ people, wide }) => (
  <div>
    <h3 className="head max-web:hidden text-[16px] leading-[1.2] mb-[11px]">Who’s Behind You</h3>
    <div className="flex web:flex-col gap-3.5 web:gap-[9px]">{people.map(([name, v, up]) => <Meter key={name} name={name} v={Math.round(v)} up={up} wide={wide} />)}</div>
  </div>
);

const LADDER = [['Unknown', 0], ['Known', 100], ['Loved', 300], ['Icon', 600], ['Legend', 1000]];

/** How many fans you have, the five steps, and what the next one takes. */
export function Fans({ fans, tier, ladder = LADDER, title = 'Fans' }) {
  const at = Math.max(0, ladder.findIndex(([n]) => n === tier.label));
  const from = ladder[at][1];
  const top = tier.req === 0;
  const part = top ? 100 : Math.min(100, ((fans - from) / Math.max(1, (tier.next || 1000) - from)) * 100);
  return (
    <div className="min-w-0">
      <h3 className="head max-web:hidden text-[16px] leading-[1.2] mb-[11px]">{title}</h3>
      <div className="flex items-baseline gap-[7px] web:gap-[9px]">
        <b className="head text-[18px] web:text-[28px] leading-none">{Math.round(fans)}</b>
        <b className="head text-[15px] web:text-[20px] leading-none"><span className="web:hidden">{title}, </span>{tier.label}</b>
        {!top && <span className="label ml-auto text-[13px] web:text-[14px]">{Math.ceil(tier.req)} more to {tier.nextLabel}</span>}
      </div>
      <div role="img" aria-label={`${tier.label}, step ${at + 1} of ${ladder.length}`} className="mt-[7px] web:mt-2.5 flex gap-[3px]">
        {ladder.map(([name], i) => (
          <span key={name} className="flex-1 min-w-0">
            <span className="block h-[9px] web:h-3.5" style={{ background: `linear-gradient(90deg, currentColor ${i < at ? 100 : i === at ? part : 0}%, color-mix(in srgb, currentColor 28%, transparent) 0)` }} />
            <span className={`max-web:hidden block mt-[5px] text-[13px] leading-[1.1] ${i === at ? 'font-black' : 'label'}`}>{name}</span>
          </span>
        ))}
      </div>
      {top && tier.need && <p className="label mt-1.5 text-[13px] web:text-[14px] leading-[1.35]">{tier.need}.</p>}
    </div>
  );
}

/** The five numbers in their colours, with what just changed beside each. On a phone each one's name is in its colour too, and they stand side by side. */
export function Ratings({ items, changes, className = '' }) {
  return (
    <div className={`flex justify-between gap-[3px] web:gap-1.5 ${className}`}>
      {items.map(r => {
        const d = changes?.[r.key] || 0;
        return (
          <div key={r.key} className="text-center max-web:flex-1 min-w-0 web:min-w-[70px] max-web:pt-1.5 max-web:pb-[5px] max-web:bg-(--hue) max-web:text-white relative" style={{ '--hue': r.hue }}>
            <b className={`block web:bg-(--hue) text-white web:py-[5px] mb-0.5 web:mb-1 text-[20px] web:text-[32px] leading-none !font-black ${r.v > 99 ? 'tracking-[-.05em]' : ''}`}>{r.v}</b>
            {d !== 0 && <Up n={d} className="absolute -top-2.5 -right-1.5" />}
            <span className="web:label block text-[13px] max-[379px]:text-[12px] web:text-[15px] leading-[1.15] web:leading-[1.2] max-web:font-medium whitespace-nowrap">{r.short ? <><span className="web:hidden">{r.short}</span><span className="max-web:hidden">{r.l}</span></> : r.l}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Retiring ends the career, so it's a quiet link that asks first. */
export function Retire({ onRetire, what = 'Your career ends here, and you can’t come back to it.', title = 'Retire for Good?', word = 'Retire' }) {
  const [asking, setAsking] = useState(false);
  return (
    <div className="web:relative">
      <button type="button" onClick={() => setAsking(a => !a)} aria-expanded={asking}
              className={`min-h-11 web:min-h-[46px] min-w-[60px] px-2 !text-center text-[15px] underline underline-offset-[3px] cursor-pointer hover:text-ink ${asking ? 'font-bold' : 'font-semibold text-[#4A5560]'}`}>{asking ? 'Cancel' : word}</button>
      {asking && (
        <div className="absolute z-30 left-4 right-4 top-[calc(100%-4px)] web:left-auto web:right-0 web:top-auto web:bottom-[calc(100%+8px)] web:w-[340px] bg-white border-[3px] border-ink p-4 web:p-5 shadow-[0_10px_34px_rgb(20_18_14/.28)]">
          <b className="head block text-[20px] web:text-[22px] leading-[1.1]">{title}</b>
          <p className="mt-1.5 text-[16px] leading-[1.4] font-medium">{what}</p>
          <button type="button" onClick={onRetire} className="mt-3.5 w-full min-h-12 bg-bad text-white !text-center text-[17px] font-bold cursor-pointer hover:bg-[#9E0E22]">{word}</button>
        </div>
      )}
    </div>
  );
}

/** The white row, the fold and the bands. Player and coach both fill this in. */
export function StripFrame({ label, look, crest, name, letter, line, type, overall, ratings, changes, up = 0, buttons, retire, challenge, bands, fold = 'Season, Contract and Fans', where, opens = false }) {
  // Folded away or not, screen by screen: opens says how this one starts on
  // the web, and once he's pressed it here it stays the way he left it.
  const [pressed, setPressed] = useState({});
  const open = pressed[where] ?? (opens && window.matchMedia('(width >= 1200px)').matches);
  const toggle = () => setPressed(p => ({ ...p, [where]: !open }));
  const chevron = <svg viewBox="0 0 24 24" aria-hidden="true" className={`w-5 h-5 web:w-6 web:h-6 ${open ? 'rotate-180' : ''}`}><path d="M5 9l7 7 7-7" fill="none" stroke="currentColor" strokeWidth="3.4" /></svg>;
  const who = (size) => (
    <div className="flex-1 min-w-0">
      <Fit text={name} one={ONE[size]} two={TWO[size]} className="head leading-[1.05]" />
      {crest.team && (size === 'web' ? <Fit text={crest.name || getFullTeamName(crest.team, crest.league)} one={[15, 14, 13]} two={[13]} className="mt-0.5 leading-[1.2] font-bold" />
        : <p className="mt-1 text-[14px] leading-[1.2] font-bold">{crest.name || getFullTeamName(crest.team, crest.league)}</p>)}
      <div className="mt-[3px] web:mt-0.5 flex items-center gap-1.5 text-[14px] max-[379px]:text-[13px] leading-[1.2] whitespace-nowrap">{letter && <Letter letter={letter} look={look} />}{line}</div>
      {type && size === 'web' && <div className="head mt-0.5 text-[14px] leading-[1.2]">{type}</div>}
    </div>
  );
  const total = (
    <div className="text-center shrink-0 web:mr-2.5 relative">
      <b className={`wide block text-[40px] ${overall > 99 ? 'web:text-[42px]' : 'web:text-[52px]'} leading-[.9]`}>{overall}</b>
      {up !== 0 && <Up n={up} className="absolute -top-3 -right-4" />}
      <span className="label text-[13px] web:text-[15px] leading-[1.1]">Overall</span>
    </div>
  );
  return (
    <section aria-label={label} className="strip home max-web:relative z-20 web:contents">
      {/* On the web it's frozen to the bottom of the window until the page gets to where it belongs, above the bands and the footer. */}
      <div className="strip-row relative z-10 bg-white web:sticky web:z-30 web:shadow-[0_-8px_24px_rgb(20_18_14/.10)]">
        <div className="relative max-w-[1280px] mx-auto px-4 py-3 web:px-10 web:py-0 web:min-h-[108px] web:flex web:items-center web:gap-4">
          <div className="flex items-center gap-3 web:gap-4 web:flex-1 min-w-0">
            <ClubCrest key={`${crest.league}.${crest.team}`} {...crest} />
            <div className="contents web:hidden">{who('phone')}</div>
            <div className="contents max-web:hidden">{who('web')}</div>
            {total}
          </div>
          <Ratings items={ratings} changes={changes} className="mt-2.5 web:mt-0" />
          {/* As wide with one button in it as with all of them, so the numbers beside it stay put. */}
          <div className="mt-2.5 web:mt-0 flex flex-wrap gap-1.5 web:ml-1 web:w-[308px]">{buttons}
            <button type="button" onClick={toggle} aria-expanded={open} aria-label={fold} title={open ? 'Hide' : fold} className="press max-web:!hidden shrink-0 w-[46px] h-[46px] !flex items-center justify-center">{chevron}</button>
            {retire}
          </div>
        </div>
      </div>
      <div className={open ? '' : 'web:hidden'}>{challenge}</div>
      <button type="button" onClick={toggle} aria-expanded={open} className="press head web:hidden w-full flex items-center justify-between px-4 min-h-11 text-[15px]">
        {open ? 'Hide the Rest of Your Card' : fold}
        {chevron}
      </button>
      <div className={open ? '' : 'hidden'}>
        {bands.map((b, i) => b && (
          <div key={i} style={ground(i ? look : look.deep)}>
            <div className={`max-w-[1280px] mx-auto px-4 pt-[11px] pb-3.5 web:px-10 web:pt-5 web:pb-[22px] flex flex-col gap-3 web:grid web:gap-12 ${b.cols}`}>{b.of}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
/** A button of the strip. under puts it on a line of its own on the web: beside the others it took the room his name needs. */
export const StripButton = ({ under, ...props }) => <Press className={`flex-1 web:flex-auto !min-h-11 ${under ? 'web:!min-h-9 web:order-last web:basis-full' : 'web:!min-h-[46px]'} !px-2 web:!px-[15px] !text-[15px] whitespace-nowrap`} {...props} />;

/** Whether his national team has him, and what it calls him there. */
function countryWord(player) {
  const junior = (player.age || 0) <= 19;
  const all = [];
  for (const s of player.seasonHistory || []) all.push(...(s.intl || (s.intlData ? [s.intlData] : [])));
  if (player.pendingIntl?.intlData) all.push(player.pendingIntl.intlData);
  if (player.intlRun) all.push({ tournamentName: player.intlRun.tournamentName, letter: player.intlRun.letter || null });
  // His letter from the last tournament at his level, junior or senior.
  const letter = all.filter(t => /junior|u20|u18/i.test(String(t?.tournamentName || '')) === junior).at(-1)?.letter || null;
  const o = player.ovr;
  const word = junior ? (o >= 68 ? 'Star' : o >= 60 ? 'Under-20' : o >= 55 ? 'Bubble' : null)
    : o >= 88 ? 'Icon' : o >= 80 ? 'Regular' : o >= 75 ? 'Bubble' : null;
  return letter === 'C' ? 'Captain' : letter === 'A' ? 'Alternate' : word;
}

/** The contract, in the three or four numbers that matter. */
function dealBits(player) {
  const c = player.contract || {};
  const junior = juniorLeagues.includes(player.league);
  const years = c.years;
  const yrs = `${years} ${years === 1 ? 'Year' : 'Years'}`;
  if (player.league === 'NCAA' || c.isScholarship) return [years !== undefined && { v: yrs, l: 'of Eligibility', short: 'Eligibility' }];
  if (junior || !c.salary) return [{ v: 'No Deal', l: junior && player.age >= 20 ? 'Overage Season' : 'Yet' }];
  let status = `${leagueLabel(player.league)} Deal`;
  if (onNhlContract(player)) {
    const rfa = isRestricted(player);
    status = isElc(c) || (rfa && accruedSeasons(player) < 3 && c.salary <= 1000000) ? 'ELC' : rfa ? 'RFA' : 'UFA';
  } else if (!nhlAndAhl.includes(player.league)) status = null;
  return [{ v: formatMoney(c.salary), l: 'a Year' }, { v: yrs, l: status ? `Left, ${status}` : 'Left' }];
}
/** What the deal protects, how it's paid and what an old club still owes. */
function dealNote(player) {
  const c = player.contract || {};
  const live = (c.years || 0) > 0;
  return [
    live && (c.nmc ? 'No-movement clause' : c.ntc ? 'No-trade clause' : null),
    live && c.sbShare > 0 && `${formatMoney(salaryParts(c).bonus)} of it paid every July 1`,
    live && c.bonuses?.length && `Bonuses up to ${formatMoney(bonusCeiling(c.bonuses))} a season`,
    ...(player.buyouts || []).map(b => `${formatMoney(b.perYear)}/year from the ${getFullTeamName(b.team, 'NHL')} buyout, ${b.seasonsLeft} more ${b.seasonsLeft === 1 ? 'season' : 'seasons'}`)
  ].filter(Boolean).join('. ');
}

/** The strip at a tournament. The run on screen is the one the tournament page saves as it goes. */
function NationStrip({ player, tier, changes, onCareer, onShop, onRetire }) {
  const { screenProgress } = useAppContext();
  const at = screenProgress?.kind === 'intl' ? screenProgress.data : null;
  const run = at?.run || player.intlRun;
  const nation = nationalities.find(n => n.id === player.nat);
  const look = nationLook(player.nat, nation?.img);
  const goalie = player.pos === 'G', st = run?.stats || {}, n = st.games || 0;
  const been = (player.seasonHistory || []).flatMap(h => h.intl || (h.intlData ? [h.intlData] : []));
  const medals = been.filter(t => /medal/i.test(t.finish || '')).length;
  const role = run?.letter === 'C' ? 'Captain' : run?.letter === 'A' ? 'Alternate' : run?.depth && !run.promoted ? (goalie ? 'Backup' : 'Extra Man') : goalie ? 'Starter' : 'Regular';
  const trust = nationalTrust(player, at?.done ? null : run);
  return (
    <StripFrame
      where="intl-tournament" label="Your player" look={look} name={player.name} letter={run?.letter || null} fold="Tournament, Fans and Teammates"
      crest={{ team: player.nat, league: 'nation', name: nation?.name || player.nat, src: look.badge || nation?.img }}
      line={<span className="label">{player.pos} • {goalie ? 'Catches' : 'Shoots'} {shootsOf(player)} • Age {player.age}</span>}
      type={player.archetype || null} overall={player.ovr}
      ratings={RATINGS.map(r => ({ key: r.key, hue: r.hue, l: r.name(goalie), short: r.key === 'hockeyIQ' ? 'IQ' : null, v: getActiveStat(player, r.key) }))}
      changes={changes} up={changes?.ovr || 0}
      buttons={<>
        <StripButton onClick={onCareer}>Your Career</StripButton>
        {onShop && <StripButton onClick={onShop}>Shop</StripButton>}
      </>}
      retire={<Retire onRetire={onRetire} />}
      bands={[
        { cols: 'web:grid-cols-[1.35fr_1fr]', of: <>
          <Bits title="This Tournament" items={goalie ? [
            { v: n, l: 'Games' }, { v: st.shots ? (st.saves / st.shots).toFixed(3).slice(1) : '.000', l: 'Save Percentage', short: 'SV%' },
            { v: n ? ((st.shots - st.saves) / n).toFixed(2) : '0.00', l: 'Goals Against', short: 'GAA' }, { v: st.sho || 0, l: 'Shutouts' }
          ] : [
            { v: n, l: 'Games' }, { v: st.g || 0, l: 'Goals' }, { v: st.a || 0, l: 'Assists' }, { v: (st.g || 0) + (st.a || 0), l: 'Points' },
            { v: st.pm > 0 ? `+${st.pm}` : st.pm || 0, l: '+/-' }, { v: st.sog || 0, l: 'Shots' }
          ]} />
          <Bits title={`With ${nation?.sentenceName || nation?.name || 'Your Country'}`} items={[{ v: role, l: 'Role' }, { v: been.length + (at?.done ? 0 : 1), l: 'Tournaments' }, { v: medals, l: medals === 1 ? 'Medal' : 'Medals' }]} />
        </> },
        { cols: 'web:grid-cols-[1.35fr_1fr]', of: <>
          <Fans fans={player.fanStatus || 0} tier={tier} />
          <Behind people={[['National Team', trust]]} wide />
        </> }
      ]} />
  );
}

// The screens where his season and his contract are what it's about.
const OPENS = ['preseason', 'recap', 'transfer', 'negotiation', 'arbitration_minigame'];

export default function Strip({ screen, onCareer, onShop, onRetire }) {
  const { player: now, tier, statChanges, setActiveEvent, setScreen } = useAppContext();
  // A camp card shows what it does before the season starts with it (PreseasonScreen).
  const player = statChanges?.next || now;
  const goalie = player.pos === 'G';
  const look = clubLook(player.team, player.league);
  const live = summariseStints(player.season?.stints || (player.trial ? [player.trial.segment] : null) || (player.debut ? [player.debut.segment] : null));
  // Before his first game the season stands at nothing, so the strip is as high as it will ever be.
  const last = live || player.seasonHistory?.at(-1);
  const s = last || { games: 0, wins: 0 };
  const role = resolveRole({
    contractRole: player.contract?.role || '', ovr: player.ovr, pos: player.pos, league: player.league,
    coachTrust: player.relationships?.coach ?? 50,
    // The men already doing his job, so the strip and the engine agree on his line.
    depth: depthAhead(roomFor(player.rooms, player.team, player.league), player.pos, player.ovr),
    floor: clubPerksHere(player)?.floor || 0
  }).label.split(' ');
  const country = countryWord(player);
  const nation = nationalities.find(n => n.id === player.nat);
  const typed = player.archetype && (player.archetypeChosen || (player.stats?.seasonsPlayed || 0) > 0);
  const showMeeting = player.isCaptain && player.storylines?.lastMeetingYear !== seasonYear(player);
  const callMeeting = () => {
    setActiveEvent({
      title: 'Team Meeting',
      desc: 'As captain, you can shut the locker room door and talk to the team. A good speech lifts the room. Do it too often and they stop listening.',
      choices: [{
        label: 'Deliver a fiery speech', isRisky: true, successChance: 0.65,
        successFeedback: 'Nobody said a word while you talked, and they went out of that room flying.',
        successEffect: { fanStatus: 15, ovr: 1, rel: { teammates: 25 } },
        failFeedback: 'You stumbled over your words. The veterans rolled their eyes.',
        failEffect: { fanStatus: -10, ovr: -1, rel: { teammates: -20 } },
        action: 'TEAM_MEETING'
      }],
      madePlayoffs: false
    });
    setScreen('event');
  };
  // With his country the strip is his country's: its crest, its letter, this tournament and the men he's there with.
  if (screen === 'intl-tournament') return <NationStrip player={player} tier={tier} changes={statChanges} onCareer={onCareer} onShop={onShop} onRetire={onRetire} />;
  const toi = s.avgToi > 0 && `${Math.floor(s.avgToi)}:${String(Math.round((s.avgToi % 1) * 60)).padStart(2, '0')}`;
  const rel = player.relationships || {};
  return (
    <StripFrame
      where={screen} opens={OPENS.includes(screen)} label="Your player" look={look} name={player.name} letter={player.isCaptain ? 'C' : player.isAlternate ? 'A' : null}
      crest={{ team: player.team, league: player.league }}
      line={<span className="label">{player.pos} • {goalie ? 'Catches' : 'Shoots'} {shootsOf(player)} • Age {player.age}</span>}
      type={typed ? player.archetype : null}
      overall={player.ovr}
      ratings={RATINGS.map(r => ({ key: r.key, hue: r.hue, l: r.name(goalie), short: r.key === 'hockeyIQ' ? 'IQ' : null, v: getActiveStat(player, r.key) }))}
      changes={statChanges} up={statChanges?.ovr || 0}
      challenge={<ChallengeBand player={player} />}
      buttons={<>
        <StripButton onClick={onCareer}>Your Career</StripButton>
        {onShop && <StripButton onClick={onShop}>Shop</StripButton>}
        {onShop && showMeeting && <StripButton under onClick={callMeeting}>Team Meeting</StripButton>}
      </>}
      retire={<Retire onRetire={onRetire} />}
      bands={[
        { cols: goalie ? 'web:grid-cols-[1.6fr_1fr]' : 'web:grid-cols-[1.35fr_1fr]', of: <>
          <Bits title={last && !live ? 'Last Season' : 'This Season'} items={seasonBits(s, player.pos)} />
          <Bits title="How You’re Used" items={[
            typed && { v: player.archetype, l: 'Type', className: 'web:hidden' },
            { v: role.slice(0, 2).join(' '), l: role.slice(2).join(' ').replace('-', ' ') || 'Role' },
            toi && { v: toi, l: 'Ice Time' },
            !goalie && s.ozPct != null && { v: `${s.ozPct}%`, l: 'Offensive Zone', short: 'Off. Zone' },
            country && { v: country, l: `Team ${player.nat === 'USA' ? 'USA' : nation?.name || player.nat}` }
          ]} />
        </> },
        { cols: 'web:grid-cols-[1.18fr_1.06fr_.8fr]', of: <>
          <Bits title="Contract" note={dealNote(player)} items={[
            ...dealBits(player),
            player.stats?.value > 0 && { v: formatMoney(player.stats.value), l: 'Market Value', short: 'Market' },
            (player.stats?.earnings > 0 || player.contract?.salary > 0) && { v: formatMoney(player.stats?.earnings || 0), l: 'in the Bank', short: 'Bank' }
          ]} />
          <Fans fans={player.fanStatus || 0} tier={tier} />
          <Behind people={[['Coach', rel.coach ?? 50, statChanges?.coach], ['Teammates', rel.teammates ?? 50], ['Media', rel.media ?? 50]]} />
        </> }
      ]} />
  );
}
