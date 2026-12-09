'use strict';

var CACHE = 'web-2026-12-09-0720';

var CORE = [
  './',
  'index.html',
  'manifest.json',
  'version.json',
  'flutter_bootstrap.js',
  'flutter.js',
  'main.dart.js',
  'canvaskit/canvaskit.js',
  'canvaskit/canvaskit.wasm',
  'assets/AssetManifest.bin',
  'assets/AssetManifest.bin.json',
  'assets/FontManifest.json',
  'assets/fonts/MaterialIcons-Regular.otf',
  'assets/fonts/fallback/Roboto-Regular.ttf',
  'assets/packages/cupertino_icons/assets/CupertinoIcons.ttf',
  'assets/shaders/ink_sparkle.frag',
  'assets/shaders/stretch_effect.frag',
  'assets/packages/material_ui/shaders/ink_sparkle.frag',
  'icons/Icon-192.png',
  'icons/Icon-512.png',
  'icons/Icon-maskable-192.png',
  'icons/Icon-maskable-512.png',
  'icons/apple-touch-icon-180.png',
  'icons/favicon-32.png'
];

self.addEventListener('install', function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      return Promise.all(
        CORE.map(function (url) {
          return cache.add(new Request(url, { cache: 'reload' })).catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    }).then(function () {
      return self.clients.matchAll({ type: 'window' });
    }).then(function (list) {
      list.forEach(function (client) {
        if (client.navigate) { client.navigate(client.url).catch(function () {}); }
      });
    })
  );
});

self.addEventListener('message', function (event) {
  if (event.data === 'take-over') { self.skipWaiting(); }
});

function isSameOrigin(url) {
  return url.origin === self.location.origin;
}

self.addEventListener('fetch', function (event) {
  var req = event.request;
  if (req.method !== 'GET') {
    return;
  }
  var url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }
  if (!isSameOrigin(url)) {
    return;
  }
  if (req.mode === 'navigate') {
    event.respondWith(
      new Promise(function (resolve) {
        var settled = false;
        var timer = setTimeout(function () {
          if (settled) { return; }
          settled = true;
          caches.match('index.html').then(function (hit) {
            resolve(hit || fetch(req));
          }).catch(function () { resolve(fetch(req)); });
        }, 3500);
        fetch(req).then(function (res) {
          if (res && res.status === 200) {
            var copy = res.clone();
            caches.open(CACHE).then(function (cache) { cache.put('index.html', copy); });
          }
          if (settled) { return; }
          settled = true;
          clearTimeout(timer);
          resolve(res);
        }).catch(function () {
          if (settled) { return; }
          settled = true;
          clearTimeout(timer);
          caches.match('index.html').then(function (hit) {
            resolve(hit || caches.match('./'));
          });
        });
      })
    );
    return;
  }
  var path = url.pathname;
  var fresh = /(main\.dart\.js|flutter_bootstrap\.js|flutter\.js|index\.html|version-web\.json)$/.test(path);
  if (fresh) {
    event.respondWith(
      fetch(new Request(req.url, { cache: 'no-cache' })).then(function (res) {
        if (res && res.status === 200) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      }).catch(function () {
        return caches.match(req);
      })
    );
    return;
  }
  event.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) {
        return hit;
      }
      return fetch(req).then(function (res) {
        if (res && (res.status === 200 || res.type === 'opaque')) {
          var copy = res.clone();
          caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
        }
        return res;
      });
    })
  );
});
