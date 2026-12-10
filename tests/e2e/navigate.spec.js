// The route markers at the top: fly to any unfinished part, come back later with progress kept, review finished parts.
import { test, expect } from '@playwright/test';
import { watchErrors, start, startAt, hud, waitForStop, clickHot, solveStop, saved, playFirewall, startGame } from './helpers.js';

const dot = (page, i) => page.locator(`#route li button[data-i="${i}"]`);

test('jump ahead, then come back to a half-done stop with its progress kept', async ({ page }) => {
  const errors = watchErrors(page);
  await start(page);
  await waitForStop(page, 's01');
  await clickHot(page, '[data-hot="decoy"]');                 // one wrong click on s01
  await dot(page, 2).click();                                  // fly to s03
  await waitForStop(page, 's03');
  await expect(page.locator('#route li').nth(0)).toHaveClass(/started/);
  await solveStop(page, 's03');                                // +150
  await waitForStop(page, 's01');                              // earliest unfinished comes next
  await solveStop(page, 's01');                                // one wrong click remembered: 70 + 50
  await waitForStop(page, 's02');
  expect(await hud(page)).toBe(270);
  const s = await saved(page);
  expect(s.results.map((r) => r.id)).toEqual(['s03', 's01']);
  expect(errors).toEqual([]);
});

test('a finished part opens a read-only review; the current part is untouched', async ({ page }) => {
  await start(page);
  await solveStop(page, 's01');
  await waitForStop(page, 's02');
  await clickHot(page, '[data-hot="decoy"]');
  await dot(page, 0).click();
  await expect(page.locator('#review')).toBeVisible();
  await expect(page.locator('#review h2')).toHaveText("Santa's inbox");
  await expect(page.locator('#review .rv-kicker')).toContainText('150 of 150');
  await page.locator('#review .btn').click();
  await expect(page.locator('#stop-title')).toHaveText('Something in the stable');
  await expect(page.locator('.stop-status')).toHaveText(/Not that one/);
});

test('leaving a mini-game mid-attempt ends that attempt; retry is still there', async ({ page }) => {
  await startAt(page, 5, 'Nav Crew', { clock: true });
  await playFirewall(page, (p) => p.verdict, { stopAfter: 2 });
  await expect(page.locator('.fw-score')).toHaveText('30');
  await dot(page, 6).click();
  await page.locator('#confirm .yes').click();
  await page.clock.runFor(3000);
  await waitForStop(page, 's06');
  await solveStop(page, 's06');
  await page.clock.runFor(3000);
  await expect(page.locator('.mg-end .mg-note')).toContainText('interrupted');
  await expect(page.locator('.mg-end .mg-score b')).toHaveText('30');
  await expect(page.locator('.mg-retry')).toBeVisible();
  await page.locator('.mg-next').click();
  await page.clock.runFor(3000);
  await waitForStop(page, 's07');
  expect(await hud(page)).toBe(330);
});

test('cancelling the leave keeps playing the mini-game', async ({ page }) => {
  await startAt(page, 5, 'Nav Crew', { clock: true });
  await playFirewall(page, (p) => p.verdict, { stopAfter: 1 });
  await dot(page, 6).click();
  await page.locator('#confirm button[value="no"]').click();
  await expect(page.locator('.mg-fw')).toBeVisible();
  await page.clock.runFor(1000);
  await expect(page.locator('.mg-fw')).toBeVisible();
});

test('leaving network zones keeps its progress and asks nothing; coming back carries on', async ({ page }) => {
  await startAt(page, 17, 'Nav Crew');
  await startGame(page);
  const { ZONES } = await import('../../js/games/zones-run.js');
  const d = ZONES.devices[0];
  await page.locator(`.zn-tray .zn-dev[data-dev="${d.id}"]`).click();
  await page.locator(`.zn-zone[data-zone="${d.zone}"]`).click();
  await dot(page, 18).click();
  await expect(page.locator('#confirm[open]')).toHaveCount(0);
  await expect(page.locator('.mg-intro')).toBeVisible();          // incident response
  await dot(page, 17).click();
  await expect(page.locator('.mg-zn')).toBeVisible();
  await expect(page.locator(`.zn-zone[data-zone="${d.zone}"] .zn-dev[data-dev="${d.id}"]`)).toHaveCount(1);
});

test('points in a part the team jumped away from stay in the score and count at Finish now', async ({ page }) => {
  await start(page, 'Jumpers');
  await waitForStop(page, 's01');
  await clickHot(page, '[data-hot="p"]');
  expect(await hud(page)).toBe(100);
  await dot(page, 2).click();
  await waitForStop(page, 's03');
  expect(await hud(page)).toBe(100);                               // the score at the top doesn't drop
  await page.locator('#finishNow').click();
  await page.locator('#confirm .yes').click();
  await expect(page.locator('#fScore')).toHaveText('100');
  expect((await saved(page)).results.find((r) => r.id === 's01')).toMatchObject({ points: 100 });
});

test('the game open in two tabs: the older tab picks up the newer progress instead of overwriting it', async ({ page, context }) => {
  await start(page, 'Two Tabs');
  await waitForStop(page, 's01');
  const other = await context.newPage();
  await other.emulateMedia({ reducedMotion: 'reduce' });
  await other.goto('/');
  await waitForStop(other, 's01');
  await solveStop(page, 's01');                                   // tab A moves on
  await waitForStop(page, 's02');
  await waitForStop(other, 's02');                                // tab B reloaded onto A's progress
  expect(await hud(other)).toBe(150);
  await clickHot(other, '[data-hot="decoy"]');                    // acting in B doesn't wipe A's result…
  await page.waitForLoadState();                                  // …and A, in turn, reloads onto B's progress
  await waitForStop(page, 's02');
  expect((await saved(other)).results.find((r) => r.id === 's01')).toMatchObject({ points: 150 });
  expect(await hud(page)).toBe(150);
});

test('Finish now while Santa flies back to a started part still counts that part', async ({ page }) => {
  await startAt(page, 0, 'Flyers', { clock: true, reduced: false });   // full motion: the flight takes a few seconds
  await page.clock.runFor(4000);
  await waitForStop(page, 's01');
  await clickHot(page, '[data-hot="p"]');                         // 100 banked in s01
  await dot(page, 1).click();                                      // fly to s02…
  await page.clock.runFor(5000);
  await waitForStop(page, 's02');
  await dot(page, 0).click();                                      // …and back towards s01
  await page.locator('#finishNow').click();                        // mid-flight
  await page.locator('#confirm .yes').click();
  await page.clock.runFor(5000);
  await expect(page.locator('#fScore')).toHaveText('100');
});

test('a second tab of the game doesn\'t end a Firewall rush being played in the first', async ({ page, context }) => {
  await startAt(page, 5, 'Two Tabs', { clock: true });
  const other = await context.newPage();
  await other.goto('/');
  await other.locator('.mg-intro').waitFor();
  await playFirewall(page, (p) => p.verdict);
  await expect(page.locator('.mg-end .mg-score b')).toHaveText('300');
  await expect(page.locator('.mg-end .mg-note')).toHaveCount(0);   // not "interrupted"
});
