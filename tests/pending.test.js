import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pendingResult } from '../js/pending.js';
import { STOPS } from '../js/stops/index.js';
import { createStopRun } from '../js/stop-run.js';
import { createAttempts } from '../js/games/retry.js';
import { createFirewallRun, FIREWALL } from '../js/games/firewall-run.js';

test('a half-done stop counts the points it has banked, with its hints', () => {
  const r = createStopRun(STOPS.s01);
  r.useHint();
  r.click('p');
  assert.deepEqual(pendingResult('s01', r.snapshot()), { points: 75, hints: 1, skipped: false });
});

test('a mini-game left mid-attempt counts what it banked', () => {
  const g = createAttempts((s) => createFirewallRun(FIREWALL, s));
  g.run.start();
  for (let i = 0; i < 80; i++) { g.run.tick(100); const v = g.run.visible()[0]; if (v) g.run.decide(v.verdict); }
  assert.ok(g.banked() > 0);
  assert.deepEqual(pendingResult('fw', g.snapshot()), { points: g.banked(), hints: 0, skipped: false });
});

test('a rules stop not yet submitted banks 0; an unknown or broken snapshot gives null', () => {
  assert.equal(pendingResult('s14', { phase: 'build', list: ['A'], tests: 1, hints: 0, points: 0 }).points, 0);
  assert.equal(pendingResult('nope', {}), null);
});
