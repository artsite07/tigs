// Service worker Tigs. Halaman & data TIDAK disimpan (pesanan harus selalu terbaru, dan berisi data akun).
// Yang disimpan hanya berkas statis, plus halaman "tidak ada koneksi".
const VERSI = "tigs-v1";
const AWAL = ["/offline.html", "/ikon/icon-192.png"];
const MAKS = 120;

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSI).then((c) => c.addAll(AWAL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((k) => Promise.all(k.filter((x) => x !== VERSI).map((x) => caches.delete(x))))
      .then(() => self.clients.claim()),
  );
});

async function simpanan(request) {
  const cache = await caches.open(VERSI);
  const ada = await cache.match(request);
  if (ada) return ada;
  const res = await fetch(request);
  if (res.ok) {
    await cache.put(request, res.clone());
    const kunci = await cache.keys();
    // buang yang paling lama, tapi jangan berkas awal
    const lama = kunci.filter((k) => !AWAL.includes(new URL(k.url).pathname));
    await Promise.all(lama.slice(0, Math.max(0, kunci.length - MAKS)).map((k) => cache.delete(k)));
  }
  return res;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    e.respondWith(fetch(request).catch(() => caches.match("/offline.html")));
  } else if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/ikon/")) {
    e.respondWith(simpanan(request));
  }
});
