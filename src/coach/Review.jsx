// THE SEASON REVIEW, LAID OUT AS THE PLAYER CAREER'S SEASON RECAP
// (screens/RecapScreen), with the same pieces (components/RecapRow): the
// crest and a headline in the colour of how it went, the year in four tiles,
// then one tile per thing that happened, and the big button at the bottom.
import AdSlot from '../components/AdSlot';
import ChampionBanner from '../components/ChampionBanner';
import { RecapHead, RecapList, RecapRow } from '../components/RecapRow';
import TrophyImage from '../components/TrophyImage';
import { getAwardImage } from '../data/awards';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { formatMoney, ordinal } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { pillInk, TAG } from '../utils/ui';
import { ATTRS, CAMP_CARDS, boss } from './data';
import { cupRun } from './extras';
import { FIRST_PLACE } from './legacy';

const byId = (list, id) => list.find(x => x.id === id);
const sign = (n) => `${n > 0 ? '+' : ''}${n}`;

// One small coloured tag, as the player recap draws them. Red for a loss.
function Tag({ text, color }) {
  return <span className={TAG} style={{ color: pillInk(color) }}>{text}</span>;
}
const barTag = (n, unit, color) => <Tag text={`${sign(n)} ${unit}`} color={n < 0 ? '#ef4444' : color} />;

// A gain as a small coloured tag, in its attribute's colour.
function Gains({ gains }) {
  const list = ATTRS.filter(a => gains?.[a.id]);
  return (
    <span className="inline-flex flex-wrap gap-1.5">
      {list.map(a => <Tag key={a.id} text={`+${gains[a.id]} ${a.code}`} color={a.color} />)}
    </span>
  );
}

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
  if (r.delta >= 3) return ['Beat the Target', "I didn't think this team could do that. You did."];
  if (r.delta > 0) return ['Ahead of the Target', 'Better than I asked for. Do it again.'];
  if (r.delta === 0) return ['Right on Target', 'You did what I asked, and no more than that.'];
  if (r.delta >= -2) return ['Just Short', 'Close. Close is not what I pay for.'];
  return ['Well Short', 'That was not the season we talked about in the summer.'];
}

export default function Review({ coach, yearLabel, outgrown, wanted, onNext, onOffers, onEnd }) {
  const r = coach.review;
  const club = getFullTeamName(r.team, r.league);
  const contractUp = coach.job.years <= 0;
  const [headline, line] = verdictOf(r);
  const title = r.champion ? titleOf(r, coach.history || []) : null;
  // Best record in the league, which has a trophy of its own in most of them.
  const first = r.place === 1 && !r.firedMidSeason ? FIRST_PLACE[r.league] || `${leagueLabel(r.league)} Regular-Season Title` : null;
  const b = (t) => boss(t, r.league);
  const asked = b(`the ${ordinal(r.target)} the owner asked for`);
  const finish = r.delta >= 3 ? `well ahead of ${asked}` : r.delta > 0 ? `ahead of ${asked}`
    : r.delta === 0 ? b("right on the owner's target") : r.delta >= -2 ? `just short of ${asked}` : `well short of ${asked}`;
  const ovrGain = r.ovrSeason ?? r.ovrGain;
  const tiles = [
    ['Finish', `${ordinal(r.place)}`, `of ${r.size}`],
    ['Record', r.w != null ? [[r.w, 'W'], [r.l, 'L'], [r.otl, 'OTL']] : '--'],
    ['Target', ordinal(r.target)],
    ['Coach OVR', coach.ovr, ovrGain > 0 ? sign(ovrGain) : null]
  ];
  const camp = byId(CAMP_CARDS, r.camp);
  const gainRows = [
    ...(camp ? [{ why: `Summer camp: ${camp.name}`, gains: camp.boost }] : []),
    ...(Object.values(r.mgGains || {}).some(Boolean) ? [{ why: 'Minigames won', gains: r.mgGains }] : []),
    ...(r.attrGains || [])
  ];
  const run = cupRun(coach.history).streak;
  // After a CHL title, how the Memorial Cup went.
  const mem = r.memCup === 'won' ? ' Then you won the Memorial Cup.'
    : r.memCup === 'final' ? ' Then you lost the Memorial Cup final.'
      : r.memCup === 'semi' ? ' Then you went out in the Memorial Cup semi-final.' : '';
  const playoffs = r.champion ? { accent: '#F59E0B', text: `Champions. You won the ${r.finalRound}${run >= 2 ? `, your ${['', '', 'second', 'third', 'fourth', 'fifth'][run] || `${run}th`} in a row` : ''}.${mem}`, tint: true }
    : r.madePlayoffs ? { accent: '#f87171', text: `Out in the ${r.outIn}.` }
      : r.firedMidSeason ? null : { accent: '#f87171', text: 'No playoffs this year.' };

  return (
    <>
    <section className="game-panel p-4 sm:p-7">
      {title
        ? <>
          <ChampionBanner league={r.memCup === 'won' ? 'MEM' : r.league} kicker={`${yearLabel(r.year)} ${leagueLabel(r.league)}`} title={title[0]} text={title[1]} />
          <p className="mb-5 text-sm sm:text-base text-slate-300">"{line}" <span className="text-[#aab4c8] text-sm">{b('The owner')}</span></p>
        </>
        : <RecapHead tone={r.fired || r.delta < 0 ? '#ef4444' : r.delta > 0 ? '#22E748' : '#3F6CF5'} team={r.team} league={r.league} kicker={`${yearLabel(r.year)} ${club}`} title={headline}>
          "{line}" <span className="text-[#aab4c8] text-sm">{b('The owner')}</span>
        </RecapHead>}

      {/* Label, value and the small line under it each sit on their own row
          of fixed height, so all four tiles line up. Beside the coach card, from lg to xl,
          they go two by two. The record is three
          numbers with W, L and OTL under them, which fits where 33-39-12 didn't. */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1.5 sm:gap-2 mb-4">
        {tiles.map(([label, value, small]) => {
          const figure = 'h-7 sm:h-9 flex items-center justify-center number-font font-black text-white leading-none tabular-nums whitespace-nowrap';
          const size = 'text-2xl sm:text-3xl';
          const under = 'mt-1 h-3.5 text-[10px] sm:text-xs font-black leading-none number-font';
          return (
            <div key={label} className="@container min-w-0 rounded-lg bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] px-2 py-2.5 sm:py-3 text-center flex flex-col items-center">
              <p className="text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] text-[#8c96a8] leading-none">{label}</p>
              {Array.isArray(value)
                ? (
                  // Sized off the tile's own width (cqw), so three numbers never
                  // outgrow it at any screen size, zoom or font; at full size
                  // they match the other tiles.
                  <div className="mt-2 flex justify-center gap-[8cqw]">
                    {value.map(([n, what]) => (
                      <div key={what} className="flex flex-col items-center">
                        <p className={`${figure} text-[length:min(1.5rem,17cqw)] sm:text-[length:min(1.875rem,17cqw)]`}>{n}</p>
                        <p className={`${under} text-[#8c96a8]`}>{what}</p>
                      </div>
                    ))}
                  </div>
                )
                : <>
                  <p className={`mt-2 ${figure} ${size}`}>{value}</p>
                  <p className={`${under} ${String(small).startsWith('+') ? 'text-[#22E748]' : 'text-[#8c96a8]'}`}>{small}</p>
                </>}
            </div>
          );
        })}
      </div>

      <RecapList>
        <RecapRow accent="#60a5fa" label={b("🎯 The owner's target")}>
          {r.firedMidSeason
            ? <p>You were let go in {ordinal(r.place)} place, with {r.gamesLeft} games left and {b('the owner')} asking for {ordinal(r.target)}.</p>
            : <p>You finished {ordinal(r.place)} of {r.size}, {finish}.</p>}
          {r.ownerGain != null && r.ownerGain !== 0 && (
            <p className="mt-1.5">{barTag(r.ownerGain, b('OWNER'), '#60a5fa')}</p>
          )}
        </RecapRow>

        {playoffs && (
          <RecapRow accent={playoffs.accent} tint={playoffs.tint} label={r.champion ? <><TrophyImage league={r.league} className="inline-block w-4 h-4 mr-1 align-[-0.4em] object-contain" />The Playoffs</> : '🏒 The Playoffs'}>
            <p className={playoffs.tint ? 'text-[#F59E0B] font-bold' : ''}>{playoffs.text}</p>
          </RecapRow>
        )}

        {first && (
          <RecapRow accent="#F59E0B" label="🥇 First Overall" tint>
            <p className="flex items-center gap-2 text-white font-bold"><img src={getAwardImage(first)} alt="" className="w-7 h-8 object-contain shrink-0" />{first}</p>
            <p className="text-sm text-slate-400">The best record in the {leagueLabel(r.league)} this season.</p>
          </RecapRow>
        )}

        {r.special && (() => {
          // Measured against this league this season. A save from before the
          // league's own numbers were kept falls back to the usual 20 and 80.
          const lgPP = r.special.lgPP ?? 20, lgPK = r.special.lgPK ?? 80;
          const tone = (v, avg) => (v >= avg + 2 ? 'text-[#22E748]' : v <= avg - 2 ? 'text-[#ef4444]' : 'text-white');
          return (
            <RecapRow accent="#60a5fa" label="📊 Special Teams">
              <p>
                Power play <span className={`font-black ${tone(r.special.pp, lgPP)}`}>{r.special.pp}%</span>,
                penalty kill <span className={`font-black ${tone(r.special.pk, lgPK)}`}>{r.special.pk}%</span>.
                {r.special.lgPP != null && <span className="text-slate-400"> The {leagueLabel(r.league)} averaged {lgPP}% and {lgPK}% this season.</span>}
              </p>
            </RecapRow>
          );
        })()}

        {r.award && (
          <RecapRow accent="#F59E0B" label="🏅 Hardware" tint>
            <p className="flex items-center gap-2 text-white font-bold"><img src={getAwardImage(r.award)} alt="" className="w-7 h-8 object-contain shrink-0" />{r.award === 'Coach of the Year' ? `${leagueLabel(r.league)} Coach of the Year` : r.award}</p>
            <p className="text-sm text-slate-400">
              {r.award === 'Coach of the Year'
                ? `Voted the best coach in the ${leagueLabel(r.league)} this season.`
                : `The ${leagueLabel(r.league)}'s award for the coach of the year, and this season it's yours.`}
            </p>
          </RecapRow>
        )}

        <RecapRow accent="#c084fc" label="📈 Your attributes">
          {gainRows.length > 0
            ? (
              <div className="flex flex-col gap-2">
                {gainRows.map(x => (
                  <p key={x.why} className="flex items-center gap-x-2.5 gap-y-1 flex-wrap">
                    <span className="break-words text-slate-300">{b(x.why)}</span>
                    <Gains gains={x.gains} />
                  </p>
                ))}
              </div>
            )
            : <p className="text-slate-400">{b("Nothing this year. Hit the owner's target, or win minigames, to grow.")}</p>}
        </RecapRow>

        <RecapRow accent="#F59E0B" label="💰 Pay and standing">
          <p>Paid {formatMoney(r.salary)} for the season{r.staffCost ? `, and ${formatMoney(r.staffCost)} of it went to your staff` : ''}. Reputation now {coach.reputation}.</p>
          {!!r.repGain && <p className="mt-1.5">{barTag(r.repGain, 'REP', '#22E748')}</p>}
        </RecapRow>

        {r.built?.length > 0 && (
          // The rink and the academy he paid for, a year on (utils/legacyBuys).
          <RecapRow accent="#22E748" label="🏗️ What You Built">
            <div className="flex flex-col gap-1">{r.built.map(n => <p key={n}>{n}</p>)}</div>
          </RecapRow>
        )}

        {r.news?.length > 0 && (
          <RecapRow accent="#9FB4FF" label="📰 Around the league">
            <div className="flex flex-col gap-1">{r.news.map(n => <p key={n}>{n}</p>)}</div>
          </RecapRow>
        )}

        {r.club && (
          // The junior club he owns: how its season went and what it made.
          // Its plan for next season is its own screen, after this one.
          <RecapRow accent="#c084fc" label="🏟️ Your junior club">
            <p>
              {r.club.finish ? `${r.club.name} finished ${ordinal(r.club.finish)} of ${r.club.size}` : `${r.club.name} finished their season`}
              {r.club.memCup ? ', won the league and then the Memorial Cup' : r.club.champion ? ' and won the league' : ''}.
              {r.club.drafted ? ` ${r.club.drafted === 1 ? 'One of your players was' : `${r.club.drafted} of your players were`} picked in the NHL draft.` : ''}
              {' '}{r.club.pnl >= 0 ? `The season made ${formatMoney(r.club.pnl)}.` : `The season lost ${formatMoney(-r.club.pnl)}.`} Your stake is worth about {formatMoney(r.club.value)}.
            </p>
          </RecapRow>
        )}

        {r.last && <RecapRow accent="#F59E0B" label="⏳ Your Last Season"><p>That was the last one. The players stayed on the ice until every one of them had shaken your hand.</p></RecapRow>}
        {!r.last && r.fired && !r.firedMidSeason && <RecapRow accent="#f87171" label="🚪 Your job"><p>{b('The owner')} has let you go.</p></RecapRow>}
        {!r.last && !r.fired && contractUp && <RecapRow accent="#F59E0B" label="📝 Your contract"><p>Your contract is up.</p></RecapRow>}
        {!r.last && !r.fired && !contractUp && outgrown && <RecapRow accent="#60a5fa" label="📞 The phone"><p>Bigger clubs have started calling.</p></RecapRow>}
      </RecapList>

      <div className="w-full mt-5 flex flex-col sm:flex-row gap-4">
        {r.last && <button type="button" data-play onClick={onEnd} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE YOUR SEND-OFF</button>}
        {!r.last && r.fired && <button type="button" data-play onClick={() => onOffers()} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.last && !r.fired && contractUp && <button type="button" data-play onClick={() => onOffers({ resign: coach.owner >= 50 })} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.last && !r.fired && !contractUp && <button type="button" data-play onClick={onNext} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">START NEXT SEASON</button>}
        {!r.last && !r.fired && !contractUp && (outgrown || wanted || coach.job.own) && <button type="button" onClick={() => onOffers()} className="btn-secondary sm:w-auto px-6 py-4 rounded-xl text-base cursor-pointer sports-font tracking-widest">HEAR OTHER OFFERS</button>}
      </div>
    </section>
    {/* The same ask for feedback as under the player's season recap. */}
    <AdSlot />
    </>
  );
}
