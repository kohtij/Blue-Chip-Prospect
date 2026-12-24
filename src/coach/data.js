// WHAT A COACH CHOOSES FROM.
//
// Archetypes are picked once, at the start of the coaching career. Every
// season deals three perks and three systems from the lists below, and three
// cards: an event, a game moment and another event.
//
// Effects are small numbers on purpose. room, owner and press move the three
// bars on the coach card (0 to 100). edge is how much the rest of the season
// tilts, in hundredths of club strength: a whole season of good calls is worth
// a few places in the table, never a different team.

// The kinds of league some events belong to.
export const AMATEUR = ['OHL', 'WHL', 'QMJHL', 'USHL', 'NCAA'];
const EUROPE = ['ICEHL', 'DEL', 'SWISS', 'SHL', 'LIIGA'];

// How players leave a club in each league a coach can work in, as
// tradeMarketOf in data/teams has it: traded for picks, traded for players,
// sold for a fee, or not at all (college players transfer). Kept here because
// the coaching engine imports nothing from the rest of the game.
export const MARKET = {
  NHL: 'picks', AHL: 'picks', OHL: 'picks', WHL: 'picks', QMJHL: 'picks', USHL: 'picks',
  ECHL: 'players', SPHL: 'players',
  ICEHL: 'fees', DEL: 'fees', SWISS: 'fees', SHL: 'fees', LIIGA: 'fees',
  NCAA: null
};

/**
 * The words that change with the league, for {placeholders} in event text:
 * how a player is moved on, what a rental costs, where a kid was picked and a
 * night out with the fans.
 */
// College programmes belong to their schools, so at an NCAA job the athletic
// director does what an owner and a GM do. Coach chips have no league of their own:
// shortcut: CoachApp sets it each render, pass the league in if chips render elsewhere.
let bossLeague = null;
// At the junior club he owns himself, the man to answer to is the co-owner.
let bossOwn = false;
export const setBossLeague = (league, own = false) => { bossLeague = league; bossOwn = own; };
export const boss = (t, league = bossLeague) => typeof t !== 'string' ? t
  : bossOwn ? t.replace(/\b(a|A)n owner\b/g, '$1 co-owner').replace(/(?<!co-)\bowner\b/g, 'co-owner').replace(/\bOwner\b/g, 'Co-Owner')
  : league !== 'NCAA' ? t
  : t.replace(/\bowner\b/g, 'athletic director').replace(/\bOwner\b/g, 'Athletic Director').replace(/\bOWNER\b/g, 'AD').replace(/\bGM\b/g, 'athletic director');

export function leagueWords(league) {
  const market = MARKET[league] ?? null;
  const europe = EUROPE.includes(league);
  return {
    move_label: market === 'fees' ? 'Ask the GM to sell him' : market ? 'Ask the GM to move him' : 'Let him transfer',
    deal_away: market === 'picks' ? 'The GM moved him for a pick.' : market === 'players' ? 'The GM moved him for a younger forward.'
      : market === 'fees' ? 'The GM sold him to another club.' : 'He entered the transfer portal the next morning.',
    rental_price: market === 'picks' ? 'a first-round pick' : market === 'players' ? 'two of your young forwards' : 'a transfer fee the owner has to find',
    backed_at: league === 'NHL' ? 'at the combine' : europe ? 'on Call-Up Day' : 'at the draft',
    outing: europe ? 'You took the players to the local football derby, and the stand sang your name at half-time.'
      : 'You threw out the first pitch at the baseball game. The players loved it.'
  };
}

// THE COACH'S ATTRIBUTES. Coach OVR is their average, as a player's OVR is.
// Each does one job: Tactics what his system adds, Motivation how fast the
// players sour on him, Development what a young roster gets out of him, Game
// Management his bench calls and minigames, Scouting the kids at the combine.
export const ATTRS = [
  { id: 'tac', code: 'TAC', name: 'Tactics', short: 'Tactics', color: '#3b82f6' },
  { id: 'mot', code: 'MOT', name: 'Motivation', short: 'Motivation', color: '#22E748' },
  { id: 'dev', code: 'DEV', name: 'Development', short: 'Development', color: '#F59E0B' },
  { id: 'game', code: 'GAME', name: 'Game Management', short: 'Game Mgmt', color: '#c084fc' },
  { id: 'sco', code: 'SCO', name: 'Scouting', short: 'Scouting', color: '#38bdf8' }
];

// Where each archetype starts. Every one averages 50.
export const START_ATTRS = {
  tactician: { tac: 58, mot: 46, dev: 48, game: 50, sco: 48 },
  players: { tac: 46, mot: 58, dev: 50, game: 48, sco: 48 },
  taskmaster: { tac: 54, mot: 50, dev: 46, game: 52, sco: 48 },
  developer: { tac: 48, mot: 50, dev: 58, game: 46, sco: 48 },
  benchboss: { tac: 50, mot: 48, dev: 46, game: 58, sco: 48 }
};

// What a player like him brings behind a bench: his first summers of coaching
// teach him more of what he already knew.
const PLAYED = {
  tac: ['Playmaker', 'Two-Way', 'Puck-Mover', 'Powerplay QB', 'Shutdown', 'Technician', 'Puck Handler', 'Rebound Control'],
  mot: ['Power Forward', 'Grinder', 'Enforcer', 'Shot Blocker', 'Workhorse'],
  dev: ['Speedster', 'Dangler', 'Offensive Dynamo', 'Butterfly'],
  game: ['Sniper', 'Point Bomber', 'Hybrid', 'Puck Tracker', 'Reflex']
};
export const playedAttr = (archetype) => Object.keys(PLAYED).find(k => PLAYED[k].includes(archetype)) || null;
/** The attribute each kind of coach is built on. */
export const mainAttr = (archetype) => {
  const start = START_ATTRS[archetype];
  return start ? Object.keys(start).sort((a, b) => start[b] - start[a])[0] : null;
};

// The preseason camp: three cards dealt each summer, each raising an
// attribute or two. Rarer cards raise more.
export const CAMP_CARDS = [
  { id: 'whiteboard', rarity: 'Common', name: 'Whiteboard Week', line: 'A week of drawing up plays with your assistants.', boost: { tac: 2 } },
  { id: 'oneonones', rarity: 'Common', name: 'One-on-Ones', line: 'Twenty minutes with every player before camp opens.', boost: { mot: 2 } },
  { id: 'prospectcamp', rarity: 'Common', name: 'Prospect Camp', line: 'You run the summer camp for the kids yourself.', boost: { dev: 2 } },
  { id: 'latevideo', rarity: 'Common', name: 'Late-Game Video', line: 'Every last-minute situation from last season, on a loop.', boost: { game: 2 } },
  { id: 'juniorrinks', rarity: 'Common', name: 'A Week in Junior Rinks', line: "Five nights, five rinks, and a notebook full of kids' names.", boost: { sco: 2 } },
  { id: 'notes', rarity: 'Common', name: 'Trading Notes', line: 'You swap systems with a coach from another league.', boost: { tac: 1, mot: 1 } },
  { id: 'skills', rarity: 'Common', name: 'A Skills Coach', line: 'You spend the summer on the ice with a skills coach.', boost: { dev: 1, game: 1 } },
  { id: 'sweden', rarity: 'Rare', name: 'Junior Development Course', line: 'Two weeks with the staff who bring the kids through at a big junior club.', boost: { tac: 2, dev: 1 } },
  { id: 'oldcoach', rarity: 'Rare', name: 'Dinner With an Old Coach', line: 'The man who coached you as a kid tells you everything you did wrong.', boost: { mot: 2, game: 1 } },
  { id: 'hlinka', rarity: 'Rare', name: 'Scouting the Hlinka Gretzky', line: 'The best under-18 players in the world, all in one rink.', boost: { sco: 2, dev: 1 } },
  { id: 'nhlstaff', rarity: 'Epic', name: 'A Week With an NHL Staff', line: 'You sit in on every meeting a playoff team has.', boost: { tac: 2, game: 2 } },
  { id: 'leadership', rarity: 'Epic', name: 'A Leadership Course', line: 'A week with people who run armies and hospitals.', boost: { mot: 2, dev: 1, sco: 1 } },
  // Paid out of his own pocket: never in the draw, one offered each summer
  // beside the three, at a share of his salary (paid).
  { id: 'swissbench', rarity: 'Paid', paid: 0.15, name: 'A Month Behind a Swiss Bench', line: 'You pay your own way to shadow a National League staff for a month.', boost: { tac: 3, game: 1 } },
  { id: 'analytics', rarity: 'Paid', paid: 0.15, name: 'A Private Analytics Course', line: 'A data team walks you through how they read a game, one-on-one.', boost: { sco: 2, tac: 2 } },
  { id: 'psych', rarity: 'Paid', paid: 0.15, name: 'A Sports Psychologist of Your Own', line: 'A summer of sessions on handling a room, and yourself.', boost: { mot: 3, game: 1 } }
];

// perks and flaws are what the engine does with each one, in the units the
// coach card shows, for the archetype screen's labels.
export const ARCHETYPES = [
  { id: 'tactician', name: 'Tactician', strength: 'His system does more.', catch: 'The room is slow to buy in.',
    flavor: 'You win games on the whiteboard. Every opponent has a weakness, and your system goes looking for it.',
    perks: [{ name: 'Tactics to start', effect: '+8 TAC' }, { name: 'Team boost from your system', effect: '+50%' }],
    flaws: [{ name: 'Motivation to start', effect: '-4 MOT' }, { name: 'Dressing room, first season at a club', effect: '-4 ROOM' }] },
  { id: 'players', name: "Players' Coach", strength: 'The room starts higher and falls slower.', catch: 'His system does less.',
    flavor: "Players want to play for you. Your door is open, and you'd rather talk a problem out than bench it.",
    perks: [{ name: 'Motivation to start', effect: '+8 MOT' }, { name: 'Dressing room at a new club', effect: '+10 ROOM' }, { name: 'Dressing room and players\' trust you lose', effect: '-50%' }],
    flaws: [{ name: 'Tactics to start', effect: '-4 TAC' }, { name: 'Team boost from your system', effect: '-40%' }] },
  { id: 'taskmaster', name: 'Taskmaster', strength: 'A jump in his first two seasons at a club.', catch: 'The room wears down after that.',
    flavor: 'Practice starts at seven, and the bag skate starts at seven-oh-one for anyone who is late.',
    perks: [{ name: 'Tactics to start', effect: '+4 TAC' }, { name: 'Team rating, first two seasons at a club', effect: '+1 TEAM' }],
    flaws: [{ name: 'Development to start', effect: '-4 DEV' }, { name: 'Dressing room, each season from the third', effect: '-6 ROOM' }] },
  { id: 'developer', name: 'Developer', strength: 'Young rosters play up, and his OVR grows a little faster.', catch: 'Veteran rosters respond less.',
    flavor: "Give you a nineteen-year-old with good hands and you'll give back a player. Veterans set in their ways are another matter.",
    perks: [{ name: 'Development to start', effect: '+8 DEV' }, { name: 'Team rating with a young roster', effect: '+1 TEAM' }, { name: 'Development after a good season with a young roster', effect: '+3 DEV' }],
    flaws: [{ name: 'Game Management to start', effect: '-4 GAME' }, { name: 'Team rating with a veteran roster', effect: '-0.5 TEAM' }] },
  { id: 'benchboss', name: 'Bench Boss', strength: 'Better odds in game moments and the playoffs.', catch: 'Little help over the regular season.',
    flavor: "You're at your best with two minutes left and the season on the line. October and November bore you.",
    perks: [{ name: 'Game Management to start', effect: '+8 GAME' }, { name: 'Odds in bench calls', effect: '+10%' }, { name: 'Team rating in the playoffs', effect: '+1 TEAM' }],
    flaws: [{ name: 'Development to start', effect: '-4 DEV' }, { name: 'Team boost from your Coach OVR, regular season', effect: '-40%' }] }
];

// leans: the units it gets more out of. risk: the unit it leaves exposed.
// room: what the room thinks of it on day one. playoffs: extra in the spring.
// start: what the first stretch costs while they learn it.
export const SYSTEMS = [
  { id: 'trap', name: 'Neutral Zone Trap', line: 'Clog the middle and wait for mistakes.', leans: ['defence', 'goaltending'], risk: ['forwards'] },
  { id: 'forecheck', name: 'Aggressive Forecheck', line: 'Two men in on the puck, every shift.', leans: ['forwards'], risk: ['defence'] },
  { id: 'rungun', name: 'Run and Gun', line: 'Score more than they do and hope the goalie holds.', leans: ['forwards'], risk: ['goaltending'] },
  { id: 'possession', name: 'Puck Possession', line: 'Keep the puck and make them chase it.', leans: ['forwards', 'defence'], risk: [], start: -0.02, later: 0.012 },
  { id: 'counter', name: 'Counterattack', line: 'Sit back, then go the other way fast.', leans: ['goaltending', 'forwards'], risk: ['defence'] },
  { id: 'heavy', name: 'Heavy Hockey', line: 'Grind them down along the boards.', leans: ['defence'], risk: ['forwards'], playoffs: 0.015 },
  { id: 'activate', name: 'Activate the Defence', line: 'The defencemen join every rush.', leans: ['defence', 'forwards'], risk: ['goaltending'] },
  { id: 'collapse', name: 'Collapse and Block', line: 'Five men in front of the net and a lot of blocked shots.', leans: ['goaltending'], risk: ['forwards'] },
  { id: 'fourlines', name: 'Roll Four Lines', line: 'Everybody plays, nobody gets tired.', leans: [], risk: [], room: 6 },
  { id: 'stars', name: 'Ride the Stars', line: 'The best players get the ice time.', leans: ['forwards'], risk: [], strength: 0.008, room: -6 }
];

export const PERKS = [
  { id: 'video', name: 'Video Coach', line: 'Every opponent broken down, shift by shift.', moments: 0.12 },
  { id: 'strength', name: 'Strength Coach', line: 'The legs are still there in March.', strength: 0.012 },
  { id: 'veteran', name: 'Veteran Assistant', line: 'An old pro the players go to first.', room: 10 },
  { id: 'powerplay', name: 'Power-Play Specialist', line: 'A few more goals with the man advantage.', strength: 0.012 },
  { id: 'goalie', name: 'Goalie Coach', line: 'Somebody who only works with the goalies.', strength: 0.012 },
  { id: 'dinner', name: 'Dinner With the Owner', line: 'He likes you before a game is played.', owner: 12 },
  { id: 'writer', name: 'A Friendly Beat Writer', line: 'The paper gives you the benefit of the doubt.', press: 20 },
  { id: 'clinic', name: 'Summer Coaching Clinic', line: 'A week in Sweden learning from the best.', growth: 1 },
  // Paid out of his own pocket, a share of his salary (paid): never in the
  // draw, offered every preseason as a fourth choice.
  { id: 'ownassistant', paid: 0.25, name: 'An Assistant on Your Own Dime', line: 'The club wouldn\'t pay for him, so you do.', strength: 0.02, moments: 0.04 },
  { id: 'analytics', name: 'Analytics Department', line: 'Better lineups, and better calls late in games.', strength: 0.008, moments: 0.04 },
  { id: 'cupwinner', name: 'Cup-Winning Assistant', line: "He's been through a long spring before.", playoffs: 0.025 },
  { id: 'psych', name: 'Sports Psychologist', line: 'Calmer players, and a calmer bench late in games.', room: 6, moments: 0.04 }
];

// An option either just happens, or carries odds: it works that often, and
// fail is what happens otherwise. pro: only in leagues where the players are
// grown men on contracts, never in junior or college.
export const EVENTS = [
  {
    id: 'late-captain', title: 'The Captain Missed the Bus',
    text: 'Your captain walks into the morning skate twenty minutes late, coffee in hand. The whole room is watching to see what you do.',
    options: [
      { label: 'Sit him for a period', effects: { room: 6, edge: -0.5 }, story: { key: 'captainGrudge', role: 'captain' }, result: 'He watched the first period from the end of the bench. The young guys noticed, and nobody has been late since.' },
      { label: 'Have a quiet word', effects: { room: -4, press: 2 }, result: 'He apologised and played well. A couple of the veterans now wonder if the rules are the same for everyone.' }
    ]
  },
  {
    id: 'goalie-slump', title: 'Your Starter Is Fighting the Puck',
    text: "Your number one has let in four goals in three straight starts. The backup has been sharp in practice.",
    options: [
      { label: 'Ride your starter', odds: 0.55, effects: { edge: 1, room: 3 }, result: 'He stopped 38 the next night and hasn\'t looked back.',
        fail: { effects: { edge: -1.5, owner: -5 }, result: 'Two more soft goals and two more losses. The owner asked why it took so long to make a change.' } },
      { label: 'Start the backup', effects: { edge: 0.5, room: -4 }, story: { key: 'benchedStarter', role: 'goalie' }, result: 'The backup won three of four. Your starter is sulking, and the room can tell.' }
    ]
  },
  {
    id: 'hot-rookie', title: 'The Kid Is Ready',
    text: 'A nineteen-year-old forward has been the best player in practice for a month. Putting him on the second line means bumping a veteran.',
    options: [
      { label: 'Give him the minutes', odds: 0.5, effects: { edge: 1.5, press: 5 }, story: { key: 'rookieYear', role: 'kid' }, result: 'Five goals in his first ten games. The paper is calling him the find of the season.',
        fail: { effects: { edge: -1, room: -3 }, result: "He looked lost against men and the veteran you bumped hasn't forgotten." } },
      { label: 'Ease him in', effects: { room: 3 }, result: 'Fourth-line minutes and a lot of video. The veterans like that he had to wait his turn.' }
    ]
  },
  {
    id: 'owner-favourite', title: 'The Owner Has a Favourite',
    text: 'The owner calls after a loss. He wants his favourite veteran back on the power play, the one you took off it a week ago.',
    options: [
      { label: 'Put him back on', effects: { owner: 8, edge: -1 }, result: 'The owner is happy, and the power play has gone cold again.' },
      { label: 'Tell him no', effects: { owner: -8, room: 4 }, result: 'The call ended early. Word got around the room that you stood your ground.' }
    ]
  },
  {
    id: 'lost-the-room', title: '"Have You Lost the Room?"',
    text: 'Third loss in a row, and the first question at the press conference is whether the players have stopped listening to you.',
    options: [
      { label: 'Laugh it off', effects: { press: 6 }, result: 'The line got a laugh and made the late news. Nobody wrote the story they came in to write.' },
      { label: 'Snap back', odds: 0.4, effects: { press: 8, room: 10 }, result: 'The clip went everywhere. The players loved it.',
        fail: { effects: { press: -10 }, result: 'It came across as rattled, and that became the story for a week.' } },
      { label: 'Keep it short', effects: { press: -3, room: 4 }, result: 'Two-word answers. The writers took it as a yes, and the players liked that you gave them nothing.' }
    ]
  },
  {
    id: 'flat-practice', title: 'Going Through the Motions',
    text: 'Practice is flat. Passes are lazy, nobody is talking and a few guys are checking the clock.',
    options: [
      { label: 'Bag skate', effects: { room: -6, edge: 1.5 }, result: 'Forty minutes of lines and no pucks. They hated you for a day and won the next four.' },
      { label: 'Cancel it and go bowling', effects: { room: 7, edge: -0.5 }, result: 'The goalie bowled a 210. Nobody has stopped talking about it.' }
    ]
  },
  {
    id: 'trade-request', title: 'A Veteran Wants Out',
    text: 'One of your veterans wants out. He wants more ice time, and he says he can get it somewhere else.',
    options: [
      { label: 'Back his request', effects: { room: 4, owner: -5 }, result: '{deal_away} The room respected that you were honest with him.' },
      { label: 'Talk him into staying', odds: 0.5, effects: { room: 5, edge: 0.5 }, story: { key: 'loyalVet', role: 'vet' }, result: 'An hour in your office and a bigger role on the penalty kill. He\'s all in.',
        fail: { effects: { room: -6 }, result: 'He stayed, and let everyone know he didn\'t want to.' } }
    ]
  },
  {
    id: 'hurt-star', title: 'He Wants to Play Hurt',
    text: 'Your best forward tweaked his knee. The trainer says a week off. He says he\'s fine to go tonight.',
    options: [
      { label: 'Let him play', odds: 0.6, effects: { edge: 1.5 }, result: 'Two goals and a limp afterwards. He was fine by the weekend.',
        fail: { effects: { edge: -2, press: -6 }, story: { key: 'hurtStar', role: 'star' }, result: 'He lasted two shifts and missed a month. Everyone is asking why he dressed.' } },
      { label: 'Sit him', effects: { edge: -0.5, room: 3 }, result: 'He was angry for a day, then came and thanked you.' }
    ]
  },
  {
    id: 'cold-line', title: 'Your Top Line Has Gone Cold',
    text: "Eight games and not one goal from your top line. They insist it's about to turn.",
    options: [
      { label: 'Break them up', odds: 0.55, effects: { edge: 1.5 }, result: 'Both new lines scored that night.',
        fail: { effects: { edge: -0.5, room: -4 }, result: 'Nothing changed except the mood.' } },
      { label: 'Stick with them', effects: { room: 3 }, result: 'They thanked you for the faith. The goals came, slowly.' }
    ]
  },
  {
    id: 'cheap-shot', title: 'A Run at Your Star',
    text: 'Late in a blowout loss, their enforcer drove your best player into the boards from behind. You play them again Saturday.',
    options: [
      { label: 'Dress a fighter Saturday', odds: 0.5, effects: { room: 8, press: 4 }, result: 'The fight came in the first shift. Nobody touched your star after that.',
        fail: { effects: { edge: -1.5, owner: -5 }, result: 'Your fighter took a five-game suspension and the league fined the club.' } },
      { label: 'Beat them on the scoreboard', effects: { press: 3, room: -3 }, result: 'You won 4-1. A few players wished you had done more.' }
    ]
  },
  {
    id: 'assistant-offer', title: 'Your Assistant Has an Offer',
    text: 'Your best assistant has been offered a head coaching job in a lower league. He would stay for more money.',
    options: [
      { label: 'Let him go', effects: { room: -2, press: 3 }, result: 'He left with a handshake. People around the league say good things come out of your staff.' },
      { label: 'Ask the owner to pay him', effects: { owner: -6, edge: 1 }, result: "The owner paid, and grumbled. He's turned your penalty kill around." }
    ]
  },
  {
    id: 'leak', title: 'The Lineup Leaked',
    text: 'Your lineup was on a reporter\'s feed two hours before you told the team. Somebody in the room is talking.',
    options: [
      { label: 'Find out who', effects: { room: -6, edge: 0.5 }, result: 'It was a fourth-liner. He was in the press box for a week and the leaks stopped.' },
      { label: 'Let it go', effects: { press: -3, room: 2 }, result: 'You moved on. The reporter keeps getting good tips.' }
    ]
  },
  {
    id: 'road-trip', title: 'Six Games in Ten Nights',
    text: 'The longest road trip of the year. The players want a night out in the middle of it.',
    options: [
      { label: 'Team dinner, early curfew', effects: { room: 4, edge: 0.5 }, result: 'Steaks and stories, and everyone in bed by eleven. You went 4-2 on the trip.' },
      { label: 'Give them the night', odds: 0.6, effects: { room: 7 }, result: 'They came back closer. Nothing ended up online.',
        fail: { effects: { room: 3, press: -6, owner: -4 }, result: 'A video ended up online. It was mostly harmless, but the owner saw it.' } }
    ]
  },
  {
    id: 'booed-goalie', title: 'The Crowd Turns on Your Goalie',
    text: 'Your goalie gets booed off the ice after letting in a goal from centre. He looked shaken in the room.',
    options: [
      { label: 'Defend him in public', effects: { room: 5, press: -4 }, story: { key: 'loyalGoalie', role: 'goalie' }, result: '"He\'s won us more games than anyone." The fans weren\'t convinced, but he was.' },
      { label: 'Say nothing', effects: { press: 2, room: -3 }, result: 'The story went away in two days. He noticed you didn\'t speak up.' }
    ]
  },
  {
    id: 'system-doubt', title: 'The Veterans Question Your System',
    text: 'Three veterans come to your office together. They think your system is costing them points.',
    options: [
      { label: 'Hold your ground', odds: 0.5, effects: { edge: 1.5, room: 3 }, result: 'You showed them the numbers. A month later they were selling it to the rookies.',
        fail: { effects: { room: -8 }, result: 'They nodded, left, and kept playing their own way.' } },
      { label: 'Meet them halfway', effects: { room: 5, edge: -1 }, result: 'They feel heard, and the system is a little looser now.' }
    ]
  },

  // The room's own stories. {captain}, {star}, {kid}, {vet} and {goalie} are
  // men in this season's room, and trust moves what that one man thinks of
  // you. An event with when only comes up if the room is in that state.
  {
    id: 'captain-last-year', title: 'One More Run',
    when: ({ men, cast }) => (men.find(m => m.id === cast.captain)?.age || 0) >= 34,
    text: '{captain} tells you this is his last season. He wants to go out on a long playoff run, and he wants more ice time to do it.',
    options: [
      { label: 'Give him the minutes', effects: { trust: { captain: 12 }, room: 4, edge: -0.5 }, story: { key: 'captainFarewell', role: 'captain' }, result: '{captain_last} is skating like he\'s thirty again. The kids behind him are waiting a little longer.' },
      { label: 'Keep his role as it is', effects: { trust: { captain: -6 }, edge: 0.5 }, story: { key: 'captainFarewell', role: 'captain' }, result: 'He took it like a pro, but the hug at the end of practice has gone.' }
    ]
  },
  {
    id: 'homesick-kid', title: 'A Long Way From Home',
    text: '{kid} is nineteen and a long way from home. His billet family says he has hardly eaten in a week.',
    options: [
      { label: 'Fly his parents in', effects: { trust: { kid: 12 }, owner: -3, edge: 0.5 }, story: { key: 'kidSettled', role: 'kid' }, result: 'His mother stayed a week and cooked for half the team. He scored twice on the Saturday.' },
      { label: 'Ask {captain_last} to look after him', effects: { trust: { kid: 6, captain: 4 }, room: 3 }, result: '{captain_last} had him over for dinner three nights running. The kid is smiling again.' }
    ]
  },
  {
    id: 'star-contract', pro: true, title: 'Contract Year',
    text: '{star} is in the last year of his deal, and his agent is quoted in the paper every week.',
    options: [
      { label: 'Push the GM to sign him', effects: { trust: { star: 8 }, owner: -4, edge: 1 }, story: { key: 'starPaid', role: 'star' }, result: 'Five years, signed before Christmas. {star_last} was the best player on the ice the next night.' },
      { label: 'Tell him to focus on hockey', odds: 0.5, effects: { edge: 1, press: 3 }, result: 'He did. A point a game and no more quotes in the paper.',
        fail: { effects: { trust: { star: -8 }, edge: -1 }, result: 'He took it badly. The agent is still talking and {star_last} has gone quiet.' } }
    ]
  },
  {
    id: 'tired-goalie', title: 'Eleven Straight Starts',
    text: '{goalie} has started eleven games in a row, and it\'s starting to show in the third period.',
    options: [
      { label: 'Give him a week off', effects: { edge: 0.5, trust: { goalie: -3 } }, result: "The backup held the fort. {goalie_last} hated sitting, but he came back sharp." },
      { label: 'Keep riding him', odds: 0.5, effects: { edge: 1.5, trust: { goalie: 6 } }, result: 'He found a second wind and stole two games on his own.',
        fail: { effects: { edge: -1.5 }, result: 'Four goals on twenty shots in the next one. He needed the rest.' } }
    ]
  },
  {
    id: 'scratched-vet', title: 'Healthy Scratch',
    text: '{vet} has been a healthy scratch twice this month. He wants to know where he stands.',
    options: [
      { label: 'Tell him the truth', effects: { trust: { vet: -6 }, room: 3 }, result: 'It was a hard conversation. The rest of the room respected that you had it to his face.' },
      { label: 'Put him back in the lineup', effects: { trust: { vet: 8 }, edge: -0.5 }, result: 'He played hard, and slowly. The young guys noticed whose spot he took.' }
    ]
  },
  {
    id: 'mentor', title: 'Extra Ice',
    text: '{vet} offers to stay after practice every day and work with {kid} on his game without the puck.',
    options: [
      { label: 'Let them work', effects: { trust: { vet: 6, kid: 4 } }, result: 'By March the kid was killing penalties. {vet_last} won\'t take any credit for it.' },
      { label: 'Leave it to your assistants', effects: { trust: { vet: -4 }, edge: 1 }, result: 'The assistants had a plan, and the kid improved fast. {vet_last} thinks you didn\'t trust him with the kid.' }
    ]
  },
  {
    id: 'overtime-penalty', title: 'A Penalty in Overtime',
    text: '{star} took a lazy hooking penalty in overtime, and they scored on the power play to win.',
    options: [
      { label: 'Sit him for a period', odds: 0.5, effects: { room: 5, edge: 0.5 }, result: 'He sat without a word and was the best player on the ice the next night.',
        fail: { effects: { trust: { star: -10 }, edge: -1 }, result: 'He sulked through the rest of the week and it showed.' } },
      { label: 'Let it go', effects: { trust: { star: 3 }, room: -3 }, result: 'Nothing was said. A few players noticed that nothing was said.' }
    ]
  },
  {
    id: 'baby-on-the-way', pro: true, title: 'Any Day Now',
    text: '{goalie}\'s wife is due any day, right in the middle of a five-game road trip.',
    options: [
      { label: 'Send him home', effects: { trust: { goalie: 12 }, room: 3, edge: -1 }, result: 'It was a baby girl, and he\'d run through a wall for you now.' },
      { label: 'Leave it up to him', effects: { trust: { goalie: 2 } }, result: 'He stayed for three games and flew home for the birth. He was a little distracted in the nets.' }
    ]
  },
  {
    id: 'letters', title: 'Naming the Alternates',
    text: 'Time to hand out the A\'s. The obvious picks are {vet} and {star}, but {kid} has been the loudest voice in the room.',
    options: [
      { label: '{vet_last} and {star_last}', effects: { trust: { vet: 5, star: 5 }, room: 2 }, result: 'Nobody was surprised, and the veterans liked it that way.' },
      { label: 'Give one to {kid_last}', effects: { trust: { kid: 10, vet: -6 }, press: 3 }, result: 'The youngest alternate in club history. {vet_last} shook his hand and said nothing else.' }
    ]
  },
  {
    id: 'tv-crew', title: 'The Cameras Want the Kid',
    text: 'A TV crew wants to follow {kid} around for a week for a feature on the league\'s best young players.',
    options: [
      { label: 'Let them film', odds: 0.6, effects: { press: 6, trust: { kid: 4 } }, story: { key: 'kidCelebrity', role: 'kid' }, result: 'It aired on a Saturday night and the arena was full the next week.',
        fail: { effects: { press: 3, edge: -1 }, result: 'He played like a man with a camera following him, which he was.' } },
      { label: 'Say no', effects: { press: -2, trust: { kid: -2 } }, result: 'The station ran a smaller story about a rival\'s rookie instead.' }
    ]
  },
  {
    id: 'star-silent', title: 'The Silent Treatment',
    when: ({ men, cast }) => (men.find(m => m.id === cast.star)?.trust ?? 50) < 40,
    text: '{star} hasn\'t said a word to you in two weeks. He does his shifts and leaves.',
    options: [
      { label: 'Take him to lunch', odds: 0.6, effects: { trust: { star: 14 }, edge: 1 }, result: 'Two hours, and most of it wasn\'t about hockey. He played his best game of the year that night.',
        fail: { effects: { trust: { star: -4 } }, result: 'He was polite and gave nothing away. Lunch was expensive.' } },
      { label: '{move_label}', effects: { room: 4, owner: -4, edge: -1, leaves: 'star' }, story: { key: 'oldStar', role: 'star' }, result: 'He was gone within the month. The room is quieter, and happier for it.' }
    ]
  },
  {
    id: 'captain-questions', title: 'The Captain Has Doubts',
    when: ({ men, cast }) => (men.find(m => m.id === cast.captain)?.trust ?? 50) < 40,
    text: '{captain} has been questioning your calls in front of the team. A couple of the younger players are starting to copy him.',
    options: [
      { label: 'Take the C off him', odds: 0.45, effects: { room: 8, edge: 1, stripC: 'captain' }, story: { key: 'oldCaptain', role: 'captain' }, result: 'It was brutal, and nobody has questioned a call since.',
        fail: { effects: { room: -10, trust: { captain: -15 }, press: -6 }, result: 'Half the room sided with him. The story was in every paper for a week.' } },
      { label: 'Talk it out behind closed doors', effects: { trust: { captain: 10 }, room: -2 }, result: 'An hour with the door shut. Afterwards he told the room to get behind you.' }
    ]
  },
  {
    id: 'owner-in-the-room', title: 'The Owner Comes Downstairs',
    when: ({ coach }) => (coach?.owner ?? 60) < 40,
    text: 'After a bad loss the owner walks into the dressing room unannounced and asks you, in front of everyone, what the plan is.',
    options: [
      { label: 'Answer him there', odds: 0.5, effects: { owner: 8, room: 5 }, result: 'Calm, clear, two minutes. He nodded and left. The players saw you hold your ground.',
        fail: { effects: { owner: -6, room: -4 }, result: 'He didn\'t like the answer and said so. Everyone heard.' } },
      { label: 'Ask to speak in your office', effects: { owner: 3, room: -3 }, result: 'The owner liked the privacy. The players wanted to see you stand up for them.' }
    ]
  },
  {
    id: 'charity-game', title: 'A Night Off for a Good Cause',
    when: ({ coach }) => (coach?.room ?? 50) >= 70,
    text: 'The room is in a good place. The players want to play a charity game against the local firefighters on your one night off.',
    options: [
      { label: 'Lace up yourself', effects: { press: 8, room: 4, owner: -4 }, result: "You scored a goal and pulled a hamstring. The photo was on the front page, and the owner wasn't amused." },
      { label: 'Let them go without you', effects: { press: 4, room: 2 }, result: 'They raised a lot of money and nobody got hurt.' }
    ]
  },
  {
    id: 'kid-breakout', title: 'He Can Do It All',
    when: ({ men, cast }) => (men.find(m => m.id === cast.kid)?.trust ?? 50) >= 62,
    text: '{kid} trusts you now, and it shows. He wants to try the point on the power play.',
    options: [
      { label: 'Give it to him', odds: 0.55, effects: { edge: 2, trust: { kid: 6 } }, story: { key: 'kidRising', role: 'kid' }, result: 'Three power-play goals in two weeks. Scouts from other clubs have started calling.',
        fail: { effects: { edge: -1 }, result: 'Two shorthanded goals against in a week. He\'s back on the second unit, for now.' } },
      { label: 'Not yet', effects: { trust: { kid: -4 } }, result: 'He nodded, and he\'ll ask again next month.' }
    ]
  },

  // THE STRETCH RUN. Drawn when the season gets there, from the ones that
  // read the table: place, target and spots are where things stand.
  {
    id: 'running-away', title: 'Running Away With It', late: true,
    when: ({ place }) => place != null && place <= 2,
    text: "You're top of the table with a month left, and a couple of your regulars are playing through knocks.",
    options: [
      { label: 'Rest them for the playoffs', effects: { room: 4, edge: 1 }, result: 'You dropped a few points and nobody cared. Everyone will be healthy in April.' },
      { label: 'Keep pushing for first', odds: 0.6, effects: { edge: 1, press: 3 }, result: 'First place, home ice all the way, and nobody got hurt.',
        fail: { effects: { edge: -2 }, result: 'Your best defenceman broke a finger blocking a shot in a game that didn\'t matter.' } }
    ]
  },
  {
    id: 'bubble', title: 'On the Bubble', late: true,
    when: ({ place, spots }) => place != null && Math.abs(place - spots) <= 2,
    text: "Twelve games left and you're fighting for the last playoff spot. Every point counts now.",
    options: [
      { label: 'Shorten the bench', odds: 0.5, effects: { edge: 3, room: -2 }, result: 'Your top two lines played every big minute, and they were up to it.',
        fail: { effects: { edge: -1, room: -4 }, result: 'Your top line ran out of legs, and the fourth line wondered why it was there.' } },
      { label: 'Trust the whole group', effects: { room: 4, edge: 0.5 }, result: 'Everybody played, everybody chipped in, and the room has never been tighter.' }
    ]
  },
  {
    id: 'lost-cause', title: 'Out of the Race', late: true,
    when: ({ place, spots }) => place != null && place > spots + 3,
    text: "You're out of the playoff race with a month to go. The GM wants {kid} playing big minutes so he can see what he has.",
    options: [
      { label: 'Play the kids', effects: { trust: { kid: 10 }, owner: 4, edge: -1 }, result: '{kid_last} played twenty minutes a night and looked like he belonged.' },
      { label: 'Keep playing to win', effects: { room: 3, press: 2, owner: -3 }, result: 'Two more wins for the veterans. The GM wanted to see the future instead.' }
    ]
  },
  {
    id: 'deadline-rental', title: 'A Rental at the Deadline', late: true,
    when: ({ place, spots, league }) => place != null && place <= spots + 1 && !AMATEUR.includes(league),
    text: "The GM can bring in a veteran for the playoff run. It costs {rental_price} and {kid}'s spot in the lineup.",
    options: [
      { label: 'Make the deal', effects: { edge: 2.5, owner: -3, trust: { kid: -8 } }, result: 'The veteran scored in his first game. {kid_last} watched it from the press box.' },
      { label: 'Keep the group together', effects: { room: 4, trust: { kid: 4 } }, result: 'The room took it as a vote of confidence, and the kid kept his spot.' }
    ]
  },
  {
    id: 'vote-of-confidence', title: 'A Vote of Confidence', late: true,
    when: ({ coach }) => (coach?.owner ?? 60) < 35,
    text: 'The owner tells the papers you have his full support. In this business that usually means the opposite.',
    options: [
      { label: 'Answer it with four straight wins', odds: 0.4, effects: { owner: 12, press: 5, edge: 1 }, result: 'Four wins, and the owner was at the morning skate with coffee for everybody.',
        fail: { effects: { owner: -6 }, result: 'You won one of the four. The owner has stopped returning calls.' } },
      { label: 'Ask him to say it to your face', odds: 0.5, effects: { owner: 8 }, result: 'He did, and he meant it. You have until the summer.',
        fail: { effects: { owner: -8, press: -4 }, result: 'The meeting was short. The story about it was long.' } }
    ]
  },
  {
    id: 'ahead-of-schedule', title: 'Ahead of Schedule', late: true,
    when: ({ place, target }) => place != null && place <= target - 4,
    text: 'Nobody expected you to be this good this soon, and the fans are already booking playoff tickets.',
    options: [
      { label: 'Enjoy it with them', effects: { press: 6, room: 3 }, result: '{outing}' },
      { label: "Keep everyone's feet on the ground", effects: { room: -2, edge: 1 }, result: "Nobody's celebrating yet. A few players think you could smile once in a while." }
    ]
  },

  // WHERE HE COACHES. Junior and college, the NHL, the AHL and Europe each
  // have their own trouble.
  {
    id: 'exam-week', title: 'Exam Week',
    when: ({ league }) => AMATEUR.includes(league),
    text: '{kid} has his exams the same week as a three-game road trip. His school wants him home.',
    options: [
      { label: 'Send him home to write them', effects: { trust: { kid: 8 }, edge: -1, press: 2 }, result: 'He passed everything. His mother sent you a card.' },
      { label: 'Take him on the trip', effects: { trust: { kid: -6 }, edge: 0.5 }, result: 'He wrote two exams in a hotel conference room and was tired for the third game.' }
    ]
  },
  {
    id: 'scouts-in-the-stands', title: 'Scouts in the Stands',
    when: ({ league }) => AMATEUR.includes(league),
    text: "Every NHL club has a scout in the building for {star}, and he's pressing, trying to do it all himself.",
    options: [
      { label: 'Tell him to keep it simple', odds: 0.55, effects: { edge: 1.5, trust: { star: 5 } }, result: 'Two simple plays, two goals. The scouts wrote him up as mature.',
        fail: { effects: { trust: { star: -5 } }, result: 'He nodded and kept trying to beat five players at once.' } },
      { label: 'Cut his minutes for a week', effects: { trust: { star: -8 }, room: 3 }, result: 'The scouts saw less of him. The rest of the team saw a coach who treats everyone the same.' }
    ]
  },
  {
    id: 'national-panel', title: 'The National Panel',
    when: ({ league }) => league === 'NHL',
    text: 'An analyst on the national broadcast calls you the most overrated coach in the league.',
    options: [
      { label: 'Fire back', odds: 0.4, effects: { press: 6, room: 5 }, result: 'Your answer ran on every highlight show, and the players printed it on T-shirts.',
        fail: { effects: { press: -8 }, result: 'You sounded thin-skinned, and the analyst got another week out of it.' } },
      { label: 'Say nothing', effects: { press: -2 }, result: 'The story died in two days. You went 4-1 that week.' }
    ]
  },
  {
    id: 'outdoor-game', title: 'The Outdoor Game',
    when: ({ league }) => league === 'NHL',
    text: "You're playing outdoors in a football stadium in front of 60,000 people, and the forecast says snow.",
    options: [
      { label: 'Practise outside the day before', odds: 0.6, effects: { edge: 1.5, room: 4 }, result: 'The guys loved it, and they had the feel of the ice before the other team did.',
        fail: { effects: { edge: -1 }, result: 'Two players caught a cold, and the ice was worse than the forecast.' } },
      { label: 'Practise indoors as normal', effects: { room: -2 }, result: 'It was the sensible call, but some of the players wanted the memory more than the edge.' }
    ]
  },
  {
    id: 'the-call-up', title: 'The Call-Up',
    when: ({ league }) => league === 'AHL',
    text: 'The NHL club wants {star} for a week, right before your biggest games of the month.',
    options: [
      { label: 'Send him with your blessing', effects: { trust: { star: 8 }, edge: -1, owner: 3 }, story: { key: 'calledUp', role: 'star' }, result: 'He played four NHL games and came back a better player.' },
      { label: 'Ask the GM to wait', odds: 0.3, effects: { edge: 1 }, result: 'The GM agreed to wait a week. You won all three.',
        fail: { effects: { owner: -6, trust: { star: -6 } }, result: "The NHL club made the call anyway, and {star_last} heard you'd tried to stop it." } }
    ]
  },
  {
    id: 'three-in-three', title: 'Three in Three',
    when: ({ league }) => !AMATEUR.includes(league),
    text: 'Three games in three nights, two of them on the road.',
    options: [
      { label: 'Start the backup in the middle game', effects: { edge: 0.5, trust: { goalie: -3 } }, result: 'The backup was fine and {goalie_last} was fresh for the third.' },
      { label: 'Ride {goalie_last} all three', odds: 0.5, effects: { edge: 1.5, trust: { goalie: 4 } }, result: 'Three starts, three wins. He wants to do it again.',
        fail: { effects: { edge: -1.5 }, result: 'He was out on his feet by the third period of the third game.' } }
    ]
  },
  {
    id: 'lost-in-translation', title: 'Lost in Translation',
    when: ({ league }) => EUROPE.includes(league),
    text: 'Half the room speaks the local language and half speaks English, and your systems meeting went badly.',
    options: [
      { label: 'Hire an interpreter', effects: { owner: -3, room: 5, edge: 0.5 }, result: 'Meetings take twice as long and everyone understands them.' },
      { label: 'Learn the language yourself', odds: 0.5, effects: { press: 6, room: 6 }, result: 'Your first press conference in the local language went down very well.',
        fail: { effects: { press: -3 }, result: 'Your first press conference in the local language became a meme.' } }
    ]
  },

  // STORIES picked up a season later. {story} is the man the story is about.
  {
    id: 'kid-rising', title: "He's Not a Kid Anymore", story: 'kidRising',
    text: '{story} broke out last season. He wants a letter on his sweater and first-unit power-play time.',
    options: [
      { label: 'Give him both', effects: { room: -3, edge: 1.5 }, result: 'He was worth it, and a couple of veterans felt passed over.' },
      { label: 'Make him earn the letter', odds: 0.55, effects: { room: 3, edge: 1 }, result: 'He earned it by Christmas, which made it mean more.',
        fail: { effects: { edge: -1 }, result: 'He sulked for a month before he got over it.' } }
    ]
  },
  {
    id: 'farewell', title: 'A Familiar Face', story: 'captainFarewell', gone: true,
    text: '{story} retired in the summer. He calls to ask if there\'s a place for him on your staff.',
    options: [
      { label: 'Hire him as an assistant', effects: { room: 6, owner: -3, edge: 0.5 }, result: 'The players still call him captain.' },
      { label: 'Wish him well', effects: { press: 2 }, result: "He went into television, and he's kind about you on air." }
    ]
  },
  {
    id: 'old-star', title: 'The Old Star Comes Back', story: 'oldStar', gone: true,
    text: '{story} came back to town with his new club and scored twice against you. The press wants to know if you regret moving him.',
    options: [
      { label: "Say you'd do it again", odds: 0.5, effects: { press: 4, room: 3 }, result: 'You won the rematch a month later, and nobody asked again.',
        fail: { effects: { press: -6 }, result: 'He scored again in the rematch. The question keeps coming.' } },
      { label: 'Give him credit', effects: { press: 3, room: -2 }, result: 'Gracious, the papers said. A few of your players wished you\'d backed them instead.' }
    ]
  },
  {
    id: 'loyal-vet', pro: true, title: 'He Stayed for You', story: 'loyalVet',
    text: '{story} wanted out a year ago and stayed because you asked him to. He\'s having the best season of his career and wants to talk about an extension.',
    options: [
      { label: 'Go to bat for him', effects: { owner: -4, edge: 1, room: 3 }, result: 'He got two more years, and the room noticed.' },
      { label: 'Leave it to the GM', effects: { room: -3 }, result: "The GM offered one year. He signed it, and he hasn't forgotten." }
    ]
  },
  {
    id: 'captain-grudge', title: 'Still Sore', story: 'captainGrudge',
    text: "{story} hasn't forgotten the night you sat him for being late. He's been short with you all through camp.",
    options: [
      { label: 'Clear it up', odds: 0.55, effects: { room: 4 }, result: 'He laughed about it in the end, and so did the room.',
        fail: { effects: { room: -4 }, result: "It's still there, and the room can feel it." } },
      { label: 'Let time take care of it', effects: { room: -1, edge: 0.5 }, result: "He's playing well. He just doesn't say much to you." }
    ]
  },
  {
    id: 'benched-starter', title: 'He Wants His Net Back', story: 'benchedStarter',
    text: '{story} lost his net to the backup last season. He worked all summer to win it back, and he wants the opening-night start.',
    options: [
      { label: 'Give him the net', effects: { room: 3, edge: 0.5 }, result: 'He was sharp from the first shift, and grateful.' },
      { label: 'Make it a competition', odds: 0.5, effects: { edge: 1.5 }, result: 'The competition brought out the best in both of them.',
        fail: { effects: { room: -4 }, result: "Neither goalie is happy with how you've split the net." } }
    ]
  },
  {
    id: 'kid-captain', title: 'The Kid Has the Room', story: 'rookieYear',
    when: ({ stories, year }) => year - (stories?.rookieYear?.year ?? year) >= 2,
    text: '{story} came up as a rookie under you. Two years on, the young players follow him and the veterans listen. The captain\'s letter is yours to give.',
    options: [
      { label: 'Give him the C', effects: { giveC: 'story', trust: { story: 10, captain: -8 }, room: 2 }, result: 'He took the C on the first day of camp. The old captain shook his hand, and then went quiet for a week.' },
      { label: 'Not yet', effects: { trust: { story: -6, captain: 4 }, edge: 0.5 }, result: 'He said he understood. The captain kept his letter and played like a man who knew it.' }
    ]
  },
  {
    id: 'last-dance', title: 'One Last Season',
    when: ({ men, cast }) => (men?.find(m => m.id === cast?.vet)?.age || 0) >= 35,
    text: '{vet} stops by your office before camp. This will be his last season, and he wanted you to hear it first.',
    options: [
      { label: 'Make it a send-off', effects: { room: 5, trust: { vet: 10 }, edge: -0.5 }, story: { key: 'lastDance', role: 'vet' }, result: 'The whole league knows it\'s his last year. Every road crowd has stood for him.' },
      { label: 'Keep it between you', effects: { edge: 0.5, trust: { vet: 4 } }, story: { key: 'lastDance', role: 'vet' }, result: 'He wanted it that way too. He\'s playing like it\'s any other year.' }
    ]
  },
  {
    id: 'number-raised', title: 'His Number Goes Up', story: 'lastDance', gone: true,
    text: '{story} retired in the summer, and the club is raising his number before the home opener. They want you to speak at the ceremony.',
    options: [
      { label: 'Say a few words', effects: { press: 4, room: 3 }, result: 'You kept it short. He cried, and so did half the building.' },
      { label: 'Let the players speak', effects: { room: 5 }, result: 'His old linemates told the stories. You stood at the bench and let them.' }
    ]
  },
  {
    id: 'trade-request', pro: true, title: 'He Wants Out',
    when: ({ men, cast }) => (men?.find(m => m.id === cast?.star)?.trust ?? 50) < 40,
    text: '{star} walks into your office, shuts the door and asks to be traded. He says it isn\'t personal.',
    options: [
      { label: 'Ask the GM to move him', effects: { leaves: 'star', room: 2, edge: -2, owner: -2 }, story: { key: 'oldStar', role: 'star' }, result: 'The GM moved him for a package of kids. The room is calmer, and thinner.' },
      { label: 'Talk him into staying', odds: 0.45, effects: { trust: { star: 15 }, room: 3 }, result: 'Two hours in your office. He\'s staying, and he\'s playing like he means it.',
        fail: { effects: { trust: { star: -10 }, room: -4 }, result: 'He stayed because he had to, and everyone can tell.' } }
    ]
  },
  {
    id: 'sophomore', title: 'The Second Season', story: 'rookieYear',
    text: '{story} had a big rookie season. Now every team has video on him, and the goals have stopped.',
    options: [
      { label: 'Keep giving him minutes', odds: 0.55, effects: { edge: 1.5 }, result: 'He found a way through it, and he looks better for it.',
        fail: { effects: { edge: -1 }, result: "He's gone fifteen games without a goal." } },
      { label: 'Give him a breather lower down', effects: { edge: 0.5, room: -1 }, result: "Less pressure, simpler games. He's starting to look like himself again." }
    ]
  },
  {
    id: 'lingering-injury', title: 'The Knee', story: 'hurtStar',
    text: "{story}'s knee never really healed after you let him play hurt last season. He isn't the same skater.",
    options: [
      { label: 'Shut him down for a month', effects: { edge: -1, room: 3 }, result: 'He came back after a month off and looked like his old self.' },
      { label: 'Play him through it', odds: 0.5, effects: { edge: 1.5 }, result: 'He gutted it out, and the room loved him for it.',
        fail: { effects: { edge: -2, press: -4 }, result: "He's done for the season, and everyone remembers why." } }
    ]
  },
  {
    id: 'goalie-repays', title: 'He Remembers', story: 'loyalGoalie',
    text: "{story} remembers that you stood up for him when the crowd turned. He tells the room he'd go through a wall for you.",
    options: [
      { label: 'Make him one of your leaders', effects: { room: 4 }, result: "The room took it well, and he's started speaking up between periods." },
      { label: 'Keep it between the two of you', effects: { edge: 1 }, result: 'He just keeps stopping pucks.' }
    ]
  },
  {
    id: 'kid-celebrity', title: 'The Commercial', story: 'kidCelebrity',
    text: '{story} has his own sports drink commercial now, and the veterans have noticed how much time he spends on his phone.',
    options: [
      { label: 'Have a word with him', odds: 0.5, effects: { room: 3, edge: 1 }, result: 'He took the point and put the phone away.',
        fail: { effects: { room: -3 }, result: "He thinks you're jealous." } },
      { label: 'Let him enjoy it', effects: { press: 5, room: -3 }, result: 'The fans love it, and the veterans have started needling him about it.' }
    ]
  },
  {
    id: 'kept-promise', title: 'Last Year\'s Promise', story: 'gripeDeal',
    text: "Last season you gave {story} what he asked for. He's been playing hard for you, and he wants to know it wasn't a one-time thing.",
    options: [
      { label: 'Keep your word', effects: { room: -2, edge: 1 }, result: 'He kept his end of it too.' },
      { label: 'Make him earn it again', odds: 0.5, effects: { room: 3 }, result: 'He earned it, and the rest of the room saw that nothing was handed out.',
        fail: { effects: { room: -3, edge: -1 }, result: 'He felt cheated, and played like it.' } }
    ]
  },
  {
    id: 'departed-returns', title: 'He Pointed at Your Bench', story: 'departed', gone: true,
    text: '{story}, who asked to be moved out of your room, scored against you with his new club and pointed at your bench.',
    options: [
      { label: 'Laugh it off', effects: { press: 3 }, result: 'You said you were happy for him. Nobody believed you, but it played well.' },
      { label: 'Fire back in the papers', odds: 0.4, effects: { press: 5, room: 5 }, result: "You won the rematch, and the quote ran for a week.",
        fail: { effects: { press: -6 }, result: "It came across as bitter, and he scored again in the rematch." } }
    ]
  },
  {
    id: 'paid-star', pro: true, title: 'The Extension', story: 'starPaid',
    text: '{story} signed the five-year deal you pushed for, and he has started the season slowly. The GM keeps bringing it up.',
    options: [
      { label: 'Back him in public', odds: 0.55, effects: { edge: 1.5, room: 2 }, result: 'He had a hat trick the next week, and the GM stopped bringing it up.',
        fail: { effects: { press: -5, owner: -2 }, result: 'He kept struggling, and now the papers are asking about the contract too.' } },
      { label: 'Have a quiet word', effects: { edge: 0.5, room: 1 }, result: "He knows he hasn't been good enough, and he's working on it." }
    ]
  },
  {
    id: 'kid-settled', title: 'Settled In', story: 'kidSettled',
    text: "{story}'s parents moved to town over the summer. He's put on ten pounds of muscle and he's asking for more responsibility.",
    options: [
      { label: 'Put him on the power play', odds: 0.55, effects: { edge: 1.5, press: 3 }, result: 'Four power-play goals in his first month.',
        fail: { effects: { edge: -1 }, result: "He's trying too hard, and the power play has gone cold." } },
      { label: 'Keep his role as it is', effects: { room: 2, edge: 0.5 }, result: "He's patient about it, and the veterans like him for that." }
    ]
  },
  {
    id: 'old-captain', title: 'The Old Captain', story: 'oldCaptain',
    text: "{story} lost the C last season. He hasn't said a word about it, and he's playing the best hockey of his life.",
    options: [
      { label: 'Give him a letter back', effects: { room: 4 }, result: 'He wears the A now, and the room took it as a sign the feud is over.' },
      { label: 'Leave it as it is', effects: { edge: 1, room: -1 }, result: "He's still playing well, and still not talking to you much." }
    ]
  },
  {
    id: 'called-up', title: 'He Came Back Different', story: 'calledUp',
    text: '{story} came back from his NHL call-up sure that he belongs there, and he plays every shift like an audition.',
    options: [
      { label: 'Tell him to play his game', odds: 0.55, effects: { edge: 1.5 }, result: 'He calmed down, and the points came back.',
        fail: { effects: { room: -3 }, result: "He didn't want to hear it from an AHL coach." } },
      { label: 'Give him more responsibility', effects: { room: 2, press: 2, edge: 0.5 }, result: 'Top line, first power play, the lot. He likes being the main man.' }
    ]
  },
  {
    id: 'draftee-arrives', title: 'Your Pick Made It', story: 'draftee',
    text: '{story}, the kid you backed {backed_at}, made the team out of camp.',
    options: [
      { label: 'Put him in the lineup right away', odds: 0.5, effects: { edge: 1, press: 3 }, result: 'He scored in his first game, and the GM reminded everyone who had backed him.',
        fail: { effects: { edge: -1 }, result: 'He looked his age, a step behind the play.' } },
      { label: 'Bring him along slowly', effects: { room: 2 }, result: "Fourth-line minutes and plenty of video. He's learning fast." }
    ]
  }
];

// WHEN A PLAYER TURNS AGAINST HIM. Drawn for the unhappiest man with a
// gripe, as a second call in a stretch. {who} is that man. Every one can end
// with him moved on.
const moveHim = (result) => ({ label: '{move_label}', effects: { leaves: 'who', room: 2, owner: -2 }, story: { key: 'departed', role: 'who' }, result });
export const GRIPES = {
  icetime: {
    title: '{who_last} Wants More Ice Time',
    text: '{who} has been stuck at the bottom of the lineup for a month, and he comes to your office to ask why.',
    options: [
      { label: 'Move him up the lineup', effects: { trust: { who: 12 }, room: -2, edge: -0.5 }, story: { key: 'gripeDeal', role: 'who' }, result: "He's playing more and smiling again. The man he bumped isn't." },
      { label: 'Tell him to earn it', odds: 0.5, effects: { trust: { who: 4 }, edge: 0.5 }, result: 'He earned it in two weeks, and he knows it.',
        fail: { effects: { trust: { who: -8 } }, result: 'He heard it as a no, and he plays like it.' } },
      moveHim('He had a new home by the weekend.')
    ]
  },
  deployment: {
    title: '{who_last} Wants to Be Let Loose',
    text: '{who} thinks your system is wasting him. He wants to start in the offensive zone and go looking for goals.',
    options: [
      { label: 'Give him offensive starts', effects: { trust: { who: 10 }, edge: -0.5, press: 2 }, story: { key: 'gripeDeal', role: 'who' }, result: 'He scored twice that week. You gave up a few chances the other way.' },
      { label: 'Explain the system to him', odds: 0.5, effects: { trust: { who: 6 }, edge: 1 }, result: 'He bought in, and now he talks about it like it was his idea.',
        fail: { effects: { trust: { who: -6 } }, result: 'He nodded, and kept freelancing.' } },
      moveHim('He went to a team that plays the way he likes.')
    ]
  },
  linemates: {
    title: '{who_last} Wants New Linemates',
    text: "{who} hasn't scored in a month, and he blames the two men he plays with.",
    options: [
      { label: 'Shuffle the lines', effects: { trust: { who: 8 }, room: -3 }, story: { key: 'gripeDeal', role: 'who' }, result: 'He has new linemates, and his old ones have a grudge.' },
      { label: 'Keep the line together', odds: 0.5, effects: { trust: { who: 3 }, edge: 1, room: 2 }, result: 'The line broke out the next week.',
        fail: { effects: { trust: { who: -8 } }, result: 'The line stayed cold, and he blames you for it.' } },
      moveHim('{deal_away}')
    ]
  },
  dislike: {
    title: "{who_last} Isn't Listening",
    text: "{who} won't say why, but he's stopped responding to you, and the rest of the room is starting to notice.",
    options: [
      { label: 'Clear the air', odds: 0.5, effects: { trust: { who: 15 }, room: 2 }, result: 'Two hours over coffee. He laughs at your jokes now.',
        fail: { effects: { trust: { who: -5 } }, result: "It didn't help, and he's still keeping his distance." } },
      { label: 'Leave him be', effects: { room: -2 }, result: 'He does his job and nothing more.' },
      moveHim('He was gone before the next road trip.')
    ]
  }
};

// The deciding game of a series: one call, and the series goes with it.
// {game} is Game Seven, Five or Three.
// The deciding game. Each call has its own chance of working (odds) and its
// own swing in this one game (win if it works, lose if it doesn't): the safe
// call usually works and moves the odds a little, the gamble works less often
// and moves them a lot, a little better on average for the risk. An
// underdog has more reason to gamble.
export const DECIDERS = [
  {
    id: 'decider-goalie', title: '{game}: Who Starts?',
    text: '{goalie} has been good, not great, this series. Your backup won the only game he started.',
    options: [
      { label: 'Start {goalie_last}', safe: true, odds: 0.62, win: 0.06, lose: -0.04, winText: 'He made 31 saves. Nobody questioned the call after that.', loseText: 'Three goals in the first period, and you had stuck with him.' },
      { label: 'Start the backup', odds: 0.4, win: 0.18, lose: -0.08, winText: 'The backup stopped all 29 shots he faced.', loseText: 'He looked like a man who had never played a game like this, because he hadn\'t.' }
    ]
  },
  {
    id: 'decider-bench', title: '{game}: Shorten the Bench?',
    text: 'One game for the series. Your top two lines want to play every shift they can.',
    options: [
      { label: 'Keep rolling four', safe: true, odds: 0.62, win: 0.055, lose: -0.045, winText: 'Your fourth line was fresher than theirs and scored the goal that settled it.', loseText: 'The fourth line was on the ice for the goal that ended it.' },
      { label: 'Three lines, and ride the best', odds: 0.42, win: 0.16, lose: -0.08, winText: 'Your top line played 26 minutes and scored the winner with legs to spare.', loseText: 'They ran out of gas in the third, and it showed.' }
    ]
  },
  {
    id: 'decider-speech', title: '{game}: The Last Word',
    text: 'Ten minutes before warm-up, the room goes quiet and every head turns to you.',
    options: [
      { label: 'Keep it short', safe: true, odds: 0.64, win: 0.05, lose: -0.03, winText: '"You know what to do." They did.', loseText: 'They were flat from the opening faceoff.' },
      { label: 'Tell them a story', odds: 0.42, win: 0.17, lose: -0.07, winText: 'You told them about the night you lost one of these as a player. They made sure it didn\'t happen again.', loseText: 'It went on too long and the moment passed.' }
    ]
  }
];

// A game moment: two calls, each a gamble. win and lose are the edge it leaves
// for the rest of the stretch, or the rest of the series.
export const MOMENTS = [
  {
    id: 'pull-goalie', title: 'Down One, Three Minutes Left',
    text: 'Your team is down a goal with three minutes left and the puck in their end.',
    options: [
      { label: 'Pull the goalie now', odds: 0.35, win: 3, lose: -1.2, winText: 'Tied with 41 seconds left, and you won it in overtime.', loseText: 'They hit the empty net from their own blue line.' },
      { label: 'Wait for the last minute', odds: 0.25, win: 1.5, lose: -0.5, winText: 'Your captain banged in a rebound with twelve seconds left.', loseText: 'The extra attacker never got set up.' }
    ]
  },
  {
    id: 'timeout-icing', title: 'Icing, Tired Legs',
    text: 'Your fourth line just iced the puck after a 90-second shift. They can\'t change, and it\'s a one-goal game.',
    options: [
      { label: 'Call your timeout', odds: 0.65, win: 1, lose: -1, winText: 'Thirty seconds to breathe. They won the draw and cleared it.', loseText: 'They scored anyway, and you had no timeout left for later.' },
      { label: 'Save it for later', odds: 0.45, win: 2.5, lose: -1, winText: 'They held on, and you used the timeout to draw up the winner.', loseText: 'Tired legs lost the draw, and they scored.' }
    ]
  },
  {
    id: 'challenge', title: 'Was That Offside?', game: 'challenge',
    text: 'They just tied the game, and the video coach thinks the zone entry was offside. A lost challenge is a penalty.',
    gameWin: { edge: 2, text: 'You got the call right, and you won it in the third.' },
    gameLose: { edge: -1.5, text: 'You got the call wrong, and it cost you the game.' },
    options: []
  },
  {
    id: 'last-timeout', title: 'Down One, Timeout Left', game: 'whiteboard',
    text: "Down a goal with forty seconds left, a faceoff in their end, and your timeout still in your pocket.",
    gameWin: { edge: 2.5, text: 'The play worked exactly as you drew it, and you won it in overtime.' },
    gameLose: { edge: -1, text: 'They read the play, and the buzzer went with the puck in the corner.' },
    options: []
  },
  {
    id: 'line-change', title: 'Protecting the Lead', game: 'linechange',
    text: "Up a goal in the third, and they're coming in waves. Every change has to be clean.",
    gameWin: { edge: 2, text: 'Fresh legs every shift, and they never got a good look.' },
    gameLose: { edge: -1.5, text: 'They caught you changing, and it was tied with two minutes left.' },
    options: []
  },
  {
    id: 'empty-net', title: 'Down One, Late', game: 'pullgoalie',
    text: 'Down a goal with two and a half minutes left. The goalie is looking at the bench, waiting for your call.',
    gameWin: { edge: 2.5, text: 'You pulled him at the right time, and the extra man tied it. You won it in overtime.' },
    gameLose: { edge: -1, text: 'They scored into the empty net, and it was over.' },
    options: []
  },
  {
    id: 'matchups', title: 'Chasing the Matchups', game: 'matchups',
    text: "On the road, and their coach has the last change. Every time his lines come out, you have to answer.",
    gameWin: { edge: 2, text: 'Your checkers shut their top line down, and you won it 3-1.' },
    gameLose: { edge: -1.5, text: 'Their top line kept finding your fourth line, and they won it going away.' },
    options: []
  },
  {
    id: 'overtime', title: 'Three-on-Three Overtime',
    text: 'Five minutes of three-on-three. Who goes out first?',
    options: [
      { label: 'Your three best scorers', odds: 0.5, win: 2, lose: -1, winText: 'A one-timer forty seconds in, and everyone went home happy.', loseText: 'They caught your scorers changing and went in alone.' },
      { label: 'Two forwards and your best defenceman', odds: 0.5, win: 1, lose: -0.5, winText: 'You kept the puck for two minutes and scored when they tired.', loseText: 'It went to a shootout and you lost it.' }
    ]
  },
  {
    id: 'shootout', title: 'Shootout',
    text: 'It\'s going to a shootout. Who shoots first?',
    options: [
      { label: 'Your best shooter', odds: 0.5, win: 1, lose: -1, winText: 'He scored, and your goalie did the rest.', loseText: 'He hit the post, and nobody else scored either.' },
      { label: 'The kid with the quick hands', odds: 0.4, win: 2, lose: -1, winText: 'A move nobody had seen in a game before. It\'ll be on the highlights all week.', loseText: 'He lost the puck at the blue line.' }
    ]
  },
  {
    id: 'score-call', title: 'Up One in the Third',
    text: 'You\'re up a goal with ten minutes left. They\'re pushing hard.',
    options: [
      { label: 'Protect the lead', odds: 0.6, win: 1, lose: -1.5, winText: 'Blocked shots and clean clears got you the two points.', loseText: 'You sat back too far and they tied it with a minute left.' },
      { label: 'Push for another', odds: 0.45, win: 2, lose: -1, winText: 'Your third line scored twice in four minutes to put it away.', loseText: 'A pinch went wrong, a two-on-one went in, and it was tied.' }
    ]
  }
];

// The film room before the season opens, and a game plan on the whiteboard
// to scout the first playoff opponent. Played as minigames (Minigames.jsx).
export const FILM_CALL = {
  id: 'film', title: 'Video Before the Opener', game: 'film',
  gameWin: { edge: 1, room: 2, text: 'The players went out knowing exactly what was coming, and it showed in the first month.' },
  gameLose: { room: -2, text: "The session didn't land, and a few of them stopped listening halfway through." }
};
export const PREP_CALL = {
  id: 'prep', title: 'Scouting the First Round', game: 'whiteboard', gameTitle: 'The Game Plan',
  blurb: 'The scouts have watched them all week, and they play the same way every night. Draw up the play that beats it.',
  gameWin: { text: "You found what they like to do, and your players know how to take it away." },
  gameLose: { text: "The tape didn't tell you much. You'll have to work them out as you go." }
};

// What comes with a job, good or bad. Every offer has one. pay scales the
// salary; owner, room and press move where the bars start; strength helps the
// club every season he's there; repScale is how fast a name is made there;
// targetShift eases the owner's target in the first two seasons.
export const OFFER_TRAITS = [
  { id: 'patient', name: 'A Patient Owner', line: 'He gives his coaches time.', kind: 'good', owner: 12,
    perks: [{ name: 'Owner, from day one', effect: '+12 OWNER' }] },
  { id: 'hotseat', name: 'The Hot Seat', line: 'Three coaches in four years. It pays well.', kind: 'bad', owner: -15, pay: 1.3,
    perks: [{ name: 'Your salary', effect: '+30% PAY' }], flaws: [{ name: 'Owner, from day one', effect: '-15 OWNER' }] },
  { id: 'deeppockets', name: 'Deep Pockets', line: 'The best-paid bench in the league.', kind: 'good', pay: 1.4,
    perks: [{ name: 'Your salary', effect: '+40% PAY' }] },
  { id: 'youngcore', name: 'A Young Core', line: 'The best players are 21 and getting better.', kind: 'good', strength: 0.015,
    perks: [{ name: 'Team rating, every season', effect: '+0.8 TEAM' }] },
  { id: 'bigmarket', name: 'Big Market', line: 'Every word you say is in the paper. Win here and everyone knows.', kind: 'mixed', press: -10, repScale: 1.3,
    perks: [{ name: 'Reputation from winning', effect: '+30% REP' }], flaws: [{ name: 'Press & fans, from day one', effect: '-10 PRESS' }] },
  { id: 'smallmarket', name: 'Small Market', line: "Nobody's watching, for better or worse.", kind: 'mixed', press: 15, repScale: 0.8,
    perks: [{ name: 'Press & fans, from day one', effect: '+15 PRESS' }], flaws: [{ name: 'Reputation from winning', effect: '-20% REP' }] },
  { id: 'rebuild', name: 'Rebuilding', line: "The owner knows it's a long job and won't ask much at first.", kind: 'good', targetShift: 2,
    perks: [{ name: "Easier owner's target, first two seasons", effect: '+2 PLACES' }] },
  { id: 'fractured', name: 'A Split Room', line: "Two cliques, and they don't talk to each other.", kind: 'bad', room: -15,
    flaws: [{ name: 'Dressing room, from day one', effect: '-15 ROOM' }] },
  { id: 'loyalroom', name: 'The Players Want You', line: 'The leadership group asked for you by name.', kind: 'good', room: 10,
    perks: [{ name: 'Dressing room, from day one', effect: '+10 ROOM' }] },
  { id: 'meddler', name: 'A Meddling Owner', line: 'He likes to pick the power play himself.', kind: 'bad', owner: -5, strength: -0.01,
    flaws: [{ name: 'Team rating, every season', effect: '-0.5 TEAM' }, { name: 'Owner, from day one', effect: '-5 OWNER' }] },
  // The junior club he owns (ties.js). Never drawn for anybody else's.
  { id: 'own', name: 'You Own the Club', line: 'You gave yourself the job, and the papers bring it up every week.', kind: 'mixed', press: -15, repScale: 0.7,
    flaws: [{ name: 'Press & fans, from day one', effect: '-15 PRESS' }, { name: 'Reputation from winning', effect: '-30% REP' }] }
];

// A YEAR ON TV, after a firing: a little Reputation back, and one night a
// year when somebody asks him about the club that let him go. {club} is it.
export const TV_REP = 15;
export const TV_NIGHTS = [
  { id: 'tape', text: "Halfway through the season the panel has {club} on, down three after one period. The host turns to you. \"You know that room. What's wrong with them?\"",
    say: 'Tell them what you see', works: 'You drew it up on the screen in forty seconds, and three coaches texted you that night. People in the game remembered how much you know.', fails: "It sounded like a man settling a score, and the clip was everywhere by morning.",
    pass: 'Say they need more time', calm: 'You talked about injuries and a hard schedule. Nobody remembered it, and nobody held it against you.' },
  { id: 'coach', text: "{club} have lost six in a row, and the host wants to know if their new coach should be worried. Everybody at the desk is looking at you.",
    say: 'Say what you would change', works: 'Two changes, both of them clear. Their coach made one of them the next week, and won.', fails: "He heard about it, and so did every general manager who might hire you.",
    pass: 'Wish him luck', calm: "You said it's a hard job and he's a good man. The host moved on." },
  { id: 'trade', text: "Deadline day, nine hours live. {club} trade their best player, and the host asks if you'd have done it.",
    say: 'Call it a bad trade', works: 'By April everyone agreed with you, and the network played the clip twice.', fails: "By April the kid they got back had twenty goals, and the network played the clip twice.",
    pass: 'Say it depends on the return', calm: "It does depend on the return. You went to the break." }
];
