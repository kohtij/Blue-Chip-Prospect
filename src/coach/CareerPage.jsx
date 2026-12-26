// YOUR CAREER, a coach's: what he's won, the men in the room and what they
// think of him, and how he gets better at it. The player's is
// screens/CareerPage.
import { useState } from 'react';
import { useAppContext } from '../AppContext';
import { Letter } from '../home/Bits';
import { Part, Shelf, Skyline } from '../home/Career';
import { Crest, Go, Page, Press, Stat, Title } from '../home/kit';
import { BLUE, ground } from '../home/look';
import { say } from '../home/words';
import { clubLook } from '../utils/clubLook';
import { howYouKnow } from '../utils/family';
import { formatMoney, ordinal } from '../utils/format';
import { ATTRS, boss, OFFER_TRAITS } from './data';
import { castOf, lineupOf, OVR_CAP } from './engine';
import { COACH_STAFF, nemesisOf } from './extras';
import { coachingSummary, shelfOf } from './legacy';
import { naturalLeaders, setLeaders } from './roster';
import CoachSeasons from './SeasonTable';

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

// What each attribute does, from the engine: coachBonus and momentOdds
// (engine.js), driftTrust's Motivation, summerRoster's Development, and the
// draft's Scouting.
const WHAT_THEY_DO = {
  tac: 'Makes your system count for more. At 100 it adds half again what it does at 50.',
  mot: 'Slows how fast players lose faith in you after a benching or a bad call.',
  dev: 'Raises the ceiling of players aged 23 and under every summer, and helps a young team.',
  game: 'Better odds that your bench calls work in games, playoffs included.',
  sco: 'Better prospects at the draft and the combine.'
};
// How they grow, as the engine does it (reviewSeason, MINIGAME_ATTR, CAMP_CARDS).
const GROWTH = [
  ['Summer camp', '2 to 4 points, by the card'], ["Hit the owner's target", '+1 Tactics, Motivation and Development'],
  ['Beat it by 3, win 2 rounds or the title', 'Up to +2 Tactics and +2 Game Management'], ['Win the Film Room or the Timeout', '+1 Tactics'],
  ["Win the Coach's Challenge or Change on the Fly", '+1 Game Management'], ['Win the Game Plan', '+1 Scouting']
];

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

export default function CoachCareerPage({ onClose }) {
  const { player, setPlayer } = useAppContext();
  const coach = player.coach, h = coach.history || [], sum = coachingSummary(coach);
  const look = coach.job ? clubLook(player.team, player.league) : BLUE;
  const s = coach.season, year = s?.year ?? (coach.since + coach.seasons);
  const men = coach.review?.fired && ['offers', 'tv'].includes(coach.phase) ? [] : (coach.men || []).filter(m => !m.gone);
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
  const back = <Go onClick={onClose} className="web:!text-[27px] web:!min-h-[78px]">Back to the Bench</Go>;
  return (
    <Page>
      <section className="relative bleed overflow-hidden" style={{ '--ground': look.bg, ...ground(look) }}>
        <div className="relative max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:py-10 web:min-h-[330px] flex flex-col justify-between gap-6">
          {coach.job && <Crest team={player.team} league={player.league} on={look} className="absolute right-3 top-4 w-[118px] h-[104px] web:-right-[60px] web:-top-10 web:w-[480px] web:h-[412px] !max-w-none" alt="" />}
          <div className="relative max-web:pr-[130px]"><Title size={84} phone={40}>Your Career</Title><p className="head mt-3 text-[18px] web:text-[22px]">{sum.seasons ? `${sum.seasons} ${sum.seasons === 1 ? 'Season' : 'Seasons'} Behind the Bench` : 'Your first season behind the bench'}</p></div>
          {h.length > 0 && <div className="relative flex flex-wrap justify-between web:justify-start gap-3 web:gap-10">{[[`${sum.w}-${sum.l}-${sum.otl}`, 'Record'], [sum.titles, sum.titles === 1 ? 'Title' : 'Titles'], [sum.awards, 'Awards'], [formatMoney(player.stats?.careerEarnings || player.stats?.earnings || 0), 'Earned']].map(([v, l]) => <Stat key={l} v={v} l={l} size="text-[25px] web:text-[50px]" />)}</div>}
        </div>
      </section>
      <div className="web:hidden px-4 pt-4">{back}</div>
      <div className="web:flex web:justify-center"><div className="web:flex web:w-full web:max-w-[1280px]">
        <section className="flex-1 min-w-0 px-4 py-6 web:px-10 web:py-9">
          <h2 className="wide text-[26px] web:text-[36px] leading-[.98]">Wins Each Season</h2>
          {h.length > 1 ? <Skyline className="mt-2" unit="Wins" bars={h.map(x => ({ year: x.year, team: x.team, league: x.league, value: x.w || 0 }))} />
            : <p className="mt-3 text-[17px] web:text-[19px] leading-[1.45] font-medium">{h.length ? 'One season so far. The bars start next year.' : 'Nothing here yet. Coach a season first.'}</p>}
        </section>
        <section className="bleed-right web:w-[430px] shrink-0 bg-white px-4 py-6 web:px-8 web:py-9 flex flex-col justify-between gap-6" style={{ '--ground': '#fff' }}>
          <div><h2 className="wide text-[26px] web:text-[36px] leading-[.98]">Trophy Case</h2><Shelf items={shelfOf(coach)} /></div>
          <div className="max-web:hidden">{back}</div>
        </section>
      </div></div>

      {men.length > 0 && (
        <Part title="The Room" bg="#D5DFEE" sub={[trait && boss(`${trait.name}. ${trait.line}`, coach.job.league), staff.length > 0 && `Your staff: ${staff.map(x => x.name).join(', ')}.`, foe && `${foe.name} has beaten you in ${foe.l} playoff series${foe.w ? `, and you've beaten him in ${foe.w}` : ''}.`].filter(Boolean).join(' ')}>
          {coach.phase === 'preseason' && (
            <Leaders men={men} onSave={(pick) => setPlayer(p => {
              const { men: next, room } = setLeaders(p.coach.men, pick);
              const season = p.coach.season ? { ...p.coach.season, cast: castOf(next) } : p.coach.season;
              return { ...p, coach: { ...p.coach, men: next, season, room: Math.max(0, Math.min(100, (p.coach.room ?? 50) + room)) } };
            })} />
          )}
          <div className="mt-4 web:mt-6 grid gap-5 web:grid-cols-2 web:gap-x-6 items-start">
            {UNITS.map(([u, label]) => {
              const list = men.filter(m => lineup[m.id]?.unit === u).sort((a, b) => lineup[a.id].line - lineup[b.id].line || b.ovr - a.ovr);
              return list.length > 0 && (
                <table key={u} className={`w-full border-collapse text-left text-[15px] web:text-[16px] ${u === 'F' ? 'web:row-span-2' : ''}`}>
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
            })}
          </div>
        </Part>
      )}
      {h.length > 0 && <Part title="Season by Season"><CoachSeasons history={h} /></Part>}
      <Part title="How You Get Better" bg="#ffffff" sub={`Your overall is the average of your five attributes, and each tops out at ${OVR_CAP}. It makes the team a little stronger, raises your pay and offers, and has owners ask for a bit more.`}>
        <div className="mt-4 web:mt-7 grid gap-6 web:grid-cols-2 web:gap-12">
          <dl className="flex flex-col gap-2">{ATTRS.map(a => <div key={a.id} className="web:flex bg-ice"><dt className="head shrink-0 web:w-[170px] px-3.5 py-2 text-white text-[16px] web:text-[18px] leading-[1.15] flex items-center" style={{ background: a.color }}>{a.name}</dt><dd className="px-3.5 py-2.5 text-[16px] leading-[1.4] font-medium">{WHAT_THEY_DO[a.id]}</dd></div>)}</dl>
          <ul className="list-none flex flex-col gap-2">{GROWTH.map(([why, what]) => <li key={why} className="bg-ice px-4 py-2.5"><b className="head block text-[17px] web:text-[18px] leading-[1.2]">{say(boss(why))}</b><span className="text-[16px] leading-[1.35] font-medium">{what}</span></li>)}</ul>
        </div>
        <div className="mt-6 web:mt-9 web:w-[390px] web:ml-auto">{back}</div>
      </Part>
    </Page>
  );
}
