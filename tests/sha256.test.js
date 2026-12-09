import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { sha256Hex } from '../js/sha256.js';

test('abc vector', () =>
  assert.equal(sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'));

test('matches node for utf-8 and long input', () => {
  for (const s of ['', 'Élf Squad 🎅', 'x'.repeat(1000)])
    assert.equal(sha256Hex(s), createHash('sha256').update(s, 'utf8').digest('hex'));
});
