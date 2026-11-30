// 電波がなくても開けるようにする仕組み
// 電波があるときは最新のファイルを取りに行き、取れないときは iPhone の中にしまったものを使う
const CACHE = "flow-memo-v7";
const FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    // 同じアドレス（github.io）に置いたほかのアプリ（釣果手帳など）の分は消さない
    return Promise.all(keys.filter(function (k) { return k.startsWith("flow-memo-") && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (event) {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).then(function (res) {
      const copy = res.clone();
      caches.open(CACHE).then(function (cache) { cache.put(event.request, copy); });
      return res;
    }).catch(function () {
      return caches.match(event.request).then(function (hit) { return hit || caches.match("index.html"); });
    })
  );
});
