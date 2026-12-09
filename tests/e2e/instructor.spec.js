import { test, expect } from '@playwright/test';
import { encodeScore } from '../../js/scorecode.js';
import { watchErrors } from './helpers.js';
import { pbkdf2Sync } from 'node:crypto';
import { run } from '../fixtures.js';

test.describe('locked', () => {
  test('without the PIN nothing is shown, answer key included; a wrong PIN is refused', async ({ page }) => {
    await page.goto('/instructor.html');
    await expect(page.locator('#pinGate')).toBeVisible();
    await expect(page.locator('.itabs')).toBeHidden();
    await expect(page.locator('#answerKey tr')).toHaveCount(0);
    await page.fill('#pinInput', '000000');
    await page.locator('#pinGate button').click();
    await expect(page.locator('#pinMsg')).toHaveText('That PIN is not right.');
    await expect(page.locator('.itabs')).toBeHidden();
  });
});

// Every other test starts unlocked, the way a reload in an unlocked tab does. The real PIN is not in the repo, so these
// tests serve pin.js with the fingerprint of a made-up PIN and unlock with that.
test.use({ serviceWorkers: 'block' });   // the stand-in pin.js must not be bypassed by the offline copy (tested in offline.spec)
const TEST_PIN = '123456';
const TEST_HASH = pbkdf2Sync(TEST_PIN, 'santa-ctf-instructor', 300000, 32, 'sha256').toString('hex');
test.beforeEach(async ({ page }, info) => {
  if (info.titlePath.includes('locked')) return;
  await page.route('**/js/pin.js', async (route) => {
    const body = (await (await route.fetch()).text()).replace(/PIN_HASH = '[0-9a-f]+'/, `PIN_HASH = '${TEST_HASH}'`);
    await route.fulfill({ body, contentType: 'text/javascript' });
  });
  await page.addInitScript((pin) => sessionStorage.setItem('santa-instructor-unlock', pin), TEST_PIN);
});

test.describe('locked', () => {
  test('the public fingerprint alone does not unlock the page', async ({ page }) => {
    const { PIN_HASH } = await import('../../js/pin.js');
    await page.addInitScript((h) => sessionStorage.setItem('santa-instructor-unlock', h), PIN_HASH);
    await page.goto('/instructor.html');
    await expect(page.locator('#pinGate')).toBeVisible();
    await expect(page.locator('.itabs')).toBeHidden();
  });
});

test('briefing: 9 slides by keyboard and click, practice stop works without points', async ({ page }) => {
  const errors = watchErrors(page);
  await page.goto('/instructor.html');
  await expect(page.locator('#slideCount')).toHaveText('1 / 9');
  for (let i = 2; i <= 4; i++) { await page.keyboard.press('ArrowRight'); await expect(page.locator('#slideCount')).toHaveText(`${i} / 9`); }
  await page.locator('#nextSlide').click();
  await expect(page.locator('#slideCount')).toHaveText('5 / 9');
  await expect(page.locator('#routeLegs li')).toHaveCount(3);
  await expect(page.locator('#routeLegs i.game')).toHaveCount(4);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#domainList li')).toHaveCount(5);
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#slideCount')).toHaveText('7 / 9');
  await page.locator('#practiceStage [data-hot="p"]').click();
  await expect(page.locator('#practiceStage .stop-status')).not.toContainText('+');
  await page.locator('#practiceStage .opt[data-i="1"]').click();
  await page.locator('#practiceStage .next').click();
  await expect(page.locator('#slideCount')).toHaveText('8 / 9');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('.slide-go .url')).toHaveText('127.0.0.1:8123');
  expect(errors).toEqual([]);
});

test('leaderboard ranks, escapes names, and rejects edited codes; answer key covers 19 parts', async ({ page }) => {
  await page.goto('/instructor.html');
  await page.locator('.itabs [data-tab="board"]').click();
  const a = encodeScore(run({ t: 'Elves', p: 4200, e: 2300 }));
  const b = encodeScore(run({ t: '<img src=x onerror=alert(1)>', p: 3100, e: 2400 }));
  const bad = encodeScore(run({ t: 'Grinches', p: 5850, e: 60 })).split('.')[0] + '.' + a.split('.')[1];
  let dialog = false;
  page.on('dialog', async (d) => { dialog = true; await d.dismiss(); });
  await page.fill('#codes', `team 1: ${a}\n${b} !!\n${bad}`);
  await page.locator('#rank').click();
  const rows = page.locator('#board tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Elves');
  await expect(rows.nth(0)).toContainText('4,200 / 5,850');
  await expect(rows.nth(0)).toContainText('15 of 19');
  await expect(rows.nth(1)).toContainText('<img src=x onerror=alert(1)>');
  await expect(page.locator('#board img')).toHaveCount(0);
  await expect(page.locator('#rejected')).toContainText('Grinches');
  expect(dialog).toBe(false);
  await expect(page.locator('#answerKey')).toBeHidden();                 // answers are never on the leaderboard tab
  await page.locator('.itabs [data-tab="answers"]').click();
  await expect(page.locator('#answerKey tr')).toHaveCount(19);
  await expect(page.locator('#answerKey')).toContainText('mini-game');
});

test('the intro video tab plays the walkthrough', async ({ page }) => {
  await page.goto('/instructor.html');
  await page.locator('.itabs [data-tab="video"]').click();
  const v = page.locator('#introVideo');
  await expect(v).toBeVisible();
  await expect.poll(() => v.evaluate((el) => el.readyState), { timeout: 15_000 }).toBeGreaterThan(0);
  expect(await v.evaluate((el) => Math.round(el.duration))).toBeGreaterThan(150);
});

test('pasted codes and the slide survive a reload; Space after clicking Back still goes forward', async ({ page }) => {
  await page.goto('/instructor.html');
  await page.locator('#nextSlide').click();
  await page.locator('#nextSlide').click();
  await page.locator('#prevSlide').click();
  await page.keyboard.press(' ');
  await expect(page.locator('#slideCount')).toHaveText('3 / 9');
  await page.reload();
  await expect(page.locator('#slideCount')).toHaveText('3 / 9');
  await page.locator('.itabs [data-tab="board"]').click();
  const a = encodeScore(run({ t: 'Elves', p: 4200, e: 2300 }));
  await page.fill('#codes', a);
  await page.locator('#rank').click();
  await page.reload();
  await expect(page.locator('#board tbody tr')).toHaveCount(1);
  page.once('dialog', (d) => d.accept());
  await page.locator('#clearCodes').click();
  await page.reload();
  await expect(page.locator('#board tbody tr')).toHaveCount(0);
});

test('a forged code is rejected with the reason, and a too-fast run is flagged for a check', async ({ page }) => {
  await page.goto('/instructor.html');
  await page.locator('.itabs [data-tab="board"]').click();
  const base = run({ t: 'Forgers', p: 1200, e: 2000 });
  const forged = encodeScore({ ...base, r: base.r.map((x, i) => (i === 0 ? [149, 0] : x)), p: 1199 });
  const fast = encodeScore(run({ t: 'Speedy', p: 2950, e: 200 }));
  await page.fill('#codes', `${forged}\n${fast}`);
  await page.locator('#rank').click();
  await expect(page.locator('#rejected')).toContainText('forged');
  await expect(page.locator('#rejected')).toContainText('149 points');
  await expect(page.locator('#board .lb-warn')).toHaveCount(1);
  await expect(page.locator('.lb-checks')).toContainText('Speedy');
});

test('the projector view shows only the ranking; codes pasted later are ranked straight away', async ({ page }) => {
  await page.goto('/instructor.html');
  await page.locator('.itabs [data-tab="board"]').click();
  await page.fill('#codes', encodeScore(run({ t: 'Elves', p: 1200, e: 2000 })));
  await page.locator('#rank').click();
  await page.locator('#codes').evaluate((el, c) => { el.value += `\n${c}`; el.dispatchEvent(new Event('input')); }, encodeScore(run({ t: 'Reindeer', p: 900, e: 2000 })));
  await expect(page.locator('#board tbody tr')).toHaveCount(2);           // no second click on Rank needed
  await page.locator('#present').click();
  await expect(page.locator('#codes')).toBeHidden();
  await expect(page.locator('#board tbody tr')).toHaveCount(2);
  await page.locator('#present').click();
  await expect(page.locator('#codes')).toBeVisible();
});
