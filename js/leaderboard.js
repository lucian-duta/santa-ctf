// Turns pasted chat text into a ranked leaderboard. Pure: no DOM.
import { CODE_RE, decodeScore } from './scorecode.js';

const findAll = (text) => Array.from(text.matchAll(CODE_RE), (m) => m[0]);

// Codes can arrive line-wrapped by chat apps, so also search the text with all whitespace removed.
export function extractCodes(text) {
  const found = [...findAll(String(text).replace(/\s+/g, '')), ...findAll(String(text))];
  return [...new Set(found)];
}

const teamKey = (t) => t.trim().toLowerCase();
const better = (a, b) => a.p - b.p || b.e - a.e; // > 0 when a beats b

export function rankCodes(codes) {
  const best = new Map();
  const rejected = [];
  for (const code of codes) {
    const r = decodeScore(code);
    if (!r.ok) { rejected.push({ code, reason: r.reason, data: r.data }); continue; }
    const key = teamKey(r.data.t);
    const prev = best.get(key);
    if (!prev || better(r.data, prev) > 0) best.set(key, { ...r.data, code });
  }
  const sorted = [...best.values()].sort((a, b) => better(b, a));
  const ranked = sorted.map((row, i) => ({ ...row, rank: i + 1 }));
  for (let i = 1; i < ranked.length; i++)
    if (better(ranked[i], ranked[i - 1]) === 0) ranked[i].rank = ranked[i - 1].rank;
  return { ranked, rejected };
}
