import ChampionBanner from '../components/ChampionBanner';
import { useState } from 'react';
import { classWord } from '../utils/peers';
import { lineFor, roomFor } from '../utils/roster';
import { useAppContext } from '../AppContext';
import { championsOf, getFullTeamName, getPlayoffTitles } from '../utils/appHelpers';
import { amateurLeagues, getOpponentPool, getPlayoffRounds, getPrimaryRival, LEAGUE_CONFIG, ncaaTeams } from '../data/teams';
import { splitPerk } from '../data/offerPerks';
import { capFanStatus, formatMoney, ordinal, summariseStints } from '../utils/gameHelpers';
import { playoffDrought } from '../utils/leagueYear';
import { formatLeagueName, leagueWithArticle, withTeamArticle } from '../utils/gameHelpers';
import { isDefence } from '../utils/production';
import { recordLine } from '../utils/records';
import LeagueLogo from '../components/LeagueLogo';
import TrophyImage from '../components/TrophyImage';
import TeamLogo from '../components/TeamLogo';
import { awardsFor } from '../data/leagueAwards';
import { TITLE_MD } from '../utils/ui';
import AdSlot from '../components/AdSlot';
import { FIRST_SEASON, seasonYear } from '../utils/season';

// Which club a league's best man plays for, or that he's from the same draft class.
const whose = (m, league) => (m.classmate ? ', from your draft class,' : m.team ? ` of ${withTeamArticle(getFullTeamName(m.team, league), league)}` : '');

// Leagues that don't count toward a player's pro season number.
const AMATEUR_LEAGUES = amateurLeagues;

// Minutes as a clock, which is how ice time is read everywhere in hockey.
const clock = (mins) => {
  const v = mins || 0;
  return `${Math.floor(v)}:${Math.round((v % 1) * 60).toString().padStart(2, '0')}`;
};

// One line of the season recap.
//
// Every row is drawn the same way: one heading style, one left border. Text is
// text and pills are their own row underneath, so they line up instead of
// sitting halfway up a wrapped paragraph.
function RecapRow({ accent, label, tint = false, children }) {
  return (
    <li
      className={`border-l-4 pl-4 pr-3 py-2.5 rounded-r-lg ${tint ? 'bg-white/[0.03]' : ''}`}
      style={{ borderLeftColor: accent }}
    >
      {label && (
        <strong
          className="block text-[10px] font-black tracking-widest uppercase mb-1.5 leading-none"
          style={{ color: accent }}
        >
          {label}
        </strong>
      )}
      {children}
    </li>
  );
}

// Everything a single event paid out, on one wrapping row of its own.
function PillRow({ effect, perks, flaws, isGoalie }) {
  const base = 'text-[10px] sm:text-xs px-2 py-1 rounded font-black tracking-widest uppercase border leading-none whitespace-nowrap';
  const tone = {
    stat:  'text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30',
    fans:  'text-[#3b82f6] bg-[#3b82f6]/10 border-[#3b82f6]/30',
    money: 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30',
    bad:   'text-[#ef4444] bg-[#ef4444]/10 border-[#ef4444]/30'
  };
  const rows = [
    ['ovr',         'OVR',                'stat'],
    ['fanStatus',   'FANS',               'fans'],
    ['money',       null,                 'money'],
    ['shooting',    isGoalie ? 'REF' : 'SHT', 'stat'],
    ['skating',     isGoalie ? 'POS' : 'SKT', 'stat'],
    ['physicality', isGoalie ? 'AGI' : 'PHY', 'stat'],
    ['hockeyIQ',    'IQ',                 'stat'],
    ['stamina',     'STM',                'stat']
  ];

  const statPills = rows.map(([key, label, kind]) => {
    const raw = effect?.[key];
    const v = Number(raw);
    if (raw === undefined || raw === null || !Number.isFinite(v) || v === 0) return null;
    return (
      <span key={key} className={`${base} ${v > 0 ? tone[kind] : tone.bad}`}>
        {key === 'money'
          ? `${v > 0 ? '+' : '-'}${formatMoney(Math.abs(v))}`
          : `${v > 0 ? '+' : ''}${v} ${label}`}
      </span>
    );
  }).filter(Boolean);

  // Perks arrive in two shapes across the codebase: the older { text } and the
  // current { name, effect }. The recap only ever read `text`, so every modern
  // perk rendered as an empty pill.
  const chip = (pk, idx, isFlaw) => {
    const { name, effect: eff } = splitPerk(pk);
    if (!name) return null;
    const colour = isFlaw ? tone.bad : (pk?.color || tone.stat);
    return (
      <span key={`${isFlaw ? 'f' : 'p'}-${idx}`} className={`${base} ${colour}`}>
        {name}{eff ? ` ${eff}` : ''}
      </span>
    );
  };

  // Standing with the coach, the room and the press. Most of the summer's
  // introductions (the new coach, a star walking in) move only these, and the
  // recap never showed them, so those choices looked like they did nothing.
  const relPills = [['coach', 'COACH'], ['teammates', 'ROOM'], ['media', 'MEDIA']].map(([key, label]) => {
    const v = Number(effect?.rel?.[key]);
    if (!Number.isFinite(v) || v === 0) return null;
    return (
      <span key={`rel-${key}`} className={`${base} ${v > 0 ? 'text-[#c084fc] bg-[#c084fc]/10 border-[#c084fc]/30' : tone.bad}`}>
        {`${v > 0 ? '+' : ''}${v} ${label}`}
      </span>
    );
  }).filter(Boolean);
  statPills.push(...relPills);

  const perkPills = [
    ...(perks || []).map((pk, i) => chip(pk, i, false)),
    ...(flaws || []).map((fl, i) => chip(fl, i, true))
  ].filter(Boolean);

  if (statPills.length === 0 && perkPills.length === 0) return null;
  return <div className="flex flex-wrap items-center gap-1.5 mt-2.5">{statPills}{perkPills}</div>;
}

// WHY HE WON IT.
//
// The recap listed trophy names and nothing else, which is fine for a scoring
// title and no help at all for the Lady Byng: it's decided on penalty
// minutes, and nowhere in the game showed his. Each award is matched back to
// the rule that hands it out (see _computeAwards in gameHelpers) and given the
// numbers that won it.
function awardReason(award, r, player, leagues) {
  const kinds = leagues.map(lg => awardsFor(lg)).filter(Boolean);
  const key = kinds.map(t => Object.keys(t).find(k => t[k] === award)).find(Boolean);
  const gp = r.games || 0;
  const pts = (r.g || 0) + (r.a || 0);
  const sv = r.shots ? (r.saves / r.shots).toFixed(3).replace('0.', '.') : null;
  const pm = `${(r.pm || 0) > 0 ? '+' : ''}${r.pm || 0}`;
  const fo = r.fot > 0 ? `${((r.fow / r.fot) * 100).toFixed(1)}% on draws` : null;
  switch (key) {
    case 'scoring': return `${pts} points, the most in the league.`;
    case 'goals': return `${r.g || 0} goals, the most in the league.`;
    case 'mvp': return player.pos === 'G'
      ? `Voted the player most valuable to your team by the league's writers: a ${sv} save percentage over ${gp} games${r.standings ? ` for a club that finished ${ordinal(r.standings)}` : ''}.`
      : `Voted the player most valuable to your team by the league's writers: ${pts} points in ${gp} games${r.standings ? ` for a club that finished ${ordinal(r.standings)}` : ''}.`;
    case 'dman': return `${pts} points, ${r.blk || 0} blocked shots and ${pm} at ${clock(r.avgToi)} a night: the best all-round year by a defenceman.`;
    case 'goalie': return `A ${sv} save percentage over ${gp} games, the best among the league's starters.`;
    case 'rookie': return player.pos === 'G' ? `A ${sv} save percentage in your first season.` : `${pts} points in ${gp} games in your first season.`;
    case 'players': return player.pos === 'G'
      ? `Voted by the players. A ${sv} save percentage over ${gp} games, and the room thinks the world of you.`
      : `Voted by the players. ${pts} points, and the room thinks the world of you.`;
    case 'defensiveFwd': return [`${pm}`, `${r.blk || 0} blocked shots`, fo, r.ozPct != null ? `${100 - r.ozPct}% of your shifts started in your own end` : null].filter(Boolean).join(', ') + ', and you still put up ' + pts + ' points.';
    case 'sportsman': return `${pts} points with only ${r.pim || 0} penalty minutes in ${gp} games.`;
    case 'teamGoalie': return `Your club allowed the fewest goals in the league, and you stopped ${sv} of what came at you.`;
    case 'perseverance': return 'A full season and a good one, a year after an injury ended the last one early.';
    case 'community': return 'For the charity nights and hospital visits, and the city noticed.';
    case 'leadership': return `Captain of a side that finished #${r.standings || '-'}, with the room behind you.`;
    case 'regular': return `Your club finished first in the league.`;
    default: return null;
  }
}

export default function RecapScreen() {
  const { advanceToOffseason, isJunior, player, playoffs, seasonEvents, seasonRecap, setActiveEvent, setPlayer, setScreen, unlockAchievement } = useAppContext();
  // "draft class" once he's been drafted with his year, "draft year" before.
  const cw = classWord(player);
  const [showAllMoments, setShowAllMoments] = useState(false);
  
  return (() => {
          // The league the title was won in is the one the playoffs were played
          // in. The player's own league can have moved since: a call-up at
          // the end of the year turned a Calder Cup into a Stanley Cup here.
          const titleLg = (seasonRecap?.titleWon === 1 && playoffs?.currentLg) || player.league;
          const titles = getPlayoffTitles(titleLg);


          let narrative;
          let narrativeTitle;

          const madePlayoffsForNarrative = seasonRecap?.madePlayoffs || false;
          // The NCAA tournament is picked, not reached by a place in a table,
          // so the recap says how he got in or why he didn't.
          const ncaa = player.league === 'NCAA' ? seasonRecap?.ncaa : null;
          const ncaaChamp = ncaa?.confChampion ? withTeamArticle(getFullTeamName(ncaa.confChampion, 'NCAA'), 'NCAA', true) : null;
          const ncaaInLine = !ncaa?.in ? null
            : ncaa.bid === 'auto'
              ? `🎟️ Won the ${ncaa.conf} tournament and its automatic bid to the NCAA tournament.`
              : `🎟️ Made the NCAA tournament as an at-large team, ${ordinal(ncaa.npiRank)} in the NCAA Power Index.`;
          const ncaaMissLine = !ncaa || ncaa.in ? null
            : `⛳ Missed the NCAA tournament. ${ncaa.conf === 'Independent'
                ? 'As an independent there was no conference tournament to win'
                : `${ncaaChamp || 'Another team'} won the ${ncaa.conf} tournament`}, and at ${ordinal(ncaa.npiRank)} in the NCAA Power Index you were outside the at-large places${ncaa.lastAtLargeRank ? ` (the last one went to the team ${ordinal(ncaa.lastAtLargeRank)})` : ''}.`;
          const pw = seasonRecap?.playoffWins || 0;
          const hasHardware = seasonRecap?.awards && seasonRecap.awards.length > 0;
          // The wins a title takes, read off the bracket the playoffs were
          // simulated from, since rounds and series lengths differ by league.
          // The league the playoffs were played in, which a move since can
          // have taken him out of.
          const poLg = (seasonRecap?.madePlayoffs && playoffs?.currentLg) || player.league;
          const maxWins = (getPlayoffRounds(poLg) || [])
            .reduce((sum, r) => sum + Math.ceil((r.gamesPerMatchup || 7) / 2), 0) || 16;
          const standings = seasonRecap?.standings || 16;
          // "A great regular season" and "squeaked in" were the top four and
          // thirteenth or lower, which is the NHL's sixteen. In an eight-team
          // playoff nobody could squeak in at all. A quarter of the field each.
          const spots = LEAGUE_CONFIG[poLg]?.playoffSpots || 16;
          const band = Math.max(2, Math.round(spots / 4));
          const topSeed = standings <= band;
          const lastIn = standings > spots - band;

          // Was `seasonsPlayed - 2`, which assumed every player spends exactly two
          // years as an amateur. Four NCAA years opened the pro career at "PRO
          // SEASON 2", and a two-year junior path opened it at "PRO SEASON 0".
          // Counting the history instead works for any route to the pros.
          const proSeasonNumber = Math.max(
            1,
            (player.seasonHistory || []).filter(s => s.league && !AMATEUR_LEAGUES.includes(s.league)).length
          );

          const rivalObj = getPrimaryRival ? getPrimaryRival(player.team, player.league) : null;
          const rivalName = rivalObj ? (rivalObj.name || rivalObj.id) : null;
          const rivalWonTitle = rivalObj && seasonRecap?.leagueChampion?.id === rivalObj.id;

          // How many championships this makes in a row, counting back through
          // the seasons immediately before this one. A repeat is the rarest
          // thing in the sport and it gets told as one.
          //
          // A repeat means the same club winning the same trophy again. A
          // Calder Cup one year and a Stanley Cup the next is not back-to-
          // back.
          const streak = (() => {
            const hist = player.seasonHistory || [];
            // The season being recapped may already be written; skip it once.
            const thisYear = Math.max(FIRST_SEASON, seasonYear(player) - 1);
            const written = hist.length > 0 && hist[hist.length - 1].year === thisYear;
            const now = written ? hist[hist.length - 1] : { league: player.league, team: player.team };
            let n = 1;
            for (let i = hist.length - (written ? 2 : 1); i >= 0; i--) {
              const s = hist[i];
              if (s.titleWon && s.league === now.league && s.team === now.team) n += 1; else break;
            }
            return n;
          })();

          if (seasonRecap?.titleWon === 1 && streak >= 2) {
             const cupName = titleLg === 'NHL' ? 'the Stanley Cup' : `the ${titles?.cupName || 'championship'}`;
             if (streak === 2) {
                 narrativeTitle = 'BACK-TO-BACK CHAMPIONS';
                 narrative = `Twice. Winning ${cupName} once can be a good year and a hot goaltender; winning it again is the challenge nobody manages. This team doesn't have to argue about it any more.`;
             } else if (streak === 3) {
                 narrativeTitle = 'THREE IN A ROW';
                 narrative = `Three straight. There are franchises decades old that have never won a Cup even once, and you have done it three years running. People have started using the word dynasty without smirking.`;
             } else {
                 narrativeTitle = `${streak} STRAIGHT`;
                 narrative = `${streak} in a row. Whatever the rest of the league is building, it's being built to beat you, and it isn't working. Nobody argues about the word dynasty any more.`;
             }
          } else if (seasonRecap?.titleWon === 1) {
             if (titleLg === 'NHL') {
                 narrativeTitle = 'STANLEY CUP CHAMPIONS';
                 narrative = player.isCaptain
                   ? 'Your name goes on the Stanley Cup. You wore the C, so you were the first one to lift it.'
                   : 'Your name goes on the Stanley Cup. It came down the line from the captain, and then it was in your hands.';
             } else if (isJunior) {
                 if (seasonRecap?.memCupStatus === 'won') {
                     narrativeTitle = 'MEMORIAL CUP CHAMPIONS';
                     narrative = `You won ${leagueWithArticle(player.league)} and then the Memorial Cup. Nobody in junior hockey was better this year.`;
            } else if (seasonRecap?.memCupStatus === 'lost') {
                         narrativeTitle = `${formatLeagueName(player.league)} CHAMPIONS`;
                         narrative = `You won the ${titles?.cupName || 'Championship'} and took your team to the Memorial Cup. You came up just short there, and nobody can take the league title off you.`;
                     } else {
                         narrativeTitle = `${formatLeagueName(player.league)} CHAMPIONS`;
                         narrative = `You won the ${titles?.cupName || 'championship'}, and the whole town turned out to see it.`;
                     }
                 } else {
                     narrativeTitle = titles?.cupName ? championsOf(titles.cupName).toUpperCase() : 'CHAMPIONS';
                     narrative = `You won the ${titles?.cupName || 'championship'}, and you skated it around the ice in front of a full building.`;
                 }
          } else if (madePlayoffsForNarrative) {
              if (pw === maxWins - 1) {
                  narrativeTitle = 'GAME 7 HEARTBREAK';
                  narrative = 'One win from the title. Nobody said a word on the bus home.';
              } else if (pw >= maxWins / 2) {
                  narrativeTitle = 'DEEP PLAYOFF RUN';
                  narrative = 'You ran out of gas at the end.';
              } else if (pw === 0 && seasonRecap?.eliminatedInOneGame) {
                  narrativeTitle = 'ONE AND DONE';
                  narrative = topSeed
                    ? 'One game, after the regular season you had. The papers haven\'t been kind.'
                    : 'One game, and the season was over. You were outmatched from puck drop.';
              } else if (pw === 0) {
                  narrativeTitle = 'SWEPT';
                  narrative = topSeed 
                    ? 'Swept, after the regular season you had. The papers haven\'t been kind.' 
                    : 'Swept out of the first round. You were outmatched from puck drop.';
              } else {
                  narrativeTitle = 'PLAYOFF EXIT';
                  if (topSeed) {
                      narrative = 'A great regular season, and then an early exit nobody saw coming.';
                  } else if (lastIn) {
                      narrative = 'You squeaked into the playoffs, and the run ended early.';
                  } else {
                      narrative = 'A solid regular season, and an early exit.';
                  }
              }
              
              if (rivalWonTitle) {
                  narrative += ` And your arch-rivals, ${withTeamArticle(rivalName, player.league)}, lifted the trophy.`;
              } else if (hasHardware && pw > 0 && pw < maxWins - 1) {
                  narrative += " You were brilliant, and it wasn't enough.";
              }
          } else {
              narrativeTitle = 'MISSED THE DANCE';
              narrative = 'A disappointing year, and there\'s work to do in the summer.';
              if (rivalWonTitle) {
                  narrative = `You missed the playoffs, and your arch-rivals, ${withTeamArticle(rivalName, player.league)}, won it all.`;
              } else if (hasHardware) {
                  narrative = 'You had a great year, and the team around you didn\'t.';
              }
          }

          return (
            <div className="game-panel p-6 sm:p-10 mt-2">
              <style>{`
                @keyframes subtleFadeUp {
                  0% { opacity: 0; transform: translateY(12px); }
                  100% { opacity: 1; transform: translateY(0); }
                }
                .moments-in { animation: subtleFadeUp 0.35s ease-out both; }
                /* trophy-rise and champ-sheen live in index.css, shared with the playoff grid. */
                @media (prefers-reduced-motion: reduce) { .moments-in { animation: none; } }
                .recap-list > li {
                  opacity: 0;
                  animation: subtleFadeUp 0.5s ease-out forwards;
                }
                ${Array.from({length: 25}).map((_, i) => `.recap-list > li:nth-child(${i + 1}) { animation-delay: ${(i * 0.15) + 0.1}s; }`).join('\n')}
              `}</style>

              <div className="flex items-center pb-4 mb-6">
                <p className="text-[#8c96a8] font-black uppercase tracking-[0.18em] text-[10px] sm:text-xs">
                  {/* The SHL and Liiga are professional leagues, so they count
                      as pro seasons, and the label shares one list with the
                      season counter. */}
                  {AMATEUR_LEAGUES.includes(player.league) ? 'AMATEUR CAMPAIGN' : `PRO SEASON ${proSeasonNumber}`}
                </p>
                {/* The league the season was played in, by its logo. */}
                <span className="ml-auto pl-3 flex items-center">
                  <LeagueLogo league={seasonRecap?.league || player.league} className="w-9 h-9 sm:w-10 sm:h-10" fallback={false} />
                </span>
              </div>

              {/* A championship gets its own banner, with the playoff line that won it. */}
              {seasonRecap?.titleWon === 1 ? (() => {
                const yr = player.seasonHistory?.[player.seasonHistory.length - 1] || {};
                const isG = player.pos === 'G';
                const smythe = (yr.awards || []).some(a => /conn smythe|playoff mvp|most valuable player in the playoffs/i.test(String(a)));
                const poTiles = isG
                  ? [['Playoff games', yr.playoffGames || 0],
                     ['Save %', yr.playoffShots ? (yr.playoffSaves / yr.playoffShots).toFixed(3).replace('0.', '.') : '.000'],
                     ['Shutouts', yr.playoffShutouts || 0]]
                  : [['Playoff games', yr.playoffGames || 0], ['Goals', yr.playoffGoals || 0],
                     ['Assists', yr.playoffAssists || 0], ['Points', (yr.playoffGoals || 0) + (yr.playoffAssists || 0)]];
                return (
                  <ChampionBanner league={seasonRecap?.memCupStatus === 'won' && isJunior ? 'MEM' : titleLg} title={narrativeTitle} text={narrative}
                                  kicker={yr.year ? `${yr.year}-${String((yr.year + 1) % 100).padStart(2, '0')} ${formatLeagueName(titleLg)}` : null}
                                  note={smythe ? 'You were named playoff MVP as well.' : null}
                                  tiles={(yr.playoffGames || 0) > 0 ? poTiles : []} />
                );
              })() : (
              <div className="w-full mb-8">
                <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-2">
                  <h2 className={`${TITLE_MD} text-left m-0`}>
                    {narrativeTitle}
                  </h2>
                </div>
                <p className="text-base sm:text-lg text-slate-400 font-sans italic text-left m-0">"{narrative}"</p>
              </div>
              )}

              {/* THE YEAR IN NUMBERS. The numbers are tiles, the way the rest
                  of the game shows a stat line, and one sentence under them
                  says what kind of year it was. */}
              {(() => {
                const isG = player.pos === 'G';
                const isD = isDefence(player.pos);

                // THE CLUB HE PLAYED FOR MOST.
                //
                // In a year split between clubs (the NHL and the AHL, or a
                // deadline trade) the tiles are the club he played the most
                // games for, named above them; the sentence below says where
                // the rest of the year went.
                const history = player.seasonHistory?.[player.seasonHistory.length - 1];
                const stints = (seasonRecap?.stints || history?.stints || []).filter(x => x && (x.games || 0) > 0);
                const clubs = [];
                for (const x of stints) {
                  const key = `${x.league}:${x.team}`;
                  const c = clubs.find(y => y.key === key);
                  if (c) c.games += x.games || 0; else clubs.push({ key, team: x.team, league: x.league, games: x.games || 0 });
                }
                const top = clubs.length > 1 ? [...clubs].sort((x, y) => y.games - x.games)[0] : null;
                const asRecap = (sum) => ({
                  games: sum.games, g: sum.goals, a: sum.assists, pm: sum.plusMinus, blk: sum.blocks,
                  sog: sum.sog, fot: sum.fot, fow: sum.fow, pim: sum.pim, saves: sum.saves, shots: sum.shots,
                  sho: sum.shutouts, wins: sum.wins, losses: sum.losses, otl: sum.otl,
                  avgToi: sum.avgToi, ppToi: sum.ppToi, ozPct: sum.ozPct
                });
                const groups = top
                  ? [{ club: top, r: asRecap(summariseStints(stints.filter(x => x.team === top.team && x.league === top.league))) }]
                  : [{ club: null, r: seasonRecap || {} }];

                const tilesFor = (r) => {
                  const gp = r.games || 0;
                  const pts = (r.g || 0) + (r.a || 0);
                  const sv = r.shots ? r.saves / r.shots : 0;
                  const sog = r.sog || 0;
                  const shPct = sog > 0 ? ((r.g || 0) / sog) * 100 : null;
                  const fot = r.fot || 0;
                  const foPct = fot > 0 ? ((r.fow || 0) / fot) * 100 : null;
                  const main = isG
                    ? [['GP', gp], ['Record', `${r.wins || 0}-${r.losses || 0}-${r.otl || 0}`], ['SV%', sv.toFixed(3).replace('0.', '.')], ['SO', r.sho || 0]]
                    : isD
                      ? [['GP', gp], ['Points', pts], ['Blocks', r.blk || 0], ['TOI', clock(r.avgToi)], ['+/-', `${(r.pm || 0) > 0 ? '+' : ''}${r.pm || 0}`]]
                      : [['GP', gp], ['Goals', r.g || 0], ['Assists', r.a || 0], ['Points', pts], ['TOI', clock(r.avgToi)]];
                  const extra = [
                    !isG && shPct != null && !isD && ['Shooting', `${shPct.toFixed(1)}%`],
                    !isG && foPct != null && ['Faceoffs', `${foPct.toFixed(1)}%`],
                    !isG && (r.ppToi || 0) >= 0.2 && ['PP TOI', clock(r.ppToi)],
                    !isG && ['PIM', r.pim || 0],
                    !isG && r.ozPct != null && ['OZ starts', `${r.ozPct}%`],
                    isD && ['G-A', `${r.g || 0}-${r.a || 0}`]
                  ].filter(Boolean);
                  return { main, extra };
                };

                return (
                  <div className="mb-6 space-y-4">
                    {groups.map(({ club, r }) => {
                      const { main, extra } = tilesFor(r);
                      return (
                        <div key={club ? club.key : 'all'}>
                          {club && (
                            <div className="mb-2 flex items-center flex-wrap gap-x-2 gap-y-1 text-xs sm:text-sm text-slate-400">
                              <TeamLogo teamId={club.team} league={club.league} isAHL={club.league === 'AHL'} size="row" />
                              <span>With {withTeamArticle(getFullTeamName(club.team, club.league), club.league)}</span>
                            </div>
                          )}
                          <div className={`grid ${main.length === 4 ? 'grid-cols-4' : 'grid-cols-5'} gap-1.5 sm:gap-2`}>
                            {main.map(([label, value]) => (
                              <div key={label} className="rounded-lg bg-[#0a0d12] border border-[rgba(255,255,255,0.065)] px-1 sm:px-1.5 py-2.5 sm:py-3 text-center">
                                {/* A long value (a goalie's 38-20-6) is set smaller rather
                                    than broken across two lines. */}
                                <p className={`number-font font-black text-white leading-none tabular-nums whitespace-nowrap ${
                                  String(value).length > 5 ? 'text-[15px] sm:text-2xl' : String(value).length === 5 ? 'text-[15px] sm:text-3xl' : 'text-xl sm:text-3xl'}`}>{value}</p>
                                <p className="mt-1.5 text-[9px] sm:text-[10px] font-black uppercase tracking-[0.14em] text-[#8c96a8]">{label}</p>
                              </div>
                            ))}
                          </div>
                          {extra.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                              {extra.map(([label, value]) => (
                                <span key={label} className="text-[#8c96a8]">{label} <span className="text-slate-200 number-font">{value}</span></span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })()}

              <ul className="recap-list space-y-3 sm:space-y-4 text-slate-300 text-sm sm:text-base font-sans text-left leading-relaxed">
                <li className="border-l-4 border-[#3b82f6] pl-4 pr-3 py-2.5 rounded-r-lg">
                  {(() => {
                     const currentHistory = player.seasonHistory?.[player.seasonHistory.length - 1];
                     // A three-team deadline deal says so, and names the club in
                     // the middle that held back part of his salary.
                     const via = currentHistory?.tradeVia;
                     const viaLine = via
                       ? <> A three-team trade sent you to <strong className="text-white">{withTeamArticle(getFullTeamName(currentHistory.team, currentHistory.league || player.league), currentHistory.league || player.league)}</strong>, with {withTeamArticle(getFullTeamName(via.team, via.league || 'NHL'), via.league || 'NHL')} holding back {via.retained === 50 ? 'half' : 'a quarter'} of your salary.</>
                       : null;

                     // A season split across two leagues, as the nine-game rule
                     // produces: nine games up top, the rest back in junior. A trade
                     // moves clubs inside one league and is handled below.
                     const stints = currentHistory?.stints || [];
                     // Every stop in order, joined into one sentence. Back-to-
                     // back stints at the same club are one stop, and a return
                     // to a club already named says "back with".
                     if (stints.length > 1 && stints.some(s => s.league !== stints[0].league)) {
                        const stops = [];
                        stints.forEach(s => {
                          const last = stops[stops.length - 1];
                          if (last && last.team === s.team && last.league === s.league) last.games += s.games || 0;
                          else stops.push({ team: s.team, league: s.league, games: s.games || 0, conditioning: !!s.conditioning });
                        });
                        const club = (s) => <strong className="text-white">{withTeamArticle(getFullTeamName(s.team, s.league), s.league)}</strong>;
                        const seen = new Set();
                        const parts = stops.map((s, i) => {
                          const gp = <strong className="text-white">{s.games}</strong>;
                          const again = seen.has(`${s.league}:${s.team}`);
                          seen.add(`${s.league}:${s.team}`);
                          const games = s.games === 1 ? 'game' : 'games';
                          const body = i === 0
                            ? <>Played {gp} {games} in {leagueWithArticle(s.league)} with {club(s)}</>
                            : again
                              ? <>{gp} more back with {club(s)}</>
                              : <>{gp} {s.conditioning ? `on a conditioning stint with` : `in ${leagueWithArticle(s.league)} with`} {club(s)}{s.conditioning ? ` in ${leagueWithArticle(s.league)}` : ''}</>;
                          const joint = i === 0 ? '' : i === stops.length - 1 ? ', and then ' : ', then ';
                          return <span key={`${s.team}-${i}`}>{joint}{body}</span>;
                        });
                        return <>🏅 {parts}.{viaLine}</>;
                     }

                     if (currentHistory?.tradedFrom) {
                        return (
                          <>🏅 Started the year with <strong className="text-white">{getFullTeamName(currentHistory.tradedFrom, currentHistory.tradedFromLeague || player.league)}</strong> ({currentHistory.gamesWithOriginal} GP) before {player.league === 'NCAA' ? 'transferring to' : 'a trade to'} <strong className="text-white">{getFullTeamName(currentHistory.team, player.league)}</strong> ({currentHistory.gamesWithNew} GP).{viaLine}</>
                        );
                     }
                     return (
                       <>🏅 {withTeamArticle(getFullTeamName(player.team, player.league), player.league, true)} finished <strong className="text-white">#{seasonRecap?.standings || '-'}</strong> in {leagueWithArticle(player.league)}{(() => {
                         // And where that put them in their division and conference.
                         const { div, conf } = seasonRecap?.groupPlaces || {};
                         const confName = (c) => c === 'East' ? 'the Eastern Conference' : c === 'West' ? 'the Western Conference' : `the ${c}`;
                         const bits = [div && `${ordinal(div.place)} in the ${div.name} Division`, conf && `${ordinal(conf.place)} in ${confName(conf.name)}`].filter(Boolean);
                         return bits.length ? `, ${bits.join(' and ')}` : '';
                       })()}. {
                         (seasonRecap?.standings === 1) ? 'A dominant regular season.' :
                         (seasonRecap?.madePlayoffs) ? 'A solid campaign to secure a playoff berth.' :
                         (seasonRecap?.standings >= (getOpponentPool(player.league)?.length || 20) - 3) ? 'A miserable rebuilding year for the franchise.' :
                         'A mediocre year that fell short of expectations.'
                       }</>
                     );
                  })()}
                </li>
                
                {/* Performance bonuses the year reached, if the deal had any. */}
                {seasonRecap?.bonusLines?.length > 0 && (() => {
                  const names = seasonRecap.bonusLines.map(b => b.label);
                  const list = names.length === 1 ? names[0]
                    : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
                  return (
                    <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg">💰 Your bonuses paid out: {list}, worth <strong className="text-[#F59E0B]">{formatMoney(seasonRecap.bonusTotal)}</strong> on top of your salary.</li>
                  );
                })()}

                {madePlayoffsForNarrative ? (
                  <>
                    {/* How the NCAA tournament let him in. */}
                    {ncaaInLine && (
                      <li className="border-l-4 border-[#3b82f6] pl-4 pr-3 py-2.5 rounded-r-lg">{ncaaInLine}</li>
                    )}
                    <li className={`border-l-4 pl-4 pr-3 py-2.5 rounded-r-lg ${seasonRecap?.titleWon === 1 ? 'border-[#F59E0B] text-[#F59E0B] font-bold bg-[#F59E0B]/[0.06]' : 'border-[#ef4444]'}`}>
                      {seasonRecap?.titleWon === 1 
                        ? <><TrophyImage league={titleLg} className="inline-block w-5 h-5 mr-1.5 align-[-0.3em] object-contain" />Won the {titles?.cupName || 'Championship'}!</>
                        : seasonRecap?.confTitleWon
                          ? <>🏆 Crowned {seasonRecap?.confName || 'Conference'} Champions before falling in the <strong className="text-white">{titles?.final || 'Finals'}</strong>.</>
                          /* Losing to the arch-rival is the one playoff exit a
                             player carries into the summer, so it gets its own
                             sentence. */
                          : seasonRecap?.lostToRival
                            ? `💀 Knocked out by your arch-rivals, the ${seasonRecap?.eliminatedByName}, in the ${seasonRecap?.eliminatedRound}. It's going to sit with you all summer.`
                            : seasonRecap?.playoffWins === 0 && seasonRecap?.eliminatedInOneGame
                              ? (seasonRecap?.eliminatedByName
                                  ? `Knocked out by the ${seasonRecap.eliminatedByName} in the ${seasonRecap.eliminatedRound}, in one game.`
                                  : 'Knocked out in one game.')
                            : seasonRecap?.playoffWins === 0
                              ? (seasonRecap?.eliminatedByName
                                  ? `🧹 Swept out of the first round by the ${seasonRecap.eliminatedByName}.`
                                  : '🧹 Swept in the first round.')
                              : seasonRecap?.eliminatedByName
                                ? `Eliminated by the ${seasonRecap.eliminatedByName} in the ${seasonRecap.eliminatedRound} after ${seasonRecap?.playoffWins || 0} playoff win${seasonRecap?.playoffWins === 1 ? '' : 's'}.`
                                : `Eliminated after ${seasonRecap?.playoffWins || 0} playoff win${seasonRecap?.playoffWins === 1 ? '' : 's'}.`}
                    </li>
                    {/* The game the two beaten semifinalists play for bronze. */}
                    {seasonRecap?.bronzeGame && (
                       <li className={`border-l-4 pl-4 pr-3 py-2.5 rounded-r-lg ${seasonRecap.bronzeGame.won ? 'border-[#D08A4F] bg-[#D08A4F]/[0.06] text-[#D08A4F] font-bold' : 'border-slate-600'}`}>
                         {seasonRecap.bronzeGame.won
                           ? `🥉 Won the bronze medal game${seasonRecap.bronzeGame.oppName ? ` against ${seasonRecap.bronzeGame.oppName}` : ''}.`
                           : `Lost the bronze medal game${seasonRecap.bronzeGame.oppName ? ` to ${seasonRecap.bronzeGame.oppName}` : ''}, and finished fourth.`}
                       </li>
                    )}
                    {seasonRecap?.beatRivalRound && !seasonRecap?.lostToRival && (
                       <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg bg-[#F59E0B]/[0.06] text-[#F59E0B] font-bold">
                         ⚔️ Put your arch-rivals, the {seasonRecap.beatRivalName}, out in the {seasonRecap.beatRivalRound}.
                       </li>
                    )}
                    {seasonRecap?.memCupStatus === 'won' && (
                       <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg bg-[#F59E0B]/[0.06] text-[#F59E0B] font-bold">
                         <TrophyImage league="MEM" className="inline-block w-5 h-5 mr-1.5 align-[-0.3em] object-contain" />Won the Memorial Cup!
                       </li>
                    )}
                  </>
                ) : (
                  <li className="border-l-4 border-slate-600 pl-4 pr-3 py-2.5 rounded-r-lg">{ncaaMissLine || '⛳ Missed the playoffs.'}</li>
                )}

                {player.league === 'NHL' && seasonRecap?.g >= 92 && (
                  <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg bg-[#F59E0B]/[0.06] text-[#F59E0B] font-bold">
                    👑 BROKE GRETZKY'S SINGLE-SEASON GOAL RECORD (92)!
                  </li>
                )}
                {player.league === 'NHL' && (seasonRecap?.g + seasonRecap?.a) >= 215 && (
                  <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg bg-[#F59E0B]/[0.06] text-[#F59E0B] font-bold">
                    👑 BROKE GRETZKY'S SINGLE-SEASON POINTS RECORD (215)!
                  </li>
                )}
                {player.league === 'NHL' && player.pos === 'G' && seasonRecap?.sho >= 15 && (
                  <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg bg-[#F59E0B]/[0.06] text-[#F59E0B] font-bold">
                    👑 BROKE TONY ESPOSITO'S SINGLE-SEASON SHUTOUT RECORD (15)!
                  </li>
                )}

                {seasonRecap?.wasWaived && (
                  <li className="border-l-4 border-[#F59E0B] pl-4 pr-3 py-2.5 rounded-r-lg">✈️ Claimed off waivers mid-season.</li>
                )}
                
                {seasonRecap?.awards && seasonRecap.awards.length > 0 && (
                  <RecapRow accent="#F59E0B" label="🏆 Hardware secured" tint>
                    {/* One line per trophy, with what won it under the name. */}
                    <ul className="space-y-2">
                      {Array.from(new Set(seasonRecap.awards)).filter(aw => !/1st team all-star/i.test(String(aw))).map(aw => {
                        const thisYear = player.seasonHistory?.[player.seasonHistory.length - 1];
                        const why = awardReason(aw, seasonRecap, player,
                          [...new Set([thisYear?.league, (thisYear?.stints || []).at(-1)?.league, player.league].filter(Boolean))]);
                        return (
                          <li key={aw}>
                            <span className="block text-[#F59E0B] font-bold leading-snug">{aw}</span>
                            {why && <span className="block text-slate-300 text-sm leading-snug mt-0.5">{why}</span>}
                          </li>
                        );
                      })}
                    </ul>
                  </RecapRow>
                )}

                {/* THE ROOKIE AWARD, when it went to someone else: who, and
                    what won it. A first NHL season always says. */}
                {seasonRecap?.rookieRace?.winner && (() => {
                  const rr = seasonRecap.rookieRace;
                  const w = rr.winner;
                  const club = w.team ? getFullTeamName(w.team, 'NHL') : null;
                  const more = w.pts - (rr.mine || 0);
                  const lead = `He led every rookie with ${w.pts} points in ${w.gp} games`;
                  return (
                    <RecapRow accent="#8c96a8" label={`🌱 The ${rr.trophy}`}>
                      {w.classmate
                        ? `It went to ${w.name}, from your draft class${club ? `, now with the ${club}` : ''}. ${lead}.`
                        : `It went to ${w.name}${club ? ` of the ${club}` : ''}. ${lead}.`}
                      {' '}
                      {rr.goalie
                        ? 'A goalie has to be close to the best in the league to win it, and a first year almost never is.'
                        : more > 0 ? `That's ${more} more than you had.` : ''}
                    </RecapRow>
                  );
                })()}

                {/* The scoring race. The year has a leader to measure a season
                    against, and some of the time he is a name you were drafted
                    alongside. */}
                {seasonRecap?.scoringBar && !['G', 'LD', 'RD'].includes(player.pos) && (() => {
                  const bar = seasonRecap.scoringBar;
                  const mine = (seasonRecap.g || 0) + (seasonRecap.a || 0);
                  const won = mine >= bar.total;
                  const short = bar.total - mine;
                  // Every line here names the league. "It took 113 points to
                  // win the scoring title" never said whose title it was, and
                  // a player on a call-up had two leagues it could have meant
                  // and no way of telling which. The bar now carries the
                  // league it was measured in, so the two cannot disagree.
                  const lg = bar.league || seasonRecap.league;
                  const where = leagueWithArticle(lg);
                  return (
                    <RecapRow accent={won ? '#22E748' : '#8c96a8'}
                              label={won ? `🥇 You led ${formatLeagueName(lg)} in scoring` : `📊 The ${formatLeagueName(lg)} scoring race`}
                              tint={won}>
                      {won
                        ? `Nobody in ${where} scored more than your ${mine} points.`
                        : bar.name
                          ? `${bar.name}${whose(bar, lg)} led ${where} in scoring with ${bar.total} points. You finished the year with ${mine}, ${short} behind him.`
                          : `It took ${bar.total} points to lead ${where} in scoring this season. You finished with ${mine}, ${short} behind the man who did.`}
                    </RecapRow>
                  );
                })()}

                {/* A goalie's race, and a defenceman's, in a year somebody
                    else won it. */}
                {seasonRecap?.topOfHis?.name && (() => {
                  const top = seasonRecap.topOfHis;
                  const isG = player.pos === 'G';
                  const trophy = awardsFor(top.league)[isG ? 'goalie' : 'dman'];
                  if ((seasonRecap.awards || []).includes(trophy)) return null;
                  const pct = (v) => v.toFixed(3).replace(/^0/, '');
                  const mine = isG && seasonRecap.shots > 0 ? seasonRecap.saves / seasonRecap.shots : null;
                  // His was better, over too few games to count.
                  if (isG && (mine == null || pct(mine) >= pct(top.sv))) return null;
                  return (
                    <RecapRow accent="#8c96a8" label={isG ? `📊 The best goalie in ${leagueWithArticle(top.league)}` : `📊 The best defenceman in ${leagueWithArticle(top.league)}`}>
                      {isG
                        ? `${top.name}${whose(top, top.league)} led ${leagueWithArticle(top.league)} with a ${pct(top.sv)} save percentage. You finished at ${pct(mine)}.`
                        : `${top.name}${whose(top, top.league)} ${/Trophy|Award|Cup/.test(trophy) ? 'won the' : 'was named'} ${trophy.split(' (')[0]}.`}
                    </RecapRow>
                  );
                })()}

                {/* WHO HE PLAYED WITH. The names on his card all year, said
                    once a season so a linemate who leaves is somebody he knew. */}
                {(() => {
                  const mates = lineFor(roomFor(player.rooms, player.team, player.league), player.pos);
                  if (!mates.length) return null;
                  const names = mates.map(m => m.name);
                  const both = names.length > 1 ? `${names[0]} and ${names[1]}` : names[0];
                  const yrs = mates[0].lineYears || 0;
                  const isG = player.pos === 'G';
                  const isD = isDefence(player.pos);
                  const line = isG
                    ? `${both} ${names.length > 1 ? 'were the defencemen' : 'was the defenceman'} in front of you most nights.`
                    : isD
                      ? `You spent the season paired with ${names[0]} on defence.`
                      : `You played the season on a line with ${both}.`;
                  const together = isG || yrs < 1 ? ''
                    : yrs === 1 ? ' It was your first season together.'
                      : ` It was your ${ordinal(yrs)} season together${isD ? '' : ` with ${names[0]}`}.`;
                  return (
                    <RecapRow accent="#8c96a8" label={isG ? '🛡️ In front of you' : isD ? '🤝 Your defence partner' : '🤝 Your line'}>
                      {line + together}
                    </RecapRow>
                  );
                })()}

                {/* HIS RIVAL'S SEASON. One classmate for the whole career
                    (rivalOf), set beside his own year with the units said. */}
                {seasonRecap?.rival?.season && !seasonRecap.rival.retired && (() => {
                  const r = seasonRecap.rival;
                  const s2 = r.season;
                  const isG = player.pos === 'G';
                  const isD = isDefence(player.pos);
                  const sameLg = s2.league === seasonRecap.league;
                  const where = leagueWithArticle(s2.league);
                  const fmt = (v) => v.toFixed(3).replace(/^0/, '');
                  const myPts = (seasonRecap.g || 0) + (seasonRecap.a || 0);
                  const hisPts = s2.pts ?? ((s2.g || 0) + (s2.a || 0));
                  const mySv = (seasonRecap.shots || 0) > 0 ? (seasonRecap.saves || 0) / seasonRecap.shots : null;
                  const hisSv = (s2.shots || 0) > 0 ? (s2.saves || 0) / s2.shots : null;
                  if (isG && hisSv == null) return null;
                  const his = isG
                    ? `a ${fmt(hisSv)} save percentage in ${s2.gp || 0} games`
                    : isD
                      ? `${hisPts} points and ${s2.blk || 0} blocked shots in ${s2.gp || 0} games`
                      : `${hisPts} points in ${s2.gp || 0} games`;
                  let mine = '';
                  let ahead = false;
                  if (isG && mySv != null) {
                    ahead = mySv >= hisSv;
                    mine = ` Yours was ${fmt(mySv)}.`;
                  } else if (isD) {
                    ahead = myPts + (seasonRecap.blk || 0) * 0.25 >= hisPts + (s2.blk || 0) * 0.25;
                    mine = ` You had ${myPts} points and ${seasonRecap.blk || 0} blocked shots.`;
                  } else if (!isG) {
                    ahead = myPts >= hisPts;
                    mine = myPts === hisPts ? ' You finished level with him.'
                      : myPts > hisPts ? ` You had ${myPts}, ${myPts - hisPts} more than him.`
                        : ` You had ${myPts}, ${hisPts - myPts} fewer than him.`;
                  }
                  return (
                    <RecapRow accent={ahead ? '#22E748' : '#8c96a8'} label={r.why ? '👀 Your new rival' : '👀 Your rival'} tint={ahead && sameLg}>
                      {r.why && <span className="block mb-1.5">{`${r.name}. ${r.why}`}</span>}
                      {`${r.why ? 'This year he' : r.name} had ${his} in ${where}.${mine}`}
                    </RecapRow>
                  );
                })()}

                {/* The scouting board. He reads the same list every winter,
                    with himself on it, so by draft night he knows who is going
                    where and why. */}
                {seasonRecap?.scoutBoard?.myRank && (() => {
                  const b = seasonRecap.scoutBoard;
                  const moved = player.prevScoutRank ? player.prevScoutRank - b.myRank : 0;
                  const ahead = b.ahead;
                  return (
                    <RecapRow accent="#38bdf8" label="🔭 Central Scouting rankings" tint={b.myRank <= 5}>
                      <p className="text-slate-300 leading-relaxed mb-3">
                        NHL Central Scouting ranks you <span className="font-black text-white">{ordinal(b.myRank)}</span> among {b.list}
                        {moved > 0
                          ? `, up ${moved} place${moved === 1 ? '' : 's'} from last winter.`
                          : moved < 0
                            ? `, down ${-moved} place${moved === -1 ? '' : 's'} from last winter.`
                            : player.prevScoutRank
                              ? ', exactly where you were last winter.'
                              : '.'}
                        {ahead ? ` ${ahead.name} is the one directly in front of you.` : ''}
                        {/* Where that puts him in the whole draft: his place
                            in the same field the room drafts from. */}
                        {b.projectedPick
                          ? ` That projects to the ${ordinal(Math.ceil(b.projectedPick / 32))} round, around pick ${b.projectedPick}.`
                          : ' As things stand, that is outside the seven rounds.'}
                      </p>
                      <div className="rounded-lg border border-[rgba(255,255,255,0.065)] overflow-hidden">
                        {/* Named once up here, so the L or R in each row reads as a hand. */}
                        <div className="flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 pt-1.5 pb-1 border-b border-[rgba(255,255,255,0.04)] text-[8.5px] font-black uppercase tracking-[0.12em] text-[#7f899b]">
                          <span className="w-5 shrink-0 text-right">#</span>
                          <span className="shrink-0 w-[22px]" />
                          <span className="min-w-0 flex-1">Player</span>
                          <span className="shrink-0 w-6 sm:w-8 text-right">Pos</span>
                          <span className="shrink-0 w-7 sm:w-8 text-center">{b.goalie ? 'Catch' : 'Shot'}</span>
                          <span className="hidden sm:block shrink-0 w-7 text-right">GP</span>
                          {b.goalie
                            ? <span className="hidden sm:block shrink-0 w-10 text-right">SV%</span>
                            : ['G', 'A', 'Pts'].map(k => <span key={k} className="hidden sm:block shrink-0 w-7 text-right">{k}</span>)}
                          <span className="shrink-0 w-[58px] sm:w-16 sm:ml-1">League</span>
                        </div>
                        {b.rows.map((r, i) => (
                          <div key={r.id}
                               className={`flex items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-1.5 border-b border-[rgba(255,255,255,0.04)] last:border-0 ${
                                 r.me ? 'bg-[#38bdf8]/[0.12]' : ''} ${i > 0 && r.rank > b.rows[i - 1].rank + 1 ? 'border-t-2 border-t-[rgba(255,255,255,0.12)]' : ''}`}>
                            <span className={`w-5 shrink-0 text-right text-[11px] font-black number-font ${
                              r.me ? 'text-[#38bdf8]' : 'text-[#7f899b]'}`}>{r.rank}</span>
                            <span className="shrink-0 w-[22px] flex items-center justify-center">
                              {r.flag
                                ? <img src={r.flag} alt="" className="w-[18px] h-[13px] object-cover rounded-[1px]" />
                                : <span className="w-[18px] h-[13px] rounded-[1px] bg-[#151a22]" />}
                            </span>
                            {/* You, not your own name, the same as every
                                other board in the game. */}
                            <span className={`min-w-0 flex-1 break-words text-[12.5px] sm:text-[13px] ${
                              r.me ? 'text-white font-black' : 'text-slate-300 font-medium'}`}>
                              {r.me ? 'You' : r.name}
                              {/* A phone has no room for four more columns, so
                                  his season goes under his name. */}
                              {r.line && (
                                <span className="sm:hidden block text-[10px] font-bold text-[#8c96a8] leading-snug tabular-nums">
                                  {r.line.gp} GP, {b.goalie ? `${r.line.sv} SV%` : `${r.line.pts} PTS`}
                                </span>
                              )}
                            </span>
                            {/* The position is the first thing to go on a
                                phone. A name truncated to "Con..." is not a
                                name, and the whole point of this list is that
                                he comes to know who these people are. */}
                            <span className="shrink-0 text-[10px] font-black uppercase tracking-widest text-[#8c96a8] w-6 sm:w-8 text-right">{r.pos}</span>
                            <span className="shrink-0 text-[10px] font-black uppercase tracking-widest text-[#7f899b] w-7 sm:w-8 text-center">{r.shoots}</span>
                            <span className="hidden sm:block shrink-0 w-7 text-right text-[11px] tabular-nums text-[#8c96a8]">{r.line?.gp ?? ''}</span>
                            {b.goalie
                              ? <span className="hidden sm:block shrink-0 w-10 text-right text-[11px] font-bold tabular-nums text-white">{r.line?.sv ?? ''}</span>
                              : ['g', 'a', 'pts'].map(k => (
                                <span key={k} className={`hidden sm:block shrink-0 w-7 text-right text-[11px] tabular-nums ${k === 'pts' ? 'font-bold text-white' : 'text-[#8c96a8]'}`}>{r.line?.[k] ?? ''}</span>
                              ))}
                            {/* Left-aligned, so the flags make a column.
                                Aligning this cell to its right edge lined up
                                the end of the text instead, and because the
                                codes run from three letters to five the flags
                                came out ragged: the one thing in the cell that
                                is the same width on every row was the one
                                thing not in a straight line.

                                Fifty-eight rather than fifty-two on a phone
                                because QMJHL is thirty-nine pixels wide and
                                fifty-two left it thirty-five after the flag
                                and the gap, so the longest code in the game
                                was rendering as QMJ with a dot after it. The
                                six come off the name, which truncates anyway
                                and has the whole middle of the row to do it
                                in. */}
                            <span className="flex shrink-0 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#7f899b] w-[58px] sm:w-16 sm:ml-1">
                              <LeagueLogo league={r.league} className="w-[22px] h-[22px]" />
                            </span>
                          </div>
                        ))}
                      </div>
                      {b.family && <p className="mt-2 text-xs text-[#8c96a8] leading-relaxed">{b.family}</p>}
                    </RecapRow>
                  );
                })()}

                {/* WHAT THE YEAR COST HIM.
                    Above the draft class, because a season spent watching is
                    the first thing a player would tell you about it. */}
                {seasonRecap?.holdout && (
                  <RecapRow accent="#F59E0B" label="🛑 The holdout">
                    {seasonRecap.holdout}
                  </RecapRow>
                )}
                {seasonRecap?.injury && (
                  <RecapRow accent="#ef4444" label="🏥 The treatment room">
                    {seasonRecap.injury}
                  </RecapRow>
                )}
                {/* Seasons running his club has missed the playoffs, from the
                    record every season leaves (see utils/leagueYear.js). Said
                    from the second one on, since one bad year is a bad year. */}
                {(() => {
                  const n = playoffDrought(player.leagueHistory, player.league, player.team);
                  if (n < 2) return null;
                  const words = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
                  return (
                    <RecapRow accent="#F59E0B" label="📉 Out again">
                      {`${withTeamArticle(getFullTeamName(player.team, player.league), player.league, true)} have missed the playoffs ${words[n] || n} years running.`}
                    </RecapRow>
                  );
                })()}
                {/* His club has already decided not to keep him (see clubVerdict),
                    and the summer will carry it out. The second hint, after the
                    one in February. */}
                {(() => {
                  const intent = player.storylines?.clubIntent;
                  if (!intent?.verdict || intent.team !== player.team || intent.salary !== (player.contract?.salary || 0)) return null;
                  return (
                    <RecapRow accent="#F59E0B" label="📝 Next season">
                      {intent.verdict === 'cap'
                        ? `Your deal is up in July, and ${withTeamArticle(getFullTeamName(player.team, 'NHL'), 'NHL')} don't have the cap room to pay you what you're worth.`
                        : `Your deal is up in July, and ${withTeamArticle(getFullTeamName(player.team, 'NHL'), 'NHL')} still haven't talked to your agent about a new one.`}
                    </RecapRow>
                  );
                })()}

                {/* The rest of your draft class, when there is anything to
                    say. Most summers there is not. */}
                {seasonRecap?.classNews && (
                  <RecapRow accent="#c084fc" label={`🏒 Your ${cw}`}>
                    {seasonRecap.classNews.line}
                  </RecapRow>
                )}

                {/* RECORDS.
                    Above the milestones, because a hundredth goal is a lovely
                    night and a club record is the wall of the building. */}
                {(seasonRecap.recordsBroken || []).filter(r => r.report).length > 0 && (
                  <RecapRow accent="#F59E0B" label="📖 The record book">
                    <ul className="space-y-1.5">
                      {seasonRecap.recordsBroken.filter(r => r.report).map((r, i) => (
                        <li key={`rec-${i}`} className="text-slate-300 leading-relaxed">
                          <span className={`inline-block mr-2 align-middle text-[9px] font-black uppercase tracking-widest px-1.5 py-[2px] rounded border ${
                            r.scope === 'league'
                              ? 'text-[#F59E0B] border-[rgba(245,158,11,0.45)] bg-[rgba(245,158,11,0.10)]'
                              : 'text-slate-400 border-[rgba(255,255,255,0.14)]'}`}>
                            {r.scope === 'league' ? r.league : 'Club'}
                          </span>
                          {recordLine(r, getFullTeamName(r.club, r.league))}
                        </li>
                      ))}
                    </ul>
                  </RecapRow>
                )}

                {/* MILESTONES.
                    The hundredth goal, the thousandth game, the first one of
                    all. A career could pass every one of these without the
                    game saying a word, and they are the nights the play stops
                    and somebody fishes the puck out for you. */}
                {(seasonRecap.milestones || []).length > 0 && (
                  <RecapRow accent="#F59E0B" label="🏅 Milestones">
                    <ul className="space-y-1">
                      {seasonRecap.milestones.map((m, i) => (
                        <li key={`ms-${i}`} className="text-slate-300 leading-relaxed">{m}</li>
                      ))}
                    </ul>
                  </RecapRow>
                )}

              </ul>

              {/* THE MOMENTS OF THE SEASON.
                  The smaller things that happened along the way: a minigame,
                  an endorsement, a night against a rival. They aren't the
                  story of the season, which the summary above tells, so they
                  sit behind one button and open underneath it, in the order
                  they happened. Nothing above the button moves when it opens. */}
              {(() => {
                // News about a dressing room (who left it over the summer, who
                // passed you in it) only belongs here if this season was played
                // in that room, so a player who moved clubs in the summer isn't
                // told about his old team's departures in his new team's recap.
                const thisYear = player.seasonHistory?.[player.seasonHistory.length - 1];
                const playedFor = new Set([thisYear?.team, thisYear?.tradedTo, ...((thisYear?.stints || []).map(st => st?.team))].filter(Boolean));
                const list = seasonEvents.map((ev, i) => ({ ev, i }))
                  .filter(({ ev }) => ev && ev.feedback && (!ev.club || !playedFor.size || playedFor.has(ev.club)));
                if (!list.length) return null;
                const listCls = 'space-y-3 sm:space-y-4 text-slate-300 text-sm sm:text-base font-sans text-left leading-relaxed';
                return (
                  <section className="mt-3 sm:mt-4" aria-label="Moments of the season">
                    {/* Laid out like every other line of the report, with its
                        own coloured rule and label, so it reads as part of the
                        list. */}
                    <ul className={listCls}>
                      <RecapRow accent="#c084fc" label="📰 Moments of the Season">
                        <button type="button" onClick={() => setShowAllMoments(v => !v)} aria-expanded={showAllMoments}
                                aria-controls="recap-moments"
                                className="inline-flex items-center gap-1.5 text-left text-slate-300 hover:text-white cursor-pointer">
                          {showAllMoments
                            ? 'Hide them'
                            : `${list.length} ${list.length === 1 ? 'moment' : 'moments'} from the year`}
                          <span aria-hidden="true" className={`text-[#c084fc] transition-transform ${showAllMoments ? 'rotate-180' : ''}`}>▾</span>
                        </button>
                      </RecapRow>
                    </ul>
                    {showAllMoments && (
                      <ul id="recap-moments" className={`${listCls} mt-4 moments-in`}>
                        {list.map(({ ev, i }) => (
                          <RecapRow key={`event-${i}`} accent="#c084fc"
                                    label={[ev.title || '📰 In the news', ev.stakes].filter(Boolean).join(' · ')}>
                            {ev.setup && (
                              <p className="text-[#8c96a8] text-[11px] sm:text-xs leading-relaxed mb-1.5">{ev.setup}</p>
                            )}
                            <p className="text-slate-300 leading-relaxed">{ev.feedback}</p>
                            <PillRow effect={ev.effect} perks={ev.perks} flaws={ev.flaws} isGoalie={player.pos === 'G'} />
                          </RecapRow>
                        ))}
                      </ul>
                    )}
                  </section>
                );
              })()}

              <div className="w-full pt-6 mt-8 flex flex-col sm:flex-row gap-4">
                <button onClick={() => advanceToOffseason()} className="btn-primary flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">
                  PROCEED TO OFFSEASON
                </button>
                
                {/* Only with eligibility left: a transfer doesn't buy a fifth year. */}
                {player.league === 'NCAA' && (player.seasonHistory || []).filter(s => s.league === 'NCAA').length < 4 && (
                   <button onClick={() => {
                       unlockAchievement('transfer_portal'); 
                       setPlayer(p => ({ ...p, fanStatus: capFanStatus((p.fanStatus || 0) - 15) }));

                       let pool = ncaaTeams?.filter(t => t.id !== player.team) || [];
                       pool = [...pool].sort(() => 0.5 - Math.random()).slice(0, 3);
                       if (pool.length === 0) pool = [{ id: 'UNK', name: 'Unknown Program' }];

                       const offeredTeams = pool.map(t => {
                           const possiblePerks = [
                               { name: '📈 Elite Coaching', effect: '+2 OVR', ovr: 2, fanStatus: 0, money: 0, color: 'text-[#3b82f6] bg-[#3b82f6]/10 border-[#3b82f6]/30' },
                               { name: '🏟️ National Spotlight', effect: '+25 FAN', ovr: 0, fanStatus: 25, money: 0, color: 'text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30' },
                               { name: '💰 NIL Deal', effect: '$100K', ovr: 0, fanStatus: 0, money: 100000, color: 'text-[#F59E0B] bg-[#F59E0B]/10 border-[#F59E0B]/30' },
                               { name: '⚡ Run & Gun', effect: '+1 OVR, +10 FAN', ovr: 1, fanStatus: 10, money: 0, color: 'text-[#22E748] bg-[#22E748]/10 border-[#22E748]/30' }
                           ];

                           const possibleFlaws = [
                               { name: '⚠️ Crowded Depth', effect: '-1 OVR', ovr: -1, fanStatus: 0, money: 0 },
                               { name: '⚠️ Rebuilding', effect: '-10 FAN', ovr: 0, fanStatus: -10, money: 0 },
                               { name: '⚠️ Strict System', effect: '-5 FAN', ovr: 0, fanStatus: -5, money: 0 }
                           ];

                           const perkCount = Math.floor(Math.random() * 2) + 1; 
                           const flawCount = Math.floor(Math.random() * 2);     

                           const selectedPerks = [...possiblePerks].sort(() => 0.5 - Math.random()).slice(0, perkCount);
                           const selectedFlaws = [...possibleFlaws].sort(() => 0.5 - Math.random()).slice(0, flawCount);

                           let totalOvr = 0, totalFans = 0, totalMoney = 0;
                           selectedPerks.forEach(p => { totalOvr += p.ovr; totalFans += p.fanStatus; totalMoney += p.money; });
                           selectedFlaws.forEach(f => { totalOvr += f.ovr; totalFans += f.fanStatus; totalMoney += f.money; });

                           return {
                               ...t,
                               finalOvr: Math.max(0, totalOvr),
                               finalFans: totalFans,
                               finalMoney: totalMoney,
                               perks: selectedPerks,
                               flaws: selectedFlaws
                           };
                       });

                       const choices = offeredTeams.map(t => ({
                           label: `Commit to ${t.name}`, 
                           perks: t.perks,
                           flaws: t.flaws,
                           isRisky: false, 
                           feedback: `You signed the transfer paperwork. You play for ${t.name} now.`, 
                           effect: { fanStatus: t.finalFans, ovr: t.finalOvr, money: t.finalMoney }, 
                           action: 'JOIN_NCAA', 
                           actionData: t.id
                       }));

                       setActiveEvent({
                           title: 'TRANSFER PORTAL OFFERS',
                           desc: `You entered the transfer portal. The fans you're leaving are furious (Fan Status -15), and several programmes called the same day with scholarship and NIL offers.`,
                           choices: choices,
                           isPortalEvent: true
                       });
                       
                       setScreen('event');
                   }} className="btn-danger flex-1 py-4 rounded-xl text-lg sm:text-xl cursor-pointer sports-font tracking-widest">
                     ENTER TRANSFER PORTAL
                   </button>
                )}
              </div>

              <AdSlot />
            </div>
          );
        })();
}