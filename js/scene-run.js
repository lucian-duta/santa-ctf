// One scene's spot -> fix -> learn flow. Pure: the view feeds it clicks and renders what it returns.
import { spotPoints, MAX_WRONG } from './scoring.js';

export function createSceneRun(scene) {
  let wrong = 0, spot = 0, fixed = false, revealed = false;
  const run = {
    phase: 'spot',

    clickHot(kind) {
      if (run.phase !== 'spot') return { event: 'ignored' };
      if (kind === 'correct') {
        spot = spotPoints(wrong, false);
        run.phase = 'fix';
        return { event: 'spotted', points: spot };
      }
      wrong++;
      if (wrong < MAX_WRONG) return { event: 'wrong' };
      revealed = true;
      spot = spotPoints(wrong, true);
      run.phase = 'fix';
      return { event: 'revealed', points: spot };
    },

    chooseFix(i) {
      const answer = scene.fix.answer;
      if (run.phase !== 'fix') return { event: 'ignored', answer };
      fixed = i === answer;
      run.phase = 'learn';
      return { event: fixed ? 'right' : 'wrong', answer };
    },

    result: () => ({ spot, fixed, clean: spot > 0 && !revealed }),
  };
  return run;
}
