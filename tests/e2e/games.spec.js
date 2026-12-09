import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, saved, playFirewall } from './helpers.js';

test.describe('Firewall rush', () => {
  test('perfect play scores 300 and flies on', async ({ page }) => {
    const errors = watchErrors(page);
    await startAt(page, 5, 'Test Crew', { clock: true });
    await playFirewall(page, (p) => p.verdict);
    await expect(page.locator('.mg-score b')).toHaveText('300');
    await page.locator('.mg-next').click();
    await page.clock.runFor(3000);
    await waitForStop(page, 's06');
    expect(await hud(page)).toBe(300);
    expect(errors).toEqual([]);
  });

  test('refresh mid-game ends it with the banked points, no replay', async ({ page }) => {
    await startAt(page, 5, 'Test Crew', { clock: true });
    await playFirewall(page, (p) => p.verdict, { stopAfter: 4 });
    await expect(page.locator('.fw-score')).toHaveText('60');
    await page.reload();
    await page.clock.runFor(2000);
    await expect(page.locator('.mg-end .mg-note')).toContainText('reloaded');
    await expect(page.locator('.mg-score b')).toHaveText('60');
    await page.locator('.mg-next').click();
    await page.clock.runFor(3000);
    await waitForStop(page, 's06');
    const s = await saved(page);
    expect(s.results.at(-1)).toMatchObject({ id: 'fw', points: 60, skipped: false });
  });

  test('skip from the intro scores 0', async ({ page }) => {
    await startAt(page, 5);
    await page.locator('.mg-intro .mg-skip').click();
    await page.locator('#confirm .yes').click();
    await waitForStop(page, 's06');
    expect((await saved(page)).results.at(-1)).toMatchObject({ id: 'fw', points: 0, skipped: true });
  });
});
