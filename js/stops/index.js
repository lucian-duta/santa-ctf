// All stops by id, plus the briefing's practice stop.
import { LEG1, PRACTICE } from './leg1.js';

const ALL = [...LEG1];

export const STOPS = Object.fromEntries(ALL.map((s) => [s.id, s]));
export { PRACTICE };
