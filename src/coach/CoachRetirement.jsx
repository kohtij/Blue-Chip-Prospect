import TeamLogo from '../components/TeamLogo';
import { getTeamData, nationalities, teamAccent } from '../data/teams';
import { Honour, Section } from '../screens/RetirementScreen';
import { getFullTeamName } from '../utils/appHelpers';
import { computeCareerScore } from '../utils/careerScore';
import { formatMoney, ordinal, withTeamArticle } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { coachingRecords, coachingSummary, coachingTier, trophyCase } from './legacy';

// THE END OF A COACHING CAREER, ON ONE PAGE.
//
// Built the way the player's retirement screen is, from its own Section and
// Honour pieces: the send-off lit in the colours of the club he coached
// longest, both careers side by side, the trophy case, his records, and the
// season-by-season table.

const seasonLabel = (y) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;

// The NHL marks every coach is measured against: Scotty Bowman's.
const BOWMAN = { games: 2141, wins: 1244, cups: 9 };

const SEND_OFF = {
  'Coaching Legend': 'Few coaches anywhere have won more.',
  'Hall of Famer': "The Hall of Fame will call. It's only a matter of when.",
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

export default function CoachRetirement({ player, coach, onNewCareer, onKeepCoaching }) {
  const h = coach.history || [];
  const sum = coachingSummary(coach);
  const tier = coachingTier(coach);
  const records = coachingRecords(coach);
  const trophies = trophyCase(coach);
  const playing = computeCareerScore(player);
  const nhl = player.stats?.nhl || {};
  const natObj = (nationalities || []).find(n => n.id === player.nat);

  // The club he coached longest, whose colours light the page.
  const spells = {};
  for (const s of h) spells[`${s.league}:${s.team}`] = (spells[`${s.league}:${s.team}`] || 0) + 1;
  const [homeKey, homeSeasons] = Object.entries(spells).sort((a, b) => b[1] - a[1])[0] || [];
  const [homeLeague, homeTeam] = homeKey ? homeKey.split(':') : [coach.job?.league, coach.job?.team];
  // As on the player's send-off: the club's own colour for the banner, and its
  // accent where the base colour is too dark to light anything.
  const homeData = homeTeam ? getTeamData(homeTeam, homeLeague) : null;
  const tone = homeData ? teamAccent(homeData) : '#3b82f6';
  const banner = /^#[0-9a-f]{6}$/i.test(homeData?.bg || '') ? homeData.bg : tone;
  const games = sum.w + sum.l + sum.otl;
  const span = h.length ? `${h[0].year}-${h.at(-1).year + 1}` : null;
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
                              linear-gradient(180deg, color-mix(in srgb, ${banner} 32%, #060908) 0%, #060908 100%)`
               }}>
        <div className="absolute inset-x-0 top-0 h-[6px]" style={{ background: `linear-gradient(90deg, ${tone}, color-mix(in srgb, ${tone} 30%, transparent))` }} />
        <div className="relative isolate px-4 sm:px-8 pt-7 sm:pt-9 pb-5 sm:pb-7">
          {homeTeam && (
            <div aria-hidden="true" className="absolute -z-10 right-[-70px] sm:right-[-2%] top-1/2 -translate-y-1/2 w-[300px] h-[300px] sm:w-[420px] sm:h-[420px] opacity-[0.14] pointer-events-none select-none">
              <TeamLogo teamId={homeTeam} league={homeLeague} isAHL={homeLeague === 'AHL'} size="backdrop" className="w-full h-full" />
            </div>
          )}
          <p className="text-[11px] sm:text-sm font-black" style={{ color: tier.hex }}>{tier.name}</p>
          <h1 className="mt-1 text-[2.1rem] sm:text-6xl font-black sports-font uppercase leading-[0.92] text-white break-words tracking-tight">{player.name}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] sm:text-sm font-bold text-slate-300">
            <span>Head coach</span>
            {natObj && <><span className="text-slate-600">/</span>{natObj.img && <img src={natObj.img} alt="" className="w-4 h-3 object-cover rounded-[2px]" />}<span>{natObj.name}</span></>}
          </p>
          <p className="mt-0.5 text-[12px] sm:text-sm font-bold text-slate-400">
            Retired at {player.age}, after {sum.seasons} {sum.seasons === 1 ? 'season' : 'seasons'} behind the bench{span ? `, ${span}` : ''}
          </p>
          {homeTeam && (
            <p className="mt-1 text-[12px] sm:text-sm font-black text-white">
              {homeSeasons} {homeSeasons === 1 ? 'season' : 'seasons'} with {withTeamArticle(getFullTeamName(homeTeam, homeLeague), homeLeague)}
            </p>
          )}
          <p className="mt-4 text-[15px] sm:text-xl font-bold text-white leading-snug max-w-lg">{SEND_OFF[tier.name]}</p>
        </div>
        <div className="relative grid grid-cols-2 sm:grid-cols-4 bg-black/30">
          {[
            { label: 'Coach OVR at the end', value: coach.ovr, color: tier.hex },
            { label: sum.titles === 1 ? 'Championship' : 'Championships', value: sum.titles, color: sum.titles ? '#F59E0B' : '#64748b' },
            { label: sum.awards === 1 ? 'Coach of the year' : 'Coach of the year awards', value: sum.awards, color: sum.awards ? '#ffffff' : '#64748b' },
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

      {/* EVERY SEASON AT A GLANCE: gold for a title, green for the target
          met, red for a miss, as the season table colours them. */}
      {h.length > 1 && (
        <div className="flex gap-1 w-full" aria-label="Every season, in order">
          {h.map(x => (
            <span key={x.year} title={`${seasonLabel(x.year)}: ${clubName(x)}, ${x.champion ? 'champions' : `${ordinal(x.place)} of ${x.size}`}`}
                  className={`h-3 flex-1 rounded-sm ${x.champion ? 'bg-[#F59E0B]' : x.place <= x.target ? 'bg-[#22E748]/70' : 'bg-[#ef4444]/60'}`} />
          ))}
        </div>
      )}

      {/* THE BENCHES HE HELD: each club on its own card, crest faint behind
          it, longest spell first. */}
      {benches.length > 0 && (
        <Section title="Behind These Benches" meta={`${benches.length} ${benches.length === 1 ? 'club' : 'clubs'}`}>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
            {benches.map(b => (
              <div key={b.key} className={`relative overflow-hidden rounded-xl border p-3 min-h-[96px] flex flex-col justify-end ${b.titles ? 'border-[#F59E0B]/60 bg-[#F59E0B]/[0.06]' : 'border-white/10 bg-[#101410]'}`}>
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

      {/* BOTH CAREERS. */}
      <Section title="Two Careers">
        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-[#0a0d0a] p-3 sm:p-4">
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">🏒 As a Player</p>
            <p className="mt-1 text-lg font-black text-white">{playing.tier}</p>
            <Row label="Seasons" value={player.stats?.seasonsPlayed || 0} />
            <Row label="NHL games" value={nhl.games || 0} />
            <Row label={player.pos === 'G' ? 'NHL wins' : 'NHL points'} value={player.pos === 'G' ? (nhl.wins || 0) : (nhl.goals || 0) + (nhl.assists || 0)} />
          </div>
          <div className="rounded-xl border p-3 sm:p-4" style={{ borderColor: `color-mix(in srgb, ${tier.hex} 45%, transparent)`, background: `linear-gradient(180deg, color-mix(in srgb, ${tier.hex} 10%, #0a0d0a), #0a0d0a)` }}>
            <p className="text-[11px] font-black uppercase tracking-widest text-slate-500">📋 As a Coach</p>
            <p className="mt-1 text-lg font-black" style={{ color: tier.hex }}>{tier.name}</p>
            <Row label="Seasons" value={sum.seasons} />
            <Row label="Record" value={`${sum.w}-${sum.l}-${sum.otl}`} />
            <Row label="Points %" value={games ? (((2 * sum.w + sum.otl) / (2 * games)) * 100).toFixed(1) : '--'} />
          </div>
        </div>
        <p className="mt-3 text-[12px] font-bold text-slate-400">Earned across both careers: <span className="text-white">{formatMoney(player.stats?.earnings || 0)}</span></p>
      </Section>

      {/* THE TROPHY CASE. */}
      <Section title="Trophy Case" meta={trophies.length ? null : 'Empty'}>
        {trophies.length ? (
          <div className="grid sm:grid-cols-2 gap-2">
            {trophies.map(t => <Honour key={t.name} name={t.name} kind={t.kind} league={t.league} years={t.years.map(seasonLabel)} count={t.years.length} />)}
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
        <Section title="Season by Season" meta={`${h.length} ${h.length === 1 ? 'season' : 'seasons'}`}>
          <div className="overflow-x-auto -mx-4 sm:-mx-6">
            <table className="w-full text-[12px] sm:text-sm">
              <thead>
                <tr className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                  <th className="text-left pl-4 sm:pl-6 pr-3 py-2">Season</th>
                  <th className="text-left">Club</th>
                  <th className="text-right">W-L-OTL</th>
                  <th className="text-right pr-4 sm:pr-6">Finish</th>
                </tr>
              </thead>
              <tbody>
                {h.map(s => (
                  <tr key={s.year} className={s.champion ? 'bg-[#F59E0B]/[0.08]' : 'odd:bg-white/[0.02]'}>
                    <td className="pl-4 sm:pl-6 pr-3 py-2 number-font text-slate-400 whitespace-nowrap align-top">{seasonLabel(s.year)}</td>
                    <td className="py-2">
                      <span className="flex items-center gap-2 font-bold text-white break-words">
                        <TeamLogo teamId={s.team} league={s.league} isAHL={s.league === 'AHL'} size="tiny" />{clubName(s)}
                      </span>
                      <span className="block text-[10px] font-black" style={{ color: leagueHue(s.league) }}>{leagueLabel(s.league)}</span>
                    </td>
                    <td className="text-right pl-2 number-font text-slate-300 whitespace-nowrap">{s.w ?? '-'}-{s.l ?? '-'}-{s.otl ?? '-'}</td>
                    <td className={`text-right pr-4 sm:pr-6 font-black ${s.champion ? 'text-[#F59E0B]' : s.place <= s.target ? 'text-[#22E748]' : 'text-[#ef4444]'}`}>
                      {s.champion ? (s.cup || 'Champions') : `${ordinal(s.place)} of ${s.size}`}{s.fired ? ', let go' : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}

      <div className="flex flex-wrap gap-3 pt-2 pb-6">
        <button data-play onClick={onNewCareer} className="btn-primary px-6 py-4 rounded-xl text-lg cursor-pointer sports-font tracking-widest uppercase">Start a New Career</button>
        <button onClick={onKeepCoaching} className="btn-secondary px-5 py-2.5 rounded-lg text-sm cursor-pointer self-center">Keep Coaching</button>
      </div>
    </div>
  );
}
