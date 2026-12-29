export const interactiveMinigames = [
  {
    id: 'shootout_snipe',
    title: 'The Shootout Snipe',
    desc: 'The game is on your stick and there\'s nobody between you and him.',
    read: 'When he drops, shoot for a top corner. When he stays tall, shoot between his pads to go five hole. Press a spot he isn’t covering.',
    stat: 'shooting',
    accent: 'blue',
    gameType: 'shootout',
    pos: ['C', 'LW', 'RW', 'LD', 'RD'], // Skaters only
    reward: { win: { fanStatus: 25, ovr: 1, money: 5000 }, loss: { fanStatus: -15, ovr: 0 } },
    successMsg: "Snipe city! You went top shelf where momma hides the peanut butter!",
    failMsg: "You waited too long and the goalie poke-checked the puck away."
  },
  {
    id: 'faceoff_draw',
    title: 'The Faceoff Draw',
    desc: 'Defensive zone draw, and the linesman is holding the puck.',
    read: 'Two of your three men are covered, and they keep switching. Wait for the puck to land, then win it to the open one. Jump early twice and you’re thrown out of the circle.',
    stat: 'hockeyIQ',
    accent: 'amber',
    gameType: 'faceoff',
    pos: ['C'], // Centers only
    reward: { win: { fanStatus: 15, ovr: 1, rel: { coach: 10 } }, loss: { fanStatus: -10, ovr: 0, rel: { coach: -10 } } },
    successMsg: "Clean win, right onto an open stick.",
    failMsg: "You lost the draw, and your team spent the next shift chasing it."
  },
  {
    id: 'rapid_crease',
    title: 'Rapid Fire Shootout',
    desc: 'They have you under siege and the shots are coming from everywhere.',
    read: 'Five saves and the barrage is over. Three past you and it isn’t. Get to the ring before the puck does.',
    stat: 'physicality',
    accent: 'red',
    gameType: 'crease',
    pos: ['G'], // Goalies only
    reward: { win: { fanStatus: 30, ovr: 1, rel: { teammates: 15 } }, loss: { fanStatus: -20, ovr: -1 } },
    successMsg: "They threw everything at you and nothing went in.",
    failMsg: "The barrage was too much. You gave up a soft rebound goal."
  },
  {
    id: 'film_room',
    title: 'The Film Room',
    desc: 'Three clips on the board, and the staff want to hear what you see.',
    read: 'Watch three clips and pick the right play after each one. Get two right and you win.',
    stat: 'hockeyIQ',
    accent: 'emerald',
    gameType: 'film',
    pos: ['C', 'LW', 'RW', 'LD', 'RD', 'G'], // Everyone
    reward: { win: { fanStatus: 5, ovr: 1, rel: { coach: 20 } }, loss: { fanStatus: 0, ovr: 0, rel: { coach: -20 } } },
    successMsg: "You knew where everybody was supposed to be, and the coaches noticed.",
    failMsg: "You blew your assignment and the coach ripped into you."
  },
  {
    id: 'tip_in',
    title: 'The Deflection',
    desc: 'You\'re screening the goalie while your defenceman winds up from the point.',
    read: 'You can’t see the puck through the bodies. Your defenceman taps his stick at the speed of the shot, and it reaches you one beat after he hits it. Press Tip on that beat.',
    stat: 'physicality',
    accent: 'emerald',
    gameType: 'deflect',
    pos: ['C', 'LW', 'RW'], // Forwards only
    reward: { win: { fanStatus: 20, ovr: 1 }, loss: { fanStatus: -5, ovr: 0 } },
    successMsg: "You got a blade on it and tipped it in under the bar.",
    failMsg: "You missed the puck entirely and the goalie swallowed it up."
  },
  {
    id: 'shot_block',
    title: 'The Shot Block',
    desc: 'Their point man is teeing one up and you\'re the last body in the lane.',
    read: 'Their point man is teeing one up and you’re the last body in the lane. Three blocked and the puck is out of the zone.',
    stat: 'skating',
    accent: 'amber',
    gameType: 'block',
    pos: ['LD', 'RD'], // Defensemen only
    reward: { win: { fanStatus: 25, ovr: 1, rel: { teammates: 20, coach: 15 } }, loss: { fanStatus: 0, ovr: -1, rel: { coach: -5 } } },
    successMsg: "You ate all three, and the bench was banging their sticks on the boards.",
    failMsg: "You screened your own goalie and the puck went right past you into the net."
  },
  {
    id: 'breakaway_deke',
    title: 'The Breakaway',
    desc: 'He\'s through everybody and coming in alone on you.',
    read: 'Cheat to a side and you take his deke away, but you give him half the net. Then he makes his move, and you pick a pad.',
    stat: 'hockeyIQ',
    accent: 'blue',
    gameType: 'breakaway',
    pos: ['G'], // Goalies only
    reward: { win: { fanStatus: 35, ovr: 1, rel: { teammates: 10 } }, loss: { fanStatus: -15, ovr: -1 } },
    successMsg: "You read the deke and took it away with the glove.",
    failMsg: "You bit on the fake and he tucked it in the empty side of the net."
  },
  {
    id: 'one_timer',
    title: 'The One-Timer',
    desc: 'A pass is coming across the seam into your wheelhouse.',
    read: 'A pass is coming across to you. Shoot when the puck reaches your stick. You get one shot.',
    stat: 'shooting',
    accent: 'amber',
    gameType: 'onetimer',
    pos: ['C', 'LW', 'RW', 'LD', 'RD'], // Skaters only
    reward: { win: { fanStatus: 20, ovr: 1 }, loss: { fanStatus: -10, ovr: 0 } },
    successMsg: "You caught it flush and put the one-timer top shelf.",
    failMsg: "You fanned on the shot and the puck trickled into the corner."
  },
  // ONE ROSTER SPOT, THREE DIFFERENT AUDITIONS.
  //
  // These three are camp-only (contexts), so the camp event is the one place
  // they turn up. What a man does to win a camp battle depends entirely on
  // what he plays, so each position gets its own. Same stakes and the same
  // reward in all three. The title says what is being decided and the mechanic
  // is one he would actually be judged on.
  {
    id: 'camp_battle',
    title: 'The Last Forward Spot',
    desc: 'One roster spot left, a veteran in front of you, and the staff watching.',
    read: 'One roster spot left and a veteran in front of you, and it comes down to a draw. Wait for the puck to land, then win it to the open man. Jump early twice and you’re thrown out of the circle.',
    stat: 'hockeyIQ',
    accent: 'emerald',
    gameType: 'faceoff',
    contexts: ['camp'],
    pos: ['C', 'LW', 'RW'],
    reward: { win: { fanStatus: 10, ovr: 1, rel: { coach: 25 } }, loss: { fanStatus: -5, ovr: -1, rel: { coach: -25 } } },
    successMsg: "You won the battle, and the coach trusts you with real minutes now.",
    failMsg: "The veteran outworked you, and you start the year on the depth lines."
  },
  {
    id: 'camp_battle_d',
    title: 'The Last Pairing',
    desc: 'One pairing left to fill, a veteran ahead of you, and the staff watching.',
    read: 'One pairing left to fill and a veteran ahead of you. The coaches have shooters firing from the point all camp, so get in the lane and block them.',
    stat: 'physicality',
    accent: 'emerald',
    gameType: 'block',
    contexts: ['camp'],
    pos: ['LD', 'RD'],
    reward: { win: { fanStatus: 10, ovr: 1, rel: { coach: 25 } }, loss: { fanStatus: -5, ovr: -1, rel: { coach: -25 } } },
    successMsg: "You won the battle, and the coach trusts you with real minutes now.",
    failMsg: "The veteran outworked you, and you start the year on the depth lines."
  },
  {
    id: 'camp_battle_g',
    title: 'The Starting Net',
    desc: 'Two goalies, one net, and a staff that has to pick before opening night.',
    read: 'Two goalies and one net, and the staff picks before opening night. Five saves and it’s yours. Get to the ring before the puck does.',
    stat: 'hockeyIQ',
    accent: 'emerald',
    gameType: 'crease',
    contexts: ['camp'],
    pos: ['G'],
    reward: { win: { fanStatus: 10, ovr: 1, rel: { coach: 25 } }, loss: { fanStatus: -5, ovr: -1, rel: { coach: -25 } } },
    successMsg: "You won the net out of camp and the staff told the room so.",
    failMsg: "You let in too many in the scrimmages. The veteran starts opening night."
  },
  {
    id: 'breakout',
    title: 'The Breakout',
    desc: 'Pinned in your own end with two forecheckers closing on you.',
    read: 'You’re pinned in your own end with two men closing on you. Your winger keeps changing lanes to lose his man. Pass the moment he’s open. You get one pass.',
    stat: 'hockeyIQ',
    accent: 'blue',
    gameType: 'breakout',
    pos: ['LD', 'RD'],
    reward: { win: { fanStatus: 15, ovr: 1, rel: { coach: 15 } }, loss: { fanStatus: -10, ovr: 0, rel: { coach: -10 } } },
    successMsg: "Tape to tape, and the forecheck was behind you.",
    failMsg: "You put it right on the forechecker's stick."
  },
  {
    id: 'screened',
    title: 'Screened Shot',
    desc: 'A point shot is on its way and there\'s a body in front of you.',
    read: 'There’s a player in front of you, so you won’t see the shot leave the stick. Wait until the puck comes past him, then move. You get one move.',
    stat: 'shooting',
    accent: 'emerald',
    gameType: 'screened',
    pos: ['G'],
    reward: { win: { fanStatus: 25, ovr: 1, rel: { teammates: 10 } }, loss: { fanStatus: -10, ovr: 0 } },
    successMsg: "You fought through the screen and got a piece of it.",
    failMsg: "Beaten clean. You couldn't track it through the traffic."
  },
  {
    id: 'zone_battle',
    title: 'Net Front Battle',
    desc: 'The puck is being worked around above the paint and a defenceman wants you out of it.',
    read: 'Hold the ice under the puck long enough and the tip is there. Get shoved off the spot and it goes through where you were standing.',
    stat: 'physicality',
    accent: 'amber',
    gameType: 'zone_battle',
    pos: ['C', 'LW', 'RW', 'LD', 'RD'],
    reward: { win: { fanStatus: 20, ovr: 1 }, loss: { fanStatus: -5, ovr: 0 } },
    successMsg: "You held your spot and got the tip.",
    failMsg: "You lost leverage and got pushed out of the crease."
  },
  {
    id: 'penalty_shot',
    title: 'The Penalty Shot',
    desc: 'You were hauled down from behind on a breakaway, and the referee is pointing at centre ice.',
    read: 'You were hauled down on a breakaway, and everyone else is on the bench. When he drops, shoot for a top corner. When he stays tall, shoot between his pads to go five hole.',
    stat: 'shooting',
    accent: 'blue',
    gameType: 'shootout',
    pos: ['C', 'LW', 'RW', 'LD', 'RD'],
    reward: { win: { fanStatus: 25, ovr: 1 }, loss: { fanStatus: -10, ovr: 0 } },
    successMsg: "You buried it, and the bench emptied onto the ice to meet you.",
    failMsg: "He stayed with you all the way and smothered it."
  },
  {
    id: 'open_ice_hit',
    title: 'The Open-Ice Hit',
    desc: 'They keep coming over your blue line with their heads down.',
    read: 'Hit a man who’s looking at the puck. If he looks up and sees you, don’t hit him. Win three of the four.',
    stat: 'physicality',
    accent: 'red',
    gameType: 'hit',
    pos: ['C', 'LW', 'RW', 'LD', 'RD'],
    reward: { win: { fanStatus: 20, ovr: 1, rel: { teammates: 10 } }, loss: { fanStatus: -5, ovr: 0, rel: { coach: -5 } } },
    successMsg: "You caught him clean, and the whole building felt it.",
    failMsg: "You went looking for the big hit and took yourself out of the play."
  },
  {
    id: 'end_to_end',
    title: 'End to End',
    desc: 'You picked it up behind your own net and there\'s nothing but ice and three of them in front of you.',
    read: 'Each man will reach for the puck. Wait for his stick to go one way, then take it the other.',
    stat: 'skating',
    accent: 'blue',
    gameType: 'deke',
    pos: ['C', 'LW', 'RW'],
    reward: { win: { fanStatus: 30, ovr: 1 }, loss: { fanStatus: -5, ovr: 0 } },
    successMsg: "You went through all three of them and finished it yourself.",
    failMsg: "He read you, took the puck, and they went the other way."
  },
  {
    id: 'rebound_control',
    title: 'Rebound Control',
    desc: 'Their point man is shooting for your pads, and a forward is crashing the net for whatever comes off them.',
    read: 'It’s low, so you can’t catch it. Kick it to the corner he isn’t heading for, and watch him all the way, because he likes to cut back. Three clean kicks and you win.',
    stat: 'hockeyIQ',
    accent: 'emerald',
    gameType: 'rebound',
    pos: ['G'],
    reward: { win: { fanStatus: 20, ovr: 1, rel: { coach: 10 } }, loss: { fanStatus: -10, ovr: 0 } },
    successMsg: "Every rebound went where you wanted it, and they never got a second look.",
    failMsg: "You kicked it right onto his stick, and he didn't miss."
  },
  {
    id: 'six_attackers',
    title: 'Six on Five',
    // What the score is, drawn each time (MinigameScreen). The lead is how many
    // past you tie it. A team that's further behind pulls its goalie sooner.
    situations: [
      { lead: 1, saves: 4, clock: 60,
        desc: 'They\'ve pulled their goalie with a minute left, and you\'re a goal up.',
        read: 'They’ve pulled their goalie with a minute left, and you’re a goal up. Four saves and the clock runs out. One past you and it’s tied.' },
      { lead: 2, saves: 5, clock: 120,
        desc: 'They\'ve pulled their goalie with two minutes left, and you\'re two goals up.',
        read: 'They’ve pulled their goalie with two minutes left, and you’re two goals up. Five saves and the clock runs out. You can give up one, but not two.' },
      { lead: 3, saves: 6, clock: 180,
        desc: 'They\'ve pulled their goalie with three minutes left, and you\'re three goals up.',
        read: 'They’ve pulled their goalie with three minutes left, and you’re three goals up. Six saves and the clock runs out. You can give up two, but not three.' }
    ],
    stat: 'physicality',
    accent: 'red',
    gameType: 'crease',
    pos: ['G'],
    reward: { win: { fanStatus: 30, ovr: 1, rel: { teammates: 15 } }, loss: { fanStatus: -20, ovr: 0 } },
    successMsg: "They threw everything at you, and you held the lead.",
    failMsg: "They tied it before the horn."
  }
];

// A game tagged with contexts only turns up in those moments (the camp
// battles, at camp). Everything else can turn up anywhere.
export const getMinigamePool = (pos, context = null) => {
  return interactiveMinigames.filter(m =>
    (!m.pos || m.pos.includes(pos)) &&
    (!m.contexts || m.contexts.includes(context))
  );
};

export const findMinigame = (id) => {
  return interactiveMinigames.find(m => m.id === id);
};
