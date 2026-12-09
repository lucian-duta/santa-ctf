// Turns pasted chat text into a ranked leaderboard. Pure: no DOM.
import { CODE_RE, decodeScore } from './scorecode.js';

const findAll = (text) => Array.from(text.matchAll(CODE_RE), (m) => m[0]);

// Codes can arrive line-wrapped by chat apps, so also search the text with all whitespace removed.
export function extractCodes(text) {
  const found = [...findAll(String(text).replace(/\s+/g, '')), ...findAll(String(text))];
  return [...new Set(found)];
}

import { MAX_SCORE } from './scoring.js';
import { ROUTE } from './route.js';

const teamKey = (t) => String(t).trim().toLowerCase();
const better = (a, b) => a.p - b.p || b.e - a.e; // > 0 when a beats b
const startOf = (r) => r.d - r.e * 1000;
const whole = (x, max = Infinity) => Number.isInteger(x) && x >= 0 && x <= max;

// A code that decodes and checks out but claims something this game can't produce (the salt is public).
const possible = (r) => whole(r.p, MAX_SCORE) && whole(r.n, ROUTE.length) && whole(r.s, r.n) && whole(r.f, r.n)
  && whole(r.h) && whole(r.k, r.n) && whole(r.e) && Number.isFinite(r.d);

// One row per run. A run is a team name plus its start time (within 5 s, since elapsed time is in whole seconds),
// so the same code pasted twice counts once, while two teams that chose the same name both appear, flagged.
export function rankCodes(codes) {
  const runs = [];
  const rejected = [];
  for (const code of codes) {
    const r = decodeScore(code);
    if (!r.ok) { rejected.push({ code, reason: r.reason, data: r.data }); continue; }
    if (!possible(r.data)) { rejected.push({ code, reason: 'impossible', data: r.data }); continue; }
    const same = runs.find((x) => teamKey(x.t) === teamKey(r.data.t) && Math.abs(startOf(x) - startOf(r.data)) <= 5000);
    if (!same) runs.push({ ...r.data, code });
    else if (better(r.data, same) > 0) Object.assign(same, r.data, { code });
  }
  const names = new Map();
  for (const r of runs) names.set(teamKey(r.t), (names.get(teamKey(r.t)) ?? 0) + 1);
  const sorted = runs.sort((a, b) => better(b, a));
  const ranked = sorted.map((row, i) => ({ ...row, rank: i + 1, sameName: names.get(teamKey(row.t)) > 1 }));
  for (let i = 1; i < ranked.length; i++)
    if (better(ranked[i], ranked[i - 1]) === 0) ranked[i].rank = ranked[i - 1].rank;
  return { ranked, rejected };
}
