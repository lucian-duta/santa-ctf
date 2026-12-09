import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRulesRun, evaluate, inCidr } from '../js/stops/rules-run.js';
import { STOPS } from '../js/stops/index.js';

const S14 = STOPS.s14;
const build = (ids) => { const r = createRulesRun(S14); ids.forEach((c) => assert.ok(r.add(c))); return r; };

test('CIDR matching', () => {
  assert.equal(inCidr('10.0.0.5', '10.0.0.5/32'), true);
  assert.equal(inCidr('10.0.0.77', '10.0.0.0/24'), true);
  assert.equal(inCidr('10.0.1.77', '10.0.0.0/24'), false);
  assert.equal(inCidr('198.51.100.7', '198.51.100.0/24'), true);
  assert.equal(inCidr('192.0.2.50', '0.0.0.0/0'), true);
  assert.equal(inCidr('10.200.3.4', '10.0.0.0/8'), true);
});

test('first match wins, default block', () => {
  assert.equal(evaluate([], S14.cards, '10.0.0.5'), 'block');
  assert.equal(evaluate(['D', 'A'], S14.cards, '10.0.0.5'), 'block');
  assert.equal(evaluate(['A', 'D'], S14.cards, '10.0.0.5'), 'allow');
});

for (const ids of [['A'], ['A', 'B'], ['B', 'A'], ['A', 'D'], ['A', 'B', 'D']]) {
  test(`passes: [${ids}]`, () => { const r = build(ids); assert.deepEqual(r.submit(), { pass: true, points: 400 }); assert.equal(r.score(), 400); });
}
for (const ids of [['D', 'A'], ['C'], ['A', 'C'], ['E', 'A'], []]) {
  test(`fails: [${ids}]`, () => { const r = build(ids); assert.deepEqual(r.submit(), { pass: false, points: 0 }); assert.equal(r.score(), 0); });
}

test('tests: first free, then 50 each, at most 3', () => {
  const r = build(['A', 'B']);
  assert.equal(r.test().cost, 0);
  assert.equal(r.test().cost, 50);
  assert.equal(r.testsLeft(), 1);
  assert.equal(r.test().cost, 50);
  assert.equal(r.test(), null);
  assert.equal(r.submit().points, 300);
});

test('test results show allowed vs expected per host', () => {
  const res = build(['D', 'A']).test().results;
  assert.deepEqual(res.map((x) => [x.ip, x.got, x.expected]), [
    ['10.0.0.5', 'block', 'allow'], ['198.51.100.7', 'block', 'block'], ['10.0.0.77', 'block', 'block'], ['192.0.2.50', 'block', 'block'],
  ]);
});

test('passing after two tests scores 350; hints apply', () => {
  const r = build(['A']);
  r.test(); r.test(); r.useHint();
  r.submit();
  assert.equal(r.score(), Math.round(350 * 0.75));
});

test('list edits: max 3, replace, remove, move, no duplicates', () => {
  const r = createRulesRun(S14);
  assert.ok(r.add('A')); assert.ok(r.add('B')); assert.ok(r.add('D'));
  assert.equal(r.add('E'), false);
  r.add('C', 1);
  assert.deepEqual(r.list(), ['A', 'C', 'D']);
  r.add('D', 0);                       // D moves from slot 3 to slot 1: the others shift down, nothing is lost
  assert.deepEqual(r.list(), ['D', 'A', 'C']);
  r.remove(0); r.remove(0);
  assert.deepEqual(r.list(), ['C']);
  r.add('A');
  r.move(0, 1);
  assert.deepEqual(r.list(), ['A', 'C']);
});

test('no edits, tests or second submit after submitting; skip scores 0', () => {
  const r = build(['A']);
  r.submit();
  assert.equal(r.add('B'), false);
  assert.equal(r.test(), null);
  assert.equal(r.submit(), null);
  const r2 = build(['A']); r2.skip();
  assert.equal(r2.score(), 0);
  assert.equal(r2.phase, 'skipped');
});

test('snapshot restores list, tests used and hints', () => {
  const r = build(['B', 'A']); r.test(); r.useHint();
  const r2 = createRulesRun(S14, JSON.parse(JSON.stringify(r.snapshot())));
  assert.deepEqual(r2.list(), ['B', 'A']);
  assert.equal(r2.testsLeft(), 2);
  assert.equal(r2.hintsUsed(), 1);
});

test('dropping on a filled slot inserts there while there is room, and replaces only when the list is full', () => {
  const r = createRulesRun(S14);
  r.add('B'); r.add('C');
  assert.ok(r.add('A', 0));
  assert.deepEqual(r.list(), ['A', 'B', 'C']);   // inserted above, nothing went back to the tray
  assert.ok(r.add('D', 1));
  assert.deepEqual(r.list(), ['A', 'D', 'C']);   // full: D replaces B
});
