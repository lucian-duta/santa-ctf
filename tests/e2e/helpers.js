// Shared play-through helpers. They read the real stop data, so they always click the true answers.
import { expect } from '@playwright/test';
import { STOPS } from '../../js/stops/index.js';

export function watchErrors(page) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

export async function start(page, team = 'Test Crew', { reduced = true } = {}) {
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await page.fill('#teamName', team);
  await page.click('#regForm button');
}

export const hud = async (page) => Number((await page.textContent('#hudScore')).replace(/,/g, ''));

export async function waitForStop(page, id) {
  await expect(page.locator('#stop-title')).toHaveText(STOPS[id].title, { timeout: 15_000 });
}

// Clicks a hotspot the way a player would: on a visible part of it. (An SVG group's bounding-box centre can be empty sky.)
export async function clickHot(page, sel) {
  const el = page.locator(`.stop-art ${sel}`).first();
  const isGroup = await el.evaluate((e) => e.tagName.toLowerCase() === 'g');
  await (isGroup ? el.locator('> *').first() : el).click();
}

// Finds every problem (answering gates), picks the right fix, and flies on.
export async function solveStop(page, id, { flyOn = true } = {}) {
  const stop = STOPS[id];
  await waitForStop(page, id);
  if (await page.locator('.panel-filter input').count()) await page.fill('.panel-filter input', '');
  for (const p of stop.problems) {
    if (await page.locator(`.stop-art [data-hot="${p.id}"].found`).count()) continue;
    await clickHot(page, `[data-hot="${p.id}"]`);
    if (p.gate) await page.locator(`.stop-gate [data-g="${p.gate.answer}"]`).click();
  }
  await page.locator(`.stop-fix .opt[data-i="${stop.fix.answer}"]`).click();
  if (flyOn) await page.locator('.stop-learn .next').click();
}

export async function skipPart(page) {
  await page.locator('.skip-btn').click();
  await page.locator('#confirm .yes').click();
}

export const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('santa-flight-v2')));

// Starts a team part-way along the route by writing a save: every part before `index` recorded with 0 points.
export async function startAt(page, index, team = 'Test Crew', { reduced = true, clock = false } = {}) {
  const { ROUTE } = await import('../../js/route.js');
  if (reduced) await page.emulateMedia({ reducedMotion: 'reduce' });
  if (clock) await page.clock.install();
  // Write the save from a page on the site that runs no game, so a game still running from the previous step
  // (e.g. DDoS planning, which saves its countdown) can't overwrite it before the reload.
  await page.goto('/media/intro-poster.jpg');
  await page.evaluate(({ results, team }) => {
    localStorage.clear();
    localStorage.setItem('santa-flight-v2', JSON.stringify({ team, start: Date.now(), results, pendings: {}, current: null, errors: [], finishedAt: null }));
  }, { team, results: ROUTE.slice(0, index).map((p) => ({ id: p.id, points: 0, skipped: false, hints: 0 })) });
  await page.goto('/');
}

// s14: place the given cards in order (click card, click slot), then submit.
export async function solveRules(page, cards) {
  await waitForStop(page, 's14');
  for (const [i, c] of cards.entries()) {
    if (await page.locator(`.rb-card[data-card="${c}"][aria-disabled="true"]`).count()) continue;   // already placed (e.g. resumed)
    await page.locator(`.rb-card[data-card="${c}"]`).click();
    await page.locator(`.rb-slot[data-slot="${i}"]`).click();
  }
  await page.locator('.rb-submit').click();
  await page.locator('#confirm .yes').click();
  await page.locator('.stop-learn .next').click();
}

// Clicks a mini-game's Start, fast-forwarding past the reading time if Start is still locked.
export async function startGame(page) {
  const b = page.locator('.mg-intro .mg-start');
  await b.waitFor();
  if (await b.isDisabled()) {
    await page.clock.runFor(16_000).catch(() => {});
    await expect(b).toBeEnabled({ timeout: 20_000 });
  }
  await b.click();
}

// Plays Firewall rush with the fake clock. decide(packet) returns 'allow' | 'block' | null (let it pass).
export async function playFirewall(page, decide, { stopAfter = Infinity } = {}) {
  const { FIREWALL } = await import('../../js/games/firewall-run.js');
  await startGame(page);
  let n = 0;
  for (let guard = 0; guard < 2000; guard++) {
    if (await page.locator('.mg-end').count()) break;
    const id = await page.locator('.pk.next:not([data-stamp])').first().getAttribute('data-id', { timeout: 50 }).catch(() => null);
    if (id && n < stopAfter) {
      const choice = decide(FIREWALL.packets[Number(id) - 1]);
      if (choice) { await page.keyboard.press(choice === 'allow' ? 'a' : 'b'); n++; continue; }
    }
    if (n >= stopAfter) return n;
    await page.clock.runFor(250);
  }
  await page.locator('.mg-end').waitFor();
  return n;
}

// DDoS: place a card by clicking it, then the slot.
export async function ddPlace(page, card, slot) {
  await page.locator(`.dd-card[data-card="${card}"]`).click();
  await page.locator(`.dd-slot[data-slot="${slot}"]`).click();
}
export async function ddWave(page) {
  await page.locator('.dd-go').click();
  await page.clock.runFor(26_000);
}

// Network zones: part 1 by clicking (the first device is dragged, to cover drag), then part 2.
export async function zonesPart1(page) {
  const { ZONES } = await import('../../js/games/zones-run.js');
  for (const [i, d] of ZONES.devices.entries()) {
    const dev = page.locator(`.zn-tray .zn-dev[data-dev="${d.id}"]`), zone = page.locator(`.zn-zone[data-zone="${d.zone}"]`);
    if (i === 0) await dev.dragTo(zone); else { await dev.click(); await zone.click(); }
  }
  await page.locator('.zn-check').click();
}
export async function zonesPart2(page) {
  const { ZONES } = await import('../../js/games/zones-run.js');
  for (const f of ZONES.flows) await page.locator(`[data-flow="${f.id}"][data-v="${f.allow ? 1 : 0}"]`).click();
  await page.locator('.zn-check').click();
}

// Incident response: pick the card with the given rule for each step (default: the right one).
export async function playIr(page, pick = (turn) => turn.right, { steps = 6, from = 0 } = {}) {
  const { IR } = await import('../../js/games/ir-run.js');
  for (let t = from; t < from + steps; t++) {
    const turn = IR.turns[t];
    await page.locator(`.ir-opt[data-card="${pick(turn)}"]`).click();
    await page.locator('.ir-next').click();
  }
}
