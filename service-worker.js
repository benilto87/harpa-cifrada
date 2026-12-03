const CACHE_NAME = 'harpa-cifrada-v3';

const ARQUIVOS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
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

// INSTALAÇÃO E ARMAZENAMENTO INICIAL
self.addEventListener('install', event => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);

      for (const arquivo of ARQUIVOS) {
        try {
          const response = await fetch(arquivo, {
            cache: 'no-store'
          });

          if (response.ok) {
            await cache.put(arquivo, response);
          }
        } catch (erro) {
          console.warn('Arquivo não armazenado:', arquivo);
        }
      }

      await self.skipWaiting();
    })()
  );
});

// ATIVAÇÃO E LIMPEZA DOS CACHES ANTIGOS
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

// ÚNICO BLOCO DE INTERCEPTAÇÃO DE REQUISIÇÕES
self.addEventListener('fetch', event => {
  const request = event.request;

  if (request.method !== 'GET') return;

  const url = new URL(request.url);

  if (url.origin !== self.location.origin) return;

  // PÁGINAS: REDE PRIMEIRO
  if (request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, {
            cache: 'no-store'
          });

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put('/index.html', response.clone());
          }

          return response;

        } catch (erro) {
          const cached = await caches.match('/index.html');

          if (cached) return cached;

          throw erro;
        }
      })()
    );

    return;
  }

  // JAVASCRIPT: REDE PRIMEIRO, CACHE COMO ALTERNATIVA
  if (
    request.destination === 'script' ||
    url.pathname.endsWith('.js')
  ) {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request, {
            cache: 'no-store'
          });

          if (response.ok) {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          }

          return response;

        } catch (erro) {
          const cached = await caches.match(request);

          if (cached) return cached;

          throw erro;
        }
      })()
    );

    return;
  }

  // DEMAIS ARQUIVOS: CACHE PRIMEIRO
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
