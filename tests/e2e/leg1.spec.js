import { test, expect } from '@playwright/test';
import { watchErrors, start, hud, waitForStop, clickHot, solveStop, skipPart, saved } from './helpers.js';

test('leg 1: perfect, hint, refresh mid-stop, skip, error boundary', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);

  await solveStop(page, 's01');
  await waitForStop(page, 's02');
  expect(await hud(page)).toBe(150);

  await page.locator('.hint-btn').click();
  await expect(page.locator('.hint-list li')).toHaveCount(1);
  await solveStop(page, 's02');
  await waitForStop(page, 's03');
  expect(await hud(page)).toBe(263);

  await clickHot(page, '[data-hot="decoy"]');
  await expect(page.locator('.stop-status')).toHaveText('Not that one (−30). Finding it now scores 70.');
  await page.reload();
  await waitForStop(page, 's03');
  await solveStop(page, 's03');
  await waitForStop(page, 's04');
  expect(await hud(page)).toBe(383);

  await clickHot(page, '[data-hot="decoy"]');
  await skipPart(page);
  await waitForStop(page, 's05');
  expect(await hud(page)).toBe(383);
  await expect(page.locator('#route li').nth(3)).toHaveClass(/skip/);

  await page.evaluate(() => window.dispatchEvent(new ErrorEvent('error', { message: 'test error' })));
  await expect(page.locator('.err-card h2')).toHaveText('Something went wrong at this stop.');
  await page.locator('.err-card .btn').click();
  await expect(page.locator('#route li').nth(4)).toHaveClass(/err/);
  const s = await saved(page);
  expect(s.results.map((r) => [r.id, r.points, !!r.skipped, !!r.error])).toEqual([
    ['s01', 150, false, false], ['s02', 113, false, false], ['s03', 120, false, false], ['s04', 0, true, false], ['s05', 0, false, true],
  ]);
  expect(s.errors.length).toBe(1);
  expect(errors).toEqual([]);
});
