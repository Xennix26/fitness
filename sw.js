// Bei jeder Veröffentlichung hochzählen, sonst bekommen installierte Apps die neue Version nicht.
const CACHE = 'fba-v1';
const FILES = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png',
  'js/app.js', 'js/exercises.js', 'js/figure.js', 'js/i18n.js', 'js/plan.js', 'js/progress.js', 'js/schedule.js', 'js/storage.js'];

self.addEventListener('install', e => {
  // cache: 'reload' umgeht den HTTP-Cache, sonst landen beim Update alte Dateien im neuen Cache.
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
