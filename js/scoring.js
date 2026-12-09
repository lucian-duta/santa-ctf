// Points rules (v2 design, "Scoring").
import { ROUTE } from './route.js';

export const REVEAL_POINTS = 30;
export const FIX_POINTS_BY_LEG = { 1: 50, 2: 100, 3: 100 };
export const HINT_PENALTY = 0.25;
export const MAX_SCORE = ROUTE.reduce((a, p) => a + p.max, 0);

const SPOT_BY_WRONG = [100, 70, 50];

export function spotPoints(wrongClicks, revealed) {
  if (revealed) return REVEAL_POINTS;
  return SPOT_BY_WRONG[Math.min(wrongClicks, SPOT_BY_WRONG.length - 1)];
}

export const applyHints = (points, hints) => Math.round(points * (1 - HINT_PENALTY * hints));

// v1 names, still used by scene-run.js / scene-view.js until Task 4 replaces them.
export const FIX_POINTS = 50;
export const MAX_WRONG = 3;
