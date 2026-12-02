// 電波が弱くても、なくても、すぐ開くためのしくみ
// 端末の中にしまったファイルをすぐ使い、新しいファイルは裏で取りに行く（次に開いたときから使う）
// ファイルを足したら FILES に書き足し、CACHE の番号を上げる（「flow-memo-v番号」の形は変えない）
const CACHE = "flow-memo-v8";
const FILES = ["./", "index.html", "manifest.webmanifest", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) {
    return cache.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
  }));
  self.skipWaiting();
});

self.addEventListener("activate", function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    // 消すのは、このアプリの古い分だけ（同じアドレス（github.io）に置いた釣果手帳などの分は消さない）
    return Promise.all(keys.filter(function (k) { return k.startsWith("flow-memo-") && k !== CACHE; })
      .map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

async function update(request) {
  // 画面を開くときの request はそのまま設定を変えられないので、アドレスだけを使う
  const res = await fetch(request.url, { cache: "no-cache" });
  // エラー画面は保存しない
  if (res.ok) await (await caches.open(CACHE)).put(request.url, res.clone());
  return res;
}

self.addEventListener("fetch", function (event) {
  const request = event.request;
  if (request.method !== "GET") return;
  // 外部のデータはここでは保存しない
  if (new URL(request.url).origin !== self.location.origin) return;

  const fresh = update(request);
  event.waitUntil(fresh.catch(function () {}));
  event.respondWith(caches.open(CACHE).then(async function (cache) {
    const hit = await cache.match(request.url);
    if (hit) return hit;
    try {
      return await fresh;
    } catch (err) {
      const page = request.mode === "navigate" && await cache.match("index.html");
      if (page) return page;
      throw err;
    }
  }));
});
