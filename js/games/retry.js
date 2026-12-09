// Attempts at one mini-game. Teams can retry as often as they like once an attempt has finished; the best attempt counts.
// Pure: wraps any mini-game run (create(snapshot) => run) and keeps the best score and the attempt count in the save.
export function createAttempts(create, snapshot = null) {
  const wrapped = snapshot && 'attempts' in snapshot && 'run' in snapshot;
  let best = wrapped ? snapshot.best : 0;
  let attempts = wrapped ? snapshot.attempts : 1;
  let run = create(wrapped ? snapshot.run : snapshot);
  const current = () => (run.phase === 'skipped' ? 0 : run.banked());

  return {
    get run() { return run; },
    get phase() { return run.phase; },
    attempts: () => attempts,
    lastAttempt: current,
    best: () => best,
    // What counts: the best finished attempt, or the current one if it is already better.
    banked: () => (run.phase === 'skipped' && attempts === 1 ? 0 : Math.max(best, current())),
    retry() {
      if (!run.isDone()) return false;
      best = Math.max(best, current());
      attempts++;
      run = create(null);
      return true;
    },
    // On a later attempt, "give up" ends that attempt and keeps the best; only a first-attempt skip scores 0.
    giveUp() { run.end(); },
    isDone: () => run.isDone(),
    hintsUsed: () => 0,
    snapshot: () => ({ best, attempts, run: run.snapshot() }),
  };
}
