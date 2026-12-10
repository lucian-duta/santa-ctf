// s14 view: a rule-card tray, a 3-slot rule list above a fixed default deny, a Test button and Submit.
import { createRulesRun } from './rules-run.js';
import { pickPlace, esc, reduced, once } from '../games/common.js';

import { icon as svg } from '../icons.js';

const actionIcon = (action) => (action === 'allow' ? svg('check', 'ico-ok') : svg('ban', 'ico-bad'));

export function renderRules(container, stop, opts = {}) {
  const { snapshot = null, scored = true, index = null, total = null, label = null, onEvent, onDone, confirm } = opts;
  const run = createRulesRun(stop, snapshot);
  let lastTest = null;

  container.innerHTML = `
    <article class="stop stop-rules" aria-labelledby="stop-title">
      <div class="stop-art"><div class="rb">
        <section class="rb-tray" aria-label="Rule cards"><h4>Rule cards</h4><div class="rb-cards"></div></section>
        <section class="rb-list" aria-label="Your firewall rules"><h4>Your rules (checked top to bottom)</h4><ol class="rb-slots"></ol>
          <p class="rb-default">${actionIcon('block')} (default) Block everything else</p></section>
        <section class="rb-results" aria-live="polite"></section>
      </div></div>
      <aside class="stop-panel">
        ${index !== null ? `<p class="stop-num">Stop ${index + 1} of ${total}${label ? `, ${esc(label)}` : ''}</p>` : ''}
        <h2 id="stop-title">${esc(stop.title)}</h2>
        <p class="stop-prompt">${esc(stop.prompt)}</p>
        <p class="rb-how">Drag cards into the slots, or click a card then a slot. Test runs 4 connections through your rules: the first test is free, each further one costs 50 points.</p>
        <div class="row rb-actions"><button class="btn btn-quiet rb-test" type="button"></button><button class="btn rb-submit" type="button">Submit rules</button></div>
        <div class="stop-status" role="status" aria-live="polite"></div>
        <div class="stop-learn" hidden>
          <p class="obj">Security+ objective ${esc(stop.objective)}, ${esc(stop.domainName)}</p>
          <h3>${esc(stop.topic)}</h3><p>${esc(stop.why)}</p>
          <button class="btn next">Fly on</button>
        </div>
        <ol class="hint-list" aria-label="Hints"></ol>
        <div class="stop-tools">
          <button class="linkish hint-btn" type="button"></button>
          ${scored ? '<button class="linkish skip-btn" type="button">Skip (0 points)</button>' : ''}
        </div>
      </aside>
    </article>`;

  const $ = (s) => container.querySelector(s);
  let picker = null;
  const changed = () => { picker?.clear(); draw(); onEvent?.(run); };

  function draw() {
    const list = run.list(), open = run.phase === 'build';
    $('.rb-cards').innerHTML = Object.entries(stop.cards).map(([id, c]) => {
      const used = list.includes(id);
      return `<button type="button" class="rb-card ${c.action}${used ? ' used' : ''}" data-card="${id}" aria-disabled="${used || !open}">${actionIcon(c.action)} ${esc(c.label)}</button>`;
    }).join('');
    $('.rb-slots').innerHTML = [0, 1, 2].map((i) => {
      const id = list[i];
      if (!id) return `<li class="rb-slot empty" data-slot="${i}"${open ? ' tabindex="0"' : ''}><span>${open ? `Rule ${i + 1}: drop a card here` : `Rule ${i + 1}: (empty)`}</span></li>`;
      const c = stop.cards[id];
      return `<li class="rb-slot ${c.action}" data-slot="${i}"${open ? ' tabindex="0"' : ''}><span>${actionIcon(c.action)} ${esc(c.label)}</span>
        ${open ? `<span class="rb-tools"><button type="button" class="btn-small" data-up="${i}" aria-label="Move up"${i === 0 ? ' disabled' : ''}>${svg('arrow-up')}</button><button type="button" class="btn-small" data-down="${i}" aria-label="Move down"${i === list.length - 1 ? ' disabled' : ''}>${svg('arrow-down')}</button><button type="button" class="btn-small" data-rm="${i}" aria-label="Remove">${svg('x')}</button></span>` : ''}</li>`;
    }).join('');
    const left = run.testsLeft();
    $('.rb-test').textContent = left === 3 ? 'Test (free)' : left ? `Test (−50, ${left} left)` : 'No tests left';
    $('.rb-test').disabled = !open || !left;
    $('.rb-submit').disabled = !open;
    $('.hint-btn').textContent = run.hintsUsed() < stop.hints.length ? `Hint (−25%), ${stop.hints.length - run.hintsUsed()} left` : 'No hints left';
    $('.hint-btn').disabled = !open || run.hintsUsed() >= stop.hints.length;
    $('.hint-list').innerHTML = run.hintTexts().map((h) => `<li>${esc(h)}</li>`).join('');
    const sk = $('.skip-btn'); if (sk) sk.hidden = !open;
    $('.stop-tools').hidden = !open;
    const res = lastTest ?? (run.phase === 'done' ? { results: run.lastResults() } : null);
    const word = (a) => (a === 'allow' ? 'Allowed' : 'Blocked');
    $('.rb-results').innerHTML = `<h4>${run.phase === 'done' ? 'Final check' : res ? 'Test results' : 'The 4 test connections'}</h4><table class="sc-table sc-small"><tr><th>Connection to port 22 from</th><th>Your rules</th><th>Should be</th></tr>${
      (res ? res.results : stop.hosts).map((r) => `<tr class="${!res ? '' : r.got === r.expected ? 'ok' : 'bad'}"><td>${esc(r.label)} <span class="sc-mono">${r.ip}</span></td><td>${res ? `${word(r.got)} ${r.got === r.expected ? svg('check') : svg('x')}` : '? (test to see)'}</td><td>${word(r.expected)}</td></tr>`).join('')}</table>`;
    if (run.phase === 'done') $('.stop-learn').hidden = false;
  }

  picker = pickPlace($('.rb'), {
    sources: '.rb-card', targets: '.rb-slot',
    onPlace: (src, slot) => { if (run.add(src.dataset.card, Number(slot.dataset.slot))) { lastTest = null; changed(); } },
  });
  $('.rb-slots').addEventListener('keydown', (e) => {
    const slot = e.target.closest('.rb-slot');
    if (slot && e.target === slot && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); slot.click(); }
  });
  $('.rb-slots').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.up) run.move(Number(b.dataset.up), Number(b.dataset.up) - 1);
    else if (b.dataset.down) run.move(Number(b.dataset.down), Number(b.dataset.down) + 1);
    else if (b.dataset.rm) run.remove(Number(b.dataset.rm));
    else return;
    lastTest = null;
    changed();
  });
  $('.rb-test').addEventListener('click', once(() => {
    const t = run.test();
    if (!t) return;
    lastTest = t;
    const status = $('.stop-status');
    status.className = 'stop-status';
    status.textContent = t.cost ? `Test run (−${t.cost} points).` : 'Test run (free).';
    changed();
    $('.rb-results').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  }));
  $('.rb-submit').addEventListener('click', async () => {
    const ok = confirm ? await confirm('Submit these rules?', 'You can only submit once. Your rules will be checked against all four connections.', 'Submit') : true;
    if (!ok) return;
    const r = run.submit();
    if (!r) return;
    lastTest = null;
    const status = $('.stop-status');
    status.className = `stop-status ${r.pass ? 'good' : 'bad'}`;
    const extra = Math.max(0, run.testsUsed() - 1), cuts = [];
    if (extra) cuts.push(`−${extra * 50} for ${extra} extra test${extra > 1 ? 's' : ''}`);
    if (run.hintsUsed()) cuts.push(`−${run.hintsUsed() * 25}% for ${run.hintsUsed() > 1 ? `${run.hintsUsed()} hints` : 'the hint'}`);
    status.textContent = r.pass ? `Rules work! +${run.score()}${cuts.length ? ` (400 ${cuts.join(', ')})` : ''}` : 'Those rules let the wrong traffic through, or block Santa. 0 points.';
    changed();
    $('.stop-learn .next').focus({ preventScroll: true });
    $('.stop-learn .next').scrollIntoView({ block: 'nearest', behavior: reduced() ? 'auto' : 'smooth' });
  });
  $('.hint-btn').addEventListener('click', once(() => { if (run.useHint()) changed(); }));
  $('.skip-btn')?.addEventListener('click', async () => {
    const ok = confirm ? await confirm('Skip this stop?', 'You get 0 points for it and cannot come back.', 'Skip it') : true;
    if (!ok || run.phase !== 'build') return;
    run.skip(); onEvent?.(run); onDone?.(run.result());
  });
  $('.stop-learn .next').addEventListener('click', () => {
    $('.stop').classList.add('leaving');
    setTimeout(() => onDone?.(run.result()), reduced() ? 0 : 320);
  }, { once: true });

  draw();
  return run;
}
