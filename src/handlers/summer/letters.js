// THE LETTERS.
//
// A C or an A, handed out in September for the season about to start.
import { getFullTeamName } from '../../utils/appHelpers';
import { isCorePlayer } from '../../utils/rosterMoves';
import { juniorLeagues } from '../../data/teams';
import { nhlSeasonsOf, withTeamArticle } from '../../utils/gameHelpers';
import { captainMaterial, roomFor } from '../../utils/roster';

// ==========================================
// THE LEADERSHIP GROUP (Alternate Captain)
// ==========================================
// A letter is handed out in September, for the season about to start.
//
// Whether the room is yours decides it. A player who was traded, claimed or
// signed somewhere new in the summer does not walk into a strange dressing
// room wearing a letter, however good he is, so the club has to be one he
// actually played a season for.
// A LETTER IN JUNIOR.
//
// A junior C goes to the best player in the room once he's been there a
// season and is eighteen, or sooner for a generational talent; an A to
// anyone among its best three. He has to have played most of last season
// with this club.
export function letters({
  done, enterStage, LETTER, player, setActiveEvent, setPlayer, setScreen
}) {
  const JUNIOR_LETTERS = [...juniorLeagues, 'NCAA'];
  if (done < LETTER && JUNIOR_LETTERS.includes(player.league) && !player.isCaptain && player.pos !== 'G') {
    const hist = player.seasonHistory || [];
    const lastSeason = hist[hist.length - 1];
    const sameRoom = lastSeason?.team === player.team && (lastSeason?.games || 0) >= 30;
    const skaters = ((roomFor(player.rooms, player.team, player.league)?.men) || [])
      .filter(m => m.pos !== 'G').map(m => m.ovr || 0).sort((a, b) => b - a);
    const gen = !!player.isGenerational;
    const age = player.age || 17;
    const top = (player.ovr || 0) >= (skaters[0] ?? 0);
    const topThree = (player.ovr || 0) >= (skaters[2] ?? 0);
    const wantsC = top && (age >= 18 || gen) && (player.relationships?.coach ?? 50) >= 55;
    const wantsA = !player.isAlternate && topThree && age >= 17;
    const odds = wantsC ? (gen ? 0.85 : 0.55) : (gen ? 0.9 : 0.5);
    if (sameRoom && (wantsC || wantsA) && Math.random() < odds) {
      const clubName = withTeamArticle(getFullTeamName(player.team, player.league), player.league);
      setActiveEvent(wantsC ? {
        title: '👑 THE CAPTAINCY',
        desc: `The coach called you into his office before the first skate of camp. The room voted over the summer, and it wasn't close: he wants the "C" on your sweater for ${clubName} this season.`,
        choices: [
          { label: 'Wear the C', subLabel: 'Lead the room from the first day of camp.', isRisky: false, feedback: "You're the captain. The letter goes on before the opener.", effect: { fanStatus: 30, ovr: 1, rel: { coach: 15, teammates: 15 } }, action: 'MAKE_CAPTAIN' },
          { label: 'Ask him to give it to an older player', subLabel: 'Lead without the letter for one more year.', isRisky: false, feedback: 'You turned the C down. The older players noticed, and the room was yours anyway.', effect: { fanStatus: 10, ovr: 0, rel: { teammates: 20 } } }
        ],
        isOffseasonEvent: true
      } : {
        title: '🅰️ THE LEADERSHIP GROUP',
        desc: `The coach caught you after the first skate of camp. You're one of the best players in this room and the young ones watch everything you do. He wants an "A" on your sweater this season.`,
        choices: [
          { label: 'Accept the responsibility', subLabel: 'Wear the letter and set the tone from the first day.', isRisky: false, feedback: "You're an alternate captain. The letter goes on before the opener.", effect: { fanStatus: 15, ovr: 1, rel: { coach: 10, teammates: 10 } }, action: 'MAKE_ALTERNATE' },
          { label: 'Tell him to give it to someone else', subLabel: 'Pass it to a teammate who has waited longer for it.', isRisky: false, feedback: 'You turned the letter down. The room noticed that too.', effect: { fanStatus: 5, ovr: 0, rel: { teammates: 15 } } }
        ],
        isOffseasonEvent: true
      });
      enterStage(LETTER);
      setScreen('event');
      return;
    }
  }

  // THE C IN THE NHL. A club doesn't leave its best player without one for
  // long: once he's been there a while and the room would have him
  // (captainMaterial), the coach asks. The vote and the torch are other roads.
  if (done < LETTER && player.league === 'NHL' && !player.holdout && !player.isCaptain) {
    const hist = player.seasonHistory || [], last = hist.at(-1);
    const room = roomFor(player.rooms, player.team, 'NHL');
    const best = (player.ovr || 0) >= Math.max(0, ...(room?.men || []).filter(m => m.pos !== 'G').map(m => m.ovr || 0));
    const here = hist.filter(s => s.team === player.team && s.league === 'NHL').length;
    const star = best && (player.ovr || 0) >= 84;
    if (last?.team === player.team && (last.games || 0) >= 30 && here >= (player.isGenerational ? 2 : star ? 3 : 5)
        && (player.relationships?.coach ?? 50) >= 50 && captainMaterial(player, room, 'NHL')
        && Math.random() < (star ? 0.4 : 0.12) + (player.isAlternate ? 0.1 : 0)) {
      setActiveEvent({
        title: '👑 THE CAPTAINCY',
        desc: `The coach and the GM asked you to come in a day before camp. The captain's job is open, they've talked to the older players, and the same name came back from all of them. They want you to wear the "C".`,
        choices: [
          { label: 'Wear the C', subLabel: 'Take the room, and everything that comes with it.', isRisky: false, feedback: `You said yes before he'd finished asking.`, effect: { fanStatus: 60, ovr: 1, rel: { coach: 15, teammates: 15 } }, action: 'MAKE_CAPTAIN' },
          { label: 'Say it should be somebody else', subLabel: 'Stay the best player in the room and let another man do the talking.', isRisky: false, feedback: 'You gave them a name, and they went with it. He came by your stall to say thanks.', effect: { fanStatus: 0, ovr: 0, rel: { teammates: 20 } } }
        ],
        isOffseasonEvent: true
      });
      enterStage(LETTER);
      setScreen('event');
      return;
    }
  }

  if (done < LETTER && !player.holdout && !player.isCaptain && !player.isAlternate && !player.storylines?.alternateGiven) {
    const hist = player.seasonHistory || [];
    const lastSeason = hist[hist.length - 1];
    const sameRoom = lastSeason?.team === player.team && (lastSeason?.games || 0) >= 30;
    const trust = player.relationships?.coach ?? 50;
    // NHL seasons, not seasons of any kind: junior years don't count toward
    // the three a letter needs.
    const proSeasons = nhlSeasonsOf(player);

    // A good year in front of the people voting on it helps; a bad one does not
    // rule it out, because a letter is about the room, not the scoresheet.
    const earnedIt = (lastSeason?.rating || 0) >= 7.0 || lastSeason?.titleWon || (player.fanStatus || 0) >= 500;
    // A club that drafted a generational talent is building the room around
    // him and the letter follows sooner, which is what every organisation
    // that has ever had one actually does. It is not a free pass: he still
    // has to have the coach, the room and a season in it behind him, and the
    // two-year head start is what the status is worth.
    const gen = !!player.isGenerational;
    // A first-round pick the club drafted and has built around. Clubs put a
    // letter on that player early (mid-twenties, often sooner), so two seasons
    // in the room and a core player's rating are enough for him.
    const core = isCorePlayer(player);
    const base = trust >= 80 ? 0.45 : trust >= 70 ? 0.30 : 0.18;
    const odds = gen ? Math.min(0.80, base * 1.75) : core ? Math.min(0.65, base * 1.5) : base;
    const minSeasons = gen ? 1 : core ? 2 : 3;
    const minOvr = core ? 78 : 82;
    // Nobody that good is asked how he gets on with the coach first.
    const star = (player.ovr || 0) >= 86;
    const minTrust = star ? 45 : core ? 60 : 65;

    if (player.league === 'NHL' && proSeasons >= minSeasons && trust >= minTrust && player.ovr >= minOvr
        && sameRoom && earnedIt && Math.random() < (star ? Math.max(0.55, odds) : odds)) {
      setPlayer(p => ({ ...p, storylines: { ...p.storylines, alternateGiven: true } }));
      setActiveEvent({
        title: '🅰️ THE LEADERSHIP GROUP',
        desc: `Camp opened this morning and the coach pulled you into his office before the first skate. He likes your work in the room and the way the young guys follow you around. He wants an "A" on your sweater for the season ahead.`,
        choices: [
          { label: 'Accept the responsibility', subLabel: 'Wear the letter and set the tone from the first day of camp.', isRisky: false, feedback: 'You\'re an alternate captain. The letter goes on the sweater before the opener.', effect: { fanStatus: 25, ovr: 1, rel: { coach: 15, teammates: 15 } }, action: 'MAKE_ALTERNATE' },
          { label: 'Tell him to give it to someone else', subLabel: 'Pass it to a teammate who has waited longer for it.', isRisky: false, feedback: 'You turned the letter down and told him to give it to someone who had waited longer. The room noticed that too.', effect: { fanStatus: 10, ovr: 0, rel: { teammates: 20 } } }
        ],
        isOffseasonEvent: true
      });
      enterStage(LETTER);
      setScreen('event');
      return;
    }
  }
  return true;
}
