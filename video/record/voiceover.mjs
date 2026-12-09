// Voice-over helper for ElevenLabs (or any one-take recording).
//
//   node record/voiceover.mjs script            writes VOICEOVER-elevenlabs.txt: the whole script in one block,
//                                               with a 3-second pause tag between scenes, ready to paste
//   node record/voiceover.mjs split full.mp3    cuts one recording into public/voiceover/s01.mp3 … s11.mp3
//                                               at the 10 longest pauses
//
// The scene text always comes from VOICEOVER.md, so edit the script there and re-run `script`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PAUSE = '<break time="3.0s" />';

function scenes() {
  const md = readFileSync(path.join(root, 'VOICEOVER.md'), 'utf8');
  const out = [];
  for (const block of md.split(/^## /m).slice(1)) {
    const name = block.match(/^(s\d\d)\.mp3/)?.[1];
    const text = block.split('\n').filter((l) => l.startsWith('>')).map((l) => l.replace(/^>\s?/, '')).join(' ').trim();
    if (name && text) out.push({ name, text });
  }
  return out;
}

function writeScript() {
  const list = scenes();
  const file = path.join(root, 'VOICEOVER-elevenlabs.txt');
  writeFileSync(file, list.map((s) => s.text).join(`\n\n${PAUSE}\n\n`) + '\n');
  console.log(`Wrote ${file}: ${list.length} scenes, ${list.length - 1} pauses.`);
}

function split(input) {
  if (!input) throw new Error('Usage: node record/voiceover.mjs split <recording.mp3>');
  const list = scenes();
  const need = list.length - 1;
  const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  const duration = Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', input]).toString());

  // Find silences of at least 1.2s, then keep the `need` longest ones: those are the scene breaks.
  const stderr = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -i "$1" -af silencedetect=noise=-38dB:d=1.2 -f null - 2>&1', 'sh', input], { encoding: 'utf8' });
  const starts = [...stderr.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const ends = [...stderr.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)].map((m) => ({ end: Number(m[1]), dur: Number(m[2]) }));
  const gaps = ends.map((e, i) => ({ start: starts[i], end: e.end, dur: e.dur }))
    .filter((g) => g.start > 0.3 && g.end < duration - 0.3);   // not the silence at the very start or end
  if (gaps.length < need) {
    throw new Error(`Found only ${gaps.length} pauses but need ${need}. Check every scene break has its pause (3 seconds).`);
  }
  const breaks = gaps.sort((a, b) => b.dur - a.dur).slice(0, need).sort((a, b) => a.start - b.start);

  // Cut each scene with half a second of the pause kept at either end.
  const outDir = path.join(root, 'public', 'voiceover');
  mkdirSync(outDir, { recursive: true });
  const bounds = [0, ...breaks.flatMap((g) => [g.start, g.end]), duration];
  for (const [i, s] of list.entries()) {
    const from = Math.max(0, bounds[i * 2] - (i ? 0.5 : 0));
    const to = Math.min(duration, bounds[i * 2 + 1] + 0.5);
    ff(['-i', input, '-ss', from.toFixed(3), '-to', to.toFixed(3), '-ac', '1', '-c:a', 'libmp3lame', '-q:a', '2', path.join(outDir, `${s.name}.mp3`)]);
    console.log(`${s.name}.mp3  ${(to - from).toFixed(1)}s   "${s.text.slice(0, 50)}…"`);
  }
  console.log(`\nDone: ${list.length} files in ${outDir}. Play a couple to check each starts with the right words.`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'script') writeScript();
else if (cmd === 'split') split(arg);
else console.log('Usage: node record/voiceover.mjs script | split <recording.mp3>');
