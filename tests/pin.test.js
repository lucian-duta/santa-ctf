import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pbkdf2Sync } from 'node:crypto';
import { checkPin, PIN_HASH } from '../js/pin.js';

// The real PIN is never in the repo: these tests use a made-up one against its own fingerprint.
const fake = pbkdf2Sync('123456', 'santa-ctf-instructor', 300000, 32, 'sha256').toString('hex');

test('the right PIN matches its fingerprint, a wrong one does not', async () => {
  assert.equal(await checkPin('123456', fake), true);
  assert.equal(await checkPin('123457', fake), false);
  assert.equal(await checkPin('', fake), false);
});

test('spaces around the PIN are ignored', async () => assert.equal(await checkPin(' 123456 ', fake), true));

test('the stored fingerprint is a 64-hex PBKDF2 hash, not a PIN', () => assert.match(PIN_HASH, /^[0-9a-f]{64}$/));
