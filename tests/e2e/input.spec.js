// Rapid, repeated and accidental input must never cost an honest team points.
import { test, expect } from '@playwright/test';
import { startAt, waitForStop, clickHot, hud, saved, startGame } from './helpers.js';

test('double-clicking Hint uses one hint', async ({ page }) => {
  await startAt(page, 6);
  await waitForStop(page, 's06');
  await page.locator('.hint-btn').dblclick();
  await expect(page.locator('.hint-list li')).toHaveCount(1);
});

test('double-clicking Test in the rule builder runs one (free) test', async ({ page }) => {
  await startAt(page, 15);
  await waitForStop(page, 's14');
  await page.locator('.rb-test').dblclick();
  await expect(page.locator('.rb-test')).toHaveText(/−50, 2 left/);
});

test('double-clicking Check in Network zones does not use up the retry', async ({ page }) => {
  const { ZONES } = await import('../../js/games/zones-run.js');
  await startAt(page, 17);
  await startGame(page);
  for (const d of ZONES.devices) {
    await page.locator(`.zn-tray .zn-dev[data-dev="${d.id}"]`).click();
    await page.locator(`.zn-zone[data-zone="${d.id === 'printer' ? 'guest' : d.zone}"]`).click();
  }
  await page.locator('.zn-check').dblclick();
  await expect(page.locator('.zn-score')).toHaveText('225');
  await expect(page.locator('.zn-check')).toHaveText('Check again');
  await expect(page.locator('.zn-dev.flagged')).toHaveCount(1);
});

test('double-clicking Allow in Firewall rush decides one packet', async ({ page }) => {
  await startAt(page, 5, 'Test Crew', { clock: true });
  await page.clock.runFor(1500);
  await startGame(page);
  await page.clock.runFor(4500);                     // packets 1 and 2 are on screen
  await expect(page.locator('.pk:not([data-stamp])')).toHaveCount(2);
  await page.locator('.fw-allow').dblclick();
  await expect(page.locator('.pk[data-stamp]')).toHaveCount(1);
});

test('selecting or double-clicking log text to copy it is not a wrong click', async ({ page }) => {
  await startAt(page, 8);
  await waitForStop(page, 's08');
  const line = page.locator('.sc-line[data-key="L3"]');
  const box = await line.boundingBox();
  await page.mouse.move(box.x + 120, box.y + 8);                 // along the first row of text
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + 8, { steps: 5 });
  await page.mouse.up();
  expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(5);
  await line.dblclick({ position: { x: 300, y: 8 } });
  await page.waitForTimeout(500);
  await expect(page.locator('.stop-status')).not.toHaveText(/Not that one/);
  const s = await saved(page);
  expect(s.pendings?.s08?.wrongSince ?? 0).toBe(0);
  await page.locator('.sc-line[data-key="L4"]').click();          // a plain single click still counts
  await expect(page.locator('.stop-status')).toHaveText(/Not that one/);
});

test('s07: every header line naming the look-alike domain counts as evidence', async ({ page }) => {
  await startAt(page, 7);
  await waitForStop(page, 's07');
  await page.locator('.stop-art div', { hasText: 'Received: from localhost' }).last().click();
  await expect(page.locator('.stop-count')).toHaveText('Found 1 of 2');
  expect(await hud(page)).toBe(100);
});

test('a single click on a word that is still selected from a double-click counts as a click', async ({ page }) => {
  await startAt(page, 8);
  await waitForStop(page, 's08');
  const line = page.locator('.sc-line[data-key="L3"]');
  await line.dblclick({ position: { x: 300, y: 8 } });
  await expect(page.locator('.stop-status')).toHaveText(/Double-clicking selects text/);
  expect(await page.evaluate(() => String(getSelection()).length)).toBeGreaterThan(0);
  await page.waitForTimeout(600);
  await line.click({ position: { x: 300, y: 8 } });
  await expect(page.locator('.stop-status')).toHaveText(/Not that one/);
});
