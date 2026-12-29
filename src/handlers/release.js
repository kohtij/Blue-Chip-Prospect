// ASKING FOR HIS RELEASE.
//
// A contract can be ended early when the player and the club both want it to.
// The steps are the real ones. He asks, and the GM has to agree. The club puts
// him on unconditional waivers for a day, and any other NHL club can take him
// and his contract. If nobody does, the contract is over: he gives up the rest
// of the money, the club gets the cap room, and he can sign anywhere at once.
// Players do it to go home, or because the fit is wrong and they'd rather look
// for another club than sit.
//
// It comes up in December, before the leagues in Europe stop signing players,
// and once a career. The club's own version, for a veteran it wants rid of, is
// midSeasonTermination in handleTrain.
import { getOpponentPool, isAmateurLeague, LEAGUE_COUNTRY, leagueLevel, nationalities } from '../data/teams';
import { getFullTeamName, getRole } from '../utils/appHelpers';
import { leagueMinimumFor, payRate, priceOf } from '../utils/contracts';
import { leagueWithArticle, onNhlContract, withTeamArticle } from '../utils/gameHelpers';
import { isDefence } from '../utils/production';

const PLAYED = 0.40;   // how much of the season is gone by December
const any = (list) => list[Math.floor(Math.random() * list.length)];
const round = (n) => Math.round(n / 25000) * 25000;

/** The best men's league in his own country, or null. */
export const homeLeagueOf = (nat) => Object.keys(LEAGUE_COUNTRY)
  .filter(l => LEAGUE_COUNTRY[l] === nat && !isAmateurLeague(l)).sort((a, b) => leagueLevel(a) - leagueLevel(b))[0] || null;

/** Why he'd want out, or null when he's got nothing to complain about. */
export function unhappy(p, seg) {
  const coach = p.relationships?.coach ?? 50, gp = seg?.games || 0;
  if (seg?.league === 'AHL') return 'minors';
  if (p.pos === 'G' ? gp <= 10 : gp <= 18) return 'scratched';
  if (p.pos !== 'G' && (seg?.avgToi || 99) < (isDefence(p.pos) ? 15 : 11.5)) return 'minutes';
  return coach < 38 ? 'coach' : null;
}

const WHY = {
  minors: (club) => `You signed to play in the NHL, and you've spent the winter with ${club}.`,
  scratched: () => "You've watched more games than you've played this season.",
  minutes: () => "You're on the last line, and you sit on the bench for most of the night.",
  coach: () => "You and the coach haven't agreed on anything since October."
};

function sign(p, to, league, salary, from, line) {
  const role = getRole(salary, { ...p, league });
  const name = withTeamArticle(getFullTeamName(to.id, league), league);
  return {
    label: `Sign with ${name}`, subLabel: league === 'NHL' ? 'One year, and a smaller role to start with.' : `The rest of the season in ${leagueWithArticle(league)}, then free agency in the summer.`,
    contract: { salary, role }, isRisky: false, feedback: line(name),
    effect: { fanStatus: 0, ovr: 0, rel: { coach: 10 } }, action: 'MIDSEASON_SIGN',
    actionData: { from, team: to.id, league, salary, role, played: PLAYED, released: true }
  };
}

/** What's there once he's free. Home always has a place for him. A fresh start isn't promised one. */
function market(p, year, reason, club) {
  const from = nhlClubOf(p), abroad = (lg) => round((lg === 'KHL' ? 900000 : leagueLevel(lg) <= 8 ? 350000 : 180000) + Math.max(0, p.ovr - 66) * (lg === 'KHL' ? 90000 : 30000));
  const two = (lg) => [...(getOpponentPool(lg) || [])].sort(() => Math.random() - 0.5).slice(0, 2);
  if (reason === 'home') {
    const lg = homeLeagueOf(p.nat);
    return {
      title: '✍️ GOING HOME',
      desc: `The waiver deadline passed and nobody claimed you. Your contract with ${club} is over, and so is the rest of its money.\nTwo clubs in ${leagueWithArticle(lg)} had your agent on the phone before lunch.`,
      choices: two(lg).map(t => sign(p, t, lg, abroad(lg), from, (name) => `You landed two days later, and half your family was at the airport. ${name.replace(/^the /, 'The ')} had your name on a stall already.`)),
      isMidSeasonEvent: true
    };
  }
  const fair = priceOf(payRate(p), year, { age: p.age, awards: 0 });
  const nhl = p.ovr >= 71 && Math.random() < Math.min(0.8, 0.3 + (p.ovr - 71) * 0.06)
    ? any((getOpponentPool('NHL') || []).filter(t => t.id !== from)) : null;
  const lg = any(['SWISS', 'SHL', 'LIIGA', 'DEL'].filter(l => LEAGUE_COUNTRY[l] !== p.nat));
  return {
    title: '✍️ FREE TO SIGN',
    desc: `The waiver deadline passed and nobody claimed you. Your contract with ${club} is over, and so is the rest of its money.\n${nhl ? 'It took one day for another NHL club to call. They want to see what you can do with real minutes.' : 'No NHL club has called. Your agent says to keep playing somewhere, and try again in July.'}`,
    choices: [
      nhl && sign(p, nhl, 'NHL', Math.max(leagueMinimumFor(year), round(Math.min(1500000, fair * 0.45))), from, (name) => `You signed with ${name}, and the coach put you on his third line for the first game.`),
      ...two(lg).slice(0, nhl ? 1 : 2).map(t => sign(p, t, lg, abroad(lg), from, (name) => `You were on a plane the next night. ${name.replace(/^the /, 'The ')} gave you the ice time you'd been asking for.`))
    ].filter(Boolean),
    isMidSeasonEvent: true
  };
}

/** The club that holds his contract: his own, or the parent of the one he's been sent to. */
const nhlClubOf = (p) => (p.league === 'NHL' ? p.team : p.rights);

/** A day on the wire. Hardly anybody is claimed, and when he is his contract goes with him. */
function wire(p, year, reason, club) {
  const claimed = Math.random() < (p.ovr >= 78 ? 0.12 : 0.04) && any((getOpponentPool('NHL') || []).filter(t => t.id !== nhlClubOf(p)));
  const then = claimed ? {
    title: '📋 CLAIMED',
    desc: `${withTeamArticle(getFullTeamName(claimed.id, 'NHL'), 'NHL', true)} put in a claim an hour before the deadline. Your contract goes with you, so nothing ended, and you play for them now.\nThey need somebody in your position, and they say you'll start tomorrow.`,
    choices: [{ label: 'Report to Your New Club', subLabel: 'Same contract, new team.', isRisky: false, feedback: `You were claimed off waivers by ${withTeamArticle(getFullTeamName(claimed.id, 'NHL'), 'NHL')}, on the contract you'd asked to end.`,
      effect: { fanStatus: 0, ovr: 0 }, action: 'WAIVER_CLAIM', actionData: { team: claimed.id } }],
    isMidSeasonEvent: true
  } : market(p, year, reason, club);
  return {
    title: '📋 THE WAIVER WIRE',
    desc: `The GM shook your hand and said yes. You went on unconditional waivers at two this afternoon.\nEvery other club in the league has until two tomorrow to claim you. If one does, you go there, and your contract goes with you. If nobody does, it's over and you can sign anywhere.`,
    choices: [{ label: 'Wait for Two O’Clock', subLabel: 'You leave your phone on the table, face up.', isRisky: false, feedback: `You and ${club} agreed to end your contract, and you went on unconditional waivers.`, effect: { fanStatus: 0, ovr: 0 }, next: then }],
    isMidSeasonEvent: true
  };
}

/** The meeting, or null when there's no reason for one. */
export function askForRelease(p, seg, year) {
  if (!onNhlContract(p) || p.storylines?.askedOut || p.storylines?.terminated || p.isCaptain || (p.age || 0) < 21 || (seg?.games || 0) + (p.pos === 'G' ? 20 : 0) < 5) return null;
  const why = unhappy(p, seg);
  if (!why || !nhlClubOf(p)) return null;
  const home = !['CAN', 'USA'].includes(p.nat) && homeLeagueOf(p.nat);
  if (Math.random() >= (home ? 0.3 : 0.2)) return null;
  const club = withTeamArticle(getFullTeamName(nhlClubOf(p), 'NHL'), 'NHL');
  const country = nationalities.find(n => n.id === p.nat)?.sentenceName;
  // A club lets go of a man it isn't using. One who's still worth something to it is harder to say yes to.
  const yes = Math.max(0.35, Math.min(0.85, 0.8 - Math.max(0, p.ovr - 74) * 0.05 + (why === 'minors' ? 0.05 : 0)));
  const no = { fanStatus: 0, ovr: 0, rel: { coach: -8, media: 3 } };
  const refusal = 'He heard you out and said no. He has injuries to cover, and he isn’t giving a player away in December. You were back at practice the next morning, and everybody knew.';
  return {
    title: '🚪 A MEETING WITH THE GM',
    desc: `${WHY[why](withTeamArticle(getFullTeamName(p.team, p.league), p.league))} You asked the GM for ten minutes after practice.\nYou can ask him to end your contract. He has to agree, and you give up the rest of the money.${home ? `\nA club in ${country} has told your agent there's a place for you.` : ''}`,
    choices: [
      home && { label: `Ask to Go Home to ${country}`, subLabel: `Play in ${leagueWithArticle(home)} for the rest of the year.`, isRisky: true, successChance: yes, successFeedback: 'The GM said yes. He told you he would have asked for the same thing.', successEffect: { fanStatus: -5, ovr: 0 }, failFeedback: refusal, failEffect: no, next: wire(p, year, 'home', club) },
      { label: 'Ask for a Fresh Start', subLabel: 'You think there’s a better place for you. No club has promised you one.', isRisky: true, successChance: yes, successFeedback: 'The GM said yes. He didn’t try to change your mind.', successEffect: { fanStatus: -5, ovr: 0 }, failFeedback: refusal, failEffect: no, next: wire(p, year, 'fit', club) },
      { label: 'Ask What You Need to Do', subLabel: 'Keep the contract, and earn your place back.', isRisky: false, feedback: 'He gave you two things to work on, and he told the coach that you’d asked.', effect: { fanStatus: 0, ovr: 1, rel: { coach: 8 } } }
    ].filter(Boolean),
    isMidSeasonEvent: true
  };
}
