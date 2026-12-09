// Mini-game 2 view: traffic monitor, the network path (Internet → 3 slots → server), a card tray, and animated attack traffic.
import { createDdosRun, DDOS, SLOTS, MAX_POINTS } from './ddos-run.js';
import { runGame, pickPlace, esc, reduced } from './common.js';

const COLOURS = { udp: '#3fa7ff', syn: '#ffb020', http: '#c46bff', slow: '#ff5a5f' };

export function playDdos(container, { snapshot, confirm, onEvent, onDone }) {
  return runGame(container, {
    create: (snap) => createDdosRun(DDOS, snap), snapshot, max: MAX_POINTS, onEvent, onDone, confirm,
    kicker: 'Mini-game 2 of 4', title: 'DDoS defence',
    introText: `<p>Santa's website is about to be flooded in <b>4 waves</b>. Before each wave, read the <b>traffic monitor</b> and place defences on the network path. Each slot holds one card, and you have <b>${DDOS.budget} sleigh-coins</b> in total.</p>
      <ul><li>A wave stopped by the right defence: +100</li><li>A wave that gets through costs the server 35 health (+25 if it survives)</li><li>Health 0: the site is down and the game ends</li></ul>
      <p>You get <b>2 minutes to plan</b> before each wave, or click <b>Start wave now</b> when you're ready. You can move or remove cards (full refund) between waves. Drag a card onto a slot, or click a card and then a slot.</p>`,
    endTitle: (r) => (r.serverDown() ? 'The website went down' : r.health() === 100 ? 'Not a single request got through' : 'The website survived'),
    endLines: (r) => r.results().map((w) => `Wave ${w.wave} (${esc(DDOS.waves[w.wave - 1].kind.toUpperCase())}): ${w.stopped ? 'stopped' : 'got through'}, +${w.points}. Stopped by: <b>${esc(Object.values(DDOS.cards).find((c) => c.stops === w.wave).label)}</b>`),
    mountPlay, spoilers: true,
  });
}

function mountPlay(container, run, { save, finish, askSkip, attempt = 1 }) {
  container.innerHTML = `
    <div class="mg mg-dd">
      <header class="mg-head"><h2>DDoS defence</h2>
        <div class="mg-stats"><span class="dd-wave"></span><span>Coins <b class="dd-coins"></b></span><span>Score <b class="dd-score"></b></span></div>
        <button class="linkish mg-skip" type="button">${attempt > 1 ? 'Give up this attempt' : 'Skip (0 points)'}</button></header>
      <div class="dd-body">
        <aside class="dd-monitor" aria-live="polite"></aside>
        <div class="dd-path">
          <canvas class="dd-canvas"></canvas>
          <div class="dd-node dd-internet">Internet</div>
          ${SLOTS.map((s) => `<div class="dd-slot" data-slot="${s.id}"><span class="dd-slot-label">${s.label}</span><div class="dd-slot-card"></div></div>`).join('')}
          <div class="dd-node dd-server"><b>Santa's web server</b><div class="dd-health"><i></i></div><span class="dd-hp"></span></div>
        </div>
      </div>
      <div class="dd-tray">${Object.entries(DDOS.cards).map(([id, c]) => `
        <button class="dd-card" type="button" data-card="${id}"><b>${esc(c.label)}</b><span>${esc(c.text)}</span><em>${c.cost} coin${c.cost > 1 ? "s" : ""}</em></button>`).join('')}</div>
    </div>`;
  const $ = (s) => container.querySelector(s);
  const root = $('.mg-dd'), canvas = $('.dd-canvas'), ctx = canvas.getContext('2d');
  let alive = true, last = performance.now(), parts = [], lastPhase = run.phase, lastWave = run.wave();

  let shownKey = '';
  function draw() {
    const plan = run.phase === 'plan', w = run.monitor(), slots = run.slots();
    // Rebuild markup only when something changed, so buttons are never swapped out under the pointer.
    const key = JSON.stringify([run.phase, run.wave(), slots, run.coins(), run.waveStopped()]);
    if (key !== shownKey) {
      shownKey = key;
      $('.dd-wave').textContent = run.isDone() ? 'All waves over' : `${w.name} of ${DDOS.waves.length}${plan ? ', planning' : ', under attack'}`;
      $('.dd-coins').textContent = run.coins();
      $('.dd-score').textContent = run.banked();
      const prev = plan ? run.results().at(-1) : null;   // how the last wave went, so planning starts from feedback
      const lastLine = prev ? `<p class="dd-last ${prev.stopped ? 'good' : 'bad'}">Wave ${prev.wave}: ${prev.stopped ? `stopped. +${prev.points}` : 'got through. The server lost 35 health.'}</p>` : '';
      $('.dd-monitor').innerHTML = `${lastLine}
        ${plan ? '<div class="dd-planrow"><p class="dd-plan">Wave starts in <b class="dd-count"></b></p><button class="btn btn-small-cta dd-go" type="button">Start wave now</button></div>' : `<p class="dd-plan">${run.waveStopped() ? 'Your defences are holding.' : 'Traffic is reaching the server!'}</p>`}
        <h4>Traffic monitor: ${esc(w.name)}</h4><ul>${w.monitor.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>`;
      for (const sl of SLOTS) {
        const card = slots[sl.id], el = container.querySelector(`.dd-slot[data-slot="${sl.id}"] .dd-slot-card`);
        el.innerHTML = card ? `<span>${esc(DDOS.cards[card].label)}</span>${plan ? `<button type="button" class="btn-small dd-rm" data-rm="${sl.id}" aria-label="Remove">✕</button>` : ''}` : '<span class="dd-empty">Empty</span>';
        el.parentElement.classList.toggle('filled', !!card);
      }
      for (const b of container.querySelectorAll('.dd-card')) {
        const c = DDOS.cards[b.dataset.card], used = Object.values(slots).includes(b.dataset.card);
        b.classList.toggle('used', used);
        b.setAttribute('aria-disabled', String(!plan || used || c.cost > run.coins()));
      }
    }
    const count = $('.dd-count');
    if (count) { const t = Math.ceil(run.planLeft() / 1000); count.textContent = `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`; }
    const shown = run.phase === 'wave' && !run.waveStopped() ? run.health() - 35 * run.waveProgress() : run.health();
    $('.dd-health i').style.width = `${Math.max(0, shown)}%`;
    $('.dd-health').classList.toggle('low', shown <= 30);
    $('.dd-hp').textContent = `Health ${Math.max(0, Math.round(shown))}`;
    root.classList.toggle('attacking', run.phase === 'wave' && !run.waveStopped());
  }

  // Particle streams: attack traffic flows from the Internet; it stops at the slot holding the right card, or hits the server.
  function particles(dt) {
    const r = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(r.width) || canvas.height !== Math.round(r.height)) { canvas.width = Math.round(r.width); canvas.height = Math.round(r.height); }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (run.phase !== 'wave') { parts = []; return; }
    const w = run.monitor(), colour = COLOURS[w.kind];
    const pr = $('.dd-path').getBoundingClientRect();
    const xOf = (el) => el.getBoundingClientRect().left - pr.left;   // traffic stops at the slot's edge, not over its text
    const slots = run.slots();
    const stopSlot = SLOTS.find((s) => slots[s.id] && DDOS.cards[slots[s.id]].stops === run.wave() + 1);
    const stopX = stopSlot ? xOf(container.querySelector(`.dd-slot[data-slot="${stopSlot.id}"]`)) : xOf($('.dd-server'));
    const y0 = canvas.height / 2;
    if (reduced()) {
      ctx.fillStyle = colour; ctx.globalAlpha = .55;
      ctx.fillRect(40, y0 - 6, stopX - 40, 12); ctx.globalAlpha = 1; return;
    }
    for (let i = 0; i < 6; i++) parts.push({ x: 40, y: y0 + (Math.random() - .5) * 90, v: 0.25 + Math.random() * 0.25, life: 1 });
    ctx.fillStyle = colour;
    for (const p of parts) {
      p.x += p.v * dt;
      if (p.x >= stopX) { p.life -= 0.15; p.x = stopX; }
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    parts = parts.filter((p) => p.life > 0).slice(-500);
  }

  function frame(now) {
    if (!alive || !root.isConnected) { alive = false; return; }   // the stage was cleared (e.g. Finish now): stop quietly
    const dt = Math.min(now - last, 1000);
    last = now;
    if (!document.querySelector('dialog[open]')) run.tick(dt);   // the clock waits while a Skip/Leave question is open
    if (run.phase !== lastPhase || run.wave() !== lastWave) {   // a wave started or resolved: bank it
      lastPhase = run.phase; lastWave = run.wave();
      save();
    }
    particles(dt);
    draw();
    if (run.isDone()) { alive = false; setTimeout(() => finish(), reduced() ? 200 : 1200); return; }
    requestAnimationFrame(frame);
  }

  pickPlace(root, {
    sources: '.dd-card', targets: '.dd-slot',
    onPlace: (card, slot) => {
      const res = run.place(card.dataset.card, slot.dataset.slot);
      if (!res.ok) {
        const msg = { slot: 'That card does not fit in this slot.', coins: 'Not enough coins.', occupied: 'That slot is taken: remove the card first.', used: 'That card is already placed.', phase: 'Wait for the wave to end.' }[res.reason];
        slot.dataset.msg = msg; slot.classList.remove('nope'); void slot.offsetWidth; slot.classList.add('nope');
        setTimeout(() => { delete slot.dataset.msg; slot.classList.remove('nope'); }, 1600);
      } else save();
      draw();
    },
  });
  root.addEventListener('click', (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { run.remove(rm.dataset.rm); save(); draw(); return; }
    if (e.target.closest('.dd-go')) { run.startWave(); save(); draw(); }
  });
  $('.mg-skip').addEventListener('click', askSkip);
  draw();
  requestAnimationFrame((t) => { last = t; frame(t); });
  return () => { alive = false; };
}
