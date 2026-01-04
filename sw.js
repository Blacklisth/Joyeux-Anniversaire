// Simple service worker to cache site for offline after first visit
const CACHE_NAME = 'marie-bday-v1';
const ASSETS = [
  '/',
  '/index.html',
  '/style.css',
  '/script.js',
  '/manifest.json',
  // Add images/music you will use here for offline:
  // '/PHOTO_URL_1', '/PHOTO_URL_2', '/PHOTO_URL_3', '/MUSIC_URL'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ASSETS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys => Promise.all(keys.map(k => {
      if (k !== CACHE_NAME) return caches.delete(k);
    }))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  // Try cache-first for same-origin navigation and assets
  if (url.origin === location.origin) {
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(resp => {
          // cache navigations and GETs
          if (event.request.method === 'GET') {
            const respClone = resp.clone();
            caches.open(CACHE_NAME).then(cache => {
              cache.put(event.request, respClone).catch(()=>{});
            });
          }
          return resp;
        }).catch(()=> {
          // fallback to index.html for navigation
          return caches.match('/index.html');
        });
      })
    );
  }
});