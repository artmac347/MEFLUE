// MEFLUE service worker: network-first, so updates show right away,
// with cache fallback so the app still opens offline.
const CACHE = "meflue-v22";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./features.js",
  "./social.js",
  "./applock.js",
  "./settings.js",
  "./admin.js",
  "./nav.js",
  "./look.js",
  "./video.js",
  "./reels.js",
  "./profile.js",
  "./safety.js",
  "./net.js",
  "./privacy.html",
  "./terms.html",
  "./cloud.js",
  "./firebase-config.js",
  "./manifest.json",
  "./assets/v1.png",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./assets/icon-maskable-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE).then(cache => cache.addAll(FILES))
  );
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  const same = url.origin === location.origin;
  // never cache Firebase/Firestore network traffic, only our files and the Firebase SDK scripts
  if (!same && !url.hostname.endsWith("gstatic.com")) return;

  // Firebase SDK files are versioned (immutable): cache first, so a weak signal never delays startup.
  if (!same) {
    event.respondWith(
      caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
        return response;
      }))
    );
    return;
  }

  // Our own files: network first (updates show right away) but give up after 3 s and use the cache,
  // so lag or weak signal does not leave a blank or login screen waiting.
  const net = fetch(new Request(event.request, { cache: "no-store" })).then(response => {
    const copy = response.clone();
    caches.open(CACHE).then(cache => cache.put(event.request, copy));
    return response;
  });
  const timeout = new Promise(res => setTimeout(() => res(null), 3000));
  event.respondWith(
    caches.match(event.request).then(hit =>
      hit ? Promise.race([net.catch(() => null), timeout]).then(r => r || hit) : net
    ).catch(() => caches.match(event.request))
  );
});

// pag-tap sa notification: buksan o ibalik sa harap ang app
self.addEventListener("notificationclick", event => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(list => {
      for (const c of list) { if ("focus" in c) return c.focus(); }
      return self.clients.openWindow("./");
    })
  );
});