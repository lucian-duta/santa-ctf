import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, saved, playFirewall, ddPlace, ddWave } from './helpers.js';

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

test.describe('DDoS defence', () => {
  test('perfect play by clicking scores 400', async ({ page }) => {
    const errors = watchErrors(page);
    await startAt(page, 11, 'Test Crew', { clock: true });
    await page.clock.runFor(1500);
    await page.locator('.mg-intro .mg-start').click();
    await ddPlace(page, 'scrub', 'edge');
    await ddPlace(page, 'syn', 'proxy');
    await expect(page.locator('.dd-coins')).toHaveText('5');
    await ddWave(page);
    await expect(page.locator('.dd-score')).toHaveText('100');
    await ddWave(page);
    await ddPlace(page, 'rate', 'perimeter');
    await ddWave(page);
    await page.locator('[data-rm="proxy"]').click();
    await ddPlace(page, 'rproxy', 'proxy');
    await ddWave(page);
    await page.clock.runFor(2000);
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('400');
    await page.locator('.mg-next').click();
    await page.clock.runFor(3000);
    await waitForStop(page, 's11');
    expect(await hud(page)).toBe(400);
    expect(errors).toEqual([]);
  });

  test('a card that does not fit is refused with a message', async ({ page }) => {
    await startAt(page, 11, 'Test Crew', { clock: true });
    await page.clock.runFor(1500);
    await page.locator('.mg-intro .mg-start').click();
    await ddPlace(page, 'waf', 'edge');
    await expect(page.locator('.dd-slot[data-slot="edge"]')).toHaveAttribute('data-msg', /does not fit/);
    await expect(page.locator('.dd-coins')).toHaveText('10');
  });

  test('refresh mid-wave keeps only finished waves', async ({ page }) => {
    await startAt(page, 11, 'Test Crew', { clock: true });
    await page.clock.runFor(1500);
    await page.locator('.mg-intro .mg-start').click();
    await ddPlace(page, 'scrub', 'edge');
    await ddWave(page);
    await page.locator('.dd-go').click();
    await page.clock.runFor(5000);
    await page.reload();
    await page.clock.runFor(2000);
    await expect(page.locator('.mg-end .mg-note')).toContainText('reloaded');
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('100');
  });
});
