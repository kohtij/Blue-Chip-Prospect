// TRAINING CAMP.
//
// The introduction to someone new around him, and the camp itself, which is
// what hands him to the season.
import { arrivalIntro, arrivalKind, coachIntro, reunionIntro } from '../../utils/lore';
import { howYouKnow } from '../../utils/family';
import { clubKey } from '../../utils/clubs';
import {
  coachFor, coachOpening, ensureClub, inTopOfLineup, playerArchetype, roomFor
} from '../../utils/roster';
import { getFullTeamName, getRole } from '../../utils/appHelpers';
import { withTeamArticle } from '../../utils/format';
import { getOpponentPool, nhlTeams } from '../../data/teams';
import { isDefence } from '../../utils/production';
import { teamStrengthOf } from '../../utils/leagueState';
import { teammatesFrom } from '../../utils/peers';
import { brotherHere } from './relatives';
import { BROTHER_ID, signer, worldMan } from '../../utils/world';

// THE PEOPLE AROUND HIM.
//
// Now and then, at camp, one of them gets a proper introduction: the coach at
// a club he's just joined, or a notable new face in a room he stayed in. One
// at most a summer. See utils/lore.js.
export function campIntroduction({
  CAMP_DONE, currentTeam, done, mark, marks, player, setActiveEvent, setPlayer,
  setScreen
}) {
  if (done < CAMP_DONE && !marks.lore && !player.holdout) {
    mark('lore');
    const team = currentTeam;
    const lg = player.league;
    // The club's room and coach, built now if he's never been there, the same
    // way the season builds them, so the man introduced at camp is the man
    // behind the bench in October.
    let rooms = player.rooms || {};
    let coaches = player.coaches || {};
    let openingCoach = null;
    if (team && (!roomFor(rooms, team, lg) || !coachFor(coaches, team, lg))) {
      const club = ensureClub(player, { teamId: team, league: lg, strength: teamStrengthOf(player.leagueState, team, lg), classmates: teammatesFrom(player.peers, team), find: signer(player) });
      if (club?.fresh) {
        rooms = club.rooms; coaches = club.coaches;
        openingCoach = coachOpening(coachFor(coaches, team, lg), playerArchetype(player));
      }
    }
    const coach = coachFor(coaches, team, lg);
    const lastYear = player.seasonHistory?.[player.seasonHistory.length - 1];
    // The same club, in the same league: the WHL's Giants and the Canucks
    // are both VAN, and a Giant who joined the Canucks had 'stayed'.
    const stayed = lastYear?.team === team && (lastYear?.league || lg) === lg;
    const met = player.storylines?.metCoaches || [];
    const metMen = player.storylines?.metMen || [];
    const coachKey = coach ? `${clubKey(team, lg)}:${coach.name}` : null;
    const clubName = getFullTeamName(team, lg);
    const archetype = playerArchetype(player);

    let lore = null;
    const newMet = coachKey && !met.includes(coachKey) ? [coachKey] : [];
    let newMen = [];
    // Somebody he knows, new to this room or in the one he's just joined.
    const reunited = player.storylines?.reunited || [];
    const familiar = (roomFor(rooms, team, lg)?.men || [])
      .filter(m => m.worldId && m.worldId !== BROTHER_ID && !reunited.includes(m.worldId) && (!stayed || !m.years))
      .map(m => ({ m, how: howYouKnow(player, m) })).filter(x => x.how?.old || x.how?.near <= 20)
      .sort((a, b) => (b.m.gp || 0) - (a.m.gp || 0) || (a.how.near || 0) - (b.how.near || 0))[0];
    const brother = brotherHere({ ...player, team }, roomFor(rooms, team, lg));
    if (brother) lore = brother;
    else if (familiar && Math.random() < 0.75) {
      lore = reunionIntro(familiar.m, familiar.how, { clubName, samePos: familiar.m.pos === player.pos, league: lg });
      newMen = [familiar.m.id];
    } else if (newMet.length && !stayed && Math.random() < 0.55) {
      lore = coachIntro(coach, { clubName, archetype, league: lg });
    } else if (stayed) {
      const room = roomFor(rooms, team, lg);
      const arrivals = (room?.men || []).filter(m => (m.years || 0) === 0 && !metMen.includes(m.id));
      newMen = arrivals.map(m => m.id);
      const order = ['star', 'problem', 'eager', 'reluctant', 'veteran', 'kid'];
      const notable = arrivals.map(m => ({ m, kind: arrivalKind(m, room, player) })).filter(x => x.kind)
        // The kid's story is that the club drafted him.
        .filter(x => x.kind !== 'kid' || lg !== 'NHL' || !x.m.worldId || x.m.draftedBy === team)
        .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind))[0];
      if (notable && Math.random() < 0.4) {
        const pool = (getOpponentPool(lg) || []).filter(t => t.id !== team);
        // Picked from a hash of his whole name. Name length times 31 landed on
        // the same club every time when the pool held 31 others (the Bruins).
        const h = [...notable.m.name].reduce((acc, c) => (acc * 31 + c.charCodeAt(0)) >>> 0, 7);
        // A man of the world came from the club he played for last season, if
        // that was in this league.
        const him = notable.m.worldId ? worldMan(player, notable.m.worldId, notable.m.name) : null;
        const last = him?.season?.league === lg && him.season.team !== team ? { id: him.season.team } : null;
        const from = him ? last : pool.length ? pool[h % pool.length] : null;
        lore = arrivalIntro(notable.m, notable.kind, {
          clubName, fromName: from ? getFullTeamName(from.id, lg) : null, samePos: notable.m.pos === player.pos, league: lg
        });
      }
    }
    setPlayer(p => ({
      ...p, rooms, coaches,
      ...(openingCoach != null ? { relationships: { ...(p.relationships || {}), coach: openingCoach } } : {}),
      storylines: { ...(p.storylines || {}), metCoaches: [...met, ...newMet], metMen: [...metMen, ...newMen].slice(-60), reunited: familiar && !brother ? [...reunited, familiar.m.worldId] : reunited }
    }));
    if (lore) {
      setActiveEvent(lore);
      setScreen('event');
      return;
    }
  }
  return true;
}

// Sent down or called up out of camp: the decision those events lead up to
// has been made and he's been told, so they don't run after it.
export function trainingCamp({
  CAMP_DONE, ctx, currentTeam, done, enterStage, isCurrentlyAmateur, off,
  player, setPlayer, updatedContract
}) {
  if (done < CAMP_DONE && off.campMoved) {
    enterStage(CAMP_DONE);
  } else if (done < CAMP_DONE) {
    // Camp turns on your situation far more than your rating: whether you are
    // walking into a room where you know nobody, playing out the last year of
    // a deal, or wearing the C and setting the tone. These three come before
    // the camps picked by rating and the captaincy.
    //
    // The contract-year camp is held to established players on purpose, so a
    // young fringe player still gets the roster battle that actually describes
    // his camp.
    //
    // "New room" means you did not start last season with this club. That
    // covers both ways of arriving, and it limits itself to one year because
    // next season's history starts here. The two arrivals are not the same
    // experience, though: a player traded at the deadline has already played
    // games in this building, while a July signing has never pulled the
    // sweater on, so the copy differs.
    //
    // It also has to be a room you have never been part of. A prospect sent
    // back to junior, or a player who spent a year with the AHL affiliate, is
    // not new when he comes back to the big club: he has been to this camp. An
    // NHL club and its AHL affiliate count as one organisation, and once the
    // event has run for an organisation it does not run for it again.
    const lastCampSeason = player.seasonHistory?.[player.seasonHistory.length - 1];
    const orgOf = (id) => (nhlTeams.find(t => t.id === id || t.ahlId === id)?.id) || id;
    const knownOrgs = new Set([
      ...(player.storylines?.newRooms || []),
      // Every season before last. Last season is judged on its own below, so a
      // player traded here at the deadline still gets his first full camp.
      ...(player.seasonHistory || []).slice(0, -1)
        .flatMap(s => [s.team, s.tradedTo, ...((s.stints || []).map(x => x?.team))])
    ].filter(Boolean).map(orgOf));
    const isNewRoom = !!lastCampSeason && lastCampSeason.team !== currentTeam && !isCurrentlyAmateur
      && !(player.storylines?.newRooms || []).includes(orgOf(currentTeam))
      && !knownOrgs.has(orgOf(currentTeam))
      && orgOf(lastCampSeason.team) !== orgOf(currentTeam);
    const arrivedMidSeason = !!lastCampSeason && lastCampSeason.tradedTo === currentTeam;
    const isContractYear = (updatedContract?.years || 0) === 1 && player.ovr >= 76 && !isCurrentlyAmateur;
    const isHoldingOut = !!player.holdout || (updatedContract?.role === 'Holdout' && !updatedContract?.holdout && (updatedContract?.years || 0) > 0);

    // A captain's first camp wearing the C is a milestone and always fires. After
    // that it is occasional: an eight-year captain should not get the identical
    // camp eight times, he should mostly get the veteran camp instead.
    const firstCaptainCamp = !player.storylines?.hadCaptainCamp;
    const isCaptainCamp = player.isCaptain && (firstCaptainCamp || Math.random() < 0.3);

    if (isHoldingOut) {
        // An RFA who wouldn't sign his club's offer. They hold his rights, so
        // he can't play anywhere else, and camp goes on without him. What he
        // does with the time is the choice. The GM calls back once the season
        // is under way (see holdoutCall in handleTrain).
        //
        // A save from before this existed may carry the old "Holdout" offer
        // card's contract with no holdout on the player. It's turned into one.
        if (!player.holdout) {
            setPlayer(p => ({ ...p, holdout: { team: currentTeam, league: 'NHL', calls: 0,
              last: { salary: Math.round(((updatedContract?.salary || 900000) * 0.8) / 25000) * 25000, years: Math.max(1, updatedContract?.years || 2), role: getRole(updatedContract?.salary || 900000, { ...p, league: 'NHL' }) } } }));
        }
        const club = getFullTeamName(currentTeam, 'NHL');
        const train = (stats) => ({ action: 'HOLDOUT_TRAIN', actionData: { stats } });
        ctx.setActiveEvent({
            title: '🛑 CAMP OPENS WITHOUT YOU',
            desc: `Training camp opened this morning and your stall is empty. You're holding out for a better deal, and the ${club} still hold your rights, so you can't sign or play anywhere else.\nNobody can stop you training, though. Your agent expects the GM to call again once the season's a couple of weeks old.`,
            choices: [
                {
                    label: 'Rent ice with a skills coach',
                    subLabel: 'Skate every morning at a rink across town.',
                    isRisky: false,
                    feedback: 'You skated every morning with a skills coach at a rink across town. Your hands are sharp. Playing with nobody else on the ice is another thing.',
                    effect: { fanStatus: -5, ovr: 0, rel: { coach: -5 } },
                    ...train({ skating: 1, shooting: 1 })
                },
                {
                    label: 'Live in the gym',
                    subLabel: 'Get stronger and fitter while you wait.',
                    isRisky: false,
                    feedback: 'You spent the fall in a private gym and came out of it in the best shape of your life.',
                    effect: { fanStatus: -5, ovr: 0, rel: { coach: -5 } },
                    ...train({ physicality: 1, stamina: 2 })
                },
                {
                    label: 'Join the unsigned guys\' skate',
                    subLabel: 'A few free agents run scrimmages at a community rink.',
                    isRisky: false,
                    feedback: 'A handful of unsigned veterans run scrimmages at a community rink, and you joined them. It isn\'t NHL pace, but it kept you thinking the game.',
                    effect: { fanStatus: -5, ovr: 0, rel: { coach: -5, teammates: 5 } },
                    ...train({ hockeyIQ: 1, skating: 1 })
                }
            ],
            isOffseasonEvent: true
        });
        enterStage(CAMP_DONE);
        ctx.setScreen('event');
        return;
    }

    if (isNewRoom) {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, newRooms: [...(p.storylines?.newRooms || []), orgOf(currentTeam)] } }));
        ctx.setActiveEvent({
            title: '⛺ A NEW ROOM',
            // How he got here, so "you signed here in July" is only said to a
            // player who did.
            desc: (() => {
              const via = player.arrivedVia;
              const signedThisSummer = via?.how === 'signed' && via.team === currentTeam && via.season === (player.stats?.seasonsPlayed || 0);
              const drafted = [player.draftTeam, player.rights].includes(currentTeam);
              const club = (start) => withTeamArticle(getFullTeamName(currentTeam, player.league), player.league, start);
              if (arrivedMidSeason) return `You came over at the deadline and finished the year here, but a handful of games isn't the same as a camp. This is the first time you get the system from day one, with the room watching how you handle it.`;
              if (signedThisSummer) return `You signed here in July and you've never pulled this sweater on. You walk into a room where you know nobody, and the system on the whiteboard isn't the one you spent years learning.\nHow you carry yourself this week decides where you start the season.`;
              if (drafted) return `${club(true)} drafted you, and this is your first camp as one of their players. The veterans know your name and not much else. How you carry yourself this week decides where you start the season.`;
              return `It's your first camp with ${club()}. You walk into a room where you know nobody, and the system on the whiteboard isn't the one you're used to. How you carry yourself this week decides where you start the season.`;
            })(),
            choices: [
                {
                  label: 'Keep your head down and learn the system',
                  subLabel: 'Ask questions, take notes, and let the hockey speak later.',
                  isRisky: false,
                  feedback: 'A quiet first professional camp. The staff noticed you were the player who asked the most questions.',
                  effect: { fanStatus: 5, ovr: 0, rel: { coach: 12, teammates: 15 } }
                },
                {
                  label: 'Announce yourself',
                  subLabel: 'Be the best player on the ice from day one, whatever the room thinks.',
                  isRisky: true,
                  successChance: 0.55,
                  successFeedback: 'You were the best player on the ice from the first whistle. The room knows exactly who you are now.',
                  successEffect: { fanStatus: 35, ovr: 1, rel: { coach: 20, teammates: 10 } },
                  failFeedback: 'You ran a veteran in a no-contact drill trying to make a point. The room went cold on you.',
                  failEffect: { fanStatus: -10, ovr: 0, rel: { teammates: -25, coach: -5 } }
                }
            ],
            isOffseasonEvent: true
        });
        enterStage(CAMP_DONE);
        ctx.setScreen('event');
        return;
    }

    if (isCaptainCamp) {
        setPlayer(p => ({ ...p, storylines: { ...p.storylines, hadCaptainCamp: true } }));
        ctx.setActiveEvent({
            title: '⛺ THE CAPTAIN\'S CAMP',
            desc: `You wear the C. The room takes its temperature from your attitude and outlook, and the staff want to know what kind of year this is going to be before the first puck drops.`,
            choices: [
                {
                  label: 'Address the room',
                  subLabel: 'Say your piece on day one and set the standard out loud.',
                  isRisky: false,
                  feedback: 'Short, direct, and nobody looked at their skates. The room stood a little taller afterwards.',
                  effect: { fanStatus: 20, ovr: 0, rel: { teammates: 25, coach: 12 } }
                },
                {
                  label: 'Lead on the ice instead',
                  subLabel: 'First one on, last one off, every single day. No speeches.',
                  isRisky: true,
                  successChance: 0.70,
                  successFeedback: 'First on and last off for two straight weeks. Nobody needed a speech after that.',
                  successEffect: { fanStatus: 45, ovr: 1, rel: { teammates: 20, coach: 15 } },
                  failFeedback: 'You ran yourself into the ground before the season even started and arrived at opening night already tired.',
                  failEffect: { fanStatus: -5, ovr: -1, rel: { coach: -5 } }
                }
            ],
            isOffseasonEvent: true
        });
        enterStage(CAMP_DONE);
        ctx.setScreen('event');
        return;
    }

    if (isContractYear) {
        ctx.setActiveEvent({
            title: '⛺ PLAYING FOR A CONTRACT',
            desc: `This is the last year of your deal. Every shift of camp is watched by your own management and by scouts from clubs who would happily sign you away from them.`,
            choices: [
                {
                  label: 'Lean on what got you here',
                  subLabel: 'Play your game, show them the player they already know they\'re paying for.',
                  isRisky: false,
                  feedback: 'No surprises, no mistakes. You looked exactly like the player your next contract is based on.',
                  effect: { fanStatus: 10, ovr: 0, rel: { coach: 10 } }
                },
                {
                  label: 'Show them a new dimension',
                  subLabel: 'Unveil the part of your game you worked on all summer, and risk looking lost doing it.',
                  isRisky: true,
                  successChance: 0.55,
                  successFeedback: 'You showed them something nobody knew you had. Your agent\'s phone started ringing before camp even broke.',
                  successEffect: { fanStatus: 40, ovr: 1, rel: { coach: 20, media: 15 } },
                  failFeedback: 'You looked uncomfortable all week doing something that isn\'t your game, and the staff noticed.',
                  failEffect: { fanStatus: -15, ovr: -1, rel: { coach: -15 } }
                }
            ],
            isOffseasonEvent: true
        });
        enterStage(CAMP_DONE);
        ctx.setScreen('event');
        return;
    }

    // A veteran of the league: ten seasons in it. A young star gets the
    // ordinary camp, however good he is.
    const seasonsInLeague = (player.seasonHistory || []).filter(s => s.league === player.league && (s.games || 0) > 0).length;
    const isVeteran = seasonsInLeague >= 10;
    // A star who isn't a veteran yet still isn't fighting for a roster spot,
    // so he gets the same kind of camp, told as what he is: a player the team
    // is built around.
    //
    // Nor is a player already in the top of the lineup. The camp battle is a
    // fight for the last spot, so a first- or second-line forward, a top-four
    // defenceman or the starting goalie stays out of it. Read off the room
    // where there is one (at most one man ahead of him at his own position,
    // none for a goalie) and off the role his rating and contract say he has
    // where there isn't.
    const topOfLineup = inTopOfLineup(player, getRole);
    const isEstablished = isVeteran || player.ovr >= 85 || topOfLineup;

    if (isEstablished) {
        ctx.setActiveEvent({
            title: isVeteran ? '⛺ VETERAN TRAINING CAMP' : '⛺ TRAINING CAMP',
            desc: !isVeteran
              ? `You come into camp as one of the players this team is built around. The coaches aren't asking whether you make it, they're asking how much better you've got over the summer.`
              : `It's your ${(n => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : ({ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th')}`)(seasonsInLeague + 1)} camp in this league. The coaches know what you bring, and the rookies are watching how you go about it.`,
            choices: [
                {
                  label: 'Pace yourself',
                  subLabel: 'Play it safe to stay fresh for opening night, and avoid a reckless injury.',
                  isRisky: false,
                  feedback: 'You got through camp without a scratch and were fresh for opening night.',
                  effect: { fanStatus: 10, ovr: 0 }
                },
                {
                  label: 'Dominate scrimmages',
                  subLabel: 'Go flat out from the first day to set the tone. You could pull something.',
                  isRisky: true,
                  successChance: 0.75,
                  successFeedback: 'Nobody could handle you in camp, and the papers are calling for a career year.',
                  successEffect: { fanStatus: 50, ovr: 1, rel: { coach: 15 } },
                  // A tweak in camp costs him the rest of camp, not a point of
                  // rating for the season.
                  failFeedback: 'You went flat out in the first scrimmage and tweaked something. You watched the rest of camp from the stands.',
                  failEffect: { fanStatus: -5, ovr: 0, rel: { coach: -5 } }
                }
            ],
            isOffseasonEvent: true
        });
    } else {
        let campTitle, campDesc, riskyLabel, riskySubLabel, riskySuccess, riskyFail, safeLabel, safeSubLabel, safeFeedback;

        if (player.pos === 'G') {
            campTitle = '⛺ CREASE BATTLE';
            campDesc = 'Camp has opened with two goalies and one starting job, and you\'re one of the two.';
            riskyLabel = 'Battle for the Starting Job';
            riskySubLabel = 'Push hard to win the starting net outright.';
            riskySuccess = 'You outplayed him in camp and won the starting job.';
            riskyFail = 'You let in too many soft goals during scrimmages. The coach named you the backup.';
            safeLabel = 'Accept Backup Duty';
            safeSubLabel = 'Settle into a steady backup role without the pressure.';
            safeFeedback = 'You played a quiet, mistake-free camp and accepted the backup role behind the veteran.';
        } else if (isDefence(player.pos)) {
            campTitle = '⛺ BLUE LINE BATTLE';
            campDesc = 'Training camp has opened, and there\'s an open spot in the top-4 defensive pairings. You\'re locked in a fierce battle for those crucial minutes.';
            riskyLabel = 'Battle for a Top-4 Spot';
            riskySubLabel = 'Push hard to crack the top-4 pairing.';
            riskySuccess = 'You were the best defenceman in camp and earned a top-four spot.';
            riskyFail = 'You got burned a few times in scrimmages. The coach bumped you down to the bottom pairing.';
            safeLabel = 'Accept a Bottom-Pairing Role';
            safeSubLabel = 'Settle into a safer bottom-pairing role.';
            safeFeedback = 'You played a quiet, mistake-free camp and slotted into a safe, third-pairing role.';
        } else {
            campTitle = '⛺ TRAINING CAMP BATTLE';
            campDesc = 'Training camp has opened, and the coach is looking for someone to step up into a top-6 scoring role. You\'re locked in a fierce roster battle.';
            riskyLabel = 'Battle for a Top-6 Spot';
            riskySubLabel = 'Push hard to crack the top-6 lineup.';
            riskySuccess = 'You clicked with the top-six forwards in camp and earned a place among them.';
            riskyFail = 'You forced too many plays and turned the puck over. The coach bumped you down to the checking line.';
            safeLabel = 'Accept a Bottom-6 Role';
            safeSubLabel = 'Settle into a safer bottom-six role.';
            safeFeedback = 'You played a quiet, mistake-free camp and accepted a gritty checking role at the bottom of the lineup.';
        }

        ctx.setActiveEvent({
            title: campTitle,
            desc: campDesc,
            choices: [
                {
                  label: riskyLabel,
                  subLabel: riskySubLabel,
                  isRisky: true,
                  successChance: 0.50,
                  successFeedback: riskySuccess,
                  successEffect: { fanStatus: 20, ovr: 1, rel: { coach: 20 } },
                  failFeedback: riskyFail,
                  failEffect: { fanStatus: -10, ovr: -1, rel: { coach: -15 } },
                  action: 'ROUTE_MINIGAME',
                  // The camp battle for his position, which is the only place
                  // the camp battles are played.
                  actionData: player.pos === 'G' ? 'camp_battle_g' : isDefence(player.pos) ? 'camp_battle_d' : 'camp_battle'
                },
                {
                  label: safeLabel,
                  subLabel: safeSubLabel,
                  isRisky: false,
                  feedback: safeFeedback,
                  effect: { fanStatus: 0, ovr: 0, rel: { coach: 5 } }
                }
            ],
            isOffseasonEvent: true
        });
    } // Closes the if (isEstablished) / else block

    // Route to the event screen, and mark the offseason finished: the next visit
    // falls through to the preseason hand-off at the bottom.
    enterStage(CAMP_DONE);
    ctx.setScreen('event');
    return;

  } // closes the CAMP stage
  return true;
}
