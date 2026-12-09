import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, PRACTICE } from '../js/scenes.js';

test('16 scenes, unique ids s01..s16', () =>
  assert.deepEqual(SCENES.map((s) => s.id), Array.from({ length: 16 }, (_, i) => 's' + String(i + 1).padStart(2, '0'))));

for (const s of [...SCENES, PRACTICE]) {
  test(`scene ${s.id} well-formed`, () => {
    assert.equal((s.art.match(/data-hot="correct"/g) || []).length, 1);
    assert.ok((s.art.match(/data-hot="decoy"/g) || []).length >= 2);
    assert.ok(s.fix.options.length >= 3 && s.fix.options.length <= 4);
    assert.ok(Number.isInteger(s.fix.answer) && s.fix.answer >= 0 && s.fix.answer < s.fix.options.length);
    assert.ok(['1', '2', '3', '4', '5'].includes(s.domain) && s.objective.startsWith(s.domain + '.'));
    for (const k of ['title', 'prompt', 'why', 'answerKey', 'topic', 'domainName']) assert.ok(s[k]?.trim(), k);
    assert.doesNotMatch(s.title + s.prompt + s.why + s.fix.question + s.fix.options.join(' '), /\b(flag|CTF|payload)\b/i);
  });
}

test('answers not all in the same slot', () => assert.ok(new Set(SCENES.map((s) => s.fix.answer)).size >= 3));
