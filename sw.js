/* Zahra planner service worker: app-shell caching.
   App HTML, styles, manifest, and version metadata are always network-first so auto-update keeps
   working; everything else is cache-first (audio, icons) and cached on demand. */
const CACHE = "zahra-planner-v1";
const NETWORK_FIRST = ["index.html", "version.txt", "manifest.json", "planner.css"];

self.addEventListener("install", (e) => { self.skipWaiting(); });

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const name = url.pathname.split("/").pop();
  if (e.request.method !== "GET") return;
  if (NETWORK_FIRST.includes(name) || name === "") {
    e.respondWith(
      fetch(e.request, { cache: "no-store" })
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(e.request, copy));
          }
          return res;
        })
        .catch(() => caches.match(e.request))
    );
    return;
  }
  e.respondWith(
    caches.match(e.request).then((hit) => {
      if (hit) return hit;
      return fetch(e.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(e.request, copy));
        }
        return res;
      });
    })
  );
});
