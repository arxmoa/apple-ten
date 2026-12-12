(() => {
  'use strict';

  const CACHE_VERSION = 'apple-ten-pwa-v4.2';
  const NETWORK_TIMEOUT_MS = 2800;
  const STATIC_ASSETS = [
    './',
    './index.html',
    './styles.css',
    './app.js',
    './engine.js',
    './rival.js',
    './fx.js',
    './audio.js',
    './poster.js',
    './pwa.js',
    './icon.svg',
    './manifest.webmanifest',
  ];

  self.addEventListener('install', (event) => {
    event.waitUntil(
      caches.open(CACHE_VERSION).then((cache) => cache.addAll(STATIC_ASSETS))
    );
  });

  self.addEventListener('activate', (event) => {
    event.waitUntil(
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key !== CACHE_VERSION)
              .map((key) => caches.delete(key))
          )
        )
        .then(() => self.clients.claim())
    );
  });

  self.addEventListener('message', (event) => {
    if (event.data && event.data.type === 'SKIP_WAITING') {
      self.skipWaiting();
    }
  });

  function isSameOriginAsset(requestUrl) {
    return requestUrl.origin === self.location.origin;
  }

  function isCoreShellRequest(request, url) {
    if (request.mode === 'navigate') return true;
    const pathname = url.pathname;
    return (
      pathname.endsWith('/') ||
      pathname.endsWith('/index.html') ||
      pathname.endsWith('/styles.css') ||
      pathname.endsWith('/app.js') ||
      pathname.endsWith('/engine.js') ||
      pathname.endsWith('/rival.js') ||
      pathname.endsWith('/fx.js') ||
      pathname.endsWith('/audio.js') ||
      pathname.endsWith('/poster.js') ||
      pathname.endsWith('/pwa.js') ||
      pathname.endsWith('/manifest.webmanifest')
    );
  }

  function fetchWithTimeout(request, timeoutMs = NETWORK_TIMEOUT_MS) {
    if (typeof AbortController === 'undefined') {
      return fetch(request);
    }
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    return fetch(request, { signal: controller.signal }).finally(() => {
      clearTimeout(timer);
    });
  }

  self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    if (!isSameOriginAsset(url)) return;

    // Normalize navigate requests to ./index.html so ?seed=...&ghost=... URLs never bloat cache storage
    if (request.mode === 'navigate') {
      event.respondWith(
        fetchWithTimeout(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put('./index.html', copy)).catch(() => {});
            }
            return response;
          })
          .catch(() =>
            caches.match('./index.html').then((cached) => cached || caches.match('./'))
          )
      );
      return;
    }

    // Network-first with 2.8s timeout fallback for core JS/CSS/manifest files
    if (isCoreShellRequest(request, url)) {
      event.respondWith(
        fetchWithTimeout(request)
          .then((response) => {
            if (response && response.status === 200 && response.type === 'basic') {
              const copy = response.clone();
              caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
            }
            return response;
          })
          .catch(() =>
            caches.match(request, { ignoreSearch: true }).then((cached) => cached || caches.match('./index.html'))
          )
      );
      return;
    }

    // Cache-first for static visual/media assets with network fallback
    event.respondWith(
      caches.match(request, { ignoreSearch: true }).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_VERSION).then((cache) => cache.put(request, copy)).catch(() => {});
          }
          return response;
        });
      })
    );
  });
})();
