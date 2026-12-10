import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { icon, ICON_PATHS } from '../js/icons.js';

const files = (dir) => readdirSync(dir).flatMap((f) => { const p = join(dir, f); return statSync(p).isDirectory() ? files(p) : [p]; });
const source = [...files('js'), 'index.html', 'instructor.html', ...files('video/src')].filter((f) => /\.(js|html|tsx?)$/.test(f));
// Emoji and pictographic symbols (arrows like → in text are typography, not icons, so they're allowed).
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}]/u;

test('no emoji are used as icons anywhere: the game, instructor page and video use the Lucide icon set', () => {
  for (const f of source) {
    readFileSync(f, 'utf8').split('\n').forEach((line, i) => assert.ok(!EMOJI.test(line), `${f}:${i + 1} uses an emoji: ${line.trim().slice(0, 80)}`));
  }
});

test('every icon the code asks for exists', () => {
  for (const f of source) for (const [, name] of readFileSync(f, 'utf8').matchAll(/icon\(\s*'([a-z0-9-]+)'/g)) assert.ok(name in ICON_PATHS, `${f}: unknown icon ${name}`);
});

test('icon() gives decorative inline SVG that follows the text colour', () => {
  const svg = icon('check');
  assert.match(svg, /^<svg class="ico"[^>]*stroke="currentColor"[^>]*aria-hidden="true"/);
  assert.throws(() => icon('nope'));
});
