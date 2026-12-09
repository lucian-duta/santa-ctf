import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeScore } from '../js/scorecode.js';
import { extractCodes, rankCodes } from '../js/leaderboard.js';
import { run } from './fixtures.js';
import { ROUTE } from '../js/route.js';

const NOW = Date.now();
const A = encodeScore(run({ t: 'Elves', p: 900, e: 2000, d: NOW - 100_000 }));
const A2 = encodeScore(run({ t: ' elves ', p: 1200, e: 2500, d: NOW - 200_000 }));
const B = encodeScore(run({ t: 'Reindeer', p: 1200, e: 1800, d: NOW - 300_000 }));
const C = encodeScore(run({ t: 'Grinches', p: 1200, e: 1800, d: NOW - 400_000 }));

test('extract from chat text with punctuation', () =>
  assert.deepEqual(extractCodes(`Team Elves: ${A}!\nfrom us -> (${B}).`), [A, B]));

test('extract line-wrapped code', () =>
  assert.deepEqual(extractCodes(B.slice(0, 20) + '\n' + B.slice(20)), [B]));

test('extract ignores repeats', () => assert.deepEqual(extractCodes(`${A} ${A}`), [A]));

test('different runs under the same name are all listed and flagged, never silently merged', () => {
  const { ranked } = rankCodes([A, A2, B]);
  assert.deepEqual(ranked.map((r) => [r.rank, r.t, r.p, r.sameName]), [[1, 'Reindeer', 1200, false], [2, ' elves ', 1200, true], [3, 'Elves', 900, true]]);
});

test('the same run sent twice (same name and start) counts once, best kept', () => {
  const first = encodeScore(run({ t: 'Elves', p: 500, e: 1000, d: NOW - 500_000 }));
  const later = encodeScore(run({ t: 'Elves', p: 900, e: 1500, d: NOW }));
  const { ranked } = rankCodes([first, later]);
  assert.deepEqual(ranked.map((r) => [r.p, r.sameName]), [[900, false]]);
});

test('scores the game cannot produce are not counted', () => {
  const base = run({ t: 'Forged', p: 1200, e: 1800, d: NOW });
  const part = (i, v) => base.r.map((x, k) => (k === i ? v : x));
  const bad = [{ p: 99999 }, { p: -50 }, { p: 1234.5 }, { n: 25 }, { s: 20 }, { r: part(0, [149, 0]), p: 1199 }, { r: part(0, [500, 0]), p: 1550 }]
    .map((x) => encodeScore({ ...base, ...x }));
  const r = rankCodes(bad, NOW);
  assert.equal(r.ranked.length, 0);
  assert.ok(r.rejected.every((x) => x.reason === 'impossible'));
});

test('exact tie shares rank', () => assert.deepEqual(rankCodes([B, C]).ranked.map((r) => r.rank), [1, 1]));

test('rank after a shared rank skips', () => {
  const D = encodeScore(run({ t: 'Snowmen', p: 100, e: 300, d: NOW - 500_000 }));
  assert.deepEqual(rankCodes([B, C, D]).ranked.map((r) => r.rank), [1, 1, 3]);
});

test('tampered listed, not ranked', () => {
  const bad = A.replace(/.$/, (c) => (c === '0' ? '1' : '0'));
  const r = rankCodes([bad, B]);
  assert.equal(r.ranked.length, 1);
  assert.equal(r.rejected[0].reason, 'tampered');
});

test('a believable but too-fast run is ranked with a flag for the instructor to check', () => {
  const fast = encodeScore(run({ t: 'Speedy', p: 2950, e: 200, d: NOW }));
  const { ranked } = rankCodes([fast], NOW);
  assert.equal(ranked.length, 1);
  assert.ok(ranked[0].flags.some((m) => /faster/.test(m)));
});

test('two different codes for the same run are flagged with both scores, never silently merged', () => {
  const real = run({ t: 'Tinsel Hackers', p: 1200, e: 1800, d: NOW });
  const edited = { ...real, r: real.r.map((x) => x), p: 1350 };
  const i = edited.r.findIndex((x, k) => x === null && ROUTE[k].type === 'stop');
  edited.r[i] = [150, 0]; edited.n++; edited.s++;
  const { ranked } = rankCodes([encodeScore(real), encodeScore(edited)], NOW);
  assert.equal(ranked.length, 1);
  assert.ok(ranked[0].flags.some((m) => /two different codes/.test(m) && /1,?200/.test(m) && /1,?350/.test(m)));
});

test('a cut-off code is reported as incomplete instead of vanishing', async () => {
  const { incompleteCodes } = await import('../js/leaderboard.js');
  const c = encodeScore(run({ t: 'Cut', p: 300, d: NOW }));
  assert.deepEqual(incompleteCodes(`here: ${c.slice(0, 40)}`), [c.slice(0, 40)]);
  assert.deepEqual(incompleteCodes(`here: ${c}`), []);
});
