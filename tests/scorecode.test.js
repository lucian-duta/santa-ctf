import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeScore, decodeScore, CODE_RE } from '../js/scorecode.js';

const sample = { t: 'Élf "Squad" <b>🎅', p: 1730, n: 19, s: 14, f: 3, e: 2311, d: 1765280000000, h: 2, k: 1, x: 0, r: [[150, 0], [-1, 0], null] };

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

test('a code without the part-by-part breakdown is a format error', async () => {
  const { sha256Hex } = await import('../js/sha256.js');
  const json = JSON.stringify({ t: 'A', p: 1, n: 1, s: 1, f: 1, e: 1, d: 1, h: 0, k: 0, x: 0 });
  const b64 = Buffer.from(json).toString('base64url');
  assert.equal(decodeScore(`SANTA-${b64}.${sha256Hex(json + '|sleighbells').slice(0, 10)}`).reason, 'format');
});

test('missing v2 keys is a format error', async () => {
  const { sha256Hex } = await import('../js/sha256.js');
  const json = JSON.stringify({ t: 'A', p: 1, n: 1, s: 1, f: 1, e: 1, d: 1 });
  const b64 = Buffer.from(json).toString('base64url');
  assert.equal(decodeScore(`SANTA-${b64}.${sha256Hex(json + '|sleighbells').slice(0, 10)}`).reason, 'format');
});
