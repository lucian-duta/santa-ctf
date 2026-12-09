// All stops by id, plus the briefing's practice stop.
import { LEG1, PRACTICE } from './leg1.js';
import { LEG2 } from './leg2.js';
import { LEG3 } from './leg3.js';

const ALL = [...LEG1, ...LEG2, ...LEG3];

export const STOPS = Object.fromEntries(ALL.map((s) => [s.id, s]));
export { PRACTICE };
