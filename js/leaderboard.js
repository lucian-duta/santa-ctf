// Turns pasted chat text into a ranked leaderboard. Pure: no DOM.
import { CODE_RE, decodeScore } from './scorecode.js';
import { auditRun } from './audit.js';

const findAll = (text) => Array.from(text.matchAll(CODE_RE), (m) => m[0]);

// Codes can arrive line-wrapped by chat apps, so also search the text with all whitespace removed.
export function extractCodes(text) {
  const found = [...findAll(String(text).replace(/\s+/g, '')), ...findAll(String(text))];
  return [...new Set(found)];
}


const teamKey = (t) => String(t).trim().toLowerCase();
const better = (a, b) => a.p - b.p || b.e - a.e; // > 0 when a beats b
const startOf = (r) => r.d - r.e * 1000;

// One row per run. A run is a team name plus its start time (within 5 s, since elapsed time is in whole seconds),
// so the same code pasted twice counts once, while two teams that chose the same name both appear, flagged.
export function rankCodes(codes, now = Date.now()) {
  const runs = [];
  const rejected = [];
  for (const code of codes) {
    const r = decodeScore(code);
    if (!r.ok) { rejected.push({ code, reason: r.reason, data: r.data }); continue; }
    const audit = auditRun(r.data, now);
    if (audit.impossible.length) { rejected.push({ code, reason: 'impossible', data: r.data, details: audit.impossible }); continue; }
    r.data.flags = audit.suspicious;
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
