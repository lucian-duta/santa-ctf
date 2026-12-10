// Mini-game 4 view (finale): a live network map on the left (infection spreads red, isolation cuts links, recovery turns green);
// the situation, four choices and the explanation on the right.
import { createIrRun, IR, MAX_POINTS } from './ir-run.js';
import { secondClick, runGame, esc } from './common.js';
import { iconIn } from '../icons.js';

// Servers look like servers on the map; elves' PCs like PCs.
const HOST_ICON = { gift: 'server', files: 'server', toydb: 'database', dc: 'server' };

const W = 520, H = 400, CX = 260, CY = 190, R = 150;
const pos = (i, n) => { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; return [CX + R * Math.cos(a), CY + R * Math.sin(a)]; };

export function playIr(container, { snapshot, confirm, onEvent, onDone }) {
  return runGame(container, {
    create: (snap) => createIrRun(IR, snap), snapshot, max: MAX_POINTS, onEvent, onDone, confirm,
    kicker: 'Mini-game 4 of 4: the finale', title: 'Incident response',
    introText: `<p>It is 23:58 on Christmas Eve and ransomware has hit the gift-list server. You lead the response.</p>
      <ul><li>6 decisions, one at a time. Each has one best next step: <b>+80</b> if you pick it.</li>
      <li>A wrong move scores 0 for that step and <b>spreads the infection</b>; the right step is then taken so the night goes on.</li>
      <li>Finish the response: +20.</li></ul>
      <p>Watch the network map: red is infected, amber is isolated, green is clean.</p>`,
    endTitle: (r) => (r.banked() === MAX_POINTS ? 'Textbook incident response' : r.banked() >= 300 ? 'Christmas is saved' : 'Christmas is saved, just about'),
    endLines: (r) => r.log().map((l) => `${esc(IR.turns[l.turn - 1].phase)} (step ${l.turn}): ${l.right ? 'right' : 'wrong'}. Best move: <b>${esc(IR.cards[IR.turns[l.turn - 1].right].text)}</b>`),
    mountPlay, spoilers: true, resumable: () => true,   // nothing timed: a reload carries on
  });
}

function mountPlay(container, run, { save, finish, askSkip, attempt = 1 }) {
  const ring = IR.hosts.filter((h) => !h.offline);
  container.innerHTML = `
    <div class="mg mg-ir">
      <header class="mg-head"><h2>Incident response</h2>
        <div class="mg-stats"><span class="ir-turn"></span><span>Score <b class="ir-score"></b></span></div>
        <button class="linkish mg-skip" type="button">${attempt > 1 ? 'Give up this attempt' : 'Skip (0 points)'}</button></header>
      <div class="ir-body">
        <div class="ir-map">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Network map">
            ${ring.map((h, i) => { const [x, y] = pos(i, ring.length); return `<line class="ir-link" data-link="${h.id}" x1="${CX}" y1="${CY}" x2="${x}" y2="${y}"/>`; }).join('')}
            <g class="ir-switch"><rect x="${CX - 42}" y="${CY - 22}" width="84" height="44" rx="10"/><text x="${CX}" y="${CY + 5}">Switch</text></g>
            ${ring.map((h, i) => { const [x, y] = pos(i, ring.length); return `<g class="ir-host" data-host="${h.id}" transform="translate(${x} ${y})"><circle class="ir-pulse" r="34"/><circle class="ir-dot" r="26"/><g class="ir-ico">${iconIn(HOST_ICON[h.id] ?? 'monitor', 24)}</g><text class="ir-label" y="48">${esc(h.label)}</text></g>`; }).join('')}
            <g class="ir-host ir-offline" data-host="backup" transform="translate(${W - 60} ${H - 50})"><circle class="ir-dot" r="24"/><g class="ir-ico">${iconIn('hard-drive', 22)}</g><text class="ir-label" y="44">Offline backup</text></g>
          </svg>
          <p class="ir-legend"><span class="k inf"></span>Infected <span class="k iso"></span>Isolated <span class="k ok"></span>Clean</p>
        </div>
        <section class="ir-panel" aria-live="polite"></section>
      </div>
    </div>`;
  const $ = (s) => container.querySelector(s);
  let shown = null;   // the result of the last choice, shown until "Next"

  function drawMap() {
    for (const h of run.hosts()) {
      const g = container.querySelector(`.ir-host[data-host="${h.id}"]`);
      const was = g.dataset.state;
      g.dataset.state = h.state;
      if (was && was !== h.state) { g.classList.remove('changed'); void g.getBoundingClientRect(); g.classList.add('changed'); }
      const link = container.querySelector(`.ir-link[data-link="${h.id}"]`);
      if (link) link.dataset.state = h.state;
    }
    $('.ir-score').textContent = run.banked();
    const step = shown ? run.turn() : run.turn() + 1;   // while a result is shown, label the step it belongs to
    $('.ir-turn').textContent = !shown && run.isDone() ? 'Response complete' : `Step ${step} of ${IR.turns.length}`;
  }

  function drawPanel() {
    const panel = $('.ir-panel');
    if (shown) {
      panel.innerHTML = `<div class="ir-result ${shown.right ? 'good' : 'bad'}">
          <p class="ir-step">Incident response phase: ${esc(IR.turns[run.turn() - 1].phase)}</p>
          <h3>${shown.right ? 'Right call. +80' : 'Not the best move.'}</h3>
          <p>${esc(shown.right ? shown.rightWhy : shown.explanation)}</p>
          ${shown.right ? '' : '<p class="ir-note">The response team takes the right step for you so the night goes on. The best moves are revealed once you fly on.</p>'}
        </div>
        <button class="btn ir-next" type="button">${run.isDone() ? 'See the result' : 'Next step'}</button>`;
      panel.querySelector('.ir-next').focus({ preventScroll: true });
      return;
    }
    panel.innerHTML = `<p class="ir-step">Step ${run.turn() + 1} of ${IR.turns.length}</p>
      <h3 class="ir-situation">${esc(run.situation())}</h3>
      <p class="ir-ask">What do you do next?</p>
      <div class="opts">${run.options().map((o, i) => `<button class="opt ir-opt" type="button" data-i="${i}" data-card="${o.id}">${esc(o.text)}</button>`).join('')}</div>`;
  }

  $('.ir-panel').addEventListener('click', (e) => {
    if (secondClick(e)) return;   // the second half of a double-click on the button this panel just replaced
    const opt = e.target.closest('.ir-opt');
    if (opt && !shown) {
      shown = run.choose(Number(opt.dataset.i));
      if (!shown) return;
      save();
      if (!shown.right) { const m = $('.ir-map'); m.classList.remove('alarm'); void m.offsetWidth; m.classList.add('alarm'); }
      drawMap(); drawPanel();
      return;
    }
    if (e.target.closest('.ir-next')) {
      shown = null;
      if (run.isDone()) { finish(); return; }
      drawMap(); drawPanel();
    }
  });
  $('.mg-skip').addEventListener('click', askSkip);
  drawMap(); drawPanel();
  return () => {};
}
