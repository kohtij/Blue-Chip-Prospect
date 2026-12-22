# A simulated hockey world: staged plan

21 December 2026. For Antonio to approve before any of it is built.

## What it is

Every player in every league is a real person in the save. He has a name, a club, a rating that grows and fades, seasons that are played, and a career that ends. Today only you and your draft class of 28 work this way. Everyone else is made up on the spot and forgotten:

- **Club rooms** (`makeRoom`, `advanceRoom` in `utils/roster.js`) exist only for clubs you've played for. The players age each summer but never play.
- **The rest of the draft** (`roomProspect` in `utils/peers.js`) is about 200 prospects drawn on draft night from a seed and ranked between your classmates. They have no seasons and vanish after the draft.
- **Opponents** are a club strength in `utils/leagueState.js`, with no players behind it. 26 files read the club lists (`getOpponentPool`).
- **The coaching career** draws its own players for the roster and the draft intake (`src/coach/roster.js`, `src/coach/draft.js`).

The world replaces all of these with one set of people.

## Measured, 20 December

| | Today | Whole world |
|---|---|---|
| Leagues, clubs | 44, 776 | same |
| Simulated players | 29 (you and your class) | about 19,400 (25 a roster) |
| A summer of seasons | under 1 ms | about 0.1 s in the cloud, guessed 0.3 to 0.5 s on a phone |
| Save size | 0.4 to 0.8 MB | about 16 MB if saved the way your class is today, about 3 MB compact |
| Writing the save | every click | at 16 MB about 0.1 s every click in the cloud, slower on a phone |

The browser gives a site about 5 MB for this kind of save. So the world can't go into today's save. Simulation speed isn't a problem. Storage and the work of building the systems are.

## Ground rules for every stage

- **The world gets its own store.** It goes in IndexedDB, the browser's database, which has room for it. It's written once a summer and when the game opens, never on every click. The career save stays as it is, plus a pointer to its world.
- **Each player is a compact record** of about 150 bytes: id, name, nationality, position, birth year, rating, peak and peak age, club and league, contract, this season's line and career totals. That makes the full world about 3 MB.
- **The summer runs in the background**, behind the screen that's already there (the recap, or the start of the offseason), so nobody waits on it.
- **Old careers keep working.** A save from before a stage builds its world at its next summer.
- **Balance is checked against today.** League scoring, rating spreads and how far a draft pick gets must match today's numbers within a few per cent, checked with balance runs before each stage ships.
- **Every stage is its own minor version** (3.5, 3.6 and so on), as Antonio decided on 21 December. None of it is 4.0.

## The stages

### Stage 1: the store, and every draft prospect (3.5)

- The world store, the compact record, the save pointer and a summer runner, all built first and shipped invisible.
- Every draft-eligible player from 16 to 18 in every league, about 1,500 a year group, gets real junior seasons. They replace `roomProspect`. Your class is part of this pool now rather than a separate list.
- **What you'll see:** the scouting lists get points and games back, for everyone. Draft night drafts real people, and the ones who go undrafted stay in the world.
- **Checks:** projected picks still land within two picks of the median of real draft nights, a summer runs under 1 s on Antonio's phone, and the world store is under 1 MB at this stage.

### Stage 2: careers after the draft (3.6)

- Drafted and undrafted players carry on into the AHL, the NHL, college and Europe, and they retire.
- The rooms of the clubs you play for are made of these people instead of `makeRoom`. Teammates you knew at 17 can show up again at 25.
- **What you'll see:** a player picked behind you turning up as a teammate, a rival or the guy who took your spot.
- **Checks:** NHL and AHL room ratings match today's `drawToday` spread, and careers last as long as they do now.

### Stage 3: every roster in every league (3.7)

- All 776 clubs filled from the world every summer: the draft, signings, trades, promotions between leagues, imports, retirements, and a new intake of 16-year-olds.
- Opponents become rosters. A club's strength becomes the strength of the players it actually has.
- League leaders and award winners come from the world.
- **What you'll see:** the whole hockey world stays connected year after year, as the realism rule asks.
- **Checks:** league scoring and standings spreads match today, the store is under 4 MB after 20 seasons, and a summer runs under 1 s on a phone.

### Stage 4: coaching on the same world (3.8)

- The coaching career's roster, call-ups and draft intake read the world instead of drawing their own.
- **Checks:** the coaching balance runs (`check:coach` and the engine tests) stay within today's numbers.

## Risks

- **Safari can clear a site's storage after seven days of not visiting**, unless the game is added to the home screen. That already applies to today's save. Ask the browser to keep the storage (`navigator.storage.persist()`) in stage 1, and tell the player once if it refuses.
- **Phone speed is guessed, not measured.** Stage 1 ships with a hidden timing readout so Antonio can measure on his own phone before stage 3.
- **Balance drift.** Real rosters will produce different numbers from the made-up ones. Each stage's balance runs are the safety net.
- **Size of the work.** Stage 3 is the biggest change the game has had. It touches the 26 files that read club lists.

## Decisions for Antonio

1. Approve the four stages and their order, or change them.
2. Names stay made up, as today, from the same name lists. No real players.
3. Whether a future save export (a file you can download) should come with stage 1, since a bigger save is a bigger thing to lose.
