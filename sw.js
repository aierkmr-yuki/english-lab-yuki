const scope = new URL(self.registration.scope);
const cachePrefix = 'beyond-shell:' + scope.pathname + ':';
const cacheName = cachePrefix + '1';
const home = new URL('./', scope).href;
const index = new URL('index.html', scope).href;
const shellAssets = ['./', './manifest.webmanifest', './icons/beyond-192.png',
  './icons/beyond-512.png', './icons/beyond-touch.png'].map(path => new URL(path, scope).href);

self.addEventListener('install', event => {
  event.waitUntil(caches.open(cacheName).then(cache =>
    cache.addAll(shellAssets.map(url => new Request(url, { cache: 'reload' })))
  ).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(keys
    .filter(key => key.startsWith(cachePrefix) && key !== cacheName)
    .map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

async function navigate(request) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (response.ok && response.type === 'basic' &&
        response.headers.get('Content-Type')?.includes('text/html')) {
      try { await cache.put(home, response.clone()); } catch {}
    }
    return response;
  } catch {
    return await cache.match(home) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  if (request.mode === 'navigate' && (request.url === home || request.url === index)) {
    event.respondWith(navigate(request));
  } else if (shellAssets.includes(request.url) && request.url !== home) {
    event.respondWith(caches.open(cacheName).then(async cache =>
      await cache.match(request) || fetch(request)
    ));
  }
});
