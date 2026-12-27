import { Crest, Band } from '../home/kit';
import { ground } from '../home/look';
import { calm, say, titled } from '../home/words';
import { LEAGUE_CONFIG, getPlayoffRounds, getPrimaryRival } from '../data/teams';
import { getGamesPerMatchup, getWinsNeeded } from '../utils/appHelpers';
import { bracketTree, nextLine, seriesWinner, winsOf } from '../utils/bracketTree';
import { clubLook } from '../utils/clubLook';
import TrophyImage from './TrophyImage';

// THE BRACKET UNDER THE CARDS.
//
// The whole of it on the club's second colour, the West on the left and the
// East on the right where a league has them, and the final between the two. On
// a phone they're one over the other, with the final still in the middle.
// Winners stand on white and the beaten fade into the ground. His own club has
// its colour, and so does the line of its run.
//
// Every place in it is there from the first night and stays put to the last: a
// round nobody has reached holds an empty box.
const label = (t) => String(t.abbr || t.id).slice(0, 3).toUpperCase();

/** One side of it: { teams, series } a round, as bracketTree gives them. */
function Side({ rounds, flip, phone, W, league, me, look, needs, single, started, reseeds }) {
  // A short window gets shorter rows, so the whole bracket is in it.
  const short = window.innerHeight < 880;
  const rowH = phone ? 34 : rounds.length <= 2 ? 50 : short ? 31 : 37;
  const boxH = phone ? 29 : short ? 27 : 32;
  const n = rounds.length;
  const gap = phone ? 23 : 30;
  const w = Math.min(phone ? 160 : 150, (W - gap * (n - 1)) / n);
  const H = rowH * rounds[0].teams.length;
  const X = (k) => (flip ? W - w - k * (w + gap) : k * (w + gap));
  const Y = (k, i) => (i + 0.5) * rowH * 2 ** k;
  const lines = [];
  rounds.forEach(({ series }, k) => {
    if (k === n - 1 || reseeds) return;
    series.forEach((m, i) => {
      const winner = seriesWinner(m, needs(k));
      const from = flip ? X(k) : X(k) + w;
      const to = flip ? X(k + 1) + w : X(k + 1);
      const mid = (from + to) / 2;
      [0, 1].forEach(j => {
        const t = rounds[k].teams[2 * i + j];
        if (winner ? winner.id !== t?.id : true) return;
        lines.push({ key: `${k}-${i}-${j}`, d: `M${from} ${Y(k, 2 * i + j)}H${mid}V${Y(k + 1, i)}H${to}`, mine: t.id === me });
      });
    });
  });
  return (
    <div className={`relative ${phone ? 'w-full' : 'shrink-0'}`} style={{ width: phone ? undefined : W, height: H }}>
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" className="absolute inset-0 w-full h-full" fill="none" preserveAspectRatio="none">
        {lines.map(l => <path key={l.key} d={l.d} stroke={l.mine ? look.bg : 'currentColor'} strokeOpacity={l.mine ? 1 : 0.5} strokeWidth={l.mine ? 4 : 2} vectorEffect="non-scaling-stroke" />)}
      </svg>
      {rounds.map(({ teams, series }, k) => teams.map((t, i) => {
        const at = { left: `${(X(k) / W) * 100}%`, top: Y(k, i) - boxH / 2, width: `${(w / W) * 100}%`, height: boxH };
        if (!t) return <span key={`${k}-${i}`} className="absolute bg-current/10" style={at} />;
        const m = series[i >> 1];
        const winner = seriesWinner(m, needs(k));
        const out = !!winner && winner.id !== t.id;
        const mine = t.id === me;
        const wins = m && m.wins1 != null && started(k) && !single(k) && (m.team1?.id === t.id || m.team2?.id === t.id) ? winsOf(m, t.id) : null;
        return (
          <div key={`${k}-${i}`} title={t.name} className={`absolute flex items-center px-2 gap-1.5 ${flip ? 'flex-row-reverse' : ''} ${mine || out ? '' : 'bg-white text-ink'} ${out && !mine ? 'opacity-70' : ''}`} style={{ ...at, ...(mine ? ground(look) : {}) }}>
            {w > 70 && <Crest team={t.id} league={league} on={mine ? look : out ? 'dark' : 'light'} alt="" className={phone ? 'w-[22px] h-[18px]' : 'w-7 h-[22px]'} />}
            <b className={`flex-1 text-[14px] web:text-[15px] leading-none !font-extrabold ${flip ? 'text-right' : ''}`}>{label(t)}</b>
            {wins != null && <b className="text-[17px] web:text-[18px] leading-none !font-black tabular-nums">{wins}</b>}
          </div>
        );
      }))}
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
  const rival = getPrimaryRival(player.team, player.league)?.id || null;
  const needs = (r) => getWinsNeeded(lg, r);
  const over = playoffs.overallStatus !== 'playing';
  const reseeds = !!LEAGUE_CONFIG[lg]?.reseed;
  const tree = bracketTree(bracket, needs, reseeds);
  const look = clubLook(me, lg);

  // The city on its own, unless two clubs in the bracket share it.
  const field = bracket.slice(0, 2).flat().flatMap(m => [m.team1, m.team2]).filter(t => t?.city);
  const nameOf = (t) => {
    if (!t.city) return t.name || t.id;
    const shared = field.some(o => o.city === t.city && o.id !== t.id);
    return shared && !t.name.includes(t.city) ? `${t.city} ${t.name}` : t.city;
  };
  const note = nextLine(playoffs, me, rival, needs, nameOf, reseeds).map(p => p.text || p).join('');
  const props = { league: lg, me, look, needs, single: (r) => getGamesPerMatchup(lg, r) === 1, started: (k) => k <= now || over, reseeds };
  const last = bracket.length - 1;
  const sides = [tree.left, tree.right].map(s => s.slice(0, -1)).filter(s => s.length && s.some(r => r.teams.some(Boolean)));
  const final = (
    <TheFinal series={tree.final} teams={[tree.left, tree.right].map(s => s[last].teams[0])} name={titled(calm(getPlayoffRounds(lg)[last]?.name || 'The Final'))}
              league={lg} me={me} look={look} need={needs(last)} showWins={props.started(last) && !props.single(last)} />
  );

  return (
    <Band look={look.deep} as="div" role="region" aria-label="Playoff bracket" className="web:flex-1" inner="py-5 web:py-3.5">
      <div className="max-web:hidden flex items-center justify-between gap-4">
        {sides[0] && <Side rounds={sides[0]} W={470} {...props} />}
        <div className="flex-1 min-w-0 flex flex-col items-center text-center">
          {final}
          <p className="mt-2 min-h-5 text-[16px] leading-[1.25] font-semibold">{say(note)}</p>
        </div>
        {sides[1] && <Side rounds={sides[1]} W={470} flip {...props} />}
      </div>
      <div className="web:hidden flex flex-col gap-6">
        {note && <p className="head text-[18px] leading-[1.2]">{titled(note.replace(/\.$/, ''))}</p>}
        {sides[0] && <Side rounds={sides[0]} W={358} phone {...props} />}
        {final}
        {sides[1] && <Side rounds={sides[1]} W={358} phone {...props} />}
      </div>
    </Band>
  );
}
