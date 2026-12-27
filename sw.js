// Keeps a complete copy of the app on the device so it opens instantly and works offline.
// After changing any file, run: node tools/stamp.js   (it updates VERSION, which makes devices fetch the new copy)
const VERSION = '1596bc042f';
const FILES = ['./', 'shell.js', 'levels.js', 'levels-more.js', 'levels-basics.js', 'levels-extra.js', 'engine.js', 'practice.js', 'stages.js', 'app.js', 'extras.js', 'manifest.webmanifest', 'vendor/skulpt.min.js', 'vendor/skulpt-stdlib.js', 'vendor/rubik.woff2', 'vendor/jetbrains-mono.woff2', 'icons/icon-192.png', 'icons/apple-touch-icon.png'];
const CACHE = 'pip-games-' + VERSION;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// other apps can share this address, so only this app's old copies are removed
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('pip-games-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
