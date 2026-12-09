// Rules for one stop: find every problem, answer any gate question, then pick the fix.
// Pure: the view feeds it clicks and renders what it returns. snapshot() round-trips everything, so a refresh resumes exactly.
import { applyHints, FIX_POINTS_BY_LEG, REVEAL_POINTS } from './scoring.js';

const FIND_BY_WRONG = [100, 70, 50];
const findPoints = (wrong) => (wrong >= FIND_BY_WRONG.length ? REVEAL_POINTS : FIND_BY_WRONG[wrong]);

export function createStopRun(stop, snapshot = null) {
  const s = snapshot
    ? { triedGate: [], ...snapshot, tried: new Set(snapshot.tried), found: { ...snapshot.found }, revealed: [...snapshot.revealed], triedGate: [...(snapshot.triedGate ?? [])] }
    : { phase: 'find', wrongSince: 0, tried: new Set(), found: {}, revealed: [], gate: null, triedGate: [], hints: 0, fix: null };
  const revealAfter = stop.revealAfter ?? 3;
  const problem = (id) => stop.problems.find((p) => p.id === id);
  const unfound = () => stop.problems.filter((p) => !(p.id in s.found)).map((p) => p.id);

  function find(id, points, revealed = false) {
    s.found[id] = points;
    if (revealed) s.revealed.push(id);
    s.wrongSince = 0;
    s.gate = null;
    s.triedGate = [];
    s.phase = unfound().length ? 'find' : 'fix';
    return { event: revealed ? 'revealed' : 'found', problem: id, points };
  }

  // A wrong click or wrong gate answer. Returns the reveal if this one tipped it over.
  function wrong(gateId = null) {
    s.wrongSince++;
    if (s.wrongSince >= revealAfter) return find(gateId ?? unfound()[0], REVEAL_POINTS, true);
    return { event: 'wrong', lost: findPoints(s.wrongSince - 1) - findPoints(s.wrongSince), worth: findPoints(s.wrongSince), revealIn: revealAfter - s.wrongSince };
  }

  const run = {
    get phase() { return s.phase; },

    click(hotId, key = null) {
      if (s.phase !== 'find') return { event: 'ignored' };
      if (hotId === 'decoy') {
        if (key !== null) {
          if (s.tried.has(String(key))) return { event: 'ignored' };
          s.tried.add(String(key));
        }
        return wrong();
      }
      const p = problem(hotId);
      if (!p) return { event: 'ignored' };
      if (hotId in s.found) return { event: 'already', problem: hotId };   // e.g. the second row of the same problem
      if (p.gate) { s.phase = 'gate'; s.gate = hotId; return { event: 'gate', problem: hotId }; }
      return find(hotId, findPoints(s.wrongSince));
    },

    answerGate(i) {
      if (s.phase !== 'gate') return { event: 'ignored' };
      const id = s.gate;
      if (i === problem(id).gate.answer) return find(id, findPoints(s.wrongSince));
      if (s.triedGate.includes(i)) return { event: 'ignored' };   // the same wrong answer only counts once
      s.triedGate.push(i);
      return wrong(id);
    },

    // Hints help with finding problems, so they are offered only while there is something left to find.
    canHint: () => ['find', 'gate'].includes(s.phase) && s.hints < stop.hints.length,
    useHint() {
      if (!run.canHint()) return null;
      s.hints++;
      return { text: stop.hints[s.hints - 1], index: s.hints - 1 };
    },

    chooseFix(i) {
      const answer = stop.fix.answer;
      if (s.phase !== 'fix') return { event: 'ignored', answer };
      s.fix = i === answer;
      s.phase = 'done';
      return { event: s.fix ? 'right' : 'wrong', answer };
    },

    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },

    score() {
      if (s.phase === 'skipped') return 0;
      const finds = Object.values(s.found).reduce((a, b) => a + b, 0);
      return applyHints(finds + (s.fix ? FIX_POINTS_BY_LEG[stop.leg] : 0), s.hints);
    },
    banked: () => run.score(),
    result: () => ({ points: run.score(), skipped: s.phase === 'skipped', hints: s.hints }),

    foundIds: () => stop.problems.map((p) => p.id).filter((id) => id in s.found),
    unfound,
    isRevealed: (id) => s.revealed.includes(id),
    gateProblem: () => s.gate,
    hintsUsed: () => s.hints,
    hintTexts: () => stop.hints.slice(0, s.hints),
    wrongCount: () => s.wrongSince,
    fixResult: () => s.fix,
    triedKeys: () => [...s.tried],
    triedGateOptions: () => [...s.triedGate],

    snapshot: () => ({ ...s, tried: [...s.tried], found: { ...s.found }, revealed: [...s.revealed], triedGate: [...s.triedGate] }),
  };
  return run;
}
