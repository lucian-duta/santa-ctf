import { playZones } from './zones-view.js';
import { playDdos } from './ddos-view.js';
import { playFirewall } from './firewall-view.js';
import { renderRules } from '../stops/rules-view.js';
// Mini-games by route id. Parts not built yet use a placeholder that records a skip, so the route always completes.
function placeholder(container, { onDone }) {
  container.innerHTML = `<div class="err-card"><h2>Coming soon</h2><p>This part of the route is still being built.</p><button class="btn" type="button">Continue</button></div>`;
  const run = { phase: 'play', banked: () => 0, hintsUsed: () => 0, snapshot: () => ({}) };
  container.querySelector('.btn').addEventListener('click', () => { run.phase = 'skipped'; onDone({ points: 0, skipped: true, hints: 0 }); }, { once: true });
  return run;
}

export const GAMES = { placeholder, fw: playFirewall, ddos: playDdos, zones: playZones, ir: placeholder, rulesStop: renderRules };
