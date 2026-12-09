// Game controller: register, fly to each stop, play it, finish with a score code.
import { createState } from './state.js';
import { SCENES } from './scenes.js';
import { MAX_SCORE, FIX_POINTS } from './scoring.js';
import { createSky } from './sky.js';
import { renderScene } from './scene-view.js';

const $ = (s) => document.querySelector(s);
const state = createState();
const sky = createSky($('#sky'));
const TOTAL = SCENES.length;
let ending = false;
let current = null; // { id, run } for the scene on screen

const fmt = (sec) => `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;

function confirmBox(title, text, yes) {
  const d = $('#confirm');
  d.querySelector('h2').textContent = title;
  d.querySelector('p').textContent = text;
  d.querySelector('.yes').textContent = yes;
  d.returnValue = ''; // Esc keeps the previous value, so clear it first
  d.showModal();
  return new Promise((res) => d.addEventListener('close', () => res(d.returnValue === 'yes'), { once: true }));
}

function hud(live = null) {
  $('#hud').hidden = !state.data.team;
  $('#route').hidden = !state.data.team;
  $('#hudTeam').textContent = state.data.team ?? '';
  const extra = live ? live.spot + (live.fixed ? FIX_POINTS : 0) : 0;
  $('#hudScore').textContent = (state.score() + extra).toLocaleString('en-GB');
  $('#hudClock').textContent = fmt(Math.max(0, state.elapsedSeconds()));
  $('#finishNow').hidden = state.isFinished();
  const dots = $('#route ol').children;
  [...dots].forEach((li, i) => {
    const r = state.data.results[i];
    li.className = r ? (r.fixed ? 'done' : 'part') : i === state.nextIndex() && !state.isFinished() ? 'now' : '';
    li.title = r ? SCENES[i].title : `Stop ${i + 1}`;
  });
}

function playScene(i) {
  return new Promise((resolve) => {
    $('#stageDim').classList.add('on');
    $('#stage').hidden = false;
    const id = SCENES[i].id;
    // Save as we go, so a refresh can't wipe a wrong click or a wrong fix.
    const onChange = (res, run) => {
      if (run.phase === 'spot') { state.setPending(id, run.wrongCount()); hud(res); }
      else if (run.phase === 'learn') { state.recordScene(id, res.spot, res.fixed, res.clean); hud(); }
      else hud(res);
    };
    const run = renderScene($('#stage'), SCENES[i], { index: i, total: TOTAL, onDone: resolve, onChange, wrong: state.pendingWrong(id) });
    current = { id, run };
  });
}

function closeStage() {
  $('#stage').hidden = true;
  $('#stage').innerHTML = '';
  $('#stageDim').classList.remove('on');
}

async function playRoute() {
  while (!ending && !state.isFinished() && state.nextIndex() < TOTAL) {
    const i = state.nextIndex();
    hud();
    await sky.flyTo(i, TOTAL);
    if (ending) return;
    const res = await playScene(i);
    if (ending) return;
    state.recordScene(SCENES[i].id, res.spot, res.fixed, res.clean);
    closeStage();
    hud();
  }
  if (!ending) finish();
}

async function finish() {
  ending = true;
  // A scene that was spotted but not yet fixed still counts its spot points.
  if (current?.run.phase === 'fix') {
    const r = current.run.result();
    state.recordScene(current.id, r.spot, false, r.clean);
  }
  current = null;
  const code = state.finish();
  closeStage();
  hud();
  await sky.land();
  const r = state.data.results;
  const fixed = r.filter((x) => x.fixed).length;
  $('#fTitle').textContent = r.length === TOTAL ? 'Santa made it home.' : 'Santa landed early.';
  $('#fSub').textContent = r.length === TOTAL
    ? `Your crew checked all ${TOTAL} stops on the route.`
    : `Your crew checked ${r.length} of ${TOTAL} stops before landing.`;
  $('#fScore').textContent = `${state.score().toLocaleString('en-GB')}`;
  $('#fScoreOf').textContent = `of ${MAX_SCORE.toLocaleString('en-GB')}`;
  $('#fFixed').textContent = `${fixed} of ${r.length}`;
  $('#fTime').textContent = fmt(state.elapsedSeconds());
  $('#fCode').textContent = code;
  $('#finish').hidden = false;
}

// ---------- wiring ----------
$('#route ol').innerHTML = SCENES.map(() => '<li></li>').join('');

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
  if (await confirmBox('Finish now?', 'Santa will land and you will get your score code. You cannot visit any more stops after this.', 'Finish and get code')) finish();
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
  finish();
} else if (state.data.team) {
  $('#register').hidden = true;
  playRoute();
} else {
  sky.idle();
  $('#register').hidden = false;
  $('#teamName').focus();
}
