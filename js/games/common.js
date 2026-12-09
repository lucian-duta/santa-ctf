// Shared pieces for mini-games and the rule builder: click-or-drag placing, intro and end cards. No DOM access at import time.

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Ignores repeat activations within `ms`, so a double-click (or two team members clicking at once) counts once.
export function once(fn, ms = 600) {
  let last = -Infinity;
  return (...args) => {
    const now = performance.now();
    if (now - last < ms) return;
    last = now;
    fn(...args);
  };
}

// Lets the player move an item to a target either by dragging it or by clicking it, then clicking the target.
// sources/targets are CSS selectors inside root. onPlace(sourceEl, targetEl) decides what happens.
export function pickPlace(root, { sources, targets, onPlace }) {
  let picked = null, drag = null;
  const clear = () => { picked?.classList.remove('picked'); picked = null; root.classList.remove('placing'); };
  const pick = (el) => { clear(); picked = el; el.classList.add('picked'); root.classList.add('placing'); };

  root.addEventListener('click', (e) => {
    if (drag?.moved) return;
    const src = e.target.closest(sources), tgt = e.target.closest(targets);
    // Holding an item: a click anywhere in a target drops it there, even on an item already placed in that target.
    if (tgt && picked && root.contains(tgt) && src !== picked) { const p = picked; clear(); onPlace(p, tgt); return; }
    if (src && root.contains(src) && !src.disabled && src.getAttribute('aria-disabled') !== 'true') {
      if (picked === src) clear(); else pick(src);
      return;
    }
    if (!e.target.closest('button')) clear();
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape') clear(); });

  root.addEventListener('pointerdown', (e) => {
    const src = e.target.closest(sources);
    if (!src || !root.contains(src) || e.button !== 0 || src.getAttribute('aria-disabled') === 'true') return;
    drag = { src, x: e.clientX, y: e.clientY, moved: false, ghost: null };
  });
  root.addEventListener('pointermove', (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    if (!drag.moved) {
      drag.moved = true;
      drag.ghost = drag.src.cloneNode(true);
      drag.ghost.classList.add('drag-ghost');
      drag.ghost.style.width = `${drag.src.offsetWidth}px`;
      document.body.appendChild(drag.ghost);
      root.classList.add('placing');
    }
    drag.ghost.style.left = `${e.clientX}px`;
    drag.ghost.style.top = `${e.clientY}px`;
  });
  const end = (e) => {
    if (!drag) return;
    const d = drag;
    d.ghost?.remove();
    root.classList.remove('placing');
    if (d.moved) {
      const under = document.elementFromPoint(e.clientX, e.clientY)?.closest(targets);
      if (under && root.contains(under)) onPlace(d.src, under);
      setTimeout(() => { drag = null; }, 0); // swallow the click that follows a drag
    } else drag = null;
  };
  addEventListener('pointerup', end);
  addEventListener('pointercancel', (e) => { drag?.ghost?.remove(); drag = null; root.classList.remove('placing'); });
  return { clear, destroy: () => removeEventListener('pointerup', end) };
}

// A card over the stage that explains a mini-game. Resolves when the team clicks start.
export function introCard(container, { title, kicker, text, startLabel = 'Start', extra = '' }) {
  container.innerHTML = `<div class="mg mg-intro"><p class="mg-kicker">${esc(kicker)}</p><h2>${esc(title)}</h2>
    <div class="mg-intro-text">${text}</div>${extra}<button class="btn mg-start" type="button">${esc(startLabel)}</button></div>`;
  const b = container.querySelector('.mg-start');
  b.focus({ preventScroll: true });
  return new Promise((r) => b.addEventListener('click', r, { once: true }));
}

// The result card at the end of a mini-game. Resolves on "Fly on".
export function endCard(container, { title, points, max, lines = [], note = '' }) {
  container.innerHTML = `<div class="mg mg-end"><p class="mg-kicker">Mini-game complete</p><h2>${esc(title)}</h2>
    <p class="mg-score"><b>${points}</b> of ${max} points</p>${note ? `<p class="mg-note">${esc(note)}</p>` : ''}
    ${lines.length ? `<ul class="mg-review">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
    <button class="btn mg-next" type="button">Fly on</button></div>`;
  const b = container.querySelector('.mg-next');
  b.focus({ preventScroll: true });
  return new Promise((r) => b.addEventListener('click', r, { once: true }));
}

// Runs a mini-game's life cycle around a pure run object:
//   intro card → play (the game's own view) → end card → onDone.
// A reload during play ends the game with the points banked so far (refreshing can never be a retry).
// Skip is offered on the intro and during play, and scores 0.
export function runGame(container, { run, title, kicker, introText, max, mountPlay, endLines = () => [], endTitle = () => title, onEvent, onDone, confirm }) {
  const save = () => onEvent?.(run);
  const done = (skipped = false) => onDone?.({ points: skipped ? 0 : run.banked(), skipped, hints: 0 });
  let stopPlay = () => {};

  async function askSkip() {
    const ok = confirm ? await confirm('Skip this mini-game?', 'You get 0 points for it, including any already scored, and you cannot come back.', 'Skip it') : true;
    if (!ok || run.isDone() || run.phase === 'skipped') return;
    stopPlay();
    run.skip();
    save();
    done(true);
  }

  async function finish(note = '') {
    stopPlay();
    save();
    await endCard(container, { title: endTitle(run), points: run.banked(), max, lines: endLines(run), note });
    done(false);
  }

  (async () => {
    if (run.phase === 'skipped') return done(true);
    if (run.phase === 'done') return finish();
    if (run.phase !== 'intro') {
      run.end?.();
      return finish('The page was reloaded, so this mini-game ended with the points you had at that moment.');
    }
    const started = introCard(container, { title, kicker, text: introText, startLabel: 'Start',
      extra: '<button class="linkish mg-skip" type="button">Skip this mini-game (0 points)</button>' });
    container.querySelector('.mg-skip').addEventListener('click', askSkip);
    await started;
    if (run.phase === 'skipped') return;
    run.start();
    save();
    stopPlay = mountPlay(container, run, { save, finish, askSkip }) ?? (() => {});
  })();
  return run;
}
