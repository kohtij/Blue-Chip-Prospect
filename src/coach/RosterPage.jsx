// YOUR ROSTER, behind the strip's button: how good the team is, who plays
// where, what each man thinks of his coach, and the letters before a season.
import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { Letter } from '../home/Bits';
import { Crest, Go, Page, Press, Stat, Title } from '../home/kit';
import { ground } from '../home/look';
import { say } from '../home/words';
import { getFullTeamName } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { howYouKnow } from '../utils/family';
import { ordinal } from '../utils/format';
import { boss, OFFER_TRAITS } from './data';
import { castOf, lineupOf } from './engine';
import { COACH_STAFF, nemesisOf } from './extras';
import { naturalLeaders, setLeaders, teamNow } from './roster';

// What each story says about the man it's about.
const STORY_TAGS = {
  rookieYear: 'His rookie year was under you', kidRising: 'Broke out under you', captainFarewell: 'Captain in his last years', loyalVet: 'Stayed because you asked',
  captainGrudge: 'Still sore at you', benchedStarter: 'Lost his net once', hurtStar: 'Played hurt for you', loyalGoalie: 'You backed him in public',
  kidCelebrity: 'The town knows his face', gripeDeal: 'You made him a promise', starPaid: 'Got his extension', kidSettled: 'Settled in with you',
  oldCaptain: 'Your old captain', calledUp: 'You called him up', draftee: 'Your draft pick', lastDance: 'His last season', academy: 'From your academy'
};
const ROLE_TAGS = { star: 'Your best forward', kid: 'The kid', vet: 'The veteran', goalie: 'Your starter' };
const GRIPE_TAGS = { icetime: 'Wants more ice time', deployment: 'Wants to be let loose', linemates: 'Wants new linemates', dislike: 'Isn’t listening' };
const UNITS = [['F', 'Forwards'], ['D', 'Defence'], ['G', 'Goaltenders']];

// Naming the captain and two alternates, in the preseason only: the letters
// are handed out before the season, not in the middle of it. What a change
// costs is in setLeaders (roster.js).
function Leaders({ men, onSave }) {
  const skaters = men.filter(m => m.pos !== 'G');
  const natural = naturalLeaders(men);
  const start = { c: men.find(m => m.captain)?.id, a: men.filter(m => m.alt).map(m => m.id) };
  const [picked, setPicked] = useState([start.c || natural.c, start.a[0] || natural.a[0], start.a[1] || natural.a[1]]);
  const clash = new Set(picked).size < 3;
  const same = picked[0] === start.c && picked.slice(1).every(id => start.a.includes(id));
  return (
    <div className="mt-4 web:mt-6 bg-white px-4 py-4 web:px-6 web:py-5">
      <h3 className="head text-[19px] web:text-[23px]">Name Your Captains</h3>
      <div className="mt-3 flex flex-col web:flex-row gap-3">
        {['Captain', 'Alternate', 'Second Alternate'].map((label, i) => (
          <label key={label} className="flex-1 min-w-0 text-[15px] font-bold">{label}
            <select value={picked[i] || ''} onChange={(e) => setPicked(p => p.map((x, k) => (k === i ? e.target.value : x)))} className="block mt-1 w-full min-h-12 bg-ice border-2 border-ink px-2.5 text-[16px] font-semibold">
              {skaters.map(m => <option key={m.id} value={m.id}>{m.name}, {m.pos}, {m.age}</option>)}
            </select>
          </label>
        ))}
      </div>
      <p className="mt-3 text-[15px] web:text-[16px] leading-[1.4] font-medium">Taking the C off a man hurts his trust in you and the room’s. A young captain can rub the veterans the wrong way.</p>
      {clash || same ? <p className="head mt-3 min-h-12 flex items-center text-[16px]">{clash ? 'Pick three different players' : 'These are your captains now'}</p>
        : <Press className="mt-3 w-full web:w-auto web:!px-8" onClick={() => onSave({ c: picked[0], a: picked.slice(1) })}>Hand Out the Letters</Press>}
    </div>
  );
}

export default function RosterPage({ onClose }) {
  const { player, setPlayer } = useAppContext();
  const coach = player.coach, look = clubLook(player.team, player.league), team = teamNow(player);
  const s = coach.season, year = s?.year ?? (coach.since + coach.seasons);
  const men = (coach.men || []).filter(m => !m.gone);
  const roleOf = Object.fromEntries(Object.entries(s?.cast || castOf(coach.men || [])).map(([role, id]) => [id, role]));
  // The lineup as the ratings set it, top line first.
  const lineup = lineupOf(men);
  const storyOf = (id) => Object.entries(coach.stories || {}).filter(([, r]) => r.id === id).map(([k]) => STORY_TAGS[k]).filter(Boolean);
  const about = (m) => {
    const seasons = m.since != null ? year - m.since : 0, grew = m.ovr - (m.firstOvr ?? m.ovr);
    return [ROLE_TAGS[roleOf[m.id]], howYouKnow(player, m)?.short, m.gripe && GRIPE_TAGS[m.gripe], ...storyOf(m.id),
      seasons > 0 && `${ordinal(seasons + 1)} season with you${grew ? `, ${grew > 0 ? 'up' : 'down'} ${Math.abs(grew)}` : ''}`].filter(Boolean).join('. ');
  };
  const foe = nemesisOf(coach.h2h), staff = COACH_STAFF.filter(x => (coach.staff || []).includes(x.id));
  const trait = coach.job && OFFER_TRAITS.find(t => t.id === coach.job.trait);
  const back = <Go onClick={onClose} className="web:!text-[24px] web:!min-h-[74px]">Back to the Bench</Go>;
  const unit = ([u, label]) => {
    const list = men.filter(m => lineup[m.id]?.unit === u).sort((a, b) => lineup[a.id].line - lineup[b.id].line || b.ovr - a.ovr);
    return list.length > 0 && (
      <table key={u} className="w-full border-collapse text-left text-[15px] web:text-[16px]">
        <thead><tr className="h-7 text-[14px] font-bold"><th className="head pl-2.5 text-[16px]">{label}</th><th className="w-9">Pos</th><th className="w-9 text-right">Age</th><th className="w-10 text-right">OVR</th><th className="w-[74px] web:w-[110px] text-right pr-2.5">His View</th></tr></thead>
        <tbody>{list.map((m, i) => {
          const t = m.trust ?? 50, note = about(m);
          return (
            <tr key={m.id} className="h-11" style={{ background: i % 2 ? '#F4F7FA' : '#fff' }}>
              <th scope="row" className="pl-2.5 py-1.5 font-bold leading-[1.2]"><span className="flex flex-wrap items-center gap-x-2">{m.name}{(m.captain || m.alt) && <Letter letter={m.captain ? 'C' : 'A'} look={look} />}</span>{note && <span className="block text-[14px] font-medium">{note}</span>}</th>
              <td>{m.pos}</td><td className="text-right tabular-nums">{m.age}</td><td className="text-right tabular-nums font-extrabold">{m.ovr}</td>
              <td className="pl-3 pr-2.5"><span role="meter" aria-label={`What ${m.name} thinks of you`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t} className="block h-3 bg-[#C3CED9]"><span className="block h-full" style={{ width: `${t}%`, background: t < 30 ? '#C2122B' : look.bg }} /></span></td>
            </tr>
          );
        })}</tbody>
      </table>
    );
  };
  return (
    <Page>
      <section className="relative bleed overflow-hidden" style={{ '--ground': look.bg, ...ground(look) }}>
        <div className="relative max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:py-10 flex flex-col gap-6">
          <Crest team={player.team} league={player.league} on={look} className="absolute right-3 top-4 w-[100px] h-[88px] web:-right-3 web:-top-4 web:w-[330px] web:h-[310px] !max-w-none" alt="" />
          <div className="relative max-web:pr-[112px]"><Title size={84} phone={38}>Your Roster</Title><p className="head mt-3 text-[18px] web:text-[22px] leading-[1.2]">{getFullTeamName(player.team, player.league)}</p></div>
          {team && <div className="relative flex justify-between web:justify-start gap-3 web:gap-10">{[[team.team, 'Team'], [team.forwards, 'Forwards'], [team.defence, 'Defence'], [team.goaltending, 'Goaltending']].map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[29px] web:text-[50px]" />)}</div>}
          {/* At the top on the web, where it's in view however long the lists are. */}
          <div className="max-web:hidden absolute right-[350px] bottom-10 w-[350px]">{back}</div>
        </div>
      </section>
      <section className="bleed bg-pale" style={{ '--ground': '#D5DFEE' }}>
        <div className="max-w-[1280px] mx-auto px-4 py-5 web:px-10 web:py-9">
          <ul className="list-none flex flex-col gap-1.5 text-[16px] web:text-[18px] leading-[1.4] font-medium">
            {[trait && boss(`${trait.name}. ${trait.line}`, coach.job.league), staff.length > 0 && `Your staff: ${staff.map(x => x.name).join(', ')}.`, foe && `${foe.name} has beaten you in ${foe.l} playoff series${foe.w ? `, and you've beaten him in ${foe.w}` : ''}.`].filter(Boolean).map(t => <li key={t}>{say(t)}</li>)}
          </ul>
          {coach.phase === 'preseason' && (
            <Leaders men={men} onSave={(pick) => setPlayer(p => {
              const { men: next, room } = setLeaders(p.coach.men, pick);
              const season = p.coach.season ? { ...p.coach.season, cast: castOf(next) } : p.coach.season;
              return { ...p, coach: { ...p.coach, men: next, season, room: Math.max(0, Math.min(100, (p.coach.room ?? 50) + room)) } };
            })} />
          )}
          <div className="mt-4 web:mt-6 grid gap-5 web:grid-cols-2 web:gap-x-6 items-start">
            {unit(UNITS[0])}
            <div className="contents web:flex web:flex-col web:gap-5">{unit(UNITS[1])}{unit(UNITS[2])}</div>
          </div>
          <div className="web:hidden mt-5">{back}</div>
        </div>
      </section>
    </Page>
  );
}
