import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createStopRun } from '../js/stop-run.js';

const STOP = {
  leg: 3, revealAfter: 3,
  problems: [{ id: 'a' }, { id: 'b', gate: { answer: 1 } }, { id: 'c' }],
  hints: ['h1', 'h2'], fix: { answer: 2 },
};
const clean = (r) => { r.click('a'); r.click('b'); r.answerGate(1); r.click('c'); };

test('clean run scores 400', () => {
  const r = createStopRun(STOP);
  assert.deepEqual(r.click('a'), { event: 'found', problem: 'a', points: 100 });
  assert.equal(r.click('b').event, 'gate');
  assert.equal(r.phase, 'gate');
  assert.deepEqual(r.answerGate(1), { event: 'found', problem: 'b', points: 100 });
  r.click('c');
  assert.equal(r.phase, 'fix');
  assert.equal(r.chooseFix(2).event, 'right');
  assert.equal(r.phase, 'done');
  assert.equal(r.score(), 400);
  assert.deepEqual(r.result(), { points: 400, skipped: false, hints: 0 });
});

test('wrong clicks lower the next find, then reset', () => {
  const r = createStopRun(STOP);
  r.click('decoy', 'x');
  assert.equal(r.click('a').points, 70);
  assert.equal(r.wrongCount(), 0);
  r.click('b');
  assert.equal(r.answerGate(1).points, 100);
});

test('same decoy key counts once', () => {
  const r = createStopRun(STOP);
  r.click('decoy', 'x'); assert.equal(r.click('decoy', 'x').event, 'ignored');
  assert.equal(r.click('a').points, 70);
});

test('three distinct wrongs reveal the next unfound problem for 30', () => {
  const r = createStopRun(STOP);
  r.click('a');
  r.click('decoy', 'x'); r.click('decoy', 'y');
  assert.deepEqual(r.click('decoy', 'z'), { event: 'revealed', problem: 'b', points: 30 });
  assert.equal(r.phase, 'find');
  assert.deepEqual(r.foundIds(), ['a', 'b']);
  assert.equal(r.isRevealed('b'), true);
  assert.equal(r.click('c').points, 100);
});

test('gate: wrong answer counts as a wrong click; can reveal', () => {
  const r = createStopRun(STOP);
  r.click('b');
  assert.equal(r.answerGate(0).event, 'wrong');
  assert.equal(r.wrongCount(), 1);
  assert.equal(r.answerGate(1).points, 70);
  const r2 = createStopRun(STOP);
  r2.click('b'); r2.answerGate(0); r2.answerGate(2);
  assert.deepEqual(r2.answerGate(3), { event: 'revealed', problem: 'b', points: 30 });
  assert.equal(r2.phase, 'find');
});

test('clicks while a gate is open are ignored', () => {
  const r = createStopRun(STOP);
  r.click('b');
  assert.equal(r.click('a').event, 'ignored');
  assert.equal(r.click('decoy', 'q').event, 'ignored');
});

test('hints in order, then null; each takes 25%', () => {
  const r = createStopRun(STOP);
  assert.deepEqual(r.useHint(), { text: 'h1', index: 0 });
  assert.deepEqual(r.useHint(), { text: 'h2', index: 1 });
  assert.equal(r.useHint(), null);
  clean(r); r.chooseFix(2);
  assert.equal(r.score(), 200);
  assert.equal(r.hintsUsed(), 2);
  assert.equal(r.useHint(), null);
});

test('skip scores 0 even after finds', () => {
  const r = createStopRun(STOP);
  r.click('a'); r.skip();
  assert.equal(r.phase, 'skipped');
  assert.equal(r.score(), 0);
  assert.equal(r.click('c').event, 'ignored');
  assert.deepEqual(r.result(), { points: 0, skipped: true, hints: 0 });
});

test('fix is one try and only in fix phase', () => {
  const r = createStopRun(STOP);
  assert.equal(r.chooseFix(2).event, 'ignored');
  clean(r);
  assert.deepEqual(r.chooseFix(0), { event: 'wrong', answer: 2 });
  assert.equal(r.chooseFix(2).event, 'ignored');
  assert.equal(r.score(), 300);
});

test('snapshot restores mid-gate state exactly', () => {
  const r = createStopRun(STOP);
  r.useHint(); r.click('a'); r.click('decoy', 'x'); r.click('b'); r.answerGate(0);
  const r2 = createStopRun(STOP, JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(r2.phase, 'gate');
  assert.equal(r2.wrongCount(), 2);
  assert.equal(r2.hintsUsed(), 1);
  assert.equal(r2.click('decoy', 'x').event, 'ignored');
  assert.equal(r2.answerGate(1).points, 50);
  assert.equal(r2.score(), r2.score());
});

test('revealAfter 6: points drop to 30 after 3 wrongs, reveal only at 6', () => {
  const s = { leg: 2, revealAfter: 6, problems: [{ id: 'a' }, { id: 'b' }], hints: [], fix: { answer: 0 } };
  const r = createStopRun(s);
  for (const k of ['1', '2', '3', '4']) assert.equal(r.click('decoy', k).event, 'wrong');
  assert.equal(r.click('a').points, 30);
  for (const k of ['5', '6', '7', '8', '9']) assert.equal(r.click('decoy', k).event, 'wrong');
  assert.deepEqual(r.click('decoy', '10'), { event: 'revealed', problem: 'b', points: 30 });
  assert.equal(r.phase, 'fix');
});

test('leg 1 fix is worth 50', () => {
  const r = createStopRun({ leg: 1, revealAfter: 3, problems: [{ id: 'p' }], hints: ['h'], fix: { answer: 1 } });
  r.click('p'); r.chooseFix(1);
  assert.equal(r.score(), 150);
});

test('monkey: random legal play always ends in range and never throws', () => {
  let seed = 42;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2 ** 31; return seed % n; };
  for (let game = 0; game < 500; game++) {
    const r = createStopRun(STOP);
    let steps = 0;
    while (!['done', 'skipped'].includes(r.phase) && steps < 200) {
      steps++;
      const a = rnd(10);
      if (a === 0 && rnd(20) === 0) r.skip();
      else if (a === 1) r.useHint();
      else if (r.phase === 'gate') r.answerGate(rnd(4));
      else if (r.phase === 'fix') r.chooseFix(rnd(4));
      else r.click(['a', 'b', 'c', 'decoy'][rnd(4)], String(rnd(30)));
      const sc = r.score();
      assert.ok(sc >= 0 && sc <= 400, `score ${sc}`);
      assert.equal(r.banked(), sc);
    }
    assert.ok(['done', 'skipped'].includes(r.phase), `stuck in ${r.phase}`);
  }
});

test('hints are not offered once every problem is found (fix question), but are during a gate', () => {
  const r = createStopRun(STOP);
  r.click('a'); r.click('b');
  assert.equal(r.phase, 'gate');
  assert.ok(r.useHint());
  r.answerGate(1); r.click('c');
  assert.equal(r.phase, 'fix');
  assert.equal(r.useHint(), null);
  assert.equal(r.canHint(), false);
});

test('a wrong gate option counts once, even after a reload', () => {
  const r = createStopRun(STOP);
  r.click('b');
  assert.equal(r.answerGate(0).event, 'wrong');
  const r2 = createStopRun(STOP, JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(r2.answerGate(0).event, 'ignored');
  assert.equal(r2.wrongCount(), 1);
  assert.deepEqual(r2.triedGateOptions(), [0]);
});

test('a wrong click says how much it cost and what the next find is worth', () => {
  const r = createStopRun(STOP);
  assert.deepEqual(r.click('decoy', 'x'), { event: 'wrong', lost: 30, worth: 70, revealIn: 2 });
  assert.deepEqual(r.click('decoy', 'y'), { event: 'wrong', lost: 20, worth: 50, revealIn: 1 });
  r.click('a');
  r.click('b');
  assert.deepEqual(r.answerGate(0), { event: 'wrong', lost: 30, worth: 70, revealIn: 2 });
});

test('clicking a problem that is already found says so and costs nothing', () => {
  const r = createStopRun(STOP);
  r.click('a');
  assert.deepEqual(r.click('a'), { event: 'already', problem: 'a' });
  assert.equal(r.wrongCount(), 0);
});

test('with a late reveal, misses past the 30-point floor cost 0', () => {
  const r = createStopRun({ ...STOP, revealAfter: 6 });
  for (const k of ['1', '2', '3']) r.click('decoy', k);
  assert.deepEqual(r.click('decoy', '4'), { event: 'wrong', lost: 0, worth: 30, revealIn: 2 });
});
