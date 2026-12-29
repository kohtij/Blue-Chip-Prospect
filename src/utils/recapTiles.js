// WHAT HAPPENED THIS YEAR, one tile at a time, in the order they matter to
// him: { key, label, big, img, crest, line, won }. won is something he took home.
// What other people did is in roundTheLeague. The season review draws both.
import { awardsFor } from '../data/leagueAwards';
import { getAwardImage, getPlayoffTrophyImage, MEDAL_IMAGES } from '../data/awards';
import { getOpponentPool } from '../data/teams';
import { getFullTeamName } from './appHelpers';
import { formatMoney, leagueWithArticle, ordinal, withTeamArticle } from './gameHelpers';
import { playoffDrought } from './leagueYear';
import { inConference } from './ncaaTournament';
import { classWord } from './peers';
import { legacyOf } from './legacyBuys';
import { isDefence } from './production';
import { awardReason } from './recapStory';
import { calm, titled } from '../home/words';
import { recordLine } from './records';
import { lineFor, roomFor } from './roster';
import { retiredThisSummer } from './world';

const WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const club = (id, league, cap) => withTeamArticle(getFullTeamName(id, league), league, cap);
const games = (n) => `${n} ${n === 1 ? 'game' : 'games'}`;
const points = (n) => `${n} ${n === 1 ? 'point' : 'points'}`;
const pct = (v) => v.toFixed(3).replace(/^0/, '');
// How another man's row starts: his club, or where he knows him from.
const withClub = (m, league) => (m.team ? ` with ${club(m.team, league)}` : '');
const knownFrom = (m) => (m.classmate ? ' He was in your draft class.' : '');

/** Where the year was played, and where his club finished. */
function regularSeason(player, r) {
  const h = player.seasonHistory?.[player.seasonHistory.length - 1];
  const via = h?.tradeVia;
  const viaLine = via
    ? ` A three-team trade sent you to ${club(h.team, h.league || player.league)}, with ${club(via.team, via.league || 'NHL')} holding back part of your salary.` : '';
  const stints = h?.stints || [];
  const label = 'The Regular Season';

  // A season split across two leagues, every stop in order. Back-to-back
  // stints at the same club are one stop, and a return says "back with".
  if (stints.length > 1 && stints.some(s => s.league !== stints[0].league)) {
    const stops = [];
    stints.forEach(s => {
      const last = stops[stops.length - 1];
      if (last && last.team === s.team && last.league === s.league) last.games += s.games || 0;
      else stops.push({ team: s.team, league: s.league, games: s.games || 0, conditioning: !!s.conditioning });
    });
    const seen = new Set();
    const parts = stops.map((s, i) => {
      const again = seen.has(`${s.league}:${s.team}`);
      seen.add(`${s.league}:${s.team}`);
      const body = i === 0 ? `Played ${games(s.games)} in ${leagueWithArticle(s.league)} with ${club(s.team, s.league)}`
        : again ? `${s.games} more back with ${club(s.team, s.league)}`
          : `${s.games} ${s.conditioning ? 'on a conditioning stint with' : `in ${leagueWithArticle(s.league)} with`} ${club(s.team, s.league)}${s.conditioning ? ` in ${leagueWithArticle(s.league)}` : ''}`;
      return (i === 0 ? '' : i === stops.length - 1 ? ', and then ' : ', then ') + body;
    });
    return { label, big: `${stops.length} Clubs`, line: `${parts.join('')}.${viaLine}` };
  }
  if (h?.tradedFrom) return {
    label, crest: { team: h.team, league: h.league || player.league },
    line: `You played ${games(h.gamesWithOriginal)} for ${club(h.tradedFrom, h.tradedFromLeague || player.league)} before ${player.league === 'NCAA' ? 'transferring to' : 'a trade to'} ${club(h.team, h.league || player.league)}.${viaLine}`
  };
  const { div, conf } = r.groupPlaces || {};
  const confName = (c) => (c === 'East' ? 'the Eastern Conference' : c === 'West' ? 'the Western Conference' : `the ${c}`);
  const bits = [div && `${ordinal(div.place)} in the ${div.name} Division`, conf && `${ordinal(conf.place)} in ${confName(conf.name)}`].filter(Boolean);
  const how = r.standings === 1 ? 'Nobody in the league finished ahead of you.'
    // How a college got in is a tile of its own (ncaaInLine): it can win its way in from anywhere.
    : r.madePlayoffs && player.league === 'NCAA' ? ''
    : r.madePlayoffs ? 'That was good enough for the playoffs.'
      : r.standings >= (getOpponentPool(player.league)?.length || 20) - 3 ? 'It was a miserable year to be a fan there.' : 'It fell short of what the club wanted.';
  return {
    label, big: r.standings ? ordinal(r.standings) : null,
    line: `${club(player.team, player.league, true)} finished ${r.standings ? ordinal(r.standings) : 'the season'} in ${leagueWithArticle(player.league)}${player.league === 'NCAA' && r.ncaa?.place ? `, and ${ordinal(r.ncaa.place)} of ${r.ncaa.of} in ${inConference(r.ncaa.conf)}` : ''}${bits.length ? `, ${bits.join(' and ')}` : ''}. ${how}`.trim()
  };
}

function thePlayoffs(player, r, { titleLg, titles }) {
  const label = 'The Playoffs';
  if (r.titleWon === 1) return { label, won: true, img: getPlayoffTrophyImage(titleLg), line: `You won the ${titles?.cupName || 'championship'}.` };
  const crest = r.eliminatedBy ? { team: r.eliminatedBy, league: titleLg } : null;
  const them = r.eliminatedByName ? withTeamArticle(r.eliminatedByName, titleLg) : null;
  const Them = r.eliminatedByName ? withTeamArticle(r.eliminatedByName, titleLg, true) : null;
  const round = r.eliminatedRound;
  const wins = `${r.playoffWins || 0} playoff ${r.playoffWins === 1 ? 'win' : 'wins'}`;
  return {
    label, crest,
    line: r.confTitleWon ? `You won the ${r.confName || 'conference'} before ${them || 'the other side'} beat you in the ${titles?.final ? calm(titles.final) : 'Final'}.`
      : r.lostToRival ? `Your arch-rivals, ${them}, knocked you out in the ${round}. It's going to sit with you all summer.`
        : r.eliminatedInOneGame ? (them ? `${Them} knocked you out in the ${round}, in one game.` : 'You were knocked out in one game.')
          : r.playoffWins === 0 ? (them ? `${Them} swept you out of the first round${r.lostIn ? ` in ${WORDS[r.lostIn]}` : ''}.` : 'You were swept in the first round.')
            : them ? `${Them} beat you in the ${round}, after ${wins}.` : `Your run ended after ${wins}.`
  };
}

/** His rival's season beside his own. */
function theRival(player, r) {
  const rv = r.rival;
  if (!rv?.season || rv.retired) return null;
  const s = rv.season;
  const isG = player.pos === 'G', isD = isDefence(player.pos);
  const where = leagueWithArticle(s.league);
  const mine = (r.g || 0) + (r.a || 0), his = s.pts ?? ((s.g || 0) + (s.a || 0));
  const mySv = r.shots > 0 ? (r.saves || 0) / r.shots : null, hisSv = s.shots > 0 ? (s.saves || 0) / s.shots : null;
  if (isG && hisSv == null) return null;
  const label = rv.why ? 'Your New Rival' : 'Your Rival';
  const intro = rv.why ? `${rv.name}. ${rv.why} ` : '';
  const who = rv.why ? 'him' : rv.name;
  if (isG) return { label, big: pct(hisSv), line: `${intro}${rv.why ? 'He' : rv.name} had a ${pct(hisSv)} save percentage in ${games(s.gp || 0)} in ${where}.${mySv != null ? ` Yours was ${pct(mySv)}.` : ''}` };
  const gap = mine === his ? `You and ${who} finished level on ${points(mine)}` : mine > his ? `You outscored ${who} by ${points(mine - his)}` : `${rv.why ? 'He' : rv.name} outscored you by ${points(his - mine)}`;
  return {
    label, big: `${mine}-${his}`,
    line: `${intro}${gap}, and he played ${games(s.gp || 0)} in ${where}.${isD ? ` He blocked ${s.blk || 0} shots to your ${r.blk || 0}.` : ''}`
  };
}

/** The men he played with, said once a season so a linemate who leaves is somebody he knew. */
function theLine(player) {
  const mates = lineFor(roomFor(player.rooms, player.team, player.league), player.pos);
  if (!mates.length) return null;
  const names = mates.map(m => m.name);
  const both = names.length > 1 ? `${names[0]} and ${names[1]}` : names[0];
  const yrs = mates[0].lineYears || 0;
  if (player.pos === 'G') return { label: 'In Front of You', big: mates.length > 1 ? 'Top Pair' : null, line: `${both} ${names.length > 1 ? 'were the defencemen' : 'was the defenceman'} in front of you most nights.` };
  const together = yrs < 1 ? '' : yrs === 1 ? ' It was your first season together.' : ` It was your ${ordinal(yrs)} season together.`;
  return isDefence(player.pos)
    ? { label: 'Your Defence Partner', line: `You and ${names[0]} were paired on defence.${together}` }
    : { label: 'Your Line', line: `You played on a line with ${both}.${together}` };
}

const OPENED = {
  centre: 'It opened in your hometown, and you train there from now on.',
  rink: 'It opened in your hometown, with your name over the door.',
  academy: 'The first class has moved in, and your name is on the building.'
};
/** What he put his money into since the last review, for the player's and the coach's. */
export const boughtTiles = (p) => (p.bought || []).map(b => (b.id
  ? { key: `buy-${b.id}`, label: legacyOf(b.id).name, won: true, big: formatMoney(b.cost), line: OPENED[b.id] }
  : { key: `buy-${b.team}`, label: 'A Club of Your Own', won: true, crest: { team: b.team, league: b.league }, line: `You bought a majority stake in ${club(b.team, b.league)} for ${formatMoney(b.cost)}.` }));

export function recapTiles(player, r, story) {
  const out = [];
  const add = (key, t) => t && out.push({ key, ...t });
  const nhl = player.league === 'NHL';
  const year = player.seasonHistory?.[player.seasonHistory.length - 1];
  const isG = player.pos === 'G', isD = isDefence(player.pos);
  const mine = (r.g || 0) + (r.a || 0);

  if (story.made) add('po', thePlayoffs(player, r, story));
  else if (story.ncaaMissLine) add('po', { label: 'The Playoffs', big: ordinal(r.ncaa.npiRank), line: story.ncaaMissLine });
  if (r.memCupStatus === 'won') add('mem', { label: 'The Memorial Cup', won: true, img: getPlayoffTrophyImage('MEM'), line: 'You won the Memorial Cup.' });
  out.push(...boughtTiles(player));
  if (r.bronzeGame) add('bronze', {
    label: 'The Bronze Medal Game', ...(r.bronzeGame.won ? { won: true, img: MEDAL_IMAGES.bronze } : { big: '4th' }),
    line: r.bronzeGame.won ? `You beat ${r.bronzeGame.oppName || 'the other semifinalist'} for the bronze medal.` : `You lost to ${r.bronzeGame.oppName || 'the other semifinalist'} and finished fourth.`
  });
  if (r.holdout) add('holdout', { label: 'The Holdout', line: r.holdout });
  if (r.injury) add('injury', { label: 'The Treatment Room', big: String(r.injury).match(/missed (\d+) game/)?.[1], line: r.injury });

  // A trophy each, with what won it.
  const leagues = [...new Set([year?.league, (year?.stints || []).at(-1)?.league, player.league].filter(Boolean))];
  Array.from(new Set(r.awards || [])).filter(aw => !/1st team all-star|BROKE .* RECORD/i.test(String(aw))).forEach(aw => {
    const img = getAwardImage(aw);
    // What it's for is in brackets in the name, and the line under it says so already.
    const [, name] = String(aw).match(/^(.*?)(?: \((.*)\))?$/);
    add(`aw-${aw}`, { label: /^the /i.test(name) || !/Trophy|Award|Cup/.test(name) ? name : `The ${name}`, won: true, img, line: awardReason(aw, r, player, leagues) });
  });

  if (nhl && r.g > 92) add('rec-g', { label: 'An NHL Record', won: true, big: r.g, line: "You broke Gretzky's single-season goal record of 92." });
  if (nhl && mine > 215) add('rec-p', { label: 'An NHL Record', won: true, big: mine, line: "You broke Gretzky's single-season points record of 215." });
  if (nhl && isG && r.sho > 15) add('rec-s', { label: 'An NHL Record', won: true, big: r.sho, line: "You broke Tony Esposito's modern single-season shutout record of 15." });

  if (r.beatRivalRound && !r.lostToRival) add('beat', {
    label: 'The Rivalry', crest: r.beatRivalId ? { team: r.beatRivalId, league: story.titleLg } : null,
    line: `You put your arch-rivals, ${withTeamArticle(r.beatRivalName, story.titleLg)}, out in the ${r.beatRivalRound}.`
  });
  const stones = r.milestones || [];
  if (stones.length) add('stones', { label: stones.length > 1 ? 'Milestones' : 'A Milestone', big: String(stones[0]).match(/\b(\d[\d,]*)(st|nd|rd|th)?\b/)?.[1], line: stones.join(' ') });
  const books = (r.recordsBroken || []).filter(x => x.report);
  if (books.length) add('book', { label: 'The Record Book', won: true, line: books.map(x => recordLine(x, getFullTeamName(x.club, x.league))).join(' ') });

  if (r.scoringBar && !isG && !isD && r.scoringBar.total <= mine) {
    const where = leagueWithArticle(r.scoringBar.league || r.league);
    add('race', { label: `You Led ${where} in Scoring`, won: true, big: '1st', line: `Nobody in ${where} scored more than your ${points(mine)}.` });
  }

  add('line', theLine(player));
  add('season', regularSeason(player, r));
  if (story.made && story.ncaaInLine) add('ncaa', { label: 'Making the Tournament', big: r.ncaa.bid === 'auto' ? null : ordinal(r.ncaa.npiRank), line: story.ncaaInLine });
  if (r.bonusLines?.length) {
    const names = r.bonusLines.map(b => b.label);
    add('bonus', { label: 'Your Bonuses', big: formatMoney(r.bonusTotal), line: `On top of your salary, for ${names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`}.` });
  }
  if (r.wasWaived) add('waived', { label: 'Waivers', crest: { team: player.team, league: player.league }, line: `${club(player.team, player.league, true)} claimed you off waivers during the season.` });
  const n = playoffDrought(player.leagueHistory, player.league, player.team);
  if (n >= 2) add('drought', { label: 'Out Again', big: `${n} Years`, line: `${club(player.team, player.league, true)} have missed the playoffs ${WORDS[n] || n} years running.` });
  // His club has already decided not to keep him (see clubVerdict): the second hint, after the one in February.
  const intent = player.storylines?.clubIntent;
  if (intent?.verdict && intent.team === player.team && intent.salary === (player.contract?.salary || 0)) add('next', {
    label: 'Next Season', big: 'July 1',
    line: intent.verdict === 'cap' ? `Your deal is up, and ${club(player.team, 'NHL')} don't have the cap room to pay you what you're worth.`
      : `Your deal is up, and ${club(player.team, 'NHL')} still haven't talked to your agent about a new one.`
  });
  return out;
}

/** The NHL captains who called it a career this summer, but for his own, who has a story. */
export function captainsRetired(player) {
  return retiredThisSummer(player)
    .filter(m => m.letter === 'C' && m.league === 'NHL' && m.age >= 31 && !(player.league === 'NHL' && m.team === player.team))
    .sort((a, b) => b.nhl - a.nhl).slice(0, 2)
    .map(m => ({ name: m.name, crest: { team: m.team, league: 'NHL' }, line: `Retired at ${m.age}, as captain of ${club(m.team, 'NHL')}.${m.nhl > 1 ? ` He played ${m.nhl} seasons in the NHL.` : ''}` }));
}

/** What everybody else won: the scoring race, the best at his position, the best rookie, his rival and his draft class. */
export function roundTheLeague(player, r) {
  const out = [];
  const isG = player.pos === 'G', isD = isDefence(player.pos);
  const mine = (r.g || 0) + (r.a || 0);

  const bar = r.scoringBar;
  if (bar?.name && !isG && !isD && bar.total > mine) {
    const lg = bar.league || r.league;
    out.push({ name: bar.name, crest: bar.team && { team: bar.team, league: lg }, line: `Led ${leagueWithArticle(lg)} in scoring${withClub(bar, lg)}, ${points(bar.total)} to your ${mine}.${knownFrom(bar)}` });
  }
  if (r.topOfHis?.name) {
    const top = r.topOfHis, lg = top.league, trophy = awardsFor(lg)[isG ? 'goalie' : 'dman'];
    const sv = isG && r.shots > 0 ? r.saves / r.shots : null;
    const name = trophy.split(' (')[0], real = /Trophy|Award|Cup/.test(trophy);
    // His was better, over too few games to count.
    const skip = (r.awards || []).includes(trophy) || (isG && (sv == null || pct(sv) >= pct(top.sv)));
    if (!skip) out.push({ name: top.name, crest: top.team && { team: top.team, league: lg }, ...(isG
      ? { line: `Had the best save percentage in ${leagueWithArticle(lg)}${withClub(top, lg)}, ${pct(top.sv)} to your ${pct(sv)}.${knownFrom(top)}` }
      : { img: getAwardImage(trophy), line: `${real ? `Won the ${name.replace(/^The /, '')}` : `Was named ${name}`}${withClub(top, lg)}.${knownFrom(top)}` }) });
  }
  // The rookie award, when it went to someone else. A first NHL season always says.
  if (r.rookieRace?.winner) {
    const rr = r.rookieRace, w = rr.winner;
    out.push({ name: w.name, crest: w.team && { team: w.team, league: 'NHL' }, img: getAwardImage(rr.trophy),
      line: `Won the ${rr.trophy.split(' (')[0]}${withClub(w, 'NHL')}, for ${points(w.pts)} in ${games(w.gp)}.${rr.goalie ? '' : ` You had ${rr.mine || 0}.`}${knownFrom(w)}` });
  }
  const rival = theRival(player, r);
  if (rival) out.push({ name: rival.label, line: rival.line, crest: (r.rival.season.team || r.rival.team) && { team: r.rival.season.team || r.rival.team, league: r.rival.season.league } });
  if (r.classNews) out.push({ name: titled(`Your ${classWord(player)}`), line: r.classNews.line });
  return [...out, ...captainsRetired(player)];
}

