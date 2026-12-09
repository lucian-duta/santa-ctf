import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, clickHot, solveStop } from './helpers.js';

test('leg 2: all five stops perfect, with filter and decoder', async ({ page }) => {
  const errors = watchErrors(page);
  await startAt(page, 6);

  await waitForStop(page, 's06');
  await expect(page.locator('.stop-count')).toHaveText('Found 0 of 2');
  await clickHot(page, '[data-hot="creds"]');
  await clickHot(page, '[data-hot="wep"]');
  await expect(page.locator('.stop-fix')).toBeVisible();
  await page.reload();                                   // refresh while the fix question is open
  await waitForStop(page, 's06');
  await expect(page.locator('.stop-fix')).toBeVisible();
  await expect(page.locator('.stop-count')).toHaveText('Found 2 of 2');
  await solveStop(page, 's06');

  await solveStop(page, 's07');

  await waitForStop(page, 's08');
  await page.fill('.panel-filter input', '203.0.113.66');
  const shown = await page.locator('.sc-line:visible').count();
  expect(shown).toBeLessThan(45);
  expect(shown).toBeGreaterThan(30);
  await solveStop(page, 's08');

  await waitForStop(page, 's09');
  await page.fill('.panel-decoder textarea', 'c2FudGE6Y2hyaXN0bWFz');
  await page.click('.panel-decoder [data-k="base64"]');
  await expect(page.locator('.panel-decoder output')).toHaveText('santa:christmas');
  await solveStop(page, 's09');

  await solveStop(page, 's10');
  await expect(page.locator('#route li').nth(10)).toHaveClass(/done/);
  expect(await hud(page)).toBe(1500);
  expect(errors).toEqual([]);
});

test('leg 2: wrong gate answers and the log reveal threshold', async ({ page }) => {
  await startAt(page, 8);
  await waitForStop(page, 's08');
  for (let n = 1; n <= 5; n++) await page.locator(`.sc-line[data-key="L${n}"]`).click();
  await expect(page.locator('.sc-line.found')).toHaveCount(0);
  await page.locator('.sc-line[data-key="L6"]').click();          // 6th wrong click reveals the login line
  await expect(page.locator('.sc-line.found.revealed')).toHaveCount(1);
  await expect(page.locator('.stop-count')).toHaveText('Found 1 of 2');
  expect(await hud(page)).toBe(30);
});
