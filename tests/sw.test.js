import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const list = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? list(p) : [p]; });
const sw = readFileSync('sw.js', 'utf8');
const precache = JSON.parse(/const PRECACHE = (\[[\s\S]*?\]);/.exec(sw)[1].replace(/'/g, '"').replace(/,\s*\]/, ']'));

test('every file the game and instructor page need is kept for offline use', () => {
  for (const f of ['index.html', 'instructor.html', 'css/style.css', ...list('js')]) assert.ok(precache.includes(`./${f}`), `${f} missing from sw.js PRECACHE`);
  assert.ok(precache.includes('./'), 'the bare game address');
});

test('the big video is not precached (it streams when online)', () => assert.ok(!precache.some((f) => f.endsWith('.mp4'))));

test('every listed file exists (one missing file would stop the browser keeping any of them)', async () => {
  const { existsSync } = await import('node:fs');
  for (const f of precache) if (f !== './') assert.ok(existsSync(f.slice(2)), `${f} does not exist`);
});
