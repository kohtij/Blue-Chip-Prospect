// THE COACH'S STRIP: the player's (home/Strip.jsx) with a coach's numbers in
// it. What he is under a contract to do, how he does it, and who's behind him.
import { useAppContext } from '../AppContext';
import { ChallengeBand } from '../home/Bits';
import { BLUE } from '../home/look';
import { Behind, Bits, Fans, Retire, StripButton, StripFrame } from '../home/Strip';
import { titled } from '../home/words';
import { clubLook } from '../utils/clubLook';
import { formatMoney, ordinal } from '../utils/format';
import { clubRecord } from '../utils/leagueState';
import { ARCHETYPES, ATTRS, boss, CAMP_CARDS, PERKS, SYSTEMS } from './data';
import { attrsOf, coachBonus, REP_TIERS, repTier, rosterStrength, standings, teamRatings } from './engine';

const byId = (list, id) => list.find(x => x.id === id);
const LADDER = REP_TIERS.map(t => [t.label, t.at]);

export default function CoachDashboard({ onCareer, onOpenShop }) {
  const { player, setPlayer } = useAppContext();
  const coach = player?.coach;
  if (!coach) return null;

  // Fired and not hired again yet, he has no club.
  const job = coach.review?.fired && ['offers', 'tv'].includes(coach.phase) ? null : coach.job;
  const s = coach.season;
  const look = coach.job ? clubLook(player.team, player.league) : BLUE;
  const ratings = s?.ratings || (job && (coach.men?.length ? rosterStrength(coach.men, job.league, coach.level) : teamRatings(clubRecord(player.leagueState, job.team, job.league).p, job.team)));
  // What this season has added to each attribute so far: the camp and the
  // minigames won, so a call that raised one shows here.
  const camp = byId(CAMP_CARDS, s?.camp)?.boost || {};
  const gained = Object.fromEntries(ATTRS.map(a => [a.id, (camp[a.id] || 0) + (s?.mgGains?.[a.id] || 0)]));
  // What he adds to the team once the season is on (coachBonus), in the team's own units.
  const yours = s?.sim && ratings ? Math.round(coachBonus(coach) * 500) / 10 : 0;
  // This season's record while it's being played, last season's after.
  const live = s?.sim && s.sim.segment > 0;
  const last = coach.history?.at(-1);
  const line = live ? { ...standings(s.sim).find(r => r.id === s.team), size: s.size, target: s.target } : last?.w != null ? { ...last, pts: 2 * last.w + last.otl } : null;
  const gp = line && line.w + line.l + line.otl;
  const rep = repTier(coach.reputation);
  const attrs = attrsOf(coach);
  const picked = (list, id) => titled(byId(list, id)?.name || 'Not Picked');
  const bank = { v: formatMoney(player.stats?.earnings || 0), l: 'in the Bank', short: 'Bank' };
  const retire = () => { setPlayer(p => ({ ...p, coach: { ...p.coach, backTo: p.coach.phase, phase: 'retired' } })); window.scrollTo(0, 0); };

  return (
    <StripFrame label="Your coach" look={look} name={player.name} crest={{ team: coach.job ? player.team : null, league: player.league }}
                line={<span className="label">{[coach.phase === 'tv' ? 'Studio Analyst' : 'Head Coach', byId(ARCHETYPES, coach.archetype)?.name, `Age ${player.age}`].filter(Boolean).join(' • ')}</span>}
                overall={coach.ovr} ratings={ATTRS.map(a => ({ key: a.id, hue: a.color, l: a.short, short: { dev: 'Develop', game: 'Game' }[a.id], v: attrs[a.id] }))} changes={gained}
                challenge={<ChallengeBand player={player} />} fold="Season, Contract and Standing"
                buttons={<><StripButton onClick={onCareer}>Your Career</StripButton><StripButton onClick={onOpenShop}>Shop</StripButton></>}
                retire={<Retire onRetire={retire} title="Retire From Coaching?" what="Your coaching career ends here. You can still change your mind on the next page." />}
                bands={[
                  (line || ratings) && { cols: line && ratings ? 'web:grid-cols-[1.4fr_1fr_1fr]' : 'web:grid-cols-2', of: <>
                    {line && <Bits title={live ? 'This Season' : 'Last Season'} items={[{ v: `${line.w}-${line.l}-${line.otl}`, l: 'Record' }, { v: line.pts, l: 'Points' }, { v: ordinal(line.place), l: `of ${line.size}` }, { v: ordinal(line.target), l: boss('Owner’s Target', job?.league), short: 'Target' }, gp > 0 && { v: `${((line.pts / (2 * gp)) * 100).toFixed(1)}%`, l: 'Points Won', short: 'Points %' }]} />}
                    {ratings && <Bits title="Your Team" items={[{ v: Math.round(ratings.team + yours), l: 'Team' }, { v: ratings.forwards, l: 'Forwards' }, { v: ratings.defence, l: 'Defence' }, { v: ratings.goaltending, l: 'Goaltending', short: 'Goalies' }]} />}
                    <Bits title="Contract" items={job ? [{ v: formatMoney(job.salary), l: 'a Year' }, job.own ? { v: 'Yours', l: 'The Club' } : job.years <= 0 ? { v: 'Up', l: 'This Summer' } : { v: `${Math.max(0, job.years)} ${job.years === 1 ? 'Year' : 'Years'}`, l: 'Left' }, bank] : [{ v: 'None', l: 'Right Now' }, bank]} />
                  </> },
                  { cols: s ? 'web:grid-cols-[1fr_1.3fr_.9fr]' : 'web:grid-cols-[1.3fr_1fr]', of: <>
                    {s && <Bits title="How You Coach" items={[{ v: picked(SYSTEMS, s.system || s.picks?.system), l: 'System' }, { v: picked(PERKS, s.perk || s.picks?.perk), l: 'Perk' }]} />}
                    <Fans title="Reputation" fans={coach.reputation} ladder={LADDER} tier={{ label: rep.label, req: rep.next ? rep.next - coach.reputation : 0, next: rep.next, nextLabel: rep.nextLabel, need: 'Every club knows you' }} />
                    <Behind people={[['Dressing Room', coach.room ?? 50], [boss('Owner', job?.league), coach.owner ?? 50], ['Press and Fans', coach.press ?? 50]]} wide />
                  </> }
                ]} />
  );
}
