import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createZonesRun, ZONES } from '../js/games/zones-run.js';

const placeAll = (r, wrong = {}) => { for (const d of ZONES.devices) r.place(d.id, wrong[d.id] ?? d.zone); };
const setFlows = (r, flip = []) => { for (const f of ZONES.flows) r.setFlow(f.id, flip.includes(f.id) ? !f.allow : f.allow); };

test('10 devices across 5 zones; 6 flows', () => {
  assert.equal(ZONES.devices.length, 10);
  assert.equal(ZONES.zones.length, 5);
  assert.equal(ZONES.flows.length, 6);
  for (const d of ZONES.devices) assert.ok(ZONES.zones.some((z) => z.id === d.zone));
});

test('perfect placement and flows score 400', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r);
  assert.deepEqual(r.check(), { right: 10, wrong: [], points: 250 });
  assert.equal(r.part(), 2);
  setFlows(r);
  assert.deepEqual(r.checkFlows(), { right: 6, points: 150 });
  assert.equal(r.banked(), 400);
  assert.equal(r.isDone(), true);
});

test('one wrong placement then corrected: 225 + 10', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r, { printer: 'guest' });
  const c1 = r.check();
  assert.deepEqual([c1.right, c1.wrong, c1.points], [9, ['printer'], 225]);
  assert.equal(r.part(), 1);
  assert.equal(r.place('laptop', 'guest'), false);   // only flagged devices can move after the first check
  assert.equal(r.place('printer', 'staff'), true);
  const c2 = r.check();
  assert.equal(c2.points, 10);
  assert.equal(r.banked(), 235);
  assert.equal(r.part(), 2);
});

test('a flagged device moved to another wrong zone earns nothing more', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r, { printer: 'guest' });
  r.check();
  r.place('printer', 'ot');
  assert.equal(r.check().points, 0);
  assert.equal(r.banked(), 225);
});

test('check before every device is placed is refused', () => {
  const r = createZonesRun(ZONES); r.start();
  r.place('website', 'dmz');
  assert.equal(r.check(), null);
});

test('flows can only be checked in part 2, once', () => {
  const r = createZonesRun(ZONES); r.start();
  assert.equal(r.checkFlows(), null);
  placeAll(r); r.check();
  setFlows(r, ['guest-staff']);
  assert.equal(r.checkFlows().points, 125);
  assert.equal(r.checkFlows(), null);
  assert.equal(r.banked(), 375);
});

test('unset flows count as wrong', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r); r.check();
  assert.equal(r.checkFlows().points, 0);
});

test('double check in part 1 is idempotent once locked', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r);
  r.check();
  assert.equal(r.check(), null);
  assert.equal(r.banked(), 250);
});

test('snapshot keeps placements, part and banked points; end() closes it', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r); r.check(); r.setFlow('guest-staff', false);
  const r2 = createZonesRun(ZONES, JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(r2.banked(), 250);
  assert.equal(r2.part(), 2);
  assert.equal(r2.flow('guest-staff'), false);
  r2.end();
  assert.equal(r2.isDone(), true);
  assert.equal(r2.banked(), 250);
});

test('skip scores 0', () => {
  const r = createZonesRun(ZONES); r.start(); placeAll(r); r.check(); r.skip();
  assert.equal(r.banked(), 0);
});

test('monkey: random play stays in range and can always finish', () => {
  let seed = 5;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let g = 0; g < 300; g++) {
    const r = createZonesRun(ZONES); r.start();
    for (let n = 0; n < 200 && !r.isDone(); n++) {
      const a = rnd(5);
      if (a < 2) r.place(ZONES.devices[rnd(10)].id, ZONES.zones[rnd(5)].id);
      else if (a === 2) r.check();
      else if (a === 3) r.setFlow(ZONES.flows[rnd(6)].id, rnd(2) === 0);
      else r.checkFlows();
      assert.ok(r.banked() >= 0 && r.banked() <= 400);
    }
    // finish deterministically: place everything still unplaced, check twice, then flows
    for (const d of ZONES.devices) r.place(d.id, d.zone);
    r.check(); r.check(); r.checkFlows();
    assert.ok(r.isDone(), 'could not finish');
  }
});

test('"Check again" without moving a flagged device does not use up the second chance (survives a reload too)', () => {
  const r = createZonesRun(ZONES); r.start();
  placeAll(r, { printer: 'guest' });
  r.check();
  const again = createZonesRun(ZONES, r.snapshot());             // a reload in between
  assert.deepEqual(again.check(), { unchanged: true });
  assert.equal(again.part(), 1);
  again.place('printer', 'staff');
  assert.equal(again.check().points, 10);
});
