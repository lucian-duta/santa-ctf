import { test } from 'node:test';
import assert from 'node:assert/strict';
import { STOPS, PRACTICE } from '../js/stops/index.js';
import { ROUTE } from '../js/route.js';

const routeStops = ROUTE.filter((p) => p.type === 'stop');

test('every stop in STOPS is on the route with the right leg', () => {
  for (const s of Object.values(STOPS)) {
    const r = routeStops.find((p) => p.id === s.id);
    assert.ok(r, `${s.id} not on route`);
    assert.equal(s.leg, r.leg, s.id);
  }
});

for (const s of [...Object.values(STOPS), PRACTICE]) {
  test(`stop ${s.id} well-formed`, () => {
    if (s.kind !== 'rules') {
      for (const p of s.problems) assert.ok(s.art.includes(`data-hot="${p.id}"`), `${s.id}: no hotspot for ${p.id}`);
      const decoys = (s.art.match(/data-hot="decoy"/g) || []).length;
      assert.ok(decoys >= (s.panels?.includes('filter') ? 10 : 2), `${s.id}: ${decoys} decoys`);
      assert.ok([3, 6].includes(s.revealAfter), `${s.id}: revealAfter`);
      for (const p of s.problems) if (p.gate) {
        assert.ok(p.gate.options.length >= 3 && p.gate.answer >= 0 && p.gate.answer < p.gate.options.length);
      }
    }
    assert.equal(s.hints.length, s.leg === 1 ? 1 : 2, `${s.id}: hints`);
    if (s.kind !== 'rules') {
      assert.ok(s.fix.options.length >= 3 && s.fix.options.length <= 4, `${s.id}: options`);
      assert.ok(Number.isInteger(s.fix.answer) && s.fix.answer >= 0 && s.fix.answer < s.fix.options.length);
    }
    assert.ok(['1', '2', '3', '4', '5'].includes(s.domain) && s.objective.startsWith(s.domain + '.'));
    for (const k of ['title', 'prompt', 'why', 'answerKey', 'topic', 'domainName']) assert.ok(s[k]?.trim(), `${s.id}: ${k}`);
    const text = [s.title, s.prompt, s.why, s.fix.question, ...s.fix.options, ...s.hints].join(' ');
    assert.doesNotMatch(text, /\b(flag|CTF|payload)\b/i);
  });
}

test('fix answers vary', () => assert.ok(new Set(Object.values(STOPS).map((s) => s.fix.answer)).size >= 3));

test('s15 hashes are valid SHA-256 strings that differ in exactly 2 characters', () => {
  const [pub, dl] = [...STOPS.s15.art.matchAll(/class="sc-mono sc-hash">([^<]+)</g)].map((m) => m[1]);
  assert.match(pub, /^[0-9a-f]{64}$/);
  assert.match(dl, /^[0-9a-f]{64}$/);
  assert.equal([...pub].filter((c, i) => c !== dl[i]).length, 2);
});
