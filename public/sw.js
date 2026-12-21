const version = 'marine-corpse-v6';
const shell = ['/', '/styles.css', '/player.js', '/api/playlists', '/manifest.json'];
self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(version);
  await cache.addAll(shell.map(path => new Request(path, {cache:'reload'})));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const key of await caches.keys()) {
    if (key.startsWith('marine-corpse-') && key !== version) await caches.delete(key);
  }
  await self.clients.claim();
})()));
self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || request.headers.has('range')) return;
  const path = url.pathname === '/index.html' ? '/' : url.pathname;
  if (!shell.includes(path) && !path.startsWith('/images/') && !path.startsWith('/lyrics/')) return;
  event.respondWith((async () => {
    const cache = await caches.open(version);
    let response;
    try { response = await fetch(request, {cache:'no-cache'}); } catch {}
    if (response?.ok) {
      try { await cache.put(path, response.clone()); } catch {}
      return response;
    }
    return (await cache.match(path)) || response || Response.error();
  })());
});
