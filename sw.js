// Keeps the game working if the lab network drops. Network first: while online every request goes to the server (so a
// fix that is pushed reaches teams straight away) and the copy kept here is refreshed. If the network fails or takes
// longer than 4 s, the kept copy is used. Saves and score codes live in the browser, so a team can finish offline.
// When you add a file under js/, add it here too (tests/sw.test.js checks).
const CACHE = 'santa-flight-v1';
const PRECACHE = [
  './',
  './index.html',
  './instructor.html',
  './css/style.css',
  './media/intro-poster.jpg',
  './js/audit.js',
  './js/game.js',
  './js/icons.js',
  './js/instructor.js',
  './js/leaderboard.js',
  './js/panels.js',
  './js/pending.js',
  './js/pin.js',
  './js/route.js',
  './js/scorecode.js',
  './js/scoring.js',
  './js/sha256.js',
  './js/sky.js',
  './js/state.js',
  './js/stop-run.js',
  './js/stop-view.js',
  './js/stops/art.js',
  './js/stops/index.js',
  './js/stops/leg1.js',
  './js/stops/leg2.js',
  './js/stops/leg3.js',
  './js/stops/rules-run.js',
  './js/stops/rules-view.js',
  './js/games/common.js',
  './js/games/ddos-run.js',
  './js/games/ddos-view.js',
  './js/games/firewall-run.js',
  './js/games/firewall-view.js',
  './js/games/index.js',
  './js/games/info.js',
  './js/games/ir-run.js',
  './js/games/ir-view.js',
  './js/games/retry.js',
  './js/games/zones-run.js',
  './js/games/zones-view.js',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('santa-flight-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

const timeout = (ms) => new Promise((_, reject) => setTimeout(() => reject(new Error('slow network')), ms));

self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // Only this site's own files; never video (it streams in ranges) or anything that isn't a plain GET.
  if (req.method !== 'GET' || url.origin !== self.location.origin || req.headers.has('range') || url.pathname.endsWith('.mp4')) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await Promise.race([fetch(req), timeout(4000)]);
      if (res.ok && res.status === 200) cache.put(req, res.clone());
      return res;
    } catch {
      const kept = await cache.match(req, { ignoreSearch: true }) ?? (req.mode === 'navigate' ? await cache.match('./index.html') : undefined);
      return kept ?? Response.error();
    }
  })());
});
