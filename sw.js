/**
 * J.A.R.V.I.S. Service Worker (sw.js // 자비스.alpha)
 * 역할: 앱 껍데기 오프라인 실행 (GitHub API는 common.js 로컬 캐시 담당)
 */
const CACHE_NAME = 'jarvis-alpha-v1';
const CORE_ASSETS = [
  './',
  './index.html',
  './common.js',
  './manifest.json',
  './icon.svg',
  './todo/',
  './todo/index.html',
  './memo/',
  './memo/index.html',
  './sandbox/',
  './sandbox/index.html',
  './secret/',
  './secret/index.html'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.allSettled(CORE_ASSETS.map((url) => cache.add(url))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // 외부 API(api.github.com 등)는 서비스 워커 캐시에서 제외
  if (url.origin !== self.location.origin) return;

  // 네트워크 우선 -> 오프라인/실패 시 캐시 반환 (쿼리스트링 ?t=... 무시 매칭)
  event.respondWith(
    fetch(req)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          const cleanUrl = url.origin + url.pathname;
          caches.open(CACHE_NAME).then((cache) => cache.put(cleanUrl, clone)).catch(() => {});
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }))
  );
});
