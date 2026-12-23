// Precache completo: uma instalação incompleta nunca substitui a versão anterior.
const CACHE = 'pwa-monstro-v2.9.1';
const ASSETS = [
  "./",
  "./index.html",
  "./app.js",
  "./monster-chooser.mjs",
  "./logic.mjs",
  "./draft.mjs",
  "./history.mjs",
  "./i18n.mjs",
  "./settings.mjs",
  "./settings-ui.mjs",
  "./style.css",
  "./manifest.json",
  "./manifest.en-us.json",
  "./favicon.ico",
  "./icon-192.png",
  "./icon-256.png",
  "./icon-512.png",
  "./wallpaper.webp",
  "./witchers/0.webp",
  "./witchers/1.webp",
  "./witchers/2.webp",
  "./witchers/3.webp",
  "./witchers/4.webp",
  "./witchers/5.webp",
  "./witchers/6.webp",
  "./witchers/7.webp",
  "./mages/0.webp",
  "./mages/1.webp",
  "./mages/2.webp",
  "./mages/3.webp",
  "./mages/4.webp",
  "./mages/5.webp",
  "./monster/1/1.webp",
  "./monster/1/10.webp",
  "./monster/1/2.webp",
  "./monster/1/3.webp",
  "./monster/1/4.webp",
  "./monster/1/5.webp",
  "./monster/1/6.webp",
  "./monster/1/7.webp",
  "./monster/1/8.webp",
  "./monster/1/9.webp",
  "./monster/1/level1Backside.webp",
  "./monster/1.webp",
  "./monster/2/1.webp",
  "./monster/2/10.webp",
  "./monster/2/11.webp",
  "./monster/2/12.webp",
  "./monster/2/2.webp",
  "./monster/2/3.webp",
  "./monster/2/4.webp",
  "./monster/2/5.webp",
  "./monster/2/6.webp",
  "./monster/2/7.webp",
  "./monster/2/8.webp",
  "./monster/2/9.webp",
  "./monster/2/level2Backside.webp",
  "./monster/2.webp",
  "./monster/3/1.webp",
  "./monster/3/2.webp",
  "./monster/3/3.webp",
  "./monster/3/4.webp",
  "./monster/3/5.webp",
  "./monster/3/6.webp",
  "./monster/3/7.webp",
  "./monster/3/level3Backside.webp",
  "./monster/monster.webp",
  "./token/1.webp",
  "./token/10.webp",
  "./token/11.webp",
  "./token/12.webp",
  "./token/13.webp",
  "./token/14.webp",
  "./token/15.webp",
  "./token/16.webp",
  "./token/17.webp",
  "./token/18.webp",
  "./token/19.webp",
  "./token/2.webp",
  "./token/20.webp",
  "./token/21.webp",
  "./token/3.webp",
  "./token/4.webp",
  "./token/5.webp",
  "./token/6.webp",
  "./token/7.webp",
  "./token/8.webp",
  "./token/9.webp",
  "./token/boat.webp",
  "./token/carpeado.webp",
  "./token/forest.webp",
  "./token/mountain.webp",
  "./token/tavern.webp",
  "./token/water.webp",
  "./token/wildhunt.webp"
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('pwa-monstro-') && key !== CACHE).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || !url.href.startsWith(self.registration.scope)) return;

  // The shell is versioned with the rest of the cached assets so offline and
  // online sessions cannot accidentally mix incompatible JS/CSS versions.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (request.mode === 'navigate' && (url.href.split(/[?#]/)[0] === self.registration.scope || url.href.split(/[?#]/)[0] === new URL('index.html', self.registration.scope).href)) {
      return (await cache.match('./index.html')) || fetch(request);
    }
    return (await cache.match(request, { ignoreSearch: true })) || fetch(request);
  })());
});
