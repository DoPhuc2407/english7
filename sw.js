/* Service Worker – English Learning Studio 7 (Cả năm v16.0: Online + Offline Hybrid) */
const CORE_CACHE = 'els7-core-v22-vocab';
const MODULE_CACHE = 'els7-modules-v4-hub';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  './he_thong/student.html',
  './he_thong/teacher.html',
  './he_thong/GIAO_DIEN_CHUNG.css',
  './he_thong/GIAO_DIEN_CHUNG.js',
  './he_thong/course-app.js',
  './he_thong/parts.js',
  './he_thong/loader.js',
  './he_thong/classroom.js',
  './he_thong/classroom.css',
  './he_thong/nang_cap_canam.css',
  './he_thong/nang_cap_canam.js',
  './he_thong/teacher-auth.js',
  './he_thong/vocab16.js',
  './he_thong/vocab16.css',
  './he_thong/export.js',
  './he_thong/jszip.min.js',
  './he_thong/PHAM_VI_VA_NGUON.json',
  './he_thong/learning-hub.css',
  './he_thong/learning-hub.js',
  './he_thong/learning-hub-data.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS.map(path => new Request(path, {cache: "reload"}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const valid = new Set([CORE_CACHE, MODULE_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => /^els7-core-/.test(k) && !valid.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isModule = /\/he_thong\/(?:modules|units)\//i.test(url.pathname);

  if (isModule && url.searchParams.has('els_refresh')) {
    const canonical = new URL(url.href); canonical.searchParams.delete('els_refresh');
    event.respondWith(fetch(req, {cache:'reload'}).then(async res => {
      if(res.ok) { const c=await caches.open(MODULE_CACHE); await c.put(canonical.href,res.clone()); }
      return res;
    }));
    return;
  }
  if (isModule) {
    // Cache-First cho các gói bài học lớn (modules & units): mở bài nào tự lưu bài đó
    event.respondWith(
      caches.open(MODULE_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone()).catch(() => {});
            return res;
          });
        })
      )
    );
    return;
  }

  // Network-First + Cache Fallback cho giao diện lõi (giữ hỗ trợ query ?sheet=...)
  event.respondWith(
    fetch(req, {cache: "no-cache"})
      .then((res) => {
        if (res && res.ok) {
          const clone = res.clone();
          caches.open(CORE_CACHE).then((cache) => cache.put(req, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() =>
        caches.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          if (req.mode === 'navigate') {
            return caches.match('./index.html', { ignoreSearch: true });
          }
          return new Response('Ngoại tuyến – chưa có dữ liệu đệm cho tệp này.', {
            status: 503,
            headers: { 'Content-Type': 'text/plain;charset=utf-8' }
          });
        })
      )
  );
});
