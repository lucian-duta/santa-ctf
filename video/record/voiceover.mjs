// Voice-over helper for ElevenLabs (or any one-take recording).
//
//   node record/voiceover.mjs script            writes VOICEOVER-elevenlabs.txt: the whole script in one block,
//                                               with a 3-second pause tag between scenes, ready to paste
//   node record/voiceover.mjs split a.mp3 [b.mp3] cuts the recording (or its parts, in order) into
//                                               public/voiceover/s01.mp3 … s11.mp3 at the 10 longest pauses
//
// The scene text always comes from VOICEOVER.md, so edit the script there and re-run `script`.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { tmpdir } from 'node:os';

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

function split(inputs) {
  if (!inputs.length) throw new Error('Usage: node record/voiceover.mjs split <recording.mp3> [part2.mp3 …]');
  const list = scenes();
  const ff = (args) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['ignore', 'pipe', 'pipe'] });
  const probe = (f) => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString());

  // Several parts (e.g. ElevenLabs v3 in two halves): join them with a second of silence in between.
  let input = inputs[0];
  if (inputs.length > 1) {
    input = path.join(tmpdir(), `voiceover-joined-${process.pid}.wav`);
    const args = inputs.flatMap((f) => ['-i', f]);
    const chain = inputs.map((_, i) => `[${i}:a]aresample=44100,aformat=channel_layouts=mono,apad=pad_dur=1[a${i}]`).join(';');
    ff([...args, '-filter_complex', `${chain};${inputs.map((_, i) => `[a${i}]`).join('')}concat=n=${inputs.length}:v=0:a=1[out]`, '-map', '[out]', input]);
  }
  const duration = probe(input);

  // Every pause of 0.3 seconds or more is a candidate scene break.
  const log = execFileSync('sh', ['-c', 'ffmpeg -hide_banner -i "$1" -af silencedetect=noise=-38dB:d=0.3 -f null - 2>&1', 'sh', input], { encoding: 'utf8' });
  const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  const gaps = [...log.matchAll(/silence_end: ([\d.]+) \| silence_duration: ([\d.]+)/g)]
    .map((m, i) => ({ start: starts[i], end: Number(m[1]), dur: Number(m[2]) }))
    .filter((g) => g.start > 0.3 && g.end < duration - 0.3);

  // The scene breaks are the 10 longest pauses: 3 seconds in a Multilingual v2 recording of VOICEOVER-elevenlabs.txt,
  // a double [long pause] in a v4 recording of elevenlabs-v4-one-paste.txt (whose pauses inside scenes are only "…").
  // Only trust them if they stand clearly apart from every other pause; otherwise stop rather than cut mid-sentence.
  const size = list.map((s) => s.text.length);
  const total = size.reduce((a, b) => a + b, 0);
  const longest = [...gaps].sort((a, b) => b.dur - a.dur);
  const need = list.length - 1;
  const weakest = longest[need - 1]?.dur ?? 0, next = longest[need]?.dur ?? 0;
  if (longest.length < need || weakest < 0.7 || weakest < next * 1.25) {
    throw new Error(`The ${need} scene breaks don't stand out from the other pauses (shortest break ${weakest.toFixed(2)}s, `
      + `longest other pause ${next.toFixed(2)}s), so I can't split this safely. Regenerate it, or generate one file per scene.`);
  }
  const breaks = longest.slice(0, need).sort((a, b) => a.start - b.start);

  // Cut each scene with up to half a second of its pauses kept at either end.
  const outDir = path.join(root, 'public', 'voiceover');
  mkdirSync(outDir, { recursive: true });
  const warn = [];
  for (const [i, s] of list.entries()) {
    const from = i ? Math.max(breaks[i - 1].start, breaks[i - 1].end - 0.5) : 0;
    const to = i < breaks.length ? Math.min(breaks[i].end, breaks[i].start + 0.5) : duration;
    ff(['-i', input, '-ss', from.toFixed(3), '-to', to.toFixed(3), '-ac', '1', '-c:a', 'libmp3lame', '-q:a', '2', path.join(outDir, `${s.name}.mp3`)]);
    const expected = (size[i] / total) * duration, ratio = (to - from) / expected;
    if ((ratio < 0.5 || ratio > 2) && Math.abs(to - from - expected) > 3) warn.push(s.name);
    console.log(`${s.name}.mp3  ${(to - from).toFixed(1)}s (expected about ${expected.toFixed(1)}s)  "${s.text.slice(0, 45)}…"`);
  }
  console.log(`\nDone: ${list.length} files in ${outDir}.`);
  if (warn.length) console.log(`Check these by ear, their length looks off: ${warn.join(', ')}`);
  else console.log('Every length looks right. Still play a couple to check each starts with the right words.');
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'script') writeScript();
else if (cmd === 'split') split(args);
else console.log('Usage: node record/voiceover.mjs script | split <recording.mp3>');
