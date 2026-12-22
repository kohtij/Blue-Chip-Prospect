// THE SEASON REVIEW, LAID OUT AS THE PLAYER CAREER'S SEASON RECAP
// (screens/RecapScreen): the season's label with the league's logo, a
// headline for the kind of year it was and a line under it, the year in four
// tiles, then one row per thing that happened, each with its own coloured
// rule and label, and the big button at the bottom.
import AdSlot from '../components/AdSlot';
import ChampionBanner from '../components/ChampionBanner';
import LeagueLogo from '../components/LeagueLogo';
import TrophyImage from '../components/TrophyImage';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { formatMoney, ordinal } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { TITLE_MD } from '../utils/ui';
import { ATTRS, CAMP_CARDS, boss } from './data';
import { cupRun } from './extras';
import { FIRST_PLACE } from './legacy';

const byId = (list, id) => list.find(x => x.id === id);
const sign = (n) => `${n > 0 ? '+' : ''}${n}`;

// The recap's row: one heading style, one left border.
function RecapRow({ accent, label, tint = false, children }) {
  return (
    <li className={`border-l-4 pl-4 pr-3 py-2.5 rounded-r-lg ${tint ? 'bg-white/[0.03]' : ''}`} style={{ borderLeftColor: accent }}>
      {label && <strong className="block text-[10px] font-black tracking-widest uppercase mb-1.5 leading-none" style={{ color: accent }}>{label}</strong>}
      {children}
    </li>
  );
}

// One small coloured tag, as the player recap draws them. Red for a loss.
function Tag({ text, color }) {
  return (
    <span className="text-[10px] sm:text-xs px-2 py-1 rounded font-black tracking-widest uppercase border leading-none whitespace-nowrap number-font"
          style={{ color, borderColor: `${color}55`, backgroundColor: `${color}1a` }}>{text}</span>
  );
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

export default function Review({ coach, yearLabel, outgrown, onNext, onOffers }) {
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
    : r.madePlayoffs ? { accent: '#ef4444', text: `Out in the ${r.outIn}.` }
      : r.firedMidSeason ? null : { accent: '#8c96a8', text: 'No playoffs this year.' };

  return (
    <>
    <section className="game-panel p-6 sm:p-10">
      <div className="flex items-center pb-4 mb-6">
        <p className="text-[#8c96a8] font-black uppercase tracking-[0.18em] text-[10px] sm:text-xs">{yearLabel(r.year)} · {club}</p>
        <span className="ml-auto pl-3 flex items-center"><LeagueLogo league={r.league} className="w-9 h-9 sm:w-10 sm:h-10" fallback={false} /></span>
      </div>

      {title && <ChampionBanner league={r.memCup === 'won' ? 'MEM' : r.league} kicker={`${yearLabel(r.year)} ${leagueLabel(r.league)}`} title={title[0]} text={title[1]} />}
      <div className="w-full mb-8">
        {!title && <h2 className={`${TITLE_MD} text-left m-0`}>{headline}</h2>}
        <p className="text-base sm:text-lg text-slate-400 font-sans italic text-left mt-2">"{line}" <span className="not-italic text-[#8c96a8] text-sm">{b('The owner')}</span></p>
      </div>

      {/* Label, value and the small line under it each sit on their own row
          of fixed height, so all four tiles line up. Beside the coach card, from lg to xl,
          they go two by two. The record is three
          numbers with W, L and OTL under them, which fits where 33-39-12 didn't. */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-1.5 sm:gap-2 mb-6">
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

      <ul className="space-y-3 sm:space-y-4 text-slate-300 text-sm sm:text-base font-sans text-left leading-relaxed">
        <RecapRow accent="#3b82f6" label={b("🎯 The owner's target")}>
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
            <p className="text-white font-bold">{first}</p>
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
            <p className="text-white font-bold">{r.award === 'Coach of the Year' ? `${leagueLabel(r.league)} Coach of the Year` : r.award}</p>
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

        <RecapRow accent="#22E748" label="💰 Pay and standing">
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
          <RecapRow accent="#8c96a8" label="📰 Around the league">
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

        {r.fired && !r.firedMidSeason && <RecapRow accent="#ef4444" label="🚪 Your job"><p>{b('The owner')} has let you go.</p></RecapRow>}
        {!r.fired && contractUp && <RecapRow accent="#F59E0B" label="📝 Your contract"><p>Your contract is up.</p></RecapRow>}
        {!r.fired && !contractUp && outgrown && <RecapRow accent="#60a5fa" label="📞 The phone"><p>Bigger clubs have started calling.</p></RecapRow>}
      </ul>

      <div className="w-full pt-6 mt-8 flex flex-col sm:flex-row gap-4">
        {r.fired && <button type="button" data-play onClick={() => onOffers()} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.fired && contractUp && <button type="button" data-play onClick={() => onOffers({ resign: coach.owner >= 50 })} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">SEE JOB OFFERS</button>}
        {!r.fired && !contractUp && <button type="button" data-play onClick={onNext} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">START NEXT SEASON</button>}
        {!r.fired && !contractUp && outgrown && <button type="button" onClick={() => onOffers()} className="btn-secondary sm:w-auto px-6 py-4 rounded-xl text-base cursor-pointer sports-font tracking-widest">HEAR OTHER OFFERS</button>}
      </div>
    </section>
    {/* The same ask for feedback as under the player's season recap. */}
    <AdSlot />
    </>
  );
}
