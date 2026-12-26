// YOUR CAREER, a coach's: what he's won, every season, and how he gets better
// at it. His players are in RosterPage. The player's is screens/CareerPage.
import { useAppContext } from '../AppContext';
import { Part, Shelf, Skyline } from '../home/Career';
import { Crest, Go, Page, Stat, Title } from '../home/kit';
import { BLUE, ground } from '../home/look';
import { say } from '../home/words';
import { clubLook } from '../utils/clubLook';
import { formatMoney } from '../utils/format';
import { ATTRS, boss } from './data';
import { OVR_CAP } from './engine';
import { coachingSummary, shelfOf } from './legacy';
import CoachSeasons from './SeasonTable';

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

export default function CoachCareerPage({ onClose }) {
  const { player } = useAppContext();
  const coach = player.coach, h = coach.history || [], sum = coachingSummary(coach);
  const look = coach.job ? clubLook(player.team, player.league) : BLUE;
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
