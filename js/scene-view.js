// Renders one stop: the scene art on the left, prompt, fix question and the "why it matters" card on the right.
// All rules live in scene-run.js; this file only draws and forwards clicks. No DOM access at import time.
import { createSceneRun } from './scene-run.js';
import { FIX_POINTS } from './scoring.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function renderScene(container, scene, { onDone, onChange, scored = true, index = null, total = null, wrong = 0 } = {}) {
  const run = createSceneRun(scene, { wrong });
  container.innerHTML = `
    <article class="stop" aria-labelledby="stop-title">
      <div class="stop-art">${scene.art}</div>
      <aside class="stop-panel">
        ${index !== null ? `<p class="stop-num">Stop ${index + 1} of ${total}</p>` : ''}
        <h2 id="stop-title">${esc(scene.title)}</h2>
        <p class="stop-prompt">${esc(scene.prompt)}</p>
        <div class="stop-status" role="status" aria-live="polite"></div>
        <div class="stop-fix" hidden>
          <h3>${esc(scene.fix.question)}</h3>
          <div class="opts">${scene.fix.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        </div>
        <div class="stop-learn" hidden>
          <p class="obj">Security+ objective ${esc(scene.objective)}, ${esc(scene.domainName)}</p>
          <h3>${esc(scene.topic)}</h3>
          <p>${esc(scene.why)}</p>
          <button class="btn next">${scored ? 'Fly on' : 'Got it'}</button>
        </div>
      </aside>
    </article>`;

  const card = container.querySelector('.stop');
  const art = container.querySelector('.stop-art');
  const status = container.querySelector('.stop-status');
  const fix = container.querySelector('.stop-fix');
  const learn = container.querySelector('.stop-learn');
  const correctEl = art.querySelector('[data-hot="correct"]');
  const pts = (n) => (scored ? ` +${n}` : '');

  const hots = [...art.querySelectorAll('[data-hot]')];
  for (const el of hots) {
    el.setAttribute('tabindex', '0');
    el.setAttribute('role', 'button');
  }

  function pop(el, text, bad = false) {
    if (!scored && !bad) return;
    const a = art.getBoundingClientRect(), r = el.getBoundingClientRect();
    const p = document.createElement('div');
    p.className = 'pop' + (bad ? ' bad' : '');
    p.textContent = text;
    p.style.left = `${r.left - a.left + art.scrollLeft + r.width / 2}px`;
    p.style.top = `${r.top - a.top + art.scrollTop}px`;
    art.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }

  function hit(el) {
    const res = run.clickHot(el.dataset.hot, hots.indexOf(el));
    if (res.event === 'ignored') return;
    if (res.event === 'wrong') {
      card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
      el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 700);
      status.className = 'stop-status bad';
      status.textContent = 'Not that one. Look again.';
      if (scored) pop(el, '−', true);
      onChange?.(run.result(), run);
      return;
    }
    correctEl.classList.add('found');
    art.classList.add('done');
    status.className = 'stop-status good';
    status.textContent = res.event === 'spotted' ? `Spotted it!${pts(res.points)}` : `Here it is.${pts(res.points)}`;
    pop(correctEl, `+${res.points}`);
    onChange?.(run.result(), run);
    fix.hidden = false;
    fix.querySelector('.opt').focus({ preventScroll: true });
  }

  art.addEventListener('click', (e) => { const el = e.target.closest('[data-hot]'); if (el && art.contains(el)) hit(el); });
  art.addEventListener('keydown', (e) => {
    const el = e.target.closest?.('[data-hot]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) hit(el); }
  });

  fix.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const res = run.chooseFix(Number(b.dataset.i));
    if (res.event === 'ignored') return;
    const btns = fix.querySelectorAll('.opt');
    btns.forEach((x) => { x.disabled = true; });
    btns[res.answer].classList.add('right');
    if (res.event === 'wrong') b.classList.add('wrong');
    status.className = `stop-status ${res.event === 'right' ? 'good' : 'bad'}`;
    status.textContent = res.event === 'right' ? `Fixed!${pts(FIX_POINTS)}` : 'Not quite. The right fix is highlighted.';
    fix.querySelector('.opts').classList.add('answered');
    learn.hidden = false;
    learn.querySelector('.next').focus({ preventScroll: true });
    learn.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    onChange?.(run.result(), run);
  });

  learn.querySelector('.next').addEventListener('click', () => {
    card.classList.add('leaving');
    setTimeout(() => onDone?.(run.result()), matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 320);
  }, { once: true });

  return run;
}
