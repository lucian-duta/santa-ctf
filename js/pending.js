// What a part the team started but hasn't finished is worth right now, worked out from its saved snapshot. Used so the
// score at the top includes parts the team jumped away from, and so Finish now banks them. Pure: no DOM.
import { STOPS } from './stops/index.js';
import { createStopRun } from './stop-run.js';
import { createRulesRun } from './stops/rules-run.js';
import { createAttempts } from './games/retry.js';
import { createFirewallRun, FIREWALL } from './games/firewall-run.js';
import { createDdosRun, DDOS } from './games/ddos-run.js';
import { createZonesRun, ZONES } from './games/zones-run.js';
import { createIrRun, IR } from './games/ir-run.js';

const GAMES = {
  fw: (s) => createFirewallRun(FIREWALL, s),
  ddos: (s) => createDdosRun(DDOS, s),
  zones: (s) => createZonesRun(ZONES, s),
  ir: (s) => createIrRun(IR, s),
};

export function pendingResult(id, snapshot) {
  try {
    const stop = STOPS[id];
    if (stop) {
      const run = stop.kind === 'rules' ? createRulesRun(stop, snapshot) : createStopRun(stop, snapshot);
      return { points: run.banked(), hints: run.hintsUsed(), skipped: run.phase === 'skipped' };
    }
    if (!GAMES[id]) return null;
    const g = createAttempts(GAMES[id], snapshot);
    return { points: g.banked(), hints: 0, skipped: g.phase === 'skipped' && g.attempts() === 1 };
  } catch {
    return null;   // a snapshot that can't be read counts for nothing rather than breaking the score
  }
}
