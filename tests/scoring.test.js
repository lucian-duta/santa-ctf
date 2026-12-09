import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spotPoints, FIX_POINTS, SCENE_COUNT, MAX_SCORE } from '../js/scoring.js';

test('spot points by wrong clicks', () => {
  assert.equal(spotPoints(0, false), 100);
  assert.equal(spotPoints(1, false), 70);
  assert.equal(spotPoints(2, false), 50);
  assert.equal(spotPoints(3, true), 30);
});

test('revealed is always 30', () => assert.equal(spotPoints(0, true), 30));

test('constants', () => {
  assert.equal(FIX_POINTS, 50);
  assert.equal(SCENE_COUNT, 16);
  assert.equal(MAX_SCORE, 2400);
});
