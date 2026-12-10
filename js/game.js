// Game controller: register, then walk the 19-part route. Every part saves a snapshot after each event, so a refresh resumes it.
// Every part runs inside an error boundary: a bug shows a "Continue" card and the route goes on. It can never block the flight.
import { createState } from './state.js';
import { ROUTE, LEGS } from './route.js';
import { STOPS } from './stops/index.js';
import { MAX_SCORE } from './scoring.js';
import { createSky } from './sky.js';
import { renderStop } from './stop-view.js';
import { GAMES } from './games/index.js';
import { GAME_INFO } from './games/info.js';
import { pendingResult } from './pending.js';

const $ = (s) => document.querySelector(s);
const state = createState();
const sky = createSky($('#sky'));
const TOTAL = ROUTE.length;
const STOP_TOTAL = ROUTE.filter((p) => p.type === 'stop').length;
let ending = false;
let current = null; // { id, run, leave } for the part on screen
const LEFT = Symbol('left');   // a part the team jumped away from (its progress is already saved)
const info = (p) => (p.type === 'stop' ? STOPS[p.id] : GAME_INFO[p.id]);
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function confirmBox(title, text, yes) {
  const d = $('#confirm');
  d.querySelector('h2').textContent = title;
  d.querySelector('p').textContent = text;
  d.querySelector('.yes').textContent = yes;
  d.returnValue = ''; // Esc keeps the previous value, so clear it first
  d.showModal();
  return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}

const banked = () => { try { return current?.run?.banked?.() ?? 0; } catch { return 0; } };
const hintsOf = (run) => { try { return run?.hintsUsed?.() ?? 0; } catch { return 0; } };
// Points banked in parts the team started and then jumped away from (saved as they went), not counting the part on screen.
const awayParts = () => Object.entries(state.data.pendings)
  .filter(([id]) => !(current?.run && id === current.id) && !state.isPartDone(id))   // while flying to a part it isn't on screen yet: still count it
  .map(([id, snap]) => ({ id, ...(pendingResult(id, snap) ?? { points: 0, hints: 0, skipped: false }) }));
const awayPoints = () => awayParts().reduce((a, p) => a + (p.skipped ? 0 : p.points), 0);

function hud() {
  $('#hud').hidden = !state.data.team;
  $('#route').hidden = !state.data.team;
  $('#hudTeam').textContent = state.data.team ?? '';
  $('#hudScore').textContent = (state.score() + (state.isFinished() ? 0 : banked() + awayPoints())).toLocaleString('en-GB');
  $('#hudClock').textContent = fmt(Math.max(0, state.elapsedSeconds()));
  $('#finishNow').hidden = state.isFinished();
  $('#route').hidden = !state.data.team || state.isFinished();
  $('#startOver').hidden = !state.data.team;   // nothing to wipe on the registration screen
  [...$('#route ol').children].forEach((li, i) => {
    const part = ROUTE[i], r = state.resultFor(part.id);
    const status = r ? (r.skipped ? 'skip' : r.error ? 'err' : r.points >= part.max ? 'done' : 'part')
      : current?.id === part.id && !state.isFinished() ? 'now' : state.pendingFor(part.id) ? 'started' : '';
    li.className = [part.type === 'game' ? 'game' : '', LEGS.some((l) => l.first === i && i > 0) ? 'leg-start' : '', status].join(' ').trim();
    const b = li.firstElementChild, title = info(part)?.title ?? part.id;
    const what = part.type === 'game' ? 'Mini-game' : `Stop ${ROUTE.slice(0, i + 1).filter((p) => p.type === 'stop').length}`;
    const tail = r ? (r.skipped ? 'skipped' : `${r.points} of ${part.max} points, click to review`) : current?.id === part.id ? 'you are here' : state.pendingFor(part.id) ? 'started, click to go back' : 'click to fly there';
    b.title = `${what}: ${title} (${tail})`;
    b.setAttribute('aria-label', b.title);
  });
}

function showStage() { $('#stageDim').classList.add('on'); $('#stage').hidden = false; }
function closeStage() { $('#stage').hidden = true; $('#stage').innerHTML = ''; $('#stageDim').classList.remove('on'); }

async function legCard(legNo) {
  const leg = LEGS.find((l) => l.leg === legNo);
  if (!leg) return;
  const el = $('#legCard');
  el.innerHTML = `<p>Leg ${leg.leg} of ${LEGS.length}</p><h2>${leg.title}</h2>${leg.intro ? `<p class="leg-intro">${leg.intro}</p>` : ''}`;
  el.hidden = false;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  await wait(reduced() ? 2400 : 3600);   // long enough to read the new rules
  el.hidden = true;
}

// Plays one part. Resolves with what to record; rejects on any error inside the part.
function playPart(i, fail) {
  const part = ROUTE[i];
  const snapshot = state.pendingFor(part.id);
  const save = (run) => { state.savePending(part.id, run.snapshot()); hud(); };
  showStage();
  return new Promise((resolve, reject) => {
    fail.reject = reject;
    try {
      if (part.type === 'stop') {
        const stop = STOPS[part.id];
        if (!stop) { current.run = GAMES.placeholder($('#stage'), { onDone: resolve }); return; }
        const stopNo = ROUTE.slice(0, i + 1).filter((p) => p.type === 'stop').length - 1;
        current.run = renderStop($('#stage'), stop, {
          snapshot, index: stopNo, total: STOP_TOTAL, label: `leg ${part.leg}`,
          confirm: confirmBox, onEvent: save, onDone: resolve, renderRules: GAMES.rulesStop,
        });
      } else {
        const game = GAMES[part.id];
        if (!game) throw new Error(`Mini-game ${part.id} is missing`);
        current.run = game($('#stage'), { snapshot, confirm: confirmBox, onEvent: save, onDone: resolve });
      }
    } catch (err) {
      reject(err);
    }
    hud();
  });
}

async function runPart(i) {
  const part = ROUTE[i];
  current = { id: part.id, run: null };
  const fail = { reject: null };
  const onError = (ev) => fail.reject?.(ev.error ?? new Error(ev.message ?? 'Unknown error'));
  const onRejection = (ev) => fail.reject?.(ev.reason instanceof Error ? ev.reason : new Error(String(ev.reason)));
  addEventListener('error', onError);
  addEventListener('unhandledrejection', onRejection);
  let result;
  const left = new Promise((r) => { current.leave = () => r(LEFT); });
  try {
    result = await Promise.race([playPart(i, fail), left]);
  } catch (err) {
    if (ending) return;
    result = { points: banked(), skipped: false, hints: hintsOf(current.run), error: true };
    state.logError(part.id, err?.message ?? err);
    await errorCard();
  } finally {
    removeEventListener('error', onError);
    removeEventListener('unhandledrejection', onRejection);
  }
  if (ending) return;
  if (result === LEFT) { current = null; closeStage(); hud(); return; }   // progress was saved as they went
  state.recordPart(part.id, result);
  current = null;
  closeStage();
  hud();
}

function errorCard() {
  showStage();
  $('#stage').innerHTML = `<div class="err-card" role="alert"><h2>Something went wrong at this stop.</h2>
    <p>Your points so far are saved. Click Continue and Santa will fly on to the next stop.</p>
    <button class="btn" type="button">Continue</button></div>`;
  const b = $('#stage .err-card .btn');
  b.focus();
  return new Promise((r) => b.addEventListener('click', r, { once: true }));
}

async function playRoute() {
  let lastLeg = null;
  while (!ending && !state.isFinished()) {
    const id = state.nextPart();
    if (!id) break;
    const i = ROUTE.findIndex((p) => p.id === id), part = ROUTE[i];
    state.setCurrent(id);
    current = { id, run: null };
    hud();
    if (lastLeg === null && state.pendingFor(id)) sky.park();              // resuming after a reload: no flight
    else {
      const newLeg = lastLeg === null ? LEGS.some((l) => l.first === i) : part.leg !== lastLeg;
      await Promise.all([sky.flyTo(i, TOTAL), newLeg ? legCard(part.leg) : null]);
      if (ending) return;
    }
    lastLeg = part.leg;
    await runPart(i);
  }
  if (!ending) finish();
}

// Clicking a route marker: fly to any unfinished part, or review a finished one.
async function onRouteClick(i) {
  const part = ROUTE[i];
  if (state.isFinished() || !current?.run || current.id === part.id) return;
  if (state.isPartDone(part.id)) return review(part);
  const run = current.run;
  // Any mini-game phase after Start (play, DDoS planning or a wave) ends the attempt when you leave: ask first.
  if (!['intro', 'done', 'skipped'].includes(run.phase) && !run.canResume?.() && ROUTE.find((p) => p.id === current.id)?.type === 'game') {
    const ok = await confirmBox('Leave this mini-game?', `This attempt ends with the points you have now (${run.banked()}). You can come back and try again later.`, 'Leave it');
    if (!ok || !current?.run) return;
  }
  current.run.detach?.();
  state.setCurrent(part.id);
  current.leave?.();
}

function review(part) {
  const r = state.resultFor(part.id), d = info(part), dlg = $('#review');
  dlg.querySelector('.rv-body').innerHTML = `<p class="rv-kicker">${part.type === 'game' ? 'Mini-game' : `Leg ${part.leg} stop`}: ${r.skipped ? 'skipped' : `${r.points} of ${part.max} points`}</p>
    <h2>${esc(d.title)}</h2><p class="rv-obj">Security+ objective ${esc(d.objective)}, ${esc(d.domainName)}</p><h3>${esc(d.topic)}</h3>
    ${d.why ? `<p>${esc(d.why)}</p>` : ''}<p class="rv-key"><b>Answer:</b> ${esc(d.answerKey)}</p>`;
  dlg.showModal();
}

async function finish() {
  if (ending) return;
  ending = true;
  // The part on screen counts only if the team actually did something in it (an untouched part isn't "got through").
  let cutShort = false;   // finished part-way through a part: Santa didn't quite make it home
  if (current?.run && (banked() > 0 || current.run.phase === 'skipped' || state.pendingFor(current.id))) {
    const skipped = current.run.phase === 'skipped';
    cutShort = !skipped && !(current.run.isDone?.() ?? current.run.phase === 'done');
    state.recordPart(current.id, { points: skipped ? 0 : banked(), skipped, hints: hintsOf(current.run) });
  }
  // Parts the team jumped away from keep what they banked, as the score at the top showed.
  for (const p of awayParts()) if (p.points > 0) { state.recordPart(p.id, { points: p.points, hints: p.hints }); cutShort = true; }
  current = null;
  const code = state.finish();
  closeStage();
  hud();
  await sky.land();
  const r = state.data.results;
  const home = r.length === TOTAL && !cutShort;
  $('#fTitle').textContent = home ? 'Santa made it home.' : 'Santa landed early.';
  $('#fSub').textContent = home
    ? `Your crew made it through all ${TOTAL} parts of the route.`
    : `Your crew got through ${r.length} of ${TOTAL} parts before landing.`;
  $('#fScore').textContent = state.score().toLocaleString('en-GB');
  $('#fScoreOf').textContent = `of ${MAX_SCORE.toLocaleString('en-GB')}`;
  $('#fHints').textContent = `${state.hintsUsed()} / ${state.skippedCount()}`;
  $('#fTime').textContent = fmt(state.elapsedSeconds());
  $('#fCode').textContent = code;
  $('#finish').hidden = false;
}

// ---------- wiring ----------
$('#route ol').innerHTML = ROUTE.map((p, i) => `<li><button type="button" data-i="${i}"></button></li>`).join('');
$('#route ol').addEventListener('click', (e) => { const b = e.target.closest('button[data-i]'); if (b) onRouteClick(Number(b.dataset.i)); });

let flying = false;   // fast repeated Enter must start the route only once
$('#regForm').addEventListener('submit', (e) => {
  e.preventDefault();
  if (flying) return;
  try {
    state.register($('#teamName').value);
  } catch {
    $('#regMsg').textContent = 'Enter a team name to take off.';
    $('#teamName').focus();
    return;
  }
  flying = true;
  $('#register').hidden = true;
  hud();
  playRoute();
});

// The game open in two tabs: when the other tab saves, take its progress (reload) instead of overwriting it later.
// Not while this tab is hidden (it reloads when looked at), and never in the middle of a timed mini-game attempt here:
// reloading would end it, and the ended attempt would then be saved over the other tab's progress, back and forth.
let stale = false;
const timedRunning = () => {
  const run = current?.run;
  return !!run && ROUTE.find((p) => p.id === current.id)?.type === 'game' && !['intro', 'done', 'skipped'].includes(run.phase) && !run.canResume?.();
};
const catchUp = () => { if (stale && !ending && !document.hidden && !timedRunning()) location.reload(); };
addEventListener('storage', (e) => { if (e.key === state.key && !ending) { stale = true; catchUp(); } });
document.addEventListener('visibilitychange', catchUp);
setInterval(catchUp, 1000);   // a timed attempt that has just ended here

$('#finishNow').addEventListener('click', async () => {
  if (await confirmBox('Finish now?', 'Santa will land and you will get your score code. Points from the stop or game you are on are kept. You cannot continue after this.', 'Finish and get code')) finish();
});

$('#startOver').addEventListener('click', async () => {
  if (await confirmBox('Start over?', 'This wipes your team name, score and progress on this computer.', 'Wipe and start over')) {
    state.reset();
    location.reload();
  }
});

$('#copyCode').addEventListener('click', async () => {
  const msg = $('#copyMsg');
  try {
    await navigator.clipboard.writeText($('#fCode').textContent);
    msg.textContent = 'Copied. Paste it into the chat for your instructor.';
  } catch {
    getSelection().selectAllChildren($('#fCode'));
    msg.textContent = 'Selected. Press Ctrl+C (or Cmd+C) to copy.';
  }
});

setInterval(() => { if (state.data.start && !state.isFinished()) $('#hudClock').textContent = fmt(state.elapsedSeconds()); }, 1000);

// ---------- boot ----------
hud();
if (state.isFinished()) {
  $('#register').hidden = true;
  ending = false;
  finish();
} else if (state.data.team) {
  $('#register').hidden = true;
  playRoute();
} else {
  sky.idle();
  $('#register').hidden = false;
  $('#teamName').focus();
}

// Keep a copy of the game in the browser so a dropped lab network doesn't stop a team (see sw.js).
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => { /* not available (e.g. file://): play online only */ });
