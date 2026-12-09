// Drives any part of the route in one of three modes, and returns the points the rules say it should score.
// 'perfect' and 'skip' have fixed results; 'wrong' mirrors every click in the pure engine to know the exact expected score.
import { expect } from '@playwright/test';
import { STOPS } from '../../js/stops/index.js';
import { createStopRun } from '../../js/stop-run.js';
import { ZONES } from '../../js/games/zones-run.js';
import { IR } from '../../js/games/ir-run.js';
import { waitForStop, clickHot, solveStop, solveRules, skipPart, playFirewall, ddPlace, ddWave, zonesPart1, zonesPart2, playIr } from './helpers.js';

export const MAX = { 1: 150, 2: 300, 3: 400 };

async function waitForPart(page, part) {
  for (let i = 0; i < 40; i++) {
    if (part.type === 'stop' && await page.locator('#stop-title').count()) return;
    if (part.type === 'game' && await page.locator('.mg-intro, .mg-end').count()) return;
    await page.clock.runFor(500);
  }
}

async function failStop(page, stop) {
  const run = createStopRun(stop);
  await waitForStop(page, stop.id);
  if (await page.locator('.panel-filter input').count()) await page.fill('.panel-filter input', '');
  for (let n = 0; n < 80 && ['find', 'gate'].includes(run.phase); n++) {
    if (run.phase === 'gate') {
      const g = stop.problems.find((p) => p.id === run.gateProblem()).gate;
      const i = [...g.options.keys()].find((k) => k !== g.answer && !(run.triedGate ?? []).includes(k));
      run.triedGate = [...(run.triedGate ?? []), i];
      await page.locator(`.stop-gate [data-g="${i}"]`).click();
      run.answerGate(i);
      if (run.phase !== 'gate') run.triedGate = [];
      continue;
    }
    const keys = await page.locator('.stop-art [data-hot="decoy"]').evaluateAll((els) => els.map((e) => e.dataset.key));
    const key = keys.find((k) => !run.triedKeys().includes(k));
    if (key !== undefined) {
      await clickHot(page, `[data-key="${key}"]`);
      run.click('decoy', key);
    } else {
      const id = run.unfound()[0];
      await clickHot(page, `[data-hot="${id}"]`);
      run.click(id);
    }
  }
  const wrongFix = (stop.fix.answer + 1) % stop.fix.options.length;
  await page.locator(`.stop-fix .opt[data-i="${wrongFix}"]`).click();
  run.chooseFix(wrongFix);
  await page.locator('.stop-learn .next').click();
  return run.score();
}

export async function playPart(page, part, mode) {
  await waitForPart(page, part);
  if (mode === 'skip') {
    if (part.type === 'stop') await skipPart(page);
    else { await page.locator('.mg-intro .mg-skip').click(); await page.locator('#confirm .yes').click(); }
    return 0;
  }
  if (part.type === 'stop') {
    const stop = STOPS[part.id];
    if (stop.kind === 'rules') {
      if (mode === 'perfect') { await solveRules(page, ['A', 'B']); return 400; }
      await solveRules(page, ['C']); return 0;
    }
    if (mode === 'perfect') { await solveStop(page, part.id); return MAX[part.leg]; }
    return failStop(page, stop);
  }
  const start = () => page.locator('.mg-intro .mg-start').click();
  let points;
  if (part.id === 'fw') {
    await playFirewall(page, mode === 'perfect' ? (p) => p.verdict : () => null);
    points = mode === 'perfect' ? 300 : 0;
  } else if (part.id === 'ddos') {
    await start();
    if (mode === 'perfect') {
      await ddPlace(page, 'scrub', 'edge'); await ddPlace(page, 'syn', 'proxy'); await ddWave(page); await ddWave(page);
      await ddPlace(page, 'rate', 'perimeter'); await ddWave(page);
      await page.locator('[data-rm="proxy"]').click(); await ddPlace(page, 'rproxy', 'proxy'); await ddWave(page);
      points = 400;
    } else { await ddWave(page); await ddWave(page); await ddWave(page); points = 50; }
    await page.clock.runFor(2000);
  } else if (part.id === 'zones') {
    await start();
    if (mode === 'perfect') { await zonesPart1(page); await zonesPart2(page); points = 400; }
    else {
      const zs = ZONES.zones.map((z) => z.id), off = (d, k) => zs[(zs.indexOf(d.zone) + k) % zs.length];
      for (const d of ZONES.devices) { await page.locator(`.zn-tray [data-dev="${d.id}"]`).click(); await page.locator(`.zn-zone[data-zone="${off(d, 1)}"]`).click(); }
      await page.locator('.zn-check').click();
      for (const d of ZONES.devices) { await page.locator(`.zn-dev[data-dev="${d.id}"]`).click(); await page.locator(`.zn-zone[data-zone="${off(d, 2)}"]`).click(); }
      await page.locator('.zn-check').click();
      for (const f of ZONES.flows) await page.locator(`[data-flow="${f.id}"][data-v="${f.allow ? 0 : 1}"]`).click();
      await page.locator('.zn-check').click();
      points = 0;
    }
  } else if (part.id === 'ir') {
    await start();
    await playIr(page, mode === 'perfect' ? (t) => t.right : (t) => t.options.find((o) => o !== t.right));
    points = mode === 'perfect' ? 500 : 20;
  }
  await expect(page.locator('.mg-end .mg-score b')).toHaveText(String(points));
  await page.locator('.mg-next').click();
  return points;
}
