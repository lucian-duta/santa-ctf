// The night sky: aurora, moon, stars, falling snow, scrolling hills and rooftops, and Santa's sleigh.
// flyTo() plays the flight between stops; land() brings him down at the end.

const reduced = () => globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

function reindeer(x, y) {
  const fur = '#9a6233';
  return `<g transform="translate(${x} ${y})">
    <rect class="leg b" x="10" y="76" width="6" height="28" rx="3" fill="#6e4422"/>
    <rect class="leg" x="22" y="76" width="6" height="28" rx="3" fill="${fur}"/>
    <rect class="leg" x="48" y="76" width="6" height="28" rx="3" fill="#6e4422"/>
    <rect class="leg b" x="60" y="76" width="6" height="28" rx="3" fill="${fur}"/>
    <ellipse cx="38" cy="70" rx="34" ry="16" fill="${fur}"/>
    <path d="M4 64 q-8 -4 -6 4 q4 2 6 0z" fill="#f4f8fb"/>
    <path d="M58 62 L72 34 L84 38 L70 72 Z" fill="${fur}"/>
    <ellipse cx="84" cy="32" rx="14" ry="9" fill="${fur}"/>
    <circle cx="97" cy="34" r="3" fill="#3a2414"/>
    <circle cx="84" cy="29" r="2" fill="#1a1a1a"/>
    <path d="M76 26 q-6 -6 -10 -2 q4 4 10 4z" fill="#7a4a24"/>
    <path d="M80 24 L74 6 M76 13 L66 9 M86 23 L92 4 M90 12 L100 8" stroke="#ecd9b0" stroke-width="3.5" stroke-linecap="round" fill="none"/>
    <path d="M56 70 q12 6 18 -2" stroke="#d6303a" stroke-width="5" fill="none"/>
    <circle cx="66" cy="76" r="4" fill="#ffc65c"/>
    <path d="M16 62 h44" stroke="#d6303a" stroke-width="5"/>
  </g>`;
}

export const SLEIGH_SVG = `<svg viewBox="0 0 440 170" aria-hidden="true">
  <path d="M168 92 C 220 82, 260 86, 262 86 M168 96 C 240 92, 350 90, 362 86" stroke="#e8d3a8" stroke-width="2" fill="none"/>
  ${reindeer(240, 10)}
  ${reindeer(340, 4)}
  <ellipse cx="48" cy="66" rx="34" ry="28" fill="#2f7a4f"/>
  <path d="M30 44 q18 -16 36 0" stroke="#24603e" stroke-width="5" fill="none"/>
  <rect x="38" y="30" width="22" height="18" rx="3" fill="#ffc65c" transform="rotate(-12 49 39)"/>
  <path d="M38 30 l22 18" stroke="#d6303a" stroke-width="3" transform="rotate(-12 49 39)"/>
  <!-- Santa: coat, belt, then the head (faces right, the way the sleigh flies) -->
  <ellipse cx="128" cy="78" rx="30" ry="24" fill="#d6303a"/>
  <path d="M104 70 q24 10 50 0" stroke="#f4f8fb" stroke-width="5" fill="none" stroke-linecap="round"/>
  <rect x="100" y="80" width="56" height="8" fill="#2a1b12"/>
  <rect x="122" y="78.5" width="11" height="11" rx="1.5" fill="none" stroke="#ffc65c" stroke-width="2.5"/>
  <circle cx="133" cy="42" r="17" fill="#f6c9a4"/>
  <path d="M115 44 q-3 16 6 24 q6 6 13 6 q8 0 13 -6 q8 -8 5 -24 q-4 8 -10 9 q-8 2 -16 0 q-7 -2 -11 -9z" fill="#f4f8fb"/>
  <circle cx="117" cy="58" r="5" fill="#f4f8fb"/><circle cx="150" cy="57" r="5" fill="#f4f8fb"/>
  <circle cx="124" cy="47" r="3.6" fill="#f29a9a" opacity=".75"/><circle cx="145" cy="47" r="3.6" fill="#f29a9a" opacity=".75"/>
  <path d="M137 52 q-5 -3 -10 0 q-4 3 -8 0 q3 6 9 4 q3 -1 4 -3 q1 2 4 3 q6 2 9 -4 q-4 3 -8 0z" fill="#ffffff"/>
  <circle cx="137" cy="48" r="3.4" fill="#e9837f"/>
  <ellipse cx="130" cy="40" rx="2" ry="2.6" fill="#2a1b12"/><ellipse cx="142" cy="40" rx="2" ry="2.6" fill="#2a1b12"/>
  <circle cx="130.7" cy="39.2" r=".7" fill="#fff"/><circle cx="142.7" cy="39.2" r=".7" fill="#fff"/>
  <path d="M126.5 35 q3.5 -2.5 7 0 M138.5 35 q3.5 -2.5 7 0" stroke="#f4f8fb" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M117 31 q4 -22 26 -21 q12 2 9 20 z" fill="#d6303a"/>
  <path d="M120 14 q-8 0 -14 9" stroke="#d6303a" stroke-width="9" stroke-linecap="round" fill="none"/>
  <circle cx="104" cy="26" r="6" fill="#f4f8fb"/>
  <rect x="114" y="27" width="41" height="8" rx="4" fill="#f4f8fb"/>
  <path d="M140 66 q14 8 28 26" stroke="#d6303a" stroke-width="9" stroke-linecap="round" fill="none"/>
  <circle cx="168" cy="92" r="5" fill="#f5cba7"/>
  <path d="M14 80 C 8 128, 34 134, 70 134 L 166 134 C 182 132, 188 118, 184 98 L 176 80 Z" fill="#b8232c"/>
  <path d="M14 80 L 176 80" stroke="#ffc65c" stroke-width="6" stroke-linecap="round"/>
  <path d="M30 112 C 60 120, 130 120, 172 110" stroke="#ffc65c" stroke-width="3" fill="none" opacity=".8"/>
  <path d="M50 134 v14 M140 134 v14" stroke="#ffc65c" stroke-width="4"/>
  <path d="M8 150 L 160 150 C 186 150, 194 140, 196 126" stroke="#ffc65c" stroke-width="5" stroke-linecap="round" fill="none"/>
</svg>`;

// Deterministic rooftops so the two tiles of the scrolling layer join seamlessly.
export function townSvg() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  let x = 0, parts = '';
  while (x < 1160) {
    const w = 70 + rnd() * 70, h = 70 + rnd() * 90, top = 260 - h, roof = 26 + rnd() * 24;
    parts += `<path d="M${x} 260 V${top} L${x + w / 2} ${top - roof} L${x + w} ${top} V260Z" fill="#0d2236"/>`;
    parts += `<path d="M${x - 3} ${top + 1} L${x + w / 2} ${top - roof} L${x + w + 3} ${top + 1} L${x + w / 2} ${top - roof + 9}Z" fill="#e9f0f6"/>`;
    if (rnd() > .4) parts += `<rect x="${x + w * .7}" y="${top - roof * .7}" width="12" height="${roof * .7}" fill="#0d2236"/><rect x="${x + w * .7 - 2}" y="${top - roof * .7 - 4}" width="16" height="6" fill="#e9f0f6"/>`;
    for (let i = 0; i < 2; i++) if (rnd() > .35) parts += `<rect x="${x + 14 + i * (w - 42)}" y="${top + 24}" width="14" height="18" rx="2" fill="#ffc65c" opacity="${.55 + rnd() * .45}"/>`;
    x += w + 20 + rnd() * 30;
  }
  return `<svg viewBox="0 0 1200 260" preserveAspectRatio="none" aria-hidden="true"><rect y="240" width="1200" height="20" fill="#e9f0f6"/>${parts}</svg>`;
}

export const HILLS_SVG = `<svg viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 300 V170 C 150 90, 260 120, 380 150 S 620 60, 760 120 S 1040 150, 1200 170 V300Z" fill="#1d4866"/>
  <path d="M0 300 V230 C 200 170, 330 210, 520 200 S 860 160, 1000 210 S 1150 230, 1200 230 V300Z" fill="#23567a" opacity=".9"/>
</svg>`;

export function createSky(container) {
  container.classList.add('sky');
  container.innerHTML = `
    <div class="sky-aurora"><i></i><i></i><i></i></div>
    <div class="sky-moon"></div>
    <canvas class="sky-stars"></canvas>
    <div class="layer layer-hills">${HILLS_SVG}${HILLS_SVG}</div>
    <div class="layer layer-town">${townSvg()}${townSvg()}</div>
    <canvas class="sky-snow"></canvas>
    <div class="sleigh">${SLEIGH_SVG}</div>`;
  const sleigh = container.querySelector('.sleigh');
  const stars = container.querySelector('.sky-stars');
  const snow = container.querySelector('.sky-snow');
  startParticles(container, stars, snow, sleigh);

  return {
    sleigh,
    // Fly from wherever Santa is to the next stop.
    async flyTo() {
      if (reduced()) { sleigh.className = 'sleigh parked'; return; }
      sleigh.className = 'sleigh';
      container.classList.add('flying');
      await wait(2600);
      container.classList.remove('flying');
      sleigh.className = 'sleigh parked';
      await wait(300);
    },
    async land() {
      container.classList.remove('flying');
      sleigh.className = 'sleigh landed';
      if (!reduced()) await wait(1200);
    },
    idle() { sleigh.className = 'sleigh hero'; container.classList.remove('flying'); },
    park() { sleigh.className = 'sleigh parked'; container.classList.remove('flying'); },
  };
}

function startParticles(container, starCanvas, snowCanvas, sleigh) {
  const sctx = starCanvas.getContext('2d'), ctx = snowCanvas.getContext('2d');
  let W = 0, H = 0, starList = [], flakes = [], sparks = [];
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1);

  function resize() {
    W = container.clientWidth; H = container.clientHeight;
    for (const c of [starCanvas, snowCanvas]) { c.width = W * dpr; c.height = H * dpr; c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0); }
    starList = Array.from({ length: Math.round(W * H / 9000) }, () => ({ x: Math.random() * W, y: Math.random() * H * .62, r: Math.random() * 1.3 + .3, p: Math.random() * 6.28 }));
    flakes = Array.from({ length: Math.round(W / 9) }, () => ({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.2 + .6, v: Math.random() * .6 + .3, d: Math.random() * 6.28 }));
    drawStars(0);
  }

  function drawStars(t) {
    sctx.clearRect(0, 0, W, H);
    for (const s of starList) {
      sctx.globalAlpha = .45 + .55 * Math.abs(Math.sin(s.p + t / 1400));
      sctx.fillStyle = '#fffbe6';
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, 6.28); sctx.fill();
    }
    sctx.globalAlpha = 1;
  }

  function frame(t) {
    if (reduced()) { drawStars(0); ctx.clearRect(0, 0, W, H); return requestAnimationFrame(frame); }
    drawStars(t);
    ctx.clearRect(0, 0, W, H);
    const fast = container.classList.contains('flying');
    ctx.fillStyle = '#ffffff';
    for (const f of flakes) {
      f.y += f.v * (fast ? 1.6 : 1); f.x += Math.sin(t / 1600 + f.d) * .4 - (fast ? 2.2 : .15);
      if (f.y > H) { f.y = -4; f.x = Math.random() * W; }
      if (f.x < -4) f.x = W + 4;
      ctx.globalAlpha = .75; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.fill();
    }
    // Sparkle trail from the back of the sleigh.
    const r = sleigh.getBoundingClientRect();
    if (r.width) for (let i = 0; i < (fast ? 3 : 1); i++)
      sparks.push({ x: r.left + r.width * .04, y: r.top + r.height * .78 + (Math.random() - .5) * 10, vx: -(fast ? 3 : 1) - Math.random() * 1.5, vy: (Math.random() - .3) * .8, life: 1 });
    for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.life -= .018; }
    sparks = sparks.filter((s) => s.life > 0);
    for (const s of sparks) {
      ctx.globalAlpha = s.life; ctx.fillStyle = s.life > .6 ? '#fff4c9' : '#ffc65c';
      ctx.beginPath(); ctx.arc(s.x, s.y, 1.2 + s.life * 2, 0, 6.28); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }

  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
}
