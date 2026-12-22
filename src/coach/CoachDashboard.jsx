import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { Bar, Cell, Heading, Strip } from '../components/Dashboard';
import TeamLogo from '../components/TeamLogo';
import { getTeamData, nationalities } from '../data/teams';
import { getFullTeamName } from '../utils/appHelpers';
import { howYouKnow } from '../utils/family';
import { formatMoney, ordinal } from '../utils/format';
import { clubRecord } from '../utils/leagueState';
import { leagueFlag, leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { ARCHETYPES, ATTRS, CAMP_CARDS, OFFER_TRAITS, PERKS, SYSTEMS, boss } from './data';
import { OVR_CAP, REP_TIERS, attrsOf, castOf, coachBonus, lineupOf, repTier, rosterStrength, standings, teamRatings } from './engine';
import { coachingSummary } from './legacy';
import { naturalLeaders, setLeaders } from './roster';
import { COACH_STAFF, nemesisOf } from './extras';

// THE COACH'S CARD.
//
// The player card's layout and its own pieces (Cell, Strip, Bar, Heading from
// components/Dashboard), with a coach's numbers in them: Coach OVR where OVR
// was, the team's ratings where the attributes were, the season's record, how
// he coaches, his contract, and Reputation and the three bars where the fans
// and relationships were. On a phone it folds the same way, after the team
// strip (the bcp-compact rules in index.css).

const byId = (list, id) => list.find(x => x.id === id);
const yearLabel = (y) => `${y}/${String(y + 1).slice(2)}`;

const BARS = [
  { key: 'room', label: 'Dressing Room', color: '#22E748' },
  { key: 'owner', label: 'Owner', color: '#3b82f6' },
  { key: 'press', label: 'Press & Fans', color: '#F59E0B' }
];

// What each story says about the man it's about, for the room's core.
const STORY_TAGS = {
  rookieYear: 'His rookie year was under you', kidRising: 'Broke out under you', captainFarewell: 'Captain in his last years', loyalVet: 'Stayed because you asked',
  captainGrudge: 'Still sore at you', benchedStarter: 'Lost his net once', hurtStar: 'Played hurt for you', loyalGoalie: 'You backed him in public',
  kidCelebrity: 'The town knows his face', gripeDeal: 'You made him a promise', starPaid: 'Got his extension', kidSettled: 'Settled in with you',
  oldCaptain: 'Your old captain', calledUp: 'You called him up', draftee: 'Your draft pick', lastDance: 'His last season', academy: 'From your academy'
};

/**
 * The men who've been with him longest: how many seasons, how much they've
 * grown, and the stories they're part of. And the coach who's beaten him most.
 */
function YourCore({ coach }) {
  const year = coach.season?.year ?? (coach.since + coach.seasons);
  const storyOf = (id) => Object.entries(coach.stories || {}).filter(([, r]) => r.id === id).map(([k]) => STORY_TAGS[k]).filter(Boolean);
  const core = (coach.men || []).filter(m => !m.gone && m.since != null && year - m.since >= 1)
    .sort((a, b) => (a.since - b.since) || (b.ovr - a.ovr)).slice(0, 5);
  const foe = nemesisOf(coach.h2h);
  const staff = COACH_STAFF.filter(x => (coach.staff || []).includes(x.id));
  if (!core.length && !foe && !staff.length) return null;
  return (
    <div className="flex flex-col gap-3">
      {!!core.length && (
        <div>
          <Heading>Your Core</Heading>
          <div className="space-y-1.5">
            {core.map(m => {
              const grew = m.ovr - (m.firstOvr ?? m.ovr);
              return (
                <div key={m.id} className="rounded-md bg-white/[0.025] px-2 py-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[11px]">
                    <span className="min-w-0 break-words font-bold text-slate-200">{m.name}{m.captain && <span className="ml-1.5 text-[9px] font-black text-[#F59E0B]">C</span>}</span>
                    <span className="shrink-0 number-font text-[10px] text-slate-400">{m.firstOvr ?? m.ovr} → <span className={grew > 0 ? 'text-[#22E748] font-black' : grew < 0 ? 'text-[#ef4444] font-black' : 'text-slate-300'}>{m.ovr}</span></span>
                  </div>
                  <p className="text-[9px] font-bold text-[#8c96a8] leading-snug">{ordinal(year - m.since + 1)} season with you · {m.pos} · {m.age}</p>
                  {storyOf(m.id).map(t => <p key={t} className="text-[9px] font-bold text-[#60a5fa] leading-snug">{t}</p>)}
                </div>
              );
            })}
          </div>
        </div>
      )}
      {!!staff.length && (
        <div>
          <Heading>Your Staff</Heading>
          <p className="px-1 text-[11px] font-bold text-slate-300 leading-snug">{staff.map(x => x.name).join(', ')}.</p>
        </div>
      )}
      {foe && (
        <div>
          <Heading>Your Nemesis</Heading>
          <p className="px-1 text-[11px] font-bold text-slate-300 leading-snug">{foe.name} has beaten you in {foe.l} playoff series{foe.w ? `, and you've beaten him in ${foe.w}` : ''}.</p>
        </div>
      )}
    </div>
  );
}

const ROLE_TAGS = {
  captain: ['Captain', 'text-slate-300'], star: ['Your best forward', 'text-[#22E748]'],
  kid: ['The kid', 'text-sky-400'], vet: ['The veteran', 'text-[#F59E0B]'], goalie: ['Your starter', 'text-[#c084fc]']
};

const GRIPE_TAGS = {
  icetime: 'Wants more ice time', deployment: 'Wants to be let loose', linemates: 'Wants new linemates', dislike: "Isn't listening"
};
const UNITS = [['F', 'Forwards'], ['D', 'Defence'], ['G', 'Goaltenders']];


// HOW COACH OVR GROWS, as the engine does it (reviewSeason, MINIGAME_ATTR,
// CAMP_CARDS): one line per way, and what it raises.
const GROWTH = [
  ['Summer camp', '+2 to +4, by the card'],
  ["Hit the owner's target", '+1 TAC +1 MOT +1 DEV'],
  ['Beat it by 3, win 2 rounds or the title', 'Up to +2 TAC +2 GAME'],
  ['Win the Film Room or the Timeout', '+1 TAC'],
  ['Win the Challenge or Change on the Fly', '+1 GAME'],
  ['Win the Game Plan', '+1 SCO']
];

/** How Coach OVR grows, one line per way, in the room's drawer. */
// What each attribute does, from the engine: coachBonus and momentOdds
// (engine.js), driftTrust's Motivation, summerRoster's Development, and the
// draft's Scouting.
const WHAT_THEY_DO = [
  ['tac', 'Makes your system count for more. At 100 it adds half again what it does at 50.'],
  ['mot', "Slows how fast players lose faith in you after a benching or a bad call."],
  ['dev', 'Raises the ceiling of players aged 23 and under every summer, and helps a young team.'],
  ['game', 'Better odds that your bench calls work in games, playoffs included.'],
  ['sco', 'Better prospects at the draft and the combine. The higher it is, the stronger the players on your board.']
];

function WhatTheyDo() {
  return (
    <div>
      <Heading>What Each Attribute Does</Heading>
      <ul className="px-1 space-y-1.5">
        {WHAT_THEY_DO.map(([id, what]) => {
          const a = ATTRS.find(x => x.id === id);
          return (
            <li key={id} className="text-[10px] leading-snug">
              <span className="font-black uppercase tracking-widest" style={{ color: a.color }}>{a.name}</span>
              <span className="block text-slate-400">{what}</span>
            </li>
          );
        })}
        <li className="text-[10px] leading-snug">
          <span className="font-black uppercase tracking-widest text-white">Coach OVR</span>
          <span className="block text-slate-400">Makes the team a little stronger, raises your pay and offers, and has owners ask for a bit more.</span>
        </li>
      </ul>
    </div>
  );
}

function OvrGrowth() {
  return (
    <div>
      <Heading>How Coach OVR Grows</Heading>
      <p className="px-1 text-[11px] text-slate-400 leading-snug mb-1.5">The average of your five attributes. Each tops out at {OVR_CAP}.</p>
      <ul className="px-1 space-y-1">
        {GROWTH.map(([why, what]) => (
          <li key={why} className="flex items-baseline justify-between gap-3 text-[10px] font-bold">
            <span className="min-w-0 break-words text-slate-300">{boss(why)}</span>
            <span className="shrink-0 text-right number-font text-[#22E748]">{what}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The coaching record and every season, oldest first. The season being
 * played counts as it goes, so the record moves after every stretch.
 */
const RECENT_SEASONS = 5;

export function CareerSection({ coach }) {
  const sum = coachingSummary(coach);
  const s = coach.season;
  const now = s?.sim && s.sim.segment > 0 ? standings(s.sim).find(r => r.id === s.team) : null;
  const w = sum.w + (now?.w || 0), l = sum.l + (now?.l || 0), otl = sum.otl + (now?.otl || 0);
  const rows = [
    ...(coach.history || []).map(h => ({ ...h, key: `${h.year}-${h.league}-${h.team}` })),
    ...(s ? [{ key: 'now', year: s.year, team: s.team, league: s.league, size: s.size, target: s.target, place: now?.place, w: now?.w, l: now?.l, otl: now?.otl, live: true }] : [])
  ];
  // The last few seasons, with the early ones a tap away.
  const [early, setEarly] = useState(false);
  const hidden = early ? 0 : Math.max(0, rows.length - RECENT_SEASONS);
  return (
    <div>
      <Heading>Coaching Career</Heading>
      <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden shadow-lg text-center">
        <div className="pt-3 pb-1">
          <p className="text-2xl font-black number-font leading-none text-white">{w}-{l}-{otl}</p>
          <p className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8] mt-1">Record, W-L-OTL</p>
        </div>
        <div className="grid grid-cols-3 divide-x divide-[rgba(255,255,255,0.05)]">
          <Cell value={new Set([...(coach.history || []).map(h => h.year), ...(s ? [s.year] : [])]).size} label="Seasons" />
          <Cell value={sum.titles} label="Titles" tone="text-[#F59E0B]" />
          <Cell value={sum.awards} label="Trophies" tone="text-[#F59E0B]" />
        </div>
      </div>
      {!!rows.length && (
        <ol className="mt-2.5 space-y-1.5">
          {rows.length > RECENT_SEASONS && (
            <li>
              <button type="button" onClick={() => setEarly(!early)} aria-expanded={early}
                className="w-full rounded-md px-2 py-1.5 text-[10px] font-black uppercase tracking-wider text-slate-400 bg-white/[0.025] hover:text-slate-200 cursor-pointer">
                {early ? 'Hide earlier seasons' : `Show ${hidden} earlier season${hidden === 1 ? '' : 's'}`}
              </button>
            </li>
          )}
          {rows.slice(hidden).map(h => (
            <li key={h.key} className={`rounded-md px-2 py-1.5 font-bold ${h.champion ? 'bg-[#F59E0B]/[0.08]' : 'bg-white/[0.025]'}`}>
              <div className="flex items-baseline justify-between gap-2 text-[10px]">
                <span className="whitespace-nowrap">
                  <span className="text-[#8c96a8] number-font">{yearLabel(h.year)}</span>
                  <span className="ml-1.5 text-[9px] font-black" style={{ color: leagueHue(h.league) }}>{leagueLabel(h.league)}</span>
                </span>
                <span className={`text-right font-black ${h.live ? 'text-slate-400' : h.champion ? 'text-[#F59E0B]' : h.calledUp || h.place <= h.target ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
                  {h.live ? (coach.phase === 'playoffs' ? 'In the playoffs' : h.place ? `${ordinal(h.place)} now` : 'Preseason') : h.champion ? 'Champions' : h.calledUp ? 'Called up' : `${ordinal(h.place)} of ${h.size}`}{h.fired ? ', let go' : ''}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[11px]">
                <TeamLogo teamId={h.team} league={h.league} isAHL={h.league === 'AHL'} size="tiny" />
                <span className="min-w-0 flex-1 break-words text-slate-200 leading-tight">{getFullTeamName(h.team, h.league)}</span>
                {h.w != null && <span className="shrink-0 number-font text-[10px] text-[#8c96a8]">{h.w}-{h.l}-{h.otl}</span>}
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** The right-hand card on a wide screen: the coaching career on its own. */
export function CoachCareerCard() {
  const { player } = useAppContext();
  const coach = player?.coach;
  if (!coach) return null;
  return (
    <div className="border border-[rgba(255,255,255,0.08)] rounded-[14px] p-4 sm:p-5 flex flex-col gap-4 relative overflow-hidden"
         style={{ background: 'linear-gradient(180deg, #12161c 0%, #0a0d12 38%)' }}>
      <CareerSection coach={coach} />
    </div>
  );
}

// Naming the captain and two alternates, in the preseason only: the letters
// are handed out before the season, not in the middle of it. What a change
// costs is in setLeaders (roster.js).
function LeadersPicker({ men, onSave }) {
  const skaters = men.filter(m => m.pos !== 'G');
  const start = { c: men.find(m => m.captain)?.id, a: men.filter(m => m.alt).map(m => m.id) };
  const room = naturalLeaders(men);
  const [c, setC] = useState(start.c || room.c);
  const [a1, setA1] = useState(start.a[0] || room.a[0]);
  const [a2, setA2] = useState(start.a[1] || room.a[1]);
  const picked = [c, a1, a2];
  const clash = new Set(picked).size < 3;
  const same = c === start.c && [a1, a2].every(id => start.a.includes(id));
  const select = (label, value, set) => (
    <label className="flex items-center gap-2">
      <span className="w-16 shrink-0 text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">{label}</span>
      <select value={value || ''} onChange={(e) => set(e.target.value)}
              className="min-w-0 flex-1 min-h-[36px] rounded-lg bg-[#0a0d12] border border-[rgba(255,255,255,0.12)] px-2 text-[11px] text-white">
        {skaters.map(m => <option key={m.id} value={m.id}>{m.name}, {m.pos}, {m.age}</option>)}
      </select>
    </label>
  );
  return (
    <div className="rounded-xl bg-[#0c0f14] border border-[rgba(255,255,255,0.08)] p-3 space-y-2">
      <p className="text-[10px] font-black uppercase tracking-widest text-[#F59E0B]">Name your captains</p>
      {select('Captain', c, setC)}
      {select('Alternate', a1, setA1)}
      {select('Alternate', a2, setA2)}
      <p className="text-[10px] text-[#8c96a8] leading-snug">Taking the C off a man hurts his trust in you and the room's. A young captain can rub the veterans the wrong way.</p>
      <button type="button" disabled={clash || same} onClick={() => onSave({ c, a: [a1, a2] })}
              className="btn-secondary w-full min-h-[36px] rounded-lg text-[10px] font-black uppercase tracking-widest cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
        {clash ? 'Pick three different players' : 'Hand out the letters'}
      </button>
    </div>
  );
}

export default function CoachDashboard({ compact = false, onToggleCompact = null, onOpenShop = null }) {
  const { player, setPlayer } = useAppContext();
  const [showMore, setShowMore] = useState(false);
  const coach = player?.coach;
  if (!coach) return null;

  const job = coach.job;
  const s = coach.season;
  const year = coach.since + coach.seasons;
  const teamObj = job ? getTeamData(job.team, job.league) : null;
  const teamBg = teamObj?.bg || '#101319';
  const flagImg = (nationalities || []).find(n => n.id === player.nat)?.img;
  const ratings = s?.ratings || (job && (coach.men?.length ? rosterStrength(coach.men, job.league, coach.level) : teamRatings(clubRecord(player.leagueState, job.team, job.league).p, job.team)));
  const arch = byId(ARCHETYPES, coach.archetype);
  const attrs = attrsOf(coach);
  // What this season has added to each attribute so far: the camp and the
  // minigames won, so a call that raised one shows on the card.
  const campBoost = s?.camp ? byId(CAMP_CARDS, s.camp)?.boost || {} : {};
  const gainedNow = Object.fromEntries(ATTRS.map(a => [a.id, (campBoost[a.id] || 0) + (s?.mgGains?.[a.id] || 0)]));
  // What he adds to the team once the season is on: his calls, the room, the
  // system and the rest (coachBonus), in the card's Team units.
  const yours = s?.sim && ratings ? Math.round(coachBonus(coach) * 500) / 10 : null;

  // This season's record while it's being played, last season's after.
  const live = s?.sim && s.sim.segment > 0;
  const mine = live ? standings(s.sim).find(r => r.id === s.team) : null;
  const last = coach.history?.at(-1);
  const line = mine
    ? { gp: mine.w + mine.l + mine.otl, w: mine.w, l: mine.l, otl: mine.otl, pts: mine.pts, place: mine.place, size: s.size, target: s.target }
    : last?.w != null ? { gp: last.w + last.l + last.otl, w: last.w, l: last.l, otl: last.otl, pts: 2 * last.w + last.otl, place: last.place, size: last.size, target: last.target } : null;

  const edge = s?.edge || 0;
  const form = !s?.sim ? null : edge >= 1.5 ? ['Hot', 'text-[#22E748]'] : edge <= -1.5 ? ['Cold', 'text-[#ef4444]'] : ['Steady', 'text-white'];

  const tier = repTier(coach.reputation);
  const tierIdx = REP_TIERS.findIndex(t => t.label === tier.label);
  const repPct = tier.next ? ((coach.reputation - tier.at) / (tier.next - tier.at)) * 100 : 100;

  const cast = s?.cast || castOf(coach.men || []);
  const roleOf = Object.fromEntries(Object.entries(cast).map(([role, id]) => [id, role]));
  const men = (coach.men || []).filter(m => !m.gone);
  // The lineup as the ratings set it, top line first.
  const lineup = lineupOf(men);
  const byUnit = UNITS.map(([u, label]) => [label, men.filter(m => lineup[m.id]?.unit === u).sort((a, b) => lineup[a.id].line - lineup[b.id].line || b.ovr - a.ovr)]);

  const longestWord = Math.max(...player.name.split(/[\s-]+/).map(w => w.length));
  const nameSize = longestWord > 14 ? 'text-sm sm:text-base' : longestWord > 10 ? 'text-base sm:text-lg' : 'text-lg sm:text-xl';

  const retire = () => {
    if (window.confirm('Retire from coaching? This ends the career.')) {
      setPlayer(p => ({ ...p, coach: { ...p.coach, backTo: p.coach.phase, phase: 'retired' } }));
    }
  };

  return (
    <div className={`w-full max-w-[440px] md:max-w-2xl lg:max-w-[440px] mx-auto mb-0 z-10 relative drop-shadow-2xl mt-1 lg:mt-2 flex-1 flex flex-col ${compact ? 'bcp-compact' : ''}`}>
      <div
        className="border border-[rgba(255,255,255,0.08)] rounded-[14px] overflow-hidden relative p-4 sm:p-5 flex-1 flex flex-col"
        style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${teamBg} 12%, #12161c) 0%, #0a0d12 38%)` }}
      >

        <div className="relative z-10 flex flex-col gap-3.5 h-full w-full flex-1">

          {/* WHO HE IS. */}
          <div className="flex items-center justify-between gap-3 w-full min-w-0 shrink-0">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
              <div className="flex flex-col items-center shrink-0">
                <span className="number-font text-5xl sm:text-6xl text-white leading-none">{coach.ovr}</span>
                <p className="text-[9px] md:text-[10px] font-black uppercase tracking-widest text-[#8c96a8] mt-1 leading-none">Coach OVR</p>
              </div>
              <div className="flex flex-col min-w-0 flex-1 justify-center gap-1">
                <div className="flex items-start gap-2 min-w-0">
                  {flagImg && <img src={flagImg} alt={player.nat} className="h-3.5 md:h-4 w-[21px] md:w-[26px] shrink-0 mt-[3px] rounded-[2px] object-cover border border-slate-700 shadow-sm" />}
                  <p className={`min-w-0 font-black sports-font leading-[1.05] text-white uppercase break-words tracking-tight ${nameSize}`}>{player.name}</p>
                </div>
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400 leading-tight break-words">
                  {job ? getFullTeamName(job.team, job.league) : 'Between jobs'}
                </p>
                <p className="text-[11px] font-black uppercase tracking-tight leading-tight break-words text-white">
                  <span className="text-[#8c96a8]">Head coach · Age </span>{player.age}
                  {arch && <><span className="text-[#8c96a8]"> · </span>{arch.name}</>}
                </p>
              </div>
            </div>
            <div className="shrink-0 flex flex-col items-center gap-1 translate-y-1.5 sm:translate-y-2">
              {job && (
                <div className="w-12 h-12 sm:w-16 sm:h-16 flex items-center justify-center">
                  <TeamLogo teamId={job.team} league={job.league} isAHL={job.league === 'AHL'} />
                </div>
              )}
              {job && (
                <p className="mt-0.5 flex items-center gap-1 text-[10px] font-black uppercase tracking-wider leading-none" style={{ color: leagueHue(job.league) }}>
                  {leagueFlag(job.league) && <img src={leagueFlag(job.league)} alt="" className="w-[13px] h-[9px] object-cover rounded-[1px]" />}
                  {leagueLabel(job.league)}
                </p>
              )}
              <span className="text-[9px] font-black uppercase tracking-widest text-[#8c96a8] number-font leading-none whitespace-nowrap">{yearLabel(year)}</span>
            </div>
          </div>

          {/* WHAT HE IS MADE OF: five attributes, Coach OVR their average,
              each value in white and its name in its own colour, as the
              player card draws a player's. */}
          <div className="bcp-attrs flex flex-col gap-3.5">
            <Strip title="Attributes">
              {ATTRS.map(a => (
                <div key={a.id} className="px-0.5 py-2 flex flex-col justify-center items-center min-h-[48px]">
                  <p className="text-lg sm:text-xl font-black number-font leading-none text-white">
                    {attrs[a.id]}
                    {gainedNow[a.id] > 0 && <span className="ml-0.5 align-top text-[9px] text-[#22E748]">+{gainedNow[a.id]}</span>}
                  </p>
                  <p className="break-words px-0.5 mt-1 text-[8px] md:text-[8.5px] font-black uppercase leading-tight" style={{ color: a.color }}>
                    {/* Five names don't fit side by side on a phone, so it shows the codes. */}
                    <span className="sm:hidden">{a.code}</span><span className="hidden sm:inline">{a.short}</span>
                  </p>
                </div>
              ))}
            </Strip>
            <Strip title="Your team" cols={4} footer={yours != null && (
              <p className="py-1.5 px-2 text-center text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">
                Roster {ratings.team}<span className="mx-1.5">·</span>You <span className={yours < 0 ? 'text-[#ef4444]' : 'text-[#22E748]'}>{yours > 0 ? '+' : ''}{yours}</span>
              </p>
            )}>
              <Cell value={ratings ? (yours != null ? Math.round(ratings.team + yours) : ratings.team) : '--'} label="Team" tone="text-white" />
              <Cell value={ratings?.forwards ?? '--'} label="Forwards" tone="text-[#22E748]" />
              <Cell value={ratings?.defence ?? '--'} label="Defence" tone="text-sky-400" />
              <Cell value={ratings?.goaltending ?? '--'} label="Goaltending" tone="text-[#c084fc]" />
            </Strip>
          </div>
          {onToggleCompact && (
            <button type="button" onClick={onToggleCompact} aria-expanded={!compact}
                    className="bcp-toggle lg:hidden -mt-1 w-full flex items-center justify-center gap-2 min-h-[40px] text-[10px] font-black uppercase tracking-[0.18em] text-slate-400 hover:text-white cursor-pointer">
              <span>{compact ? 'Season, contract and standing' : 'Hide the rest of your card'}</span>
              <span aria-hidden="true" className={`transition-transform ${compact ? '' : 'rotate-180'}`}>▾</span>
            </button>
          )}

          {/* THE RECORD. */}
          {line && (
            <Strip title={live ? 'This season' : 'Last season'} cols={6} footer={(
              <div className="grid grid-cols-2 divide-x divide-[rgba(255,255,255,0.05)] text-center">
                <div className="py-1.5 px-1">
                  <p className="text-sm font-black number-font leading-none text-[#F59E0B]">{ordinal(line.target)}</p>
                  <p className="text-[8px] font-black uppercase tracking-normal text-[#8c96a8] mt-1">{boss("Owner's target", job?.league)}</p>
                </div>
                <div className="py-1.5 px-1">
                  <p className="text-sm font-black number-font leading-none text-white">{line.gp ? ((line.pts / (2 * line.gp)) * 100).toFixed(1) : '--'}</p>
                  <p className="text-[8px] font-black uppercase tracking-normal text-[#8c96a8] mt-1">Points %</p>
                </div>
              </div>
            )}>
              <Cell value={line.gp} label="Games" />
              <Cell value={line.w} label="Wins" tone="text-[#22E748]" />
              <Cell value={line.l} label="Losses" />
              <Cell value={line.otl} label="OTL" />
              <Cell value={line.pts} label="Points" />
              <Cell value={ordinal(line.place)} label={`of ${line.size}`} tone={line.place <= line.target ? 'text-[#22E748]' : 'text-[#ef4444]'} />
            </Strip>
          )}

          {/* HOW HE COACHES. */}
          {s && (
            <div>
              <Heading>How you coach</Heading>
              <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl px-3 py-2.5 shadow-lg flex flex-col gap-2">
                {[
                  ['System', byId(SYSTEMS, s.system)?.name || 'Not picked', s.system ? 'text-white' : 'text-[#7f899b]'],
                  ['Perk', byId(PERKS, s.perk)?.name || 'Not picked', s.perk ? 'text-white' : 'text-[#7f899b]'],
                  ['Form', form ? form[0] : '--', form ? form[1] : 'text-[#7f899b]']
                ].map(([label, value, tone]) => (
                  <div key={label} className="flex items-baseline justify-between gap-3">
                    <span className="shrink-0 text-[9px] font-black uppercase tracking-widest text-[#8c96a8]">{label}</span>
                    <span className={`min-w-0 text-right break-words text-xs font-black leading-tight ${tone}`}>{value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WHAT HE IS PAID. */}
          <div>
            <Heading>Contract &amp; earnings</Heading>
            <div className="grid grid-cols-3 bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl overflow-hidden divide-x divide-[rgba(255,255,255,0.05)] text-center shadow-lg">
              <Cell value={formatMoney(player.stats?.earnings || 0)} label="In the bank" tone="text-amber-300" />
              <Cell value={job ? formatMoney(job.salary) : '--'} label={job ? 'Salary / yr' : 'No deal'} tone={job ? 'text-white' : 'text-[#7f899b]'} />
              <Cell value={job ? Math.max(0, job.years) : '--'} label={job?.years === 1 ? 'Year left' : 'Years left'} tone={job?.years <= 1 ? 'text-[#F59E0B]' : 'text-white'} />
            </div>
            {byId(OFFER_TRAITS, job?.trait) && (
              <p className="mt-2 px-1 text-[10px] font-bold leading-snug text-slate-300">{boss(`${byId(OFFER_TRAITS, job.trait).name}: ${byId(OFFER_TRAITS, job.trait).line}`, job.league)}</p>
            )}
          </div>

          {/* WHERE HE STANDS. Reputation where the fans were, on rungs that
              are the leagues that call him. */}
          <div>
            <Heading>Where you stand</Heading>
            <div className="bg-[#101319] border border-[rgba(255,255,255,0.08)] rounded-xl p-3 shadow-lg flex flex-col gap-3">
              <div>
                <div className="flex items-baseline justify-between gap-2 mb-2.5">
                  <span className="text-2xl font-black number-font text-white leading-none">
                    {coach.reputation}
                    <span className="text-[10px] font-black uppercase tracking-widest text-[#8c96a8] ml-1.5">reputation</span>
                  </span>
                  <span className="text-[11px] font-black uppercase tracking-widest text-[#F59E0B]">{tier.label}</span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {REP_TIERS.map((t, i) => (
                    <div key={t.label} className="text-center">
                      <div className={`h-[3px] rounded-full mb-1.5 ${i === tierIdx ? 'bg-[#F59E0B]' : i < tierIdx ? 'bg-[#22E748]/60' : 'bg-[rgba(255,255,255,0.08)]'}`} />
                      <p className={`text-[8px] font-black uppercase tracking-normal sm:tracking-wide leading-none ${i === tierIdx ? 'text-[#F59E0B]' : i < tierIdx ? 'text-slate-300' : 'text-[#7f899b]'}`}>{t.label}</p>
                      <p className={`text-[7px] font-bold number-font mt-0.5 leading-none ${i === tierIdx ? 'text-[#F59E0B]/70' : 'text-[#7f899b]'}`}>{t.at}</p>
                    </div>
                  ))}
                </div>
                <Bar pct={repPct} color="linear-gradient(90deg, color-mix(in srgb, #F59E0B 55%, #78350f), #fbbf24)" className="mt-2.5" />
                <p className="text-[10px] font-bold leading-snug mt-1.5 text-[#8c96a8]">
                  {tier.next ? `${tier.next - coach.reputation} more to hear from ${tier.opens}.` : <span className="text-[#F59E0B]">Every club in the league knows your name.</span>}
                </p>
              </div>
              <div className="pt-2.5">
                <div className="grid grid-cols-3 gap-2.5">
                  {BARS.map(b => (
                    <div key={b.key}>
                      <div className="flex items-baseline justify-between gap-1 mb-1">
                        <span className="text-[8px] font-black text-[#8c96a8] uppercase tracking-widest break-words">{job?.league === 'NCAA' && b.key === 'owner' ? 'AD' : b.label}</span>
                        <span className={`text-[9px] font-black number-font shrink-0 ${coach[b.key] < 30 ? 'text-[#ef4444]' : 'text-slate-300'}`}>{coach[b.key]}</span>
                      </div>
                      <Bar pct={coach[b.key]} color={coach[b.key] < 30 ? '#ef4444' : b.color} />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* THE ROOM AND THE CAREER, one tap away as on the player card. */}
          <div>
            <button type="button" onClick={() => setShowMore(v => !v)} aria-expanded={showMore}
                    className="w-full flex items-center justify-between py-2 px-1 text-[10px] font-black uppercase tracking-[0.18em] text-[#8c96a8] hover:text-slate-300 cursor-pointer">
              <span>{showMore ? 'Show less' : <><span className="2xl:hidden">The room and your coaching career</span><span className="hidden 2xl:inline">The room</span></>}</span>
              <span aria-hidden="true" className={`transition-transform ${showMore ? 'rotate-180' : ''}`}>▾</span>
            </button>
            {showMore && (
              <div className="flex flex-col gap-4 pt-1">
                {!!men.length && coach.phase === 'preseason' && (
                  <LeadersPicker men={men} onSave={(pick) => setPlayer(p => {
                    const { men: next, room } = setLeaders(p.coach.men, pick);
                    const season = p.coach.season ? { ...p.coach.season, cast: castOf(next) } : p.coach.season;
                    return { ...p, coach: { ...p.coach, men: next, season, room: Math.max(0, Math.min(100, (p.coach.room ?? 50) + room)) } };
                  })} />
                )}
                {!!men.length && (
                  <div>
                    <div className="space-y-3">
                      {byUnit.filter(([, list]) => list.length).map(([label, list]) => (
                        <div key={label} className="space-y-1.5">
                          <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-[#7f899b]">
                            <span className="min-w-0 flex-1">{label}</span>
                            <span className="shrink-0 w-7 text-right">Pos</span>
                            <span className="shrink-0 w-6 text-right">Age</span>
                            <span className="shrink-0 w-6 text-right">Ovr</span>
                            <span className="shrink-0 w-12 text-right">His view</span>
                          </div>
                          {list.map(m => {
                            // The C letter says captain; the tag would only repeat it.
                            const tag = roleOf[m.id] === 'captain' ? null : ROLE_TAGS[roleOf[m.id]];
                            const known = howYouKnow(player, m)?.short;
                            const t = m.trust ?? 50;
                            return (
                              <div key={m.id} className="flex items-center gap-2">
                                <span className="min-w-0 flex-1">
                                  <span className="block break-words text-[11px] text-slate-300 font-medium leading-tight">
                                    {m.name}
                                    {(m.captain || m.alt) && <span className="ml-1.5 text-[9px] font-black text-[#F59E0B]">{m.captain ? 'C' : 'A'}</span>}
                                  </span>
                                  {tag && <span className={`block break-words text-[9px] font-bold leading-tight ${tag[1]}`}>{tag[0]}</span>}
                                  {known && <span className="block break-words text-[9px] font-bold leading-tight text-[#60a5fa]">{known}</span>}
                                  {m.gripe && <span className="block break-words text-[9px] font-bold leading-tight text-[#ef4444]">{GRIPE_TAGS[m.gripe]}</span>}
                                </span>
                                <span className="shrink-0 text-[9px] font-black uppercase tracking-widest text-[#7f899b] w-7 text-right">{m.pos}</span>
                                <span className="shrink-0 number-font text-[10px] text-slate-400 w-6 text-right">{m.age}</span>
                                <span className="shrink-0 number-font text-[10px] text-slate-400 w-6 text-right">{m.ovr}</span>
                                <span className="shrink-0 w-12"><Bar pct={t} color={t >= 60 ? '#22E748' : t >= 40 ? '#F59E0B' : '#ef4444'} /></span>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <YourCore coach={coach} />
                <WhatTheyDo />
                <OvrGrowth />
                <div className="2xl:hidden"><CareerSection coach={coach} /></div>
              </div>
            )}
          </div>

          {onOpenShop && coach.phase !== 'retired' && (
            <button type="button" onClick={onOpenShop}
                    className="btn-secondary w-full py-2.5 rounded-lg sports-font tracking-[0.16em] text-xs cursor-pointer">
              🛒 Shop
            </button>
          )}
          {coach.phase !== 'retired' && (
            <button type="button" onClick={retire}
                    className="w-full min-h-[44px] rounded-xl border border-[rgba(255,255,255,0.15)] bg-white/[0.03] text-[11px] font-black uppercase tracking-[0.18em] text-slate-200 hover:border-[#ef4444]/60 hover:text-[#ef4444] transition-colors cursor-pointer px-3 shrink-0">
              Retire Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
