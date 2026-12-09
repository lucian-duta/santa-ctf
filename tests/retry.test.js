import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createAttempts } from '../js/games/retry.js';
import { createIrRun, IR } from '../js/games/ir-run.js';

const create = (snap) => createIrRun(IR, snap);
const right = (r) => r.options().findIndex((o) => o.id === IR.turns[r.turn()].right);
const play = (a, pick) => { a.run.start(); while (!a.run.isDone()) a.run.choose(pick(a.run)); };

test('retry keeps the best score across attempts', () => {
  const a = createAttempts(create);
  play(a, (r) => (right(r) + 1) % 4);
  assert.equal(a.banked(), 20);
  assert.equal(a.retry(), true);
  assert.equal(a.attempts(), 2);
  assert.equal(a.run.phase, 'intro');
  assert.equal(a.banked(), 20);           // best so far still counts while the new attempt starts
  play(a, right);
  assert.equal(a.banked(), 500);
  a.retry();
  play(a, (r) => (right(r) + 1) % 4);
  assert.equal(a.banked(), 500);
  assert.equal(a.lastAttempt(), 20);
});

test('retry only once an attempt is finished', () => {
  const a = createAttempts(create);
  a.run.start();
  assert.equal(a.retry(), false);
});

test('snapshot keeps best, attempt count and the current attempt', () => {
  const a = createAttempts(create);
  play(a, right); a.retry(); a.run.start(); a.run.choose(right(a.run));
  const b = createAttempts(create, JSON.parse(JSON.stringify(a.snapshot())));
  assert.equal(b.attempts(), 2);
  assert.equal(b.banked(), 500);
  assert.equal(b.run.turn(), 1);
});

test('skipping the very first attempt scores 0; giving up a later attempt keeps the best', () => {
  const a = createAttempts(create);
  a.run.start(); a.run.choose(right(a.run)); a.run.skip();
  assert.equal(a.banked(), 0);
  const b = createAttempts(create);
  play(b, right); b.retry(); b.run.start();
  b.giveUp();
  assert.equal(b.run.isDone(), true);
  assert.equal(b.banked(), 500);
});

test('an old snapshot without attempt data still loads', () => {
  const r = createIrRun(IR); r.start(); r.choose(right(r));
  const a = createAttempts(create, JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(a.attempts(), 1);
  assert.equal(a.run.turn(), 1);
  assert.equal(a.banked(), 80);
});
