import CareerCard from '../components/CareerCard';
import TeamLogo from '../components/TeamLogo';
import { fitName } from '../utils/ui';
import { ChallengeResult } from '../components/ChallengeStrip';
import { getPlayoffRounds, getTeamData, nationalities, teamAccent } from '../data/teams';
import LeagueLogo from '../components/LeagueLogo';
import { Honour, Section, YearHonours } from '../screens/RetirementScreen';
import { getFullTeamName } from '../utils/appHelpers';
import HallPlaque from '../components/HallPlaque';
import { computeCareerScore, hallOfFame } from '../utils/careerScore';
import { formatMoney, ordinal, withTeamArticle } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { getAwardImage } from '../data/awards';
import { COACH_TIERS, coachingRecords, coachingSummary, coachingTier, signatureClub, trophyCase } from './legacy';

const tint = (hex, pct) => `color-mix(in srgb, ${hex} ${pct}%, transparent)`;
const Dash = () => <span className="text-[#7f899b]">-</span>;
// The round he went out in, by its name where the league has one.
const outIn = (s) => getPlayoffRounds(s.league)?.[s.roundsWon || 0]?.name || `Round ${(s.roundsWon || 0) + 1}`;
// A line for each league he coached in, in the order he got there.
function totalsByLeague(h) {
  const by = new Map();
  for (const s of h) {
    const t = by.get(s.league) || { league: s.league, seasons: 0, w: 0, l: 0, otl: 0, met: 0, titles: 0, playoffs: 0 };
    t.seasons++; t.w += s.w || 0; t.l += s.l || 0; t.otl += s.otl || 0;
    t.met += s.place <= s.target ? 1 : 0; t.titles += s.champion ? 1 : 0; t.playoffs += s.playoffs ? 1 : 0;
    by.set(s.league, t);
  }
  return [...by.values()];
}

// THE END OF A COACHING CAREER, ON ONE PAGE.
//
// Built the way the player's retirement screen is, from its own Section and
// Honour pieces: the send-off lit in the colours of the club where his
// coaching mattered most, both careers side by side, the trophy case, his records, and the
// season-by-season table.

const seasonLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;

// The NHL marks every coach is measured against: Scotty Bowman's.
const BOWMAN = { games: 2141, wins: 1244, cups: 9 };

const SEND_OFF = {
  'Coaching Legend': 'Few coaches anywhere have won more.',
  'Hall of Famer': 'The Hall of Fame has a place for what you did behind a bench.',
  'Proven Winner': 'You won wherever they gave you a bench.',
  'Respected Bench Boss': 'Players wanted to play for you, and owners kept hiring you.',
  Journeyman: "Not every bench came with a chance, but you made the most of the ones that did."
};

function Row({ label, value }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2 px-2 rounded-md odd:bg-white/[0.025]">
      <span className="text-[12px] sm:text-sm font-bold text-slate-400">{label}</span>
      <span className="text-[12px] sm:text-sm font-black text-white text-right">{value}</span>
    </div>
  );
}

export default function CoachRetirement({ player, coach, onNewCareer, onKeepCoaching, past = null }) {
  const h = coach.history || [];
  const sum = coachingSummary(coach);
  const tier = coachingTier(coach);
  const records = coachingRecords(coach);
  const trophies = trophyCase(coach);
  const playing = computeCareerScore(player);
  const nhl = player.stats?.nhl || {};
  const natObj = (nationalities || []).find(n => n.id === player.nat);

  // The club where his coaching mattered most, whose colours light the page.
  const sig = signatureClub(h);
  const [homeLeague, homeTeam] = sig ? [sig.league, sig.team] : [coach.job?.league, coach.job?.team];
  const homeSeasons = sig?.seasons || 0;
  const homeTitles = sig?.titles || 0;
  // As on the player's send-off: the club's own colour for the banner, and its
  // accent where the base colour is too dark to light anything.
  const homeData = homeTeam ? getTeamData(homeTeam, homeLeague) : null;
  const tone = homeData ? teamAccent(homeData) : '#3b82f6';
  const banner = /^#[0-9a-f]{6}$/i.test(homeData?.bg || '') ? homeData.bg : tone;
  const stripe = /^#[0-9a-f]{6}$/i.test(homeData?.color || '') && homeData.color.toLowerCase() !== banner.toLowerCase() ? homeData.color : '#ffffff';
  // Where the career lands on the ladder, as the player's does.
  const tierIdx = COACH_TIERS.findIndex(t => t.name === tier.name);
  const inHall = !!h.length && tierIdx >= COACH_TIERS.findIndex(t => t.name === 'Hall of Famer');
  const asPlayer = !coach.direct && hallOfFame(playing, null)?.inducted;
  const nextTier = COACH_TIERS[tierIdx + 1];
  const ladderAt = ((tierIdx + (nextTier ? Math.min(1, Math.max(0, (tier.score - COACH_TIERS[tierIdx].from) / (nextTier.from - COACH_TIERS[tierIdx].from))) : 1)) / COACH_TIERS.length) * 100;
  // Each season's points %, for the chart.
  const pct = (x) => (x.w != null ? (2 * x.w + (x.otl || 0)) / (2 * Math.max(1, x.w + x.l + (x.otl || 0))) : null);
  const clubColor = (x) => { const d = getTeamData(x.team, x.league); return /^#[0-9a-f]{6}$/i.test(d?.bg || '') ? d.bg : '#334155'; };
  const games = sum.w + sum.l + sum.otl;
  const span = h.length ? `${h[0].year}-${h.at(-1).year + 1}` : null;
  // The shareable card (components/CareerCard), as the player's send-off has it.
  const gp = sum.w + sum.l + sum.otl;
  // Each season's points % as a bar, the NHL (or the league of his home bench
  // if he never got there) in the accent, and the benches as runs of seasons.
  const mainLeague = h.some(x => x.league === 'NHL') ? 'NHL' : homeLeague;
  const runs = [];
  for (const x of h) {
    const last = runs[runs.length - 1];
    if (last && last.team === x.team && last.league === x.league) last.n += 1;
    else runs.push({ team: x.team, league: x.league, start: x.year, n: 1 });
  }
  const careerCard = {
    name: player.name,
    sub: ['Head Coach', natObj?.name, span && span.replace('-', ' to ')].filter(Boolean).join(' · '),
    big: coach.ovr, bigLabel: 'COACH OVR',
    score: tier.score, tier: { name: tier.name, hex: tier.hex },
    bars: h.map(x => ({ v: pct(x) ?? 0, main: x.league === mainLeague })),
    spans: runs.map(r => ({ start: r.start, name: getFullTeamName(r.team, r.league), n: r.n, main: r.league === mainLeague })),
    line: homeTeam ? `${homeSeasons} ${homeSeasons === 1 ? 'season' : 'seasons'}${homeTitles ? ` and ${homeTitles} ${homeTitles === 1 ? 'title' : 'titles'}` : ''} with ${withTeamArticle(getFullTeamName(homeTeam, homeLeague), homeLeague)}` : null,
    tiles: [['Seasons', sum.seasons], ['Wins', sum.w.toLocaleString('en-US')], ['Titles', sum.titles], ['Pts %', gp ? ((sum.w * 2 + sum.otl) / (gp * 2) * 100).toFixed(1) : '0.0']],
    trophies: trophies.slice(0, 6).map(t => (t.years.length > 1 ? `${t.years.length}× ${t.name}` : t.name))
  };
  const clubName = (s) => getFullTeamName(s.team, s.league);
  const byClub = {};
  for (const x of h) {
    const k = `${x.league}:${x.team}`;
    const c = byClub[k] || (byClub[k] = { key: k, team: x.team, league: x.league, seasons: 0, w: 0, l: 0, otl: 0, titles: 0 });
    c.seasons += 1; c.w += x.w || 0; c.l += x.l || 0; c.otl += x.otl || 0; c.titles += x.champion ? 1 : 0;
  }
  const benches = Object.values(byClub).sort((a, b) => b.seasons - a.seasons || b.titles - a.titles);

  return (
    <div className="w-full space-y-3 sm:space-y-4" style={{ '--club': tone }}>

      {/* THE SEND-OFF. */}
      <section className="relative overflow-hidden rounded-2xl border"
               style={{
                 borderColor: `color-mix(in srgb, ${tone} 60%, transparent)`,
                 background: `radial-gradient(120% 90% at 0% 0%, color-mix(in srgb, ${banner} 55%, transparent) 0%, transparent 62%),
                              radial-gradient(90% 80% at 100% 100%, color-mix(in srgb, ${tier.hex} 16%, transparent) 0%, transparent 70%),
                              linear-gradient(180deg, color-mix(in srgb, ${banner} 32%, #06090e) 0%, #06090e 100%)`
               }}>
        <div className="absolute inset-x-0 top-0 h-[6px]" style={{ background: `linear-gradient(90deg, ${tone}, color-mix(in srgb, ${tone} 30%, transparent))` }} />
        <div className="relative isolate flex gap-4 sm:gap-8 px-4 sm:px-8 pb-5 sm:pb-7">
          {/* The banner the club raises for a coach, hanging as the player's
              number does: the crest, HC for head coach, his name and years. */}
          <div className="shrink-0 w-[100px] sm:w-[156px] flex flex-col items-center">
            <div className="w-[62%] flex justify-between h-5 sm:h-7">
              <span className="w-px h-full bg-white/30" />
              <span className="w-px h-full bg-white/30" />
            </div>
            <div className="relative w-full pt-3 pb-8 px-2 text-center shadow-[0_18px_40px_rgba(0,0,0,0.6)] banner-sway"
                 style={{
                   background: `linear-gradient(180deg, color-mix(in srgb, ${banner} 85%, #fff) 0%, ${banner} 40%, color-mix(in srgb, ${banner} 70%, #000) 100%)`,
                   clipPath: 'polygon(0 0, 100% 0, 100% 86%, 50% 100%, 0 86%)'
                 }}>
              <div className="absolute inset-x-0 top-[6px] h-[3px]" style={{ backgroundColor: stripe }} />
              {homeTeam && (
                <div className="mx-auto mt-1 w-14 h-14 sm:w-20 sm:h-20 flex items-center justify-center rounded-full bg-black/25">
                  <TeamLogo teamId={homeTeam} league={homeLeague} isAHL={homeLeague === 'AHL'} size="small" />
                </div>
              )}
              <p className="mt-1 text-[44px] sm:text-[68px] font-black sports-font leading-none text-white drop-shadow-[0_3px_0_rgba(0,0,0,0.35)]">HC</p>
              <p className="mt-1 text-[10px] sm:text-xs font-black uppercase tracking-wider text-white/90 leading-tight break-words">{(player.name || '').split(' ').slice(-1)[0]}</p>
              {span && <p className="mt-0.5 text-[9px] sm:text-[11px] font-bold text-white/70 number-font">{span}</p>}
              <div className="mt-2 -mx-2 h-[3px]" style={{ backgroundColor: stripe }} />
            </div>
          </div>
          <div className="min-w-0 flex-1 pt-6 sm:pt-9">
          {homeTeam && (
            <div aria-hidden="true" className="absolute -z-10 right-[-70px] sm:right-[-2%] top-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] opacity-[0.14] pointer-events-none select-none">
              <TeamLogo teamId={homeTeam} league={homeLeague} isAHL={homeLeague === 'AHL'} size="backdrop" className="w-full h-full" />
            </div>
          )}
          <p className="text-[11px] sm:text-sm font-black" style={{ color: tier.hex }}>{tier.name}</p>
          <div className="@container mt-1">
            <h1 className="[--big:2.1rem] sm:[--big:3.75rem] font-black sports-font uppercase leading-[0.92] text-white break-words tracking-tight" style={{ fontSize: fitName(player.name) }}>{player.name}</h1>
          </div>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] sm:text-sm font-bold text-slate-300">
            <span>Head coach</span>
            {natObj && <>{natObj.img && <img src={natObj.img} alt="" className="w-4 h-3 object-cover rounded-[2px]" />}<span>{natObj.name}</span></>}
          </p>
          <p className="mt-0.5 text-[12px] sm:text-sm font-bold text-slate-400">
            Retired at {player.age}, after {sum.seasons} {sum.seasons === 1 ? 'season' : 'seasons'} behind the bench{span ? `, ${span}` : ''}
          </p>
          {homeTeam && (
            <p className="mt-1 text-[12px] sm:text-sm font-black text-white">
              {homeSeasons} {homeSeasons === 1 ? 'season' : 'seasons'}{homeTitles ? ` and ${homeTitles} ${homeTitles === 1 ? 'title' : 'titles'}` : ''} with {withTeamArticle(getFullTeamName(homeTeam, homeLeague), homeLeague)}
            </p>
          )}
          <p className="mt-4 text-[15px] sm:text-xl font-bold text-white leading-snug max-w-lg">{SEND_OFF[tier.name]}</p>
          </div>
        </div>
        <div className="relative grid grid-cols-2 sm:grid-cols-4 bg-black/30">
          {[
            { label: 'Coach OVR at the end', value: coach.ovr, color: tier.hex },
            { label: sum.titles === 1 ? 'Championship' : 'Championships', value: sum.titles, color: sum.titles ? '#F59E0B' : '#64748b' },
            { label: 'Awards and medals', value: sum.awards, color: sum.awards ? '#ffffff' : '#64748b' },
            { label: 'Wins', value: sum.w, color: '#22E748' }
          ].map((x, i) => (
            <div key={x.label} className={`min-w-0 px-5 sm:px-6 py-4 sm:py-5 ${i % 2 ? 'border-l' : ''} ${i === 2 ? 'sm:border-l' : ''} ${i > 1 ? 'border-t sm:border-t-0' : ''} border-white/10`}>
              <p className="text-[clamp(1.6rem,3.3vw,2.35rem)] font-black sports-font leading-none number-font whitespace-nowrap"
                 style={{ color: x.color, textShadow: `0 0 28px color-mix(in srgb, ${x.color} 35%, transparent)` }}>{x.value}</p>
              <p className="mt-1.5 text-[10px] sm:text-[11px] font-bold text-slate-400">{x.label}</p>
            </div>
          ))}
        </div>
      </section>

      <ChallengeResult player={player} past={!!past} />

      {/* THE HALL OF FAME, as a builder, which is how coaches go in. The two top
          rungs of the ladder are in, four years after his last season as a
          player's are. */}
      {inHall && (
        <HallPlaque name={player.name} inducted={`Inducted ${h.at(-1).year + 4}, Builder Category`}>
          Head coach, {span.replace('-', ' to ')}. {sum.w.toLocaleString('en-US')} wins in {sum.seasons} seasons
          {sum.titles > 0 ? `, ${sum.titles} ${sum.titles === 1 ? 'championship' : 'championships'}` : ''}
          {sum.awards > 0 ? `, ${sum.awards} ${sum.awards === 1 ? 'award or medal' : 'awards and medals'}` : ''}.
          <span className="block mt-1">You made your name behind the bench with {withTeamArticle(getFullTeamName(homeTeam, homeLeague), homeLeague)}.</span>
          {asPlayer && <span className="block mt-1">Your plaque as a player hangs in the same room.</span>}
        </HallPlaque>
      )}

      {/* WHERE THE CAREER LANDS: the coaching ladder, as the player's. */}
      <Section title="Your Coaching Career">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 sm:gap-8">
          <div className="shrink-0">
            <p className="text-5xl sm:text-6xl font-black sports-font leading-none number-font" style={{ color: tier.hex, textShadow: `0 0 34px color-mix(in srgb, ${tier.hex} 40%, transparent)` }}>{tier.score.toLocaleString()}</p>
            <p className="mt-1.5 text-sm sm:text-base font-black text-white">{tier.name}</p>
          </div>
          <div className="min-w-0 flex-1 pb-1">
            <div className="relative">
              <div className="flex h-3 rounded-full overflow-hidden">
                {COACH_TIERS.map((t, i) => (
                  <span key={t.name} className="flex-1" style={{ background: i <= tierIdx ? t.hex : `color-mix(in srgb, ${t.hex} 18%, transparent)`, opacity: i < tierIdx ? 0.55 : 1 }} />
                ))}
              </div>
              <span className="absolute -top-1.5 w-1.5 h-6 rounded-full bg-white shadow-[0_0_0_3px_#06090e]" style={{ left: `calc(${ladderAt}% - 3px)` }} aria-hidden="true" />
            </div>
            <div className="mt-2 hidden sm:grid grid-cols-5 gap-1">
              {COACH_TIERS.map((t, i) => <span key={t.name} className={`text-[10px] font-bold leading-tight ${i === tierIdx ? 'text-white' : 'text-[#8c96a8]'}`}>{t.name}</span>)}
            </div>
          </div>
        </div>
      </Section>

      {/* THE BENCHES HE HELD: each club on its own card, crest faint behind
          it, longest spell first. */}
      {benches.length > 0 && (
        <Section title="Behind These Benches" meta={`${benches.length} ${benches.length === 1 ? 'club' : 'clubs'}`}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
            {benches.map(b => (
              <div key={b.key} className={`relative overflow-hidden rounded-xl border p-3 min-h-[96px] flex flex-col justify-end ${b.titles ? 'border-[#F59E0B]/60 bg-[#F59E0B]/[0.06]' : 'border-white/10 bg-[#101319]'}`}>
                <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center opacity-[0.10] grayscale pointer-events-none">
                  <div className="-rotate-6 scale-[1.6]"><TeamLogo teamId={b.team} league={b.league} isAHL={b.league === 'AHL'} size="large" /></div>
                </div>
                <p className="relative text-[10px] font-black" style={{ color: leagueHue(b.league) }}>{leagueLabel(b.league)}</p>
                <p className="relative text-[12px] sm:text-sm font-black text-white sports-font uppercase leading-tight break-words">{clubName(b)}</p>
                <p className="relative mt-1 text-[11px] font-bold text-slate-400">
                  {b.seasons} {b.seasons === 1 ? 'season' : 'seasons'} · <span className="number-font">{b.w}-{b.l}-{b.otl}</span>
                  {b.titles > 0 && <span className="text-[#F59E0B]"> · {'🏆'.repeat(Math.min(b.titles, 5))}</span>}
                </p>
              </div>
            ))}
          </div>
        </Section>
      )}

      {/* BOTH CAREERS, or what the one paid for a man who never played here. */}
      {coach.direct ? (
        <Section title="What It Paid">
          <Row label="Earned behind the bench" value={formatMoney(player.stats?.careerEarnings || 0)} />
        </Section>
      ) : (
      <Section title="Two Careers">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0a0d12] p-3 sm:p-4">
            <p className="text-[11px] font-black uppercase tracking-widest text-[#8c96a8]">🏒 As a Player</p>
            <p className="mt-1 text-lg font-black text-white">{playing.tier}</p>
            <Row label="Seasons" value={player.stats?.seasonsPlayed || 0} />
            <Row label="NHL games" value={nhl.games || 0} />
            <Row label={player.pos === 'G' ? 'NHL wins' : 'NHL points'} value={player.pos === 'G' ? (nhl.wins || 0) : (nhl.goals || 0) + (nhl.assists || 0)} />
          </div>
          <div className="rounded-xl border p-3 sm:p-4" style={{ borderColor: `color-mix(in srgb, ${tier.hex} 45%, transparent)`, background: `linear-gradient(180deg, color-mix(in srgb, ${tier.hex} 10%, #0a0d12), #0a0d12)` }}>
            <p className="text-[11px] font-black uppercase tracking-widest text-[#8c96a8]">📋 As a Coach</p>
            <p className="mt-1 text-lg font-black" style={{ color: tier.hex }}>{tier.name}</p>
            <Row label="Seasons" value={sum.seasons} />
            <Row label="Record" value={`${sum.w}-${sum.l}-${sum.otl}`} />
            <Row label="Points %" value={games ? (((2 * sum.w + sum.otl) / (2 * games)) * 100).toFixed(1) : '--'} />
          </div>
        </div>
        <p className="mt-3 text-[12px] font-bold text-slate-400">Earned across both careers: <span className="text-white">{formatMoney(player.stats?.earnings || 0)}</span></p>
      </Section>
      )}

      {/* THE TROPHY CASE. */}
      <Section title="Trophy Case" meta={trophies.length ? null : 'Empty'}>
        {trophies.length ? (
          <div className="grid sm:grid-cols-2 gap-2">
            {trophies.map(t => <Honour key={t.name} name={t.name} kind={t.kind} league={t.league} img={getAwardImage(t.name)} years={t.years.map(seasonLabel)} count={t.years.length} />)}
          </div>
        ) : (
          <p className="text-sm text-slate-400">No banners, but a lot of players who are better for having played for you.</p>
        )}
      </Section>

      {/* HIS RECORDS. */}
      {records.mostWins && (
        <Section title="The Record Book">
          <Row label="Most wins in a season" value={`${records.mostWins.w}, ${clubName(records.mostWins)}, ${seasonLabel(records.mostWins.year)}`} />
          <Row label="Best finish against the target"
               value={records.biggestBeat.delta > 0
                 ? `${records.biggestBeat.delta} ${records.biggestBeat.delta === 1 ? 'place' : 'places'} better, ${seasonLabel(records.biggestBeat.year)}`
                 : 'Never beat it'} />
          <Row label="Longest spell at one club" value={`${records.longestSpell.seasons} ${records.longestSpell.seasons === 1 ? 'season' : 'seasons'}, ${clubName(records.longestSpell)}`} />
          <Row label="Playoff series won" value={records.seriesWon} />
          {records.nhl && (
            <>
              <Row label="NHL games" value={`${records.nhl.games} of Scotty Bowman's ${BOWMAN.games.toLocaleString()}`} />
              <Row label="NHL wins" value={`${records.nhl.wins} of Bowman's ${BOWMAN.wins.toLocaleString()}`} />
              <Row label="Stanley Cups" value={`${records.nhl.cups} of Bowman's ${BOWMAN.cups}`} />
            </>
          )}
        </Section>
      )}

      {/* SEASON BY SEASON. */}
      {!!h.length && (
        <Section title="Season by Season" meta={`${sum.seasons} ${sum.seasons === 1 ? 'season' : 'seasons'}`}>
          {/* Every season as a bar: its height the points %, gold for a title,
              green for a playoff run, the club's colour underneath, and a dot
              for whether the owner's target was met. */}
          <div className="mb-5">
            <div className="flex items-end gap-1 h-36 sm:h-44">
              {h.map(x => {
                const p = pct(x);
                return (
                  <div key={`${x.year}-${x.league}-${x.team}`} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-1"
                       title={`${seasonLabel(x.year)}: ${clubName(x)}, ${x.champion ? 'champions' : `${ordinal(x.place)} of ${x.size}`}`}>
                    <span className={`text-[8px] sm:text-[9px] font-black leading-none ${x.champion ? 'text-[#F59E0B]' : 'text-slate-400'}`}>{x.champion ? 'CUP' : x.roundsWon ? `R${x.roundsWon + 1}` : ''}</span>
                    <div className={`w-full rounded-t ${x.champion ? 'bg-[#F59E0B]' : x.roundsWon || x.playoffs ? 'bg-[#22E748]/80' : 'bg-slate-600/70'}`}
                         style={{ height: `${p == null ? 8 : Math.max(8, Math.round((p - 0.25) / 0.5 * 100))}%` }} />
                  </div>
                );
              })}
            </div>
            <div className="flex gap-1 mt-1.5">
              {h.map(x => (
                <div key={`${x.year}-${x.league}-${x.team}`} className="flex-1 min-w-0 flex flex-col items-center gap-1">
                  <span className="w-full h-1.5 rounded-sm" style={{ background: clubColor(x) }} />
                  <span className={`w-1.5 h-1.5 rounded-full ${x.place <= x.target ? 'bg-[#22E748]' : 'bg-[#ef4444]'}`} />
                  <span className="text-[8px] sm:text-[9px] font-bold text-[#8c96a8] number-font">{String(x.year % 100).padStart(2, '0')}</span>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[10px] text-[#8c96a8]">Bar: points %. Under it, the club's colour and a dot: green when you met the owner's target.</p>
          </div>
          {/* The table as the player's send-off draws it (screens/
              RetirementScreen): it scrolls in its own box under sticky
              headings, each row in its league's colour, with totals by
              league at the foot. */}
          <div tabIndex={0} role="region" aria-label="Table, scrolls both ways"
               className="-mx-4 sm:-mx-6 overflow-auto max-h-[75svh] overscroll-contain">
            <table className="w-full min-w-[620px] text-left whitespace-nowrap text-[12px] sm:text-[13px]">
              <thead className="sticky -top-px z-10 bg-[#0a0d12] shadow-[0_6px_10px_-6px_rgba(0,0,0,0.8)]">
                <tr className="text-[10px] font-bold text-[#7f899b] bg-[#0a0d12]">
                  <td colSpan={3} className="bg-[#0a0d12]" />
                  <th colSpan={6} className="px-2 pt-2 pb-1 text-center border-l border-[rgba(255,255,255,0.06)] bg-[#0a0d12]">Regular season</th>
                  <th className="px-2 pt-2 pb-1 text-center border-l border-[rgba(255,255,255,0.06)] bg-[#0a0d12]">Playoffs</th>
                </tr>
                <tr className="border-y border-[rgba(255,255,255,0.07)] bg-[#0d1016] text-[10px] font-bold text-[#8c96a8] [&>th]:bg-[#0d1016]">
                  <th className="pl-4 sm:pl-6 pr-2 py-2 font-bold">Season</th>
                  <th className="px-2 py-2 font-bold">Team</th>
                  <th className="px-2 py-2 font-bold text-center">League</th>
                  <th className="px-2 py-2 text-right font-bold border-l border-[rgba(255,255,255,0.06)]">GP</th>
                  <th className="px-2 py-2 text-right font-bold">W</th>
                  <th className="px-2 py-2 text-right font-bold">L</th>
                  <th className="px-2 py-2 text-right font-bold">OTL</th>
                  <th className="px-2 py-2 text-right font-bold">Pts</th>
                  <th className="px-2 py-2 text-right font-bold">Finish</th>
                  <th className="pl-2 pr-4 sm:pr-6 py-2 text-right font-bold border-l border-[rgba(255,255,255,0.06)]">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(255,255,255,0.04)]">
                {h.map(s => {
                  const hue = leagueHue(s.league);
                  const cell = 'px-2 py-2 text-right number-font text-slate-300';
                  const has = s.w != null;
                  return (
                    <tr key={`${s.year}-${s.league}-${s.team}`} style={{ background: tint(hue, 6) }}>
                      <td className="pl-4 sm:pl-6 pr-2 py-2 font-bold text-slate-300 number-font" style={{ boxShadow: `inset 4px 0 0 0 ${hue}` }}>{seasonLabel(s.year)}</td>
                      <td className="px-2 py-2 whitespace-normal w-full min-w-[170px]">
                        <span className="flex items-center gap-2 min-w-0">
                          <span className="shrink-0 w-6 h-6 flex items-center justify-center">
                            <TeamLogo teamId={s.team} league={s.league} isAHL={s.league === 'AHL'} size="tiny" />
                          </span>
                          <span className="font-bold text-white text-[11px] sm:text-[13px] leading-tight sm:whitespace-nowrap">{clubName(s)}</span>
                        </span>
                        {(s.champion || s.award) && (
                          <span className="block mt-1.5"><YearHonours season={{ titleWon: s.champion, titleLeague: s.league, league: s.league, awards: s.award ? [s.award] : [] }} /></span>
                        )}
                      </td>
                      <td className="px-2 py-2"><span className="flex justify-center"><LeagueLogo league={s.league} className="w-7 h-7" /></span></td>
                      <td className={`${cell} !text-[#8c96a8] border-l border-[rgba(255,255,255,0.06)]`}>{has ? s.w + s.l + s.otl : <Dash />}</td>
                      <td className={cell}>{has ? s.w : <Dash />}</td>
                      <td className={cell}>{has ? s.l : <Dash />}</td>
                      <td className={cell}>{has ? s.otl : <Dash />}</td>
                      <td className={`${cell} text-white font-black`}>{has ? s.w * 2 + s.otl : <Dash />}</td>
                      <td className={`${cell} font-black ${s.calledUp || s.place <= s.target ? '!text-[#22E748]' : '!text-[#ef4444]'}`}>
                        {ordinal(s.place)} of {s.size}{s.fired ? ', let go' : ''}
                      </td>
                      <td className={`${cell} pr-4 sm:pr-6 border-l border-[rgba(255,255,255,0.06)] font-black ${s.champion ? '!text-[#F59E0B]' : ''}`}>
                        {s.champion ? (s.cup || 'Champions') : s.calledUp ? 'Called up' : s.playoffs ? outIn(s) : <Dash />}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 border-[rgba(255,255,255,0.1)]">
                {totalsByLeague(h).map(t => (
                  <tr key={t.league} style={{ background: tint(leagueHue(t.league), 10) }}>
                    <td colSpan={3} className="pl-4 sm:pl-6 pr-2 py-2 text-[11px] font-bold text-slate-300" style={{ boxShadow: `inset 4px 0 0 0 ${leagueHue(t.league)}` }}>
                      <span style={{ color: leagueHue(t.league) }}>{leagueLabel(t.league)}</span> totals <span className="text-[#7f899b]">· {t.seasons} {t.seasons === 1 ? 'season' : 'seasons'}</span>
                    </td>
                    {[t.w + t.l + t.otl, t.w, t.l, t.otl, t.w * 2 + t.otl].map((v, k) => (
                      <td key={k} className={`px-2 py-2 text-right number-font font-black ${k === 4 ? 'text-white' : 'text-slate-200'} ${k === 0 ? 'border-l border-[rgba(255,255,255,0.06)]' : ''}`}>{v}</td>
                    ))}
                    <td className="px-2 py-2 text-right text-[11px] font-bold text-slate-400">{t.met} met</td>
                    <td className="pl-2 pr-4 sm:pr-6 py-2 text-right text-[11px] font-bold border-l border-[rgba(255,255,255,0.06)] text-slate-300">
                      {t.titles ? <span className="text-[#F59E0B]">{t.titles} {t.titles === 1 ? 'title' : 'titles'}</span> : `${t.playoffs} in the playoffs`}
                    </td>
                  </tr>
                ))}
              </tfoot>
            </table>
          </div>
        </Section>
      )}

      {/* The card last, after everything it sums up, as on the player's send-off. */}
      <Section title="Your Career Card" meta="Save it, or share it">
        <CareerCard card={careerCard} fileName={`${(player.name || 'coach').replace(/[^A-Za-z0-9 ]/g, '').trim().replace(/\s+/g, '-').toLowerCase()}-coaching-card`} />
      </Section>

      {/* As on the player's send-off: two buttons, side by side, full width. */}
      {past ? (
      <div className={`pt-2 pb-6 grid gap-3 ${past.onOther ? 'sm:grid-cols-2' : ''}`}>
        {past.onOther && (
          <button onClick={past.onOther} className="btn-secondary w-full py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest uppercase">
            See your playing career
          </button>
        )}
        <button onClick={past.onBack} className="btn-primary w-full py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest uppercase">
          Back to the start
        </button>
      </div>
      ) : (
      <div className={`pt-2 pb-6 grid gap-3 ${onKeepCoaching ? 'sm:grid-cols-2' : ''}`}>
        {onKeepCoaching && <button onClick={onKeepCoaching}
                className="btn-secondary w-full py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest uppercase !border-[#3F6CF5]/60 !text-[#9FB4FF] hover:!bg-[#3F6CF5]/10 shadow-[0_0_18px_rgba(63,108,245,0.18)]">
          📋 Keep coaching
        </button>}
        <button data-play onClick={onNewCareer} className="btn-primary w-full py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest uppercase">
          Start a new career
        </button>
      </div>
      )}
    </div>
  );
}
