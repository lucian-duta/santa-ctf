// Records real footage of the game for the intro video.
// Stills are 2x (3840×2160) so text stays sharp when the video zooms in; each still records where its key elements are
// (in 1920×1080 CSS pixels) so the video can point a cursor at them. Clips are short real-time screen videos.
//
// Usage: serve the game (python3 -m http.server 8000 in the repo root), then: node record/record.mjs
import { chromium } from '@playwright/test';
import { mkdir, writeFile, rename, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, '..', 'public', 'footage');
const GAME = process.env.GAME_URL ?? 'http://127.0.0.1:8000/';
const VIEW = { width: 1920, height: 1080 };
const { ROUTE } = await import('../../js/route.js');
const { STOPS } = await import('../../js/stops/index.js');
const { FIREWALL } = await import('../../js/games/firewall-run.js');

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const manifest = {};
const browser = await chromium.launch();

const rect = async (page, sel) => {
  const b = await page.locator(sel).first().boundingBox();
  return b ? [Math.round(b.x), Math.round(b.y), Math.round(b.width), Math.round(b.height)] : null;
};

// A save that starts the team part-way along the route.
const seed = (page, index, team = 'Elf Squad') => page.evaluate(({ results, team }) => {
  localStorage.clear();
  localStorage.setItem('santa-flight-v2', JSON.stringify({ team, start: Date.now() - 754000, results, pendings: {}, current: null, errors: [], finishedAt: null }));
}, { team, results: ROUTE.slice(0, index).map((p) => ({ id: p.id, points: p.max, skipped: false, hints: 0 })) });

async function stillPage() {
  const ctx = await browser.newContext({ viewport: VIEW, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  return { ctx, page: await ctx.newPage() };
}

async function still(page, name, targets = {}) {
  await page.waitForTimeout(350);
  await page.addStyleTag({ content: '.pop { display: none !important; }' });   // the video animates its own pops
  const file = `${name}.png`;
  await page.screenshot({ path: path.join(OUT, file) });
  const rects = {};
  for (const [k, sel] of Object.entries(targets)) rects[k] = await rect(page, sel);
  manifest[name] = { file, rects };
  console.log('still', name);
}

async function clip(name, seconds, setup, act) {
  const dir = path.join(OUT, `_${name}`);
  const ctx = await browser.newContext({ viewport: VIEW, recordVideo: { dir, size: VIEW } });
  const page = await ctx.newPage();
  const tOpen = Date.now();            // the recording starts when the page opens
  await setup(page);
  const t0 = Date.now();
  await act(page);
  const left = seconds * 1000 - (Date.now() - t0);
  if (left > 0) await page.waitForTimeout(left);
  await ctx.close();
  const [webm] = await readdir(dir);
  await rename(path.join(dir, webm), path.join(OUT, `${name}.webm`));
  await rm(dir, { recursive: true });
  manifest[name] = { file: `${name}.webm`, seconds, startAt: Math.round((t0 - tOpen) / 100) / 10 };   // trim this much off the front
  console.log('clip', name);
}

// ---------- stills ----------
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForTimeout(1500);
  await page.fill('#teamName', 'Elf Squad');
  await still(page, 'register', { name: '#teamName', go: '#regForm button' });

  await page.click('#regForm button');
  await page.waitForSelector('.stop .stop-art');
  await still(page, 's01', { to: '.sc-mail-to', sender: '.sc-mail-from', hud: '#hudScore', route: '#route', prompt: '.stop-prompt' });
  await page.click('.sc-mail-to');
  await still(page, 's01-wrong', { to: '.sc-mail-to', status: '.stop-status' });
  await page.click('.sc-mail-from');
  await page.waitForTimeout(400);
  await still(page, 's01-found', { sender: '.sc-mail-from', fix: '.stop-fix', right: '.stop-fix .opt[data-i="1"]', hud: '#hudScore' });
  await page.click('.stop-fix .opt[data-i="1"]');
  await still(page, 's01-learn', { learn: '.stop-learn', next: '.stop-learn .next', hud: '#hudScore' });
  await page.click('.stop-learn .next');

  await page.waitForSelector('#stop-title:text("Something in the stable")');
  await page.click('.hint-btn');
  await still(page, 's02-hint', { hint: '.hint-btn', hintText: '.hint-list li', skip: '.skip-btn' });

  // route: jump from s02 to s04 so s02 shows as started
  await page.locator('.stop-art [data-hot="decoy"] > *').first().click();
  await page.click('#route li button[data-i="3"]');
  await page.waitForSelector('#stop-title:text("Elf Pepper")');
  await page.hover('#route li button[data-i="1"]');
  await still(page, 'route', { route: '#route', started: '#route li:nth-child(2)', now: '#route li:nth-child(4)', game: '#route li:nth-child(6)' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await seed(page, 8); await page.reload();
  await page.waitForSelector('#stop-title:text("Log hunt")');
  await still(page, 's08', { filter: '.panel-filter input', log: '.sc-scroll', prompt: '.stop-prompt' });
  await page.fill('.panel-filter input', '203.0.113.66');
  await page.locator('.sc-line[data-key="L159"]').scrollIntoViewIfNeeded();
  await still(page, 's08-filter', { filter: '.panel-filter input', count: '.panel-count', login: '.sc-line[data-key="L159"]' });
  await page.click('.sc-line[data-key="L159"]');
  await page.waitForTimeout(500);
  await still(page, 's08-found', { login: '.sc-line[data-key="L159"]', count: '.stop-count', hud: '#hudScore' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await seed(page, 15); await page.reload();
  await page.waitForSelector('.rb-card');
  await still(page, 's14', { cards: '.rb-cards', slots: '.rb-slots', test: '.rb-test', submit: '.rb-submit' });
  await page.click('.rb-card[data-card="D"]'); await page.click('.rb-slot[data-slot="0"]');
  await page.click('.rb-card[data-card="A"]'); await page.click('.rb-slot[data-slot="1"]');
  await page.click('.rb-test');
  await still(page, 's14-test', { slots: '.rb-slots', results: '.rb-results', bad: '.rb-results tr.bad' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await seed(page, 17); await page.reload();
  await page.waitForSelector('.mg-intro'); await page.click('.mg-start', { timeout: 30000 });
  const { ZONES } = await import('../../js/games/zones-run.js');
  for (const d of ZONES.devices.slice(0, 7)) { await page.click(`.zn-tray [data-dev="${d.id}"]`); await page.click(`.zn-zone[data-zone="${d.zone}"]`); }
  await still(page, 'zones', { tray: '.zn-tray', zones: '.zn-zones' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await seed(page, 18); await page.reload();
  await page.waitForSelector('.mg-intro'); await page.click('.mg-start', { timeout: 30000 });
  await page.click('.ir-opt[data-card="pay"]');
  await still(page, 'ir-wrong', { map: '.ir-map', result: '.ir-result' });
  await page.click('.ir-next'); await page.click('.ir-opt[data-card="isolate"]');
  await still(page, 'ir-right', { map: '.ir-map', result: '.ir-result' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME); await seed(page, 11); await page.reload();
  await page.waitForSelector('.mg-intro');
  await still(page, 'ddos-intro', { start: '.mg-start' });
  await page.click('.mg-start', { timeout: 30000 });
  await page.click('.dd-card[data-card="scrub"]'); await page.click('.dd-slot[data-slot="edge"]');
  await still(page, 'ddos-plan', { monitor: '.dd-monitor', edge: '.dd-slot[data-slot="edge"]', tray: '.dd-tray', go: '.dd-go' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(GAME);
  await page.evaluate(({ results }) => {
    localStorage.clear();
    localStorage.setItem('santa-flight-v2', JSON.stringify({ team: 'Elf Squad', start: Date.now() - 2290000, results, pendings: {}, current: null, errors: [], finishedAt: null }));
  }, { results: ROUTE.map((p, i) => ({ id: p.id, points: Math.round(p.max * [1, .8, .9, .7, 1][i % 5]), skipped: false, hints: i % 6 === 0 ? 1 : 0 })) });
  await page.reload();
  await page.waitForSelector('#finish:not([hidden])', { timeout: 20000 });
  await still(page, 'finish', { code: '#fCode', score: '#fScore', copy: '#copyCode' });
  await ctx.close();
}
{
  const { ctx, page } = await stillPage();
  await page.goto(new URL('instructor.html', GAME).href);
  await page.fill('#pinInput', process.env.INSTRUCTOR_PIN ?? ''); await page.click('#pinGate button');
  await page.waitForSelector('.itabs');
  await page.waitForTimeout(1200);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(800);
  await still(page, 'route-slide', { legs: '#routeLegs' });
  await ctx.close();
}

// ---------- clips (real time, with motion) ----------
await clip('takeoff', 9, async (page) => {
  await page.goto(GAME); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForTimeout(1600);
  await page.fill('#teamName', 'Elf Squad');
}, async (page) => { await page.waitForTimeout(700); await page.click('#regForm button'); });

await clip('firewall', 14, async (page) => {
  await page.goto(GAME); await seed(page, 5); await page.reload();
  await page.waitForSelector('.mg-intro', { timeout: 20000 }); await page.click('.mg-start', { timeout: 30000 });
  await page.waitForTimeout(2500);
}, async (page) => {
  const t0 = Date.now();
  while (Date.now() - t0 < 13000) {
    const id = await page.locator('.pk.next:not([data-stamp])').first().getAttribute('data-id', { timeout: 100 }).catch(() => null);
    const p = id && FIREWALL.packets[Number(id) - 1];
    if (p) {
      const box = await page.locator('.pk.next').boundingBox().catch(() => null);
      if (box && box.x < 1100) { await page.click(p.verdict === 'allow' ? '.fw-allow' : '.fw-block'); await page.waitForTimeout(300); }
    }
    await page.waitForTimeout(120);
  }
});

await clip('ddos', 10, async (page) => {
  await page.goto(GAME); await seed(page, 11); await page.reload();
  await page.waitForSelector('.mg-intro', { timeout: 20000 }); await page.click('.mg-start', { timeout: 30000 });
  await page.click('.dd-card[data-card="scrub"]'); await page.click('.dd-slot[data-slot="edge"]');
}, async (page) => { await page.waitForTimeout(800); await page.click('.dd-go'); });

await clip('ir', 9, async (page) => {
  await page.goto(GAME); await seed(page, 18); await page.reload();
  await page.waitForSelector('.mg-intro', { timeout: 20000 }); await page.click('.mg-start', { timeout: 30000 });
}, async (page) => {
  await page.waitForTimeout(1200); await page.click('.ir-opt[data-card="pay"]');
  await page.waitForTimeout(2600); await page.click('.ir-next');
  await page.waitForTimeout(900); await page.click('.ir-opt[data-card="isolate"]');
});

await writeFile(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
await browser.close();
console.log('done:', Object.keys(manifest).length, 'items');
