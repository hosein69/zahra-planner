/* The planner shell is ready offline as soon as the worker finishes installing. */
const CACHE = "zahra-planner-v1";
const scope = self.registration.scope;
const startPage = new URL("index.html", scope).href;
const shell = [
  "index.html", "planner.css", "manifest.json", "version.txt",
  "icon-192.png", "icon-512.png", "fetus-data.js", "three.min.js",
  "three.module.min.js", "loaders/GLTFLoader.js", "utils/BufferGeometryUtils.js", "zahra-face.jpg"
];

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(shell.map(path => new Request(new URL(path, scope), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || !url.href.startsWith(scope) || request.headers.has("range")) return;
  const path = url.pathname.slice(new URL(scope).pathname.length);
  const entry = path === "" || path === "index.html";
  const fresh = entry || ["planner.css", "version.txt", "manifest.json"].includes(path);
  const key = entry ? startPage : fresh ? new URL(path, scope).href : request;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (!fresh) {
      const hit = await cache.match(key);
      if (hit) return hit;
    }
    try {
      const response = await fetch(request, fresh ? { cache: "no-store" } : {});
      if (response.ok && response.status === 200) {
        try { await cache.put(key, response.clone()); } catch (_) { /* Storage may be full. */ }
      }
      if (response.status >= 500) return await cache.match(key) || response;
      return response;
    } catch (error) {
      const hit = await cache.match(key, {ignoreSearch: !fresh});
      if (hit) return hit;
      throw error;
    }
  })());
});
