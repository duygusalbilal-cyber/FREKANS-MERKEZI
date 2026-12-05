/* FREQUENCY service worker — çevrimdışı çalışma için uygulama kabuğunu önbelleğe alır */
const CACHE = 'frequency-v4';
const ASSETS = ['./', './index.html', './css/style.css', './js/data.js', './js/store.js', './js/audio.js', './js/synth.js', './js/viz.js', './js/app.js', './js/ai.js', './js/pages.js', './manifest.json', './icon.png', './assets/icon-512.png', './assets/apple-touch-icon.png', './assets/splash.jpg'];
self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => Promise.all(ASSETS.map((a) => c.add(new Request(a, { cache: 'reload' })).catch(() => {}))))); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  // Ağ öncelikli: yeni sürümler hemen gelir, çevrimdışıyken önbellek kullanılır
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then((r) => { const cp = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, cp)); return r; }).catch(() => caches.match(e.request).then((r) => r || caches.match('./index.html'))));
});
