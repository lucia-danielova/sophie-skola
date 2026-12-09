/* EduCraft – Service Worker
 *
 * Ochrana súkromia: ukladá do offline cache IBA verejný obal aplikácie (HTML, JS, CSS, ikony)
 * z vlastného pôvodu. Požiadavky na Supabase (dáta, fotky zošitov, prihlásenie) a na AI
 * prechádzajú vždy priamo na sieť a nikdy sa neukladajú do zariadenia cez túto cache.
 *
 * Verziu cache a zoznam súborov doplní pri builde plugin vo vite.config.js.
 */
const BUILD_ID = '__BUILD_ID__';
const CACHE_PREFIX = 'educraft-shell-';
const CACHE_NAME = `${CACHE_PREFIX}${BUILD_ID}`;
const PRECACHE_PATHS = ['./', /*__PRECACHE_ASSETS__*/];

const scopeUrl = new URL(self.registration.scope);
const toScopedUrl = (relativePath) => new URL(relativePath, scopeUrl).href;
const INDEX_URL = toScopedUrl('./index.html');
const ASSETS_PATH = new URL('./assets/', scopeUrl).pathname;

const OFFLINE_HTML = `<!doctype html>
<html lang="sk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="dark">
<title>EduCraft – bez pripojenia</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; min-height: 100vh; display: grid; place-items: center; background: #1b1d1e; color: #f4f4f4; font: 1.125rem/1.6 system-ui, sans-serif; padding: 1.5rem; }
main { max-width: 32rem; }
a { color: #a9d2ff; font-weight: 700; }
a:focus-visible { outline: 3px solid #ffde59; outline-offset: 3px; }
</style>
</head>
<body>
<main>
<h1>Si offline</h1>
<p>EduCraft sa nepodarilo načítať, pretože zariadenie nie je pripojené na internet. Pripoj sa a skús to znova.</p>
<p><a href="${toScopedUrl('./')}">Skúsiť znova</a></p>
</main>
</body>
</html>`;

function isCacheableResponse(response) {
  return response.ok && response.type === 'basic';
}

function offlineResponse() {
  return new Response(OFFLINE_HTML, {
    status: 503,
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  });
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const requests = [...new Set(PRECACHE_PATHS.map(toScopedUrl))].map(
        (url) => new Request(url, { cache: 'reload' }),
      );
      await cache.addAll(requests);
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cacheNames = await caches.keys();
      await Promise.all(
        cacheNames
          .filter((name) => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
          .map((name) => caches.delete(name)),
      );
      await self.clients.claim();
    })(),
  );
});

async function networkFirstNavigation(request) {
  const url = new URL(request.url);
  const isAppShell = url.pathname === scopeUrl.pathname || url.pathname === new URL(INDEX_URL).pathname;

  try {
    const response = await fetch(request);
    if (isAppShell && isCacheableResponse(response)) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(INDEX_URL, response.clone());
    }
    return response;
  } catch (error) {
    const cached = (await caches.match(INDEX_URL)) || (await caches.match(toScopedUrl('./')));
    return cached || offlineResponse();
  }
}

async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const response = await fetch(request);
    if (isCacheableResponse(response)) {
      const cache = await caches.open(CACHE_NAME);
      await cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    return Response.error();
  }
}

async function staleWhileRevalidate(event) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(event.request);
  const network = fetch(event.request)
    .then(async (response) => {
      if (isCacheableResponse(response)) {
        await cache.put(event.request, response.clone());
      }
      return response;
    })
    .catch(() => undefined);

  if (cached) {
    event.waitUntil(network);
    return cached;
  }
  return (await network) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  // Cudzie domény (Supabase, AI, písma) a iné stránky na tej istej doméne sa neobsluhujú.
  if (url.origin !== scopeUrl.origin || !url.pathname.startsWith(scopeUrl.pathname)) return;

  if (request.mode === 'navigate') {
    event.respondWith(networkFirstNavigation(request));
    return;
  }

  if (url.pathname.startsWith(ASSETS_PATH)) {
    event.respondWith(cacheFirst(request));
    return;
  }

  event.respondWith(staleWhileRevalidate(event));
});
