const CACHE_NAME = 'monthly-memo-v10';
const THEME_CACHE = 'yuragi-theme';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
    );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
    .then((keys) => Promise.all(keys.map((key) => {
      if (key !== CACHE_NAME && key !== THEME_CACHE) return caches.delete(key);
    })))
    .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'theme') {
    event.waitUntil(
      caches.open(THEME_CACHE).then((cache) =>
        cache.put('/theme-record', new Response(JSON.stringify(event.data), {
          headers: { 'Content-Type': 'application/json' }
        }))
      )
    );
  }
});

async function themedManifest() {
  const base = {
    name: 'yuragi',
    short_name: 'yuragi',
    start_url: '.',
    scope: '.',
    display: 'standalone',
    lang: 'ja',
    background_color: '#fffdf4',
    theme_color: '#ecd27a',
    icons: [
      { src: './icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: './icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: './icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
    ]
  };
  try {
    const cache = await caches.open(THEME_CACHE);
    const res = await cache.match('/theme-record');
    if (res) {
      const t = await res.json();
      if (t.themeColor) base.theme_color = t.themeColor;
      if (t.backgroundColor) base.background_color = t.backgroundColor;
    }
  } catch (e) {}
  return new Response(JSON.stringify(base), {
    headers: { 'Content-Type': 'application/manifest+json' }
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.pathname.endsWith('/manifest.webmanifest')) {
    event.respondWith(themedManifest());
    return;
  }
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true })
      .then((cached) => cached || fetch(event.request))
    );
});
