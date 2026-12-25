/* Twirl Town 3D service worker: keeps only this folder for offline play. The main game's cache is never touched. */
const CACHE = 'twirl3d-v12';
const FILES = ['./', 'index.html', 'three.min.js', 'kit.js', 'items.js', 'clothes.js', 'girl.js', 'bag.js', 'furniture.js', 'fixtures.js', 'closet.js', 'props.js', 'house.js', 'nav.js', 'main.js', 'phys.js', 'soft.js', 'play.js', 'games.js', 'menu.js'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('twirl3d-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => { // newest first; the saved copy when there is no internet
    try { const r = await fetch(e.request); if (r.ok) c.put(e.request, r.clone()); return r; } catch (x) { return (await c.match(e.request, { ignoreSearch: true })) || (await c.match('index.html')); }
  }));
});
