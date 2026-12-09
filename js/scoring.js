// Points rules from the design: spot 100/70/50 by wrong clicks, auto-reveal gives 30, fix is +50.
export const FIX_POINTS = 50;
export const SCENE_COUNT = 16;
export const MAX_SCORE = SCENE_COUNT * (100 + FIX_POINTS);
export const REVEAL_POINTS = 30;
export const MAX_WRONG = 3;

const SPOT_BY_WRONG = [100, 70, 50];

export function spotPoints(wrongClicks, revealed) {
  if (revealed) return REVEAL_POINTS;
  return SPOT_BY_WRONG[Math.min(wrongClicks, SPOT_BY_WRONG.length - 1)];
}
