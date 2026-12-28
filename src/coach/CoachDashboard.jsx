// THE COACH'S STRIP: the player's (home/Strip.jsx) with a coach's numbers in
// it. What he is under a contract to do, how he does it, and who's behind him.
import { useAppContext } from '../AppContext';
import { ChallengeBand } from '../home/Bits';
import { BLUE } from '../home/look';
import { Behind, Bits, Fans, Retire, StripButton, StripFrame } from '../home/Strip';
import { titled } from '../home/words';
import { clubLook } from '../utils/clubLook';
import { formatMoney, ordinal } from '../utils/format';
import { ARCHETYPES, ATTRS, boss, CAMP_CARDS, PERKS, SYSTEMS } from './data';
import { attrsOf, raiseAttrs, REP_TIERS, repTier, standings } from './engine';
import { goalNow } from './goal';
import { teamNow } from './roster';

const byId = (list, id) => list.find(x => x.id === id);
const LADDER = REP_TIERS.map(t => [t.label, t.at]);

/** How good his team is, the way his own numbers are shown: the one that adds it up, big, and what it's made of beside it. */
const TeamNow = ({ team, forwards, defence, goaltending }) => (
  <div className="min-w-0">
    <h3 className="head text-[14px] web:text-[16px] leading-[1.2] mb-1.5 web:mb-[9px]">Your Team</h3>
    <div className="flex items-end gap-4 web:gap-5">
      <p className="text-center"><b className="wide block text-[31px] web:text-[46px] leading-[.85]">{team}</b><span className="label block mt-1 text-[13px] web:text-[14px] leading-[1.2]">Overall</span></p>
      <div className="flex gap-1.5">
        {[[forwards, 'Forwards'], [defence, 'Defence'], [goaltending, 'Goalies']].map(([v, l]) => (
          <p key={l} className="text-center min-w-[58px] web:min-w-[66px]"><b className="block bg-white text-ink py-1 text-[19px] web:text-[24px] leading-none !font-black">{v}</b><span className="label block mt-1 text-[13px] web:text-[14px] leading-[1.2]">{l}</span></p>
        ))}
      </div>
    </div>
  </div>
);

export default function CoachDashboard({ onCareer, onRoster, onOpenShop }) {
  const { player, setPlayer } = useAppContext();
  const coach = player?.coach;
  if (!coach) return null;

  // Fired and not hired again yet, he has no club.
  const job = coach.review?.fired && ['offers', 'tv'].includes(coach.phase) ? null : coach.job;
  const s = coach.season;
  const look = coach.job ? clubLook(player.team, player.league) : BLUE;
  const ratings = teamNow(player);
  // What this season has added to each attribute so far: the camp and the
  // minigames won, so a call that raised one shows here.
  // In the preseason the camp he's picked shows what it would do, before it's his.
  const trying = coach.phase === 'preseason' ? byId(CAMP_CARDS, s?.picks?.camp)?.boost : null;
  const camp = byId(CAMP_CARDS, s?.camp)?.boost || trying || {};
  const gained = Object.fromEntries(ATTRS.map(a => [a.id, (camp[a.id] || 0) + (s?.mgGains?.[a.id] || 0)]));
  // This season's record while it's being played, last season's after.
  const live = s?.sim && s.sim.segment > 0;
  const last = coach.history?.at(-1);
  const line = live ? { ...standings(s.sim).find(r => r.id === s.team), size: s.size, goal: goalNow(s, standings(s.sim)) } : last?.w != null ? { ...last, pts: 2 * last.w + last.otl } : null;
  // A season from before 4.2 has his place in the league and nothing else.
  const goal = line && (line.goal || { place: line.place, target: line.target });
  const gp = line && line.w + line.l + line.otl;
  const rep = repTier(coach.reputation);
  const soon = trying && raiseAttrs(coach, trying);
  const attrs = soon?.attrs || attrsOf(coach);
  const picked = (list, id) => titled(byId(list, id)?.name || 'Not Picked');
  const bank = { v: formatMoney(player.stats?.earnings || 0), l: 'in the Bank', short: 'Bank' };
  const retire = () => { setPlayer(p => ({ ...p, coach: { ...p.coach, backTo: p.coach.phase, phase: 'retired' } })); window.scrollTo(0, 0); };

  return (
    <StripFrame where={coach.phase} opens={['review', 'offers', 'tv'].includes(coach.phase)} label="Your coach" look={look} name={player.name} crest={{ team: coach.job ? player.team : null, league: player.league }}
                line={<span className="label">{[coach.phase === 'tv' ? 'Studio Analyst' : 'Head Coach', `Age ${player.age}`].join(' • ')}</span>} type={byId(ARCHETYPES, coach.archetype)?.name}
                overall={soon?.ovr ?? coach.ovr} up={soon ? soon.ovr - coach.ovr : 0} ratings={ATTRS.map(a => ({ key: a.id, hue: a.color, l: a.short, short: { dev: 'Develop', game: 'Game' }[a.id], v: attrs[a.id] }))} changes={gained}
                challenge={<ChallengeBand player={player} />} fold="Season, Contract and Standing"
                buttons={<><StripButton onClick={onCareer}>Your Career</StripButton>{job && coach.men?.length > 0 && <StripButton under onClick={onRoster}>Roster</StripButton>}<StripButton onClick={onOpenShop}>Shop</StripButton></>}
                retire={<Retire onRetire={retire} title="Retire From Coaching?" what="Your coaching career ends here. You can still change your mind on the next page." />}
                bands={[
                  (line || ratings) && { cols: line && ratings ? 'web:grid-cols-[1fr_auto_auto]' : 'web:grid-cols-2', of: <>
                    {line && <Bits title={live ? 'This Season' : 'Last Season'} items={[{ v: `${line.w}-${line.l}-${line.otl}`, l: 'Record' }, { v: line.pts, l: 'Points' }, { v: ordinal(goal.place), l: goal.name ? `in the ${goal.name.split(' ')[0]}` : `of ${line.size}` }, { v: ordinal(goal.target), l: boss('Owner’s Target', job?.league), short: 'Target' }, gp > 0 && { v: `${((line.pts / (2 * gp)) * 100).toFixed(1)}%`, l: 'Points Won', short: 'Points %' }]} />}
                    {ratings && <TeamNow {...ratings} />}
                    <Bits title="Contract" items={job ? [{ v: formatMoney(job.salary), l: 'a Year' }, job.own ? { v: 'Your Club', l: 'No End Date' } : job.years <= 0 ? { v: 'Up', l: 'This Summer' } : { v: `${Math.max(0, job.years)} ${job.years === 1 ? 'Year' : 'Years'}`, l: 'Left' }, bank] : [{ v: 'None', l: 'Right Now' }, bank]} />
                  </> },
                  { cols: s ? 'web:grid-cols-[1fr_1.3fr_.9fr]' : 'web:grid-cols-[1.3fr_1fr]', of: <>
                    {s && <Bits title="How You Coach" items={[{ v: byId(ARCHETYPES, coach.archetype)?.name, l: 'Type', className: 'web:hidden' }, { v: picked(SYSTEMS, s.system || s.picks?.system), l: 'System' }, { v: picked(PERKS, s.perk || s.picks?.perk), l: 'Perk' }]} />}
                    <Fans title="Reputation" fans={coach.reputation} ladder={LADDER} tier={{ label: rep.label, req: rep.next ? rep.next - coach.reputation : 0, next: rep.next, nextLabel: rep.nextLabel, need: 'Every club knows you' }} />
                    <Behind people={[['Dressing Room', coach.room ?? 50], [boss('Owner', job?.league), coach.owner ?? 50], ['Press and Fans', coach.press ?? 50]]} wide />
                  </> }
                ]} />
  );
}
