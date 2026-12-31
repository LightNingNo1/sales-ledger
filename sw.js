/* sales-ledger-ipad offline service worker - version 14d9549ffb4c */
const BUILD_VERSION = "14d9549ffb4c";
const CACHE_PREFIX = 'sales-ledger-ipad-';
const CACHE_NAME = CACHE_PREFIX + BUILD_VERSION;
const PRECACHE_URLS = [
  "./",
  "./assets/excel-Bp01kjXD.js",
  "./assets/index-BzzjaqYo.js",
  "./assets/index-DJXum9-2.css",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./manifest.webmanifest"
];

function isCacheableResponse(resp) {
  return Boolean(resp && resp.ok && !resp.redirected && resp.type === 'basic');
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.all(
        PRECACHE_URLS.map((url) =>
          fetch(new Request(url, { cache: 'reload' })).then((resp) => {
            if (!resp.ok || resp.redirected) {
              throw new Error(
                'Precache failed: ' + url + ' (status=' + resp.status + ', redirected=' + resp.redirected + ')'
              );
            }
            return cache.put(url, resp);
          })
        )
      );
    })
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data && event.data.type === 'GET_VERSION' && event.ports && event.ports[0]) {
    event.ports[0].postMessage({ version: BUILD_VERSION });
  }
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const scopeUrl = new URL(self.registration.scope);
  if (!url.pathname.startsWith(scopeUrl.pathname)) return;

  event.respondWith(
    caches.open(CACHE_NAME).then((cache) => {
      if (req.mode === 'navigate') {
        return cache.match('./').then((page) => {
          if (page && !page.redirected) return page;
          return fetch(req).then((resp) => {
            if (isCacheableResponse(resp) && url.pathname === scopeUrl.pathname) {
              cache.put('./', resp.clone());
            }
            return resp;
          });
        });
      }

      return cache.match(req).then((cached) => {
        if (cached && !cached.redirected) return cached;
        return fetch(req).then((resp) => {
          if (isCacheableResponse(resp)) {
            cache.put(req, resp.clone());
          }
          return resp;
        });
      });
    })
  );
});
