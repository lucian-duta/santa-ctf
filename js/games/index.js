import { playIr } from './ir-view.js';
import { playZones } from './zones-view.js';
import { playDdos } from './ddos-view.js';
import { playFirewall } from './firewall-view.js';
import { renderRules } from '../stops/rules-view.js';
// Mini-games by route id. The placeholder is only a safety net for a part missing from the data: it records a skip so the route still completes.
function placeholder(container, { onDone }) {
  container.innerHTML = `<div class="err-card"><h2>Coming soon</h2><p>This part of the route is still being built.</p><button class="btn" type="button">Continue</button></div>`;
  const run = { phase: 'play', banked: () => 0, hintsUsed: () => 0, snapshot: () => ({}) };
  container.querySelector('.btn').addEventListener('click', () => { run.phase = 'skipped'; onDone({ points: 0, skipped: true, hints: 0 }); }, { once: true });
  return run;
}

export const GAMES = { placeholder, fw: playFirewall, ddos: playDdos, zones: playZones, ir: playIr, rulesStop: renderRules };
