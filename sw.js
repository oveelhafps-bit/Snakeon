// Guarda o jogo e o site no aparelho para abrir sem internet. Com internet, sempre busca a versão nova primeiro.
const C = 'snakeon-3', BASE = ['./', 'site/pagina.js', 'jogar/', 'manifest.webmanifest', 'icon-192.png', 'icon-180.png', 'site/fredoka.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.all(BASE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => { }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== C && /^(cobrinha|snakeon)/.test(n)).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url), daqui = u.origin === location.origin, pagina = r.mode === 'navigate';
  if (r.method !== 'GET' || r.headers.has('range') || /\.(exe|mp4|webm)$/.test(u.pathname)) return; // instalador e vídeos vão direto
  if (!daqui && u.hostname !== 'cdn.jsdelivr.net') return; // ligação entre jogadores e pagamento não passam por aqui
  const k = daqui ? u.origin + u.pathname : r.url; // uma cópia só de cada arquivo, sem contar o que vem depois do "?"
  // a página é sempre conferida no servidor: sem isso o navegador poderia mostrar a versão antiga por até 10 minutos
  const rede = pagina ? fetch(u.href, { cache: 'no-cache', redirect: 'manual', credentials: 'same-origin' }) : fetch(r);
  e.waitUntil(rede.then(x => { if (!x.ok || x.status !== 200) return; const cp = x.clone(); return caches.open(C).then(c => c.put(k, cp)); }).catch(() => { }));
  const copia = () => caches.match(k).then(x => x || (pagina ? caches.match('jogar/') : null)).then(x => x || Response.error());
  if (!pagina && u.search) { e.respondWith(rede.catch(copia)); return; } // arquivo com versão no endereço tem de combinar com a página
  // internet muito lenta: depois de 4 segundos abre a cópia guardada; a versão nova chega por trás e aparece na próxima vez. A letra do jogo não muda: usa logo a guardada
  const espera = /\.woff2$/.test(u.pathname) ? 0 : 4000;
  e.respondWith(Promise.race([rede, new Promise(ok => setTimeout(ok, espera)).then(() => caches.match(k)).then(x => x || rede)]).catch(copia));
});
