// SOMEBODY IN THE FAMILY.
//
// About one career in twenty-five has a relative in the game: a brother, a
// father or an uncle. A brother is a real man of the world (utils/world) with
// a career of his own, who can be drafted, play against him and end up in his
// room. A father has a record to pass. An uncle has a rink. One of them says
// something in a summer where there's something to say, each thing once.
import { drawName, surnameOf } from '../../data/names';
import { nhlTeams } from '../../data/teams';
import { getFullTeamName } from '../../utils/appHelpers';
import { ordinal, withTeamArticle } from '../../utils/format';
import { draftRoute, drawDraftPos } from '../../utils/peers';
import { roomFor } from '../../utils/roster';
import { seasonYear } from '../../utils/season';
import { clubKey } from '../../utils/clubs';
import { BROTHER_ID, moveMan, worldMan } from '../../utils/world';

const ODDS = [['brother', 0.02], ['father', 0.01], ['uncle', 0.01]];
const from = (list) => list[Math.floor(Math.random() * list.length)];

/** His relative, drawn once when the career starts, or null for nearly everyone. */
export function drawRelative({ name, nat }, roll = Math.random()) {
  let u = roll;
  const kind = ODDS.find(([, share]) => (u -= share) < 0)?.[0];
  if (!kind) return null;
  let first = '';
  while (!first || name.startsWith(`${first} `)) first = drawName(nat).split(' ')[0];
  const him = { kind, name: `${first} ${surnameOf(name)}`, told: [] };
  if (kind === 'father') return { ...him, team: from(nhlTeams).id, gp: 90 + Math.floor(Math.random() * 600) };
  if (kind === 'uncle') return him;
  const route = draftRoute(nat);
  return {
    ...him, nat, gap: from([-4, -3, -2, -2, -1, 1, 2, 3]), pos: drawDraftPos(Math.random(), 60), peak: 68 + Math.floor(Math.random() * 20),
    league: route.juniorLeague, team: route.juniorTeam
  };
}

const club = (id, league) => withTeamArticle(getFullTeamName(id, league), league);
const safe = (label, subLabel, feedback, effect, action) => ({ label, subLabel, isRisky: false, feedback, effect: { fanStatus: 0, ovr: 0, ...effect }, ...(action ? { action } : {}) });

// What his brother has to tell this summer: [key, event], or null.
function brotherStory(player, f, told) {
  const b = worldMan(player, BROTHER_ID);
  const s = b?.season;
  if (!s) return null;
  const younger = f.gap < 0;
  const where = club(s.team, s.league);
  if (!told('meet')) return ['meet', {
    title: younger ? '👬 YOUR LITTLE BROTHER' : '👬 YOUR BIG BROTHER',
    desc: younger
      ? `${f.name} is ${b.age} and just finished his season with ${where}. He's played every game of his life in your old gear, and now people at the rink stop your parents to talk about him. He wants to know if you'll train with him this summer.`
      : `${f.name} is ${b.age} and plays for ${where}. You've chased him around rinks since you could stand up. He's home for the summer, and he has the ice booked for six every morning.`,
    choices: younger ? [
      safe('Train with him all summer', 'He gets better. You get less done yourself.', `You ran him through everything you know. ${f.name} went back in September a different player.`, { rel: { teammates: 3 } }, 'HELP_BROTHER'),
      safe('Stick to your own program', 'He has his coaches, and you have yours.', 'He said he understood. You had a good summer of work.', { ovr: 1 })
    ] : [
      safe('Be there at six', 'He has never once let you win.', 'He beat you to every puck in June. By August it was about even.', { ovr: 1 }),
      safe('Tell him you need your own path', "You don't want to be known as his little brother.", 'A reporter asked about him at camp, and you talked about yourself. People noticed.', { fanStatus: 20 })
    ]
  }];
  if (b.pick && !told('draft') && b.draftYear >= seasonYear(player) - 1) {
    const mine = player.draftPick;
    return ['draft', {
      title: '📞 HIS NAME GETS CALLED',
      desc: `${withTeamArticle(getFullTeamName(b.draftedBy, 'NHL'), 'NHL', true)} took ${f.name} ${ordinal(b.pick)} overall.${mine ? ` You went ${ordinal(mine)}, ${b.pick < mine ? "and he won't let you forget it" : "and you'd never bring it up, except at every family dinner"}.` : ''} Your mother has been on the phone since Friday.`,
      choices: [
        safe('Be in the building for it', 'Fly in and sit with your parents.', 'The cameras found you before they found him. You were the only one in the family who didn\'t cry, or so you told people.', { fanStatus: 25 }),
        safe('Let him have the night', 'Call him after, when the cameras are gone.', 'You talked for two hours about what the first camp is really like. Your coach heard about it and liked it.', { rel: { coach: 4, teammates: 3 } })
      ]
    }];
  }
  // From here on it's about the club he's with for next season.
  const at = b.now?.team ? b.now : s;
  const hisClub = club(at.team, at.league);
  const same = at.league === player.league;
  const inRoom = same && at.team === player.team;
  const room = roomFor(player.rooms, player.team, player.league);
  if (same && !inRoom && at.league === 'NHL' && !told('against')) return ['against', {
    title: '🆚 BROTHER AGAINST BROTHER',
    desc: `${f.name} is in the NHL with ${hisClub}, and so are you, on the other side. The first meeting is in November. Your parents have asked both clubs which end to sit in.`,
    choices: [
      { label: 'Play him like anyone else', subLabel: 'No favours. He would do the same.', isRisky: true, successChance: 0.55,
        successFeedback: 'You got the better of him all night, and he bought dinner.', successEffect: { fanStatus: 25, ovr: 1 },
        failFeedback: 'His team won, and he pointed at your parents after the horn. Your mother has the picture on her phone.', failEffect: { fanStatus: 5, ovr: 0 } },
      safe('Enjoy the night', 'You both dreamed about this one.', 'You lined up next to him for the anthem and neither of you could keep a straight face.', { fanStatus: 15, rel: { teammates: 4 } })
    ]
  }];
  if (same && !inRoom && room && told('against') && !told('ask') && (player.stats?.nhl?.games || 0) >= 200) return ['ask', {
    title: '📝 A WORD WITH THE GM',
    desc: `${f.name} told you over the summer that he'd like to play with you once before one of you is done. He's with ${hisClub}. The GM owes you a favour.`,
    choices: [
      { label: 'Ask the GM to go and get him', subLabel: "It's a favour you only get to ask for once.", isRisky: true, successChance: 0.5,
        successFeedback: `The trade went through in July. ${f.name} is your teammate.`, successEffect: { fanStatus: 40, ovr: 0, rel: { teammates: 6 } }, successAction: 'BROTHER_JOINS',
        failFeedback: 'The GM made the call and came back shaking his head. The price was too high.', failEffect: { fanStatus: 0, ovr: 0, rel: { coach: -3 } } },
      safe('Leave it alone', 'Rosters are his business.', 'You told your brother it would happen if it was meant to.', { rel: { coach: 4 } })
    ]
  }];
  return null;
}

/** At camp: he and his brother are at the same club, and nobody has said so yet. */
export function brotherHere(player, room) {
  const b = player.family?.kind === 'brother' && worldMan(player, BROTHER_ID);
  const at = b && (b.now?.team ? b.now : b.season);
  if (!at || at.team !== player.team || at.league !== player.league || !room || room.men.some(m => m.worldId === BROTHER_ID)) return null;
  return {
    title: '👬 THE SAME SWEATER',
    desc: `You and ${b.name} are both with ${club(player.team, player.league)} now. You haven't been on the same team since the driveway, and your parents only have to follow one club.`,
    choices: [
      safe('Ask for the stall next to his', 'Somebody has to keep an eye on him.', 'The two of you share a ride to the rink every morning. The room has started calling you by one name.', { fanStatus: 30, rel: { teammates: 8 } }, 'BROTHER_JOINS'),
      safe('Give him some room', 'He should be more than your brother here.', 'You let him make his own friends first. He thanked you for it at Christmas.', { fanStatus: 15, rel: { coach: 6 } }, 'BROTHER_JOINS')
    ],
    isOffseasonEvent: true
  };
}

function elderStory(player, f, told) {
  if (f.kind === 'father') {
    const his = `${f.gp} NHL games, most of them for ${club(f.team, 'NHL')}`;
    if (!told('meet')) return ['meet', {
      title: "👨‍👦 YOUR FATHER'S NAME",
      desc: `${f.name} played ${his}, and every rink you walk into has somebody who remembers him. This summer a reporter asked whether you're here because of the name on your back.`,
      choices: [
        safe('Work with him every day', 'He has seen everything you are about to see.', "He never raised his voice, and he made you do it again until it was right.", { ovr: 1 }),
        safe('Tell the reporter to come and watch', "You'll make your own name.", 'The quote ran everywhere. Your father cut it out and put it on the fridge.', { fanStatus: 25 })
      ]
    }];
    if (!told('passed') && (player.stats?.nhl?.games || 0) > f.gp) return ['passed', {
      title: '👨‍👦 ONE MORE THAN HIM',
      desc: `Your father played ${f.gp} games in the NHL. You passed him this season. He was in the building that night, and nobody told you until after.`,
      choices: [
        safe('Give him the puck', 'He kept all of yours.', 'He turned it over in his hands for a while and asked if you were eating properly.', { fanStatus: 50 }),
        safe('Ask him what took you so long', "It's how the two of you talk.", 'He said he had better linemates. The room heard about it and loved him.', { fanStatus: 20, rel: { teammates: 10 } })
      ]
    }];
    return null;
  }
  if (!told('meet')) return ['meet', {
    title: "🏒 YOUR UNCLE'S RINK",
    desc: `Your uncle ${f.name} played eleven years in the minors and put everything he saved into a rink with one sheet of ice and a bad roof. He's offering you the key for the summer.`,
    choices: [
      safe('Take the key', 'All the ice you want, at any hour.', 'You skated until midnight most of July. He charged you one coffee a day.', { ovr: 1 }),
      safe('Skate with your team instead', 'Your coach runs a summer group.', "Your coach noticed who turned up. Your uncle said the offer doesn't expire.", { rel: { coach: 8 } })
    ]
  }];
  const price = 400000;
  if (!told('rink') && (player.age || 0) >= 27 && (player.stats?.earnings || 0) >= price * 4) return ['rink', {
    title: "🏒 THE ROOF ON YOUR UNCLE'S RINK",
    desc: `The roof finally went over the winter, and ${f.name} is thinking about selling to a developer. Two hundred kids play there. So did you.`,
    choices: [
      safe('Pay for the roof', 'Keep it a rink.', `They put your family's name over the door. Your uncle says it was his idea.`, { fanStatus: 80, money: -price }),
      safe('Tell him to take the money', 'He has earned a rest.', 'He sold in August and bought a boat. He asks about your games more than he talks about the rink.', { fanStatus: -10 })
    ]
  }];
  return null;
}

/** The summer beat. Nothing back means it has stopped the summer for an event. */
export function relatives({ mark, marks, player, setActiveEvent, setPlayer, setScreen }) {
  const f = player.family;
  if (!f || marks.family) return true;
  mark('family');
  const told = (k) => (f.told || []).includes(k);
  const story = f.kind === 'brother' ? brotherStory(player, f, told) : elderStory(player, f, told);
  if (!story) return true;
  setPlayer(p => ({ ...p, family: { ...p.family, told: [...(p.family.told || []), story[0]] } }));
  setActiveEvent({ ...story[1], isOffseasonEvent: true });
  setScreen('event');
}

/** His brother gets better for a summer's work together. */
export const helpBrother = (player) => ({ ...player, family: { ...player.family, peak: Math.min(92, player.family.peak + 3) } });

/** His brother takes a place in his room, from the newest man at his position. */
export function brotherJoins(player) {
  const key = clubKey(player.team, player.league);
  const room = player.rooms?.[key];
  const b = worldMan(player, BROTHER_ID);
  const out = b && [...(room?.men || [])].filter(m => m.pos === b.pos).sort((x, y) => !!x.captain - !!y.captain || (x.years || 0) - (y.years || 0))[0];
  if (!out) return player;
  moveMan(player, b.id, { league: player.league, team: player.team });
  const man = {
    ...out, id: `rm${room.seed + 1}`, name: b.name, nat: b.nat, age: b.age, ovr: b.ovr, peak: b.peak, peakAge: b.peakAge,
    trust: 90, years: 0, gp: 0, lineYears: 0, captain: false, peerId: null, with: null,
    worldId: b.id, pick: b.pick, draftedBy: b.draftedBy, draftYear: b.draftYear
  };
  return {
    ...player,
    rooms: { ...player.rooms, [key]: { ...room, seed: room.seed + 1, men: room.men.map(m => (m === out ? man : m)), leftLastSummer: [...(room.leftLastSummer || []), out] } }
  };
}
