import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createIrRun, IR } from '../js/games/ir-run.js';

const rightIndex = (r) => r.options().findIndex((o) => o.id === IR.turns[r.turn()].right);
const playAll = (pick) => { const r = createIrRun(IR); r.start(); while (!r.isDone()) r.choose(pick(r)); return r; };

test('6 turns, 4 options each, exactly one right', () => {
  assert.equal(IR.turns.length, 6);
  for (const t of IR.turns) {
    assert.equal(t.options.length, 4);
    assert.equal(t.options.filter((o) => o === t.right).length, 1);
  }
});

test('no wrong option is ever the right action of a later turn', () => {
  IR.turns.forEach((t, i) => {
    const later = IR.turns.slice(i + 1).map((x) => x.right);
    for (const o of t.options) if (o !== t.right) assert.ok(!later.includes(o), `turn ${i + 1}: ${o} is right later`);
  });
});

test('every card has text and an explanation', () => {
  for (const [id, c] of Object.entries(IR.cards)) assert.ok(c.text && c.why, id);
});

test('all right scores 500', () => assert.equal(playAll(rightIndex).banked(), 500));

test('all wrong scores 20 and still completes', () => {
  const r = playAll((x) => (rightIndex(x) + 1) % 4);
  assert.equal(r.isDone(), true);
  assert.equal(r.banked(), 20);
});

test('wrong answers spread the infection; recovery turns hosts green', () => {
  const r = createIrRun(IR); r.start();
  const start = r.hosts().filter((h) => h.state === 'infected').length;
  const res = r.choose((rightIndex(r) + 1) % 4);
  assert.equal(res.right, false);
  assert.ok(res.explanation.length > 10);
  assert.equal(r.hosts().filter((h) => h.state === 'infected').length, start + 1);
  while (!r.isDone()) r.choose(rightIndex(r));
  assert.ok(r.hosts().every((h) => h.state === 'clean' || h.state === 'ok'));
});

test('a right answer earns 80 and moves to the next turn', () => {
  const r = createIrRun(IR); r.start();
  const res = r.choose(rightIndex(r));
  assert.equal(res.right, true);
  assert.equal(r.banked(), 80);
  assert.equal(r.turn(), 1);
});

test('choices outside play are ignored', () => {
  const r = createIrRun(IR);
  assert.equal(r.choose(0), null);
  const done = playAll(rightIndex);
  assert.equal(done.choose(0), null);
});

test('reload mid-game keeps completed turns only', () => {
  const r = createIrRun(IR); r.start();
  r.choose(rightIndex(r)); r.choose(rightIndex(r));
  const r2 = createIrRun(IR, JSON.parse(JSON.stringify(r.snapshot())));
  r2.end();
  assert.equal(r2.isDone(), true);
  assert.equal(r2.banked(), 160);
});

test('skip scores 0', () => { const r = createIrRun(IR); r.start(); r.choose(rightIndex(r)); r.skip(); assert.equal(r.banked(), 0); });

test('monkey: random choices always finish within 6 picks, 20..500', () => {
  let seed = 3;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let g = 0; g < 300; g++) {
    const r = createIrRun(IR); r.start();
    let n = 0;
    while (!r.isDone() && n++ < 10) r.choose(rnd(4));
    assert.equal(n, 6);
    assert.ok(r.banked() >= 20 && r.banked() <= 500);
  }
});
