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
