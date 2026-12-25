/* global config */
// The production build prepends the asset list and content-derived cache name.
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(config.cache)
      .then((cache) =>
        cache.addAll(
          config.paths.map((path) => new Request(path, { cache: "reload" })),
        ),
      ),
  );
});
// Wait for open editors to close before replacing the previous build, unless requested by the user.
self.addEventListener("message", (event) => {
  if (event.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith("betistudio-shell-") && key !== config.cache)
          await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!config.paths.includes(path)) return;
  event.respondWith(
    (async () => {
      const cached = await caches.match(path, { cacheName: config.cache });
      return cached ?? fetch(request);
    })(),
  );
});
