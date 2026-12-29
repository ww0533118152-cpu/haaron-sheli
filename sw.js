/* Service worker — הארון שלי (גרסת ווב עצמאית) */
const CACHE = 'haron-sheli-v4';
const FONT_CACHE = 'haron-fonts-v1';
const SHELL = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './icons/favicon-48.png',
  './privacy/index.html',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE && k !== FONT_CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET') return;
  // Google Fonts CSS: stale-while-revalidate (so a new font version arrives in the background)
  if (url.hostname === 'fonts.googleapis.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(event.request).then(hit => {
          const network = fetch(event.request).then(res => {
            if (res && (res.status === 200 || res.type === 'opaque')) cache.put(event.request, res.clone());
            return res;
          }).catch(() => hit);
          return hit || network;
        })
      )
    );
    return;
  }
  // Google Fonts files (woff2): cache-first — font files are immutable per URL
  if (url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then(cache =>
        cache.match(event.request).then(hit => hit || fetch(event.request).then(res => {
          if (res && (res.status === 200 || res.type === 'opaque')) cache.put(event.request, res.clone());
          return res;
        }))
      )
    );
    return;
  }
  // Same-origin app files: cache-first (the app works offline after first load)
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request).then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
        return res;
      }))
    );
    return;
  }
  // External (weather API, background-removal models): network only, no caching here
});
