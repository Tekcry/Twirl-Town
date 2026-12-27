/* Twirl Town 3D service worker: keeps only this folder for offline play. The main game's cache is never touched. */
const CACHE = 'twirl3d-v37';
const FILES = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'index.html', 'three.min.js', 'kit.js', 'items.js', 'clothes.js', 'gala.js', 'places.js', 'pool.js', 'park.js', 'castle.js', 'bakery.js', 'school.js', 'north.js', 'sleigh.js', 'toys.js', 'girl.js', 'bag.js', 'furniture.js', 'fixtures.js', 'closet.js', 'props.js', 'petthings.js', 'art.js', 'house.js', 'nav.js', 'pets.js', 'kids.js', 'main.js', 'phys.js', 'soft.js', 'play.js', 'games.js', 'cook.js', 'makeup.js', 'menu.js', 'food.js', 'bench.js', 'petplay.js', 'friends.js', 'stock.js', 'town.js', 'beach.js', 'sea.js', 'reef.js', 'salon.js', 'groom.js', 'store.js', 'care.js', 'rewards.js',
  ...['tabs', 'poses', 'dress', 'swim', 'top', 'bottom', 'jacket', 'shoes', 'socks', 'hat', 'hairacc', 'neck', 'eyewear', 'back', 'hand', 'f-seat', 'f-table', 'f-bed', 'f-decor', 'f-wall', 'f-play', 'f-garden'].map(n => `pics/${n}.webp`)];
// everything is saved in one go, straight from the server, so the saved copy is always complete and all of one version
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' }))))));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('twirl3d-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
// the saved copy first: it opens at once and never waits for the internet
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  e.respondWith(caches.open(CACHE).then(async c => (await c.match(e.request, { ignoreSearch: true })) || fetch(e.request).catch(() => c.match('index.html'))));
});
