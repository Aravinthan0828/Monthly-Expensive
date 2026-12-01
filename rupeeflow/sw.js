/* RupeeFlow service worker — offline support (precache + font caching) */
const CACHE_VERSION = 'rupeeflow-v5';
const FONT_CACHE = 'rupeeflow-fonts-v1';

const PRECACHE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/styles.css',
  'js/config.js',
  'js/apps-script-code.js',
  'js/data.js',
  'js/sheets-notifications.js',
  'js/views.js',
  'js/login.js',
  'js/app.js',
  'vendor/jquery/jquery.min.js',
  'vendor/bootstrap/bootstrap.min.css',
  'vendor/bootstrap/bootstrap.bundle.min.js',
  'vendor/bootstrap-icons/bootstrap-icons.min.css',
  'vendor/bootstrap-icons/fonts/bootstrap-icons.woff2',
  'vendor/bootstrap-icons/fonts/bootstrap-icons.woff',
  'assets/icons/icon.svg',
  'assets/icons/apple-touch-icon.png',
  'assets/icons/pwa-192x192.png',
  'assets/icons/pwa-512x512.png',
  'assets/icons/pwa-maskable-512x512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_VERSION).then((cache) => cache.addAll(PRECACHE)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION && k !== FONT_CACHE).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  // Google Fonts: cache-first
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONT_CACHE).then((cache) =>
        cache.match(req).then(
          (hit) =>
            hit ||
            fetch(req).then((res) => {
              if (res && (res.status === 200 || res.type === 'opaque')) cache.put(req, res.clone());
              return res;
            })
        )
      )
    );
    return;
  }

  // Same-origin: network-first (so updated files reach every device), cache as offline fallback
  if (url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(req, copy));
          }
          return res;
        })
        .catch(() =>
          caches.match(req).then((hit) => hit || (req.mode === 'navigate' ? caches.match('index.html') : undefined))
        )
    );
  }
});
