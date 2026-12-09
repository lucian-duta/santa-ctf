import { test } from 'node:test';
import assert from 'node:assert/strict';
import { decode } from '../js/panels.js';

test('decodes Base64 to text', () => assert.equal(decode('base64', ' c2FudGE6Y2hyaXN0bWFz '), 'santa:christmas'));
test('decodes Base64 without padding', () => assert.equal(decode('base64', 'c2FudGE'), 'santa'));
test('decodes hex with spaces and 0x', () => assert.equal(decode('hex', '0x4e 0x50 7b'), 'NP{'));
test('rejects bad Base64', () => assert.throws(() => decode('base64', 'not base64!'), /Base64/));
test('rejects odd hex', () => assert.throws(() => decode('hex', 'abc'), /hex/));
test('decodes a pasted Authorization header, not just the encoded part', () => {
  assert.equal(decode('base64', 'Authorization: Basic c2FudGE6Y2hyaXN0bWFz'), 'santa:christmas');
  assert.equal(decode('base64', 'Basic c2FudGE6Y2hyaXN0bWFz'), 'santa:christmas');
});
