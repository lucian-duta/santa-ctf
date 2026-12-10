// Mini-game 2 view: traffic monitor, the network path (Internet → 3 slots → server), a card tray, and animated attack traffic.
import { createDdosRun, DDOS, SLOTS, MAX_POINTS } from './ddos-run.js';
import { runGame, pickPlace, esc, reduced } from './common.js';
import { icon } from '../icons.js';

const COLOURS = { udp: '#3fa7ff', syn: '#ffb020', http: '#c46bff', slow: '#ff5a5f' };
const NAMES = { udp: 'UDP amplification', syn: 'SYN flood', http: 'HTTP flood', slow: 'slow connections (Slowloris)' };
const cardFor = (v) => Object.values(DDOS.cards).find((c) => c.stops === v);

export function playDdos(container, { snapshot, confirm, onEvent, onDone }) {
  return runGame(container, {
    create: (snap) => createDdosRun(DDOS, snap), snapshot, max: MAX_POINTS, onEvent, onDone, confirm,
    kicker: 'Mini-game 2 of 4', title: 'DDoS defence',
    introText: `<p>Santa's website is about to be flooded in <b>4 waves</b>. Before each wave, read the <b>traffic monitor</b> and place defences on the network path. Each slot holds one card, and you have <b>${DDOS.budget} sleigh-coins</b> in total.</p>
      <ul><li>A wave fully stopped: +100</li><li>Waves 3 and 4 mix two attacks at once, so they need two defences. Stopping one of the two: +50, and the server loses 20 health</li><li>A wave that gets through: the server loses 35 health (+25 if it survives)</li><li>Health 0: the site is down and the game ends</li></ul>
      <p>You get <b>1 minute to plan</b> before each wave, or click <b>Start wave now</b> when you're ready. Defences stay in place between waves; you can move or remove them (full refund). Drag a card onto a slot, or click a card and then a slot.</p>`,
    endTitle: (r) => (r.serverDown() ? 'The website went down' : r.results().length < DDOS.waves.length ? 'Attempt ended early' : r.health() === 100 ? 'Not a single request got through' : 'The website survived'),
    endLines: (r) => r.results().map((w) => `Wave ${w.wave} (${DDOS.waves[w.wave - 1].vectors.map((v) => NAMES[v]).join(' + ')}): ${w.stopped ? 'stopped' : w.blocked?.length ? 'half stopped' : 'got through'}, +${w.points}. Right defence${DDOS.waves[w.wave - 1].vectors.length > 1 ? 's' : ''}: <b>${DDOS.waves[w.wave - 1].vectors.map((v) => esc(cardFor(v).label)).join(' + ')}</b>`),
    mountPlay, spoilers: true, resumable: (r) => r.phase === 'plan',   // nothing timed while planning: a reload carries on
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
          <p class="dd-legend"><span class="lg-real"></span>Real visitors <span class="lg-lost"></span>Visitor turned away <span class="lg-atk"></span>Attack traffic</p>
          <div class="dd-node dd-internet">Internet</div>
          ${SLOTS.map((s) => `<div class="dd-slot" data-slot="${s.id}"><span class="dd-slot-label">${s.label}</span><div class="dd-slot-card"></div></div>`).join('')}
          <div class="dd-node dd-server"><b>Santa's web server</b><div class="dd-health"><i></i></div><span class="dd-hp"></span></div>
        </div>
      </div>
      <div class="dd-tray">${Object.entries(DDOS.cards).map(([id, c]) => `
        <button class="dd-card" type="button" data-card="${id}" title="${esc(c.text)}"><b>${esc(c.label)}</b><span>${esc(c.text)}</span><small>Fits: ${c.slots.map((s) => esc(SLOTS.find((x) => x.id === s).label)).join(' or ')}</small><em>${c.cost} coin${c.cost > 1 ? "s" : ""}</em></button>`).join('')}</div>
    </div>`;
  const $ = (s) => container.querySelector(s);
  const root = $('.mg-dd'), canvas = $('.dd-canvas'), ctx = canvas.getContext('2d');
  let alive = true, last = performance.now(), parts = [], lastPhase = run.phase, lastWave = run.wave(), lastSave = 0;

  let shownKey = '';
  // On small screens the monitor scrolls: say so, until they've scrolled to the end, so the key clue isn't missed.
  const moreCue = () => { const m = $('.dd-monitor'); if (m) m.classList.toggle('more', m.scrollTop + m.clientHeight < m.scrollHeight - 6); };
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
      const lastLine = prev ? `<p class="dd-last ${prev.stopped ? 'good' : 'bad'}">Wave ${prev.wave}: ${prev.stopped ? `stopped. +${prev.points}`
        : prev.blocked?.length ? `half stopped (+${prev.points}). The ${prev.missed.map((v) => NAMES[v]).join(' and ')} got through.` : 'got through. The server lost 35 health.'}</p>` : '';
      $('.dd-monitor').innerHTML = `${lastLine}
        ${plan ? '<div class="dd-planrow"><p class="dd-plan">Wave starts in <b class="dd-count"></b></p><button class="btn btn-small-cta dd-go" type="button">Start wave now</button></div>' : `<p class="dd-plan">${run.waveStopped() ? 'Your defences are holding.' : run.blocked().length ? 'Part of the attack is getting through!' : 'Attack traffic is reaching the server!'}</p>`}
        <h4>Traffic monitor: ${esc(w.name)}</h4><ul>${w.monitor.map((m, i) => (i === 0 && w.vectors.length > 1 ? `<li class="dd-multi">${esc(m)}</li>` : `<li>${esc(m)}</li>`)).join('')}</ul><p class="dd-more" aria-hidden="true">↓ More below</p>`;
      requestAnimationFrame(moreCue);
      for (const sl of SLOTS) {
        const card = slots[sl.id], el = container.querySelector(`.dd-slot[data-slot="${sl.id}"] .dd-slot-card`);
        el.innerHTML = card ? `<span>${esc(DDOS.cards[card].label)}</span>${plan ? `<button type="button" class="btn-small dd-rm" data-rm="${sl.id}" aria-label="Remove">${icon('x')}</button>` : ''}` : '<span class="dd-empty">Empty</span>';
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
    const shown = run.phase === 'wave' ? run.health() - run.damagePerWave() * run.waveProgress() : run.health();
    $('.dd-health i').style.width = `${Math.max(0, shown)}%`;
    $('.dd-health').classList.toggle('low', shown <= 30);
    $('.dd-hp').textContent = `Health ${Math.max(0, Math.round(shown))}`;
    root.classList.toggle('attacking', run.phase === 'wave' && !run.waveStopped());
    const picked = root.querySelector('.dd-card.picked')?.dataset.card;
    for (const sl of SLOTS) container.querySelector(`.dd-slot[data-slot="${sl.id}"]`).classList.toggle('cant', !!picked && !DDOS.cards[picked].slots.includes(sl.id));
    const active = run.phase === 'wave' ? run.vectors() : [];
    for (const sl of SLOTS) {
      const el = container.querySelector(`.dd-slot[data-slot="${sl.id}"]`), card = slots[sl.id];
      const v = card && active.find((x) => DDOS.cards[card].stops === x);
      el.classList.toggle('blocking', !!v);
      let badge = el.querySelector('.dd-badge');
      if (v && !badge) { badge = document.createElement('span'); badge.className = 'dd-badge'; el.appendChild(badge); }
      if (v && badge.dataset.v !== v) { badge.dataset.v = v; badge.innerHTML = `${icon('shield-check')} Dropping ${esc(NAMES[v])}`; }
      if (!v) badge?.remove();
    }
  }

  // Traffic: real visitors (small pale dots) always flow through to the server. During a wave each attack vector flows
  // in its own lane and colour; a defence that stops it absorbs it at the slot's edge with a small burst, otherwise it
  // hits the server. In planning only real traffic moves, as on a quiet network.
  function particles(dt) {
    const r = canvas.getBoundingClientRect();
    if (canvas.width !== Math.round(r.width) || canvas.height !== Math.round(r.height)) { canvas.width = Math.round(r.width); canvas.height = Math.round(r.height); }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const pr = $('.dd-path').getBoundingClientRect();
    const leftOf = (el) => el.getBoundingClientRect().left - pr.left;
    const startX = leftOf($('.dd-internet')) + $('.dd-internet').offsetWidth;
    const serverX = leftOf($('.dd-server'));
    const slots = run.slots(), wave = run.phase === 'wave' ? run.vectors() : [];
    // Traffic runs through the lower part of the boxes, under their titles: attack lanes, then real visitors.
    const box = container.querySelector('.dd-slot').getBoundingClientRect(), top = box.top - pr.top;
    const y0 = top + box.height * 0.66, lane = (k, n) => y0 + (k - (n - 1) / 2) * 14, visitorsY = top + box.height * 0.88;
    const stopXOf = (v) => {
      const at = SLOTS.find((sl) => slots[sl.id] && DDOS.cards[slots[sl.id]].stops === v);
      const el = at && container.querySelector(`.dd-slot[data-slot="${at.id}"]`);
      return el ? leftOf(el) + el.offsetWidth * 0.45 : serverX;   // filtered inside the defence box
    };
    if (reduced()) {
      ctx.globalAlpha = .6; ctx.fillStyle = '#1f9d6b'; ctx.fillRect(startX, visitorsY - 2, serverX - startX, 4);
      wave.forEach((v, k) => { ctx.fillStyle = COLOURS[v]; ctx.fillRect(startX, lane(k, wave.length) - 5, stopXOf(v) - startX, 10); });
      ctx.globalAlpha = 1; return;
    }
    // Real visitors suffer when part of the attack gets through: a jammed link (UDP) drops them on the way in; a full
    // connection table (SYN, Slowloris) or an overloaded web server (HTTP flood) turns them away at the server.
    const missed = wave.filter((v) => stopXOf(v) === serverX);
    const failRate = !missed.length ? 0 : missed.length < wave.length ? 0.4 : 0.7;
    const jammed = missed.includes('udp');
    if (Math.random() < 0.2) {
      const fails = Math.random() < failRate;
      parts.push({ kind: 'legit', x: startX, y: visitorsY + (Math.random() - .5) * 6, v: 0.16 + Math.random() * 0.06, life: 1, r: 4,
        end: fails && jammed ? startX + (serverX - startX) * (0.25 + Math.random() * 0.4) : serverX, fails });
    }
    wave.forEach((v, k) => {
      const n = wave.length > 1 ? 1 : 2;
      for (let i = 0; i < n; i++) parts.push({ kind: v, x: startX, y: lane(k, wave.length) + (Math.random() - .5) * 8, v: 0.28 + Math.random() * 0.22, life: 1, r: 3 });
    });
    for (const p of parts) {
      const end = p.kind === 'legit' ? p.end : stopXOf(p.kind);
      p.x += p.v * dt;
      if (p.x >= end) { p.x = end; p.life -= p.kind !== 'legit' ? 0.08 : p.fails ? 0.04 : 0.2; p.hit = true; }
      ctx.globalAlpha = Math.max(0, p.life);
      const lost = p.kind === 'legit' && p.fails && p.hit;
      ctx.fillStyle = p.kind !== 'legit' ? COLOURS[p.kind] : lost ? '#f6c9cd' : '#c9f2de';
      if (p.hit && p.kind !== 'legit') {   // absorbed: a small ring that fades, so a busy defence still reads clearly
        ctx.strokeStyle = COLOURS[p.kind]; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - p.life) * 9, 0, 6.28); ctx.stroke();
      } else { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.28); ctx.fill(); }
      if (p.kind === 'legit') {
        ctx.strokeStyle = lost ? '#c62f3a' : '#1f9d6b'; ctx.lineWidth = 2; ctx.stroke();
        if (lost) { ctx.beginPath(); ctx.moveTo(p.x - 5, p.y - 5); ctx.lineTo(p.x + 5, p.y + 5); ctx.moveTo(p.x + 5, p.y - 5); ctx.lineTo(p.x - 5, p.y + 5); ctx.stroke(); }
      }
    }
    ctx.globalAlpha = 1;
    parts = parts.filter((p) => p.life > 0).slice(-700);
  }

  function frame(now) {
    if (!alive || !root.isConnected) { alive = false; return; }   // the stage was cleared (e.g. Finish now): stop quietly
    const dt = Math.min(now - last, 1000);
    last = now;
    if (!document.querySelector('dialog[open]')) run.tick(dt);   // the clock waits while a Skip/Leave question is open
    if (run.phase !== lastPhase || run.wave() !== lastWave) {   // a wave started or resolved: bank it
      lastPhase = run.phase; lastWave = run.wave();
      save();
    } else if (run.phase === 'plan' && now - lastSave > 2000) { lastSave = now; save(); }   // keep the countdown, so a reload can't refill it
    particles(dt);
    draw();
    if (run.isDone()) { alive = false; setTimeout(() => finish(), reduced() ? 200 : 1200); return; }
    requestAnimationFrame(frame);
  }

  $('.dd-monitor').addEventListener('scroll', moreCue);
  addEventListener('resize', moreCue);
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
