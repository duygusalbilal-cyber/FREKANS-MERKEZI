/* FREQUENCY offline cache */
const CACHE = 'frequency-v10-' + self.registration.scope;
const ASSETS = ['./', './index.html', './css/style.css', './js/data.js', './js/store.js', './js/covers.js', './js/audio.js', './js/synth.js', './js/viz.js', './js/app.js', './js/ai.js', './js/pages.js', './js/journal.js', './js/sleep.js', './manifest.json', './icon.png', './assets/icon-512.png', './assets/apple-touch-icon.png', './assets/splash.jpg'];
const media = 'frequency-audio-' + self.registration.scope;
const photos = 'frequency-photos-v1-' + self.registration.scope; // kapaklar: ilk görüldüğünde saklanır, çevrimdışı da açılır
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  await cache.addAll(ASSETS.map(path => new Request(path, { cache: 'reload' })));
  await self.skipWaiting();
})()));

self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (![6, 7, 8, 9].some(v => key === 'frequency-v' + v + '-' + self.registration.scope) && !/^frequency-v[1-5]$/.test(key)) continue;
    const old = await caches.open(key);
    for (const request of await old.keys()) {
      if (request.url.startsWith(self.registration.scope)) await old.delete(request);
    }
    if (!(await old.keys()).length) await caches.delete(key);
  }
  await self.clients.claim();
})()));

const shell = new Set(ASSETS.map(path => new URL(path, self.registration.scope).pathname));
self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || !req.url.startsWith(self.registration.scope) || req.headers.has('range')) return;
  const url = new URL(req.url);
  if (req.url.startsWith(self.registration.scope + 'sounds/') && url.pathname.endsWith('.mp3')) {
    event.respondWith(caches.match(req, { cacheName: media }).then(hit => hit || fetch(req)));
    return;
  }
  if (req.url.startsWith(self.registration.scope + 'covers/')) {
    event.respondWith((async () => {
      const cache = await caches.open(photos), hit = await cache.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const response = await fetch(req);
      if (response.ok) event.waitUntil(cache.put(req, response.clone()).catch(() => {}));
      return response;
    })());
    return;
  }
  if (!shell.has(url.pathname)) return;
  event.respondWith((async () => {
    try {
      const response = await fetch(req, { cache: 'no-cache' });
      if (response.ok || response.status < 500) return response;
    } catch {}
    return await caches.match(req, { cacheName: CACHE, ignoreSearch: true }) || Response.error();
  })());
});
