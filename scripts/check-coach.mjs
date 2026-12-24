// COACH CHECKER
//
// Runs the game in a hidden browser and checks the way into coaching: who is offered the bench, that the playing
// career is filed once, and that a reload picks the coach back up.
//
//   npm run check:coach

import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { EVENTS } from '../src/coach/data.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

async function openBrowser() {
  if (process.env.BCP_BROWSER) return chromium.launch({ executablePath: process.env.BCP_BROWSER });
  for (const channel of ['msedge', 'chrome', undefined]) {
    try { return await chromium.launch(channel ? { channel } : {}); } catch { /* try the next one */ }
  }
  throw new Error('No browser found. The checker needs Microsoft Edge or Google Chrome installed.');
}

const problems = [];
// How big a job is, for the checker's ambitious coach.
const RANK = { ECHL: 1, USHL: 1, SPHL: 1, ICEHL: 1, OHL: 2, WHL: 2, QMJHL: 2, DEL: 2, SWISS: 2, AHL: 3, SHL: 3, LIIGA: 3, NCAA: 3, NHL: 4 };
const expect = (ok, what) => { console.log(`  ${ok ? '✔' : '✖'} ${what}`); if (!ok) problems.push(what); };
const browser = await openBrowser();

const bench = page => page.getByRole('button', { name: /get behind the bench/i });
const filed = page => page.evaluate(() => JSON.parse(localStorage.getItem('hockey_career_history') || '[]').length);
const state = page => page.evaluate(() => ({ screen: window.__bcp.screen, ovr: window.__bcp.player.coach?.ovr }));

// Plays one of the coach's minigames to the end.
async function playMinigame(page, kind) {
  const inGame = () => page.locator('[data-minigame]').count();
  for (let i = 0; i < 80 && await inGame(); i++) {
    if (kind === 'film') {
      const leave = page.getByRole('button', { name: /back to the bench/i });
      if (await leave.count()) { await leave.click(); break; }
      const opt = page.locator('[data-minigame] button:not([disabled])').first();
      if (await opt.count()) await opt.click().catch(() => {});
    } else if (kind === 'challenge') {
      await page.getByRole('button', { name: /let it stand/i }).click().catch(() => {});
    } else if (kind === 'matchups') {
      await page.locator('[data-minigame] .grid button:not([disabled])').first().click().catch(() => {});
    } else if (kind === 'whiteboard') {
      await page.locator('[data-minigame] .grid button:not([disabled])').first().click().catch(() => {});
    } else {
      await page.keyboard.press('Space');
    }
    await page.waitForTimeout(500);
  }
}

// Starts a career and retires it at the given age.
async function retireAt(page, age) {
  await page.reload();
  await page.waitForFunction(() => window.__bcp);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.waitForFunction(() => window.__bcp);
  await page.evaluate(() => window.__bcp.handleStart());
  await page.waitForFunction(() => window.__bcp.screen !== 'creation');
  await page.evaluate(a => window.__bcp.setPlayer(p => ({ ...p, age: a })), age);
  await page.evaluate(() => window.__bcp.setScreen('retirement'));
  await page.getByRole('button', { name: /start a new career/i }).waitFor();
}

async function run(mode, port, checks) {
  const server = await createServer({ root, mode, logLevel: 'error', server: { port, hmr: false, watch: null } });
  await server.listen();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await context.newPage();
  page.on('pageerror', e => problems.push(`crash: ${e.message}`));
  await page.route(u => !/^http:\/\/(localhost|127\.0\.0\.1)/.test(u.href), r => r.abort());
  try {
    await page.goto(server.resolvedUrls.local[0]);
    await page.waitForFunction(() => window.__bcp, null, { timeout: 30000 });
    console.log(`\n${mode} mode`);
    await checks(page);
  } catch (e) {
    problems.push(`${mode}: ${e.message.split('\n')[0]}`);
  }
  await context.close();
  await server.close();
}

await run('development', 5391, async page => {
  expect(/v3\./.test(await page.locator('footer').innerText()), 'footer shows version 3');

  await retireAt(page, 20);
  expect(await bench(page).count() === 0, 'a 20 year old is not offered the bench');

  await retireAt(page, 30);
  expect(await bench(page).count() === 1, 'a 30 year old is offered the bench');
  await bench(page).click({ timeout: 5000 });
  await page.getByRole('heading', { name: /what kind of coach/i }).waitFor({ timeout: 10000 });
  let s = await state(page);
  expect(s.screen === 'coach' && s.ovr === 50, 'taking the bench opens the coach screen at 50 OVR');
  expect(await filed(page) === 1, 'the playing career is filed once');

  await page.waitForTimeout(600); // the save is written a moment after a change
  await page.reload();
  await page.waitForFunction(() => window.__bcp);
  expect(await page.getByText(/coach, OVR 50/).count() === 1, 'the saved career card says he is a coach');
  await page.evaluate(() => window.__bcp.continueCareer());
  await page.getByRole('heading', { name: /what kind of coach/i }).waitFor({ timeout: 10000 });
  s = await state(page);
  expect(s.screen === 'coach' && s.ovr === 50, 'continuing after a reload returns to the same coach');

  // Plays three seasons by always taking the first choice, checking the
  // record after every click and reloading once in the middle of a season.
  const bad = new Set();
  const combines = new Set();
  const games = new Set();
  const calls = { gripe: new Set(), event: new Set() };
  let reloaded = false;
  const SEASONS = Number(process.env.COACH_SEASONS || 4);
  for (let step = 0; step < 100 * SEASONS; step++) {
    const c = await page.evaluate(() => window.__bcp.player.coach);
    if (c.seasons >= SEASONS) break;
    const text = await page.locator('main').innerText();
    if (/\{\w+\}/.test(text)) bad.add(`a name was left unfilled: ${text.match(/.{0,30}\{\w+\}.{0,30}/)[0]}`);
    if (/undefined|NaN/.test(text)) bad.add(`the screen shows undefined or NaN on the ${c.phase} step`);
    if (c.season && c.men?.filter(m => !m.gone).length < 18) bad.add(`the roster is short: ${c.men?.filter(m => !m.gone).length} men`);
    if (c.phase === 'combine' && !c.combine?.result) combines.add(c.combine.year);
    const extra = c.season?.sub && c.season.extras?.[c.season.card];
    if (extra && c.season.view === 'card') calls[extra.kind === 'gripe' ? 'gripe' : 'event'].add(`${c.season.year}:${c.season.card}`);
    if (/NaN|undefined|null,"years"/.test(JSON.stringify(c))) bad.add('a number in the coach record went missing');
    if (c.ovr < 50 || c.ovr > 100) bad.add(`Coach OVR left 50 to 100: ${c.ovr}`);
    for (const k of ['room', 'owner', 'press']) if (!(c[k] >= 0 && c[k] <= 100)) bad.add(`${k} left 0 to 100: ${c[k]}`);
    // A call-up files the part of the year before it as an entry of its own.
    if (c.history.filter(h => !h.calledUp).length !== c.seasons) bad.add('a season was filed twice or not at all');
    const sim = c.season?.sim;
    if (sim) for (const [id, r] of Object.entries(sim.records)) if (r[0] + r[1] + r[2] > sim.games) bad.add(`${id} played too many games`);
    if (!reloaded && c.phase === 'season' && c.season.card === 1) {
      reloaded = true;
      await page.waitForTimeout(600);
      await page.reload();
      await page.waitForFunction(() => window.__bcp);
      await page.evaluate(() => window.__bcp.continueCareer());
      await page.locator('[data-play]').first().waitFor({ timeout: 10000 });
      const after = await page.evaluate(() => window.__bcp.player.coach);
      expect(after.phase === 'season' && after.season.card === 1 && after.season.view === c.season.view, 'a reload mid-season lands on the same card');
      continue;
    }
    const before = JSON.stringify(c);
    // An ambitious coach: hears other offers once he's outgrown his league,
    // and takes the job in the biggest league offered.
    const hear = page.getByRole('button', { name: /hear other offers/i });
    if (c.phase === 'review' && await hear.count()) {
      await hear.click({ timeout: 5000 });
      await page.waitForFunction(b => JSON.stringify(window.__bcp.player.coach) !== b, before, { timeout: 5000 });
      continue;
    }
    // A minigame: played the way a person might, then on to whatever it settles.
    const mg = page.locator('[data-minigame]');
    if (await mg.count()) {
      const kind = await mg.getAttribute('data-minigame');
      games.add(kind);
      await playMinigame(page, kind);
      await page.waitForFunction(b => JSON.stringify(window.__bcp.player.coach) !== b, before, { timeout: 45000 });
      continue;
    }
    let target = page.locator('[data-play]').first();
    if (c.phase === 'offers') {
      const levels = await page.locator('[data-level]').evaluateAll(els => els.map(e => e.dataset.level));
      const best = levels.reduce((bi, l, i) => (RANK[l] > RANK[levels[bi]] ? i : bi), 0);
      target = page.locator('[data-level]').nth(best);
    }
    await target.click({ timeout: 5000 });
    // A minigame's brief opens the game without changing the record.
    await page.waitForFunction(b => JSON.stringify(window.__bcp.player.coach) !== b || document.querySelector('[data-minigame]'), before, { timeout: 5000 });
  }
  const c = await page.evaluate(() => window.__bcp.player.coach);
  expect(c.seasons >= SEASONS, `${SEASONS} coaching seasons played (got ${c.seasons}: ${c.history.map(h => `${h.league} ${h.place}/${h.size}${h.champion ? ' champions' : ''}${h.fired ? ' fired' : ''}${h.award ? ' award' : ''}`).join(', ')})`);
  expect(await page.locator('aside[aria-label="Your coach"]').count() === 1, 'the coach card sits beside the game');
  expect(c.history.every(h => h.place >= 1 && h.place <= h.size), 'every season finished in a real place');
  const seenEv = EVENTS.filter(e => c.seen?.[e.id]);
  console.log(`  · ${seenEv.length} different events, ${seenEv.filter(e => e.late).length} from the stretch run, ${seenEv.filter(e => e.story).length} stories picked up`);
  console.log(`  · ${calls.event.size} second calls, ${calls.gripe.size} from unhappy players, ${combines.size} combines, minigames played: ${[...games].join(', ')}`);
  expect(games.has('film'), 'the film room comes every season');
  expect(!bad.size, bad.size ? [...bad].join('; ') : 'the coach record stayed sound');
  const world = await page.evaluate(() => window.__bcp.player);
  const years = Array.from({ length: c.seasons }, (_, i) => c.since + i);
  expect(years.every(y => world.leagueHistory?.seasons?.[y]?.NHL), 'the whole world played every season he coached');
  expect(!!world.frontOffice && Object.keys(world.frontOffice).length > 0, 'the front offices carry on');
  expect(c.job?.trait && (c.history.length < 2 || new Set(c.history.map(h => h.league)).size >= 1), 'the job carries what came with it');

  page.on('dialog', d => d.accept());
  const toggle = page.getByRole('button', { name: /season, contract and standing/i });
  if (await toggle.count()) await toggle.click();
  await page.getByRole('button', { name: /retire now/i }).click();
  await page.getByRole('heading', { name: /two careers/i }).waitFor({ timeout: 5000 });
  expect(await page.locator('aside[aria-label="Your coach"]').count() === 0, 'the send-off gets the whole page');
  await page.getByRole('button', { name: /start a new career/i }).click();
  await page.waitForFunction(() => window.__bcp.screen === 'creation');
  const hall = await page.evaluate(() => JSON.parse(localStorage.getItem('hockey_career_history') || '[]'));
  expect(hall.length === 1, 'retiring from coaching files nothing new');
  expect(hall[0]?.coaching?.seasons === c.seasons && !!hall[0]?.coaching?.tier, 'the coaching career and its tier are added to the playing career in the Hall of Records');

  // Straight to the bench from the creation screen, one season, and home again.
  await page.locator('[data-role=coach]').click();
  await page.locator('input[type=text]').fill('Direct Hire');
  await page.getByRole('button', { name: /turn it over/i }).click();
  await page.getByRole('button', { name: /^developer/i }).click();
  await page.getByRole('button', { name: /see the offers/i }).click();
  await page.getByRole('heading', { name: /job offers/i }).waitFor({ timeout: 10000 });
  const fresh = await page.evaluate(() => window.__bcp.player);
  expect(fresh.age === 30 && fresh.coach.archetype === 'developer' && fresh.coach.reputation === 20 && fresh.coach.offers.length > 0, 'a direct coach starts at 30, unknown, with his own type and offers');
  await page.locator('[data-level]').first().click();
  await page.waitForFunction(() => window.__bcp.player.coach.phase !== 'offers');
  await page.evaluate(() => window.__bcp.setPlayer(p => ({ ...p, coach: { ...p.coach, phase: 'retired', history: [{ year: 2026, team: p.team, league: p.league, place: 3, size: 12, target: 5, w: 30, l: 20, otl: 4, roundsWon: 0, champion: false, ovr: 51 }] } })));
  await page.getByRole('button', { name: /start a new career/i }).waitFor();
  expect(await page.getByRole('heading', { name: /two careers/i }).count() === 0, 'his send-off has no playing career in it');
  await page.getByRole('button', { name: /start a new career/i }).click();
  await page.waitForFunction(() => window.__bcp.screen === 'creation');
  await page.waitForTimeout(500);
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('hockey_career_history') || '[]'));
  expect(after.length === 2 && after[0].coachOnly && after[0].coaching.seasons === 1, 'he gets his own entry in the Hall of Records');
  await page.reload();
  await page.waitForFunction(() => window.__bcp);
  await page.getByRole('button', { name: /hall of records/i }).press('Enter'); // only its bottom edge can be clicked
  await page.getByRole('button', { name: /direct hire/i }).click();
  await page.getByText(/what it paid/i).waitFor({ timeout: 5000 });
  expect(await page.getByRole('button', { name: /see your playing career/i }).count() === 0, 'and it opens on the coaching career alone');
});

await browser.close();
console.log(problems.length ? `\n${problems.length} problem(s):\n  ${problems.join('\n  ')}\n` : '\nCoach check clean.\n');
process.exit(problems.length ? 1 : 0);
