// Guarda o jogo e o site no aparelho para abrir sem internet. Com internet, sempre busca a versão nova primeiro.
const C = 'snakeon-2', BASE = ['./', 'jogar/', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'site/fredoka.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(BASE.map(u => c.add(u).catch(() => { }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== C && /^(cobrinha|snakeon)/.test(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), daqui = u.origin === location.origin;
  if (r.method !== 'GET' || r.headers.has('range') || /\.(exe|mp4|webm)$/.test(u.pathname)) return; // instalador e vídeos vão direto
  if (!daqui && u.hostname !== 'cdn.jsdelivr.net') return; // ligação entre jogadores e pagamento não passam por aqui
  e.respondWith(fetch(r).then(x => {
    if (x && x.ok && x.status === 200) { const cp = x.clone(); e.waitUntil(caches.open(C).then(c => c.put(r, cp)).catch(() => { })); }
    return x;
  }).catch(() => caches.match(r, { ignoreSearch: daqui }).then(x => x || (r.mode === 'navigate' ? caches.match('jogar/') : Response.error()))));
});
