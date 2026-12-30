// Service worker for a static host (GitHub Pages can't set headers):
// 1. adds COOP / COEP to every response, so SharedArrayBuffer and WebAssembly threads work
//    (idea and header set from tinyasr's web/sw.js, Apache-2.0);
// 2. keeps the speech model and the engine (models/, wasm/) on the device after the first download,
//    so later visits start at once and work offline. Bump VERSION when those files change.
const VERSION = "goftar-v1";
const KEEP = /\/(models|wasm)\/[^/]+$/;

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", ev => ev.waitUntil((async () => {
  for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k);
  await self.clients.claim();
})()));

function isolate(res) {
  if (res.status === 0) return res;  // opaque: as it is
  const h = new Headers(res.headers);
  h.set("Cross-Origin-Opener-Policy", "same-origin");
  h.set("Cross-Origin-Embedder-Policy", "require-corp");
  h.set("Cross-Origin-Resource-Policy", "cross-origin");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: h });
}

self.addEventListener("fetch", ev => {
  const r = ev.request;
  if (r.cache === "only-if-cached" && r.mode !== "same-origin") return;
  const url = new URL(r.url);
  if (r.method === "GET" && url.origin === location.origin && KEEP.test(url.pathname)) {
    ev.respondWith((async () => {
      const cache = await caches.open(VERSION);
      let res = await cache.match(r);
      if (!res) {
        res = await fetch(r);
        // not awaited: the page reads the download as it arrives (its progress bar), the copy fills the cache meanwhile
        if (res.ok) ev.waitUntil(cache.put(r, res.clone()).catch(() => {}));
      }
      return isolate(res);
    })());
    return;
  }
  ev.respondWith(fetch(r).then(isolate));
});
