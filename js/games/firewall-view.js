// Mini-game 1 view: rule sheet on the left, a lane where packets slide toward the firewall, Allow / Block below.
import { createFirewallRun, FIREWALL, MAX_POINTS } from './firewall-run.js';
import { runGame, esc, reduced, once, secondClick } from './common.js';
import { icon } from '../icons.js';

const label = (p) => `<b>${p.proto} ${p.port}</b><span>${p.src} → ${p.dst}</span>`;
const ruleSheet = () => `<aside class="fw-rules"><h4>Rule sheet (first match wins)</h4><ol>${FIREWALL.rules.map((r) => `<li class="${r.action}">${esc(r.text)}</li>`).join('')}</ol></aside>`;
const fmt = (ms) => `${Math.max(0, Math.ceil(ms / 1000))}s`;

export function playFirewall(container, { snapshot, confirm, onEvent, onDone }) {
  return runGame(container, {
    create: (snap) => createFirewallRun(FIREWALL, snap), snapshot, max: MAX_POINTS, onEvent, onDone, confirm,
    kicker: 'Mini-game 1 of 4', title: 'Firewall rush',
    introText: `<p>Packets are racing toward the workshop firewall. For each one, check the rule sheet (below) and decide: <b>Allow</b> or <b>Block</b>.</p>
      <ul><li>Right call: +15</li><li>Blocking good traffic: −10</li><li>Allowing a packet the rules say to block (a <b>breach</b>): −20</li><li>A packet that reaches the wall undecided: 0 if it was legitimate, a breach if it wasn't</li></ul>
      <p>The highlighted packet is always the one your next decision applies to. Keys: <kbd>A</kbd> allow, <kbd>B</kbd> block. About 70 seconds; it speeds up. 24 packets, maximum 300 points.</p>
      ${ruleSheet()}<p>The rule sheet stays on screen while you play.</p>`,
    endTitle: (r) => (r.settled() < FIREWALL.packets.length ? 'Attempt ended early' : r.breaches() ? `${r.breaches()} breach${r.breaches() > 1 ? 'es' : ''} got through` : 'Not a single breach'),
    endLines: (r) => r.review().slice(0, 8).map((p) =>
      `<span class="sc-mono">${p.proto} ${p.port} ${p.src} → ${p.dst}</span>: should be <b>${p.verdict === 'allow' ? 'allowed' : 'blocked'}</b> (rule ${p.rule})${p.decided ? '' : ', it reached the wall undecided'}`),
    mountPlay,
  });
}

function mountPlay(container, run, { save, finish, askSkip, attempt = 1 }) {
  container.innerHTML = `
    <div class="mg mg-fw">
      <header class="mg-head"><h2>Firewall rush</h2>
        <div class="mg-stats"><span>Score <b class="fw-score">0</b></span><span>Breaches <b class="fw-breach">0</b></span><span>Time left <b class="fw-time"></b></span></div>
        <button class="linkish mg-skip" type="button">${attempt > 1 ? 'Give up this attempt' : 'Skip (0 points)'}</button></header>
      <div class="fw-body">
        ${ruleSheet()}
        <div class="fw-lane" aria-live="polite"><div class="fw-net">Workshop network</div><div class="fw-wall" aria-hidden="true"></div><div class="fw-packets"></div></div>
      </div>
      <div class="fw-controls">
        <button class="btn fw-allow" type="button">${icon('check')} Allow <kbd>A</kbd></button>
        <button class="btn fw-block" type="button">${icon('ban')} Block <kbd>B</kbd></button>
        <span class="fw-note">Your decision applies to the highlighted packet.</span>
      </div>
    </div>`;
  const $ = (s) => container.querySelector(s);
  const lane = $('.fw-packets'), root = $('.mg-fw');
  const els = new Map();     // packet id → element on screen
  const gone = new Map();    // packets that just reached the wall: a late press can still re-stamp them
  let alive = true, last = performance.now();

  // One decision per 200 ms: a double-click or two people pressing at once must not decide the next packet too.
  const decide = once((choice) => decideNow(choice), 200);
  function decideNow(choice) {
    if (!root.isConnected) return;
    const res = run.decide(choice);
    if (res.event !== 'decided') return;
    const el = els.get(res.packet) ?? gone.get(res.packet);
    if (el) {
      el.classList.remove('missed', 'ok', 'bad', 'next');
      el.classList.add(choice === 'allow' ? 'st-allow' : 'st-block', res.correct ? 'ok' : 'bad');
      el.dataset.stamp = res.correct ? (choice === 'allow' ? 'ALLOWED' : 'BLOCKED') : res.breach ? 'BREACH' : 'WRONG';
      if (!res.late) setTimeout(() => el.remove(), reduced() ? 250 : 650);
      els.delete(res.packet);
      gone.delete(res.packet);
    }
    if (res.breach) flash();
    save();
    draw();
  }

  function flash() {
    root.classList.remove('breach'); void root.offsetWidth; root.classList.add('breach');
  }

  function draw() {
    const w = lane.clientWidth;
    const vis = run.visible();
    for (const [id, el] of els) if (!vis.some((p) => p.id === id)) {   // reached the wall undecided
      const o = run.outcome(id);
      el.classList.remove('next');   // only the packet your next press applies to wears the ring
      el.classList.add('missed', o && o.delta < 0 ? 'bad' : 'ok');
      el.dataset.stamp = o && o.delta < 0 ? 'BREACH' : 'MISSED';
      if (o && o.delta < 0) flash();
      gone.set(id, el);
      setTimeout(() => { el.remove(); gone.delete(id); }, 700);   // stays (and stays pressable) for the 600 ms grace
      els.delete(id);
    }
    vis.forEach((p, i) => {
      let el = els.get(p.id);
      if (!el) {
        el = document.createElement('div');
        el.className = 'pk';
        el.dataset.id = p.id;
        el.innerHTML = label(p);
        lane.appendChild(el);
        els.set(p.id, el);
      }
      el.classList.toggle('next', i === 0);
      el.style.transform = `translateX(${Math.round((1 - p.progress) * (w - 210))}px)`;
      el.style.top = `${8 + ((p.id * 37) % 4) * 22}%`;
    });
    $('.fw-score').textContent = run.banked();
    $('.fw-breach').textContent = run.breaches();
    $('.fw-time').textContent = fmt(run.duration() - run.elapsed());
  }

  function frame(now) {
    if (!alive || !root.isConnected) { alive = false; return; }   // the stage was cleared (e.g. Finish now): stop quietly
    const dt = now - last;
    last = now;
    const before = run.settled();
    if (!document.querySelector('dialog[open]')) run.tick(dt);   // the clock waits while a Skip/Leave question is open
    if (run.settled() !== before) save();   // a packet reached the wall: bank it
    draw();
    if (run.isDone()) { alive = false; setTimeout(() => finish(), reduced() ? 200 : 900); return; }
    requestAnimationFrame(frame);
  }

  const onKey = (e) => {
    if (!alive || !root.isConnected || e.repeat || document.querySelector('dialog[open]')) return;
    if (e.key === 'a' || e.key === 'A') decide('allow');
    if (e.key === 'b' || e.key === 'B') decide('block');
  };
  addEventListener('keydown', onKey);
  // Buttons never keep focus: otherwise Space or Enter would click them again and decide the next packet.
  for (const [sel, choice] of [['.fw-allow', 'allow'], ['.fw-block', 'block']]) {
    const b = $(sel);
    b.addEventListener('mousedown', (e) => e.preventDefault());
    b.addEventListener('click', (e) => { if (!secondClick(e)) decide(choice); b.blur(); });   // a double/triple click on Start must not land here
  }
  $('.mg-skip').addEventListener('click', askSkip);
  draw();
  requestAnimationFrame((t) => { last = t; frame(t); });
  return () => { alive = false; removeEventListener('keydown', onKey); };
}
