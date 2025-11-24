// sw.js: Service Worker con estrategia de caché para PWA instalable

const CACHE_NAME = "geoloc-pwa-v1";
const urlsToCache = [
  "./",
  "index.html",
  "app.js",
  "manifest.webmanifest",
  "sw.js",
  "icon-192.png",
  "icon-512.png"
];

// Event: Install
self.addEventListener("install", (event) => {
  console.log("SW: instalado");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("SW: cacheando archivos");
      return cache.addAll(urlsToCache);
    })
  );
  self.skipWaiting();
});

// Event: Activate
self.addEventListener("activate", (event) => {
  console.log("SW: activado");
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME) {
            console.log("SW: eliminando cache antiguo", cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  return self.clients.claim();
});

// Event: Fetch - Estrategia Network First con fallback a cache
self.addEventListener("fetch", (event) => {
  // No cachear peticiones no-GET
  if (event.request.method !== "GET") {
    return;
  }

  event.respondWith(
    caches.match(event.request).then((response) => {
      // Si existe en cache, devolverlo
      if (response) {
        return response;
      }

      // Si no, intentar traerlo de la red
      return fetch(event.request)
        .then((response) => {
          // Validar respuesta
          if (!response || response.status !== 200 || response.type !== "basic") {
            return response;
          }

          // Clonar la respuesta
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });

          return response;
        })
        .catch(() => {
          // Si falla la red, usar el cache
          return caches.match(event.request);
        });
    })
  );
});
