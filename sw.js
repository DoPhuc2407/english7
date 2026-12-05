/* Service Worker – English Learning Studio 7 (Cả năm v3: Online + Offline Hybrid) */
const CORE_CACHE = 'els7-core-v3';
const MODULE_CACHE = 'els7-modules-v3';

const CORE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './he_thong/student.html',
  './he_thong/teacher.html',
  './he_thong/GIAO_DIEN_CHUNG.css',
  './he_thong/GIAO_DIEN_CHUNG.js',
  './he_thong/course-app.js',
  './he_thong/parts.js',
  './he_thong/loader.js',
  './he_thong/nang_cap_canam.css',
  './he_thong/nang_cap_canam.js',
  './he_thong/teacher-auth.js',
  './he_thong/export.js',
  './he_thong/jszip.min.js',
  './he_thong/PHAM_VI_VA_NGUON.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CORE_CACHE)
      .then((cache) => cache.addAll(CORE_ASSETS).catch(() => {}))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  const valid = new Set([CORE_CACHE, MODULE_CACHE]);
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !valid.has(k)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  const isModule = /\/he_thong\/(?:modules|units)\//i.test(url.pathname);

  if (isModule) {
    // Cache-First cho các gói bài học lớn (modules & units): mở bài nào tự lưu bài đó
    event.respondWith(
      caches.open(MODULE_CACHE).then((cache) =>
        cache.match(req, { ignoreSearch: true }).then((cached) => {
          if (cached) return cached;
          return fetch(req).then((res) => {
            if (res && res.ok) cache.put(req, res.clone());
            return res;
          });
        })
      )
    );
    return;
  }

  // Network-First + Cache Fallback cho giao diện lõi (giữ hỗ trợ query ?sheet=...)
  event.respondWith(
    fetch(req)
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
