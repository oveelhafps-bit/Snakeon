// Guarda o jogo no aparelho para abrir sem internet. Com internet, sempre busca a versão nova primeiro.
const C = 'cobrinha-v1';
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(['./', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png'])).catch(() => { })); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return;
  if (u.hostname.indexOf('peerjs') >= 0) return; // a ligação do modo online não passa por aqui
  e.respondWith(fetch(e.request).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(C).then(c => c.put(e.request, cp)).catch(() => { }); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: u.origin === location.origin }).then(r => r || caches.match('./'))));
});
