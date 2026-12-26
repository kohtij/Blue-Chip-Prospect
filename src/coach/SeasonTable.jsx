// A coaching career in rows, for his career page and his send-off.
import { getPlayoffRounds } from '../data/teams';
import { Ledger } from '../home/Career';
import { say } from '../home/words';
import { ordinal } from '../utils/format';
import { leagueLabel } from '../utils/peers';
import { leagueHue } from '../utils/statColors';
import { sumBy } from './legacy';

const record = (s) => (s.w == null ? '' : `${s.w}-${s.l}-${s.otl}`);
const points = (s) => s.w * 2 + (s.otl || 0);
const plural = (n, one) => `${n} ${n === 1 ? one : `${one}s`}`;
// The round he went out in, by its name where the league has one.
const outIn = (s) => getPlayoffRounds(s.league)?.[s.roundsWon || 0]?.name || `Round ${(s.roundsWon || 0) + 1}`;
const howItEnded = (s) => `${s.champion ? s.cup || 'Champions' : s.calledUp ? 'Called up' : s.playoffs ? outIn(s) : 'Missed'}${s.fired ? ', let go' : ''}`;

export default function CoachSeasons({ history }) {
  return (
    <Ledger cols={[{ h: 'Record', bold: true }, { h: 'Points', gap: true, wide: true }, { h: 'Finish', gap: true, wide: true }, { h: 'Playoffs', gap: true, wide: true }]}
            rows={history.map((s, i) => {
              const finish = s.place ? `${ordinal(s.place)} of ${s.size}` : '';
              return { key: i, year: s.year, team: s.team, league: s.league, cup: s.champion, under: say([finish, howItEnded(s)].filter(Boolean).join(', ')), cells: [record(s), s.w == null ? '' : points(s), finish, howItEnded(s)] };
            })}
            totals={sumBy(history, s => s.league).map(t => ({ label: leagueLabel(t.league), n: plural(t.seasons, 'season'), hue: leagueHue(t.league), cells: [record(t), points(t).toLocaleString('en-US'), '', t.titles ? plural(t.titles, 'title') : ''] }))} />
  );
}
