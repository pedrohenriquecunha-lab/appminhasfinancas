const APP_CACHE = 'financas-pwa-v15';
const CDN_CACHE = 'financas-cdn-v2';
const ACTIVE_CACHES = [APP_CACHE, CDN_CACHE];

// Arquivos locais do App Shell
const APP_SHELL_URLS = [
  './',
  './index.html',
  './app-data.js',
  './app-services.js',
  './app-logic.js',
  './manifest.json',
  './icon.svg',
  './icon-192.png',
  './icon-512.png'
];

// Bibliotecas CDN críticas usadas no <head> (pré-cacheadas já na 1ª abertura para funcionar 100% offline)
const CDN_PRECACHE_URLS = [
  'https://cdn.tailwindcss.com',
  'https://unpkg.com/react@18/umd/react.production.min.js',
  'https://unpkg.com/react-dom@18/umd/react-dom.production.min.js',
  'https://unpkg.com/@babel/standalone/babel.min.js',
  'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap'
];

// Hosts das bibliotecas CDN (estratégia Cache-First)
const CDN_HOSTS = [
  'cdn.tailwindcss.com',
  'unpkg.com',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

// Hosts de APIs de cotações B3 ao vivo: nunca passam pelo cache do SW (cache offline fica no localStorage)
const LIVE_API_HOST_PATTERNS = [
  'brapi.dev',
  'yahoo.com',
  'fundamentus.com.br',
  'statusinvest.com.br',
  'api.bcb.gov.br',
  'brasilapi.com.br',
  'tesourodireto.com.br',
  'allorigins.win',
  'corsproxy.io',
  'codetabs.com'
];

function isLiveApiRequest(urlObj) {
  const host = (urlObj.hostname || '').toLowerCase();
  return LIVE_API_HOST_PATTERNS.some((pattern) => host.includes(pattern));
}

function isCdnLibraryRequest(urlObj) {
  const host = (urlObj.hostname || '').toLowerCase();
  return CDN_HOSTS.some((cdnHost) => host === cdnHost || host.endsWith('.' + cdnHost));
}

async function cacheExternalUrl(cache, url) {
  try {
    const res = await fetch(url, { mode: 'cors' });
    if (res && res.ok) {
      await cache.put(url, res.clone());
      return;
    }
  } catch (e) {}

  try {
    const opaqueRes = await fetch(new Request(url, { mode: 'no-cors' }));
    if (opaqueRes && (opaqueRes.ok || opaqueRes.type === 'opaque')) {
      await cache.put(url, opaqueRes.clone());
    }
  } catch (e) {}
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    Promise.all([
      caches.open(APP_CACHE).then((cache) =>
        Promise.allSettled(
          APP_SHELL_URLS.map((assetUrl) =>
            fetch(assetUrl, { cache: 'no-cache' })
              .then((response) => {
                if (response && response.ok) {
                  return cache.put(assetUrl, response.clone());
                }
              })
              .catch(() => {})
          )
        )
      ),
      caches.open(CDN_CACHE).then((cache) =>
        Promise.allSettled(
          CDN_PRECACHE_URLS.map((cdnUrl) => cacheExternalUrl(cache, cdnUrl))
        )
      )
    ])
  );
  // Não chama skipWaiting() automaticamente para permitir que o App exiba
  // o aviso "Nova versão disponível — toque para atualizar" quando houver update.
});

self.addEventListener('message', (event) => {
  if (event && event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => !ACTIVE_CACHES.includes(key))
          .map((oldKey) => caches.delete(oldKey))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  let urlObj;
  try {
    urlObj = new URL(req.url);
  } catch (e) {
    return;
  }

  if (urlObj.protocol !== 'http:' && urlObj.protocol !== 'https:') return;
  if (isLiveApiRequest(urlObj)) return;

  // 1) Navegação HTML e módulos JS locais do app: Network-First com fallback para o cache offline
  const isAppCoreFile =
    req.mode === 'navigate' ||
    (urlObj.origin === self.location.origin &&
      (/\.(html?|js)$/i.test(urlObj.pathname) && !/\/sw\.js$/i.test(urlObj.pathname)));

  if (isAppCoreFile) {
    event.respondWith(
      fetch(req)
        .then((networkRes) => {
          if (networkRes && networkRes.ok) {
            const copy = networkRes.clone();
            caches.open(APP_CACHE).then((cache) => cache.put(req, copy)).catch(() => {});
          }
          return networkRes;
        })
        .catch(async () => {
          const cache = await caches.open(APP_CACHE);
          const cachedExact = await cache.match(req);
          if (cachedExact) return cachedExact;
          if (req.mode === 'navigate' || /\.html?$/i.test(urlObj.pathname)) {
            const cachedIndex =
              (await cache.match('./')) ||
              (await cache.match('./index.html'));
            if (cachedIndex) return cachedIndex;
          }
          return new Response('Offline — conecte-se para carregar o app pela primeira vez.', { status: 503 });
        })
    );
    return;
  }

  // 2) Bibliotecas CDN (Tailwind, React, ReactDOM, Babel, Google Fonts): Cache-First
  if (isCdnLibraryRequest(urlObj)) {
    event.respondWith(
      caches.open(CDN_CACHE).then(async (cache) => {
        const cached = await cache.match(req);
        if (cached) return cached;
        try {
          const networkRes = await fetch(req);
          if (networkRes && (networkRes.ok || networkRes.type === 'opaque')) {
            cache.put(req, networkRes.clone()).catch(() => {});
          }
          return networkRes;
        } catch (err) {
          // Tenta match ignorando query/variação caso exista
          const fallback = await cache.match(req.url);
          if (fallback) return fallback;
          throw err;
        }
      })
    );
    return;
  }

  // 3) Demais assets locais (manifest, ícones): Stale-While-Revalidate
  event.respondWith(
    caches.open(APP_CACHE).then((cache) =>
      cache.match(req).then((cachedRes) => {
        const fetchPromise = fetch(req)
          .then((networkRes) => {
            if (networkRes && (networkRes.ok || networkRes.type === 'opaque')) {
              cache.put(req, networkRes.clone()).catch(() => {});
            }
            return networkRes;
          })
          .catch(() => cachedRes);

        return cachedRes || fetchPromise;
      })
    )
  );
});
