// THE SEASON.
//
// simulateSeason plays a year (or a stretch of one) for the player and
// everything around him, with where he plays and how much he improves.
import { nhlTeams, chlLeagues, whlTeams, qmjhlTeams, juniorLeagues, euroLeagues, LEAGUE_CONFIG, getOpponentPool, ahlTeams, EXTRA_LEAGUES } from '../data/teams';
import { playedInLeagues, clubOf, withClub } from './clubs';
import { waiverExempt } from './waivers';
import { roomFor, depthAhead, lineEffect } from './roster';
import { teamStrengthOf } from './leagueState';
import { closeSeason } from './leagueYear';
import { recordTitle } from './titles';
import { gaussianNoise, iceTime, zoneStarts, zoneEffect, ageFactor, seasonForm, curvesFor, goalieAgeAdjust, isDefence, soften, formReading, D_TOI_REF, shotsOnGoal, faceoffs, penaltyMinutes, paceOf, rateSeason } from './production';
import { ncaaSelection } from './ncaaTournament';
import { capFor, seasonYear } from './season';
import { majorCount, payRate, priceOf } from './contracts';
import { centralScouting } from './draftNight';
import { leadersOf, nextSummer, playSeason, settleSeason } from './world';
import { advancePeers, ensureClass, scoringBar, goalieBar, dmanBar, classNews, findRival, playerCareerValue, rivalOf, rivalWhy } from './peers';
import { claimRecords, advanceRecords } from './records';
import { declineMods, softenColdCarry, staffGrowth } from './staff';
import { salaryParts, earnedBonuses } from './bonuses';
import { getActiveStat, recomputeOvr, cap } from './rating';
import { resolveRole } from './role';
import { clubPerksHere } from './clubPerks';
import { onNhlContract } from './eligibility';
import { _computeAwards, nationalAward, rookieRace } from './seasonAwards';
import { statBucketOf, careerMilestones } from './careerStats';
import { fanGain, fanFade } from './fame';
import { archetypeTraits } from '../data/archetypes';

// Takes the whole player, because his archetype decides where his growth stops.
function _computeProgressionDelta({ player, trainingEffect, rating, newAge, decline }) {
  const st = {
    shooting:    trainingEffect.shooting    || 0,
    skating:     trainingEffect.skating     || 0,
    stamina:     trainingEffect.stamina     || 0,
    hockeyIQ:    trainingEffect.hockeyIQ    || 0,
    physicality: trainingEffect.physicality || 0
  };

  // WHERE HIS ARCHETYPE STOPS HIM GROWING. Past the cap a rating takes no
  // more gains, though it can still fall. See data/archetypes.js.
  const { caps } = archetypeTraits(player.archetype, player.pos);
  for (const [stat, ceiling] of Object.entries(caps)) {
    if ((player[stat] ?? 0) >= ceiling) st[stat] = Math.min(0, st[stat]);
  }

  // How much a player improves, by age first and performance second.
  //
  // A teenager develops nearly regardless, because he is nineteen. A man of
  // twenty-six improves only if he has earned it.
  let pointsToDistribute = 0;
  // A teenager improves because he is a teenager, whatever the scoresheet
  // says, so the floor here is one point rather than zero. A fourth-line
  // nineteen-year-old getting hard minutes is still learning the league.
  if (newAge <= 21) pointsToDistribute = rating >= 7.0 ? 2 : 1;
  else if (newAge <= 25) pointsToDistribute = rating >= 8.0 ? 2 : rating >= 5.5 ? 1 : 0;
  else if (newAge <= 28) pointsToDistribute = rating >= 7.0 ? 1 : 0;

  const statsToUpgrade = ['shooting', 'skating', 'stamina', 'hockeyIQ', 'physicality'];
  for (let i = 0; i < pointsToDistribute; i++) {
    const s = statsToUpgrade[Math.floor(Math.random() * statsToUpgrade.length)];
    st[s]++;
  }

  // THE AGING CURVE. This took 0.4 a year and never stopped growing, which
  // made an 85 overall at thirty a 72 at thirty-five and a fringe player at
  // thirty-seven, and ran every attribute to nothing by forty. Real stars
  // fade more slowly than that. Now it's 0.24 a year, levelling off at
  // thirty-eight: the same 85 is about 79 at thirty-five, 72 at
  // thirty-seven and high 50s at forty. The summer decline in
  // advanceToOffseason comes on top.
  if (newAge >= 31) {
    const agePenalty = Math.min(1.8, (newAge - 30) * 0.24);
    
    st.skating     -= Math.floor((4 * agePenalty) * decline.skating);
    st.stamina     -= Math.floor((5 * agePenalty) * decline.stamina);
    st.physicality -= Math.floor((3 * agePenalty) * decline.physicality);
    
    if (newAge >= 33) {
        st.shooting -= Math.floor((2 * agePenalty) * decline.shooting);
        st.hockeyIQ -= Math.floor((1 * agePenalty) * decline.hockeyIQ);
    }
  }

  return st;
}

function _computeLeaguePlacement(p, isJuniorLg, isEuroLg, isNCAA) {
  let currentLg = p.league;
  let currentTeam = p.team;
  let waiverEvent = null;
  let isDemoted = false;

  const promoteThresh = p.pos === 'G' ? 75 : 68;
  const demoteThresh  = p.pos === 'G' ? 71 : 64;

  if (!isJuniorLg && !isEuroLg && !isNCAA) {
    if (p.ovr >= promoteThresh) {
      if (currentLg === 'AHL') {
        waiverEvent = 'You had a great camp and earned a call-up to the NHL roster.';
        const parentNhlTeam = nhlTeams.find(t => t.ahlId === currentTeam);
        if (parentNhlTeam) currentTeam = parentNhlTeam.id;
      }
      currentLg = 'NHL';
    } else {
      const isUnder20 = p.age < 20;
      const hasCHLHistory = playedInLeagues(p, chlLeagues);
      const needsAHLDevelopment = currentLg === 'NHL' && p.ovr < 78 && p.age < 24 && Math.random() < 0.85;

      // A no-movement clause means he cannot be sent down or waived without
      // agreeing to it, so the season placement does not try.
      if ((p.ovr < demoteThresh || needsAHLDevelopment) && !(currentLg === 'NHL' && p.contract?.nmc)) {
        if (currentLg === 'NHL') {
          if (isUnder20 && hasCHLHistory) {
             // WHERE A SIGNED DRAFTEE ACTUALLY SPENDS HIS FIRST YEAR.
             //
             // In order of how often it really happens to a signed first
             // rounder: he goes back to junior from the start, he is assigned
             // to the AHL out of September camp, he holds a place in the NHL,
             // and last and least often he plays his nine and is sent back.
             // Going back to junior is an assignment and not a demotion, so it
             // does not set the demotion flag; the nine-game return is,
             // because he was up and then he was not.
             const pick = p.draftPick || 64;
             // A high pick gets a longer look, so his weights lean toward the
             // two outcomes that keep him in the building.
             const high = pick <= 15;
             const roll = Math.random();
             // A goalie doesn't get the nine-game look. He'd sit behind the
             // starter and take months to play nine, so a club sends a teenage
             // goalie back to junior to play every night, or now and then to
             // the AHL, and almost never keeps him.
             const isG = p.pos === 'G';
             const wJunior = isG ? 0.78 : high ? 0.38 : 0.52;
             const wAhl    = isG ? 0.19 : high ? 0.27 : 0.22;
             const wNhl    = isG ? 0.03 : high ? 0.23 : 0.13;
             // whatever is left is the nine-game return: 0.12 high, 0.13 late,
             // and none for a goalie

             const toLastCHL = () => {
               const lastCHL = (p.teamsPlayedFor || []).map(clubOf).reverse().find(c => chlLeagues.includes(c.league));
               currentTeam = lastCHL?.team || p.chlRights || 'UNK';
               if (lastCHL) currentLg = lastCHL.league;
               else if ((whlTeams || []).find(team=>team.id===currentTeam)) currentLg = 'WHL';
               else if ((qmjhlTeams || []).find(team=>team.id===currentTeam)) currentLg = 'QMJHL';
               else currentLg = 'OHL';
             };

             if (roll < wJunior) {
               toLastCHL();
               waiverEvent = 'JUNIOR_ASSIGNMENT';
             } else if (roll < wJunior + wAhl) {
               const parentNhlTeam = nhlTeams.find(t => t.id === currentTeam);
               if (parentNhlTeam && parentNhlTeam.ahlId) currentTeam = parentNhlTeam.ahlId;
               currentLg = 'AHL';
               isDemoted = true;
               waiverEvent = 'CAMP_ASSIGNMENT';
             } else if (roll < wJunior + wAhl + wNhl) {
               // He holds his place. Nothing moves.
             } else {
               toLastCHL();
               isDemoted = true;
               waiverEvent = '9_GAME_RULE';
             }
          } else {
             const parentNhlTeam = nhlTeams.find(t => t.id === currentTeam);
             if (parentNhlTeam && parentNhlTeam.ahlId) currentTeam = parentNhlTeam.ahlId;
             currentLg = 'AHL';
             isDemoted = true;
             
             // One waiver rule for the whole game: see utils/waivers.js.
             if (waiverExempt(p)) {
                 waiverEvent = 'DEVELOPMENT';
             } else if (Math.random() < 0.3) {
                 const pool = (nhlTeams || []).filter(t => t.id !== p.team);
                 currentTeam = pool[Math.floor(Math.random() * pool.length)].id;
                 currentLg = 'NHL';
                 waiverEvent = 'CLAIMED';
             } else {
                 waiverEvent = 'WAIVERS';
             }
          }
        }
      }
    }
  }

  return { currentLg, currentTeam, waiverEvent, isDemoted };
}

// A season does not have to be one block. options lets it run in segments:
//   forceGames     - play exactly this many games instead of a full season
//   gamesFraction  - play this share of what is left (the deadline cuts at ~0.7)
//   lockPlacement  - stay at the player's own club, skip the demotion/waiver move
//   segmentOnly    - return just the stat line, with no end-of-season bookkeeping
//   priorStints    - stat lines from earlier segments, merged into this one's recap
// A nine-game NHL trial is a segment; the rest of the year is the final call.
export function simulateSeason(player, trainingEffect = {}, gamesMissed = 0, options = {}) {
  const p = player;
  // What kind of player he is, as the season reads it. See data/archetypes.js.
  const traits = archetypeTraits(p.archetype, p.pos);
  const isJuniorLg = juniorLeagues.includes(p.league);
  const isEuroLg = euroLeagues.includes(p.league);
  const isNCAA = p.league === 'NCAA';
  
  const coachTrust = p.relationships?.coach ?? 50;

  const placement = _computeLeaguePlacement(p, isJuniorLg, isEuroLg, isNCAA);
  let currentLg   = options.lockPlacement ? p.league : placement.currentLg;
  let currentTeam = options.lockPlacement ? p.team : placement.currentTeam;
  let waiverEvent = options.lockPlacement ? null : placement.waiverEvent;
  const isDemoted = options.lockPlacement ? false : placement.isDemoted;

  let simSht = getActiveStat(p, 'shooting') + (trainingEffect.shooting || 0);
  let simSkt = getActiveStat(p, 'skating') + (trainingEffect.skating || 0);
  let simPhy = getActiveStat(p, 'physicality') + (trainingEffect.physicality || 0);
  let simIq = getActiveStat(p, 'hockeyIQ') + (trainingEffect.hockeyIQ || 0);

  // His actual ability, kept before the league bonus is applied below.
  //
  // The bonus exists so that a 60 OVR sixteen-year-old scores like a junior
  // star rather than like a fourth-line NHL winger, which is right for how
  // many goals he gets. It is wrong for a rate: shooting percentage and
  // faceoff percentage are the same skill wherever he plays, so feeding the
  // inflated number into them would have a junior centre winning sixty-two per
  // cent of his draws and then losing the ability the week he turned pro.
  const rawSht = simSht, rawPhy = simPhy, rawIq = simIq;

  if (isJuniorLg || isNCAA) { simSht += 25; simSkt += 25; simIq += 25; simPhy += 25; }
  else if (currentLg === 'AHL') { simSht += 15; simSkt += 15; simIq += 15; simPhy += 15; }
  else if (isEuroLg) { simSht += 10; simSkt += 10; simIq += 10; simPhy += 10; }

  // Where he starts the year, where he deserves to be, and where he ends up.
  // All three come out of resolveRole, which the dashboard calls too so the
  // card and the engine cannot disagree about what line he is on.
  // THE ROOM.
  //
  // Who else is at his position on this club, and who plays beside him. Both
  // come off the club's own room, which persists on the save and ages every
  // summer. See utils/roster.js. A career with no room (an old save, a league
  // the player is only passing through) gets the neutral answers and plays
  // exactly as it always did.
  const room = roomFor(p.rooms, currentTeam, currentLg);
  const blockedAhead = room ? depthAhead(room, p.pos, p.ovr) : 0;
  const line = lineEffect(room, p.pos);

  const roleResolved = resolveRole({
    contractRole: p.contract?.role || '',
    ovr: p.ovr, pos: p.pos, league: currentLg, coachTrust,
    depth: blockedAhead,
    // Where he finished last season, and whether this is the same league. Both
    // are what stop his minutes halving over one summer: see resolveRole.
    lastRoleMulti: p.lastRoleMulti ?? null,
    sameLeague: !p.league || p.league === currentLg,
    floor: clubPerksHere(p, currentTeam, currentLg)?.floor || 0
  });
  let roleMulti = roleResolved.multi;

  // The archetype bonuses a signed role carries, which belong to the stat
  // line rather than to the multiplier.
  const cRole = p.contract?.role || '';
  if (cRole.includes('Sniper')) simSht += 10;
  if (cRole.includes('Playmaker')) simIq += 10;
  if (cRole.includes('Power')) simPhy += 10;
  if (cRole.includes('Grinder') || cRole.includes('Shutdown')) simPhy += 15;

  const config = LEAGUE_CONFIG[currentLg];
  const teamPool = getOpponentPool(currentLg);
  const teamCount = teamPool ? teamPool.length : 32;
  const playoffSpots = config ? config.playoffSpots : 16;
  const maxGames = config?.games || 82;

  // How good the club is this year. A season is simulated in four calls (World
  // Juniors, the break, the deadline, the run-in), so the roll happens once
  // and is carried through the season, and a club's place at the deadline has
  // something to do with where it finishes.
  // Carried forward, but not frozen: a club still drifts a little over the
  // last twenty games. The jitter is small enough that a seller at the
  // deadline is still a seller in April, and large enough that the table is
  // not decided in December.
  //
  // The base number is the club's own persisted strength, which drifts a
  // little each summer. See utils/leagueState.js.
  const clubBase = teamStrengthOf(p.leagueState, currentTeam, currentLg);
  let playerImpact = p.pos === 'G' ? (p.ovr - 70) / 60 : (p.ovr - 70) / 80;

  // WHAT HIS CONTRACT LEAVES THE CLUB. A player paid less than he's worth
  // leaves money for the rest of the roster, and one paid more takes it from
  // them. Measured against what his last seasons would fetch on the market, as
  // a share of the cap.
  const salary = p.contract?.salary || 0;
  if (currentLg === 'NHL' && salary > 0) {
      const year = seasonYear(p);
      const worth = priceOf(payRate(p), year, { age: p.age, awards: majorCount(p) });
      playerImpact += Math.max(-0.12, Math.min(0.12, ((worth - salary) / capFor(year)) * 1.2));
  }
  if (p.isGenerational) playerImpact += 0.20;

  // WHERE THE CLUB ALREADY STANDS.
  //
  // A deadline trade names the new club's place in the table, and the rest of
  // the year has to start from it. standingAnchor is that place, turned back
  // into the strength that would produce it with him in the lineup.
  //
  // The swing on an inherited strength is small as well. A club that is first
  // after sixty games does not finish thirteenth, so the last stretch moves it
  // a place or two at most rather than redrawing the season.
  const anchored = typeof options.standingAnchor === 'number' && teamCount > 1
    ? 0.05 + ((teamCount - Math.min(teamCount, Math.max(1, options.standingAnchor))) / (teamCount - 1)) * 0.90 - playerImpact
    : null;
  const randomTeamFactor = anchored !== null
    ? Math.min(0.98, Math.max(0.02, anchored + (Math.random() - 0.5) * 0.06))
    : typeof options.teamFactor === 'number'
      ? Math.min(0.98, Math.max(0.02, options.teamFactor + (Math.random() - 0.5) * 0.08))
      : Math.min(0.97, Math.max(0.03, clubBase + gaussianNoise() * 0.06));

  const finalTeamFactor = Math.min(0.95, Math.max(0.05, randomTeamFactor + playerImpact));
  const teamStrength = 0.65 + (finalTeamFactor * 0.55); 
  
  // --- TIME ON ICE ---
  //
  // The minutes are the role. See iceTime in utils/production.js for the tiers
  // and for what a powerplay minute is worth.
  let avgToi;
  let ppToi = 0;
  let iceFactor = roleMulti;
  let fatigueMultiplier = 1.0;

  if (p.pos === 'G') {
      avgToi = 60.0;
  } else {
      const ice = iceTime({ roleMulti, pos: p.pos, coachTrust, stamina: p.stamina });
      avgToi = ice.toi;
      ppToi = ice.pp;
      iceFactor = ice.factor;

      // Heavy minutes on thin legs still cost him, over and above the minutes
      // stamina has already earned or lost him above.
      if (ice.even > 19.0 && p.stamina < 65) {
          fatigueMultiplier = 0.85;
      }
  }

  // Where the coach starts his shifts. See zoneStarts in production.js.
  const ozPct = zoneStarts({
    pos: p.pos, roleMulti, archetype: p.archetype, contractRole: p.contract?.role || '',
    coachTrust, age: p.age, noise: gaussianNoise() * 2
  });
  const zone = zoneEffect(ozPct);

  // WHERE THE CLUB FINISHES.
  //
  // finalTeamFactor is clamped to 0.05..0.95 a few lines above, and that range
  // is mapped onto the whole table: the best team a season can produce
  // finishes first and the worst finishes last. Under two places of noise on
  // top, so a strong club with a strong player doesn't win the regular season
  // every single year, and the middle of the table stays where it was.
  const seedPct = Math.min(1, Math.max(0, (finalTeamFactor - 0.05) / 0.90));
  let standings = Math.max(1, Math.min(teamCount,
    Math.round(teamCount - seedPct * (teamCount - 1) + gaussianNoise() * 1.8)));
  // European leagues have tables and playoffs like any other. The NCAA picks
  // its sixteen by conference titles and the NPI instead (utils/ncaaTournament).
  const ncaa = currentLg === 'NCAA'
    ? ncaaSelection({ leagueState: p.leagueState, team: currentTeam, standing: standings, salt: seasonYear(p) }).player
    : null;
  let madePlayoffs = ncaa ? ncaa.in : standings <= playoffSpots;

  let games;
  if (p.pos === 'G') {
      // A GOALTENDER'S SEASON IS HOW OFTEN HE GETS THE NET.
      //
      // The bands come off roleMulti, which blends his contract, his ability,
      // his coach's trust and the man ahead of him in the room, so an eighty-
      // rated goalie behind a better one doesn't play sixty games. The
      // thresholds are the same ones resolveRole uses for the Starter / Tandem
      // / Backup label, so the card and the schedule cannot say different
      // things.
      const [minG, maxG] = roleMulti >= 1.15 ? [54, 67]
                         : roleMulti >= 0.95 ? [47, 60]
                         : roleMulti >= 0.60 ? [29, 46]
                         : [12, 26];
      const leagueScale = maxGames / 82; // Adjusts the bands if the league plays fewer than 82 games (e.g. NCAA)
      // A workhorse plays more of them, short of the whole schedule.
      games = Math.min(Math.round(maxGames * 0.9),
        Math.floor((minG + Math.random() * (maxG - minG)) * leagueScale * traits.starts));
  } else {
      // Role also decides healthy scratches. The old split gave anyone under
      // 0.65 between 75 and 95 per cent of the schedule and everybody else
      // between 90 and 100, so across the whole game a first-liner and a
      // seventh defenceman differed by about four games. Fringe players sit
      // far more often than that.
      // The top tier keeps the band it always had, so none of this inflates a
      // first-liner's season. Only the lesser roles lose games.
      const floor = roleMulti >= 1.18 ? 0.90 : roleMulti >= 0.98 ? 0.88
                  : roleMulti >= 0.76 ? 0.78 : 0.58;
      const span = roleMulti >= 0.98 ? 0.10 : roleMulti >= 0.76 ? 0.14 : 0.26;
      games = Math.floor(maxGames * (floor + Math.random() * span));
  }

  // NEW: Deduct the missed games from their total!
  games = Math.max(0, games - gamesMissed);

  // A fixed-length stint plays exactly its games. The caller passes the games
  // already used by earlier segments as gamesMissed, so the year still adds up.
  if (options.forceGames !== undefined) games = Math.max(0, options.forceGames);

  // gamesFraction takes a share of what is left, which is how the season is cut
  // at the trade deadline: roughly seventy per cent of the schedule is played
  // before it, and whatever the deadline decides governs the rest.
  if (options.gamesFraction !== undefined) games = Math.max(1, Math.round(games * options.gamesFraction));

  const lgMulti = currentLg === 'NHL' ? 1.0 : (isJuniorLg ? 1.3 : 1.1);
  let g = 0, a = 0, pm = 0, saves = 0, shots = 0, sho = 0;

  // The three things that turn a talent level into a season: how old he is,
  // how the year went for him, and where the numbers stop climbing. See
  // utils/production.js for what each of them is doing and why.
  const ageCapped = isJuniorLg || isNCAA;
  const ageMulti = ageFactor(p.age, ageCapped);
  const form = seasonForm(games);
  // The curves are a whole season's, and a season is played in pieces, so each
  // piece gets its share of them. With the whole curve for twenty games a star
  // never got near the top of it, and two points a game was an ordinary year.
  // The tenth over is for the hot spell a whole season would hide.
  const curves = curvesFor(currentLg, LEAGUE_CONFIG[currentLg]?.games, (games / Math.max(1, maxGames)) * 1.1);

  // FORM CARRIES.
  //
  // A streak carries from one stretch of the year into the next: about a third
  // of how far above or below himself he was in the last stretch comes with
  // him, so a cold November makes a cold December likelier and the card can
  // say he's in a slump. formCarry is that last stretch's multiplier, or
  // whatever the answer to a slump event set in its place.
  // A mental performance coach halves how far a cold stretch carries.
  const carry = softenColdCarry(p, typeof options.formCarry === 'number' && options.formCarry > 0 ? options.formCarry : 1);
  const carryMul = Math.pow(carry, 0.3);
  form.goals *= carryMul;
  form.assists *= carryMul;
  let formIndex, formZ;

  if (p.pos === 'G') {
      // Save percentage calibration.
      //
      // The curve runs from .897 at a fringe 66 to .924 at a 96: a backup, an
      // ordinary starter at .905, an elite one at .917, and the best in the
      // world at .924 with the odd year past .930. The best save percentage in
      // NHL history is .937, so a good goalie here posts a great season, not a
      // historic one every year.
      //
      // The two defencemen who play the most in front of him, on top of the
      // club term. A goaltender has no line to score with, so what the room
      // gives him is the quality of the chances he faces, and the difference
      // between a shutdown pair and a sieve in front of the same man is worth
      // about three points of save percentage across the range.
      const savePctBase = 0.8826 + traits.sv + ((simSht + simSkt + simPhy) - 150) * 0.0003
                        + ((teamStrength - 1) * 0.03)
                        + ((line.support - 1) * 0.22)
                        + goalieAgeAdjust(p.age);
      // A goalie's year swings on a normal curve rather than inside a flat
      // band, so a career year and a bad one are both on the table for the
      // same goalie. The team term is kept small: any bigger and the club in
      // front of him would move his save percentage by more than the gap
      // between an average starter and an elite one.
      //
      // The goalie's version of the same carry: a third of last stretch's
      // swing, in the same units, on top of this stretch's own.
      const prevZ = Math.log(carry) / 0.15;
      const gz = gaussianNoise() + 0.3 * prevZ;
      formZ = gz;
      formIndex = Math.exp(gz * 0.15);
      // How far that swings is his kind of goalie too: an acrobat's years are
      // further apart than a technician's.
      const actualSavePct = Math.min(0.942, Math.max(0.855, savePctBase + gz * 0.008 * traits.svSwing));
      // Fewer shots get through to a goalie who plays the puck or kills rebounds.
      shots = Math.round(games * (26 + Math.floor(Math.random() * 8)) * traits.shotsAgainst);
      saves = Math.floor(shots * actualSavePct);
      
      const baseShutouts = Math.max(0, Math.floor((actualSavePct - 0.890) * 150) + Math.floor(Math.random() * 3));
      // In proportion to the games he played.
      sho = Math.round((baseShutouts + traits.shutouts) * (games / 82));
  } else {
      let gpg, apg;
      if (isDefence(p.pos)) {
          gpg = Math.max(0, (simSht - 55) * 0.004 + (simIq - 50) * 0.002);
          apg = Math.max(0, (simIq - 50) * 0.009 + (simSkt - 50) * 0.004);
          // A DEFENCEMAN'S PLUS-MINUS IS HIS SAVE PERCENTAGE.
          //
          // His defending moves it by more than the team in front of him does,
          // so a shutdown pair and a sieve on the same club finish well apart.
          // Skating belongs in it as well, because a defenceman who can't
          // skate gets beaten wide however well he reads the game.
          pm = Math.floor((teamStrength - 1) * 36
             + ((simPhy + simIq + simSkt) - 200) * 0.32
             + (Math.random() * 12 - 6));
      } else if (p.pos === 'C') {
          gpg = Math.max(0, (simSht - 55) * 0.009 + (simIq - 50) * 0.002);
          apg = Math.max(0, (simIq - 50) * 0.0105 + (simSkt - 50) * 0.0045);
          pm = Math.floor((teamStrength - 1) * 50 + ((simPhy + simIq) - 130) * 0.2 + (Math.random() * 10 - 5));
      } else {
          gpg = Math.max(0, (simSht - 50) * 0.009 + (simSkt - 50) * 0.002);
          apg = Math.max(0, (simIq - 50) * 0.008 + (simSkt - 50) * 0.004);
          pm = Math.floor((teamStrength - 1) * 50 + ((simSkt + simSht) - 130) * 0.2 + (Math.random() * 10 - 5));
      }

      // Everything except luck, in one place. iceFactor rather than roleMulti,
      // so the season comes out of the minutes he played and the powerplay
      // time he got. Most of the gap between a first line and a fourth line
      // comes from those two things.
      // The club strength term stays, because the quality of a whole roster is
      // real, but the men on his own line now carry a share of it: three years
      // beside one player and then a trade in February is the most
      // recognisable shape in hockey and the engine could not express it.
      // The tilt is the part worth having. A sniper on his wing turns his
      // passes into assists; a playmaker beside him turns his shots into goals.
      const context = games * iceFactor * teamStrength * line.offence * lgMulti * fatigueMultiplier * ageMulti * zone.offence;
      // His archetype tilts it the same way his linemates do: a sniper scores
      // a few more of his own points, a playmaker sets up a few more.
      const gRaw = context * gpg * form.goals * line.goalTilt * traits.goals;
      const aRaw = context * apg * form.assists * line.assistTilt * traits.assists;

      g = Math.floor(soften(gRaw, curves.goals.soft, curves.goals.hard));
      a = Math.floor(soften(aRaw, curves.assists.soft, curves.assists.hard));

      // PLUS-MINUS IS A SEASON'S WORTH, SO IT HAS TO BE SCALED TO THE GAMES.
      //
      // The three formulas above give a full season's plus-minus, and a season
      // is played in four pieces (to December, to the break, to the deadline,
      // the run-in), so each piece takes its share by games played. The zone
      // starts go in first, at their season value, so both are scaled
      // together.
      pm = Math.round((pm + zone.pm) * (games / Math.max(1, maxGames)));

      const reading = formReading(form, games);
      formIndex = reading.index;
      formZ = reading.z;
  }

  // BLOCKED SHOTS.
  //
  // The one defensive counting stat that is only ever his: two hundred pucks
  // taken off the body is a season's work, and the thing his own room values
  // him for.
  //
  // It follows the three things that decide it: how much he is on the ice, how
  // willing he is, and how well he reads where the shot is going. An ordinary
  // NHL defenceman is around 1.5 a game and the league leaders are near 3.0,
  // so a top-pair shot blocker finishes a full season in the low two hundreds.
  // Forwards block too, at about a third of the rate.
  let blk = 0;
  if (p.pos !== 'G' && games > 0) {
    const base = isDefence(p.pos) ? 1.55 : 0.52;
    const willing = 1 + ((simPhy + simIq) - 130) / 260;
    const minutes = (avgToi || D_TOI_REF) / D_TOI_REF;
    blk = Math.max(0, Math.round(games * base * Math.max(0.35, willing) * minutes * traits.blocks
      * (0.88 + Math.random() * 0.24)));
  }

  // SHOTS, DRAWS AND THE BOX.
  //
  // The three numbers that make a forward a forward rather than a skater who
  // is not a defenceman. See production.js for what each is built out of.
  //
  // Each gets its own season-to-season swing, because a shooting percentage
  // that never moved would be an attribute with a decimal point on it rather
  // than a thing that happened. Real finishing drifts by three or four points
  // a year on the same player, and every hockey season turns on somebody's
  // doing.
  const sog = shotsOnGoal({
    pos: p.pos, games, goals: g, shooting: rawSht, iceFactor,
    archetype: p.archetype, jitter: 0.87 + Math.random() * 0.26
  });
  const draws = faceoffs({
    pos: p.pos, games, hockeyIQ: rawIq, physicality: rawPhy, iceFactor,
    edge: p.faceoffEdge || 0, jitter: 0.90 + Math.random() * 0.20
  });
  const fot = draws.taken, fow = draws.won;
  const pim = penaltyMinutes({
    pos: p.pos, games, physicality: rawPhy, archetype: p.archetype,
    jitter: 0.82 + Math.random() * 0.36
  });

  // A GOALIE'S RECORD.
  //
  // A goalie is remembered by his record first and the save percentage second.
  // It follows from the two things that decide it: how well he played and how
  // good the team in front of him was. About a fifth of a goalie's losses go
  // past sixty minutes, which is where the third number comes from.
  let wins = 0, losses = 0, otl = 0;
  if (p.pos === 'G' && games > 0) {
    const sv = shots > 0 ? saves / shots : 0;
    const par = paceOf(currentLg).svPar;
    const winPct = Math.min(0.78, Math.max(0.18,
      0.5 + (sv - par) * 7.5 + (teamStrength - 1) * 0.55 + gaussianNoise() * 0.035));
    wins = Math.round(games * winPct);
    const rest = games - wins;
    otl = Math.round(rest * (0.17 + Math.random() * 0.10));
    losses = Math.max(0, rest - otl);
  }

  // Graded against the league he played in, not against a single scale shared
  // by the NHL and the OHL. See rateSeason in utils/production.js.
  let rating = rateSeason({ league: currentLg, pos: p.pos, games, g, a, pm, blk, saves, shots, toi: avgToi });

  // Where these games were played, which can differ from where he is standing
  // at the end of them: a call-up moves the club and the league under him.
  // Both are recorded, so an AHL stint is filed with the AHL club and the
  // recap and the deadline screen show the right crest over the right league.
  let playedLg = currentLg;
  let playedTeam = currentTeam;

  // Only an NHL contract can be promoted; an AHL deal is with the AHL club.
  if (currentLg === 'AHL' && rating >= 8.0 && p.age > 21 && onNhlContract(p)) {
    currentLg = 'NHL';
    const currentAhlTeam = ahlTeams.find(t => t.id === currentTeam);
    if (currentAhlTeam) {
      const parentNhlTeam = nhlTeams.find(t => t.ahlId === currentAhlTeam.id);
      if (parentNhlTeam) currentTeam = parentNhlTeam.id;
    }
    // A promotion for next season, earned by this one. The games above were
    // all played in the AHL, so they stay whole and stay filed there.
    waiverEvent = 'EARNED_PROMOTION';
  }

  const tempPlayer = { ...player, league: playedLg };
  const offPercent = p.pos === 'G' ? 0 : Math.min(100, Math.round(((g + a) / ((g * 2) + 40)) * 100));
  const newAge = p.age + 1;
  
  // A segment is only "how did he play in these games". Nothing below belongs to
  // it: no ageing, no contract tick, no progression, no career totals. Those
  // happen once, when the last segment of the year runs.
  if (options.segmentOnly) {
    return {
      segment: {
        team: playedTeam, league: playedLg, games,
        g, a, pm, blk, sog, fot, fow, pim, saves, shots, sho, wins, losses, otl, avgToi, ppToi, ozPct, formIndex, formZ, rating, standings,
        // Carried so the next segment inherits the same club, rather than
        // re-rolling how good the team is at every checkpoint of the year.
        // The base, not this segment's jittered value, so drift does not compound.
        teamFactor: typeof options.teamFactor === 'number' ? options.teamFactor : randomTeamFactor
      }
    };
  }

  // Every stint of this season, earlier ones first, this one last.
  const thisStint = { team: playedTeam, league: playedLg, games, g, a, pm, blk, sog, fot, fow, pim, saves, shots, sho, wins, losses, otl, avgToi, ppToi, ozPct, rating };
  // Consecutive stints at the same club are one spell, not two: a prospect kept
  // past his nine games played 71 games for that team, not "9 and then 62".
  const stints = [...(options.priorStints || []), thisStint].reduce((acc, s) => {
    const last = acc[acc.length - 1];
    if (last && last.team === s.team && last.league === s.league) {
      // Minutes are a rate, so the merged spell carries the weighted average
      // of the two, and a defenceman promoted to the top pair at Christmas
      // finishes the year on both figures, not the one he played in October.
      const gA = last.games || 0, gB = s.games || 0;
      if (gA + gB > 0) {
        last.avgToi = ((last.avgToi || 0) * gA + (s.avgToi || 0) * gB) / (gA + gB);
        last.ppToi = ((last.ppToi || 0) * gA + (s.ppToi || 0) * gB) / (gA + gB);
        if (last.ozPct != null || s.ozPct != null) {
          last.ozPct = Math.round(((last.ozPct ?? 50) * gA + (s.ozPct ?? 50) * gB) / (gA + gB));
        }
      }
      last.games += (s.games || 0); last.g += (s.g || 0); last.a += (s.a || 0);
      last.pm += (s.pm || 0); last.saves += (s.saves || 0);
      // blk carries over too, so a player who stays at the same club through
      // two segments keeps every shot he blocked in both.
      last.blk = (last.blk || 0) + (s.blk || 0);
      last.sog = (last.sog || 0) + (s.sog || 0);
      last.fot = (last.fot || 0) + (s.fot || 0);
      last.fow = (last.fow || 0) + (s.fow || 0);
      last.pim = (last.pim || 0) + (s.pim || 0);
      last.shots += (s.shots || 0); last.sho += (s.sho || 0);
      last.wins = (last.wins || 0) + (s.wins || 0);
      last.losses = (last.losses || 0) + (s.losses || 0);
      last.otl = (last.otl || 0) + (s.otl || 0);
      return acc;
    }
    return [...acc, { ...s }];
  }, []);

  const seasonTotal = stints.reduce((acc, s) => ({
    games: acc.games + (s.games || 0), g: acc.g + (s.g || 0), a: acc.a + (s.a || 0),
    pm: acc.pm + (s.pm || 0), blk: acc.blk + (s.blk || 0), saves: acc.saves + (s.saves || 0),
    sog: acc.sog + (s.sog || 0), fot: acc.fot + (s.fot || 0), fow: acc.fow + (s.fow || 0),
    pim: acc.pim + (s.pim || 0),
    shots: acc.shots + (s.shots || 0), sho: acc.sho + (s.sho || 0),
    wins: acc.wins + (s.wins || 0), losses: acc.losses + (s.losses || 0), otl: acc.otl + (s.otl || 0)
  }), { games: 0, g: 0, a: 0, pm: 0, blk: 0, sog: 0, fot: 0, fow: 0, pim: 0, saves: 0, shots: 0, sho: 0, wins: 0, losses: 0, otl: 0 });

  // Trophies are a judgement on a season, not on whichever slice of it this
  // call happened to simulate. The year is played in segments (the World
  // Juniors, the All-Star break, the deadline, the run-in), so this reads the
  // whole year, not the last segment.
  //
  // Only the games played in this league count toward this league's awards: a
  // year split between nine NHL games and fifty in junior is two separate
  // bodies of work, and the junior trophies belong to the junior half.
  const leagueYear = stints.filter(s => s.league === playedLg).reduce((acc, s) => ({
    games: acc.games + (s.games || 0), g: acc.g + (s.g || 0), a: acc.a + (s.a || 0),
    saves: acc.saves + (s.saves || 0), shots: acc.shots + (s.shots || 0),
    // A defenceman's trophy is decided on these two as much as on his points,
    // so the league half has to carry them the way it carries the goals.
    pm: acc.pm + (s.pm || 0),
    blk: acc.blk + (s.blk || 0),
    // And a forward's are decided on these: the Richard on his goals, the
    // Byng on what he did without sitting in the box, the Selke on the work
    // that never reaches the scoresheet.
    sog: acc.sog + (s.sog || 0),
    fot: acc.fot + (s.fot || 0),
    fow: acc.fow + (s.fow || 0),
    pim: acc.pim + (s.pim || 0),
    // A goalie's record in this league, for the record book: wins and shutouts
    // are totalled per league, so a goalie who splits a year between the NHL
    // and the American League has a figure for each.
    wins: acc.wins + (s.wins || 0),
    sho: acc.sho + (s.sho || 0),
    toiGames: acc.toiGames + ((s.avgToi || 0) * (s.games || 0))
  }), { games: 0, g: 0, a: 0, saves: 0, shots: 0, pm: 0, blk: 0, sog: 0, fot: 0, fow: 0, pim: 0, wins: 0, sho: 0, toiGames: 0 });

  // The rest of the draft class plays its season here, at the end of yours,
  // because the scoring title cannot be settled until everyone has finished.
  // The season's zone starts, weighted by the games in each stint.
  const seasonOz = (() => {
    let sum = 0, n = 0;
    for (const st of stints) if (st.ozPct != null && st.games > 0) { sum += st.ozPct * st.games; n += st.games; }
    return n > 0 ? Math.round(sum / n) : null;
  })();

  const nextPeers = advancePeers(ensureClass(p.peers, p.age, p.stats?.seasonsPlayed || 0, p.pos, p.leagueState));
  // What it actually took to lead this league this year, which is either the
  // best of the known field or a number drawn from the league's history.
  // The world has played its season too, so whoever led it is somebody.
  const worldYear = playSeason(p);
  const leaders = leadersOf(worldYear, playedLg);
  const bar = scoringBar(nextPeers, playedLg, leaders);
  // And what it took to lead it in net, which the skaters have had since the
  // trophies stopped being flat thresholds and the goalies never did.
  const gBar = goalieBar(nextPeers, playedLg, leaders);
  // And on the blue line.
  const dBar = dmanBar(nextPeers, playedLg, leaders);
  settleSeason(worldYear, playedLg, { total: bar.drawn, sv: gBar.drawn });

  const awards = _computeAwards({
    player: tempPlayer, rating,
    g: leagueYear.g, a: leagueYear.a,
    saves: leagueYear.saves, shots: leagueYear.shots,
    games: leagueYear.games, standings, bar, gBar, dBar,
    pm: leagueYear.pm,
    // A defenceman's trophies are decided on the same three parts his season
    // is graded on, so the league half has to carry his blocking too.
    blk: leagueYear.blk,
    // And a forward's, for the Selke and the Byng.
    fot: leagueYear.fot, fow: leagueYear.fow, pim: leagueYear.pim,
    toi: leagueYear.games > 0 ? leagueYear.toiGames / leagueYear.games : avgToi,
    ozPct: seasonOz
  });

  // His country's player of the year, which looks at every league at once.
  const national = nationalAward({
    nat: p.nat, pos: p.pos, league: playedLg, awards, games: leagueYear.games,
    pts: (leagueYear.g || 0) + (leagueYear.a || 0), bar
  });
  if (national) awards.push(national);

  // Who won the rookie award, when it wasn't him (see seasonAwards).
  const rookie = rookieRace({
    player: tempPlayer, peers: nextPeers, g: leagueYear.g, a: leagueYear.a, games: leagueYear.games, awards, best: leaders.rookie
  });

  // THE SEASON, EVERYWHERE.
  //
  // Every league finishes its year: a final table with his club where it
  // actually finished, playoffs, and the NHL's draft order and lottery. It's
  // recorded on the career (see utils/leagueYear.js), and then every club in
  // the game moves on a year from it, so the clubs that finished at the
  // bottom are the ones the draft rebuilds.
  const closedYear = seasonYear(p);
  const {
    history: nextLeagueHistory, state: aimedState, office: nextFrontOffice, capSheets: nextCapSheets
  } = closeSeason({
    state: p.leagueState, history: p.leagueHistory, office: p.frontOffice, capSheets: p.capSheets,
    year: closedYear, mine: { league: currentLg, team: currentTeam, standing: standings },
    player: { ...p, team: currentTeam, league: currentLg }
  });
  // Then every club in the game fills its roster for next season, and is as
  // good as the players it ended up with (see utils/world).
  const { world: nextWorld, leagueState: nextLeagueState } = nextSummer(worldYear, { ...p, team: currentTeam, league: currentLg }, nextPeers, {
    state: aimedState, order: nextLeagueHistory.seasons[closedYear]?.NHL?.draft?.order
  });
  // The Stanley Cup goes in the save's own record of who last won it. When
  // he's in the NHL playoffs his bracket decides it instead (proceedFromPlayoffs).
  // Where his club finished in its own conference and division, read off the
  // season's league table.
  const tableNow = nextLeagueHistory.seasons[closedYear]?.[currentLg]?.table || [];
  const poolNow = getOpponentPool(currentLg) || [];
  const meNow = poolNow.find(t => t.id === currentTeam);
  const placeAmong = (key) => {
    if (!meNow?.[key]) return null;
    const ids = tableNow.filter(id => poolNow.find(t => t.id === id)?.[key] === meNow[key]);
    const at = ids.indexOf(currentTeam);
    return at >= 0 && ids.length > 1 && ids.length < tableNow.length ? { name: meNow[key], place: at + 1 } : null;
  };
  const groupPlaces = { conf: placeAmong('conf'), div: placeAmong('div') };
  // U20 Nationell takes the top eight in each region, not the top sixteen
  // overall, so his place in his region decides it (data/teams, reseed).
  if (LEAGUE_CONFIG[currentLg]?.reseed && groupPlaces.conf) madePlayoffs = groupPlaces.conf.place <= playoffSpots / 2;
  const nhlChamp = nextLeagueHistory.seasons[closedYear]?.NHL?.champion;
  const inNhlPlayoffs = currentLg === 'NHL' && standings <= (LEAGUE_CONFIG.NHL?.playoffSpots || 16);
  const nextTitleLedger = nhlChamp && !inNhlPlayoffs ? recordTitle(p.titleLedger, nhlChamp, closedYear + 1) : p.titleLedger;

  // THE RECORD BOOK.
  //
  // His season is handed to the book first, so anything he took this year is
  // his before the rest of the league has its go at it, and then the league
  // has its season. The club he plays for is held out of that second part:
  // a club record falling to a team-mate in the same summer he was chasing it
  // would be absurd and would read as the game cheating him.
  //
  // Run off leagueYear rather than the recap, so a player traded in March is
  // judged on his season in that league and not on the nine games he played
  // for the club he left in October. A club record uses the club he finished
  // with, which is the only club a single-club record can belong to.
  const recordSeasonYear = seasonYear(p);
  const lgStints = stints.filter(s => s.league === playedLg);
  const recordClub = lgStints[lgStints.length - 1]?.team || currentTeam;
  const recordClaim = (leagueYear.games || 0) > 0
    ? claimRecords(p.recordBook, {
        league: playedLg, club: recordClub, year: recordSeasonYear,
        name: p.name, pos: p.pos,
        recap: leagueYear,
        clubRecap: lgStints.filter(s => s.team === recordClub).reduce((acc, s) => ({
          g: acc.g + (s.g || 0), a: acc.a + (s.a || 0), wins: acc.wins + (s.wins || 0), sho: acc.sho + (s.sho || 0)
        }), { g: 0, a: 0, wins: 0, sho: 0 })
      })
    : { book: p.recordBook || {}, broken: [] };
  const nextRecordBook = advanceRecords(recordClaim.book);

  // His staff: the coaches' extra points, and the strength coach and the
  // nutritionist taking some of the fall out of his thirties. See utils/staff.
  const st = _computeProgressionDelta({ player: tempPlayer, trainingEffect, rating, newAge, decline: declineMods(p) });
  for (const [stat, n] of Object.entries(staffGrowth(p, newAge))) st[stat] = (st[stat] || 0) + n;

  // --- TOI DEVELOPMENT IMPACT ---
  if (p.pos !== 'G') {
      if (avgToi < 11.0) {
          // Stunted Growth: Harder to develop on the 4th line
          if (st.shooting > 0) st.shooting--;
          else if (st.skating > 0) st.skating--;
          else if (st.hockeyIQ > 0) st.hockeyIQ--;
      } else if (avgToi > 17.0 && p.age < 23) {
          // Prospect Fast-Track: Top-6 minutes accelerate young players
          const primaryStat = isDefence(p.pos) ? 'physicality' : (p.pos === 'C' ? 'hockeyIQ' : 'shooting');
          st[primaryStat] = (st[primaryStat] || 0) + 1;
      }
  }

  const newSht = p.shooting + st.shooting;
  const newSkt = p.skating + st.skating;
  const newSta = p.stamina + st.stamina;
  const newIq = p.hockeyIQ + st.hockeyIQ;
  const newPhy = p.physicality + st.physicality;

  // Each stint earns fans at its own league's rate: nine NHL games move your
  // profile far more than nine junior games, and a split year should say so.
  const fanStatusGain = stints.reduce((sum, s) => {
    const jr = juniorLeagues.includes(s.league) || s.league === 'NCAA';
    // A goalie's season is save percentage and the shutouts on top of it, so a
    // .925 year is worth as much to the fans as the winger's in front of him.
    const worth = p.pos === 'G'
      ? ((s.sho || 0) * 8) + Math.max(0, Math.round((((s.shots || 0) > 0 ? (s.saves || 0) / s.shots : 0) - 0.900) * 2000))
      : (s.g || 0) + (s.a || 0);
    if (jr) return sum + Math.floor(worth / 20);
    // Every pro league that wasn't the AHL earned fans at the NHL's rate, so
    // a season in the SPHL made a player as famous as one in the NHL.
    const lvl = EXTRA_LEAGUES[s.league]?.level;
    const rate = { NHL: 3, KHL: 12, SHL: 12, LIIGA: 12, SWISS: 12, AHL: 15, DEL: 15, CZECH: 15,
      ICEHL: 15, SLOVAK: 15, ECHL: 18, SPHL: 25 }[s.league] ?? (lvl == null ? 15 : lvl <= 15 ? 18 : lvl <= 20 ? 22 : 28);
    return sum + Math.floor(worth / rate);
  }, 0);

  let valIncrease = p.pos === 'G'
      ? ((seasonTotal.sho * 350000) + (seasonTotal.saves * 600) + (seasonTotal.games * 10000))
      : ((seasonTotal.g * 110000) + (seasonTotal.a * 45000) + (seasonTotal.pm * 15000) + (seasonTotal.games * 8000));
  
  // The most a player in this league can be worth. Each pro league has its own
  // ceiling, so the best player in the KHL is worth more than an AHL depth
  // forward.
  const maxVal = {
    NHL: 20000000, KHL: 5000000, AHL: 3000000, SWISS: 2000000, SHL: 1500000, LIIGA: 1500000,
    DEL: 1000000, CZECH: 1000000, ICEHL: 800000, SLOVAK: 600000, ECHL: 250000, SPHL: 100000
  }[currentLg] ?? (EXTRA_LEAGUES[currentLg]?.kind === 'pro'
    ? (EXTRA_LEAGUES[currentLg].level <= 15 ? 500000 : EXTRA_LEAGUES[currentLg].level <= 20 ? 300000 : 120000)
    : 500000);
  const decayedValue = Math.floor((p.stats.value || 50000) * 0.65);
  let newVal = Math.min(maxVal, Math.max(50000, decayedValue + valIncrease));
  
  // From the stored values, not the raw sums: the sums can run below the
  // floor, and the rating must agree with the stats stored beside it.
  const nextOvr = recomputeOvr({ pos: p.pos, shooting: cap(newSht), skating: cap(newSkt), physicality: cap(newPhy), hockeyIQ: cap(newIq), stamina: cap(newSta) });
  const newPeakOvr = Math.max((p.stats.peakOvr || p.ovr), nextOvr);

  // Each stint is credited to its own career bucket, so a nine-game NHL trial
  // stays nine NHL games instead of being filed under junior with the other 50.
  // See statBucketOf.
  const bucketOf = (lg) => statBucketOf(lg, p.age);
  const mergedBuckets = {};
  for (const s of stints) {
    const b = bucketOf(s.league);
    const base = mergedBuckets[b] || {
      games: (p.stats[b]?.games || 0), goals: (p.stats[b]?.goals || 0),
      assists: (p.stats[b]?.assists || 0), plusMinus: (p.stats[b]?.plusMinus || 0),
      shots: (p.stats[b]?.shots || 0), saves: (p.stats[b]?.saves || 0),
      shutouts: (p.stats[b]?.shutouts || 0),
      wins: (p.stats[b]?.wins || 0), losses: (p.stats[b]?.losses || 0), otl: (p.stats[b]?.otl || 0),
      // Minutes, as a running total rather than an average, so dividing by
      // games gives a career average at any point. Banked beside plus-minus,
      // so both halves of a defenceman's game are recorded: the draft can
      // scout him on more than his points, and a junior career can be graded
      // defensively.
      toiGames: (p.stats[b]?.toiGames || 0),
      blocks: (p.stats[b]?.blocks || 0),
      // A forward's three. sog gives a career shooting percentage, the draws
      // give a career faceoff percentage, and pim is the one of the three that
      // counts against him.
      sog: (p.stats[b]?.sog || 0),
      fot: (p.stats[b]?.fot || 0),
      fow: (p.stats[b]?.fow || 0),
      pim: (p.stats[b]?.pim || 0)
    };
    mergedBuckets[b] = {
      games: base.games + (s.games || 0), goals: base.goals + (s.g || 0),
      assists: base.assists + (s.a || 0), plusMinus: base.plusMinus + (s.pm || 0),
      shots: base.shots + (s.shots || 0), saves: base.saves + (s.saves || 0),
      shutouts: base.shutouts + (s.sho || 0),
      toiGames: base.toiGames + (s.avgToi || 0) * (s.games || 0),
      blocks: base.blocks + (s.blk || 0),
      sog: base.sog + (s.sog || 0),
      fot: base.fot + (s.fot || 0),
      fow: base.fow + (s.fow || 0),
      pim: base.pim + (s.pim || 0),
      wins: base.wins + (s.wins || 0), losses: base.losses + (s.losses || 0), otl: base.otl + (s.otl || 0)
    };
  }

  // THE YEAR'S PAY.
  //
  // The salary, less whatever part of it was paid as a signing bonus on July 1,
  // plus any performance bonus the season reached. Only NHL games count toward
  // those, because no bonus in an NHL contract pays for games anywhere else.
  // A year split between two contracts (cut loose in February, see
  // handleEventChoice) pays the old deal's share and the new one's.
  const split = p.contract?.splitYear;
  const wages = split
    ? (split.paid || 0) + Math.round(salaryParts(p.contract).wages * (split.share ?? 1))
    : salaryParts(p.contract).wages;
  const nhlStints = stints.filter(st => st.league === 'NHL');
  const nhlGames = nhlStints.reduce((n, st) => n + (st.games || 0), 0);
  const bonusYear = (p.contract?.bonuses?.length && nhlGames > 0)
    ? earnedBonuses(p.contract.bonuses, {
        games: nhlGames,
        g: nhlStints.reduce((n, st) => n + (st.g || 0), 0),
        a: nhlStints.reduce((n, st) => n + (st.a || 0), 0),
        pm: nhlStints.reduce((n, st) => n + (st.pm || 0), 0),
        blk: nhlStints.reduce((n, st) => n + (st.blk || 0), 0),
        saves: nhlStints.reduce((n, st) => n + (st.saves || 0), 0),
        shots: nhlStints.reduce((n, st) => n + (st.shots || 0), 0),
        wins: nhlStints.reduce((n, st) => n + (st.wins || 0), 0),
        sho: nhlStints.reduce((n, st) => n + (st.sho || 0), 0),
        toi: nhlStints.reduce((n, st) => n + (st.avgToi || 0) * (st.games || 0), 0) / nhlGames,
        awards: playedLg === 'NHL' ? awards : [],
        allStar: !!p.storylines?.allStarSelected && p.league === 'NHL'
      })
    : { lines: [], total: 0 };
  // And a year of every buyout still being paid, wherever he is playing now.
  const buyoutPay = (p.buyouts || []).reduce((n, b) => n + ((b.seasonsLeft || 0) > 0 ? (b.perYear || 0) : 0), 0);
  const yearPay = wages + bonusYear.total + buyoutPay;

  const updatedPlayer = {
    ...p,
    buyouts: (p.buyouts || []).map(b => ({ ...b, seasonsLeft: Math.max(0, (b.seasonsLeft || 0) - 1) })).filter(b => b.seasonsLeft > 0),
    // Banked so next season can be held within a line of this one.
    lastRoleMulti: roleMulti,
    // What this season passed on the way through. Worked out here because
    // this is the one place that holds the career totals from both before and
    // after the year: see careerMilestones.
    seasonMilestones: careerMilestones(p.stats?.nhl || {}, mergedBuckets.nhl || p.stats?.nhl || {}, p.pos),
    peers: nextPeers,
    world: nextWorld,
    leagueState: nextLeagueState,
    leagueHistory: nextLeagueHistory,
    frontOffice: nextFrontOffice,
    capSheets: nextCapSheets,
    titleLedger: nextTitleLedger,
    recordBook: nextRecordBook,
    team: currentTeam,
    league: currentLg,
    currentAsg: rating >= 8.5 ? playedLg : null,
    teamsPlayedFor: withClub(p.teamsPlayedFor, currentTeam, currentLg),
    relationships: (currentTeam !== p.team) ? { coach: 50, teammates: 50, media: 50 } : p.relationships,
    // A letter belongs to the room that gave it. A player claimed off waivers or
    // sent down to the affiliate does not walk into a dressing room he has never
    // been in still wearing an A, and the club he walks into has not had its own
    // chance to offer one, so alternateGiven is cleared along with it. The season
    // he just played keeps its letter: the history entry is written from who he
    // was during it, not from this object.
    isCaptain: (currentTeam !== p.team) ? false : p.isCaptain,
    isAlternate: (currentTeam !== p.team) ? false : p.isAlternate,
    storylines: (currentTeam !== p.team)
      ? { ...(p.storylines || {}), lockerRoom: 0, alternateGiven: false }
      : p.storylines,
    age: p.age + 1,
    ovr: nextOvr,
    shooting: cap(newSht),
    skating: cap(newSkt),
    physicality: cap(newPhy),
    hockeyIQ: cap(newIq),
    stamina: cap(newSta),
    fanStatus: fanGain(fanFade(p.fanStatus || 0), fanStatusGain),
    // The most fans he has ever had. Legend is the full thousand, and the
    // summer fade takes some of it back every year, so the tier reads this
    // as well as the number on the day.
    // The good works this season's awards have already looked at.
    communityCounted: p.communityWork || 0,
    peakFanStatus: Math.max(p.peakFanStatus || 0, p.fanStatus || 0, fanGain(fanFade(p.fanStatus || 0), fanStatusGain)),
    contract: { ...p.contract, splitYear: undefined, years: (p.age < 20 && p.contract?.years > 0 && chlLeagues.includes(currentLg)) ? p.contract.years : (p.contract?.years > 0 ? p.contract.years - 1 : 0) },
    stats: {
      ...p.stats,
      value: newVal,
      peakValue: Math.max((p.stats.peakValue || p.stats.value || 0), newVal),
      earnings: (p.stats.earnings || 0) + yearPay,
      careerEarnings: (p.stats.careerEarnings || p.stats.earnings || 0) + yearPay,
      peakOvr: newPeakOvr,
      careerHighGoals: Math.max(p.stats.careerHighGoals || 0, seasonTotal.g),
      seasonsPlayed: (p.stats.seasonsPlayed || 0) + 1,
      ...mergedBuckets
    }
  };

  // WHERE THE SCOUTS HAVE HIM.
  //
  // A draft class the player never meets until the night he is picked is a
  // list of strangers, and a list of strangers is not a draft. Scouts rank the
  // whole year group every winter from the day the career starts, so by the
  // time he walks into the room he has spent two or three seasons reading the
  // same names and watching himself move among them. His own place on it is
  // kept on the player so next summer's board can say which way he is going.
  // Only before his class goes. Once it has been drafted (he was passed over
  // and is going round again) there is no board of his year left to read.
  // His rival, picked once and kept (see rivalOf).
  const rivalIsNew = !updatedPlayer.rivalId;
  if (!updatedPlayer.rivalId) {
    const first = findRival(nextPeers, playerCareerValue(updatedPlayer), p.pos);
    if (first) updatedPlayer.rivalId = first.id;
  }
  const rivalNow = rivalOf(updatedPlayer, nextPeers);
  const undrafted = !p.rights && !p.draftTeam && (p.age + 1) <= 20 && !p.classDraftYear;
  // The whole draft field at his position (see centralScouting), so the rank
  // here, the projection after the combine and the night itself agree.
  const scoutBoard = undrafted
    ? centralScouting({ ...updatedPlayer, peers: nextPeers }, {
        ownSeason: {
          g: seasonTotal.g, a: seasonTotal.a, pts: seasonTotal.g + seasonTotal.a, gp: seasonTotal.games,
          saves: seasonTotal.saves, shots: seasonTotal.shots
        }
      })
    : null;
  if (scoutBoard) {
    updatedPlayer.prevScoutRank = p.scoutRank ?? null;
    updatedPlayer.scoutRank = scoutBoard.myRank;
  }

  // The recap is the whole season: the totals add every stint, and stints keeps
  // the breakdown so the screen can say nine games here and fifty there.
  const recap = { g: seasonTotal.g, a: seasonTotal.a, pm: seasonTotal.pm, blk: seasonTotal.blk,
    sog: seasonTotal.sog, fot: seasonTotal.fot, fow: seasonTotal.fow, pim: seasonTotal.pim,
    recordsBroken: recordClaim.broken,
    saves: seasonTotal.saves, shots: seasonTotal.shots, sho: seasonTotal.sho,
    wins: seasonTotal.wins, losses: seasonTotal.losses, otl: seasonTotal.otl,
    games: seasonTotal.games, stints, groupPlaces, titleWon: 0, playoffWins: 0, rating, standings, offPercent, waiverEvent, awards, madePlayoffs, ncaa, avgToi, ppToi,
    ozPct: seasonOz,
    rookieRace: rookie,
    // What the contract's performance bonuses paid, line by line.
    bonusLines: bonusYear.lines,
    bonusTotal: bonusYear.total,
    // Who won the scoring race and what it took, so the recap can say so
    // instead of leaving a fifty-goal season with nothing to measure it by.
    scoringBar: bar,
    // A defenceman's and a goalie's version of the same thing, since the
    // scoring title is neither of their jobs.
    topOfHis: p.pos === 'G' ? { ...gBar, league: playedLg } : isDefence(p.pos) ? { ...dBar, league: playedLg } : null,
    // His rival's season, for the recap to set beside his own.
    rival: rivalNow ? {
      id: rivalNow.id, name: rivalNow.name, retired: !!rivalNow.retired,
      team: rivalNow.team || null, season: rivalNow.season || null,
      // Why him, said the summer he becomes your rival (see rivalWhy).
      why: rivalIsNew ? rivalWhy(updatedPlayer, rivalNow, nextPeers) : null
    } : null,
    // And one line, most summers none, about the rest of the draft class.
    // Computed here rather than in the screen because it is a draw, and a
    // screen that redraws would roll it again every render.
    classNews: classNews(nextPeers, updatedPlayer),
    scoutBoard,
    teamFactor: typeof options.teamFactor === 'number' ? options.teamFactor : randomTeamFactor };

  return { updatedPlayer, recap, statChanges: st, isDemoted, madePlayoffs, currentLg, currentTeam, playedLg, playedTeam };
}
