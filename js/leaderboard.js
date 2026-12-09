// Turns pasted chat text into a ranked leaderboard. Pure: no DOM.
import { CODE_RE, decodeScore } from './scorecode.js';
import { auditRun } from './audit.js';

const findAll = (text) => Array.from(text.matchAll(CODE_RE), (m) => m[0]);

// Codes can arrive line-wrapped by chat apps, so also search the text with all whitespace removed.
export function extractCodes(text) {
  const found = [...findAll(String(text).replace(/\s+/g, '')), ...findAll(String(text))];
  return [...new Set(found)];
}


// Pieces of codes that got cut off in the chat (no full code starts with them), so the instructor can ask for a resend.
export function incompleteCodes(text) {
  const full = extractCodes(text);
  const pieces = String(text).match(/SANTA-[A-Za-z0-9_.-]+/g) ?? [];
  return [...new Set(pieces.map((p) => p.replace(/[.]+$/, '')))]
    .filter((p) => !full.includes(p) && !full.some((c) => c.startsWith(p)));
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
    if (!same) { runs.push({ ...r.data, code, scores: [r.data.p] }); continue; }
    // A finished run produces exactly one code, so two different ones for the same run mean one was edited.
    if (code !== same.code) same.scores.push(r.data.p);
    if (better(r.data, same) > 0) Object.assign(same, r.data, { code, scores: same.scores, flags: same.flags });
  }
  const names = new Map();
  for (const r of runs) names.set(teamKey(r.t), (names.get(teamKey(r.t)) ?? 0) + 1);
  for (const r of runs) if (r.scores.length > 1) {
    r.flags = [...(r.flags ?? []), `two different codes were sent for this one run (${r.scores.map((x) => x.toLocaleString('en-GB')).join(' and ')} points): one of them was edited. Check their finish screen`];
  }
  const sorted = runs.sort((a, b) => better(b, a));
  const ranked = sorted.map((row, i) => ({ ...row, rank: i + 1, sameName: names.get(teamKey(row.t)) > 1 }));
  for (let i = 1; i < ranked.length; i++)
    if (better(ranked[i], ranked[i - 1]) === 0) ranked[i].rank = ranked[i - 1].rank;
  return { ranked, rejected };
}
