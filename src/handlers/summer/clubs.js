// THE SUMMER AROUND HIM.
//
// The front offices, promotion and relegation in Europe, and the rooms and
// coaches at every club he knows.
import { advanceFrontOffices, ensureFrontOffices } from '../../utils/frontOffice';
import { clubKey } from '../../utils/clubs';
import { coachBackground } from '../../utils/lore';
import { coachFor, coachOpening, playerArchetype, summerAtClubs } from '../../utils/roster';
import { getFullTeamName } from '../../utils/appHelpers';
import { howYouKnow } from '../../utils/family';
import { leagueWithArticle, withTeamArticle } from '../../utils/gameHelpers';
import { runProRel } from '../../utils/proRel';
import { seasonYear } from '../../utils/season';
import { teamStrengthOf } from '../../utils/leagueState';
import { signer } from '../../utils/world';

// THE FRONT OFFICES.
//
// Every owner looks at his season and decides whether the general manager
// keeps his job. The player only hears about the clubs that matter to him: the
// one he plays for and the one holding his rights. See utils/frontOffice.js.
// He hears about his own club's summer on the cap as well, which was settled
// when the season ended (see utils/capSheets.js).
export function frontOffices({
  mark, marks, officeNow, player, setPlayer, setSeasonEvents
}) {
  if (!marks.offices) {
    const year = seasonYear(player);
    const summerOffice = advanceFrontOffices(
      ensureFrontOffices(player.frontOffice, player.leagueState, year),
      player.leagueState, year
    );
    officeNow = summerOffice.office;
    mark('offices');
    setPlayer(p => ({ ...p, frontOffice: summerOffice.office }));
    // His own NHL club, or the club holding his rights while he plays
    // somewhere else. Once he's in the NHL, rights left over from an old club
    // are stale, and that club's front office is nothing to him.
    const mineNow = new Set([player.league === 'NHL' ? player.team : player.rights].filter(Boolean));
    const news = summerOffice.changes.filter(ch => mineNow.has(ch.teamId)).map(ch => {
      const club = withTeamArticle(getFullTeamName(ch.teamId, 'NHL'), 'NHL', true);
      const seasons = `${ch.tenure} ${ch.tenure === 1 ? 'season' : 'seasons'}`;
      const what = ch.fired
        ? `${club} fired their general manager, ${ch.out}, after ${seasons} in charge. ${ch.in} takes over.`
        : `${ch.out} stepped down as general manager of ${withTeamArticle(getFullTeamName(ch.teamId, 'NHL'), 'NHL')} after ${seasons}. ${ch.in} takes over.`;
      const drafter = ch.teamId === player.rights && player.team !== player.rights && player.draftNight?.gm === ch.out
        ? ` ${ch.out} was the general manager who drafted you. Your rights now belong to a general manager who doesn't know what kind of person you are off the ice.`
        : '';
      return {
        club: player.league === 'NHL' && ch.teamId === player.team ? ch.teamId : null,
        title: '🗂️ THE FRONT OFFICE',
        feedback: what + drafter,
        effect: { fanStatus: 0, ovr: 0, money: 0 }
      };
    });
    const cap = capNews(player);
    if (cap) news.push(cap);
    if (news.length) setSeasonEvents(prev => [...prev, ...news]);
  }
  return { officeNow };
}

// What the cap did to his NHL club this summer, when it touched the players
// who matter: the stars, and a contract moved to get under it.
function capNews(player) {
  if (player.league !== 'NHL' || !player.team) return null;
  const hist = player.leagueHistory;
  const moves = (hist?.seasons?.[hist.latest]?.NHL?.capMoves || []).filter(m => m.team === player.team);
  const name = (id) => withTeamArticle(getFullTeamName(id, 'NHL'), 'NHL');
  const club = withTeamArticle(getFullTeamName(player.team, 'NHL'), 'NHL', true);
  const lines = [];
  for (const m of moves) {
    const star = m.tier === 'superstar' || m.tier === 'star';
    if (m.kind === 'raise' && star) {
      lines.push(m.tier === 'superstar'
        ? `${club} paid their best young player. His entry-level deal is done, and the new one runs eight years at the top of the market.`
        : `${club} gave one of their young stars his first big contract now that his entry-level deal is done.`);
    } else if (m.kind === 'left' && star) {
      lines.push(m.other
        ? `${club} lost one of their stars in free agency. He signed with ${name(m.other)}.`
        : `${club} lost one of their stars in free agency.`);
    } else if (m.kind === 'signed' && star) {
      lines.push(`${club} signed a star in free agency, away from ${name(m.other)}.`);
    } else if (m.kind === 'casualty') {
      lines.push(m.other
        ? `${club} were over the cap and moved a contract to ${name(m.other)} to get under it.`
        : `${club} were over the cap and had to let a contract go to get under it.`);
    }
  }
  if (!lines.length) return null;
  return {
    club: player.team,
    title: '💰 THE CAP',
    feedback: lines.slice(0, 3).join(' '),
    effect: { fanStatus: 0, ovr: 0, money: 0 }
  };
}

// PROMOTION AND RELEGATION.
//
// Clubs in Sweden, Finland, Germany, Switzerland and Norway go up and down
// between tiers. Every league's is settled here, once a summer, and his own
// club's move, if it has one, is put to him. See utils/proRel.js.
export function promotionAndRelegation({
  mark, marks, off, player, setActiveEvent, setPlayer, setScreen,
  setSeasonEvents
}) {
  if (!marks.proRel) {
    mark('proRel');
    const summer = seasonYear(player);
    const pr = runProRel({
      summer,
      leagueState: player.leagueState,
      moves: player.clubMoves,
      me: { team: player.team, league: player.league, standing: off.standing, title: !!off.wonTitle }
    });
    setPlayer(p => ({ ...p, clubMoves: pr.moves }));
    if (pr.news.length) {
      setSeasonEvents(prev => [...prev, ...pr.news.map(text => ({
        title: '🔁 PROMOTION AND RELEGATION', feedback: text, effect: { fanStatus: 0, ovr: 0, money: 0 }
      }))]);
    }
    if (pr.mine) {
      const club = getFullTeamName(player.team, player.league);
      const where = leagueWithArticle(pr.mine.to);
      const move = { action: 'CLUB_LEAGUE_MOVE', actionData: { league: pr.mine.to } };
      const expiring = !(player.contract?.years > 0);
      if (pr.mine.dir === 'up') {
        setActiveEvent({
          title: '⬆️ PROMOTED', to: pr.mine.to,
          desc: `${club} won promotion. Next season they play in ${where}, and so do you.${expiring ? ' Your contract is up, so the club will have to sign you again first.' : ''}`,
          choices: [{
            label: 'Go up with them',
            subLabel: 'Better teams every night, and more people watching.',
            isRisky: false,
            feedback: `You celebrated promotion with the fans. Next season is a step up for everyone in the room.`,
            effect: { fanStatus: 20, ovr: 0, money: 0, rel: { teammates: 5 } },
            ...move
          }],
          isOffseasonEvent: true
        });
      } else {
        setActiveEvent({
          title: '⬇️ RELEGATED', to: pr.mine.to,
          desc: expiring
            ? `${club} are going down to ${where}. Your contract is up, so where you play next season is decided in free agency.`
            : `${club} are going down to ${where}. The club wants to keep the group together and come straight back up, and you're under contract for ${player.contract.years === 1 ? 'one more year' : `${['two', 'three', 'four', 'five'][player.contract.years - 2] || player.contract.years} more years`}.`,
          choices: expiring ? [{
            label: 'See what free agency brings',
            subLabel: 'Your club can still make you an offer.',
            isRisky: false,
            feedback: 'You thanked the fans and left the next move to your agent.',
            effect: { fanStatus: 0, ovr: 0, money: 0 },
            ...move
          }] : [
            {
              label: 'Stay and get them back up',
              subLabel: `Play in ${where} and be one of the best players in it.`,
              isRisky: false,
              feedback: "You told the club you're staying. The fans won't forget it.",
              effect: { fanStatus: 15, ovr: 0, money: 0, rel: { coach: 8, teammates: 8 } },
              ...move
            },
            {
              label: 'Ask for a move',
              subLabel: 'Your agent looks for a club in a top league.',
              isRisky: false,
              feedback: 'You asked to leave. The club agreed to let you go rather than keep a player who wants out.',
              effect: { fanStatus: -15, ovr: 0, money: 0, rel: { coach: -10 } },
              action: 'RELEGATION_EXIT', actionData: { league: pr.mine.to }
            }
          ],
          isOffseasonEvent: true
        });
      }
      setScreen('event');
      return;
    }
  }
  return true;
}

// THE SUMMER, AT EVERY CLUB HE KNOWS.
//
// Rooms age: a year on everybody, the worn-out ones gone, a replacement in
// for whoever left, and the captaincy passed on if the captain was one of
// them. Coaches survive the summer or do not, and a new one does not inherit
// the old one's opinion, which is the entire reason a firing matters. A
// player can spend two years being the wrong sort of player for the man
// behind the bench and then watch that man replaced by somebody who likes
// what he is. See utils/roster.js.
export function clubsAndCoaches({
  barrenYears, boughtOut, isTheGuy, mark, marks, player, setActiveEvent,
  setPlayer, setScreen, setSeasonEvents
}) {
  if (!marks.clubs) {
  const summer = summerAtClubs(player, {
    strengthOf: (id, league) => teamStrengthOf(player.leagueState, id, league),
    barrenYears,
    fanPressure: isTheGuy && barrenYears >= 3,
    // Titles at this club in the last three seasons.
    recentTitles: (player.seasonHistory || []).slice(-3).filter(s => s.titleWon && s.team === player.team).length,
    find: signer(player)
  });
  const myFiring = summer.fired.find(f => f.mine) || null;
  mark('clubs');
  // Who left his room and who passed him in it, for the recap.
  // The one who passed him may be somebody he knows.
  const news = (summer.news || []).map(({ man, ...n }) => {
    const how = howYouKnow(player, man);
    return how ? { ...n, feedback: `${n.feedback} ${how.line}` } : n;
  });
  if (news.length) setSeasonEvents(prev => [...prev, ...news]);
  setPlayer(p => {
    const next = { ...p, rooms: summer.rooms, coaches: summer.coaches };
    if (myFiring) {
      // Introduced here, so camp doesn't introduce him a second time.
      next.storylines = { ...(p.storylines || {}), metCoaches: [...(p.storylines?.metCoaches || []), `${clubKey(p.team, p.league)}:${coachFor(summer.coaches, p.team, p.league)?.name}`] };
      // A new voice, and a new opinion of him formed from scratch. The system
      // he plays decides most of where it starts.
      next.relationships = {
        ...(p.relationships || {}),
        coach: coachOpening(coachFor(summer.coaches, p.team, p.league), playerArchetype(p))
      };
    }
    return next;
  });

  if (myFiring && !boughtOut) {
    const incoming = coachFor(summer.coaches, player.team, player.league);
    const mine = playerArchetype(player);
    setActiveEvent({
      title: '📋 A NEW VOICE BEHIND THE BENCH',
      // Who the new man is: where he played, how he coaches, what his last
      // players thought of him. See utils/lore.js.
      desc: myFiring.left
        ? `${myFiring.out} stepped away on the first Monday of the summer. He said he'd won what he came to win and wanted to go out on top.\n${myFiring.in} has the job. ${coachBackground(incoming, mine)}`
        : `${myFiring.out} was let go on the first Monday of the summer.\n${myFiring.in} has the job. ${coachBackground(incoming, mine)}`,
      choices: [
        { label: 'Go and see him', subLabel: 'Get in front of the new man before camp and find out where you stand.', isRisky: false, feedback: 'You went to the rink in July and sat in his office for an hour. Whatever else happens, he knows your name and what you want.', effect: { fanStatus: 0, ovr: 0, rel: { coach: 10 } } },
        { label: 'Wait for camp like everybody else', subLabel: 'Let the work do the talking in September.', isRisky: false, feedback: 'You stayed away all summer and turned up in September with everyone else.', effect: { fanStatus: 0, ovr: 1 } }
      ],
      isOffseasonEvent: true
    });
    setScreen('event');
    return;
  }
  }
  return true;
}
