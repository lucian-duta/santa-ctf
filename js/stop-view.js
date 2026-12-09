// Renders one stop: art (plus any analysis panels) on the left; prompt, progress, gate question, fix, hints and skip on the right.
// All rules live in stop-run.js. The view only draws state and forwards input. No DOM access at import time.
import { createStopRun } from './stop-run.js';
import { mountFilter, mountDecoder } from './panels.js';
import { FIX_POINTS_BY_LEG } from './scoring.js';
import { once } from './games/common.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

export function renderStop(container, stop, opts = {}) {
  if (stop.kind === 'rules' && opts.renderRules) return opts.renderRules(container, stop, opts);
  const { snapshot = null, scored = true, index = null, total = null, label = null, onEvent, onDone, confirm } = opts;
  const run = createStopRun(stop, snapshot);
  const n = stop.problems.length;

  container.innerHTML = `
    <article class="stop" aria-labelledby="stop-title">
      <div class="stop-art"><div class="stop-art-inner">${stop.art}</div></div>
      <aside class="stop-panel">
        ${index !== null ? `<p class="stop-num">Stop ${index + 1} of ${total}${label ? `, ${esc(label)}` : ''}</p>` : ''}
        <h2 id="stop-title">${esc(stop.title)}</h2>
        <p class="stop-prompt">${esc(stop.prompt)}</p>
        ${n > 1 ? '<p class="stop-count" aria-live="polite"></p>' : ''}
        <div class="stop-status" role="status" aria-live="polite"></div>
        <div class="stop-gate" hidden></div>
        <div class="stop-fix" hidden>
          <h3>${esc(stop.fix.question)}</h3>
          <div class="opts">${stop.fix.options.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}</div>
        </div>
        <div class="stop-learn" hidden>
          <p class="obj">Security+ objective ${esc(stop.objective)}, ${esc(stop.domainName)}</p>
          <h3>${esc(stop.topic)}</h3>
          <p>${esc(stop.why)}</p>
          <button class="btn next">${scored ? 'Fly on' : 'Got it'}</button>
        </div>
        <ol class="hint-list" aria-label="Hints"></ol>
        <div class="stop-tools">
          ${stop.hints.length ? `<button class="linkish hint-btn" type="button"></button>` : ''}
          ${scored ? '<button class="linkish skip-btn" type="button">Skip this stop (0 points)</button>' : ''}
        </div>
      </aside>
    </article>`;

  const $ = (s) => container.querySelector(s);
  const card = $('.stop'), art = $('.stop-art'), status = $('.stop-status');
  const gateEl = $('.stop-gate'), fixEl = $('.stop-fix'), learnEl = $('.stop-learn');
  const hots = [...art.querySelectorAll('[data-hot]')];
  hots.forEach((el, i) => { el.dataset.key = el.dataset.key ?? String(i); el.tabIndex = 0; el.setAttribute('role', 'button'); });
  if (stop.panels?.length) art.classList.add('selectable'); // so text can be copied into the filter or decoder
  if (stop.panels?.includes('filter')) mountFilter(art.querySelector('.stop-art-inner'));
  if (stop.panels?.includes('decoder')) mountDecoder(art);

  const pts = (p) => (scored ? ` +${p}` : '');
  const changed = () => { draw(); onEvent?.(run); };

  function pop(el, text, bad = false) {
    if (!scored || !el) return;
    const a = art.getBoundingClientRect(), r = el.getBoundingClientRect();
    const p = document.createElement('div');
    p.className = 'pop' + (bad ? ' bad' : '');
    p.textContent = text;
    p.style.left = `${r.left - a.left + art.scrollLeft + r.width / 2}px`;
    p.style.top = `${r.top - a.top + art.scrollTop}px`;
    art.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }

  function shake(el) {
    card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
    if (el) { el.classList.add('nope'); setTimeout(() => el.classList.remove('nope'), 700); }
  }

  function say(text, cls = '') { status.className = `stop-status ${cls}`; status.textContent = text; }

  // Paint everything from run state, so a restored snapshot looks exactly like the live one.
  function draw() {
    for (const id of run.foundIds()) for (const el of art.querySelectorAll(`[data-hot="${id}"]`)) {
      el.classList.add('found');
      el.classList.toggle('revealed', run.isRevealed(id));
    }
    const count = $('.stop-count');
    if (count) count.textContent = `Found ${run.foundIds().length} of ${n}`;
    const hb = $('.hint-btn');
    if (hb) {
      const left = stop.hints.length - run.hintsUsed();
      hb.textContent = left ? `Hint (−25% of this stop)${stop.hints.length > 1 ? `, ${left} left` : ''}` : 'No hints left';
      hb.disabled = !run.canHint();
    }
    $('.hint-list').innerHTML = run.hintTexts().map((h) => `<li>${esc(h)}</li>`).join('');
    const sk = $('.skip-btn');
    if (sk) sk.hidden = ['done', 'skipped'].includes(run.phase);

    gateEl.hidden = run.phase !== 'gate';
    if (run.phase === 'gate') {
      const g = stop.problems.find((p) => p.id === run.gateProblem()).gate;
      if (gateEl.dataset.for !== run.gateProblem()) {
        gateEl.dataset.for = run.gateProblem();
        gateEl.innerHTML = `<h3>${esc(g.question)}</h3><div class="opts">${g.options.map((o, i) => `<button class="opt" data-g="${i}"${run.triedGateOptions().includes(i) ? ' disabled' : ''}>${esc(o)}</button>`).join('')}</div>`;
      }
    }
    fixEl.hidden = !['fix', 'done'].includes(run.phase);
    if (run.phase === 'done') {
      const opts = fixEl.querySelectorAll('.opt');
      opts.forEach((b) => { b.disabled = true; });
      opts[stop.fix.answer].classList.add('right');
      fixEl.querySelector('.opts').classList.add('answered');
      learnEl.hidden = false;
    }
    art.classList.toggle('done', run.phase !== 'find');
  }

  function hit(el) {
    const res = run.click(el.dataset.hot, el.dataset.key);
    if (res.event === 'ignored') return;
    if (res.event === 'wrong') {
      shake(el);
      say(scored ? `Not that one (−${res.lost}). Finding it now scores ${res.worth}.` : 'Not that one. Look again.', 'bad');
      pop(el, `−${res.lost}`, true);
    } else if (res.event === 'gate') {
      say('Good catch. One more question about it:', 'good');
    } else {
      const target = art.querySelector(`[data-hot="${res.problem}"]`);
      say(res.event === 'found' ? `Spotted it!${pts(res.points)}` : `Here's one you missed.${pts(res.points)}`, 'good');
      pop(target, `+${res.points}`);
      if (run.phase === 'fix') say(`${n > 1 ? 'All found!' : 'Spotted it!'}${pts(res.points)} Now, how do you fix it?`, 'good');
    }
    changed();
    if (run.phase === 'fix') fixEl.querySelector('.opt')?.focus({ preventScroll: true });
  }

  // In stops where text can be copied (log hunts), a click that ends a text selection, or is part of a double-click,
  // is copying, not answering: single clicks are confirmed after a short pause.
  let pendingClick = null;
  art.addEventListener('click', (e) => {
    const el = e.target.closest('[data-hot]');
    if (!el || !art.contains(el)) return;
    if (!art.classList.contains('selectable')) { hit(el); return; }
    if (e.detail > 1) { clearTimeout(pendingClick); return; }
    if (String(getSelection?.() ?? '').trim()) return;
    pendingClick = setTimeout(() => { if (!String(getSelection?.() ?? '').trim() && el.isConnected) hit(el); }, 300);
  });
  art.addEventListener('keydown', (e) => {
    const el = e.target.closest?.('[data-hot]');
    if (el && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); if (!e.repeat) hit(el); }
  });

  gateEl.addEventListener('click', (e) => {
    const b = e.target.closest('[data-g]');
    if (!b) return;
    const res = run.answerGate(Number(b.dataset.g));
    if (res.event === 'ignored') return;
    if (res.event === 'wrong') { shake(b); say(scored ? `Not quite (−${res.lost}). Try again: now worth ${res.worth}.` : 'Not quite. Try again.', 'bad'); b.disabled = true; }
    else {
      gateEl.dataset.for = '';
      const target = art.querySelector(`[data-hot="${res.problem}"]`);
      say(res.event === 'found' ? `Correct!${pts(res.points)}` : `That was it.${pts(res.points)}`, 'good');
      pop(target, `+${res.points}`);
    }
    changed();
  });

  fixEl.addEventListener('click', (e) => {
    const b = e.target.closest('.opt');
    if (!b) return;
    const res = run.chooseFix(Number(b.dataset.i));
    if (res.event === 'ignored') return;
    if (res.event === 'wrong') b.classList.add('wrong');
    if (res.event === 'right') say(`Fixed!${pts(FIX_POINTS_BY_LEG[stop.leg])}`, 'good');
    else say('Not quite. The right fix is highlighted.', 'bad');
    changed();
    learnEl.querySelector('.next').focus({ preventScroll: true });
    learnEl.scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  });

  $('.hint-btn')?.addEventListener('click', once(() => { if (run.useHint()) changed(); }));

  $('.skip-btn')?.addEventListener('click', async () => {
    const ok = confirm ? await confirm('Skip this stop?', 'You get 0 points for it, including anything already found, and you cannot come back.', 'Skip it') : true;
    if (!ok || ['done', 'skipped'].includes(run.phase)) return;
    run.skip();
    onEvent?.(run);
    onDone?.(run.result());
  });

  learnEl.querySelector('.next').addEventListener('click', () => {
    card.classList.add('leaving');
    setTimeout(() => onDone?.(run.result()), reduced() ? 0 : 320);
  }, { once: true });

  draw();
  if (run.phase === 'done') say(run.fixResult() ? 'Fixed!' : 'The right fix is highlighted.', run.fixResult() ? 'good' : 'bad');
  return run;
}
