// THE SEASON REVIEW, LAID OUT AS THE PLAYER'S (screens/RecapScreen): where he
// finished and what the owner made of it on the left, the year's numbers and a
// tile for everything that happened on the right.
import { getAwardImage, getPlayoffTrophyImage } from '../data/awards';
import { FeedbackNote } from '../home/Bits';
import { Crest, Go, Page, Press, Title } from '../home/kit';
import { ground } from '../home/look';
import { AroundTheLeague, Board, YearTiles } from '../home/Tiles';
import { say, signed } from '../home/words';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { clubLook } from '../utils/clubLook';
import { formatMoney, leagueWithArticle, ordinal, withTeamArticle } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { ATTRS, boss, CAMP_CARDS } from './data';
import { cupRun } from './extras';
import { addGains } from './labels';
import { FIRST_PLACE } from './legacy';

const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const inWords = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0]);

/**
 * A title, told the way the player's recap tells one: the trophy by its own
 * name, or the run it belongs to. A run is the same club winning the same
 * trophy again.
 */
function titleOf(r, history) {
  const cup = getPlayoffTitles(r.league).cupName;
  let run = 0;
  for (let i = history.length - 1; i >= 0 && history[i].champion && history[i].team === r.team && history[i].league === r.league; i--) run++;
  if (r.memCup === 'won') return ['Memorial Cup Champions', `You won the ${cup} and then the Memorial Cup. No team in junior hockey was better than yours.`];
  if (run === 2) return ['Back-to-Back Champions', `You won the ${cup} a year ago, and every team in the league came after you for it. You won it again.`];
  if (run === 3) return ['Three in a Row', `Three years, and the ${cup} has stayed here for all of them. The club is running out of room for the banners.`];
  if (run > 3) return [`${run} Straight`, `The ${cup} again, for the ${ordinal(run)} year running. Clubs are hiring coaches just to beat you, and it hasn't worked yet.`];
  if (r.memCup) return [`${leagueLabel(r.league)} Champions`, `You won the ${cup} and took your team to the Memorial Cup. ${r.memCup === 'final' ? 'You lost the final there' : 'You went out in the semi-final there'}, but the league title is yours.`];
  if (r.league === 'NHL') return ['Stanley Cup Champions', "Your name goes on the Stanley Cup. The players passed it down the line, and then somebody put it in your hands."];
  return [championsOf(cup), `You won the ${cup}, and the players pulled you onto the ice for the team photo.`];
}

/** The headline and the owner's line under it, for the kind of year it was. */
function verdictOf(r) {
  if (r.firedMidSeason) return ['Fired', 'Clear out your office by the morning.'];
  if (r.champion) return ['Champions', 'Bring the trophy up to my office. I want a picture with it.'];
  if (r.fired) return ['Let Go', "I'm sorry. I need someone else behind that bench."];
  if (r.delta >= 3) return ['You Beat the Target', "I didn't think this team could do that. You did."];
  if (r.delta > 0) return ['Ahead of the Target', 'Better than I asked for. Do it again.'];
  if (r.delta === 0) return ['Right on Target', 'You did what I asked, and no more than that.'];
  if (r.delta >= -2) return ['Just Short', 'Close. Close is not what I pay for.'];
  return ['Well Short', 'That was not the season we talked about in the summer.'];
}

/** A piece of news as a row. A review from an older save has only the sentence. */
const newsRow = (n) => (typeof n === 'string' ? { name: 'This Summer', line: n } : n);

export default function Review({ coach, bought = [], outgrown, wanted, onNext, onOffers, onEnd }) {
  const r = coach.review;
  const look = clubLook(r.team, r.league);
  const contractUp = coach.job.years <= 0;
  const [headline, line] = verdictOf(r);
  const won = r.champion ? titleOf(r, coach.history || []) : null;
  // Best record in the league, which has a trophy of its own in most of them.
  const first = r.place === 1 && !r.firedMidSeason ? FIRST_PLACE[r.league] || `${leagueLabel(r.league)} Regular-Season Title` : null;
  const b = (t) => boss(t, r.league);
  // Where the owner wanted him, in the part of the table he looks at (goal.js).
  const goal = r.goal || { place: r.place, target: r.target, size: r.size };
  const asked = b(`the ${ordinal(goal.target)} the owner asked for`);
  const finish = r.delta >= 3 ? `well ahead of ${asked}` : r.delta > 0 ? `ahead of ${asked}`
    : r.delta === 0 ? b("right on the owner's target") : r.delta >= -2 ? `just short of ${asked}` : `well short of ${asked}`;
  const up = r.ovrSeason ?? r.ovrGain ?? 0;
  const camp = CAMP_CARDS.find(c => c.id === r.camp);
  // Everything that raised him this year, added up: the camp, the minigames and the season itself.
  const gains = [camp?.boost, r.mgGains, ...(r.attrGains || []).map(x => x.gains)].filter(Boolean).reduce((a, g) => addGains(a, g), {});
  const grew = ATTRS.filter(a => gains[a.id]).sort((x, y) => gains[y.id] - gains[x.id]);
  const run = cupRun(coach.history).streak;
  // After a CHL title, how the Memorial Cup went.
  const mem = r.memCup === 'won' ? ' Then you won the Memorial Cup.'
    : r.memCup === 'final' ? ' Then you lost the Memorial Cup final.'
      : r.memCup === 'semi' ? ' Then you went out in the Memorial Cup semi-final.' : '';
  const cup = getPlayoffTrophyImage(r.memCup === 'won' ? 'MEM' : r.league);
  const sp = r.special;
  const award = r.award === 'Coach of the Year' ? `${leagueLabel(r.league)} Coach of the Year` : r.award;

  const tiles = [
    { label: b('The Owner'), big: r.ownerGain ? signed(r.ownerGain) : '0', line: r.firedMidSeason
      ? `You were let go in ${ordinal(goal.place)} place${goal.name ? ` in the ${goal.name}` : ''}, with ${plural(r.gamesLeft, 'game')} left and ${b('the owner')} asking for ${ordinal(goal.target)}.`
      : `You finished ${ordinal(goal.place)} ${goal.name ? `in the ${goal.name}` : `of ${r.size}`}, ${finish}.${r.fired ? ` ${b('The owner')} has let you go.` : ''}` },
    !r.firedMidSeason && (r.champion ? { label: 'The Playoffs', won: true, img: cup, line: `Champions. You won the ${r.finalRound}${run >= 2 ? `, your ${['', '', 'second', 'third', 'fourth', 'fifth'][run] || `${run}th`} in a row` : ''}.${mem}` }
      : { label: r.madePlayoffs ? `Out in the ${r.outIn}` : 'The Playoffs', crest: r.lostTo && { team: r.lostTo, league: r.league },
        line: !r.madePlayoffs ? 'You missed them this year.' : r.lostTo ? `${withTeamArticle(getFullTeamName(r.lostTo, r.league), r.league, true)} beat you${r.lostScore ? `, ${r.lostScore}` : ''}.` : 'Your season ended there.' }),
    first && { label: 'First Overall', won: true, img: getAwardImage(first), line: `The ${first.replace(/^The /, '')}, for the best record in ${leagueWithArticle(r.league)} this season.` },
    r.award && { label: award, won: true, img: getAwardImage(r.award), line: r.award === 'Coach of the Year' ? `Voted the best coach in ${leagueWithArticle(r.league)} this season.` : `The ${leagueLabel(r.league)}'s award for the coach of the year, and this season it's yours.` },
    // Measured against this league this season. A save from before the
    // league's own numbers were kept has only his.
    sp && { label: 'Special Teams', big: `${sp.pp}%`, line: sp.lgPP != null ? `Your power play, against ${sp.lgPP}% for the league. The kill ran at ${sp.pk}%, against ${sp.lgPK}%.` : `Your power play. The kill ran at ${sp.pk}%.` },
    { label: 'Your Attributes', big: grew.length ? `+${grew.reduce((n, a) => n + gains[a.id], 0)}` : '0', line: grew.length ? `${inWords(grew.map((a, i) => `${a.name} ${i ? '' : 'up '}${gains[a.id]}`))}.` : b("Nothing this year. Hit the owner's target, or win minigames, to grow.") },
    { label: 'Pay and Standing', big: r.repGain ? signed(r.repGain) : '0', line: `Reputation, now ${coach.reputation}. The club paid you ${formatMoney(r.salary)} for the season${r.staffCost ? `, and ${formatMoney(r.staffCost)} of it went to your staff` : ''}.` },
    ...bought,
    // The rink and the academy he paid for, a year on (utils/legacyBuys).
    r.built?.length > 0 && { label: 'What You Built', line: r.built.join(' ') },
    r.last ? { label: 'Your Last Season', line: 'That was the last one. The players stayed on the ice until every one of them had shaken your hand.' }
      : r.fired ? null : contractUp ? { label: 'Your Contract', line: 'Your contract is up.' } : outgrown && { label: 'The Phone', line: 'Bigger clubs have started calling.' }
  ].filter(Boolean);
  const offers = !r.last && (r.fired || contractUp);
  const row = [[ordinal(r.place), `of ${r.size}`], [ordinal(goal.target), goal.name ? `${goal.name.split(' ')[0]} Target` : 'Target'], ...(r.w != null ? [[`${r.w}-${r.l}-${r.otl}`, 'Record'], [r.w * 2 + r.otl, 'Points']] : []), [coach.ovr, `Overall${up > 0 ? `, Up ${up}` : ''}`]];

  return (
    <Page className="no-foot-write">
      <Board look={look} story={(
        <div className="flex items-center web:sticky web:top-9 web:h-[min(100%,100svh_-_72px_-_max(var(--dash),108px),640px)] web:flex-col web:items-stretch gap-4">
          <div className="max-web:order-2 shrink-0 web:flex-1 relative flex items-center justify-center" aria-hidden="true">
            {won ? <img src={cup} alt="" className="h-[150px] max-w-[110px] web:h-[min(330px,34svh)] web:max-w-[280px] object-contain" /> : (
              <>
                <Crest team={r.team} league={r.league} on={look} className="w-[104px] h-[92px] web:w-[320px] web:h-[250px] web:mb-16" />
                <span className="max-web:hidden worn absolute bottom-0 left-0 text-[138px] leading-[.8]" style={{ '--worn': '13px', '--edge': look.deep.bg }}>{ordinal(r.place)}</span>
              </>
            )}
          </div>
          <div className="min-w-0 max-web:flex-1">
            {!won && <span aria-hidden="true" className="web:hidden worn block mb-3 text-[60px] leading-[.8]" style={{ '--worn': '6px', '--edge': look.deep.bg }}>{ordinal(r.place)}</span>}
            <Title size={(won?.[0] || headline).length > 18 ? 46 : 54} phone={30}>{won ? won[0] : headline}</Title>
            {won && <p className="mt-3 web:mt-4 text-[16px] web:text-[19px] leading-[1.45] font-medium">{say(won[1])}</p>}
            <p className="mt-3 web:mt-4 text-[16px] web:text-[20px] leading-[1.45] font-medium">{say(`"${line}"`)}</p>
            <p className="head mt-1.5 text-[15px] web:text-[18px] leading-[1.2]">{b('The owner')}</p>
          </div>
        </div>
      )} foot={(
        <div className="flex flex-col web:flex-row gap-2 web:gap-2.5">
          {!offers && !r.last && (outgrown || wanted || coach.job.own) && <Press onClick={() => onOffers()} className="web:!px-6 web:min-h-[86px]">Hear Other Offers</Press>}
          <Go onClick={r.last ? onEnd : r.fired ? () => onOffers() : contractUp ? () => onOffers({ resign: coach.owner >= 50 }) : onNext} className="web:flex-1 web:!w-auto max-web:!text-[21px] web:!text-[28px]">
            {r.last ? 'See Your Send-Off' : offers ? 'See Job Offers' : 'Start Next Season'}
          </Go>
        </div>
      )}>
        <div className="web:col-span-full flex flex-col min-w-0">
          <dl style={ground({ bg: '#FFFFFF', fg: '#14120E' })} className="web:bleed-right px-4 py-4 web:px-10 web:py-0 web:min-h-[122px] flex max-[360px]:flex-wrap web:items-center justify-between gap-x-2 gap-y-2.5">
            {row.map(([v, l]) => <div key={l} className="flex flex-col-reverse"><dt className="label mt-1 text-[14px] web:text-[16px] leading-[1.15]">{l}</dt><dd className="wide text-[21px] web:text-[42px] leading-[.95] whitespace-nowrap">{v}</dd></div>)}
          </dl>
          <YearTiles tiles={tiles.map(t => ({ key: t.label, ...t }))} look={look} />
        </div>
      </Board>
      <AroundTheLeague list={(r.news || []).map(newsRow)} />
      <FeedbackNote />
    </Page>
  );
}
