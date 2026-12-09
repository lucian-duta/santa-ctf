// The lab network drops mid-session: the game must reload and carry on from the copy the browser kept.
import { test, expect } from '@playwright/test';
import { start, waitForStop, solveStop, hud } from './helpers.js';

test('after the network drops, a reload still opens the game and the team carries on', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await start(page, 'Offline Crew');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await waitForStop(page, 's01');
  await solveStop(page, 's01');
  await waitForStop(page, 's02');
  await context.setOffline(true);
  await page.reload();
  await waitForStop(page, 's02');
  expect(await hud(page)).toBe(150);
  await solveStop(page, 's02');
  await waitForStop(page, 's03');
  await context.setOffline(false);
});
