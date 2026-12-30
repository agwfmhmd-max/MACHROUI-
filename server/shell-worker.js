// The build prepends CACHE and FILES. Never intercept API, survey or authentication traffic.
const prefix = 'machroui-shell-';
const files = new Set(FILES);
self.addEventListener('install', (event) =>
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      await cache.addAll(
        FILES.map(
          (path) =>
            new Request(path, {
              cache: path.startsWith('/compiled/') ? 'default' : 'reload',
              credentials: 'same-origin',
            }),
        ),
      );
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (event) =>
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith(prefix) && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    url.search ||
    request.headers.has('authorization') ||
    request.headers.has('range')
  )
    return;
  const path = url.pathname;
  const page = request.mode === 'navigate' && (path === '/' || path === '/index.html');
  if (!page && !files.has(path)) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      if (page) {
        const cached = await cache.match('/');
        const fresh = fetch(request, { cache: 'no-cache' })
          .then((r) => (r.ok ? r : cached || r))
          .catch(() => cached);
        return cached
          ? Promise.race([fresh, new Promise((ok) => setTimeout(() => ok(cached), 1200))])
          : (await fresh) || Response.error();
      }
      return (await cache.match(path)) || fetch(request);
    })(),
  );
});
