/* crypto-lab Service Worker — 앱 셸 캐시 (업비트 공개 API 등 외부 요청은 캐시하지 않음)
   v3.1: BTC·ETH·XRP·SOL 4종목 동시 자동매매 스캔 · 기본 감도 ≥52% 적극 · 2청산/3정산 자동 버전 업그레이드
       화면/스크립트는 네트워크 우선(오프라인일 때만 캐시 폴백) → 기존 방문자도 배포 즉시 최신 화면 수신 */
const CACHE = 'crypto-lab-v3.1';
const SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './apple-touch-icon.png',
  './data/evolution_seed.json',
  './data/candles_seed.json',
  './data/candles_seed_5m.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(SHELL)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // 업비트 공개 API 등 외부 요청은 서비스워커가 가로채지 않음 (항상 네트워크 실시간)
  if (url.origin !== self.location.origin) return;
  const isPage = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html');
  if (isPage) {
    // 문서(HTML)는 네트워크 우선 → 실패 시 캐시 폴백
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match(req).then((hit) => hit || caches.match('./index.html')))
    );
    return;
  }
  event.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => caches.match('./index.html'));
    })
  );
});
