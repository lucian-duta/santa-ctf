import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../js/state.js';
import { decodeScore } from '../js/scorecode.js';

function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('register + record + resume from storage', () => {
  const st = memStore(); const t = 1000;
  const s = createState(st, () => t);
  s.register('  Elves  ');
  s.recordScene('s01', 100, true, true);
  s.recordScene('s01', 100, true, true);
  const s2 = createState(st, () => t);
  assert.equal(s2.data.team, 'Elves');
  assert.equal(s2.nextIndex(), 1);
  assert.equal(s2.score(), 150);
});

test('empty team rejected', () => assert.throws(() => createState(memStore()).register('   ')));

test('team name capped at 40 chars', () => {
  const s = createState(memStore()); s.register('x'.repeat(60));
  assert.equal(s.data.team.length, 40);
});

test('re-register keeps original start', () => {
  let t = 5; const s = createState(memStore(), () => t);
  s.register('A'); t = 99; s.register('B');
  assert.equal(s.data.start, 5);
});

test('finish is idempotent and encodes elapsed', () => {
  let t = 0; const s = createState(memStore(), () => t);
  s.register('A'); t = 61_500;
  const c1 = s.finish(); t = 999_999; const c2 = s.finish();
  assert.equal(c1, c2);
  assert.equal(decodeScore(c1).data.e, 61);
  assert.equal(decodeScore(c1).data.n, 0);
  s.recordScene('s01', 100, true, true);
  assert.equal(s.nextIndex(), 0);
  assert.equal(s.isFinished(), true);
});

test('finish payload counts clean spots and fixes', () => {
  const s = createState(memStore(), () => 0); s.register('A');
  s.recordScene('s01', 100, true, true); s.recordScene('s02', 30, false, false);
  const d = decodeScore(s.finish()).data;
  assert.deepEqual([d.p, d.n, d.s, d.f], [180, 2, 1, 1]);
});

test('reset clears storage', () => {
  const st = memStore(); const s = createState(st); s.register('A'); s.reset();
  assert.equal(createState(st).data.team, null);
});

test('works when localStorage throws', () => {
  const throwing = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } };
  const s = createState(throwing); s.register('A'); s.recordScene('s01', 70, false, false);
  assert.equal(s.score(), 70);
});

test('corrupt saved data starts fresh', () => {
  const st = memStore(); st.setItem('santa-flight-v1', '{not json');
  assert.equal(createState(st).data.team, null);
});

test('in-progress scene wrong clicks survive a reload, cleared on record', () => {
  const st = memStore(); const s = createState(st); s.register('A');
  s.setPending('s01', 2);
  assert.deepEqual(createState(st).pendingWrong('s01'), 2);
  assert.equal(createState(st).pendingWrong('s02'), 0);
  s.recordScene('s01', 50, false, true);
  assert.equal(createState(st).pendingWrong('s01'), 0);
});
