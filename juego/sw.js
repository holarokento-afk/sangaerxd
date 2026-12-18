/* Guarda el juego en el móvil para poder jugar sin conexión.
   Si cambias algún archivo, sube el número de VERSION. */
const VERSION = "fuga-helada-v14";
const ARCHIVOS = ["./", "index.html", "config.js", "graficos.js", "audio.js", "juego.js", "manifest.webmanifest", "icono-192.png", "icono-512.png", "privacidad.html", "logo.png", "ranking.js"];
self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ARCHIVOS))); self.skipWaiting(); });
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then((r) => {
      if (r.ok && new URL(e.request.url).origin === location.origin) { const copia = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copia)); }
      return r;
    }).catch(() => caches.match(e.request))
  );
});
