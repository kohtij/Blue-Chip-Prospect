# Blue Chip Prospect 2: Coaching Career design

Draft for approval, 5 December 2026. The base is `Coaching Career Roadmap Blue Chip Prospect 2.md`. This records what changed since, and where the two differ, this one wins.

**Decided** means Antonio said it. **Proposed** means Claude suggested it and it's open to correction.

## Intent

A retired player carries on as a coach, with the same character, the same world and the same kind of choices. It stays a story game built on risky calls and luck.

## Goals and limits

- Goal: it plays as well as the player career before it launches.
- Goal: it feels close to the player career.
- Goal: each season brings different events and choices from the ones before.
- Not now: free agency and team money. Kept as an idea for later.
- Never: line editors, trade menus, salary caps, scouting lists, a GM's office.
- Failure looks like: a management game, the same season on repeat, or any change a live player can see before launch.

## Constraints

- One codebase, no git branches. Claude never commits or pushes.
- Coaching has been in the live game since 7 December 2026, as version 2.0. `npm run dev:coach:quick` opens the dev game straight into a coaching career.
- Coaching code lives in `src/coach/`.
- A season takes no longer to play than a player's.
- The five rules in the roadmap still apply.
- Player-facing text goes through the Humanizer skill.
- The existing UI rules apply (contractions, no pills, compact buttons, text wraps, red means bad, Title Case section titles, nothing jumps).

## Approaches

| Approach | Trade-off |
|---|---|
| **A. Self-contained coach mode (chosen)** | Few touches to player files. Some screens need a coach version. |
| B. Coach screens mixed into the app | More direct reuse, more risk to version 1. |
| C. A separate copy of the game | Independent, but every world and bug fix is done twice. |

## Decided

- Coaching moves the club a few places either way from what the roster suggests. A good coach can drag a weak team into the race, and a poor one can waste a strong team.
- Three things drive it: his calls, the dressing room and his Coach OVR.
- Coach OVR is the big number on the card, as OVR is for a player. It improves over the career, much more gently than a player's, with a much lower ceiling.
- At least three to five coach archetypes to choose from.
- Many more than three systems.

## Proposed

### Numbers

Coach OVR is the average of five attributes, each from 0 to 85 (Antonio's call): Tactics (TAC), Motivation (MOT), Development (DEV), Game Management (GAME) and Scouting (SCO). Every archetype starts at an average of 50, with its own lean, and none decline with age.

| Attribute | What it does |
|---|---|
| Tactics | How much his system adds to the team |
| Motivation | How fast the room's trust falls after a bad call |
| Development | Young rosters, under 26.5 on average, play up |
| Game Management | Better odds in game moments |
| Scouting | Combine prospects closer to their real ceiling |

Reputation is separate, on the same 0 to 1000 scale as Fan Status and shown in its place. It starts at 20 plus a tenth of the playing career's Fan Status.

### The card

```
COACH  54
TEAM 71    Forwards 74   Defence 68   Goaltending 70

Dressing Room   ▓▓▓▓▓▓░░░░
Owner           ▓▓▓▓▓░░░░░
Press & Fans    ▓▓▓▓░░░░░░

Reputation 120        Bank $14.2M
```

Team rating comes from the players' own ratings, unit by unit (Antonio's call), and his calls and the players' views of him move it during a season.

### Taking the bench

The button shows when the player retires at 25 or older. The playing career goes into the Hall of Records at that moment.

### Archetypes, picked once

| Archetype | Strength | Catch |
|---|---|---|
| Tactician | His system does more | The room is slow to buy in |
| Players' Coach | The room starts higher and falls slower | His system does less |
| Taskmaster | A jump in his first two seasons at a club | The room wears down after that |
| Developer | Young rosters play up, and his OVR grows a little faster | Veteran rosters respond less |
| Bench Boss | Better odds in game moments and playoffs | Little help in the regular season |

### Preseason

One screen with four rows of three cards. A pick is saved as it's made and can be changed, and nothing applies until he starts the season.

1. **Expectation.** The owner names a target finish, never last place. Accept it, promise more (the GM adds help, and each place short costs twice as much) or ask for patience (an easier target, less goodwill, and never last place either). An option that wouldn't change the target isn't offered.
2. **Perk.** Pick one of three drawn for the season. Some help this team, some raise an attribute.
3. **Summer Camp.** Pick one of three camps, drawn Common, Rare or Epic like the player career's preseason cards. A camp raises attributes by 2, 3 or 4 in all.
4. **System.** Pick one of three dealt from a pool.

Working pool of systems:

| System | Leans | Cost or risk |
|---|---|---|
| Neutral Zone Trap | Defence, goaltending, steady | Fewer goals |
| Aggressive Forecheck | Forwards | Defence exposed |
| Run and Gun | Forwards, big swings | Goaltending exposed |
| Puck Possession | Forwards and defence | Slow start while they learn it |
| Counterattack | Road games | Quieter at home |
| Heavy Hockey | Home games and playoffs | Weak on the road |
| Activate the Defence | Scoring from the back | Odd-man rushes against |
| Collapse and Block | Goaltending | Little offence |
| Roll Four Lines | Dressing room | Stars score less |
| Ride the Stars | Forwards | The room grumbles |

### The season

Events, then results, then playoffs with game moments, then the review against the expectation set in preseason.

Game moments are the roadmap's five (pull the goalie, timeout after an icing, coach's challenge, overtime, shootout) plus a score call: protect the lead or push for another.

### Variety

- Events depend on the roster, the standings, the dressing room and the league.
- Some run as stories over several seasons.
- An event doesn't come back for at least three seasons.

### How it connects

- The coach record sits on the player as `player.coach`, so the existing save carries it. No save version change.
- A coach year calls the same world functions the player's season and summer call: every league's season, front offices, promotion and relegation, rooms and coaches. A world feature added to version 1 later has to be added there too.
- The event screen is fed coach events. The playoffs build on the press box view.

## Stages

Each one is playable in the dev game before the next starts.

| Stage | What you can play | Status |
|---|---|---|
| 1. Plumbing | Retire, take the bench, see the coach record, reload and continue | Done |
| 2. One job, one season | Archetype, coach card, preseason, events, results, coaching checker | Done |
| 3. Review and ladder | Verdicts, firings, job offers up to the NHL | Done |
| 4. Game moments | Bench calls in rivalry nights and playoffs | Done |
| 5. Dressing room | A full roster, players' views of the coach, stories | Done |
| 6. Legacy | Coaching awards and records, a retirement screen with both careers | Done |
| 7. Balance and launch | Full careers through the checker, then the switch comes off | Done, launched 7 December 2026 |

## Status, 5 December 2026

### What's built

- The coach card uses the player card's own pieces: Coach OVR, the team's three ratings, the season's record, system, perk and form, contract and bank, Reputation on a five-rung ladder (each rung opens new leagues), and the three bars. The dressing room and the coaching record are one tap away.
- A coaching year runs archetype (once), job offers, the combine at a club that drafts, a one-screen preseason, three stretches with one or two calls each, playoffs and a review.
- Each job offer comes with one upside or catch. Market size belongs to the club, never to the draw.
- The roster is twenty men from the game's own rooms: four lines, three pairs and two goalies. They age and leave over the summers, the club signs or loses players to stay about as strong as the world says it is, and events name them. The card lists them by position.
- Forwards, Defence and Goaltending come from the men who play there, weighted by line. The lineup follows the ratings; nobody picks it.
- Each player has a view of the coach. Men low in the lineup want more ice time, scorers stuck in a defensive system want to be let loose, and some want new linemates or just don't like him. A player who sours plays below his rating, says so on the card, and gets a call to air it: give him what he wants, refuse, or ask the GM to move him. One who gives up asks out in the summer, and may score against you later.
- 60 events. The second call in a stretch goes to the unhappiest player first, then to a story that's due, otherwise it's a fresh event half the time. The stretch run's event reads the table. Some events belong to junior and college, the NHL, the AHL or Europe. Seventeen stories pick up a season later; with players choosing freely, about one comes back each season.
- Summer intake: each summer the GM wants the coach's word on one pick, not every pick (Antonio's call).
  - **Which decision:** a CHL club asks about its own draft about two summers in three and the CHL Import Draft otherwise (never with three imports already). A USHL club asks about Phase II, the roster for now, 60% of the time and Phase I otherwise. NHL clubs get the NHL Draft, the NTDP gets USA Hockey's evaluation camp, and a European pro club gets Call-Up Day from its own academy.
  - **Which round:** round 1 is 25%, round 2 20%, round 3 15%, rounds 4 to 6 25% and later rounds 15%. The Import Draft's three rounds are 50/30/20. Later picks bring weaker kids, and a lottery only reshapes round one (OHL and QMJHL for first overall; WHL for the round, at most 2 places).
  - **Each draft as it really runs (2026 dates and rounds):** USHL Phase I on May 4 (16-year-olds, 15 rounds) and Phase II on May 5 (17 to 20). WHL on May 6 to 7 (U15, 15 rounds). QMJHL on June 5 to 6 (turning 16, 12 rounds). OHL on June 12 to 13 (U16, 15 rounds). The NHL in late June, and the Import Draft just after. The OHL's U18 selection isn't the coach's business and isn't in the game.
  - **Feeders:** each kid comes from feeders that match his country, so an American at a CHL draft plays US hockey, not GTHL.
  - **When picks join:** a CHL pick plays a bridge season as an affiliate unless he's ready at 16 (the OHL allows four 16-year-olds), and a WHL pick always waits. Phase I picks wait a year or two, Phase II picks and imports play now, and NHL picks wait two years.
  - **Tenders:** only when the coach's pick is in round one. Before Phase I a tender costs the first two picks, and before Phase II it replaces the first. A kid who wants to come signs more often.
  - **Rights and willingness:**
    - *Dual rights:* the drafts' order decides who already holds a kid's rights. About half the Americans at a June OHL or QMJHL draft were taken by a USHL club in May, and that club shows on his card. Some Phase I kids were taken by a WHL club the year before, or come from OHL country, where the OHL can still take them in June. Some Phase II players still belong to a CHL club.
    - *Willingness:* the card says whether he wants to come, might come or would rather not, with a reason. For an import that reason is his role at home, his age and his family. A kid who'd rather not refuses about half the time and one who might about one time in five, and the club keeps his rights. An import's European club can also refuse the IIHF transfer.
  - **Cards:** every kid shows his size, last season's line and the scouts' grades, and the result comes in under the cards. A kid picked in the first summer at a new club joins its first roster.
- North American rosters, in both careers, are drawn from each league's own nationality mix: major junior is mostly Canadian with a few Americans and imports, the USHL mostly American, and college and the pro leagues a blend. Before, they were drawn from one list that was only about a third Canadian.
- The five attributes sit in a strip on the card, above the team. They grow from the summer camp, every minigame won (+1 to the attribute that game tests), hitting the owner's target (+1 TAC, MOT and DEV), a deep run or a title (up to +2 GAME and +2 TAC), a Developer with a young roster (+3 DEV) and the Summer Coaching Clinic perk. The review lists each season's gains.
- Perks and flaws all read as a number and a unit, such as +8 TAC, +30% PAY or -10 PRESS, and a test holds every label to that rule. The archetype screen lists them one per line; screens that choose a team keep the player career's perk and flaw chips.
- Four minigames, on the player career's ice and frame: the Film Room with a coach's clips, the Coach's Challenge (scrub the replay, then challenge or let it stand), the Timeout (pick the play that beats their coverage) and Change on the Fly (send the line out once the puck is deep). The Film Room opens every season, and the first playoff round is scouted with the whiteboard as The Game Plan (a win adds +1 SCO). Six in ten game moments are one of the other three, and the playoff one is never the same game as that season's, so all four come up regularly. A playoff one decides game one of its series. A Bench Boss and the bench perks make them a little easier.
- The screens borrow from the player career: skater preseason cards for the archetype and preseason, free agency cards for job offers, extensions and the combine, the event screen for calls (each option's gains and costs as green and red cells, a gamble showing both ways, and the outcome in the same panel), the season recap for the review, the international group table for standings, and the player playoffs' matchup header, series strip and trophy panel.
- Game moments: the roadmap's five, protect or push, rivalry nights against the club's real rival, and a call before a deciding game. Leagues with a play-in round give the top seeds a bye.
- Hitting the owner's target is worth +6 trust on its own (+3 without playoffs), on top of +3 per place beaten. Owners expect more after a big season and from a highly rated coach, forget goodwill over the summer, react at the deadline, can fire mid-season, listen to the press, and lose patience after three springs without playoffs. NHL owners are the toughest.
- The whole world moves each year as it does in the player career: every league's season, front offices, promotion and relegation, and the player's old draft class. The review shows what changed at his club and around the league.
- Legacy: coach of the year under its real name in six leagues, cups by their real names, first-place trophies, personal records, NHL totals against Scotty Bowman's, a coaching tier, a full send-off screen, and a coaching line on the Hall of Records entry.

### Calls made along the way

- Coach screens are built in `src/coach/` rather than feeding the existing event and playoff screens. The coach's choices, cards and series didn't fit those screens without changing them for the player career.
- Gripes come through calls, never a line editor, and the combine offers three kids, never a list, to keep to the Never list.
- A club that goes up or down a league takes the coach with it.
- Team ratings are relative to each league, so a top ECHL club can rate higher than a mid NHL one (Antonio's call).
- Deciding-game calls have equal odds. The choice there is about the story; the coach's rating and perks still tilt the game.

### Balance, from 600 simulated 25-season careers

Rerun with the full roster, players' views and gripe calls:

- About 86 to 88% of ambitious coaches reach the NHL, at a median of season 16.
- Firings run from about 3 to 5% a season below the NHL to about 10% in the NHL.
- With attributes, Coach OVR is about 63 to 64 after ten seasons for a coach who wins about half his minigames.
- About 1.7 players a season have a gripe that gets a call, and about one in seventeen seasons ends with a player asking out.
- The Hall of Famer line is 2,900 points. About 13% of full 25-season careers end as Hall of Famers and 2 to 3% as Coaching Legends.
- Three browser playthroughs of five seasons each, with random choices, ran without errors and played all four minigames.
- A test checks that no call in any event is better than its alternative on every count, risk included.

### Still open

- Effect sizes of perks and systems are untuned beyond the checks above.
- Fixes as players find things. `npm run check:live` builds the live game and fails if the coaching career is missing from it or the `?coach` test shortcut got in.
