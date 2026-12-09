import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeScore, decodeScore, CODE_RE } from '../js/scorecode.js';

const sample = { t: 'Élf "Squad" <b>🎅', p: 1730, n: 16, s: 14, f: 12, e: 2311, d: 1765280000000 };

test('round trip with unicode', () => {
  const r = decodeScore(encodeScore(sample));
  assert.equal(r.ok, true);
  assert.deepEqual(r.data, sample);
});

test('format', () => assert.match(encodeScore(sample), /^SANTA-[A-Za-z0-9_-]+\.[0-9a-f]{10}$/));

test('CODE_RE finds a whole code', () => {
  const c = encodeScore(sample);
  assert.deepEqual(`x ${c}.`.match(CODE_RE), [c]);
});

test('edited payload is tampered', () => {
  const sig = encodeScore(sample).split('.')[1];
  const forged = encodeScore({ ...sample, p: 2400 }).split('.')[0] + '.' + sig;
  const r = decodeScore(forged);
  assert.deepEqual([r.ok, r.reason], [false, 'tampered']);
});

test('garbage is format error', () => assert.equal(decodeScore('SANTA-!!!.zz').reason, 'format'));

test('zero scenes is valid', () =>
  assert.equal(decodeScore(encodeScore({ ...sample, p: 0, n: 0, s: 0, f: 0 })).ok, true));
