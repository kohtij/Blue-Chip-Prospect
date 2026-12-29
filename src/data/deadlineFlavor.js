// What the deadline screen says, and why it does not say it twice.
//
// Each slot draws from a pool, so three seasons don't read the same line word
// for word. The pick is seeded rather than random so a line does not change
// under you between renders: the same season on the same club reads the same
// way all the way through, and the next season reads differently.
//
// Three rules these lines have to follow, because the screen renders them in
// places that break them easily:
//
//   1. The deadline is TOMORROW on this screen, never today. The subtitle sits
//      directly under a header that says so.
//   2. CONTRACT and SEASON lines appear on a buyer's card and a seller's card
//      alike, so neither pool may assume the club is selling.
//   3. Only some leagues trade draft picks (tradeMarketOf in data/teams.js).
//      A line about picks on a Skellefteå card, or an ECHL one, is wrong, so
//      the seller outlook splits three ways.

const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
};

// `salt` keeps the slots independent. Without it every pool of the same length
// would land on the same index, so the subtitle, the outlook and the contract
// note would move in lockstep and the variation would be obvious.
export const pickFlavor = (pool, seed, salt = '') => {
  if (!pool || pool.length === 0) return '';
  return pool[hash(`${seed}|${salt}`) % pool.length];
};

// The CHL's deadline is in January, with nearly half the season still to play.
// These only fit the one in March.
const LATE = [
  'Twenty-four hours to the deadline. The season is gone and the standings have said so for a month.',
  'A few games left, and today decides who you play them for.', 'THE RUN IN', 'WELL PLACED', 'NEEDING HELP'
];
export const inJanuary = (pool) => pool?.filter(x => !LATE.includes(x.label || x)).map(x => (typeof x === 'string' ? x.replaceAll('March', 'January') : x));

export const SUBTITLE = {
  contender: [
    'Twenty-four hours to the deadline. The phones in the GM\'s office haven\'t stopped all week.',
    'One day out, and your club is shopping like everyone else in a playoff spot.',
    'The deadline is tomorrow. Everything anyone is talking about in the locker room is who might be coming in.',
    'A day left. Your club is in a playoff spot and the staff have been in meetings since Monday.',
    'Twenty-four hours to go. Somewhere out there a seller is waiting for your GM to call.'
  ],
  // Out of a playoff place but not buried. A club sitting 21st spends March
  // deciding whether to believe in itself rather than writing the year off.
  fringe: [
    'Twenty-four hours to the deadline, and nobody here knows which way this club is leaning.',
    'One day out. Close enough to the race to dream about it, far enough back that the GM takes every call.',
    'The deadline is tomorrow. This club still hasn\'t worked out what it is.',
    'A day left, and the next three results will probably decide it for them.',
    'Twenty-four hours to go. A team sitting this close to the line can go either way by three o\'clock.'
  ],
  seller: [
    'Twenty-four hours to the deadline. The season is gone and the standings have said so for a month.',
    'One day out. Nobody in the building is calling this a playoff push any more.',
    'The deadline is tomorrow, and the question in here is who goes.',
    'A day left. The staff have already started talking about next season.',
    'Twenty-four hours to go. Contenders have been calling your GM all week.'
  ],
  // College has no deadline, but it does have a door. These point at the
  // decision the screen actually offers rather than insisting nothing happens.
  college: [
    'There\'s no trade deadline in college hockey, but the portal is open.',
    'The pros spend today on the phone. Your season just carries on, unless you decide otherwise.',
    'Deadline day belongs to the NHL. Here it\'s a normal Monday with a game on Friday.',
    'Nothing moves today. The tournament is weeks out and the portal doesn\'t open until spring.',
    'There\'s a season to finish. Whether you finish it here is up to you.'
  ],
  // Junior hockey in Europe doesn't trade its players: they come up through a
  // club and stay there until they move up or move on.
  noMarketJunior: [
    "Nobody trades junior players here. You're with this club until you move up or move on.",
    "The men's teams have a transfer deadline. Junior hockey doesn't, and the next game is still Friday.",
    'No calls today. Clubs here develop their juniors rather than deal them.',
    "There's no deadline in junior hockey here, just a season to finish."
  ],
  // A men's league where clubs sign and release players and nobody trades.
  noMarketPro: [
    "Clubs in this league sign and release players. They don't trade them, so today is a normal training day.",
    "There's no deadline here. The roster you have now is the one you finish with.",
    'No calls today. Nobody in this league deals players in March.'
  ],
  // The national program picks its players and keeps them. Nobody here is
  // getting a phone call, so the screen should not offer one.
  program: [
    'Nobody gets traded out of a national program. You\'re here until the staff say otherwise.',
    'The deadline belongs to the pros. The program doesn\'t deal its players.',
    'No calls today. The program runs on its own schedule.',
    'Clubs across the league are buying and selling. Here it\'s a normal training day.',
    'There\'s no market for you to be on. The next game is still Friday.'
  ]
};

export const OUTLOOK = {
  // Sits under BUYING / CONTENDING and the league position. Kept free of picks
  // and cap talk so it reads the same way in Stockholm as it does in Toronto.
  contender: [
    'The club likes this group enough to pay up and make it better.',
    'They\'re buying. Somebody is arriving, and somebody is losing their spot.',
    'The GM is willing to spend, and the staff have made that much clear.',
    'The window is open and nobody wants to be the one who wasted it.',
    'Good teams get greedy in March. This one is no different.'
  ],
  // Market-neutral on purpose: this one pool serves North America and Europe,
  // because none of it turns on draft picks.
  fringe: [
    'Nobody here is committing either way. The club wants another week of results first.',
    'Too far back to buy, too close to sell. March is uncomfortable from here.',
    'The room still believes. Whether the front office does is another matter.',
    'A club on the edge usually does nothing and hopes that was right.',
    'Management is waiting. A good week makes them buyers.'
  ],
  seller: [
    'The GM has spent the week taking calls rather than making them.',
    'The season is written off. What is left is working out what the roster is worth in picks.',
    'There\'s nothing to play for, so everybody is available.',
    'This far out of it, the staff are already planning for next season.',
    'Whatever comes back this week will be draft picks.'
  ],
  // A league that trades without a draft: players come back, or nothing does.
  sellerPlayers: [
    'The GM has spent the week taking calls rather than making them.',
    'The season is written off. What is left is finding out who the other clubs want.',
    "There's nothing to play for, so everybody is available.",
    'This far out of it, the staff are already planning for next season.',
    'Whatever comes back this week will be players for next year, or nothing at all.'
  ],
  // Same situation, a league that does not deal picks.
  sellerEuro: [
    'The club has stopped looking for players and started listening to offers.',
    'The season is written off. What is left is deciding who is worth keeping.',
    'With nothing left to play for, the club will hear anyone out.',
    'This far out of it, the staff are already thinking about next season\'s squad.',
    'A lost season gets cleared out early. Somebody usually leaves before the summer.'
  ]
};

// Sits under the GP / G / A / PTS tiles, on a buyer's card and a seller's card
// alike, so none of these may assume which way the club is leaning.
export const SEASON = {
  strong: [
    'You have been one of the few things worth watching here.',
    'Put up numbers like these and other clubs start asking about you.',
    'You have played well enough that somebody else has noticed.',
    'The numbers are good enough that your name has been in the papers.',
    'You have given this club something worth keeping.'
  ],
  steady: [
    'A few games left, and today decides who you play them for.',
    'A solid run so far. Where it goes is up to you.',
    'Nothing spectacular, nothing to apologize for.',
    'Steady work, no headlines. The staff have noticed even if nobody else has.'
  ],
  quiet: [
    'It has been a quiet year. The points just haven\'t come.',
    'The points haven\'t come, and today is when that starts to matter.',
    'You haven\'t given anyone much to talk about.',
    'A season to forget so far, with time left to fix it.',
    'The numbers are thin. Nobody has been asking.'
  ]
};

// The same slot for a college or national-programme player, who cannot be
// traded by anyone. The pro pool talks about being sold, moved and traded for,
// which on a Wisconsin card is the same mistake as telling a freshman his
// scholarship makes him hard to move. What matters to an amateur is scouts,
// coaches and how much eligibility is left.
export const SEASON_AMATEUR = {
  strong: [
    'You have been one of the best players on this team and the conference knows it.',
    'Numbers like these are how a name ends up on an NHL scouting list.',
    'You have played well enough that coaches elsewhere have written your name down.',
    'The numbers are good, and March is when the scouts travel.',
    'You have given this program something to build around.'
  ],
  steady: [
    'There are games left. Where you play them is still open.',
    'A solid run so far. Where it goes is up to you.',
    'Nothing spectacular, nothing to apologize for.',
    'Steady work, no headlines. Coaches notice that.'
  ],
  quiet: [
    'It has been a quiet year, and eligibility doesn\'t wait.',
    'The numbers haven\'t come. There are still games left to change that.',
    'You haven\'t given anyone much to talk about yet.',
    'A season to forget so far, with time left to fix it.',
    'The numbers are thin. Nobody has been recruiting on them.'
  ]
};

// Sits under EXPIRING or N YEARS LEFT. Also shown on both buyers and sellers,
// so "they would rather have the pick" cannot live here: on a contender's card
// it is simply untrue.
export const CONTRACT = {
  // An entry-level deal is cheap, short, and controlled by the club. It is not
  // something a player negotiates or gets moved for, so telling a kid in year
  // two of his ELC that "term on the deal makes you harder to move, and easier
  // to build around" described somebody else's career entirely.
  elc: [
    'You\'re on an entry-level deal. Cheap, short, and easy for anyone to take on.',
    'Entry-level money for another year yet.',
    'The number is small and the term was never yours to negotiate.',
    'At this number you\'re the easiest contract on the roster to fit anywhere.',
    'An entry-level contract is the cheapest thing in the room.'
  ],
  elcExpiring: [
    'Last year of the entry-level deal. The next one is the one that pays.',
    'The rookie deal runs out this summer and you become a restricted free agent.',
    'You\'re playing for your second contract from here.',
    'Your deal expires in the summer, but the club keeps your rights.',
    'Final year of the entry-level contract.'
  ],
  expiring: [
    'An expiring deal in March is the easiest thing in hockey to trade.',
    'You\'re out of contract in the summer, and every club has the date.',
    'Rentals move at the deadline. Most of the day is spent on them.',
    'Last year of the deal. It\'s the first line on your file right now.',
    'Nobody lets a player walk for nothing if they can avoid it.'
  ],
  signed: [
    'Term on the deal makes you harder to move.',
    'Anyone trading for you is trading for more than a few months.',
    'You\'re signed past this season, so this isn\'t a rental conversation.',
    'There\'s time left on the deal.',
    'Signed past the summer, so the club can plan around you.'
  ]
};

export const RUMOUR = {
  blazing: [
    { label: 'YOUR NAME IS EVERYWHERE', note: 'Every insider has you at the top of the rental board.' },
    { label: 'TOP OF THE BOARD', note: "You're the first name every contender brings up when they call." },
    { label: 'THE PRIZE OF THE DEADLINE', note: "Every panel on television has spent the week arguing about where you land." },
    { label: 'ALL ANYONE IS ASKING', note: "Your agent has stopped answering numbers he doesn't recognize." },
    { label: 'FIRST NAME ON THE LIST', note: 'Three clubs are said to have put something on the table already.' }
  ],
  warm: [
    { label: 'LINKED IN THE RUMOURS', note: 'An expiring deal on a selling club. The calls are being made.' },
    { label: 'ON THE MARKET', note: 'Your name keeps turning up halfway down every report.' },
    { label: 'QUIETLY AVAILABLE', note: "Nobody has said it out loud, but the club is listening." },
    { label: 'IN THE CONVERSATION', note: 'Your agent has taken three calls this week he wasn\'t expecting.' },
    { label: 'A NAME BEING FLOATED', note: 'Contenders looking for depth have been told to call about you.' }
  ],
  cool: [
    { label: 'MENTIONED IN PASSING', note: 'A selling club will listen on anyone, even the players it likes.' },
    { label: 'A LONG SHOT', note: "It would take a real offer, but the GM hasn't hung up on anybody." },
    { label: 'BURIED IN THE REPORTS', note: 'Your name is on the lists nobody reads out on television.' },
    { label: 'WORTH A PHONE CALL', note: 'One club has called your GM about you. Nothing has come of it yet.' },
    { label: 'AN OUTSIDE CHANCE', note: 'Stranger things have happened in the last hour before a deadline.' }
  ],
  cold: [
    { label: 'NOBODY IS TALKING', note: 'Nothing in the rumour mill points anywhere near you.' },
    { label: 'NOT A WORD', note: "Your name hasn't come up once all week." },
    { label: 'OFF THE RADAR', note: "Whatever happens today, it's happening to somebody else." },
    { label: 'STAYING PUT', note: 'No calls and no links. You won\'t be packing a bag.' },
    { label: 'NOT FOR SALE', note: "Nobody has asked about you, and the club isn't listening anyway." }
  ]
};

// For players with no contract to discuss and no chance of being moved: a
// college skater, or anyone at the NTDP. Showing them an empty contract row and
// a rumour mill that cannot produce a rumour was worse than showing nothing.
export const STAKES = {
  inRace: [
    { label: 'PLAYING FOR SEEDING', note: 'Where you finish decides who you draw and where you play them.' },
    { label: 'IN THE HUNT', note: 'Hold this spot in the standings and the playoffs look after themselves.' },
    { label: 'CONTROL YOUR OWN FATE', note: 'Nobody else has to lose for this to work out.' },
    { label: 'THE RUN IN', note: 'A handful of games between here and the part that counts.' },
    { label: 'WELL PLACED', note: 'Barring a collapse you\'re in. The draw is what is left to play for.' }
  ],
  outOfRace: [
    { label: 'PLAYING FOR PRIDE', note: "The standings say it's over. The games get played anyway." },
    { label: 'NEEDING HELP', note: 'Winning out might not be enough, and losing once settles it.' },
    { label: 'AN AUDITION', note: 'Scouts keep watching long after a team stops mattering.' },
    { label: 'ON THE OUTSIDE', note: 'Nothing left to chase but your own numbers.' },
    { label: 'RUNNING OUT OF ROAD', note: 'Every game from here is being watched with next season in mind.' }
  ]
};

// A college outside the field still has its conference tournament.
export const COLLEGE_STAKES = {
  bubble: { label: 'TWO WAYS IN', note: 'Climb into the field, or win your conference tournament.' },
  back: { label: 'ONE WAY IN', note: "Win your conference tournament and you're in, wherever you're ranked." }
};

export const ACTION = {
  contender: ['STAY THE COURSE', 'BACK THE ROOM', 'RIDE WITH THEM', 'SEE IT THROUGH'],
  fringe: ['SEE WHAT HAPPENS', 'HOLD THE LINE', 'KEEP PUSHING', 'STAY IN IT'],
  seller: ['RIDE IT OUT', 'SIT TIGHT', 'WAIT IT OUT', 'LET IT PASS'],
  // Nothing is being waited out in college. There is no deadline to survive,
  // only the rest of a season to go and play.
  program: ['CONTINUE THE SEASON', 'GET BACK TO WORK', 'KEEP PLAYING', 'FINISH THE YEAR']
};

// Being traded.
//
// A trade is three facts, and a player learns them in this order: how the GM
// told him, what the club got for him, and where he is going. Each one is
// drawn from a pool keyed on how much he was worth to that club, so a
// franchise player and a fourth-liner get different phone calls.
//
// Two things the pools have to respect:
//
//   1. European clubs pay fees and do not trade draft picks, so the package
//      lines split.
//   2. A buyer is spending you rather than selling you off. The player is the
//      price of somebody else, and that is a different conversation.

// What he was worth to the club he is leaving. Not his rating on its own: a
// 70-rated kid having the best season of his life matters more to a dressing
// room in March than an 84 who has been hurt since Christmas.
export const tradeStanding = ({ elite, seasonTier, fanStatus = 0, games = 0 }) => {
  const loved = fanStatus >= 300;
  const carried = seasonTier === 'strong' && games >= 20;
  if ((elite && (carried || loved)) || (carried && loved)) return 'prize';
  if (elite || carried || fanStatus >= 150) return 'solid';
  return 'piece';
};

const TRADE_CALL = {
  // The club is out of the race and selling what it has.
  selling: {
    prize: [
      "Your GM shut the door and said it before either of you had sat down. Nobody in the building wanted it to be you. The offer was too big to turn down anyway.",
      "The GM had the look of a man who had been argued into something. You were the best thing this club had, and he traded you regardless.",
      "He told you he had spent three days trying to find another way to do it, and that there wasn't one. Then he shook your hand."
    ],
    solid: [
      "Your GM called you into the office and got to it quickly. The season was gone, and your name kept coming up on other people's lists.",
      "He thanked you for the year before he said anything else, and you knew then.",
      "The call came with twenty minutes left on the clock, and it didn't take long."
    ],
    piece: [
      "Your GM called you in, glanced at a sheet of paper, and told you you had been moved.",
      "It took two minutes. You were a line in somebody else's deal and the office made no attempt to pretend otherwise.",
      "He knew the name of the club you were going to. He wasn't quite sure of yours."
    ]
  },
  // A European club selling him for a fee. Only the biggest call changes,
  // because "he traded you" is the one thing these clubs don't do.
  sellingFees: {
    prize: [
      "Your GM shut the door and said it before either of you had sat down. Nobody in the building wanted to sell you. The offer was too big to turn down anyway.",
      "The GM had the look of a man who had been argued into something. You were the best thing this club had, and he sold you regardless.",
      "He told you he had spent three days trying to find another way to balance the books, and that there wasn't one. Then he shook your hand."
    ]
  },
  // The club is buying, and the player is part of what it is paying with.
  buying: {
    prize: [
      "Your GM did the explaining for once. The club had a real chance this year, the player it wanted had a price, and you were most of that price.",
      "He told you the other side had asked for you by name and wouldn't do the deal without you. Then he said he was sorry, and meant it.",
      "You were told you're the reason this club could do something this big. It wasn't much comfort, but he wasn't wrong."
    ],
    solid: [
      "Your GM admitted the deal had been agreed since lunchtime and that he had been avoiding you since. The other side wouldn't sign it off without you in it.",
      "He went through what is coming the other way before he mentioned what is going. You worked it out halfway through.",
      "The club finally got the player it has been chasing since Christmas. Your name was the part of the deal they had to agree to."
    ],
    piece: [
      "The trade needed one more contract to make the money balance, and yours was the one that fit.",
      "Your GM called you in. The club was trading for another player, and you were part of the price.",
      "Nobody on the other side asked for you by name. They needed the salary to match and yours did."
    ]
  },
  // The same, in a league with no salary cap to balance: junior hockey, the
  // BCHL and Europe.
  buyingNoCap: {
    piece: [
      "Your GM called you in. The club was trading for another player, and you were part of the price.",
      'Nobody on the other side asked for you by name. You were the extra piece that got it signed.',
      'The deal needed one more name on it, and yours was the one that fit.'
    ]
  }
};

const TRADE_PACKAGE = {
  selling: {
    prize: [
      'A first-round pick, their best prospect and a conditional second came back the other way. Nobody in the room thought the club had asked for too much.',
      'The return was two picks and a kid everybody rates, and the local press spent the evening arguing about whether it was enough.',
      'They got a first and change for you, which is the going rate and still felt light to everyone who had watched you play.'
    ],
    solid: [
      'A second-round pick and a young defenceman came the other way.',
      'The club got a pick and a prospect back, the sort of return nobody writes a column about.',
      'Two mid-round picks. The GM called it good business, and it was.'
    ],
    piece: [
      'The club got a fourth-round pick, and seemed pleased with it.',
      'A late pick came back. The paperwork was longer than the conversation about it.',
      'The return was a conditional pick. The conditions on it are unlikely to be met.'
    ]
  },
  // Clubs here buy and sell players outright. A line about draft picks on a
  // Skellefteå card has never made sense.
  sellingEuro: {
    prize: [
      'The fee set a club record, and half the league had been on the phone about you since November.',
      'They sold you for the kind of money this club doesn\'t normally see, and the board had been waiting for it.',
      'The fee was large enough that nobody pretended this was a hockey decision.'
    ],
    solid: [
      'There was a fee, and two players coming the other way to fill the hole.',
      'The clubs agreed a fee and a loan back, which is how this league does business.',
      'A decent fee, settled in an afternoon.'
    ],
    piece: [
      'The fee barely covered the paperwork.',
      'The money involved wouldn\'t have bought the bus.',
      'There was a fee. Nobody has said what it was and nobody has asked.'
    ]
  },
  // A league that trades without a draft (the ECHL, SPHL and BCHL), so
  // nothing in the return can be a pick.
  sellingPlayers: {
    prize: [
      "Two of their regulars came back the other way. In a league without a draft, that's as much as anyone ever gets.",
      'The return was their leading scorer and a defenceman, and the local paper spent the evening arguing about whether it was enough.',
      'They got two players and future considerations for you, which is a big haul in this league and still felt light.'
    ],
    solid: [
      'A depth forward and future considerations came back the other way.',
      'The club got a player back, the kind of return nobody writes a column about.',
      'One player came the other way. The GM called it good business.'
    ],
    piece: [
      'The club got future considerations, which usually means nothing at all.',
      'The return was future considerations. Nobody asked what they were.',
      "A player you'd never heard of came the other way. He hasn't heard of you either."
    ]
  },
  buying: {
    prize: [
      'Coming the other way is a name everybody in the league knows. You\'re the reason the deal could be done at all.',
      'The club got the player it has wanted for two years. You\'re what that player cost.',
      'The man arriving has his own trophy case. So does the GM who gave you up to get him.'
    ],
    solid: [
      'A top-six forward is arriving, and you\'re most of what paid for him.',
      'The club brought in the piece it was missing. You and a pick went out to get it.',
      'The club brought in a better player than you and sent you the other way to get him.'
    ],
    piece: [
      'You were the salary that made the money work.',
      'Coming back is a depth forward the coach wanted for the playoffs.',
      'Your contract fit a hole in the cap. That\'s why the call came.'
    ]
  },
  // Junior hockey trades picks but has no salary to balance.
  buyingJunior: {
    solid: [
      'The club brought in an older player to win now, and you and a pick paid for him.',
      "A top-six forward is arriving for the playoff run, and you're most of what paid for him.",
      'The club brought in a better player than you and sent you and a pick the other way.'
    ],
    piece: [
      'Coming back is an older forward the coach wanted for the playoff run.',
      'The other club needed a player back to stay under the roster limit, and you were it.',
      'You were the last name added to get the deal signed.'
    ]
  },
  // No draft, so no picks going out with him.
  buyingPlayers: {
    solid: [
      "A top-six forward is arriving, and you're most of what paid for him.",
      'The club brought in the piece it was missing, and you went the other way to get it.',
      'The club brought in a better player than you and sent you the other way to get him.'
    ],
    piece: [
      'Coming back is a veteran the coach wanted for the playoffs.',
      "Nobody on the other side asked for you by name. They needed a player coming back, and you were it.",
      'You were the last name added to get the deal signed.'
    ]
  },
  // Europe, where a club that is buying swaps players rather than trading.
  buyingFees: {
    prize: [
      "The club wanted a player another club wouldn't sell for money alone, and you were what they asked for in return.",
      'It was a swap. The club got the player it has wanted all season, and the other side got you.',
      "The other club wouldn't take a fee. They took you instead."
    ],
    solid: [
      'A straight swap: you for a player the coach has wanted since the autumn.',
      'The clubs swapped players, which happens about twice a season in this league, and you were one of them.',
      "Money wasn't enough to get the deal done, so the club added you."
    ],
    piece: [
      'The swap was about the other player. You were what made it even.',
      'You went the other way in a swap nobody will remember.',
      'The clubs needed one more player to even the deal out, and you were it.'
    ]
  }
};

// How it landed outside the building. Only drawn when there is actually a
// reaction to report: nobody phones a radio station about a fourth-line
// contract changing hands in March.
const TRADE_REACTION = {
  prize: [
    'Sports radio was still taking calls about it at midnight.',
    'Your jersey was in three shop windows that morning and out of all of them by the evening.',
    'Two reporters were waiting in the car park before you had finished clearing out your stall.'
  ],
  solid: [
    'The reaction was loud for an hour and then the league moved on.',
    'A few hundred people said something kind on the internet, which is more than most players get.',
    'Someone had made a sign about it by the next home game.'
  ]
};

export const TRADE_TITLE = {
  prize: ['THEY TRADED YOU', 'THE BIG ONE', 'YOU WERE THE DEAL'],
  solid: ['YOU HAVE BEEN TRADED', 'A DEADLINE DEAL', 'THE CALL CAME'],
  piece: ["YOU'RE ON THE MOVE", 'PART OF THE DEAL', 'A NAME IN THE PAPERWORK']
};

// The same headlines for a transfer, where nobody is "traded".
export const TRANSFER_TITLE = {
  prize: ['THE BIG ONE', 'YOU WERE THE DEAL', 'A DEADLINE TRANSFER'],
  solid: ['A DEADLINE TRANSFER', 'THE CALL CAME', "YOU'RE CHANGING CLUBS"],
  piece: ["YOU'RE ON THE MOVE", 'MOVED ON', 'A LATE TRANSFER']
};

export const TRADE_FEEDBACK = [
  'You packed your bags and joined your new club.',
  'You were on a flight before the rink had emptied.',
  'A new room and a new sweater, and the same job to do in both.',
  'You reported the next morning and nobody made a fuss about it.'
];

// Builds the paragraph the trade event shows. `destLine` is the sentence
// naming the new club, which the screen writes because only it can spell the
// club's full name, and it is placed where a player would hear it: after the
// call and the package, not before them.
//
// `market` is the league's (tradeMarketOf): 'picks', 'players' or 'fees'.
// `junior` and `capped` pick out the lines that talk about picks without a
// salary, or about a salary cap. A pool that only replaces some tiers falls
// back to the general one for the rest.
export const tradeStory = ({ standing, selling, market = 'picks', junior = false, capped = true, destLine, seed, incoming = null }) => {
  const side = selling ? 'selling' : 'buying';
  const callKey = selling
    ? (market === 'fees' ? 'sellingFees' : 'selling')
    : (capped ? 'buying' : 'buyingNoCap');
  const packKey = selling
    ? (market === 'fees' ? 'sellingEuro' : market === 'players' ? 'sellingPlayers' : 'selling')
    : (market === 'fees' ? 'buyingFees' : market === 'players' ? 'buyingPlayers' : junior ? 'buyingJunior' : 'buying');
  const call = TRADE_CALL[callKey]?.[standing] || TRADE_CALL[side][standing];
  const pack = TRADE_PACKAGE[packKey]?.[standing] || TRADE_PACKAGE[side][standing];
  const parts = [
    pickFlavor(call, seed, 'tradeCall'),
    destLine,
    pickFlavor(pack, seed, 'tradePackage'),
    // When a real player is coming back for him, say who and what he's done.
    !selling && incoming && (standing === 'prize' || standing === 'solid')
      ? `The player is ${incoming.name}, a ${incoming.age}-year-old with ${incoming.pts} points in ${incoming.gp} games this season.`
      : null
  ];
  const reaction = TRADE_REACTION[standing];
  if (reaction) parts.push(pickFlavor(reaction, seed, 'tradeReaction'));
  return parts.filter(Boolean).join(' ');
};
