/* Kin offline service worker.
 * - Install: precaches every file of the build (list injected by scripts/precache.mjs),
 *   so the whole app works offline after the first visit.
 * - Navigations: network first, falling back to the cached page, then the cached app shell.
 * - Static assets (_next/static, fonts, icons): cache first (they are content-hashed).
 * Firebase / Google API calls are never cached.
 */
const VERSION = "kin-dev";
const PRECACHE = [];
const SHELL = ["/", "/app/", "/manifest.webmanifest", "/icons/icon-192.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then(async (c) => {
        await c.addAll(SHELL).catch(() => {});
        // one by one so a single failure doesn't abort the rest
        await Promise.all(PRECACHE.map((u) => c.add(u).catch(() => {})));
      })
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((c) => c.put(req, copy));
          return res;
        })
        .catch(
          async () =>
            (await caches.match(req, { ignoreSearch: true })) ||
            (url.pathname.startsWith("/app") ? await caches.match("/app/") : null) ||
            (await caches.match("/")),
        ),
    );
    return;
  }

  const isStatic =
    url.pathname.startsWith("/_next/static/") ||
    /\.(woff2?|png|svg|jpg|webp|css|js|txt)$/.test(url.pathname);
  if (isStatic) {
    event.respondWith(
      caches.match(req, { ignoreSearch: url.pathname.endsWith(".txt") }).then(
        (hit) =>
          hit ||
          fetch(req).then((res) => {
            if (res.ok) {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put(req, copy));
            }
            return res;
          }),
      ),
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow("/app/"));
});
