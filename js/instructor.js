// Instructor page: briefing slides (with a live practice scene), projector URL, leaderboard and answer key.
import { STOPS, PRACTICE } from './stops/index.js';
import { GAME_INFO } from './games/info.js';
import { ROUTE, LEGS } from './route.js';
import { renderStop } from './stop-view.js';

// Every part of the route with its title and Security+ mapping, in route order.
const PARTS = ROUTE.map((p) => ({ ...p, ...(p.type === 'stop' ? STOPS[p.id] : GAME_INFO[p.id]) }));
import { extractCodes, incompleteCodes, rankCodes } from './leaderboard.js';
import { MAX_SCORE } from './scoring.js';
import { icon } from './icons.js';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

if (typeof document !== 'undefined') {
  gate();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});   // see sw.js
}

// Nothing on this page (answer key included) is built until the PIN is right. Unlocking lasts for this browser tab.
async function gate() {
  const { checkPin } = await import('./pin.js');
  const KEY = 'santa-instructor-unlock';
  const open = () => { document.body.classList.add('unlocked'); document.querySelector('#pinGate').remove(); boot(); };
  try { const kept = sessionStorage.getItem(KEY); if (kept && await checkPin(kept)) return open(); } catch { /* private mode */ }
  const form = document.querySelector('#pinGate'), input = document.querySelector('#pinInput'), msg = document.querySelector('#pinMsg');
  input.focus();
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    msg.textContent = 'Checking…';
    form.querySelector('button').disabled = true;
    const ok = await checkPin(input.value);
    form.querySelector('button').disabled = false;
    if (!ok) { msg.textContent = 'That PIN is not right.'; input.select(); return; }
    try { sessionStorage.setItem(KEY, input.value.trim()); } catch { /* ignore */ }   // this tab only; checked again on reload
    open();
  });
}

async function boot() {
  const { createSky } = await import('./sky.js');
  const $ = (s) => document.querySelector(s);
  const sky = createSky($('#sky'));
  sky.idle();

  const gameUrl = new URL('./', location.href).href;
  const shortUrl = gameUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const local = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname) || location.protocol === 'file:';
  for (const el of document.querySelectorAll('.game-url')) {
    el.textContent = shortUrl;
    if (local) el.insertAdjacentHTML('afterend', '<p class="url-warn">This address only works on this computer. Open the instructor page from its public address (GitHub Pages) before showing it to students.</p>');
  }
  // The address must stay on one line (a hyphen at a line break looks like part of it): shrink it to fit.
  const fitUrls = () => {
    for (const el of document.querySelectorAll('.game-url')) {
      if (!el.offsetParent) continue;
      el.style.removeProperty('font-size');
      const room = el.parentElement.clientWidth * 0.96;
      if (el.scrollWidth > room) el.style.setProperty('font-size', `${Math.max(18, parseFloat(getComputedStyle(el).fontSize) * room / el.scrollWidth)}px`, 'important');
    }
  };
  addEventListener('resize', fitUrls);

  // ---------- tabs ----------
  const tabs = document.querySelectorAll('.itabs button');
  function show(name) {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    for (const p of document.querySelectorAll('.ipanel')) p.hidden = p.id !== `tab-${name}`;
    document.body.dataset.tab = name;
    if (name === 'brief') go(current);
    if (name !== 'video') $('#introVideo')?.pause();
    history.replaceState(null, '', name === 'brief' ? `#brief/${current + 1}` : `#${name}`);
    fitUrls();
  }
  tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));

  // ---------- briefing ----------
  const byDomain = {};
  for (const p of PARTS) (byDomain[p.domain] ??= { name: p.domainName, items: [] }).items.push(p.title);
  $('#domainList').innerHTML = Object.entries(byDomain).sort().map(([d, v]) =>
    `<li><b>Domain ${d}: ${escapeHtml(v.name)}</b><span>${v.items.map(escapeHtml).join(' · ')}</span></li>`).join('');
  $('#routeLegs').innerHTML = LEGS.map((l) => {
    const parts = PARTS.filter((p) => p.leg === l.leg);
    return `<li><b>Leg ${l.leg}: ${escapeHtml(l.title)}</b><span class="rl-parts">${parts.map((p) =>
      `<i class="${p.type}" title="${escapeHtml(p.title)}"></i>`).join('')}</span><span>${parts.filter((p) => p.type === 'stop').length} stops${
      parts.some((p) => p.type === 'game') ? `, then ${parts.filter((p) => p.type === 'game').map((p) => escapeHtml(p.title)).join(' and ')}` : ''}</span></li>`;
  }).join('');
  $('#briefDate').textContent = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

  const slides = [...document.querySelectorAll('.slide')];
  let current = 0;
  function go(i) {
    current = Math.max(0, Math.min(slides.length - 1, i));
    slides.forEach((s, k) => { s.hidden = k !== current; });
    $('#slideCount').textContent = `${current + 1} / ${slides.length}`;
    $('#prevSlide').disabled = current === 0;
    $('#nextSlide').disabled = current === slides.length - 1;
    if (slides[current].dataset.practice !== undefined)
      renderStop($('#practiceStage'), PRACTICE, { scored: false, onDone: () => go(current + 1) });
    if (document.body.dataset.tab === 'brief') history.replaceState(null, '', `#brief/${current + 1}`);
    fitUrls();
  }
  $('#prevSlide').addEventListener('click', (e) => { go(current - 1); e.currentTarget.blur(); });
  $('#nextSlide').addEventListener('click', (e) => { go(current + 1); e.currentTarget.blur(); });
  $('#fullscreen').addEventListener('click', (e) => {
    e.currentTarget.blur();
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  document.addEventListener('fullscreenchange', () => {
    $('#fullscreen').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
    setTimeout(fitUrls, 100);
  });
  tabs.forEach((b) => b.addEventListener('click', () => b.blur()));
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.tab !== 'brief') return;
    const t = e.target instanceof Element ? e.target : document.body;
    if (t.closest('input, textarea')) return;
    // Space means "next", except inside the practice stop where it activates the focused option or hotspot.
    if (e.key === ' ' && t.closest('#practiceStage button, [data-hot], .stop')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(current + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1); }
    if (e.key === 'Home') { e.preventDefault(); go(0); }
    if (e.key === 'End') { e.preventDefault(); go(slides.length - 1); }
  });
  // Clicking empty slide space advances, like a presentation.
  $('#slides').addEventListener('click', (e) => {
    if (e.target.closest('button, a, .stop, [data-hot], .slide-practice')) return;
    go(current + 1);
  });

  // ---------- leaderboard ----------
  const SAVED = 'santa-instructor-codes';
  const reasons = { tampered: 'the code was edited after it was issued', impossible: 'this code was forged: the game cannot produce these numbers' };
  let reRank = 0;
  $('#codes').addEventListener('input', () => {
    try { localStorage.setItem(SAVED, $('#codes').value); } catch { /* private mode */ }
    clearTimeout(reRank); reRank = setTimeout(rank, 400);   // late codes are ranked as soon as they're pasted
  });
  $('#present').addEventListener('click', () => {
    const on = document.body.classList.toggle('presenting');
    $('#present').textContent = on ? 'Back to the full view' : 'Show results only (for the projector)';
  });
  $('#clearCodes')?.addEventListener('click', () => {
    if (!confirm('Clear every pasted code and the leaderboard? This cannot be undone.')) return;
    $('#codes').value = ''; $('#board').innerHTML = ''; $('#rejected').innerHTML = ''; $('#incomplete').innerHTML = '';
    try { localStorage.removeItem(SAVED); } catch { /* ignore */ }
  });
  $('#rank').addEventListener('click', rank);
  function rank() {
    const { ranked, rejected } = rankCodes(extractCodes($('#codes').value));
    const cut = incompleteCodes($('#codes').value);
    $('#incomplete').innerHTML = cut.length ? `<h3>Cut off in the chat</h3><ul>${cut.map((c) => `<li>A code was pasted incomplete: ask the team to send it again.<br><code>${escapeHtml(c.slice(0, 48))}…</code></li>`).join('')}</ul>` : '';
    const name = (r) => escapeHtml(String(r.t).trim() || '(no name)');
    const shared = ranked.filter((r) => r.sameName).length, flagged = ranked.filter((r) => r.flags?.length);
    $('#board').innerHTML = ranked.length
      ? `<p class="lb-sum">${ranked.length} team${ranked.length > 1 ? 's' : ''} ranked${rejected.length ? `, ${rejected.length} code${rejected.length > 1 ? 's' : ''} not counted` : ''}${shared ? `. <b>${shared} rows share a team name</b> (marked ${icon('flag')}): two teams picked the same name, or one team started over. Ask them.` : ''}</p>
        <table class="lb"><thead><tr><th>Rank</th><th>Team</th><th>Score</th><th>Solved</th><th>Hints</th><th>Skipped</th><th>Time</th></tr></thead><tbody>${
          ranked.map((r) => `<tr${r.flags?.length ? ' class="lb-check"' : ''}><td>${r.rank}</td><td>${name(r)}${r.sameName ? ` <span class="lb-flag" title="Another code has the same team name">${icon('flag')}</span>` : ''}${r.flags?.length ? ` <span class="lb-warn" title="${escapeHtml(r.flags.join('; '))}">${icon('triangle-alert')} check</span>` : ''}</td><td><b>${r.p.toLocaleString('en-GB')}</b> / ${MAX_SCORE.toLocaleString('en-GB')}</td><td>${r.s} of ${ROUTE.length}</td><td>${r.h}</td><td>${r.k}</td><td>${fmt(r.e)}</td></tr>`).join('')
        }</tbody></table>${flagged.length ? `<div class="lb-checks"><h3>${icon('triangle-alert')} Worth a look before you announce</h3><ul>${flagged.map((r) => `<li><b>${name(r)}</b>: ${r.flags.map(escapeHtml).join('; ')}</li>`).join('')}</ul><p>Ask the team to show you their finish screen, or compare with their table.</p></div>` : ''}`
      : '<p class="empty">No valid score codes found. Paste the codes teams sent you, then click Rank teams.</p>';
    $('#rejected').innerHTML = rejected.length
      ? `<h3>Not counted</h3><ul>${rejected.map((r) => `<li>${r.data ? escapeHtml(r.data.t) + ': ' : ''}${reasons[r.reason] ?? 'not a complete score code'}${r.details?.length ? ` (${r.details.map(escapeHtml).join('; ')})` : ''}<br><code>${escapeHtml(r.code.slice(0, 48))}…</code></li>`).join('')}</ul>`
      : '';
  }
  try {
    const kept = localStorage.getItem(SAVED);
    if (kept) { $('#codes').value = kept; rank(); }
  } catch { /* ignore */ }

  $('#answerKey').innerHTML = PARTS.map((p, i) =>
    `<tr><td>${i + 1}</td><td>${escapeHtml(p.title)}${p.type === 'game' ? ' <em>(mini-game)</em>' : ''}</td><td>${escapeHtml(p.objective)} ${escapeHtml(p.topic)}</td><td>${escapeHtml(p.answerKey)}</td></tr>`).join('');

  // Come back to the same tab and slide after a reload.
  const [tab, n] = location.hash.slice(1).split('/');
  if (['video', 'projector', 'board', 'answers'].includes(tab) && document.querySelector(`#tab-${tab}`)) show(tab);
  else { current = Math.max(0, (Number(n) || 1) - 1); show('brief'); }
}
