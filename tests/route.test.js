import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ROUTE, LEGS } from '../js/route.js';
import { MAX_SCORE } from '../js/scoring.js';

test('19 parts in order', () => {
  assert.equal(ROUTE.length, 19);
  assert.deepEqual(ROUTE.map((p) => p.id), ['s01', 's02', 's03', 's04', 's05', 'fw', 's06', 's07', 's08', 's09', 's10', 'ddos', 's11', 's12', 's13', 's14', 's15', 'zones', 'ir']);
});

test('maxima add up to 5850', () => {
  assert.equal(ROUTE.reduce((a, p) => a + p.max, 0), 5850);
  assert.equal(MAX_SCORE, 5850);
});

test('types and legs', () => {
  assert.deepEqual(ROUTE.filter((p) => p.type === 'game').map((p) => p.id), ['fw', 'ddos', 'zones', 'ir']);
  assert.deepEqual(LEGS.map((l) => l.first), [0, 6, 12]);
  assert.ok(ROUTE.every((p) => [1, 2, 3].includes(p.leg)));
});
