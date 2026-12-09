// Mini-game 2, DDoS defence. Pure rules: four attack waves against Santa's web server; one defence card per slot, on a budget.
// In this game's simplified model each wave is stopped by exactly one card, placed before the wave starts.
export const MAX_POINTS = 400;
const STOPPED = 100, SURVIVED = 25, DAMAGE = 35, STEP = 100, MAX_DT = 1000;

export const SLOTS = [
  { id: 'edge', label: 'Edge (your ISP)' },
  { id: 'perimeter', label: 'Perimeter' },
  { id: 'proxy', label: 'In front of the server' },
];

export const DDOS = {
  budget: 10, planMs: 120_000, waveMs: 15_000,
  cards: {
    scrub: { label: 'Upstream scrubbing (ISP)', cost: 4, slots: ['edge'], stops: 1, text: 'Drops UDP floods and reflected (amplified) replies before they reach you. It does not track TCP connections.' },
    rate: { label: 'Rate limiting per source IP', cost: 2, slots: ['perimeter'], stops: 3, text: 'Caps how many HTTP requests per second each IP address can make.' },
    waf: { label: 'Web application firewall', cost: 3, slots: ['perimeter', 'proxy'], stops: null, text: 'Blocks malicious request patterns such as SQL injection and XSS. It does not limit traffic volume.' },
    syn: { label: 'SYN cookies', cost: 1, slots: ['proxy'], stops: 2, text: 'Answers TCP connection requests without holding half-open connections in memory.' },
    rproxy: { label: 'Reverse proxy with timeouts', cost: 2, slots: ['proxy'], stops: 4, text: 'Holds client connections itself and drops ones that send too slowly.' },
    big: { label: 'Bigger server', cost: 5, slots: ['edge', 'perimeter', 'proxy'], stops: null, text: 'More CPU and memory for the web server.' },
  },
  waves: [
    { name: 'Wave 1', kind: 'udp', monitor: ['Inbound traffic: 9.2 Gbps (normal: 0.3 Gbps)', '94% UDP, from source ports 123 and 53 (NTP and DNS replies nobody asked for)', 'About 30,000 different source addresses'] },
    { name: 'Wave 2', kind: 'syn', monitor: ['TCP SYN packets: 480,000 per second, from spoofed (random) source addresses', '96% of connections stay half-open (no final ACK)', 'Bandwidth is normal; the connection table is full'] },
    { name: 'Wave 3', kind: 'http', monitor: ['HTTP GET requests: 20,000 per second, all to /search?q=…', 'Only 40 source IPs, each sending about 500 requests per second', 'Requests look well-formed: no attack strings'] },
    { name: 'Wave 4', kind: 'slow', monitor: ['1,800 connections open for over 5 minutes, from about 1,500 different IPs', 'Each one sends a single header line every 10 seconds', 'Requests per second are tiny; real visitors get no free connections'] },
  ],
};

export function createDdosRun(config = DDOS, snapshot = null) {
  const s = snapshot
    ? { ...snapshot, slots: { ...snapshot.slots }, results: [...snapshot.results] }
    : { phase: 'intro', wave: 0, coins: config.budget, slots: { edge: null, perimeter: null, proxy: null }, health: 100, score: 0, planLeft: 0, waveLeft: 0, stopped: false, results: [] };

  function resolveWave() {
    const stopped = s.stopped;
    if (!stopped) s.health -= DAMAGE;
    const down = s.health <= 0;
    const points = stopped ? STOPPED : down ? 0 : SURVIVED;
    s.score += points;
    s.results.push({ wave: s.wave + 1, stopped, points, health: Math.max(0, s.health) });
    s.wave++;
    if (down || s.wave >= config.waves.length) { s.phase = 'done'; s.health = Math.max(0, s.health); return; }
    s.phase = 'plan';
    s.planLeft = config.planMs;
  }

  const run = {
    get phase() { return s.phase; },
    start() { if (s.phase === 'intro') { s.phase = 'plan'; s.planLeft = config.planMs; } },

    place(card, slot) {
      const c = config.cards[card];
      if (s.phase !== 'plan') return { ok: false, reason: 'phase' };
      if (!c || !c.slots.includes(slot)) return { ok: false, reason: 'slot' };
      if (Object.values(s.slots).includes(card)) return { ok: false, reason: 'used' };
      if (s.slots[slot]) return { ok: false, reason: 'occupied' };
      if (c.cost > s.coins) return { ok: false, reason: 'coins' };
      s.slots[slot] = card;
      s.coins -= c.cost;
      return { ok: true };
    },
    remove(slot) {
      if (s.phase !== 'plan' || !s.slots[slot]) return;
      s.coins += config.cards[s.slots[slot]].cost;
      s.slots[slot] = null;
    },

    startWave() {
      if (s.phase !== 'plan') return;
      s.phase = 'wave';
      s.waveLeft = config.waveMs;
      s.stopped = Object.values(s.slots).some((c) => c && config.cards[c].stops === s.wave + 1);
    },

    tick(dt) {
      let left = Math.min(Math.max(0, dt), MAX_DT);
      while (left > 0 && ['plan', 'wave'].includes(s.phase)) {
        const step = Math.min(STEP, left);
        left -= step;
        if (s.phase === 'plan') { s.planLeft -= step; if (s.planLeft <= 0) run.startWave(); }
        else { s.waveLeft -= step; if (s.waveLeft <= 0) resolveWave(); }
      }
    },

    wave: () => s.wave,
    coins: () => s.coins,
    slots: () => ({ ...s.slots }),
    health: () => s.health,
    serverDown: () => s.health <= 0,
    planLeft: () => Math.max(0, s.planLeft),
    waveProgress: () => (s.phase === 'wave' ? 1 - s.waveLeft / config.waveMs : 0),
    waveStopped: () => s.stopped,
    monitor: () => config.waves[Math.min(s.wave, config.waves.length - 1)],
    results: () => [...s.results],

    end() { if (['plan', 'wave'].includes(s.phase)) s.phase = 'done'; },
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },
    isDone: () => s.phase === 'done',
    banked: () => (s.phase === 'skipped' ? 0 : s.score),
    hintsUsed: () => 0,
    snapshot: () => ({ ...s, slots: { ...s.slots }, results: [...s.results] }),
  };
  return run;
}
