// OFF THE ICE, during the season: family, friends, a dog and a first apartment.
// They're dealt with the rest of the events (runPostSeasonFlow).
//
// life is the stage of his private life a story needs (summer/privateLife), kid
// how old his child has to be, abroad is for a man playing outside his own
// country, and foreignTongue for one in a country with another language.
const safe = (label, subLabel, feedback, effect = {}) => ({ label, subLabel, isRisky: false, feedback, effect: { fanStatus: 0, ovr: 0, money: 0, ...effect } });

export const offIceDeck = [
  {
    title: 'A Call From Home',
    desc: "Your mother calls after the morning skate. Your dad is having heart surgery on Thursday, and she says it in the voice she uses when it's serious.\nYou have a game that night.",
    choices: [
      safe('Fly Home', 'The team can find another player for one night.', "You were there when he woke up, and the first thing he asked was who won. The coach told you to stay the weekend.", { rel: { coach: 5, teammates: 10 } }),
      safe('Play the Game', "He'd want you to, and he'd tell you so himself.", "You played with your phone in the trainer's pocket. It went well, he watched the third period from his bed, and he had some notes.", { fanStatus: 10, ovr: 1 })
    ]
  },
  {
    title: 'The First Apartment', maxAge: 22, proOnly: true,
    desc: "You're living on your own for the first time. You've had pasta with butter for eleven nights in a row, and you've just turned all your white shirts pink.\nThe team's nutritionist has seen your food diary and wants a word.",
    choices: [
      safe('Learn to Cook', 'Ask a teammate who knows how.', 'A veteran came over on Mondays and taught you six meals. You feel better in the third period, and your kitchen smells like garlic.', { ovr: 1, rel: { teammates: 10 } }),
      safe('Order In', "You're a hockey player. You're not a chef.", 'The delivery drivers know your number, and they all bring something to sign. Your third periods have been slow.', { fanStatus: 15, ovr: -1 })
    ]
  },
  {
    title: 'The Dog',
    desc: "A teammate's dog had seven puppies, and six have found a home. The last one fell asleep on your foot.\nYou're away from home half the winter.",
    choices: [
      safe('Take Him', 'The neighbours have already offered to help.', 'He ate your passport two days before a road trip. The fans love him, and he has his own calendar page now.', { fanStatus: 25 }),
      safe('Leave Him There', "It isn't fair on a dog, with your schedule.", 'Your teammate kept him. He still falls asleep on your foot every time you visit.', { rel: { teammates: 5 } })
    ]
  },
  {
    title: 'A Friend With an Idea', proOnly: true, minAge: 21,
    desc: 'You grew up two doors down from him, and you played on the same line until you were fourteen. Now he wants to borrow $40,000 to open a bar.\nHe has never run a bar.',
    choices: [
      { label: 'Lend Him the Money', subLabel: 'He drove you to practice for a whole winter.', isRisky: true, successChance: 0.45,
        successFeedback: 'The bar is full every night. He paid you back with something on top, and your sweater hangs over the taps.', successEffect: { fanStatus: 10, ovr: 0, money: 30000 },
        failFeedback: 'The bar closed in the spring. He crosses the street when he sees you, and you miss him more than the money.', failEffect: { fanStatus: 0, ovr: 0, money: -40000 } },
      safe('Say No, and Tell Him Why', "You'd rather keep the friend.", "He was angry for a month. Then he called to say you'd been right, and that he's found a job at a bar.", {})
    ]
  },
  {
    title: 'Christmas Away From Home', abroad: true, maxAge: 26,
    desc: "You have two days off over Christmas, and home is too far away for two days. Your family is on a video call, passing the phone around the table.\nA teammate's mother has heard about it, and she has set an extra place.",
    choices: [
      safe('Go to Dinner', "You've been told not to bring anything.", "There were fourteen people and one bathroom, and somebody's uncle wanted to talk about the power play. You were given leftovers for a week.", { rel: { teammates: 15 } }),
      safe('Stay on the Call', 'Eat your dinner with the phone against the salt.', 'You stayed on for five hours, and your grandmother fell asleep on camera. It helped.', { ovr: 1 })
    ]
  },
  {
    title: 'Learning the Language', foreignTongue: true,
    desc: "You've lived here for months, and you can order a coffee and swear at a referee. In the locker room everybody changes to English when you walk in.\nThe woman who runs the club's office has offered to teach you, twice a week.",
    choices: [
      safe('Take the Lessons', 'Tuesdays and Thursdays, after practice.', 'You did your first interview without a translator. You got one word badly wrong, and the whole country has seen it. They love you for it.', { fanStatus: 25, rel: { teammates: 12 } }),
      safe('Get By in English', 'Everybody here speaks it better than you do.', "It's easier. You still laugh a second after everybody else does.", { ovr: 1, rel: { teammates: -5 } })
    ]
  },
  {
    title: 'The Speeding Ticket', minAge: 18,
    desc: "You were late for the morning skate, and you were driving like it. The officer looks at your licence, then at you, then at your licence again.\nHe says his son has your poster.",
    choices: [
      safe('Take the Ticket', 'You were speeding.', 'You paid it, and you signed something for his son. He told his colleagues you were polite, and so did the paper.', { fanStatus: 10, money: -500, rel: { media: 5 } }),
      { label: 'Offer Him Two Tickets of Your Own', subLabel: 'Good ones, behind the bench.', isRisky: true, successChance: 0.4,
        successFeedback: 'He laughed, told you to slow down, and let you go. He turned the tickets down.', successEffect: { fanStatus: 0, ovr: 0 },
        failFeedback: "He didn't laugh. It was in the paper the next day, next to a photo of your car.", failEffect: { fanStatus: -25, ovr: 0, money: -2000, rel: { media: -10, coach: -5 } } }
    ]
  },
  {
    title: 'The House', proOnly: true, minAge: 24,
    desc: "You've rented since you got here. There's a house for sale by the river, with a room for your equipment and a garden you'd have to ask somebody about.\nHockey players who buy a house get traded. Everybody in the room says so.",
    choices: [
      safe('Buy It', 'Put down roots, whatever the room says.', 'The neighbours brought a pie. Everybody at the rink heard you were staying, and nobody has traded you yet.', { fanStatus: 20, money: -150000, rel: { teammates: 5 } }),
      safe('Keep Renting', "You've seen what happens.", 'You signed for another year. A teammate bought the house, and he was traded in February.', {})
    ]
  },
  {
    title: "Your Grandmother's Birthday",
    desc: "She's turning ninety, and all the family will be there. She has one of your sweaters framed over the television.\nIt's on a practice day. The coach doesn't give those away.",
    choices: [
      { label: 'Ask the Coach', subLabel: 'The worst he can say is no.', isRisky: true, successChance: 0.65,
        successFeedback: "He asked how old she was, and told you to get going. She introduced you to everybody in the room, twice.", successEffect: { fanStatus: 5, ovr: 0, rel: { coach: 5 } },
        failFeedback: 'He said no, and he remembered that you’d asked. You sang to her over the phone from the parking lot.', failEffect: { fanStatus: 0, ovr: 0, rel: { coach: -8 } } },
      safe('Send Flowers and a Signed Stick', 'She has nowhere to put it.', "She put it by the front door, for burglars. You didn't miss a drill.", { ovr: 1 })
    ]
  },
  {
    title: 'The Job Offer', life: ['together', 'engaged', 'married', 'parent'], proOnly: true,
    desc: "Your partner has been offered the job they've wanted for ten years. It's in a city you play in twice a season.\nThey haven't said yes, and they haven't said no.",
    choices: [
      safe('Tell Them to Take It', "You'll make it work. You've got the air miles.", "You see each other on days off, and you're both very good at packing. They're happy, and so are you, most of the time.", { ovr: -1, fanStatus: 0 }),
      safe('Ask Them to Stay', "You can't do this on your own.", "They stayed, and they found something here. You know what it cost, and you do the dishes now.", { ovr: 1 })
    ]
  },
  {
    title: 'Two in the Morning', life: ['parent'], kid: [0, 1],
    desc: "The baby has been awake since two, and so has everybody else. You have a morning skate at ten and a game at seven.\nYour partner has a job to go to as well.",
    choices: [
      safe('Take the Night Shift', "You'll nap this afternoon.", 'You walked up and down the hall until five, explaining the penalty kill. It worked. You played the game half asleep.', { ovr: -1, rel: { teammates: 8 } }),
      safe('Get Some Help at Night', 'Pay somebody who knows what they’re doing.', 'She has raised forty babies, and she fixed it in a week. Everybody sleeps now.', { ovr: 1, money: -30000 })
    ]
  },
  {
    title: 'Somebody in the Stands', life: ['parent'], kid: [4, 11],
    desc: "Your kid came to the game tonight, in a sweater with your number on it. You lost by four, and you were on the ice for three of them.\nIn the car you're asked why you didn't try to score.",
    choices: [
      safe('Tell the Truth', 'The other team was better.', 'There was a long silence from the back seat. Then you were told to try harder on Thursday. You did.', { ovr: 1 }),
      safe('Stop for Ice Cream', 'Some questions need ice cream.', "You were recognized in the line, still in your suit, with a cone in each hand. The photo made more people smile than the game did.", { fanStatus: 20 })
    ]
  }
];
