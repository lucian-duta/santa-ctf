import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, clickHot, solveStop } from './helpers.js';

test('leg 3 find stops: s11, s12, s13 and s15 perfect', async ({ page }) => {
  const errors = watchErrors(page);
  await startAt(page, 12);
  await solveStop(page, 's11');
  await solveStop(page, 's12');
  await solveStop(page, 's13');
  // s14 is the rule builder (Task 7); until then it is a placeholder
  await page.locator('.err-card .btn').click();
  await solveStop(page, 's15');
  expect(await hud(page)).toBe(1600);
  expect(errors).toEqual([]);
});

test('s12: a second hotspot of a found problem is inert', async ({ page }) => {
  await startAt(page, 13);
  await waitForStop(page, 's12');
  await page.locator('.stop-art tr', { hasText: 'sha1WithRSAEncryption' }).click();
  await expect(page.locator('.stop-count')).toHaveText('Found 1 of 3');
  await page.locator('.stop-art tr', { hasText: 'RSA 1024 bit' }).click();
  await expect(page.locator('.stop-status')).not.toHaveText(/Not that one/);
  await expect(page.locator('.stop-count')).toHaveText('Found 1 of 3');
  expect(await hud(page)).toBe(100);
});

test('s13: three wrong clicks reveal a problem for 30', async ({ page }) => {
  await startAt(page, 14);
  await waitForStop(page, 's13');
  for (const t of ['/usr/bin/passwd', '/etc/shadow', 'env_reset']) await page.locator('.stop-art div', { hasText: t }).last().click();
  await expect(page.locator('.stop-art .found.revealed')).toHaveCount(1);
  expect(await hud(page)).toBe(30);
});
