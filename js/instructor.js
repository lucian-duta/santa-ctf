// Instructor page: briefing slides (with a live practice scene), projector URL, leaderboard and answer key.
import { STOPS, PRACTICE } from './stops/index.js';
import { GAME_INFO } from './games/info.js';
import { ROUTE, LEGS } from './route.js';
import { renderStop } from './stop-view.js';

// Every part of the route with its title and Security+ mapping, in route order.
const PARTS = ROUTE.map((p) => ({ ...p, ...(p.type === 'stop' ? STOPS[p.id] : GAME_INFO[p.id]) }));
import { extractCodes, rankCodes } from './leaderboard.js';
import { MAX_SCORE } from './scoring.js';

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

if (typeof document !== 'undefined') boot();

async function boot() {
  const { createSky } = await import('./sky.js');
  const $ = (s) => document.querySelector(s);
  const sky = createSky($('#sky'));
  sky.idle();

  const gameUrl = new URL('./', location.href).href;
  const shortUrl = gameUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  for (const el of document.querySelectorAll('.game-url')) el.textContent = shortUrl;

  // ---------- tabs ----------
  const tabs = document.querySelectorAll('.itabs button');
  function show(name) {
    tabs.forEach((b) => b.setAttribute('aria-selected', String(b.dataset.tab === name)));
    for (const p of document.querySelectorAll('.ipanel')) p.hidden = p.id !== `tab-${name}`;
    document.body.dataset.tab = name;
    if (name === 'brief') go(current);
    if (name !== 'video') $('#introVideo')?.pause();
  }
  tabs.forEach((b) => b.addEventListener('click', () => show(b.dataset.tab)));

  // ---------- briefing ----------
  const byDomain = {};
  for (const p of PARTS) (byDomain[p.domain] ??= { name: p.domainName, items: [] }).items.push(p.title);
  $('#domainList').innerHTML = Object.entries(byDomain).sort().map(([d, v]) =>
    `<li><b>Domain ${d}: ${escapeHtml(v.name)}</b><span>${v.items.map(escapeHtml).join(', ')}</span></li>`).join('');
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
  }
  $('#prevSlide').addEventListener('click', () => go(current - 1));
  $('#nextSlide').addEventListener('click', () => go(current + 1));
  $('#fullscreen').addEventListener('click', () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen?.().catch(() => {});
  });
  document.addEventListener('keydown', (e) => {
    if (document.body.dataset.tab !== 'brief') return;
    const t = e.target instanceof Element ? e.target : document.body;
    if (t.closest('input, textarea')) return;
    // Space activates a focused button or hotspot, so only treat it as "next" on bare slide space.
    if (e.key === ' ' && t.closest('button, [data-hot], .stop')) return;
    if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); go(current + 1); }
    if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(current - 1); }
  });
  // Clicking empty slide space advances, like a presentation.
  $('#slides').addEventListener('click', (e) => {
    if (e.target.closest('button, a, .stop, [data-hot]')) return;
    go(current + 1);
  });

  // ---------- leaderboard ----------
  $('#rank').addEventListener('click', () => {
    const { ranked, rejected } = rankCodes(extractCodes($('#codes').value));
    $('#board').innerHTML = ranked.length
      ? `<table class="lb"><thead><tr><th>Rank</th><th>Team</th><th>Score</th><th>Parts</th><th>Hints</th><th>Skipped</th><th>Time</th></tr></thead><tbody>${
          ranked.map((r) => `<tr><td>${r.rank}</td><td>${escapeHtml(r.t)}</td><td><b>${r.p.toLocaleString('en-GB')}</b> / ${MAX_SCORE.toLocaleString('en-GB')}</td><td>${r.n} / ${ROUTE.length}</td><td>${r.h}</td><td>${r.k}</td><td>${fmt(r.e)}</td></tr>`).join('')
        }</tbody></table>`
      : '<p class="empty">No valid score codes found. Paste the codes teams sent you, then click Rank teams.</p>';
    $('#rejected').innerHTML = rejected.length
      ? `<h3>Not counted</h3><ul>${rejected.map((r) => `<li>${r.data ? escapeHtml(r.data.t) + ': ' : ''}${r.reason === 'tampered' ? 'the code was edited after it was issued' : 'not a complete score code'}<br><code>${escapeHtml(r.code.slice(0, 48))}…</code></li>`).join('')}</ul>`
      : '';
  });

  $('#answerKey').innerHTML = PARTS.map((p, i) =>
    `<tr><td>${i + 1}</td><td>${escapeHtml(p.title)}${p.type === 'game' ? ' <em>(mini-game)</em>' : ''}</td><td>${escapeHtml(p.objective)} ${escapeHtml(p.topic)}</td><td>${escapeHtml(p.answerKey)}</td></tr>`).join('');

  show('brief');
}
