// Service worker – przechowuje powłokę aplikacji do pracy offline.
// Sama aplikacja (pobrana po rejestracji) jest w IndexedDB, nie tutaj.
const CACHE = "pt-test-shell-1";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon.svg", "./icon-180.png", "./icon-192.png", "./icon-512.png"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener("fetch", e => {
  const u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin) return; // serwer rejestracji – zawsze sieć
  // Najpierw sieć (świeża powłoka), bez sieci – kopia z pamięci.
  const net = Promise.race([fetch(e.request), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 3000))]);
  e.respondWith(
    net.then(r => {
      if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
      return r;
    }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match("./index.html")))
  );
});
