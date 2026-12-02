
const CACHE_NAME = 'harpa-cifrada-v1';

const ARQUIVOS = [
  '/',
  '/index.html',
  '/js/harpas/harpa-1.js',
  '/js/harpas/harpa-2.js',
  '/js/harpas/harpa-pro.js',
  '/js/harpas/harpa-mel.js',
  '/js/acordes-piano.js',
  '/js/acordes-violao.js',
  '/js/rede-maestro.js',
  '/fonts/bahnschrift.ttf',
  '/audio/bondoso-amigo.mp3',
  '/audio/chuvas-de-graca.mp3',
  '/audio/deus-velara.mp3'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(async cache => {
        for (const arquivo of ARQUIVOS) {
          try {
            await cache.add(arquivo);
          } catch (erro) {
            console.warn('Arquivo não armazenado:', arquivo);
          }
        }
      })
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys
          .filter(key =>
            key.startsWith('harpa-cifrada-') &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // Páginas: tenta a versão online; se falhar, usa a salva.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(response => {
          if (response.ok) {
            const copia = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => cache.put('/index.html', copia));
          }
          return response;
        })
        .catch(() => caches.match('/index.html'))
    );
    return;
  }

  // Arquivos: usa primeiro a cópia armazenada.
  event.respondWith(
    caches.match(request).then(cached => {
      if (cached) return cached;

      return fetch(request).then(response => {
        if (response.ok) {
          const copia = response.clone();
          caches.open(CACHE_NAME)
            .then(cache => cache.put(request, copia));
        }
        return response;
      });
    })
  );
});
