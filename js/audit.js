// Checks a decoded score code against what the game can actually produce. Pure: no DOM.
// There is no server, so a code can always be forged by someone who reads the source. These checks make that hard
// to do convincingly: every part's points must be a score that part can produce, everything must add up, and the
// timing must be humanly possible. "impossible" means reject; "suspicious" means ask the team.
import { ROUTE } from './route.js';
import { STOPS } from './stops/index.js';
import { GAME_INFO } from './games/info.js';
import { applyHints, FIX_POINTS_BY_LEG } from './scoring.js';

const FIND = [0, 30, 50, 70, 100];   // not found, revealed, after 2 / 1 / 0 wrong clicks

// All sums of `count` picks from `values`.
function sums(values, count) {
  let out = new Set([0]);
  for (let i = 0; i < count; i++) out = new Set([...out].flatMap((a) => values.map((v) => a + v)));
  return out;
}

const cache = new Map();
function rawScores(id) {
  if (cache.has(id)) return cache.get(id);
  const part = ROUTE.find((p) => p.id === id), stop = STOPS[id];
  let set;
  if (stop?.kind === 'rules') set = new Set([0, 300, 350, 400]);                                 // pass after 1, 2 or 3 tests
  else if (stop) set = new Set([...sums(FIND, stop.problems.length)].flatMap((f) => [f, f + FIX_POINTS_BY_LEG[stop.leg]]));
  else if (id === 'fw') set = new Set(Array.from({ length: 61 }, (_, i) => i * 5));            // +15 / −10 / −20, kept within 0..300
  else if (id === 'ddos') set = sums([0, 25, 50, 100], 4);                                       // per wave: through, survived, half, stopped
  else if (id === 'zones') set = new Set([...sums([0, 10, 25], 10)].flatMap((a) => [...sums([0, 25], 6)].map((b) => a + b)));
  else if (id === 'ir') set = new Set(Array.from({ length: 7 }, (_, k) => k * 80).flatMap((a) => [a, a + 20]));
  else set = new Set();
  for (const v of set) if (v > part.max) set.delete(v);
  cache.set(id, set);
  return set;
}

export function possibleScore(id, points, hints = 0) {
  const stop = STOPS[id];
  if (!Number.isInteger(points) || !Number.isInteger(hints) || hints < 0) return false;
  if (!stop) return hints === 0 && rawScores(id).has(points);
  if (hints > stop.hints.length) return false;
  return [...rawScores(id)].some((raw) => applyHints(raw, hints) === points);
}

// The least time a person could take to earn a part's points: reading and clicking, the 15 s rules screen before a
// mini-game, and the mini-games' own clocks (Firewall rush runs ~70 s, each DDoS wave 15 s).
function minSeconds(part, points) {
  if (points <= 0) return 0;
  if (part.type === 'stop') return { 1: 10, 2: 20, 3: 30 }[part.leg];
  if (part.id === 'fw') return 15 + Math.round(70 * points / 300);
  if (part.id === 'ddos') return 15 + 15 * Math.ceil(points / 100);
  return part.id === 'zones' ? 15 + 40 : 15 + 30;
}

const nameOf = (id) => STOPS[id]?.title ?? GAME_INFO[id]?.title ?? id;
const fmt = (sec) => `${Math.floor(sec / 60)} min ${sec % 60} s`;

export function auditRun(d, now = Date.now()) {
  const impossible = [], suspicious = [];
  const r = Array.isArray(d.r) && d.r.length === ROUTE.length ? d.r : null;
  if (!r) return { impossible: ['no part-by-part breakdown'], suspicious };
  let total = 0, reached = 0, skipped = 0, hints = 0, solved = 0, games = 0, least = 0;
  r.forEach((entry, i) => {
    if (entry === null) return;
    const part = ROUTE[i];
    reached++;
    if (!Array.isArray(entry) || entry.length < 2 || entry.length > 3) { impossible.push(`${nameOf(part.id)}: unreadable`); return; }
    const [pts, h, broke] = entry;
    if (pts === -1) { skipped++; hints += Number.isInteger(h) && h >= 0 ? h : 0; return; }   // a hint taken before skipping still counts
    if (!possibleScore(part.id, pts, h)) impossible.push(`${nameOf(part.id)}: ${pts} points${h ? ` with ${h} hint${h > 1 ? 's' : ''}` : ''} is not a score that part can give`);
    total += pts; hints += h;
    if (!broke) { solved++; if (part.type === 'game') games++; }   // a part that broke keeps its points but isn't "solved"
    least += minSeconds(part, pts);
  });
  if (total !== d.p) impossible.push(`the parts add up to ${total}, not ${d.p}`);
  if (reached !== d.n || skipped !== d.k || hints !== d.h || solved !== d.s || games !== d.f) impossible.push('the counts of parts, skips or hints do not match the breakdown');
  if (least && d.e < least) suspicious.push(`finished in ${fmt(d.e)}, faster than these points allow (at least ${fmt(least)})`);
  const age = now - d.d;
  if (age > 12 * 3_600_000) suspicious.push(`finished ${Math.round(age / 3_600_000)} hours ago, not in this session`);
  if (age < -10 * 60_000) suspicious.push('finish time is in the future (wrong clock, or edited)');
  if (d.x) suspicious.push('the saved game on that computer was edited');
  return { impossible, suspicious };
}
