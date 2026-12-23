// THE CLIPS IN THE FILM ROOM, for both careers.
//
// Each one says where everybody stands (opp are theirs, us are yours, me is
// you), what's on the tape, and what comes of the right call and the wrong one.
// The ice is their end or yours seen from above, with the net on the right:
// attack means it's their net. utils/filmPlay explains the acts and runs them.
// The right answer is the one a coaching staff would teach.

// A skater in the player's career.
export const SKATER_CLIPS = [
  {
    frame: 'Opposition power play, 1-3-1 umbrella',
    question: 'Which passing lane do you take away first?',
    options: [
      { text: 'The cross-ice seam through the royal road', isCorrect: true },
      { text: 'The drop pass back to the point', isCorrect: false },
      { text: 'The dump into the corner', isCorrect: false }
    ],
    opp: [[40, 39, 'D'], [62, 14, 'W'], [62, 64, 'W'], [66, 39, 'C'], [79.5, 41.5, 'F']],
    us: [[88.4, 39, 'G']],
    me: [52, 39],
    puck: [62, 14],
    tape: [['p', 0, 800, 'o2', [52, 39]]],
    right: [['me', 0, 420, [56.6, 40]], ['p', 240, 500, 'me'], ['me', 560, 1400, [30, 46], 'puck']],
    wrong: [['me', 0, 420, [45.6, 31]], ['p', 200, 560, 'o2', [54, 39]], ['m0', 420, 760, [88.4, 41.8]], ['goal', 660, 880, 37.2]]
  },
  {
    frame: "Two on one, you're the lone defender",
    question: 'What is your responsibility as the only man back?',
    options: [
      { text: 'Attack the puck carrier immediately', isCorrect: false },
      { text: 'Take the pass away and leave the shooter to your goalie', isCorrect: true },
      { text: 'Block the goalie’s line of sight', isCorrect: false }
    ],
    opp: [[44, 24, 'LW'], [44, 54, 'RW']],
    us: [[88.4, 39, 'G']],
    me: [68, 39],
    puck: [44, 24],
    tape: [['o0', 0, 700, [56, 23], 'puck'], ['o1', 0, 700, [56, 55]], ['p', 760, 1250, 'o1']],
    right: [['me', 0, 560, [72, 45]], ['o0', 0, 700, [69, 24], 'puck'], ['o1', 0, 700, [66, 58]], ['m0', 560, 820, [87.6, 36.4]], ['p', 760, 920, [83.8, 34]], ['p', 940, 1600, [80, 8]]],
    wrong: [['me', 0, 460, [65, 29]], ['o0', 0, 460, [56, 25], 'puck'], ['o1', 0, 740, [70, 55]], ['p', 420, 680, 'o1'], ['m0', 580, 820, [88, 40.8]], ['goal', 820, 1000, 37]]
  },
  {
    frame: 'Own-zone draw, down one, ten seconds left',
    question: 'What is the play if you win it clean?',
    options: [
      { text: 'Freeze it against the boards', isCorrect: false },
      { text: 'Break it out fast up the middle', isCorrect: true },
      { text: 'Pull the goalie', isCorrect: false }
    ],
    opp: [[68, 32, 'C'], [80, 18, 'W']],
    us: [[84, 58, 'D'], [40, 39, 'W'], [88.4, 39, 'G']],
    me: [68, 46],
    puck: [68, 39],
    tape: [['p', 0, 350, 'me'], ['p', 450, 900, 'm1', [56, 54]]],
    right: [['p', 120, 340, 'me'], ['p', 440, 760, 'm1'], ['m1', 800, 1500, [14, 39], 'puck'], ['me', 800, 1500, [48, 44]]],
    wrong: [['p', 120, 400, 'm0'], ['m0', 440, 1100, [80, 71], 'puck'], ['o1', 200, 1200, [72, 68]], ['o0', 300, 1200, [74, 58]]]
  },
  {
    frame: 'Three on two entering the zone, puck on your stick',
    question: 'What is the highest percentage play here?',
    options: [
      { text: 'Drive the net and shoot low for the rebound', isCorrect: true },
      { text: 'Stop up at the blue line and wait for support', isCorrect: false },
      { text: 'Force the saucer pass through the triangle', isCorrect: false }
    ],
    attack: true,
    opp: [[62, 26, 'D'], [62, 52, 'D'], [88.4, 39, 'G']],
    us: [[40, 16, 'LW'], [40, 62, 'RW']],
    me: [38, 39],
    puck: [38, 39],
    tape: [['me', 0, 700, [58, 39], 'puck'], ['p', 760, 1150, [84, 41]]],
    right: [['me', 0, 700, [70, 39], 'puck'], ['m0', 0, 1000, [77, 29]], ['m1', 0, 1000, [80, 48]], ['o0', 0, 700, [66, 28]], ['o1', 0, 700, [65, 50]], ['p', 740, 880, [83.8, 40.4]], ['p', 900, 1020, 'm1'], ['o2', 760, 980, [88.4, 37.4]], ['goal', 1120, 1260, 41.4]],
    wrong: [['me', 0, 380, [44, 39], 'puck'], ['p', 440, 700, 'o0'], ['o0', 760, 1550, [30, 24], 'puck'], ['m0', 0, 800, [54, 12]]]
  },
  {
    frame: 'Penalty kill, five on three, puck down low',
    question: 'What is your structure?',
    options: [
      { text: 'An aggressive box chasing the puck', isCorrect: false },
      { text: 'A tight collapsing triangle protecting the crease', isCorrect: true },
      { text: 'Man-to-man coverage everywhere', isCorrect: false }
    ],
    opp: [[52, 20, 'D'], [52, 58, 'D'], [74, 16, 'W'], [74, 62, 'W'], [83, 52, 'C']],
    us: [[73, 48, 'D'], [64, 39, 'F'], [88.4, 39, 'G']],
    me: [73, 31],
    puck: [74, 16],
    tape: [['p', 0, 600, 'o4', [80, 34]]],
    right: [['me', 0, 320, [77.6, 32]], ['p', 180, 440, 'me'], ['p', 540, 1200, [23, 16], [50, 26]]],
    wrong: [['me', 0, 420, [70, 23]], ['m0', 0, 420, [68, 55]], ['p', 300, 620, 'o4', [82, 34]], ['m2', 500, 760, [88.4, 40.8]], ['goal', 740, 880, 37]]
  },
  {
    frame: 'Offensive zone, low-to-high cycle',
    question: 'Where does the weak-side forward want to be?',
    options: [
      { text: 'In the high slot, finding the soft spot', isCorrect: true },
      { text: 'Glued to the boards', isCorrect: false },
      { text: 'Behind the opposition net', isCorrect: false }
    ],
    attack: true,
    opp: [[76, 55, 'D'], [66, 44, 'C'], [88.4, 39, 'G']],
    us: [[87, 68, 'LW'], [48, 54, 'D']],
    me: [60, 30],
    puck: [87, 68],
    tape: [['p', 0, 500, 'm1'], ['p', 600, 1000, 'me']],
    right: [['me', 0, 420, [63, 29]], ['p', 80, 380, 'm1'], ['p', 480, 740, 'me'], ['o2', 820, 1080, [88.4, 41]], ['goal', 840, 1100, 37]],
    wrong: [['me', 0, 520, [58, 7]], ['p', 80, 380, 'm1'], ['o1', 260, 760, [57, 44]], ['p', 560, 780, 'o1'], ['o1', 840, 1500, [28, 40], 'puck']]
  },
  {
    frame: "Neutral zone, they're running the 1-3-1 trap",
    question: 'How do you get through it?',
    options: [
      { text: 'Skate straight into the three-man wall', isCorrect: false },
      { text: 'Chip it soft to the corner and chase', isCorrect: true },
      { text: 'Drop it back to the goalie', isCorrect: false }
    ],
    attack: true,
    opp: [[36, 39, 'F'], [46, 16, 'W'], [46, 39, 'C'], [46, 62, 'W'], [60, 39, 'D'], [88.4, 39, 'G']],
    us: [[26, 18, 'LW']],
    me: [26.6, 39],
    puck: [26, 39],
    tape: [['p', 0, 850, [84, 9], [50, -2]]],
    right: [['p', 60, 640, [88, 9], [52, -3]], ['m0', 60, 1100, [81, 13]], ['me', 100, 1200, [64, 24]], ['o4', 200, 1100, [78, 24]], ['p', 1080, 1180, 'm0']],
    wrong: [['me', 0, 360, [28, 39], 'puck'], ['o0', 0, 340, [36.4, 39]], ['p', 380, 460, 'o0'], ['o0', 520, 1200, [14, 46], 'puck']]
  },
  {
    frame: 'Own-zone breakout under a heavy forecheck',
    question: 'What is the safe exit?',
    options: [
      { text: 'Reverse it off the glass and out', isCorrect: true },
      { text: 'Pass it blind up the middle', isCorrect: false },
      { text: 'Try to beat F1 one on one', isCorrect: false }
    ],
    opp: [[70, 26, 'F1'], [58, 48, 'F2']],
    us: [[80, 56, 'D'], [88.4, 39, 'G']],
    me: [80, 24],
    puck: [80, 24],
    tape: [['p', 0, 700, 'm0', [103, 40]]],
    right: [['o0', 0, 420, [74, 19]], ['p', 120, 520, 'm0', [103, 40]], ['m0', 580, 1400, [40, 69], 'puck'], ['o1', 500, 1300, [52, 58]]],
    wrong: [['p', 120, 400, 'o1'], ['o1', 440, 800, [69, 42], 'puck'], ['m1', 700, 960, [88.4, 36.6]], ['goal', 840, 1000, 41.2]]
  },
  {
    frame: 'Six on five against, defending a one-goal lead',
    question: 'What is the priority?',
    options: [
      { text: 'Try to score on the empty net', isCorrect: false },
      { text: 'Block shooting lanes and protect the house', isCorrect: true },
      { text: 'Pinch at the blue line', isCorrect: false }
    ],
    opp: [[44, 20, 'D'], [44, 58, 'D'], [68, 14, 'W'], [68, 64, 'W'], [82, 28, 'C'], [60, 44, 'F']],
    us: [[72, 48, 'D'], [88.4, 39, 'G']],
    me: [71, 31],
    puck: [44, 20],
    tape: [['p', 0, 650, [84, 37]]],
    right: [['me', 0, 260, [68, 30.4]], ['p', 200, 430, [63.6, 28.4]], ['p', 450, 1200, [24, 52]]],
    wrong: [['me', 0, 420, [57, 14]], ['m1', 500, 760, [88.4, 41]], ['goal', 440, 780, 37.2]]
  },
  {
    frame: "You're F1 on the forecheck",
    question: 'What is the job?',
    options: [
      { text: 'Take the body and separate him from the puck', isCorrect: true },
      { text: 'Wave the stick and peel off', isCorrect: false },
      { text: 'Head to the bench for the change', isCorrect: false }
    ],
    attack: true,
    opp: [[84, 30, 'D'], [84, 52, 'D'], [88.4, 39, 'G']],
    us: [[56, 44, 'F2']],
    me: [66, 26],
    puck: [84, 30],
    tape: [['me', 0, 700, [76, 28.6]]],
    right: [['me', 0, 420, [77, 29]], ['hit', 400, 760, [80.6, 29.6]], ['o0', 420, 760, [88, 28]], ['p', 430, 620, [78.6, 36]], ['m0', 100, 860, [72, 41]], ['p', 860, 960, 'm0'], ['o2', 1060, 1280, [88.4, 41]], ['goal', 1080, 1260, 37]],
    wrong: [['me', 0, 520, [72, 16]], ['p', 260, 620, 'o1'], ['p', 760, 1400, [24, 66], [56, 70]]]
  }
];

// A goalie in the player's career.
export const GOALIE_CLIPS = [
  {
    frame: 'Two on one rush crossing the blue line',
    question: 'How do you manage your depth as it develops?',
    options: [
      { text: 'Aggressive at the top of the crease, then push across on the pass', isCorrect: true },
      { text: 'Retreat deep into the paint to cover the back door', isCorrect: false },
      { text: 'Poke-check the carrier at the blue line', isCorrect: false }
    ],
    opp: [[44, 24, 'LW'], [44, 54, 'RW']],
    us: [[66, 39, 'D']],
    me: [86.4, 39],
    puck: [44, 24],
    tape: [['o0', 0, 700, [56, 23], 'puck'], ['o1', 0, 700, [56, 55]], ['p', 760, 1250, 'o1']],
    right: [['me', 0, 320, [83.6, 38]], ['m0', 0, 560, [61, 32]], ['o0', 0, 560, [64, 22], 'puck'], ['o1', 0, 700, [70, 56]], ['p', 560, 800, 'o1'], ['me', 640, 920, [84.8, 42.4]], ['p', 900, 1020, [80.8, 47]], ['p', 1040, 1700, [84, 71]]],
    wrong: [['me', 0, 420, [88.8, 37.6]], ['m0', 0, 560, [61, 32]], ['o0', 0, 560, [64, 22], 'puck'], ['o1', 0, 700, [70, 56]], ['p', 560, 800, 'o1'], ['me', 800, 1100, [88.8, 39]], ['goal', 900, 1040, 41.3]]
  },
  {
    frame: 'Puck cycled behind your net to the weak side',
    question: 'What do you do as it crosses the goal line?',
    options: [
      { text: 'Seal the short-side post and pad with the reverse VH', isCorrect: true },
      { text: 'Stand tall in the middle of the net facing out', isCorrect: false },
      { text: 'Butterfly in the centre of the crease', isCorrect: false }
    ],
    opp: [[95, 52, 'W'], [78, 58, 'C']],
    us: [[80, 26, 'D']],
    me: [88, 37.4],
    puck: [95, 52],
    tape: [['p', 0, 600, 'o1']],
    right: [['me', 0, 340, [87.4, 41.4]], ['o0', 0, 460, [90.4, 51], 'puck'], ['p', 500, 600, [88.4, 45.6]], ['p', 620, 1200, [76, 72]]],
    wrong: [['me', 0, 340, [85.6, 38]], ['o0', 0, 460, [90.4, 51], 'puck'], ['goal', 520, 660, 41.2]]
  },
  {
    frame: 'Point shot with heavy traffic in front',
    question: 'How do you keep sight of it through a double screen?',
    options: [
      { text: 'Fight for a sightline around the screen and stay square', isCorrect: true },
      { text: 'Drop into the butterfly early and guess', isCorrect: false },
      { text: 'Shove the net-front man into your own defenceman', isCorrect: false }
    ],
    opp: [[48, 39, 'D'], [78, 32, 'F'], [78, 47, 'F']],
    us: [[67, 52, 'D']],
    me: [88, 39],
    puck: [48, 39],
    tape: [['p', 0, 700, [83.6, 40]]],
    right: [['me', 0, 300, [86.4, 40.6]], ['p', 300, 640, [82.2, 40.4]], ['p', 660, 1300, [92, 68]]],
    wrong: [['me', 0, 260, [88, 36]], ['goal', 300, 680, 41]]
  },
  {
    frame: 'Puck rimmed hard around the glass, forecheck coming',
    question: 'What do you do behind your own goal line?',
    options: [
      { text: 'Stop it, set it for your defenceman, and get back in', isCorrect: true },
      { text: 'Try to beat the forechecker yourself', isCorrect: false },
      { text: 'Fire it down the ice', isCorrect: false }
    ],
    opp: [[70, 20, 'F1']],
    us: [[84, 58, 'D']],
    me: [88, 39],
    puck: [96, 16],
    tape: [['p', 0, 750, [97.4, 46], [99, 30]]],
    right: [['p', 60, 480, [97.6, 46], [99.4, 30]], ['me', 0, 480, [92.6, 47.6]], ['o0', 60, 900, [84, 28]], ['p', 480, 520, 'me'], ['p', 640, 860, 'm0'], ['me', 760, 1200, [88, 39.6]], ['m0', 900, 1650, [60, 67], 'puck']],
    wrong: [['p', 60, 480, [97.6, 46], [99.4, 30]], ['me', 0, 480, [92.6, 47.6]], ['o0', 60, 900, [83, 41]], ['p', 480, 520, 'me'], ['me', 560, 900, [90, 48.4], 'puck'], ['p', 920, 1040, 'o0'], ['goal', 1120, 1240, 38.6]]
  },
  {
    frame: 'Breakaway, and his blade is open',
    question: 'What does an open blade tell you?',
    options: [
      { text: 'A high wrist shot, or a deke to the five hole', isCorrect: true },
      { text: 'A low slap shot to the far pad', isCorrect: false },
      { text: 'A drop pass to the trailer', isCorrect: false }
    ],
    opp: [[48, 39, 'LW']],
    me: [86.4, 39],
    puck: [48, 39],
    tape: [['o0', 0, 850, [70, 39], 'puck']],
    right: [['o0', 0, 640, [76, 36], 'puck'], ['me', 0, 640, [87.4, 37.8]], ['p', 700, 800, [83.4, 36.2]], ['p', 820, 1500, [92, 12]]],
    wrong: [['o0', 0, 640, [76, 36], 'puck'], ['me', 0, 640, [87.6, 42]], ['goal', 700, 840, 37]]
  },
  {
    frame: 'Power play breakdown, cross-seam pass incoming',
    question: 'How do you cover the one-timer on the far side?',
    options: [
      { text: 'Explosive backside push in a butterfly slide, head and hands first', isCorrect: true },
      { text: 'Stand up and shuffle across', isCorrect: false },
      { text: 'Dive head first across the goal line', isCorrect: false }
    ],
    opp: [[66, 60, 'C'], [66, 18, 'W']],
    me: [88, 42],
    puck: [66, 60],
    tape: [['p', 0, 550, 'o1'], ['p', 650, 1000, [84, 35]]],
    right: [['p', 60, 360, 'o1'], ['me', 120, 520, [86.8, 35.8]], ['p', 480, 640, [83.4, 32.4]], ['p', 660, 1300, [74, 5]]],
    wrong: [['p', 60, 360, 'o1'], ['me', 260, 760, [88, 40.4]], ['goal', 480, 640, 37]]
  }
];

// The coach's own. Opposition in red, his players in blue.
export const COACH_CLIPS = [
  {
    frame: 'Their power play sets up in a 1-3-1, and their best shooter sits on the far flank',
    question: 'What do you tell your penalty killers?',
    options: [
      { text: 'Take away the pass to the far flank', isCorrect: true },
      { text: 'Send both forwards at the point man', isCorrect: false },
      { text: 'Collapse all four in front of the net', isCorrect: false }
    ],
    opp: [[40, 39, 'D'], [62, 14, 'W'], [62, 64, 'W'], [68, 39, 'C'], [79.5, 41, 'F']],
    us: [[52, 30, 'F'], [52, 48, 'F'], [76, 30, 'D'], [76, 48, 'D'], [88.4, 39, 'G']],
    puck: [40, 39],
    tape: [['p', 0, 700, 'o2', [50, 56]]],
    right: [['m1', 0, 380, [56, 57]], ['p', 180, 470, 'm1'], ['m1', 520, 1400, [28, 70], 'puck'], ['o0', 520, 1400, [35, 52]]],
    wrong: [['m0', 0, 500, [45, 33]], ['m1', 0, 500, [45, 45]], ['p', 160, 480, 'o2'], ['m4', 300, 760, [88.4, 42]], ['goal', 660, 860, 37.4]]
  },
  {
    frame: 'Late in the third, you lead by one, and they have six attackers on the ice',
    question: 'Your defenceman has the puck behind your net. What is the call?',
    options: [
      { text: 'Get it out off the glass and change', isCorrect: true },
      { text: 'Shoot for the empty net from behind your own goal', isCorrect: false },
      { text: 'Hold onto it and try to break out up the middle', isCorrect: false }
    ],
    opp: [[44, 22, 'D'], [44, 56, 'D'], [66, 16, 'F'], [66, 62, 'F'], [75, 39, 'F'], [84, 25, 'F']],
    us: [[95.4, 30, 'D'], [80, 52, 'D'], [60, 39, 'C'], [88.4, 39, 'G']],
    puck: [95.4, 30],
    tape: [['p', 0, 800, [36, 5], [76, -2]]],
    right: [['p', 100, 760, [22, 5], [70, -2]], ['m2', 300, 1300, [36, 31]], ['m1', 300, 1300, [64, 52]], ['o0', 300, 1300, [28, 14]], ['o4', 300, 1300, [54, 39]]],
    wrong: [['p', 80, 420, 'o2', [84, 12]], ['m3', 420, 700, [88.4, 36.4]], ['goal', 560, 820, 41]]
  },
  {
    frame: 'They forecheck two men hard on your defencemen every time you go back for the puck',
    question: 'Which breakout do you call?',
    options: [
      { text: 'Reverse it behind the net to your partner and go up the far side', isCorrect: true },
      { text: 'A long stretch pass to the far blue line', isCorrect: false },
      { text: 'Have the defenceman skate it out through the middle', isCorrect: false }
    ],
    opp: [[86, 26, 'F'], [80, 50, 'F'], [56, 39, 'F']],
    us: [[94, 30, 'D'], [94, 50, 'D'], [66, 8, 'W'], [66, 70, 'W'], [87.6, 39, 'G']],
    puck: [94, 30],
    tape: [['p', 0, 650, 'm1', [103, 40]]],
    right: [['o0', 0, 380, [89.6, 23.4]], ['p', 100, 460, 'm1', [103, 40]], ['p', 600, 880, 'm3'], ['m3', 920, 1650, [30, 65], 'puck']],
    wrong: [['m0', 0, 420, [83.2, 31.4], 'puck'], ['o0', 60, 420, [76.6, 27]], ['p', 440, 540, 'o0'], ['m4', 400, 660, [87.6, 36.4]], ['goal', 680, 820, 41.2]]
  },
  {
    frame: 'They sit back in a 1-3-1 trap and wait for you at their blue line',
    question: 'How do you get through the neutral zone?',
    options: [
      { text: 'Chip it in behind them and send two men after it', isCorrect: true },
      { text: 'Carry it straight up the middle', isCorrect: false },
      { text: 'Make short passes through the middle until it opens', isCorrect: false }
    ],
    attack: true,
    opp: [[40, 39, 'F'], [52, 16, 'F'], [52, 39, 'D'], [52, 62, 'F'], [74, 39, 'D'], [88.4, 39, 'G']],
    us: [[26, 24, 'C'], [26, 54, 'W']],
    puck: [26, 24],
    tape: [['p', 0, 750, [82, 9], [54, 0]]],
    right: [['p', 80, 640, [86, 9], [54, -1]], ['m0', 100, 1200, [80, 14]], ['m1', 100, 1300, [72, 34]], ['o4', 300, 1200, [77, 24]], ['p', 1220, 1320, 'm0']],
    wrong: [['m0', 0, 420, [43, 34], 'puck'], ['o2', 100, 420, [50.6, 37]], ['p', 430, 530, 'o2'], ['o2', 580, 1400, [26, 42], 'puck'], ['m0', 580, 1300, [38, 30]]]
  },
  {
    frame: 'Their goalie drops into the butterfly early on every shot from distance',
    question: 'What do you tell your shooters?',
    options: [
      { text: 'Shoot high, over his pads', isCorrect: true },
      { text: 'Shoot low along the ice', isCorrect: false },
      { text: 'Carry it all the way to the crease before shooting', isCorrect: false }
    ],
    attack: true,
    opp: [[88, 39, 'G'], [72, 24, 'D'], [72, 50, 'D']],
    us: [[56, 20, 'W'], [60, 52, 'C']],
    puck: [56, 20],
    tape: [['p', 0, 600, [84.6, 35]]],
    right: [['o1', 0, 300, [69, 20]], ['goal', 260, 520, 37.2], ['o0', 260, 520, [88, 41]]],
    wrong: [['p', 260, 520, [83.8, 37.4]], ['p', 540, 1100, [96, 12]]]
  },
  {
    frame: 'Three-on-three overtime, and your forward has the puck at their blue line with nobody open',
    question: 'What does he do?',
    options: [
      { text: 'Curl back and regroup, keeping the puck', isCorrect: true },
      { text: 'Dump it in and go for a change', isCorrect: false },
      { text: 'Shoot from the blue line anyway', isCorrect: false }
    ],
    attack: true,
    opp: [[40, 30, 'F'], [52, 48, 'F'], [74, 39, 'D'], [88.4, 39, 'G']],
    us: [[34, 39, 'F'], [27, 60, 'F'], [27, 16, 'D']],
    puck: [34, 39],
    tape: [['m0', 0, 600, [27.4, 36], 'puck']],
    right: [['m0', 0, 500, [27, 36], 'puck'], ['p', 560, 880, 'm1'], ['m1', 940, 1600, [34, 66], 'puck'], ['m0', 700, 1500, [35, 50]]],
    wrong: [['p', 80, 600, [95, 64], [70, 72]], ['o2', 120, 900, [90, 60]], ['p', 900, 1000, 'o2'], ['o2', 1050, 1700, [80, 58], 'puck']]
  },
  {
    frame: 'Their defencemen pinch down the boards every time you try to clear the zone',
    question: 'What do your wingers do with the puck on the boards?',
    options: [
      { text: 'Chip it past the pinching defenceman and go', isCorrect: true },
      { text: 'Hold it on the wall and wait for help', isCorrect: false },
      { text: 'Ice it every time', isCorrect: false }
    ],
    opp: [[44, 14, 'D'], [56, 44, 'F'], [70, 30, 'F']],
    us: [[52, 8, 'W'], [64, 52, 'C'], [88.4, 39, 'G']],
    puck: [52, 8],
    tape: [['o0', 0, 500, [48.6, 14.4]], ['p', 300, 900, [27, 16], [40, 2]]],
    right: [['o0', 0, 340, [50, 15.6]], ['p', 160, 560, [33, 13], [42, 1]], ['m0', 220, 980, [37, 12]], ['p', 980, 1060, 'm0'], ['m0', 1100, 1600, [26, 20], 'puck']],
    wrong: [['o0', 0, 340, [50, 15.6]], ['p', 360, 460, 'o0'], ['p', 560, 860, 'o2'], ['m2', 860, 1120, [88.4, 36.6]], ['goal', 960, 1160, 41]]
  },
  {
    frame: 'A two-on-one comes at your last defenceman, and your goalie is set',
    question: 'What have you taught your defenceman to do?',
    options: [
      { text: 'Take away the pass and leave the shooter to the goalie', isCorrect: true },
      { text: 'Step up and hit the puck carrier', isCorrect: false },
      { text: 'Back in to the crease and drop to block', isCorrect: false }
    ],
    opp: [[58, 26, 'F'], [58, 54, 'F']],
    us: [[74, 39, 'D'], [88.4, 39, 'G']],
    puck: [58, 26],
    tape: [['p', 0, 700, 'o1', [66, 40]]],
    right: [['m0', 0, 520, [75, 45]], ['o0', 0, 560, [71, 25], 'puck'], ['o1', 0, 560, [70, 60]], ['m1', 420, 700, [87.6, 36.4]], ['p', 640, 800, [83.8, 34]], ['p', 820, 1500, [80, 8]]],
    wrong: [['m0', 0, 420, [69, 30]], ['o0', 0, 420, [61.6, 26.5], 'puck'], ['o1', 0, 640, [74, 55]], ['p', 340, 580, 'o1'], ['m1', 460, 680, [88, 40.6]], ['goal', 700, 860, 37]]
  },
  {
    frame: 'Their forwards sag into the slot and give your defencemen the blue line',
    question: 'How do you get pucks to the net?',
    options: [
      { text: 'Walk the line and get shots through to a screen in front', isCorrect: true },
      { text: 'Pass it across the point until a lane opens', isCorrect: false },
      { text: 'Send both defencemen down low', isCorrect: false }
    ],
    attack: true,
    opp: [[88.6, 39, 'G'], [78, 31, 'D'], [78, 47, 'D'], [68, 28, 'F'], [68, 50, 'F']],
    us: [[40, 18, 'D'], [40, 60, 'D'], [81, 39, 'F']],
    puck: [40, 18],
    tape: [['m0', 0, 500, [41, 30], 'puck'], ['p', 560, 1050, [84.4, 41.4]]],
    right: [['m0', 0, 500, [42, 31], 'puck'], ['p', 600, 900, [84, 40]], ['goal', 900, 1010, 41.4], ['o0', 700, 960, [88.6, 36.4]]],
    wrong: [['p', 60, 420, 'm1'], ['o4', 60, 520, [50, 57]], ['p', 560, 860, 'm0'], ['o3', 420, 860, [49, 24]], ['p', 900, 1000, 'o3'], ['o3', 1060, 1700, [26, 30], 'puck']]
  },
  {
    frame: 'Down a goal with two minutes left, and an icing gives you a faceoff in their zone',
    question: 'When does your goalie come out?',
    options: [
      { text: 'Now, so you have six skaters for the draw', isCorrect: true },
      { text: 'Not until there is under a minute left', isCorrect: false },
      { text: 'Only if you win the faceoff', isCorrect: false }
    ],
    attack: true,
    opp: [[88.2, 39, 'G'], [76, 18.8, 'C'], [83, 28, 'D'], [82, 52, 'D'], [68, 8, 'W']],
    us: [[67.5, 18.8, 'C'], [63, 27, 'W'], [42, 22, 'D'], [42, 56, 'D'], [16, 74, '6']],
    puck: [71.7, 18.8],
    tape: [],
    right: [['m4', 0, 760, [62, 46]], ['p', 250, 480, 'm1'], ['p', 560, 800, 'm3'], ['p', 880, 1120, 'm4'], ['o0', 1100, 1360, [88.2, 36.4]], ['goal', 1200, 1420, 41.2]],
    wrong: [['p', 250, 480, 'o1'], ['p', 580, 1300, [23, 40], [60, 8]], ['m2', 700, 1500, [30, 30]], ['m3', 700, 1500, [28, 50]]]
  },
  {
    frame: 'Their goalie comes out to play every dump-in behind his net',
    question: 'Where do you put the puck when you dump it in?',
    options: [
      { text: 'Hard around the boards to the far corner, away from him', isCorrect: true },
      { text: 'A soft chip straight at the net', isCorrect: false },
      { text: 'Into the corner on his side', isCorrect: false }
    ],
    attack: true,
    opp: [[88, 39, 'G'], [80, 28, 'D'], [80, 52, 'D']],
    us: [[36, 30, 'C'], [40, 12, 'W'], [40, 66, 'W']],
    puck: [36, 30],
    tape: [['p', 0, 800, [84, 70], [66, 78]]],
    right: [['p', 80, 640, [86, 69], [66, 79]], ['m2', 60, 960, [80, 65]], ['o0', 160, 900, [93.4, 50]], ['o2', 300, 1000, [78, 56]], ['m0', 200, 1300, [68, 42]], ['p', 940, 1040, 'm2']],
    wrong: [['p', 80, 600, [97, 28], [74, 2]], ['m1', 60, 1000, [70, 14]], ['o0', 60, 560, [94, 30.4]], ['p', 620, 700, 'o0'], ['p', 800, 1400, [24, 12], [60, 2]]]
  },
  {
    frame: 'Their weak-side defenceman keeps sneaking down to the back door in your zone',
    question: 'Who picks him up?',
    options: [
      { text: 'Your weak-side winger, who drops down with him', isCorrect: true },
      { text: 'Your centre, who leaves the slot to chase him', isCorrect: false },
      { text: 'Nobody, the goalie can see him coming', isCorrect: false }
    ],
    opp: [[76, 14, 'F'], [86, 22, 'F'], [66, 30, 'F'], [42, 62, 'D']],
    us: [[88.4, 39, 'G'], [79.6, 28, 'D'], [82, 46, 'D'], [70, 36, 'C'], [52, 56, 'W']],
    puck: [76, 14],
    tape: [['o3', 0, 1000, [82, 57], [62, 66]]],
    right: [['o3', 0, 900, [84, 58]], ['m4', 60, 900, [76.6, 54]], ['p', 640, 940, 'm4', [62, 30]], ['m4', 1000, 1700, [54, 66], 'puck']],
    wrong: [['o3', 0, 860, [82, 57]], ['m4', 0, 700, [56, 50]], ['p', 620, 920, 'o3', [64, 30]], ['m0', 860, 1100, [88.4, 41.4]], ['goal', 1000, 1160, 36.8]]
  },
  {
    frame: 'On the road, their coach has the last change and keeps his checkers out against your top line',
    question: 'How do you get your top line away from them?',
    options: [
      { text: 'Change them on the fly, once the puck is deep', isCorrect: true },
      { text: 'Only play them on the power play', isCorrect: false },
      { text: 'Start them after every icing', isCorrect: false }
    ],
    attack: true,
    opp: [[60, 30, 'F'], [60, 48, 'F'], [74, 39, 'D']],
    us: [[44, 30, 'F'], [44, 48, 'F'], [30, 70, 'F'], [40, 86, 'F'], [48, 86, 'F']],
    puck: [44, 30],
    tape: [['p', 0, 750, [86, 66], [70, 74]], ['m2', 400, 1000, [36, 61]]],
    right: [['p', 60, 640, [88, 66], [70, 74]], ['o2', 260, 1200, [84, 60]], ['m0', 300, 1300, [40, 86]], ['m1', 200, 1100, [48, 88]], ['m2', 300, 1300, [60, 56]], ['m3', 700, 1500, [48, 30]], ['m4', 600, 1500, [52, 44]]],
    wrong: [['o0', 0, 500, [53.4, 31]], ['o1', 0, 500, [52.6, 47]], ['p', 420, 530, 'o0'], ['o0', 580, 1400, [28, 32], 'puck'], ['m0', 580, 1400, [38, 24]]]
  },
  {
    frame: 'Killing a penalty, and you have a faceoff in your own end',
    question: 'If your centre wins the draw, where does the puck go?',
    options: [
      { text: 'Back to the defenceman in the corner, who clears it down the ice', isCorrect: true },
      { text: 'Forward to the point, to start a rush', isCorrect: false },
      { text: 'Your centre keeps it and holds it in the corner', isCorrect: false }
    ],
    opp: [[67.5, 59.2, 'C'], [62, 68, 'W'], [42, 26, 'D'], [42, 54, 'D'], [63, 49, 'F']],
    us: [[76, 59.2, 'C'], [83, 69, 'D'], [83, 47, 'D'], [88, 39, 'G']],
    puck: [71.7, 59.2],
    tape: [['p', 0, 600, 'm1', [76, 66]]],
    right: [['p', 150, 440, 'm1', [76, 66]], ['p', 580, 1250, [22, 74], [60, 80]], ['o3', 600, 1400, [32, 66]]],
    wrong: [['p', 150, 520, 'o3'], ['m3', 760, 1080, [88, 41.6]], ['goal', 700, 1160, 37.4]]
  },
  {
    frame: 'Your centre has lost every draw tonight to their best faceoff man',
    question: 'What is the adjustment?',
    options: [
      { text: 'Tie up his stick and have your winger come in for the loose puck', isCorrect: true },
      { text: 'Have your centre jump before the puck drops', isCorrect: false },
      { text: 'Line all three forwards up on the boards', isCorrect: false }
    ],
    attack: true,
    opp: [[76, 18.8, 'C'], [83, 28, 'D'], [68, 8, 'W'], [88, 39, 'G']],
    us: [[67.5, 18.8, 'C'], [63, 28, 'W'], [42, 22, 'D']],
    puck: [71.7, 18.8],
    tape: [['m1', 0, 600, [66.6, 26.6]]],
    right: [['m1', 0, 420, [66.6, 26.6]], ['p', 180, 400, [72.4, 23.6]], ['p', 440, 540, 'm1'], ['p', 620, 940, 'm2'], ['m2', 980, 1500, [45, 34], 'puck']],
    wrong: [['p', 150, 400, 'o1'], ['p', 520, 1200, [24, 8], [60, 0]]]
  },
  {
    frame: 'Their forward hangs back at the far blue line, waiting for a stretch pass whenever they win the puck',
    question: 'What does your defence do about him?',
    options: [
      { text: 'Keep one defenceman back, on the inside of him', isCorrect: true },
      { text: 'Send both defencemen in to win the puck back faster', isCorrect: false },
      { text: 'Leave him alone, he is out of the play', isCorrect: false }
    ],
    attack: true,
    opp: [[32, 14, 'F'], [76, 30, 'F'], [72, 50, 'D'], [88.4, 39, 'G']],
    us: [[84.6, 26, 'D'], [44, 22, 'D'], [80, 52, 'C']],
    puck: [76, 30],
    tape: [['p', 0, 800, 'o0', [54, 12]]],
    right: [['m1', 0, 460, [40.4, 16]], ['p', 160, 560, 'm1', [58, 14]], ['m1', 620, 1300, [48, 28], 'puck']],
    wrong: [['m1', 0, 520, [58, 32]], ['p', 160, 620, 'o0', [54, 12]], ['o0', 680, 1400, [16, 20], 'puck']]
  }
];
