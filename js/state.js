// A team's progress through the route, saved after every event so a refresh resumes exactly where they were.
import { encodeScore } from './scorecode.js';
import { ROUTE } from './route.js';

const KEY = 'santa-flight-v2';
const MAX_ERRORS = 20;

export function safeLocalStorage() {
  const mem = new Map();
  const fallback = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  try {
    const ls = globalThis.localStorage;
    ls.setItem(KEY + '-probe', '1');
    ls.removeItem(KEY + '-probe');
    return ls;
  } catch {
    return fallback;
  }
}

const empty = () => ({ team: null, start: null, results: [], pendings: {}, current: null, errors: [], finishedAt: null });

function load(storage) {
  try {
    const d = JSON.parse(storage.getItem(KEY));
    if (d && Array.isArray(d.results)) {
      const data = { ...empty(), ...d, pendings: { ...(d.pendings ?? {}) } };
      if (d.pending?.id) data.pendings[d.pending.id] ??= d.pending.snapshot;   // older saves kept a single pending part
      delete data.pending;
      return data;
    }
  } catch { /* corrupt or unavailable: start fresh */ }
  return empty();
}

const isGame = (id) => ROUTE.find((p) => p.id === id)?.type === 'game';

export function createState(storage = safeLocalStorage(), now = Date.now) {
  const save = () => { try { storage.setItem(KEY, JSON.stringify(state.data)); } catch { /* no persistence */ } };
  const results = () => state.data.results;

  const state = {
    data: load(storage),

    register(team) {
      const name = String(team ?? '').trim().slice(0, 40);
      if (!name) throw new Error('Team name required');
      state.data.team = name;
      state.data.start ??= now();
      save();
    },

    recordPart(id, { points = 0, skipped = false, hints = 0, error = false } = {}) {
      if (state.isFinished() || results().some((r) => r.id === id)) return;
      const r = { id, points: skipped ? 0 : Math.max(0, Math.round(points)), skipped: !!skipped, hints };
      if (error) r.error = true;
      results().push(r);
      delete state.data.pendings[id];
      if (state.data.current === id) state.data.current = null;
      save();
    },

    // Progress inside each unfinished part, so teams can leave a part half-done and come back to it.
    savePending(id, snapshot) {
      if (state.isFinished() || state.isPartDone(id)) return;   // a finished part can never be overwritten
      state.data.pendings[id] = snapshot;
      save();
    },
    pendingFor: (id) => state.data.pendings[id] ?? null,

    // The part on screen. Teams can jump to any unfinished part; after finishing one, the earliest unfinished comes next.
    setCurrent(id) {
      if (state.isFinished() || state.isPartDone(id) || !ROUTE.some((p) => p.id === id)) return;
      state.data.current = id;
      save();
    },
    nextPart() {
      const cur = state.data.current;
      if (cur && !state.isPartDone(cur)) return cur;
      return ROUTE.find((p) => !state.isPartDone(p.id))?.id ?? null;
    },
    isPartDone: (id) => results().some((r) => r.id === id),
    resultFor: (id) => results().find((r) => r.id === id) ?? null,

    logError(id, message) {
      state.data.errors.push({ id, message: String(message).slice(0, 300), at: now() });
      if (state.data.errors.length > MAX_ERRORS) state.data.errors.splice(0, state.data.errors.length - MAX_ERRORS);
      save();
    },

    nextIndex: () => results().length,
    score: () => results().reduce((sum, r) => sum + r.points, 0),
    hintsUsed: () => results().reduce((sum, r) => sum + (r.hints || 0), 0),
    skippedCount: () => results().filter((r) => r.skipped).length,
    isFinished: () => state.data.finishedAt !== null,
    elapsedSeconds: () => Math.floor(((state.data.finishedAt ?? now()) - (state.data.start ?? now())) / 1000),

    finish() {
      if (!state.isFinished()) { state.data.finishedAt = now(); state.data.pendings = {}; save(); }
      const r = results();
      return encodeScore({
        t: state.data.team, p: state.score(), n: r.length,
        s: r.filter((x) => !x.skipped && !x.error).length,
        f: r.filter((x) => isGame(x.id) && !x.skipped && !x.error).length,
        e: state.elapsedSeconds(), d: state.data.finishedAt,
        h: state.hintsUsed(), k: state.skippedCount(),
      });
    },

    reset() {
      try { storage.removeItem(KEY); } catch { /* ignore */ }
      state.data = empty();
    },
  };
  return state;
}
