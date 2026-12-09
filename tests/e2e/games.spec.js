import { test, expect } from '@playwright/test';
import { watchErrors, startAt, hud, waitForStop, saved, playFirewall, ddPlace, ddWave, zonesPart1, zonesPart2, playIr, startGame } from './helpers.js';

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
    await startGame(page);
    await ddPlace(page, 'scrub', 'edge');
    await ddPlace(page, 'syn', 'perimeter');
    await expect(page.locator('.dd-coins')).toHaveText('5');
    await ddWave(page);
    await expect(page.locator('.dd-score')).toHaveText('100');
    await ddWave(page);
    await ddPlace(page, 'rate', 'proxy');                       // wave 3: UDP again + HTTP flood
    await ddWave(page);
    await expect(page.locator('.dd-score')).toHaveText('300');
    await page.locator('[data-rm="proxy"]').click();
    await ddPlace(page, 'rproxy', 'proxy');                     // wave 4: SYN flood + Slowloris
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
    await startGame(page);
    await ddPlace(page, 'waf', 'edge');
    await expect(page.locator('.dd-slot[data-slot="edge"]')).toHaveAttribute('data-msg', /does not fit/);
    await expect(page.locator('.dd-coins')).toHaveText('10');
  });

  test('a refresh while planning carries on planning, with the cards still placed', async ({ page }) => {
    await startAt(page, 11, 'Test Crew', { clock: true });
    await page.clock.runFor(1500);
    await startGame(page);
    await ddPlace(page, 'scrub', 'edge');
    await page.reload();
    await page.clock.runFor(1500);
    await expect(page.locator('.dd-go')).toBeVisible();
    await expect(page.locator('.dd-slot[data-slot="edge"]')).toHaveClass(/filled/);
    await expect(page.locator('.dd-coins')).toHaveText('6');
  });

  test('refresh mid-wave keeps only finished waves', async ({ page }) => {
    await startAt(page, 11, 'Test Crew', { clock: true });
    await page.clock.runFor(1500);
    await startGame(page);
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

test.describe('Network zones', () => {
  test('perfect placement and connections score 400', async ({ page }) => {
    const errors = watchErrors(page);
    await startAt(page, 17);
    await startGame(page);
    await zonesPart1(page);
    await expect(page.locator('.zn-score')).toHaveText('250');
    await zonesPart2(page);
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('400');
    await page.locator('.mg-next').click();
    await expect(page.locator('.mg-intro h2')).toHaveText('Incident response', { timeout: 15_000 });
    expect(await hud(page)).toBe(400);
    expect(errors).toEqual([]);
  });

  test('a wrong zone is flagged, can be moved, and a refresh keeps part 1', async ({ page }) => {
    await startAt(page, 17);
    await startGame(page);
    const { ZONES } = await import('../../js/games/zones-run.js');
    for (const d of ZONES.devices) {
      await page.locator(`.zn-tray .zn-dev[data-dev="${d.id}"]`).click();
      await page.locator(`.zn-zone[data-zone="${d.id === 'printer' ? 'guest' : d.zone}"]`).click();
    }
    await page.locator('.zn-check').click();
    await expect(page.locator('.zn-dev.flagged')).toHaveCount(1);
    await expect(page.locator('.zn-score')).toHaveText('225');
    await page.locator('.zn-dev[data-dev="printer"]').click();
    await page.locator('.zn-zone[data-zone="staff"]').click();
    await page.locator('.zn-check').click();
    await expect(page.locator('.zn-score')).toHaveText('235');
    await page.reload();                                         // nothing is timed here: the game carries on
    await expect(page.locator('.mg-zn')).toBeVisible();
    await expect(page.locator('.zn-score')).toHaveText('235');
    await expect(page.locator('.mg-end')).toHaveCount(0);
  });
});

test.describe('Incident response', () => {
  test('perfect response scores 500 and lands Santa', async ({ page }) => {
    const errors = watchErrors(page);
    await startAt(page, 18);
    await startGame(page);
    await expect(page.locator('.ir-host[data-state="infected"]')).toHaveCount(3);
    await playIr(page);
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('500');
    await expect(page.locator('.ir-host[data-state="infected"]')).toHaveCount(0);
    await page.locator('.mg-next').click();
    await expect(page.locator('#fTitle')).toHaveText('Santa made it home.', { timeout: 15_000 });
    await expect(page.locator('#fScore')).toHaveText('500');
    expect(errors).toEqual([]);
  });

  test('a wrong move spreads the infection; refresh keeps finished steps', async ({ page }) => {
    await startAt(page, 18);
    await startGame(page);
    await page.locator('.ir-opt[data-card="pay"]').click();
    await expect(page.locator('.ir-result.bad')).toBeVisible();
    await expect(page.locator('.ir-result')).toContainText('Paying');   // why that move was wrong…
    await expect(page.locator('.ir-best')).toHaveCount(0);              // …but not the answer, so a retry still tests
    await expect(page.locator('.ir-host[data-state="infected"]')).toHaveCount(4);
    await page.locator('.ir-next').click();
    await page.locator('.ir-opt[data-card="isolate"]').click();
    await expect(page.locator('.ir-score')).toHaveText('80');
    await page.reload();                                         // carries on at the next decision
    await expect(page.locator('.ir-score')).toHaveText('80');
    await expect(page.locator('.ir-step')).toHaveText('Step 3 of 6');
    await expect(page.locator('.ir-host[data-state="infected"]')).toHaveCount(0);
  });
});

test.describe('Retrying mini-games', () => {
  test('a better second attempt replaces the score', async ({ page }) => {
    await startAt(page, 5, 'Retry Crew', { clock: true });
    await playFirewall(page, () => null);                          // first attempt: do nothing, 0
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('0');
    await page.locator('.mg-retry').click();
    await expect(page.locator('.mg-intro .mg-kicker')).toContainText('attempt 2');
    await playFirewall(page, (p) => p.verdict);
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('300');
    await expect(page.locator('.mg-retry')).toHaveCount(0);        // nothing to improve on a perfect score
    await page.locator('.mg-next').click();
    await page.clock.runFor(3000);
    await waitForStop(page, 's06');
    expect(await hud(page)).toBe(300);
  });

  test('a worse attempt does not count, and a reload keeps the best', async ({ page }) => {
    await startAt(page, 18);
    await startGame(page);
    const { IR } = await import('../../js/games/ir-run.js');
    let n = 0;
    await playIr(page, (t) => (n++ < 2 ? t.options.find((o) => o !== t.right) : t.right));   // 2 wrong: 4×80 + 20 = 340
    await expect(page.locator('.mg-end .mg-score b')).toHaveText('340');
    await page.locator('.mg-retry').click();
    await expect(page.locator('.mg-intro .mg-best')).toContainText('340');
    await startGame(page);
    await page.locator(`.ir-opt[data-card="pay"]`).click();       // worse attempt in progress…
    await expect(page.locator('.ir-score')).toHaveText('0');
    expect(await hud(page)).toBe(340);                              // …but the best still counts
    await page.reload();                                            // the retry carries on (nothing in it is timed)…
    await expect(page.locator('.ir-score')).toHaveText('0');
    expect(await hud(page)).toBe(340);                              // …and the best still counts
    await page.locator('.mg-fw .mg-skip, .mg-ir .mg-skip, .mg-head .mg-skip').first().click();   // give up this attempt
    await page.locator('#confirm .yes').click();
    await expect(page.locator('.mg-end .mg-best')).toContainText('340');
    await page.locator('.mg-next').click();
    await expect(page.locator('#fTitle')).toHaveText('Santa made it home.', { timeout: 15_000 });
    await expect(page.locator('#fScore')).toHaveText('340');
  });
});

test.describe('Reading time before a mini-game', () => {
  test('Start stays locked for 15 seconds on the first attempt, then unlocks', async ({ page }) => {
    await startAt(page, 5, 'Test Crew', { clock: true });
    const start = page.locator('.mg-intro .mg-start');
    await expect(start).toBeDisabled();
    await expect(start).toContainText(/unlocks in 1[45]s/);           // a second of slack: the clock keeps running between checks
    await page.clock.runFor(8_000);
    await expect(start).toBeDisabled();
    await expect(start).toContainText(/unlocks in [5-7]s/);
    await page.clock.runFor(7_500);
    await expect(start).toBeEnabled();
    await expect(start).toHaveText('Start');
    await expect(page.locator('.mg-intro .mg-skip')).toBeEnabled();   // skipping is never locked
  });

  test('Firewall rush shows its rule sheet before the clock starts', async ({ page }) => {
    await startAt(page, 5);
    await expect(page.locator('.mg-intro .fw-rules li')).toHaveCount(5);
  });

  test('a retry starts without waiting again', async ({ page }) => {
    await startAt(page, 5, 'Test Crew', { clock: true });
    await playFirewall(page, () => null);
    await page.locator('.mg-retry').click();
    await expect(page.locator('.mg-intro .mg-start')).toBeEnabled();
  });
});

test('Firewall rush: a press just after the highlighted packet hits the wall counts for that packet', async ({ page }) => {
  const { FIREWALL } = await import('../../js/games/firewall-run.js');
  const p1 = FIREWALL.packets[0];
  await startAt(page, 5, 'Test Crew', { clock: true });
  await startGame(page);
  await page.clock.runFor(p1.spawn + p1.travel + 150);       // packet 1 has just reached the wall undecided
  await page.keyboard.press(p1.verdict === 'allow' ? 'a' : 'b');
  await expect(page.locator(`.pk[data-id="1"]`)).toHaveAttribute('data-stamp', p1.verdict === 'allow' ? 'ALLOWED' : 'BLOCKED');
  await expect(page.locator('.fw-score')).toHaveText('15');
  await expect(page.locator('.pk[data-id="2"]')).not.toHaveAttribute('data-stamp', /.+/);
});

test('Firewall rush: only one packet is ever ringed, and a press 0.4 s after the wall still counts for that packet', async ({ page }) => {
  const { FIREWALL } = await import('../../js/games/firewall-run.js');
  const [p1, p2] = FIREWALL.packets;
  await startAt(page, 5, 'Test Crew', { clock: true });
  await startGame(page);
  await page.clock.runFor(p2.spawn + 200);
  await page.keyboard.press(p1.verdict === 'allow' ? 'a' : 'b');      // decide packet 1
  await page.clock.runFor(100);
  await expect(page.locator('.pk.next')).toHaveCount(1);
  await expect(page.locator('.pk.next')).toHaveAttribute('data-id', '2');
  await page.clock.runFor(p2.spawn + p2.travel - (p2.spawn + 300) + 400); // packet 2 hit the wall 0.4 s ago (the old grace was 0.3 s)
  await expect(page.locator('.pk.next')).toHaveCount(1);
  await page.keyboard.press(p2.verdict === 'allow' ? 'a' : 'b');
  await expect(page.locator('.pk[data-id="2"]')).toHaveAttribute('data-stamp', p2.verdict === 'allow' ? 'ALLOWED' : 'BLOCKED');
  await expect(page.locator('.pk[data-id="3"]')).not.toHaveAttribute('data-stamp', /.+/);
});

test('Firewall rush: Space or Enter after clicking Allow does not decide another packet', async ({ page }) => {
  const { FIREWALL } = await import('../../js/games/firewall-run.js');
  const [p1, p2] = FIREWALL.packets;
  await startAt(page, 5, 'Test Crew', { clock: true });
  await startGame(page);
  await page.clock.runFor(p2.spawn + 200);
  await page.locator('.fw-allow').click();
  await page.clock.runFor(300);
  await page.keyboard.press('Enter');
  await page.keyboard.press(' ');
  await page.clock.runFor(300);
  await expect(page.locator('.pk[data-id="2"]')).not.toHaveAttribute('data-stamp', /.+/);
});

test('a click that lands on the new card a moment after "Try again" is ignored (double-click guard)', async ({ page }) => {
  await startAt(page, 18);
  await startGame(page);
  await playIr(page, (t) => t.options.find((o) => o !== t.right));
  await page.locator('.mg-retry').click();
  await page.locator('.mg-intro .mg-skip').dispatchEvent('click', { detail: 2 });   // the second half of a double-click
  await page.waitForTimeout(800);
  await expect(page.locator('.mg-intro')).toBeVisible();
  expect((await saved(page)).finishedAt).toBeNull();
});

test('IR: a click on an option a moment after Next step is ignored (double-click guard)', async ({ page }) => {
  const { IR } = await import('../../js/games/ir-run.js');
  await startAt(page, 18);
  await startGame(page);
  await page.locator(`.ir-opt[data-card="${IR.turns[0].right}"]`).click();
  await page.locator('.ir-next').click();
  await page.locator('.ir-opt').first().dispatchEvent('click', { detail: 2 });   // the second half of a double-click
  await expect(page.locator('.ir-next')).toHaveCount(0);
  await page.locator('.ir-opt').first().click();             // a deliberate click still works
  await expect(page.locator('.ir-next')).toHaveCount(1);
});

test('Firewall rush: a triple-click on Start does not decide a packet', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 640 });
  await startAt(page, 5, 'Test Crew', { clock: true });
  await page.clock.runFor(16_000);
  await page.locator('.mg-intro .mg-start').click({ clickCount: 3 });
  await page.clock.runFor(7000);
  await expect(page.locator('.pk[data-stamp]')).toHaveCount(0);
  expect(Object.values((await saved(page)).pendings.fw.run.out).filter((o) => o.decided)).toHaveLength(0);   // reaching the wall undecided is fine
});
