// Keeps the whole game on the device so that it opens without internet. Made by app.mjs: a new build gets a new name.
const PREFIX = 'geogame-', CACHE = PREFIX + '6ce2c8b5fa';
const FILES = ["./","app.css","app.js","art.js","d3-array.min.js","d3-geo.min.js","data.js","geist-latin-ext.woff2","geist-latin.woff2","globe.json","icon-180.png","icon-192.png","icon-512.png","index.html","manifest.webmanifest","map-AF.json","map-AS.json","map-EU.json","map-NA.json","map-OC.json","map-SA.json","map-US.json","map-world.json","map.js","match.js","scores.js","shapes.json","style.css","topojson-client.min.js","voice.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// other games on the same site have caches of their own: only remove old ones of this game
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith(PREFIX) && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))) });
