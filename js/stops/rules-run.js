// s14: the firewall rule builder. Teams choose and order up to 3 rules above a fixed "block everything" default.
// Pure. A list passes when Santa's PC is allowed to port 22 and every other test host is blocked.
import { applyHints } from '../scoring.js';

const MAX_RULES = 3, MAX_TESTS = 3, TEST_COST = 50, PASS_POINTS = 400;

const ipNum = (ip) => ip.split('.').reduce((n, o) => n * 256 + Number(o), 0);
export function inCidr(ip, cidr) {
  const [net, bits] = cidr.split('/');
  const size = 2 ** (32 - Number(bits));
  return Math.floor(ipNum(ip) / size) === Math.floor(ipNum(net) / size);
}

// First matching rule wins; nothing matched means the default: block.
export function evaluate(list, cards, ip) {
  for (const id of list) if (inCidr(ip, cards[id].src)) return cards[id].action;
  return 'block';
}

export function createRulesRun(stop, snapshot = null) {
  const s = snapshot ? { ...snapshot, list: [...snapshot.list] } : { phase: 'build', list: [], tests: 0, hints: 0, points: 0 };
  const editable = () => s.phase === 'build';
  const results = () => stop.hosts.map((h) => ({ ...h, got: evaluate(s.list, stop.cards, h.ip) }));

  const run = {
    get phase() { return s.phase; },
    list: () => [...s.list],

    add(card, pos = null) {
      if (!editable() || !stop.cards[card]) return false;
      const without = s.list.filter((c) => c !== card);
      // Dropped on a filled slot: insert there (the others shift down) while there's room; replace only when full.
      if (pos !== null && pos < without.length) {
        if (without.length < MAX_RULES) without.splice(pos, 0, card); else without[pos] = card;
        s.list = without;
        return true;
      }
      if (without.length >= MAX_RULES) return false;
      s.list = [...without, card];
      return true;
    },
    remove(pos) { if (editable()) s.list.splice(pos, 1); },
    move(from, to) {
      if (!editable() || to < 0 || to >= s.list.length) return;
      const [c] = s.list.splice(from, 1);
      s.list.splice(to, 0, c);
    },

    testsLeft: () => MAX_TESTS - s.tests,
    testsUsed: () => s.tests,
    test() {
      if (!editable() || s.tests >= MAX_TESTS) return null;
      const cost = s.tests === 0 ? 0 : TEST_COST;
      s.tests++;
      return { results: results(), cost };
    },

    submit() {
      if (!editable()) return null;
      const pass = results().every((r) => r.got === r.expected);
      s.points = pass ? Math.max(0, PASS_POINTS - TEST_COST * Math.max(0, s.tests - 1)) : 0;
      s.phase = 'done';
      return { pass, points: s.points };
    },

    useHint() {
      if (!editable() || s.hints >= stop.hints.length) return null;
      s.hints++;
      return { text: stop.hints[s.hints - 1], index: s.hints - 1 };
    },
    hintsUsed: () => s.hints,
    hintTexts: () => stop.hints.slice(0, s.hints),
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },

    score: () => (s.phase === 'done' ? applyHints(s.points, s.hints) : 0),
    banked: () => run.score(),
    result: () => ({ points: run.score(), skipped: s.phase === 'skipped', hints: s.hints }),
    lastResults: results,
    snapshot: () => ({ ...s, list: [...s.list] }),
  };
  return run;
}
