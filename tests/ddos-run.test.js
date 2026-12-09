import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDdosRun, DDOS } from '../js/games/ddos-run.js';

const waveMs = DDOS.waveMs, planMs = DDOS.planMs;
const runWave = (r) => { r.startWave(); for (let t = 0; t < waveMs; t += 1000) r.tick(1000); };

test('intended solution scores 400: waves 3 and 4 each need two defences at once', () => {
  const r = createDdosRun(DDOS); r.start();
  assert.deepEqual(r.place('scrub', 'edge'), { ok: true });
  runWave(r); assert.equal(r.banked(), 100);                      // UDP amplification
  assert.deepEqual(r.place('syn', 'perimeter'), { ok: true });
  runWave(r); assert.equal(r.banked(), 200);                      // SYN flood
  assert.deepEqual(r.place('rate', 'proxy'), { ok: true });
  runWave(r); assert.equal(r.banked(), 300);                      // UDP again + HTTP flood
  r.remove('proxy');
  assert.deepEqual(r.place('rproxy', 'proxy'), { ok: true });
  assert.ok(r.coins() >= 0);
  runWave(r);                                                     // SYN flood + Slowloris
  assert.equal(r.banked(), 400);
  assert.equal(r.isDone(), true);
  assert.equal(r.health(), 100);
});

test('stopping one of two attacks in a wave is partial: +50 and 20 damage', () => {
  const r = createDdosRun(DDOS); r.start();
  r.place('scrub', 'edge'); runWave(r);
  r.place('syn', 'perimeter'); runWave(r);
  runWave(r);                                                     // wave 3: scrub stops the UDP, nothing stops the HTTP flood
  assert.deepEqual([r.banked(), r.health()], [250, 80]);
  const last = r.results().at(-1);
  assert.deepEqual([last.stopped, last.blocked, last.missed], [false, ['udp'], ['http']]);
});

test('no defences: two waves survived at 25, third takes the server down', () => {
  const r = createDdosRun(DDOS); r.start();
  runWave(r); assert.deepEqual([r.health(), r.banked()], [65, 25]);
  runWave(r); assert.deepEqual([r.health(), r.banked()], [30, 50]);
  runWave(r);
  assert.equal(r.isDone(), true);
  assert.equal(r.banked(), 50);
  assert.equal(r.serverDown(), true);
});

test('placement rules: slot, budget, occupied, already used, phase', () => {
  const r = createDdosRun(DDOS); r.start();
  assert.deepEqual(r.place('waf', 'edge'), { ok: false, reason: 'slot' });
  assert.deepEqual(r.place('big', 'edge'), { ok: true });
  assert.deepEqual(r.place('scrub', 'edge'), { ok: false, reason: 'occupied' });
  assert.deepEqual(r.place('waf', 'perimeter'), { ok: true });
  assert.equal(r.coins(), 2);
  assert.deepEqual(r.place('rproxy', 'proxy'), { ok: true });
  assert.deepEqual(r.place('syn', 'proxy'), { ok: false, reason: 'occupied' });
  r.remove('proxy');
  assert.deepEqual(r.place('rate', 'perimeter'), { ok: false, reason: 'occupied' });
  assert.deepEqual(r.place('waf', 'proxy'), { ok: false, reason: 'used' });
  r.remove('edge'); assert.equal(r.coins(), 7);
  assert.deepEqual(r.place('scrub', 'edge'), { ok: true });
  assert.deepEqual(r.place('rproxy', 'proxy'), { ok: true });
  assert.deepEqual(r.place('syn', 'edge'), { ok: false, reason: 'slot' });
  r.remove('proxy');
  assert.deepEqual(r.place('big', 'proxy'), { ok: false, reason: 'coins' });
  r.startWave();
  assert.deepEqual(r.place('syn', 'proxy'), { ok: false, reason: 'phase' });
  r.remove('edge');
  assert.equal(r.slots().edge, 'scrub');
});

test('every wave can be fully stopped within the budget, and no single card stops waves 3 or 4', () => {
  for (const [i, w] of DDOS.waves.entries()) {
    const needed = w.vectors.map((v) => Object.values(DDOS.cards).find((c) => c.stops === v));
    assert.ok(needed.every(Boolean), `wave ${i + 1} has a defence for every attack`);
    assert.ok(needed.reduce((a, c) => a + c.cost, 0) <= DDOS.budget);
    if (i >= 2) assert.ok(w.vectors.length >= 2, `wave ${i + 1} is multi-vector`);
  }
});

test('planning time is one minute', () => assert.equal(DDOS.planMs, 60_000));

test('the bigger server stops nothing', () => {
  const r = createDdosRun(DDOS); r.start();
  r.place('big', 'proxy');
  runWave(r);
  assert.equal(r.health(), 65);
});

test('planning auto-starts the wave after the planning time', () => {
  const r = createDdosRun(DDOS); r.start();
  for (let t = 0; t < planMs; t += 1000) r.tick(1000);
  assert.equal(r.phase, 'wave');
});

test('huge ticks are capped, and each wave resolves exactly once', () => {
  const r = createDdosRun(DDOS); r.start();
  r.place('scrub', 'edge');
  r.startWave();
  r.tick(10 * 60_000);
  assert.equal(r.phase, 'wave');
  for (let i = 0; i < 1000 && !r.isDone(); i++) r.tick(10 * 60_000);
  assert.equal(r.isDone(), true);
  assert.equal(r.results().length <= 4, true);
  assert.equal(r.banked(), 100 + 25 + 50 + 25);   // scrubbing still half-stops wave 3
});

test('a reload mid-wave ends with points from finished waves only', () => {
  const r = createDdosRun(DDOS); r.start();
  r.place('scrub', 'edge');
  runWave(r);
  r.startWave(); r.tick(1000);
  const r2 = createDdosRun(DDOS, JSON.parse(JSON.stringify(r.snapshot())));
  r2.end();
  assert.equal(r2.isDone(), true);
  assert.equal(r2.banked(), 100);
});

test('every wave has monitor indicators, and every attack vector exactly one stopping card', () => {
  for (const [i, w] of DDOS.waves.entries()) {
    assert.ok(w.monitor.length >= 3, `wave ${i + 1} indicators`);
    for (const v of w.vectors) assert.equal(Object.values(DDOS.cards).filter((c) => c.stops === v).length, 1);
  }
});

test('skip scores 0', () => {
  const r = createDdosRun(DDOS); r.start(); r.place('scrub', 'edge'); runWave(r); r.skip();
  assert.equal(r.banked(), 0);
});

test('monkey: random play always ends with 0..400', () => {
  let seed = 11;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const cards = Object.keys(DDOS.cards), slots = ['edge', 'perimeter', 'proxy'];
  for (let g = 0; g < 300; g++) {
    const r = createDdosRun(DDOS); r.start();
    let n = 0;
    while (!r.isDone() && n++ < 3000) {
      const a = rnd(8);
      if (a < 2) r.place(cards[rnd(cards.length)], slots[rnd(3)]);
      else if (a === 2) r.remove(slots[rnd(3)]);
      else if (a === 3) r.startWave();
      else r.tick(rnd(3000));
      assert.ok(r.banked() >= 0 && r.banked() <= 400);
      assert.ok(r.coins() >= 0);
    }
    assert.ok(r.isDone(), 'stuck');
  }
});
