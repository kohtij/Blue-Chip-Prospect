# Blue Chip Prospect

A hockey career simulator you play in the browser. You start at 16 in junior hockey and decide everything from there: the draft, the contracts, the trades, and when to stop. Then you can go behind the bench and do it again as a coach.

It's free, there's no account to make, and a career takes about half an hour.

**[Play it at blue-chip-prospect.com](https://blue-chip-prospect.com)**

![The first screen, where you pick a name, position, number, country and junior league](screenshots/create.webp)

## The Game

<table>
  <tr>
    <td width="50%"><img src="screenshots/draft.webp" alt="Draft night, first overall to Ottawa"><br><b>Get drafted.</b> Seven rounds and 224 picks, with a lottery and general managers who each have their own taste.</td>
    <td width="50%"><img src="screenshots/minigame.webp" alt="The shootout minigame, with a goalie in the net"><br><b>Play the moments.</b> Shootouts, faceoffs, one-timers, shot blocks and more, with their own set for goalies.</td>
  </tr>
  <tr>
    <td><img src="screenshots/playoffs.webp" alt="A first round series with the full bracket underneath"><br><b>Win in the spring.</b> Every league plays its real playoff format, and junior champions go to the Memorial Cup.</td>
    <td><img src="screenshots/intl.webp" alt="A World Championship group game, with nine plays to pick from"><br><b>Play for your country.</b> World Juniors, World Championships and the Olympics, with promotion and relegation.</td>
  </tr>
  <tr>
    <td><img src="screenshots/coach.webp" alt="A coach deciding whether to call a timeout in a playoff game"><br><b>Coach.</b> Pick a system, make the calls, and answer to an owner who sets a target every season.</td>
    <td><img src="screenshots/champions.webp" alt="The Stanley Cup champions screen"><br><b>Lift something.</b> Trophies and awards go by their real names, wherever I could find them.</td>
  </tr>
</table>

It plays the same on a phone.

<p>
  <img src="screenshots/phone-draft.webp" width="32%" alt="The draft on a phone">
  <img src="screenshots/phone-playoffs.webp" width="32%" alt="A playoff series on a phone">
  <img src="screenshots/phone-coach.webp" width="32%" alt="A coaching decision on a phone">
</p>

## What's in It

**As a player**

- Skaters and goalies from 24 countries, starting in junior hockey in North America or Europe
- 44 leagues and 776 clubs, each with a full roster of players who have careers of their own
- A combine, a scouting list and a draft class you're measured against for as long as you play
- Entry-level deals, free agency, offer sheets, arbitration, no-trade clauses and buyouts
- Camp battles, call-ups, injuries, press conferences, rivals and trouble in the dressing room
- Numbers you can't wear, because the club has them in the rafters
- Real records to chase, awards, achievements and a Hall of Fame case

**As a coach**

- Retire as a player at 25 or older and carry on, or start as a coach at 30
- Jobs from junior hockey and the ECHL up to the NHL and Europe's top leagues
- Junior drafts, USHL tenders and the CHL Import Draft by each league's own rules

## Running It Yourself

You need [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the site into `dist` |
| `npm run lint` | Checks the code |
| `npm run test:coach` | Runs the tests for both careers |
| `npm run check` | Plays whole careers in a browser and looks for errors |
| `npm run check:coach` | Does the same for coaching careers |
| `npm run images` | Downloads any logo, flag or crest that's missing |

It's built with React, Vite and Tailwind CSS. Careers are saved in the browser, so there's no server to set up.

## Who Made It

Antonio Ferreira. Found a bug or have an idea? Write to [@ferreirahockey](https://x.com/ferreirahockey) on X or ferreirahockey@gmail.com.

Blue Chip Prospect is an independent fan project. It isn't endorsed by or connected with the NHL, the NHLPA, the IIHF, the CHL, the NCAA, or any league, club or federation in it. Team names, logos and trademarks belong to their owners.
