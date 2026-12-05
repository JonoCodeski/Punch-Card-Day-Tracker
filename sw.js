/* Offline shell. When files change, bump CACHE here and the ?v= on styles.css and
   app.js in index.html (and below) together, so a page never loads with stale code. */
var CACHE = 'punchcard-v8';
var ASSETS = ['./', 'index.html', 'styles.css?v=8', 'app.js?v=8', 'manifest.webmanifest', 'icons/icon.svg'];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { return k === CACHE ? null : caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Serve from cache immediately, refresh the copy in the background. */
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;

  e.respondWith(
    caches.match(e.request).then(function (hit) {
      /* no-cache: revalidate with the server rather than trusting the browser's
         HTTP cache, which could otherwise hand back an old copy to re-cache */
      var live = fetch(e.request, { cache: 'no-cache' }).then(function (res) {
        if (res && res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(e.request, copy); });
        }
        return res;
      }).catch(function () {
        return hit || caches.match('index.html');
      });
      return hit || live;
    })
  );
});
