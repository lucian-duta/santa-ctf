import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../js/state.js';
import { decodeScore } from '../js/scorecode.js';

function memStore() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

test('register, record and resume from storage', () => {
  const st = memStore();
  const s = createState(st, () => 1000);
  s.register('  Elves  ');
  s.recordPart('s01', { points: 150, skipped: false, hints: 0 });
  s.recordPart('s01', { points: 0, skipped: true, hints: 0 });
  const s2 = createState(st, () => 1000);
  assert.equal(s2.data.team, 'Elves');
  assert.equal(s2.nextIndex(), 1);
  assert.equal(s2.score(), 150);
});

test('empty team rejected; name capped at 40', () => {
  assert.throws(() => createState(memStore()).register('   '));
  const s = createState(memStore()); s.register('x'.repeat(60));
  assert.equal(s.data.team.length, 40);
});

test('re-register keeps original start', () => {
  let t = 5; const s = createState(memStore(), () => t);
  s.register('A'); t = 99; s.register('B');
  assert.equal(s.data.start, 5);
});

test('pending snapshot survives reload and is cleared on record', () => {
  const st = memStore(); const s = createState(st); s.register('A');
  s.savePending('s02', { wrong: 2 });
  assert.deepEqual(createState(st).pendingFor('s02'), { wrong: 2 });
  assert.equal(createState(st).pendingFor('s03'), null);
  s.recordPart('s02', { points: 50, skipped: false, hints: 0 });
  assert.equal(createState(st).pendingFor('s02'), null);
});

test('finish payload counts parts, hints, skips, games', () => {
  let t = 0; const s = createState(memStore(), () => t); s.register('A');
  s.recordPart('s01', { points: 113, skipped: false, hints: 1 });
  s.recordPart('s02', { points: 0, skipped: true, hints: 0 });
  s.recordPart('fw', { points: 200, skipped: false, hints: 0 });
  s.recordPart('s03', { points: 40, skipped: false, hints: 0, error: true });
  t = 61_500;
  const d = decodeScore(s.finish()).data;
  assert.deepEqual([d.p, d.n, d.s, d.f, d.h, d.k, d.e], [353, 4, 2, 1, 1, 1, 61]);
});

test('finish is idempotent and blocks further records', () => {
  let t = 0; const s = createState(memStore(), () => t); s.register('A');
  const c1 = s.finish(); t = 999_999;
  assert.equal(s.finish(), c1);
  s.recordPart('s01', { points: 150, skipped: false, hints: 0 });
  s.savePending('s01', { x: 1 });
  assert.equal(s.nextIndex(), 0);
  assert.equal(s.pendingFor('s01'), null);
});

test('v1 save is ignored', () => {
  const st = memStore();
  st.setItem('santa-flight-v1', JSON.stringify({ team: 'Old', results: [{ id: 's01' }] }));
  assert.equal(createState(st).data.team, null);
});

test('errors are logged and capped at 20', () => {
  const s = createState(memStore()); s.register('A');
  for (let i = 0; i < 30; i++) s.logError('s03', 'boom');
  assert.equal(s.data.errors.length, 20);
  assert.equal(s.data.errors[0].id, 's03');
});

test('reset clears storage', () => {
  const st = memStore(); const s = createState(st); s.register('A'); s.reset();
  assert.equal(createState(st).data.team, null);
});

test('works when localStorage throws', () => {
  const throwing = { getItem() { throw 1; }, setItem() { throw 1; }, removeItem() { throw 1; } };
  const s = createState(throwing); s.register('A');
  s.recordPart('s01', { points: 70, skipped: false, hints: 0 });
  assert.equal(s.score(), 70);
});

test('corrupt saved data starts fresh', () => {
  const st = memStore(); st.setItem('santa-flight-v2', '{not json');
  assert.equal(createState(st).data.team, null);
});

test('savePending ignores parts that are already recorded', () => {
  const st = memStore(); const s = createState(st); s.register('A');
  s.recordPart('fw', { points: 100 });
  s.savePending('s06', { x: 1 });
  s.savePending('fw', { stray: true });
  assert.deepEqual(createState(st).pendingFor('s06'), { x: 1 });
});
