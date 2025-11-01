const VERSION = 'v1.0.0';
const STATIC_CACHE = `static-${VERSION}`;
const RUNTIME_CACHE = `runtime-${VERSION}`;

const PRECACHE_URLS = ['/', '/index.html', '/manifest.webmanifest'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(STATIC_CACHE).then((cache) => cache.addAll(PRECACHE_URLS)));
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.map((k) => (k.includes(VERSION) ? null : caches.delete(k)))))
  );
  self.clients.claim();
});

async function networkFirst(request) {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(request, { signal: controller.signal });
    clearTimeout(timeout);
    const cache = await caches.open(RUNTIME_CACHE);
    cache.put(request, resp.clone());
    return resp;
  } catch (err) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;
  const resp = await fetch(request);
  const cache = await caches.open(RUNTIME_CACHE);
  cache.put(request, resp.clone());
  return resp;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  const isSameOrigin = url.origin === self.location.origin;

  if (isSameOrigin && url.pathname === '/chat') {
    event.respondWith(networkFirst(request));
    return;
  }

  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const resp = await fetch(request);
          const cache = await caches.open(RUNTIME_CACHE);
          cache.put('/', resp.clone());
          return resp;
        } catch (_) {
          return (await caches.match('/')) || (await caches.match('/index.html'));
        }
      })()
    );
    return;
  }

  if (isSameOrigin && ['style', 'script', 'image'].includes(request.destination)) {
    event.respondWith(cacheFirst(request));
  }
});
