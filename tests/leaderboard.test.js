import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeScore } from '../js/scorecode.js';
import { extractCodes, rankCodes } from '../js/leaderboard.js';

const A = encodeScore({ t: 'Elves', p: 900, n: 16, s: 9, f: 6, e: 2000, d: 1, h: 0, k: 0 });
const A2 = encodeScore({ t: ' elves ', p: 1200, n: 16, s: 12, f: 8, e: 2500, d: 2, h: 0, k: 0 });
const B = encodeScore({ t: 'Reindeer', p: 1200, n: 16, s: 12, f: 8, e: 1800, d: 3, h: 0, k: 0 });
const C = encodeScore({ t: 'Grinches', p: 1200, n: 16, s: 12, f: 8, e: 1800, d: 4, h: 0, k: 0 });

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
  const first = encodeScore({ t: 'Elves', p: 500, n: 6, s: 6, f: 1, e: 1000, d: 2_000_000, h: 0, k: 0 });
  const later = encodeScore({ t: 'Elves', p: 900, n: 9, s: 9, f: 1, e: 1500, d: 2_500_000, h: 0, k: 0 });
  const { ranked } = rankCodes([first, later]);
  assert.deepEqual(ranked.map((r) => [r.p, r.sameName]), [[900, false]]);
});

test('scores the game cannot produce are not counted', () => {
  const bad = [{ p: 99999 }, { p: -50 }, { p: 1234.5 }, { n: 25 }, { s: 20, n: 16 }, { e: -3 }]
    .map((x) => encodeScore({ t: 'Forged', p: 100, n: 16, s: 12, f: 8, e: 1800, d: 9, h: 0, k: 0, ...x }));
  const r = rankCodes(bad);
  assert.equal(r.ranked.length, 0);
  assert.ok(r.rejected.every((x) => x.reason === 'impossible'));
});

test('exact tie shares rank', () => assert.deepEqual(rankCodes([B, C]).ranked.map((r) => r.rank), [1, 1]));

test('rank after a shared rank skips', () => {
  const D = encodeScore({ t: 'Snowmen', p: 100, n: 2, s: 1, f: 0, e: 300, d: 5, h: 0, k: 0 });
  assert.deepEqual(rankCodes([B, C, D]).ranked.map((r) => r.rank), [1, 1, 3]);
});

test('tampered listed, not ranked', () => {
  const bad = A.replace(/.$/, (c) => (c === '0' ? '1' : '0'));
  const r = rankCodes([bad, B]);
  assert.equal(r.ranked.length, 1);
  assert.equal(r.rejected[0].reason, 'tampered');
});
