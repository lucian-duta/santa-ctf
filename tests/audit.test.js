import { test } from 'node:test';
import assert from 'node:assert/strict';
import { possibleScore, auditRun } from '../js/audit.js';
import { ROUTE } from '../js/route.js';

const NOW = Date.UTC(2026, 11, 10, 15, 0);
// A believable finished run: every part played, perfect except a hint on s01; 50 minutes.
const r = ROUTE.map((p) => [p.max, 0]);
r[0] = [113, 1];
const good = { t: 'Elves', p: r.reduce((a, [x]) => a + x, 0), n: 19, s: 19, f: 4, e: 3000, d: NOW - 60_000, h: 1, k: 0, x: 0, r };

test('every part can reach its maximum, and 0', () => {
  for (const p of ROUTE) { assert.ok(possibleScore(p.id, p.max, 0), p.id); assert.ok(possibleScore(p.id, 0, 0), p.id); }
});

test('stop scores follow the rules: finds, fix and hint penalty', () => {
  for (const v of [150, 120, 100, 80, 50, 30]) assert.ok(possibleScore('s01', v, 0), `s01 ${v}`);
  assert.equal(possibleScore('s01', 113, 1), true);        // 150 with one hint
  assert.equal(possibleScore('s01', 140, 0), false);
  assert.equal(possibleScore('s01', 150, 1), false);       // a hint always costs
  assert.equal(possibleScore('s14', 350, 0), true);        // rule builder: one extra test
  assert.equal(possibleScore('s14', 380, 0), false);
});

test('mini-game scores follow their rules', () => {
  assert.equal(possibleScore('fw', 295, 0), true);
  assert.equal(possibleScore('fw', 299, 0), false);
  assert.equal(possibleScore('ddos', 350, 0), true);       // three stopped, one half stopped
  assert.equal(possibleScore('ddos', 375, 0), false);
  assert.equal(possibleScore('ir', 260, 0), true);
  assert.equal(possibleScore('ir', 250, 0), false);
  assert.equal(possibleScore('zones', 335, 0), true);
});

test('a believable run passes cleanly', () => assert.deepEqual(auditRun(good, NOW), { impossible: [], suspicious: [] }));

test('totals that do not add up, or impossible part scores, are impossible', () => {
  assert.ok(auditRun({ ...good, p: good.p + 100 }, NOW).impossible.length);
  const bad = good.r.map((x) => [...x]); bad[1] = [149, 0];
  assert.ok(auditRun({ ...good, r: bad, p: good.p - 1 }, NOW).impossible.some((m) => /Something in the stable|s02/.test(m)));
  assert.ok(auditRun({ ...good, h: 5 }, NOW).impossible.length);
  assert.ok(auditRun({ ...good, n: 12 }, NOW).impossible.length);
});

test('too fast, another day, or an edited save are flagged for a check', () => {
  assert.ok(auditRun({ ...good, e: 240 }, NOW).suspicious.some((m) => /fast/.test(m)));
  assert.ok(auditRun({ ...good, d: NOW - 3 * 86_400_000 }, NOW).suspicious.some((m) => /day|ago/.test(m)));
  assert.ok(auditRun({ ...good, x: 1 }, NOW).suspicious.some((m) => /edited/.test(m)));
});

test('a stop where the team took a hint and then skipped passes the checks (hints still count)', async () => {
  const { createState } = await import('../js/state.js');
  const { decodeScore } = await import('../js/scorecode.js');
  const mem = new Map(); const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  let t = 0; const s = createState(store, () => t); s.register('Hinters');
  s.recordPart('s01', { points: 0, skipped: true, hints: 1 });   // what a stop reports after hint, then Skip
  s.recordPart('s02', { points: 150 });
  t = 600_000;
  const d = decodeScore(s.finish()).data;
  assert.deepEqual(auditRun(d, d.d).impossible, []);
});
