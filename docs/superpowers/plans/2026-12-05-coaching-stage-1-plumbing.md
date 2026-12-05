# Coaching Stage 1 (Plumbing) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** In the dev game, a retired player can get behind the bench, see his coach record, reload and continue. The live game is unchanged.

**Architecture:** A Vite mode turns coaching on. The coach record lives on `player.coach`, so the existing save carries it. `src/coach/` holds the code, and App gets one new screen, `coach`.

**Tech Stack:** React 19, Vite 8, `node:test`, playwright-core (already installed).

**Spec:** `docs/superpowers/specs/2026-12-05-coaching-career-design.md`

## Global Constraints

- Re-read every file from `C:\Users\kohtij\Documents\Hockey\hockey-career` before editing it. The version 1 chat edits the same folder.
- Never commit or push, and no branches. Suggest one short commit message at the end.
- Keep each file's line endings. `App.jsx`, `RetirementScreen.jsx`, `version.js` and `package.json` are LF.
- No new dependencies. No save version change.
- With the switch off, nothing a player sees changes, and the footer shows `VERSION`.
- The dev game's footer shows `2.1`.
- Player-facing text: Humanizer skill, contractions, no pills.

## Review Focus

1. Switch off: no bench button, footer on 1.x, no coaching text in the build (Task 4, Task 5).
2. Reload on the coach screen, then Continue: same screen, same record (Task 4).
3. The playing career is filed in the Hall of Records exactly once (Task 4).
4. Retiring at 16 (Retire Now has no age limit): no bench button (Task 2, Task 4).
5. A save with no `coach` field, or a player with no Fan Status, loads and works (Task 2, `npm run check` in Task 5).

---

### Task 1: The switch and the version

**Files:**
- Create: `src/coach/flag.js`
- Modify: `package.json` (scripts), `src/version.js`, `src/App.jsx` (the `VERSION` import and the footer span)

**Interfaces:**
- Produces: `export const COACH: boolean` in `src/coach/flag.js`, `export const COACH_VERSION = '2.1'` in `src/version.js`

- [ ] **Step 1:** `flag.js`: `export const COACH = import.meta.env.MODE === 'coach';`
- [ ] **Step 2:** Add the script `"dev:coach": "vite --mode coach --port 5174 --strictPort"`. Its own port gives it its own browser storage, so a coaching save can't reach the normal dev game.
- [ ] **Step 3:** Add `COACH_VERSION` and show `v{COACH ? COACH_VERSION : VERSION}` in the footer.
- [ ] **Step 4:** Run `npm run lint && npm run build`. Expected: both pass.

### Task 2: The coach record

**Files:**
- Create: `src/coach/record.js` (no imports, so Node can load it), `src/coach/record.test.js`
- Modify: `package.json` (scripts)

**Interfaces:**
- Produces: `canCoach(player) => boolean`
- Produces: `makeCoachRecord({ fanStatus, year }) => { ovr, reputation, since, seasons, archetype, job, history }`

- [ ] **Step 1:** Write the failing test and add `"test:coach": "node --test \"src/coach/*.test.js\""`.

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { canCoach, makeCoachRecord } from './record.js';

test('a new coach record', () => {
  assert.deepEqual(makeCoachRecord({ fanStatus: 0, year: 2040 }),
    { ovr: 50, reputation: 20, since: 2040, seasons: 0, archetype: null, job: null, history: [] });
});
test('fan status gives a small head start', () => {
  assert.equal(makeCoachRecord({ fanStatus: 1000, year: 2040 }).reputation, 120);
  assert.equal(makeCoachRecord({ year: 2040 }).reputation, 20);
});
test('the bench opens at 25', () => {
  assert.equal(canCoach({ age: 24 }), false);
  assert.equal(canCoach({ age: 25 }), true);
  assert.equal(canCoach(null), false);
});
```

- [ ] **Step 2:** Run `npm run test:coach`. Expected: FAIL, cannot find `record.js`.
- [ ] **Step 3:** Implement both functions. Reputation is `20 + Math.round((fanStatus || 0) / 10)`.
- [ ] **Step 4:** Run `npm run test:coach`. Expected: 3 pass.

### Task 3: The coach screen

**Files:**
- Create: `src/coach/CoachApp.jsx`
- Modify: `src/App.jsx`

**Interfaces:**
- Consumes: `COACH`, `player.coach`, `handleNewGame` and `player` from `useAppContext()`
- Produces: `screen === 'coach'` renders `CoachApp` (default export)

- [ ] **Step 1:** `CoachApp.jsx`, a holding screen in a `game-panel`: heading "Behind The Bench", the coach's name, Coach OVR (large), Reputation, and a `btn-secondary` "Start a new career" calling `handleNewGame`. A missing `player.coach` renders only the button.
- [ ] **Step 2:** In `App.jsx`, declare `const CoachApp = COACH ? lazyScreen(() => import('./coach/CoachApp')) : null;` beside the other screens, and render it with `{COACH && screen === 'coach' && <CoachApp />}`.
- [ ] **Step 3:** Replace the three `screen !== 'creation' && screen !== 'retirement'` conditions with one `const showPlayerCard = !['creation', 'retirement', 'coach'].includes(screen);`.
- [ ] **Step 4:** Make the error boundary recover to `coach` when `screen === 'coach'`, and to `preseason` otherwise.
- [ ] **Step 5:** Run `npm run lint && npm run build`. Expected: both pass.

### Task 4: Get behind the bench

**Files:**
- Create: `scripts/check-coach.mjs`
- Modify: `src/screens/RetirementScreen.jsx` (`finish`, and the button block at the end), `package.json` (scripts)

**Interfaces:**
- Consumes: `COACH`, `canCoach`, `makeCoachRecord`, `seasonYear` from `../utils/season`, `setPlayer` and `setScreen` from `useAppContext()`
- Produces: `npm run check:coach`

- [ ] **Step 1:** Write `check-coach.mjs` and add `"check:coach": "node scripts/check-coach.mjs"`. Start Vite with `createServer({ root, mode })` and open the browser the way `check.mjs` does (including `BCP_BROWSER`). Drive the game through `window.__bcp`: `handleStart()`, then `setPlayer(p => ({ ...p, age }))`, then `setScreen('retirement')`. Assert:

```js
// mode 'coach', age 20
assert.equal(await bench.count(), 0);
// mode 'coach', age 30
await bench.click();
assert.equal(await state('screen'), 'coach');
assert.equal((await state('player')).coach.ovr, 50);
assert.equal(await filedCareers(), 1);   // localStorage 'hockey_career_history'
// wait 600ms for the save, reload, __bcp.continueCareer()
assert.equal(await state('screen'), 'coach');
assert.equal((await state('player')).coach.ovr, 50);
assert.equal(await filedCareers(), 1);
// mode 'development', age 30
assert.equal(await bench.count(), 0);
// the footer reads v2.1 in coach mode and v1.x in development
assert.match(await page.locator('footer').innerText(), footerVersion);  // /v2\.1/ or /v1\./
// no page errors in any run
assert.deepEqual(pageErrors, []);
```

`bench` is `page.getByRole('button', { name: /get behind the bench/i })`.

- [ ] **Step 2:** Run `npm run check:coach`. Expected: FAIL, the button isn't there at age 30.
- [ ] **Step 3:** In `RetirementScreen.jsx`, split `finish` into `fileCareer()` (the existing `saveCareer` call) and `finish()` (`fileCareer(); handleNewGame();`).
- [ ] **Step 4:** Add `takeTheBench()`: `fileCareer()`, set `player.coach = makeCoachRecord({ fanStatus: p.fanStatus, year: seasonYear(p) })`, then `setScreen('coach')`.
- [ ] **Step 5:** Under "Start a new career", show a "Get behind the bench" button when `COACH && canCoach(player)`.
- [ ] **Step 6:** Run `npm run check:coach`. Expected: PASS.

### Task 5: Verify and hand over

- [ ] **Step 1:** Run `npm run lint`, `npm run build`, `npm run test:coach`, `npm run check:coach`. Expected: all pass.
- [ ] **Step 2:** Search `dist/` for "get behind the bench" and "Behind The Bench", ignoring case. Expected: no match. If there is one, use `import.meta.env.MODE === 'coach'` directly at those two places and rebuild.
- [ ] **Step 3:** Run `npm run check` with nothing else running. Expected: 20 careers, no problems.
- [ ] **Step 4:** Run the ponytail-review skill on the diff.
- [ ] **Step 5:** Compare the folder's files with the copies you started from, then write the changes into it.
- [ ] **Step 6:** Tell Antonio to try `npm run dev:coach` and suggest: `Coaching stage 1: dev switch, coach record and the bench button.`
