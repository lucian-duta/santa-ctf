import { test } from 'node:test';
import assert from 'node:assert/strict';
import { escapeHtml } from '../js/instructor.js';

test('escapeHtml neutralises markup', () =>
  assert.equal(escapeHtml('<b>"x"&\'</b>'), '&lt;b&gt;&quot;x&quot;&amp;&#39;&lt;/b&gt;'));

test('escapeHtml handles non-strings', () => assert.equal(escapeHtml(42), '42'));
