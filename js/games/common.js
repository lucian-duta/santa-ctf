// Shared pieces for mini-games and the rule builder: click-or-drag placing, intro and end cards. No DOM access at import time.
import { createAttempts } from './retry.js';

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
      if (picked === src) { if (e.detail < 2) clear(); } else pick(src);   // a double-click keeps it picked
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
  // On window, not root: the ghost must keep following the pointer outside the play area.
  const move = (e) => {
    if (!root.isConnected) { removeEventListener('pointermove', move); removeEventListener('pointerup', end); return; }   // that stage is gone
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
  };
  addEventListener('pointermove', move);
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
  return { clear, destroy: () => { removeEventListener('pointerup', end); removeEventListener('pointermove', move); } };
}

// A card over the stage that explains a mini-game. Resolves when the team clicks start.
export const READ_SECONDS = 15;

// The second click of a double-click (detail 2+) lands on whatever replaced the button that was clicked: on a card or
// panel that just appeared it must not count as a choice. A single click or a key press (detail 0/1) always counts.
export const secondClick = (e) => e.detail > 1;

// The intro card. On a first attempt Start stays locked for `readSeconds` so teams read the rules first (and a
// double-click or Enter carried over from the previous screen can't start the game unseen). Skip is never locked.
export function introCard(container, { title, kicker, text, startLabel = 'Start', extra = '', readSeconds = 0 }) {
  container.innerHTML = `<div class="mg mg-intro"><p class="mg-kicker">${esc(kicker)}</p><h2>${esc(title)}</h2>
    <div class="mg-intro-text">${text}</div>
    <div class="mg-intro-actions"><button class="btn mg-start" type="button">${esc(startLabel)}</button>${extra}</div></div>`;
  const b = container.querySelector('.mg-start');
  let left = readSeconds;
  const lock = () => {
    if (!b.isConnected) return;
    if (left <= 0) { b.disabled = false; b.textContent = startLabel; b.focus({ preventScroll: true }); return; }
    b.disabled = true;
    b.textContent = `Read the rules: ${startLabel} unlocks in ${left}s`;
    left -= 1;
    setTimeout(lock, 1000);
  };
  lock();
  return new Promise((r) => b.addEventListener('click', (e) => { if (!b.disabled && !secondClick(e)) r(); }));
}

// The result card at the end of a mini-game. Resolves 'next' (Fly on) or 'retry' (Try again).
export function endCard(container, { title, points, best, max, attempt = 1, lines = [], note = '' }) {
  const bestLine = attempt > 1 || best > points
    ? `<p class="mg-best">Attempt ${attempt}. Your best: <b>${best}</b>, and your best is what counts.</p>` : '';
  container.innerHTML = `<div class="mg mg-end"><p class="mg-kicker">Mini-game complete</p><h2>${esc(title)}</h2>
    <p class="mg-score"><b>${points}</b> of ${max} points</p>${bestLine}${note ? `<p class="mg-note">${esc(note)}</p>` : ''}
    ${lines.length ? `<ul class="mg-review">${lines.map((l) => `<li>${l}</li>`).join('')}</ul>` : ''}
    <div class="mg-end-actions"><button class="btn mg-next" type="button">Fly on</button>
    ${points < max ? '<button class="btn btn-quiet mg-retry" type="button">Try again (best score counts)</button>' : ''}</div></div>`;
  const next = container.querySelector('.mg-next'), retry = container.querySelector('.mg-retry');
  next.focus({ preventScroll: true });
  return new Promise((r) => {
    next.addEventListener('click', (e) => { if (!secondClick(e)) r('next'); });
    retry?.addEventListener('click', (e) => { if (!secondClick(e)) r('retry'); });
  });
}

// Runs a mini-game's life cycle around a pure run object:
//   intro card → play (the game's own view) → end card → (Try again → intro …) → onDone.
// Attempts are unlimited and the best one counts (createAttempts). After a reload, or leaving and coming back, a game
// carries on where it was if nothing in it is timed (resumable(run)); a timed one ends that attempt with the points
// banked so far. Skip is offered on the first attempt only and scores 0; later attempts offer "give up".
export function runGame(container, { create, snapshot, title, kicker, introText, max, mountPlay, endLines = () => [], endTitle = () => title, spoilers = false, resumable = () => false, onEvent, onDone, confirm }) {
  const game = createAttempts(create, snapshot);
  let detached = false;   // the team flew to another part: never touch the stage again
  const save = () => { if (!detached) onEvent?.(game); };
  const done = (skipped = false) => { if (!detached) onDone?.({ points: skipped ? 0 : game.banked(), skipped, hints: 0 }); };
  let stopPlay = () => {};
  game.detach = () => { detached = true; stopPlay(); };
  // True when leaving now loses nothing: the attempt will carry on when the team comes back.
  game.canResume = () => !['intro', 'done', 'skipped'].includes(game.run.phase) && resumable(game.run);

  async function askSkip() {
    if (game.attempts() > 1) {
      const ok = confirm ? await confirm('Give up this attempt?', `It ends now. Your best score so far (${game.best()}) still counts.`, 'Give up') : true;
      if (!ok || game.run.isDone()) return;
      stopPlay();
      game.giveUp();
      return finish();
    }
    const ok = confirm ? await confirm('Skip this mini-game?', 'You get 0 points for it, including any already scored, and you cannot come back.', 'Skip it') : true;
    if (!ok || game.run.isDone() || game.run.phase === 'skipped') return;
    stopPlay();
    game.run.skip();
    save();
    done(true);
  }

  async function finish(note = '') {
    if (detached) return;
    stopPlay();
    save();
    const run = game.run;
    // Where the end lines are the answers, keep them back while a retry is still worth taking: otherwise one retry
    // is a free 100%. They are shown once full marks are reached, and in the route marker's review after flying on.
    const hide = spoilers && game.lastAttempt() < max;
    const shownNote = hide ? [note, 'The right answers are shown after you fly on: click this mini-game on the route to review them.'].filter(Boolean).join(' ') : note;
    const choice = await endCard(container, { title: endTitle(run), points: game.lastAttempt(), best: game.banked(), max, attempt: game.attempts(), lines: hide ? [] : endLines(run), note: shownNote });
    if (detached) return;
    if (choice === 'retry' && game.retry()) { save(); return cycle(); }
    done(false);
  }

  async function cycle() {
    const run = game.run;
    if (run.phase === 'skipped') return done(true);
    if (run.phase === 'done') return finish();
    if (run.phase !== 'intro' && resumable(run)) {   // untimed: carry on exactly where it was
      stopPlay = mountPlay(container, run, { save, finish, askSkip, attempt: game.attempts() }) ?? (() => {});
      return;
    }
    if (run.phase !== 'intro') {
      run.end?.();
      return finish('This attempt was interrupted (you left it, or the page was reloaded), so it ended with the points you had at that moment.');
    }
    const again = game.attempts() > 1;
    const started = introCard(container, { title, kicker: again ? `${kicker}, attempt ${game.attempts()}` : kicker, text: introText, startLabel: again ? 'Start again' : 'Start', readSeconds: again ? 0 : READ_SECONDS,
      extra: again ? `<p class="mg-best">Your best so far: <b>${game.best()}</b>. A better attempt replaces it; a worse one doesn't count.</p><button class="linkish mg-skip" type="button">Keep my best and fly on</button>`
        : '<button class="linkish mg-skip" type="button">Skip this mini-game (0 points)</button>' });
    container.querySelector('.mg-skip').addEventListener('click', (e) => { if (!secondClick(e)) (again ? done(false) : askSkip()); });
    await started;
    if (detached || game.run.phase === 'skipped') return;
    game.run.start();
    save();
    stopPlay = mountPlay(container, game.run, { save, finish, askSkip, attempt: game.attempts() }) ?? (() => {});
  }

  cycle();
  return game;
}
