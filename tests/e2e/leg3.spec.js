import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, clickHot, solveStop, solveRules } from './helpers.js';

test('leg 3: all five stops perfect', async ({ page }) => {
  const errors = watchErrors(page);
  await startAt(page, 12);
  await solveStop(page, 's11');
  await solveStop(page, 's12');
  await solveStop(page, 's13');
  await solveRules(page, ['A', 'B']);
  await solveStop(page, 's15');
  expect(await hud(page)).toBe(2000);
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

test('s14: drag works, failed test costs, refresh keeps the list, wrong submit scores 0', async ({ page }) => {
  await startAt(page, 15);
  await waitForStop(page, 's14');
  await page.locator('.rb-card[data-card="D"]').dragTo(page.locator('.rb-slot[data-slot="0"]'));
  await page.locator('.rb-card[data-card="A"]').click();
  await page.locator('.rb-slot[data-slot="1"]').click();
  await expect(page.locator('.rb-slot.block')).toHaveCount(1);
  await page.locator('.rb-test').click();
  await expect(page.locator('.rb-results tr.bad')).toHaveCount(1);       // Santa is blocked by the /8 rule above
  await page.reload();
  await waitForStop(page, 's14');
  await expect(page.locator('.rb-slot').first()).toContainText('Block 10.0.0.0/8');
  await expect(page.locator('.rb-test')).toHaveText(/−50, 2 left/);
  await page.locator('.rb-submit').click();
  await page.locator('#confirm .yes').click();
  await expect(page.locator('.stop-status')).toHaveText(/wrong traffic/);
  expect(await hud(page)).toBe(0);
});
