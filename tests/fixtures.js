// Builds score-code data the way the game does: a part-by-part breakdown that adds up to `p`.
// Whole parts at full marks first, the rest on Firewall rush (any multiple of 5 up to 300).
import { ROUTE } from '../js/route.js';
import { possibleScore } from '../js/audit.js';

export function run({ t = 'Team', p = 0, e = 3000, d = Date.now(), x = 0 } = {}) {
  const r = ROUTE.map(() => null);
  let left = p;
  for (const [i, part] of ROUTE.entries()) {
    if (part.id === 'fw' || left < part.max) continue;
    r[i] = [part.max, 0]; left -= part.max;
  }
  // Leftover points: the largest real score each unused part can give, Firewall rush last (any multiple of 5).
  for (const [i, part] of ROUTE.entries()) {
    if (!left || r[i] || part.id === 'fw') continue;
    for (let v = Math.min(left, part.max); v > 0; v--) if (possibleScore(part.id, v, 0) && (left - v) % 5 === 0) { r[i] = [v, 0]; left -= v; break; }
  }
  if (left) {
    if (left > 300 || left % 5) throw new Error(`fixture can't place ${left} points`);
    r[ROUTE.findIndex((q) => q.id === 'fw')] = [left, 0];
  }
  const done = r.filter(Boolean).length, games = r.filter((v, i) => v && ROUTE[i].type === 'game').length;
  return { t, p, n: done, s: done, f: games, e, d, h: 0, k: 0, x, r };
}
