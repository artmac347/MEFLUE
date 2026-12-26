// MEFLUE service worker: network-first, so updates show right away,
// with cache fallback so the app still opens offline.
const CACHE = "meflue-v20";
const FILES = [
  "./",
  "./index.html",
  "./style.css",
  "./script.js",
  "./features.js",
  "./social.js",
  "./applock.js",
  "./settings.js",
  "./nav.js",
  "./look.js",
  "./video.js",
  "./reels.js",
  "./profile.js",
  "./safety.js",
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
  // never cache Firebase/Firestore network traffic, only our files and the SDK scripts
  if (url.origin !== location.origin && !url.hostname.endsWith("gstatic.com")) return;
  event.respondWith(
    fetch(url.origin === location.origin ? new Request(event.request, { cache: "no-store" }) : event.request)
      .then(response => {
        const copy = response.clone();
        caches.open(CACHE).then(cache => cache.put(event.request, copy));
        return response;
      })
      .catch(() => caches.match(event.request))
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