// Mini-game 2, DDoS defence. Pure rules: four attack waves against Santa's web server; one defence card per slot, on a budget.
// Each wave is one or more attack vectors, and each vector is stopped by exactly one card. Waves 3 and 4 are
// multi-vector, as real DDoS campaigns often are: they need two defences in place at once, and the three slots
// force trade-offs between them.
export const MAX_POINTS = 400;
const STOPPED = 100, PARTIAL = 50, SURVIVED = 25, DAMAGE = 35, PARTIAL_DAMAGE = 20, STEP = 100, MAX_DT = 1000;

export const SLOTS = [
  { id: 'edge', label: 'Edge (your ISP)' },
  { id: 'perimeter', label: 'Perimeter' },
  { id: 'proxy', label: 'In front of the server' },
];

export const DDOS = {
  budget: 10, planMs: 60_000, waveMs: 15_000,
  cards: {
    scrub: { label: 'Upstream UDP filtering (ISP)', cost: 4, slots: ['edge'], stops: 'udp', text: 'Your ISP drops UDP floods and reflected (amplified) replies before they fill your link. This plan filters UDP only: TCP passes straight through.' },
    rate: { label: 'Rate limiting per source IP', cost: 2, slots: ['perimeter', 'proxy'], stops: 'http', text: 'Caps how many HTTP requests per second each IP address can make.' },
    waf: { label: 'Web application firewall', cost: 3, slots: ['perimeter', 'proxy'], stops: null, text: 'Blocks malicious request patterns such as SQL injection and XSS. This one has no rate-based rules, so it does not limit how many requests arrive.' },
    syn: { label: 'SYN cookies', cost: 1, slots: ['perimeter', 'proxy'], stops: 'syn', text: 'Answers TCP connection requests without holding half-open connections in memory.' },
    rproxy: { label: 'Reverse proxy with timeouts', cost: 2, slots: ['proxy'], stops: 'slow', text: 'Holds client connections itself and drops ones that send too slowly.' },
    big: { label: 'Bigger server', cost: 5, slots: ['proxy'], stops: null, text: 'More CPU and memory for the web server.' },
  },
  waves: [
    { name: 'Wave 1', vectors: ['udp'], monitor: ['Inbound traffic: 9.2 Gbps (normal: 0.3 Gbps)', '94% UDP, from source ports 123 and 53 (NTP and DNS replies nobody asked for)', 'About 30,000 different source addresses'] },
    { name: 'Wave 2', vectors: ['syn'], monitor: ['TCP SYN packets: 480,000 per second, from spoofed (random) source addresses', '96% of connections stay half-open (no final ACK)', 'Bandwidth is only a little above normal (0.6 Gbps); the connection table is full'] },
    { name: 'Wave 3', vectors: ['udp', 'http'], monitor: ['Two things at once.', 'UDP from source ports 123 and 53 is back: 7.8 Gbps of replies nobody asked for', 'At the same time: 20,000 HTTP GET requests per second to /search?q=…, from only 40 source IPs (about 500 per second each), well-formed, no attack strings'] },
    { name: 'Wave 4', vectors: ['syn', 'slow'], monitor: ['Two things at once.', 'TCP SYN packets: 400,000 per second from spoofed addresses, half-open connections piling up', 'At the same time: 1,800 connections open for over 5 minutes, each sending one header line every 10 seconds and never finishing the request (very few requests per second)', 'UDP and HTTP request rates are back to normal'] },
  ],
};

export function createDdosRun(config = DDOS, snapshot = null) {
  const s = snapshot
    ? { ...snapshot, slots: { ...snapshot.slots }, blocked: snapshot.blocked ? [...snapshot.blocked] : undefined, results: [...snapshot.results] }
    : { phase: 'intro', wave: 0, coins: config.budget, slots: { edge: null, perimeter: null, proxy: null }, health: 100, score: 0, planLeft: 0, waveLeft: 0, blocked: [], results: [] };
  if (!s.blocked) s.blocked = s.stopped ? [...config.waves[s.wave]?.vectors ?? []] : [];   // older saves

  const vectors = () => config.waves[Math.min(s.wave, config.waves.length - 1)].vectors;
  const missed = () => vectors().filter((v) => !s.blocked.includes(v));

  function resolveWave() {
    const miss = missed(), stopped = miss.length === 0, partial = !stopped && miss.length < vectors().length;
    if (!stopped) s.health -= partial ? PARTIAL_DAMAGE : DAMAGE;
    const down = s.health <= 0;
    const points = stopped ? STOPPED : down ? 0 : partial ? PARTIAL : SURVIVED;
    s.score += points;
    s.results.push({ wave: s.wave + 1, stopped, blocked: [...s.blocked], missed: miss, points, health: Math.max(0, s.health) });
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
      const active = Object.values(s.slots).filter(Boolean).map((c) => config.cards[c].stops);
      s.blocked = vectors().filter((v) => active.includes(v));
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
    waveStopped: () => s.phase === 'wave' && missed().length === 0,
    vectors,
    blocked: () => [...s.blocked],
    damagePerWave: () => (missed().length === 0 ? 0 : missed().length < vectors().length ? PARTIAL_DAMAGE : DAMAGE),
    monitor: () => config.waves[Math.min(s.wave, config.waves.length - 1)],
    results: () => [...s.results],

    end() { if (['plan', 'wave'].includes(s.phase)) s.phase = 'done'; },
    skip() { if (s.phase !== 'done') s.phase = 'skipped'; },
    isDone: () => s.phase === 'done',
    banked: () => (s.phase === 'skipped' ? 0 : s.score),
    hintsUsed: () => 0,
    snapshot: () => ({ ...s, slots: { ...s.slots }, blocked: [...s.blocked], results: [...s.results] }),
  };
  return run;
}
