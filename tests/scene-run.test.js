import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSceneRun } from '../js/scene-run.js';

const sc = { fix: { answer: 2 } };

test('clean spot + right fix', () => {
  const r = createSceneRun(sc);
  assert.deepEqual(r.clickHot('correct'), { event: 'spotted', points: 100 });
  assert.equal(r.clickHot('correct').event, 'ignored');
  assert.equal(r.chooseFix(2).event, 'right');
  assert.equal(r.chooseFix(0).event, 'ignored');
  assert.deepEqual(r.result(), { spot: 100, fixed: true, clean: true });
  assert.equal(r.phase, 'learn');
});

test('one wrong then correct = 70', () => {
  const r = createSceneRun(sc); r.clickHot('decoy');
  assert.equal(r.clickHot('correct').points, 70);
});

test('two wrong then correct = 50', () => {
  const r = createSceneRun(sc); r.clickHot('decoy'); r.clickHot('decoy');
  assert.equal(r.clickHot('correct').points, 50);
});

test('third wrong reveals for 30, not clean', () => {
  const r = createSceneRun(sc);
  assert.equal(r.clickHot('decoy').event, 'wrong');
  r.clickHot('decoy');
  assert.deepEqual(r.clickHot('decoy'), { event: 'revealed', points: 30 });
  assert.equal(r.phase, 'fix');
  assert.equal(r.chooseFix(1).event, 'wrong');
  assert.deepEqual(r.result(), { spot: 30, fixed: false, clean: false });
});

test('wrong fix reports the right answer', () => {
  const r = createSceneRun(sc); r.clickHot('correct');
  assert.deepEqual(r.chooseFix(0), { event: 'wrong', answer: 2 });
});

test('fix before spot ignored', () => assert.equal(createSceneRun(sc).chooseFix(2).event, 'ignored'));

test('same decoy clicked twice counts once', () => {
  const r = createSceneRun(sc);
  r.clickHot('decoy', 'a'); r.clickHot('decoy', 'a');
  assert.equal(r.clickHot('correct').points, 70);
});

test('different decoys each count', () => {
  const r = createSceneRun(sc);
  r.clickHot('decoy', 'a'); r.clickHot('decoy', 'b');
  assert.equal(r.clickHot('correct').points, 50);
});

test('resumes with wrong clicks from before a reload', () => {
  const r = createSceneRun(sc, { wrong: 2 });
  assert.equal(r.wrongCount(), 2);
  assert.equal(r.clickHot('correct').points, 50);
});
