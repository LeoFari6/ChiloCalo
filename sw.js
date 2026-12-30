// Rete prima, cache come riserva: l'app si aggiorna subito e funziona offline.
const CACHE = 'chilocalo-v5';
const SHELL = ['./', 'index.html', 'css/style.css', 'manifest.webmanifest', 'icons/icon-192.png',
  'js/app.js', 'js/ai.js', 'js/calc.js', 'js/charts.js', 'js/dom.js', 'js/foods.js', 'js/motion.js', 'js/onboarding.js', 'js/sport.js', 'js/store.js', 'js/training.js', 'js/ui.js', 'js/icons.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => /^(chilocalo|forchetta)-/.test(k) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  // Le chiamate all'IA non passano mai dalla cache.
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || Response.error()));
});
