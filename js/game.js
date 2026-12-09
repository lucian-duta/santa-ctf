// Game controller: register, then walk the 19-part route. Every part saves a snapshot after each event, so a refresh resumes it.
// Every part runs inside an error boundary: a bug shows a "Continue" card and the route goes on. It can never block the flight.
import { createState } from './state.js';
import { ROUTE, LEGS } from './route.js';
import { STOPS } from './stops/index.js';
import { MAX_SCORE } from './scoring.js';
import { createSky } from './sky.js';
import { renderStop } from './stop-view.js';
import { GAMES } from './games/index.js';

const $ = (s) => document.querySelector(s);
const state = createState();
const sky = createSky($('#sky'));
const TOTAL = ROUTE.length;
const STOP_TOTAL = ROUTE.filter((p) => p.type === 'stop').length;
let ending = false;
let current = null; // { id, run } for the part on screen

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

function hud() {
  $('#hud').hidden = !state.data.team;
  $('#route').hidden = !state.data.team;
  $('#hudTeam').textContent = state.data.team ?? '';
  $('#hudScore').textContent = (state.score() + (state.isFinished() ? 0 : banked())).toLocaleString('en-GB');
  $('#hudClock').textContent = fmt(Math.max(0, state.elapsedSeconds()));
  $('#finishNow').hidden = state.isFinished();
  [...$('#route ol').children].forEach((li, i) => {
    const r = state.data.results[i], part = ROUTE[i];
    const status = !r ? (i === state.nextIndex() && !state.isFinished() ? 'now' : '')
      : r.skipped ? 'skip' : r.error ? 'err' : r.points >= part.max ? 'done' : 'part';
    li.className = [part.type === 'game' ? 'game' : '', LEGS.some((l) => l.first === i && i > 0) ? 'leg-start' : '', status].join(' ').trim();
  });
}

function showStage() { $('#stageDim').classList.add('on'); $('#stage').hidden = false; }
function closeStage() { $('#stage').hidden = true; $('#stage').innerHTML = ''; $('#stageDim').classList.remove('on'); }

async function legCard(i) {
  const leg = LEGS.find((l) => l.first === i);
  if (!leg) return;
  const el = $('#legCard');
  el.innerHTML = `<p>Leg ${leg.leg} of ${LEGS.length}</p><h2>${leg.title}</h2>`;
  el.hidden = false;
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  await wait(reduced() ? 900 : 2200);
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
  try {
    result = await playPart(i, fail);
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
  while (!ending && !state.isFinished() && state.nextIndex() < TOTAL) {
    const i = state.nextIndex();
    hud();
    if (state.pendingFor(ROUTE[i].id)) sky.park();
    else {
      await Promise.all([sky.flyTo(i, TOTAL), legCard(i)]);
      if (ending) return;
    }
    await runPart(i);
  }
  if (!ending) finish();
}

async function finish() {
  if (ending) return;
  ending = true;
  if (current?.run) {
    const skipped = current.run.phase === 'skipped';
    state.recordPart(current.id, { points: skipped ? 0 : banked(), skipped, hints: hintsOf(current.run) });
  }
  current = null;
  const code = state.finish();
  closeStage();
  hud();
  await sky.land();
  const r = state.data.results;
  $('#fTitle').textContent = r.length === TOTAL ? 'Santa made it home.' : 'Santa landed early.';
  $('#fSub').textContent = r.length === TOTAL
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
$('#route ol').innerHTML = ROUTE.map((p) => `<li title="${p.type === 'game' ? 'Mini-game' : 'Stop'}"></li>`).join('');

$('#regForm').addEventListener('submit', (e) => {
  e.preventDefault();
  try {
    state.register($('#teamName').value);
  } catch {
    $('#regMsg').textContent = 'Enter a team name to take off.';
    $('#teamName').focus();
    return;
  }
  $('#register').hidden = true;
  hud();
  playRoute();
});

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
