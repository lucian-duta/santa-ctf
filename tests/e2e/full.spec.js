// Whole-route play-throughs, run in Chromium, Firefox and WebKit. The fake clock fast-forwards flights and mini-game timers.
import { test, expect } from '@playwright/test';
import { auditRun } from '../../js/audit.js';
import { ROUTE } from '../../js/route.js';
import { decodeScore } from '../../js/scorecode.js';
import { watchErrors, start, startAt, hud, saved, playFirewall, ddPlace, ddWave, zonesPart1, zonesPart2, playIr, clickHot, waitForStop, startGame } from './helpers.js';
import { playPart, MAX } from './route.js';

test.describe.configure({ timeout: 300_000 });

async function finishScreen(page) {
  await page.clock.runFor(4000);
  await expect(page.locator('#finish')).toBeVisible({ timeout: 20_000 });
  return decodeScore(await page.textContent('#fCode'));
}

async function playRoute(page, mode, { reduced = true } = {}) {
  const errors = watchErrors(page);
  await page.clock.install();
  await start(page, `${mode} crew`, { reduced });
  let expected = 0;
  for (const part of ROUTE) {
    await page.clock.runFor(reduced ? 1500 : 5500);
    expected += await playPart(page, part, mode);
  }
  const code = await finishScreen(page);
  return { code, expected, errors };
}

test('perfect run with full motion scores exactly 5,850', async ({ page }) => {
  const { code, expected, errors } = await playRoute(page, 'perfect', { reduced: false });
  expect(expected).toBe(5850);
  expect(code.ok).toBe(true);
  expect(code.data).toMatchObject({ p: 5850, n: 19, s: 19, f: 4, h: 0, k: 0, x: 0 });
  expect(auditRun(code.data, code.data.d).impossible).toEqual([]);   // a genuine code always passes the checks
  await expect(page.locator('#fTitle')).toHaveText('Santa made it home.');
  expect(errors).toEqual([]);
});

test('skipping every part still finishes with a valid code', async ({ page }) => {
  const { code, errors } = await playRoute(page, 'skip');
  expect(code.ok).toBe(true);
  expect(code.data).toMatchObject({ p: 0, n: 19, s: 0, k: 19 });
  expect(auditRun(code.data, code.data.d).impossible).toEqual([]);
  expect(errors).toEqual([]);
});

test('getting everything wrong completes, and scores exactly what the rules say', async ({ page }) => {
  const { code, expected, errors } = await playRoute(page, 'wrong');
  expect(code.ok).toBe(true);
  expect(code.data.p).toBe(expected);
  expect(code.data.n).toBe(19);
  expect(auditRun(code.data, code.data.d).impossible).toEqual([]);
  expect(expected).toBeGreaterThan(0);
  expect(errors).toEqual([]);
});

test('refreshing in the middle of every part never resets or replays anything', async ({ page }) => {
  const errors = watchErrors(page);
  await page.clock.install();
  await start(page, 'refresh crew');
  const reload = async () => { await page.reload(); await page.clock.runFor(1500); };
  let expected = 0;
  for (const part of ROUTE) {
    await page.clock.runFor(1500);
    if (part.type === 'stop') {
      const { STOPS } = await import('../../js/stops/index.js');
      const stop = STOPS[part.id];
      await waitForStop(page, part.id);
      if (stop.kind === 'rules') {
        await page.locator('.rb-card[data-card="A"]').click();
        await page.locator('.rb-slot[data-slot="0"]').click();
      } else {
        await clickHot(page, `[data-hot="${stop.problems[0].id}"]`);
        if (stop.problems[0].gate) await page.locator(`.stop-gate [data-g="${stop.problems[0].gate.answer}"]`).click();
      }
      await reload();
      expected += await playPart(page, part, 'perfect');
    } else {
      await startGame(page);
      let banked;
      if (part.id === 'fw') { await page.locator('.mg-intro').waitFor({ state: 'detached' }); await page.clock.runFor(200);
        const { FIREWALL } = await import('../../js/games/firewall-run.js');
        let n = 0;
        while (n < 4) { const id = await page.locator('.pk.next:not([data-stamp])').first().getAttribute('data-id', { timeout: 100 }).catch(() => null);
          if (id) { await page.keyboard.press(FIREWALL.packets[id - 1].verdict === 'allow' ? 'a' : 'b'); n++; } else await page.clock.runFor(250); }
        banked = 60;
      }
      if (part.id === 'ddos') { await ddPlace(page, 'scrub', 'edge'); await ddWave(page); await page.locator('.dd-go').click(); await page.clock.runFor(3000); banked = 100; }
      if (part.id === 'zones') { await zonesPart1(page); await reload(); await zonesPart2(page); banked = 400; }   // untimed: resumes
      if (part.id === 'ir') { await playIr(page, (t) => t.right, { steps: 2 }); await reload(); await playIr(page, (t) => t.right, { steps: 4, from: 2 }); banked = 500; }
      if (['fw', 'ddos'].includes(part.id)) {                    // timed: a reload ends the attempt with what was banked
        await reload();
        await expect(page.locator('.mg-end .mg-note')).toContainText('reloaded');
      }
      await expect(page.locator('.mg-end .mg-score b')).toHaveText(String(banked));
      await page.locator('.mg-next').click();
      expected += banked;
    }
  }
  const code = await finishScreen(page);
  expect(expected).toBe(4250 + 60 + 100 + 400 + 500);
  expect(code.data.p).toBe(expected);
  const s = await saved(page);
  expect(s.results.map((r) => r.id)).toEqual(ROUTE.map((p) => p.id));
  expect(errors).toEqual([]);
});

test.describe('Finish now keeps exactly what the screen shows', () => {
  for (const [label, index, act] of [
    ['mid-stop at s07', 7, async (page) => { await clickHot(page, '[data-hot="envelope"]'); }],
    ['mid firewall rush', 5, async (page) => { await playFirewall(page, (p) => p.verdict, { stopAfter: 3 }); }],
    ['mid incident response', 18, async (page) => { await startGame(page); await playIr(page, (t) => t.right, { steps: 3 }); }],
  ]) {
    test(label, async ({ page }) => {
      await startAt(page, index, 'Finish crew', { clock: true });
      await page.clock.runFor(2000);
      await act(page);
      const shown = await hud(page);
      expect(shown).toBeGreaterThan(0);
      await page.locator('#finishNow').click();
      await page.locator('#confirm .yes').click();
      const code = await finishScreen(page);
      expect(code.data.p).toBe(shown);
    });
  }
});

test('small window (1024×640): every part\'s main controls fit on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  const errors = watchErrors(page);
  for (const [i, part] of ROUTE.entries()) {
    await startAt(page, i, 'Small crew');
    if (part.type === 'stop') {
      await expect(page.locator('#stop-title')).toBeInViewport({ timeout: 15_000 });
      await expect(page.locator('.stop-tools .skip-btn')).toBeInViewport();
      await expect(page.locator('.stop-art [data-hot], .rb-card').first()).toBeInViewport();
    } else {
      await expect(page.locator('.mg-intro .mg-start')).toBeInViewport({ timeout: 15_000 });
      await startGame(page);
      const main = { fw: '.fw-block', ddos: '.dd-tray .dd-card >> nth=5', zones: '.zn-check', ir: '.ir-opt >> nth=3' }[part.id];
      await expect(page.locator(main)).toBeInViewport();
    }
  }
  expect(errors).toEqual([]);
});
