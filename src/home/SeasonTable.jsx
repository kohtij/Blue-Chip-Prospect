// A player's career in rows: Season by Season, and his tournaments under it.
import { MEDAL_IMAGES, getPlayoffTrophyImage } from '../data/awards';
import { getPlayoffTitles } from '../utils/appHelpers';
import { gaa2, shortAward, sv3 } from '../utils/careerPage';
import { leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { Letter } from './Bits';
import { Ledger, Won } from './Career';
import { Flag } from './kit';
import { say } from './words';

const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
const COLS = (goalie) => (goalie
  ? [{ h: 'GP' }, { h: 'Record' }, { h: 'SV%', bold: true }, { h: 'GAA' }, { h: 'SO' }, { h: 'GP', gap: true }, { h: 'SV%', bold: true }, { h: 'GAA' }, { h: 'SO' }]
  : [{ h: 'GP' }, { h: 'G' }, { h: 'A' }, { h: 'PTS', bold: true }, { h: 'PIM' }, { h: 'GP', gap: true }, { h: 'G' }, { h: 'A' }, { h: 'PTS', bold: true }]);

/** What a year won, by name, with an All-Star nod as a star. */
function won(r) {
  const out = [];
  if (r.titleWon) { const lg = r.titleLeague || r.league; out.push({ img: getPlayoffTrophyImage(lg), name: getPlayoffTitles(lg).cupName }); }
  let star = false;
  (r.awards || []).forEach(aw => {
    if (/all-star/i.test(aw)) { star = true; return; }
    const { text, img } = shortAward(aw, false);
    const metal = text.match(/gold|silver|bronze/i)?.[0].toLowerCase();
    if (!out.some(o => o.name === text)) out.push({ name: text, img: img || (metal && MEDAL_IMAGES[metal]) });
  });
  if (star) out.push({ star: true, name: 'All-Star' });
  return out;
}

export default function SeasonTable({ career: c }) {
  const g = c.isGoalie;
  const po = (n, cells) => (n > 0 ? cells : cells.map(() => ''));
  if (!c.clubRows.length) return null;
  return (
    <Ledger hint="Swipe for the playoffs and awards." last="Awards" cols={COLS(g)} groups={[{ h: 'Regular Season', span: 5 }, { h: 'Playoffs', span: 4 }]}
            rows={c.clubRows.map((r, i) => ({
              key: `${r.year}-${r.team}-${i}`, year: r.year, team: r.team, league: r.league, cup: !!r.titleWon, letter: r.isCaptain ? 'C' : r.isAlternate ? 'A' : null,
              cells: [...(g ? [r.games || 0, `${r.wins}-${r.losses}-${r.otl}`, sv3(r.saves, r.shots), gaa2(r.saves, r.shots, r.games), r.shutouts] : [r.games || 0, r.goals, r.assists, r.goals + r.assists, r.pim]),
                ...po(r.playoffGames, g ? [r.playoffGames, sv3(r.playoffSaves, r.playoffShots), gaa2(r.playoffSaves, r.playoffShots, r.playoffGames), r.playoffShutouts] : [r.playoffGames, r.playoffGoals, r.playoffAssists, r.playoffGoals + r.playoffAssists])],
              extra: won(r).map(w => <Won key={w.name} {...w} />)
            }))}
            totals={c.leagueTotals.filter(t => t.games > 0).map(t => ({
              label: leagueLabel(t.league), n: plural(t.seasons.size, 'season'), hue: leagueHue(t.league),
              cells: [...(g ? [t.games, `${t.wins}-${t.losses}-${t.otl}`, sv3(t.saves, t.shots), gaa2(t.saves, t.shots, t.games), t.shutouts] : [t.games, t.goals, t.assists, t.goals + t.assists, t.pim]),
                ...po(t.poGames, g ? [t.poGames, sv3(t.poSaves, t.poShots), gaa2(t.poSaves, t.poShots, t.poGames), t.poShutouts] : [t.poGames, t.poGoals, t.poAssists, t.poGoals + t.poAssists])]
            }))} />
  );
}

const KIND = { wjc: ['World Juniors', '#4A4FC4'], worlds: ['World Championship', '#93309F'], olympics: ['Winter Olympics', '#0B6E85'], other: ['International', '#5A6673'] };

/** For his country: a row a tournament in its own colour, and a total for each kind. */
export function CountryTable({ career: c, look, flag, country }) {
  const g = c.isGoalie;
  if (!c.intlRows.length) return null;
  const line = (t) => (g ? [t.games, sv3(t.saves, t.shots), gaa2(t.saves, t.shots, t.games), t.shutouts] : [t.games, t.goals, t.assists, t.goals + t.assists]);
  const sums = {};
  c.intlRows.forEach(t => {
    const s = sums[t.kind] ||= { n: 0, games: 0, goals: 0, assists: 0, saves: 0, shots: 0, shutouts: 0 };
    s.n += 1; ['games', 'goals', 'assists', 'saves', 'shots', 'shutouts'].forEach(k => { s[k] += t[k] || 0; });
  });
  const heads = g ? ['GP', 'SV%', 'GAA', 'SO'] : ['GP', 'G', 'A', 'PTS'];
  const seen = {};
  const td = (v, i, all) => <td key={i} className={`text-right tabular-nums pl-2.5 web:pl-3 web:w-12 ${i === heads.length - 1 || all ? 'font-extrabold' : 'font-medium'}`}>{v}</td>;
  return (
    <section className="bleed" style={{ '--ground': look.bg, background: look.bg, color: look.fg }}>
      <div className="max-w-[1280px] mx-auto px-4 py-6 web:px-10 web:pt-11 web:pb-12">
        <div className="flex items-center gap-3 web:gap-3.5">{flag && <Flag src={flag} className="w-[42px] h-[30px] web:w-[76px] web:h-[55px]" />}<h2 className="wide text-[26px] web:text-[44px] leading-[.98]">{say(`For ${country}`)}</h2></div>
        <table className="mt-4 w-full border-collapse text-left text-[15px] web:text-[18px]">
          <thead className="text-[14px]"><tr className="h-7"><th className="pl-3 web:pl-4">Tournament</th>{heads.map(h => <th key={h} className="text-right pl-2.5 web:pl-3">{h}</th>)}<th className="max-web:hidden pl-9">Medal</th><th className="web:hidden w-[42px]"><span className="sr-only">Medal</span></th></tr></thead>
          <tbody className="text-ink">
            {c.intlRows.map((t, i) => {
              const hue = KIND[t.kind][1], medal = (t.awards.join(' ').match(/gold|silver|bronze/i) || [])[0]?.toLowerCase(), odd = (seen[t.kind] = (seen[t.kind] || 0) + 1) % 2;
              return (
                <tr key={i} className="min-h-10 h-11 web:h-[50px]" style={{ background: `color-mix(in srgb, ${hue} ${odd ? 15 : 25}%, #fff)` }}>
                  <th scope="row" className="pl-3 web:pl-4 py-1 leading-[1.2] font-bold"><span className="flex items-center gap-2"><span>{t.name}{t.division && t.division !== 'Top Division' && <span className="block text-[14px] font-medium">{t.division}</span>}</span>{(t.isCaptain || t.isAlternate) && <Letter letter={t.isCaptain ? 'C' : 'A'} look={look} />}</span></th>
                  {(t.known ? line(t) : heads.map(() => '')).map((v, k) => td(v, k))}
                  <td className="max-web:hidden w-[518px] pl-9">{medal ? <span className="flex items-center gap-2 font-extrabold"><img src={MEDAL_IMAGES[medal]} alt="" className="w-7 h-7 object-contain" />{medal[0].toUpperCase() + medal.slice(1)}</span> : t.awards.length > 0 && shortAward(t.awards[0], true).text}</td><td className="web:hidden pl-2 pr-2.5">{medal && <img src={MEDAL_IMAGES[medal]} alt={`${medal[0].toUpperCase() + medal.slice(1)} medal`} className="w-6 h-7 max-w-none object-contain" />}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            {Object.entries(sums).map(([k, s]) => (
              <tr key={k} className="h-10 web:h-[42px] text-white" style={{ background: KIND[k][1], borderTop: `3px solid ${look.bg}` }}>
                <th scope="row" className="pl-3 web:pl-4 font-extrabold text-[15px] web:text-[16px]">{KIND[k][0]}<span className="max-web:hidden">, {plural(s.n, 'tournament')}</span></th>{line(s).map((v, i) => td(v, i, true))}<td className="max-web:hidden" /><td className="web:hidden" />
              </tr>
            ))}
          </tfoot>
        </table>
      </div>
    </section>
  );
}
