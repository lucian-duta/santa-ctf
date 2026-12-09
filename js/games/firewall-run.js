// Mini-game 1, Firewall rush. Pure rules: packets travel toward the firewall; the team allows or blocks the oldest one.
// Time comes only from tick(dt), capped per call, so a hidden or sleeping tab can't stall or double-fire anything.
import { inCidr } from '../stops/rules-run.js';

export const MAX_POINTS = 300;
const RIGHT = 15, WRONG_BLOCK = -10, BREACH = -20;
const STEP = 100, MAX_DT = 1000;
// A press this soon after a packet reached the wall undecided is meant for that packet: people react to the
// highlighted packet, and it can hit the wall between their decision and the key press.
const GRACE = 600;   // packets arrive at least ~1.9 s apart, so this never steals the next one's press

const RULES = [
  { n: 1, text: 'Allow TCP 443 to web (10.0.1.10) from anywhere', proto: 'TCP', port: 443, dst: '10.0.1.10', src: '0.0.0.0/0', action: 'allow' },
  { n: 2, text: 'Allow TCP 22 to sleigh (10.0.2.20) only from 10.0.0.0/24', proto: 'TCP', port: 22, dst: '10.0.2.20', src: '10.0.0.0/24', action: 'allow' },
  { n: 3, text: 'Allow UDP 53 to dns (10.0.1.53) from 10.0.0.0/8', proto: 'UDP', port: 53, dst: '10.0.1.53', src: '10.0.0.0/8', action: 'allow' },
  { n: 4, text: 'Block TCP 23 (Telnet) everywhere', proto: 'TCP', port: 23, dst: null, src: '0.0.0.0/0', action: 'block' },
  { n: 5, text: 'Everything else: block', proto: null, port: null, dst: null, src: '0.0.0.0/0', action: 'block' },
];

// [proto, src, dst, port]: the verdicts are worked out from RULES (and checked by a unit test).
const RAW = [
  ['TCP', '192.0.2.44', '10.0.1.10', 443], ['TCP', '10.0.0.12', '10.0.2.20', 22], ['TCP', '203.0.113.66', '10.0.2.20', 23],
  ['UDP', '10.0.3.7', '10.0.1.53', 53], ['TCP', '198.51.100.9', '10.0.1.10', 443], ['TCP', '203.0.113.66', '10.0.2.20', 22],
  ['TCP', '10.0.0.40', '10.0.1.10', 443], ['TCP', '192.0.2.10', '10.0.1.10', 80], ['UDP', '10.0.0.23', '10.0.1.53', 53],
  ['TCP', '10.0.3.5', '10.0.2.20', 22], ['TCP', '198.51.100.77', '10.0.1.10', 443], ['TCP', '10.0.0.5', '10.0.2.20', 22],
  ['TCP', '10.0.0.12', '10.0.1.53', 53], ['TCP', '192.0.2.200', '10.0.2.20', 443], ['UDP', '172.16.4.4', '10.0.1.53', 53],
  ['TCP', '203.0.113.9', '10.0.1.10', 443], ['TCP', '10.0.0.77', '10.0.2.20', 23], ['UDP', '10.20.1.1', '10.0.1.53', 53],
  ['TCP', '192.0.2.61', '10.0.1.10', 443], ['TCP', '10.0.0.99', '10.0.2.20', 22], ['TCP', '198.51.100.200', '10.0.1.10', 3389],
  ['TCP', '192.0.2.5', '10.0.1.10', 443], ['UDP', '10.0.0.8', '10.0.1.53', 53], ['TCP', '10.0.0.15', '10.0.1.10', 443],
];

export function verdictFor(p) {
  const rule = RULES.find((r) => (!r.proto || r.proto === p.proto) && (!r.port || r.port === p.port) && (!r.dst || r.dst === p.dst) && inCidr(p.src, r.src));
  return { verdict: rule.action, rule: rule.n };
}

// Packets arrive faster and travel faster as the round goes on: about 70 seconds in all.
const packets = RAW.map(([proto, src, dst, port], i) => {
  const p = { id: i + 1, proto, src, dst, port };
  const { verdict, rule } = verdictFor(p);
  return { ...p, verdict, rule };
});
let t = 0;
for (const [i, p] of packets.entries()) {
  p.spawn = t;
  p.travel = Math.round(6000 - (2500 * i) / (packets.length - 1));
  t += Math.round(3600 - (1600 * i) / (packets.length - 1));
}

export const FIREWALL = { rules: RULES, packets };

export function createFirewallRun(config = FIREWALL, snapshot = null) {
  const s = snapshot ? { ...snapshot, out: { ...snapshot.out } } : { phase: 'intro', time: 0, score: 0, out: {} };
  const P = config.packets;
  const arrival = (p) => p.spawn + p.travel;
  // Returns the change actually applied (the score is kept within 0..300), so a late decision can undo it exactly.
  const bank = (delta) => { const was = s.score; s.score = Math.min(MAX_POINTS, Math.max(0, s.score + delta)); return s.score - was; };
  const pending = () => P.filter((p) => !(p.id in s.out) && p.spawn <= s.time).sort((a, b) => arrival(a) - arrival(b));

  function settle() {
    for (const p of P) {
      if (p.id in s.out || arrival(p) > s.time) continue;
      const delta = p.verdict === 'block' ? BREACH : 0;
      s.out[p.id] = { decided: null, delta, applied: bank(delta) };
    }
    if (Object.keys(s.out).length === P.length) s.phase = 'done';
  }

  const run = {
    get phase() { return s.phase; },
    start() { if (s.phase === 'intro') s.phase = 'play'; },
    elapsed: () => s.time,
    duration: () => Math.max(...P.map(arrival)),

    tick(dt) {
      if (s.phase !== 'play') return;
      let left = Math.min(Math.max(0, dt), MAX_DT);
      while (left > 0 && s.phase === 'play') {
        const step = Math.min(STEP, left);
        s.time += step;
        left -= step;
        settle();
      }
    },

    decide(choice) {
      if (s.phase !== 'play') return { event: 'ignored' };
      const late = P.filter((q) => s.out[q.id]?.decided === null && s.time - arrival(q) <= GRACE).sort((a, b) => arrival(b) - arrival(a))[0];
      const p = late ?? pending()[0];
      if (!p) return { event: 'ignored' };
      if (late) bank(-(s.out[p.id].applied ?? s.out[p.id].delta));   // undo the "reached the wall" outcome
      const correct = choice === p.verdict;
      const delta = correct ? RIGHT : p.verdict === 'block' ? BREACH : WRONG_BLOCK;
      s.out[p.id] = { decided: choice, delta, applied: bank(delta) };
      if (Object.keys(s.out).length === P.length) s.phase = 'done';
      return { event: 'decided', packet: p.id, correct, delta, breach: !correct && p.verdict === 'block', late: Boolean(late) };
    },

    // Packets on screen now, oldest first, with how far along the lane they are (0 = just arrived, 1 = at the wall).
    visible: () => pending().map((p) => ({ ...p, decided: false, progress: Math.min(1, (s.time - p.spawn) / p.travel) })),
    outcome: (id) => s.out[id] ?? null,
    settled: () => Object.keys(s.out).length,
    breaches: () => Object.values(s.out).filter((o) => o.delta === BREACH).length,

    review: () => P.filter((p) => s.out[p.id] && s.out[p.id].delta <= 0).map((p) => ({ ...p, ...s.out[p.id] })),
    end() { if (s.phase === 'play') s.phase = 'done'; },
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },
    isDone: () => s.phase === 'done',
    banked: () => (s.phase === 'skipped' ? 0 : s.score),
    hintsUsed: () => 0,
    snapshot: () => ({ ...s, out: { ...s.out } }),
  };
  return run;
}
