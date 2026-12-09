import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spotPoints, applyHints, FIX_POINTS_BY_LEG, HINT_PENALTY } from '../js/scoring.js';

test('spot points by wrong clicks', () => {
  assert.deepEqual([0, 1, 2, 5].map((w) => spotPoints(w, false)), [100, 70, 50, 50]);
  assert.equal(spotPoints(3, true), 30);
  assert.equal(spotPoints(0, true), 30);
});

test('fix points by leg', () => assert.deepEqual(FIX_POINTS_BY_LEG, { 1: 50, 2: 100, 3: 100 }));

test('hint penalty rounds to whole points', () => {
  assert.equal(HINT_PENALTY, 0.25);
  assert.equal(applyHints(270, 1), 203);
  assert.equal(applyHints(400, 2), 200);
  assert.equal(applyHints(150, 1), 113);
  assert.equal(applyHints(150, 0), 150);
});
