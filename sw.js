// Service worker: houdt Autofit offline bruikbaar. Verhoog VERSIE na elke wijziging.
const VERSIE = "autofit-v16";
const BESTANDEN = ["./", "index.html", "style.css", "app.js", "manifest.webmanifest", "icon-180.png", "icon-192.png", "icon-512.png", "standaard.json"];

self.addEventListener("install", (e) => {
  // cache: "reload" → altijd vers van de server, nooit uit de browsercache
  // Daarna de standaardfoto's uit standaard.json, zodat ze ook offline werken.
  const vers = (u) => new Request(u, { cache: "reload" });
  e.waitUntil(caches.open(VERSIE).then(async (c) => {
    await c.addAll(BESTANDEN.map(vers));
    const { fotos } = await (await c.match("standaard.json")).json();
    await c.addAll(Object.keys(fotos).map((id) => vers(`fotos/${id}.jpg`)));
  }));
  self.skipWaiting();
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSIE).map((k) => caches.delete(k)))));
  self.clients.claim();
});
// Eerst uit de cache (snel en offline), op de achtergrond verversen.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    caches.open(VERSIE).then(async (c) => {
      const bewaard = await c.match(e.request, { ignoreSearch: true });
      if (bewaard && new URL(e.request.url).pathname.includes("/fotos/")) return bewaard; // foto's veranderen alleen met een nieuwe VERSIE
      const netwerk = fetch(e.request, { cache: "no-cache" })
        .then((r) => { if (r.ok) c.put(e.request, r.clone()); return r; })
        .catch(() => bewaard);
      return bewaard || netwerk;
    })
  );
});
