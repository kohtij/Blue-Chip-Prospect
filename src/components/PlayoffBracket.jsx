import { Crest, Band } from '../home/kit';
import { ground } from '../home/look';
import { calm, titled } from '../home/words';
import { LEAGUE_CONFIG, getPlayoffRounds } from '../data/teams';
import { getGamesPerMatchup, getWinsNeeded } from '../utils/appHelpers';
import { bracketTree, seedMark, seriesWinner, winsOf } from '../utils/bracketTree';
import { clubLook } from '../utils/clubLook';
import TrophyImage from './TrophyImage';

// THE BRACKET UNDER THE CARDS.
//
// The whole of it on the club's second colour, the West on the left and the
// East on the right where a league has them, and the final between the two. On
// a phone they're one over the other, each running the way it does on the web,
// with the final still in the middle.
// A series is one box with a gap before the next, and an arm runs from each to
// the round after it. The beaten go grey. His own club has its colour.
//
// Every place in it is there from the first night and stays put to the last: a
// round nobody has reached holds an empty box.
const label = (t) => String(t.abbr || t.id).slice(0, 3).toUpperCase();

/** One side of it: { teams, series } a round, as bracketTree gives them. A series is one box, the two teams on top of each other. */
function Side({ rounds, flip, phone, W, league, me, look, needs, single, started, reseeds }) {
  // A short window gets shorter rows, so the whole bracket is in it.
  const short = window.innerHeight < 880, n = rounds.length;
  const row = phone ? 28 : n <= 2 ? 36 : short ? 25 : 31;
  const boxH = row * 2 + 2, step = boxH + (phone ? 14 : n <= 2 ? 22 : short ? 12 : 16);
  const gap = phone ? 16 : 26;
  const w = Math.min(phone ? 160 : 150, (W - gap * (n - 1)) / n);
  const H = step * rounds[0].series.length;
  const X = (k) => (flip ? W - w - k * (w + gap) : k * (w + gap));
  const Y = (k, i) => (i + 0.5) * step * 2 ** k;
  // How long the longest seed is, so the crests stand under one another. A phone has no room for them.
  const seeds = phone ? 0 : Math.max(...rounds[0].teams.map(t => String((t && seedMark(t.seedLabel, t.seed)) || '').length));
  // The arms are there from the first night: they say who the winner of a series meets.
  const arms = reseeds ? [] : rounds.slice(0, -1).flatMap(({ series }, k) => series.map((_, i) => {
    const from = flip ? X(k) : X(k) + w, to = flip ? X(k + 1) + w : X(k + 1);
    return `M${from} ${Y(k, i)}H${(from + to) / 2}V${Y(k + 1, i >> 1)}H${to}`;
  }));
  const team = (t, m, k) => {
    if (!t) return <span className="flex-1 bg-current/10" />;
    const winner = seriesWinner(m, needs(k)), mine = t.id === me, out = !!winner && winner.id !== t.id;
    const wins = m && m.wins1 != null && started(k) && !single(k) && (m.team1?.id === t.id || m.team2?.id === t.id) ? winsOf(m, t.id) : null;
    return (
      <div title={t.name} className={`flex-1 min-h-0 flex items-center px-2 gap-1.5 ${mine ? '' : out ? 'bg-[#B9C6D3] text-ink' : 'bg-white text-ink'}`} style={mine ? ground(look) : undefined}>
        {seeds > 0 && k === 0 && <span className="text-[14px] leading-none font-medium text-center shrink-0" style={{ width: seeds * 9 + 1 }}>{seedMark(t.seedLabel, t.seed)}</span>}
        <Crest team={t.id} league={league} on={mine ? look : 'light'} alt="" className={phone ? 'w-[22px] h-[18px]' : 'w-[26px] h-5'} />
        <b className="flex-1 text-[14px] web:text-[15px] leading-none !font-extrabold">{label(t)}</b>
        {wins != null && <b className="text-[17px] web:text-[18px] leading-none !font-black tabular-nums">{wins}</b>}
      </div>
    );
  };
  return (
    <div className={`relative ${phone ? 'w-full' : 'shrink-0'}`} style={{ width: phone ? undefined : W, height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 w-full h-full" fill="none" preserveAspectRatio="none">
        {arms.map(d => <path key={d} d={d} stroke="currentColor" strokeOpacity=".6" strokeWidth="2" vectorEffect="non-scaling-stroke" />)}
      </svg>
      {rounds.map(({ teams, series }, k) => series.map((m, i) => (
        <div key={`${k}-${i}`} className="absolute flex flex-col gap-0.5" style={{ left: `${(X(k) / W) * 100}%`, top: Y(k, i) - boxH / 2, width: `${(w / W) * 100}%`, height: boxH }}>
          {team(teams[2 * i], m, k)}{team(teams[2 * i + 1], m, k)}
        </div>
      )))}
    </div>
  );
}

/** The final, where the two sides meet: the trophy, and the finalists as they get there. */
function TheFinal({ series, teams, name, league, me, look, need, showWins }) {
  const winner = seriesWinner(series, need);
  return (
    <div role="group" aria-label={name} className="w-full flex flex-col items-center text-center">
      <TrophyImage league={league} className="h-[104px] web:h-[clamp(76px,10.5svh,130px)] max-w-[110px]" />
      <h3 className="head mt-2.5 mb-3 web:mb-2 text-[18px] web:text-[20px] leading-[1.15]">{name}</h3>
      <div className="w-full flex web:flex-col gap-2 web:gap-1.5">
        {teams.map((t, i) => {
          if (!t) return <span key={i} className="max-web:flex-1 h-[52px] web:h-9 bg-current/10" />;
          const mine = t.id === me, out = !!winner && winner.id !== t.id;
          return (
            <div key={i} title={t.name} className={`max-web:flex-1 min-w-0 h-[52px] web:h-9 px-3 flex items-center gap-2 ${i ? 'max-web:flex-row-reverse' : ''} ${mine || out ? '' : 'bg-white text-ink'} ${out && !mine ? 'opacity-70' : ''}`} style={mine ? ground(look) : undefined}>
              <Crest team={t.id} league={league} on={mine ? look : out ? 'dark' : 'light'} alt="" className="w-9 h-8 web:w-7 web:h-6" />
              <b className={`flex-1 text-[17px] web:text-[16px] leading-none !font-extrabold text-left ${i ? 'max-web:text-right' : ''}`}>{label(t)}</b>
              {showWins && series?.wins1 != null && <b className="text-[22px] web:text-[18px] leading-none !font-black tabular-nums">{winsOf(series, t.id)}</b>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function PlayoffBracket({ playoffs, player }) {
  const { bracket, activeRoundIndex: now, currentLg: lg } = playoffs;
  const me = playoffs.currentTeamId || player.team;
  const needs = (r) => getWinsNeeded(lg, r);
  const over = playoffs.overallStatus !== 'playing';
  const reseeds = !!LEAGUE_CONFIG[lg]?.reseed;
  const tree = bracketTree(bracket, needs, reseeds);
  const look = clubLook(me, lg);

  const props = { league: lg, me, look, needs, single: (r) => getGamesPerMatchup(lg, r) === 1, started: (k) => k <= now || over, reseeds };
  const last = bracket.length - 1;
  const sides = [tree.left, tree.right].map(s => s.slice(0, -1)).filter(s => s.length && s.some(r => r.teams.some(Boolean)));
  const final = (
    <TheFinal series={tree.final} teams={[tree.left, tree.right].map(s => s[last].teams[0])} name={titled(calm(getPlayoffRounds(lg)[last]?.name || 'The Final'))}
              league={lg} me={me} look={look} need={needs(last)} showWins={props.started(last) && !props.single(last)} />
  );

  return (
    <Band look={look.deep} as="div" role="region" aria-label="Playoff bracket" inner="py-5 web:py-3.5">
      <div className="max-web:hidden flex items-center justify-between gap-4">
        {sides[0] && <Side rounds={sides[0]} W={480} {...props} />}
        <div className="flex-1 min-w-0 flex flex-col items-center text-center">
          {final}
        </div>
        {sides[1] && <Side rounds={sides[1]} W={480} flip {...props} />}
      </div>
      <div className="web:hidden flex flex-col gap-6">
        {sides[0] && <Side rounds={sides[0]} W={358} phone {...props} />}
        {final}
        {sides[1] && <Side rounds={sides[1]} W={358} phone flip {...props} />}
      </div>
    </Band>
  );
}
