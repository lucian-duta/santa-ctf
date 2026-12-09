import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFirewallRun, FIREWALL, verdictFor } from '../js/games/firewall-run.js';

const play = (decideFn) => {
  const r = createFirewallRun(FIREWALL);
  r.start();
  let guard = 0;
  while (!r.isDone() && guard++ < 10000) {
    r.tick(100);
    for (const p of r.visible().filter((v) => !v.decided)) { const d = decideFn(p); if (d) r.decide(d); }
  }
  return r;
};

test('24 packets, about a third should be blocked, each verdict matches the rule sheet', () => {
  assert.equal(FIREWALL.packets.length, 24);
  const blocks = FIREWALL.packets.filter((p) => p.verdict === 'block').length;
  assert.ok(blocks >= 7 && blocks <= 10, `${blocks} blocks`);
  for (const p of FIREWALL.packets) assert.equal(verdictFor(p).verdict, p.verdict, `packet ${p.id}`);
});

test('perfect play reaches the 300 cap', () => assert.equal(play((p) => p.verdict).banked(), 300));

test('doing nothing scores 0 and still ends', () => {
  const r = play(() => null);
  assert.equal(r.isDone(), true);
  assert.equal(r.banked(), 0);
});

test('allow everything and block everything stay in range with exact values', () => {
  const allows = FIREWALL.packets.filter((p) => p.verdict === 'allow').length, blocks = 24 - allows;
  const clampRun = (deltas) => deltas.reduce((s, d) => Math.min(300, Math.max(0, s + d)), 0);
  assert.equal(play(() => 'allow').banked(), clampRun(FIREWALL.packets.map((p) => (p.verdict === 'allow' ? 15 : -20))));
  assert.equal(play(() => 'block').banked(), clampRun(FIREWALL.packets.map((p) => (p.verdict === 'block' ? 15 : -10))));
  assert.ok(allows > blocks);
});

test('decide applies to the oldest packet on screen; nothing on screen is ignored', () => {
  const r = createFirewallRun(FIREWALL);
  assert.deepEqual(r.decide('allow'), { event: 'ignored' });   // not started yet
  r.start();
  r.tick(100);
  const first = r.visible()[0];
  const res = r.decide(first.verdict);
  assert.equal(res.packet, first.id);
  assert.equal(res.delta, 15);
});

test('repeated huge ticks (tab asleep) pause rather than skip, and every packet is settled exactly once', () => {
  const r = createFirewallRun(FIREWALL);
  r.start();
  r.tick(10 * 60_000);
  assert.equal(r.elapsed(), 1000);
  for (let i = 0; i < 200 && !r.isDone(); i++) r.tick(10 * 60_000);
  assert.equal(r.isDone(), true);
  assert.equal(r.review().length, 24);
  assert.equal(r.banked(), 0);
});

test('a single dt is capped at 1000ms per call', () => {
  const r = createFirewallRun(FIREWALL);
  r.start();
  r.tick(50_000);
  assert.equal(r.elapsed(), 1000);
});

test('snapshot mid-game keeps the banked score and decisions', () => {
  const r = createFirewallRun(FIREWALL);
  r.start();
  for (let i = 0; i < 120; i++) { r.tick(100); const v = r.visible().find((p) => !p.decided); if (v) r.decide(v.verdict); }
  const r2 = createFirewallRun(FIREWALL, JSON.parse(JSON.stringify(r.snapshot())));
  assert.equal(r2.banked(), r.banked());
  assert.equal(r2.elapsed(), r.elapsed());
  assert.ok(r2.banked() > 0);
});

test('skip scores 0', () => {
  const r = createFirewallRun(FIREWALL);
  r.start(); r.tick(100); r.decide(r.visible()[0].verdict); r.skip();
  assert.equal(r.banked(), 0);
  assert.equal(r.phase, 'skipped');
});

test('monkey: random input always ends, score always 0..300', () => {
  let seed = 7;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  for (let g = 0; g < 300; g++) {
    const r = createFirewallRun(FIREWALL);
    r.start();
    let n = 0;
    while (!r.isDone() && n++ < 5000) {
      const a = rnd(6);
      if (a < 3) r.tick(rnd(1500));
      else r.decide(a === 3 ? 'allow' : 'block');
      assert.ok(r.banked() >= 0 && r.banked() <= 300);
    }
    assert.ok(r.isDone(), 'stuck');
  }
});

test('end() closes an interrupted game and keeps the banked score', () => {
  const r = createFirewallRun(FIREWALL);
  r.start(); r.tick(100); r.decide(r.visible()[0].verdict);
  r.end();
  assert.equal(r.isDone(), true);
  assert.equal(r.banked(), 15);
  assert.deepEqual(r.decide('allow'), { event: 'ignored' });
});
