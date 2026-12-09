// A team's progress, saved after every scene so a refresh resumes where they left off.
import { encodeScore } from './scorecode.js';
import { FIX_POINTS } from './scoring.js';

const KEY = 'santa-flight-v1';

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

const empty = () => ({ team: null, start: null, results: [], finishedAt: null, pending: null });

function load(storage) {
  try {
    const d = JSON.parse(storage.getItem(KEY));
    if (d && Array.isArray(d.results)) return { ...empty(), ...d };
  } catch { /* corrupt or unavailable: start fresh */ }
  return empty();
}

export function createState(storage = safeLocalStorage(), now = Date.now) {
  const save = () => { try { storage.setItem(KEY, JSON.stringify(state.data)); } catch { /* no persistence */ } };

  const state = {
    data: load(storage),

    register(team) {
      const name = String(team ?? '').trim().slice(0, 40);
      if (!name) throw new Error('Team name required');
      state.data.team = name;
      state.data.start ??= now();
      save();
    },

    recordScene(id, spot, fixed, clean) {
      if (state.isFinished() || state.data.results.some((r) => r.id === id)) return;
      state.data.results.push({ id, spot, fixed, clean });
      state.data.pending = null;
      save();
    },

    // Wrong clicks on the scene in progress, so a refresh cannot wipe them.
    setPending(id, wrong) {
      if (state.isFinished()) return;
      state.data.pending = { id, wrong };
      save();
    },
    pendingWrong: (id) => (state.data.pending?.id === id ? state.data.pending.wrong : 0),

    nextIndex: () => state.data.results.length,
    score: () => state.data.results.reduce((sum, r) => sum + r.spot + (r.fixed ? FIX_POINTS : 0), 0),
    isFinished: () => state.data.finishedAt !== null,
    elapsedSeconds: () => Math.floor(((state.data.finishedAt ?? now()) - (state.data.start ?? now())) / 1000),

    finish() {
      if (!state.isFinished()) { state.data.finishedAt = now(); save(); }
      const r = state.data.results;
      return encodeScore({
        t: state.data.team, p: state.score(), n: r.length,
        s: r.filter((x) => x.clean).length, f: r.filter((x) => x.fixed).length,
        e: state.elapsedSeconds(), d: state.data.finishedAt,
      });
    },

    reset() {
      try { storage.removeItem(KEY); } catch { /* ignore */ }
      state.data = empty();
    },
  };
  return state;
}
