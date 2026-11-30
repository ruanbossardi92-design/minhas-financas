// Service worker do Minhas Finanças: guarda o app no aparelho pra abrir sem internet.
// Ao publicar uma versão nova do index.html, aumente o número abaixo.
const CACHE = 'minhas-financas-v6';
const APP_SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png'];
const CHART_HOSTS = ['cdnjs.cloudflare.com', 'cdn.jsdelivr.net', 'unpkg.com'];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(APP_SHELL.map(u => new Request(u, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return; // Dropbox/Google (POST/PATCH) passam direto
  const url = new URL(req.url);

  // Próprio app: sempre tenta a versão mais nova no servidor (ignorando o cache
  // HTTP de até 10 min do GitHub Pages); sem internet, usa a cópia guardada.
  if(url.origin === self.location.origin){
    e.respondWith(
      fetch(req, { cache: 'no-cache' })
        .then(res => {
          if(res.ok){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
          return res;
        })
        .catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match('./index.html')))
    );
    return;
  }

  // Biblioteca de gráficos (versão fixa): cache primeiro.
  if(CHART_HOSTS.includes(url.hostname)){
    e.respondWith(
      caches.match(req).then(cached => cached || fetch(req).then(res => {
        if(res.ok || res.type === 'opaque'){ const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      }))
    );
  }
  // Demais (APIs de sincronização): não intercepta.
});
