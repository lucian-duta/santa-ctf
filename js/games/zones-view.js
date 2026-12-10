// Mini-game 3 view: a device tray above five zone panels (part 1), then allow/deny switches for six zone pairs (part 2).
import { createZonesRun, ZONES, MAX_POINTS } from './zones-run.js';
import { runGame, pickPlace, esc } from './common.js';
import { icon } from '../icons.js';

export function playZones(container, { snapshot, confirm, onEvent, onDone }) {
  return runGame(container, {
    create: (snap) => createZonesRun(ZONES, snap), snapshot, max: MAX_POINTS, onEvent, onDone, confirm,
    kicker: 'Mini-game 3 of 4', title: 'Network zones',
    introText: `<p>The North Pole network is flat: everything can talk to everything. Segment it.</p>
      <ul><li><b>Part 1:</b> drag each of the 10 devices into the right zone, then click <b>Check</b>. Right first time: +25 each. Wrong ones are flagged and you get one more go at them (+10 each).</li>
      <li><b>Part 2:</b> decide whether each of 6 connections should be allowed or denied: +25 each.</li></ul>`,
    endTitle: (r) => (r.banked() === MAX_POINTS ? 'Perfectly segmented' : 'Network segmented'),
    endLines: () => ZONES.devices.map((d) => `${icon(d.icon)} ${esc(d.label)}: <b>${esc(ZONES.zones.find((z) => z.id === d.zone).label)}</b>`).concat(ZONES.flows.map((f) => `${esc(f.from)} → ${esc(f.to)}: <b>${f.allow ? 'allow' : 'deny'}</b>. ${esc(f.why)}`)),
    mountPlay, spoilers: true, resumable: () => true,   // nothing timed: a reload carries on
  });
}

function mountPlay(container, run, { save, finish, askSkip, attempt = 1 }) {
  container.innerHTML = `
    <div class="mg mg-zn">
      <header class="mg-head"><h2>Network zones</h2>
        <div class="mg-stats"><span class="zn-part"></span><span>Score <b class="zn-score"></b></span></div>
        <button class="linkish mg-skip" type="button">${attempt > 1 ? 'Give up this attempt' : 'Skip (0 points)'}</button></header>
      <div class="zn-body"></div>
      <footer class="zn-foot"><span class="zn-msg" role="status" aria-live="polite"></span><button class="btn zn-check" type="button"></button></footer>
    </div>`;
  const $ = (s) => container.querySelector(s);
  const body = $('.zn-body');
  let msg = run.part() === 1 && run.flaggedIds().length   // after a reload, say again what to do
    ? `The ${run.flaggedIds().length === 1 ? 'device' : `${run.flaggedIds().length} devices`} flagged in red ${run.flaggedIds().length === 1 ? 'is' : 'are'} in the wrong zone: move ${run.flaggedIds().length === 1 ? 'it' : 'them'} and check again.` : '';

  // Before the first check nothing is locked; after it, only the flagged (wrong) devices can still move.
  const devCard = (d) => {
    const flagged = run.flaggedIds().includes(d.id);
    const locked = run.flaggedIds().length > 0 && !flagged;
    return `<button type="button" class="zn-dev${flagged ? ' flagged' : ''}${locked ? ' locked' : ''}" data-dev="${d.id}" aria-disabled="${locked}">
      <span class="zn-ico">${icon(d.icon)}</span>${esc(d.label)}${locked ? ` ${icon('check', 'ico-ok')}` : ''}</button>`;
  };

  function draw() {
    $('.zn-score').textContent = run.banked();
    $('.zn-part').textContent = run.part() === 1 ? 'Part 1 of 2: place devices' : 'Part 2 of 2: allowed connections';
    $('.zn-msg').textContent = msg;
    if (run.part() === 1) {
      const tray = ZONES.devices.filter((d) => !run.placement(d.id));
      body.innerHTML = `<div class="zn-tray">${tray.length ? tray.map(devCard).join('') : '<span class="zn-done">All devices placed. Click Check when you are happy.</span>'}</div>
        <div class="zn-zones">${ZONES.zones.map((z) => `<section class="zn-zone" data-zone="${z.id}" aria-label="${esc(z.label)}"><h4>${esc(z.label)}</h4><p>${esc(z.text)}</p>
          <div class="zn-in">${ZONES.devices.filter((d) => run.placement(d.id) === z.id).map(devCard).join('')}</div></section>`).join('')}</div>`;
      const check = $('.zn-check');
      check.textContent = run.flaggedIds().length ? 'Check again' : 'Check';
      check.disabled = !run.allPlaced();
    } else {
      body.innerHTML = `<p class="zn-lead">Should each of these be allowed to <b>start</b> a connection?</p>
        <div class="zn-flows">${ZONES.flows.map((f) => {
          const v = run.flow(f.id);
          return `<div class="zn-flow"><span>${esc(f.from)} <b>→</b> ${esc(f.to)}</span>
            <span class="zn-toggle" role="group" aria-label="${esc(f.from)} to ${esc(f.to)}">
              <button type="button" class="${v === true ? 'on allow' : ''}" data-flow="${f.id}" data-v="1" aria-pressed="${v === true}">Allow</button>
              <button type="button" class="${v === false ? 'on deny' : ''}" data-flow="${f.id}" data-v="0" aria-pressed="${v === false}">Deny</button></span></div>`;
        }).join('')}</div>`;
      const check = $('.zn-check');
      check.textContent = 'Check connections';
      check.disabled = ZONES.flows.some((f) => run.flow(f.id) === null);
    }
  }

  pickPlace(container.querySelector('.mg-zn'), {
    sources: '.zn-dev', targets: '.zn-zone',
    onPlace: (dev, zone) => {
      if (run.place(dev.dataset.dev, zone.dataset.zone)) {
        version++;
        msg = '';
        save(); draw();
        container.querySelector(`.zn-dev[data-dev="${dev.dataset.dev}"]`)?.classList.add('snap');
      }
    },
  });
  body.addEventListener('click', (e) => {
    const b = e.target.closest('[data-flow]');
    if (!b) return;
    run.setFlow(b.dataset.flow, b.dataset.v === '1');
    version++;
    save(); draw();
  });
  // A repeat Check with nothing changed, straight after the last one, is a double-click: ignore it.
  // (After a pause it is allowed, so a team can always move on even without moving anything.)
  let version = 0, checkedAt = { version: -1, time: -Infinity };
  const changedSinceCheck = () => version !== checkedAt.version || performance.now() - checkedAt.time > 1500;
  $('.zn-check').addEventListener('click', () => {
    if (!changedSinceCheck()) return;
    checkedAt = { version, time: performance.now() };
    if (run.part() === 1) {
      const res = run.check();
      if (!res) return;
      if (res.unchanged) { msg = 'Move the devices flagged in red to the right zone first, then check again.'; draw(); return; }
      msg = res.wrong.length && run.part() === 1
        ? `${res.right} right (+${res.points}). ${res.wrong.length === 1 ? 'The device flagged in red is' : `The ${res.wrong.length} devices flagged in red are`} in the wrong zone: move ${res.wrong.length === 1 ? 'it' : 'them'} and check again.`
        : `Placement done (+${res.points}).${res.wrong.length ? ` Still wrong: ${res.wrong.map((id) => { const d = ZONES.devices.find((x) => x.id === id); return `${d.label} belongs in ${ZONES.zones.find((z) => z.id === d.zone).label}`; }).join('; ')}.` : ''} Now decide the connections.`;
    } else {
      if (!run.checkFlows()) return;
    }
    save(); draw();
    if (run.isDone()) finish();
  });
  $('.mg-skip').addEventListener('click', askSkip);
  draw();
  return () => {};
}
