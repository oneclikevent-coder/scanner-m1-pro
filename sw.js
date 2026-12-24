/* ORION BOT — service worker. HTML en "réseau d'abord" pour voir les mises à jour tout de suite ; images en cache. */
const C = 'orion-v2';
const APP = ['./', './index.html', './icon-192.png', './icon-512.png', './manifest.webmanifest'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(APP)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.hostname.indexOf('twelvedata') !== -1) return; // données = toujours réseau
  if (u.origin !== location.origin) return;
  const isDoc = e.request.mode === 'navigate' || u.pathname.endsWith('/') || u.pathname.endsWith('index.html');
  if (isDoc) {
    // réseau d'abord : on prend la dernière version, cache en secours (hors-ligne)
    e.respondWith(
      fetch(e.request).then(res => {
        if (res && res.ok) { const cl = res.clone(); caches.open(C).then(c => c.put('./index.html', cl)); }
        return res;
      }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
    );
    return;
  }
  // autres fichiers (icônes, manifest) : cache d'abord
  e.respondWith(
    caches.match(e.request).then(r => r || fetch(e.request).then(res => {
      if (res && res.ok) { const cl = res.clone(); caches.open(C).then(c => c.put(e.request, cl)); }
      return res;
    }).catch(() => r))
  );
});
