/* Twirl Town service worker: caches the whole game so it plays offline. */
const CACHE = 'twirltown-v20';
const ASSETS = [
  './', 'index.html', 'manifest.webmanifest', 'css/style.css', 'fonts/Fredoka.woff2',
  'js/util.js', 'js/wardrobe.js', 'js/character.js', 'js/house.js', 'js/houses.js', 'js/phone.js', 'js/ui.js', 'js/app.js', 'js/activity.js', 'js/friends.js', 'js/town.js', 'js/act-school.js', 'js/act-yard.js', 'js/act-pool.js', 'js/act-beach.js', 'js/act-bath.js', 'js/act-wash.js', 'js/act-kitchen.js', 'js/act-cook.js', 'js/act-bed.js', 'js/act-hair.js', 'js/act-beauty.js', 'js/voice.js', 'js/buddy.js', 'js/games.js',
  'icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('twirltown-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (new URL(req.url).pathname.startsWith(new URL('3d/', location).pathname)) return; // the 3D house keeps its own copy
  e.respondWith(
    caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
      return res;
    }).catch(() => req.mode === 'navigate' ? caches.match('index.html') : undefined))
  );
});
