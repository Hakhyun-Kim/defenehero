/* 서비스 워커 — 홈 화면에서 켠 게임이 지하철·비행기에서도 열리게 한다.
 *
 * 전략: 우리 파일은 "네트워크 먼저, 안 되면 저장본". 게임은 dist/game.js 하나를 자주
 * 고쳐 올리는데, 저장본을 먼저 내주면(cache-first) 아이가 배포 뒤에도 한참 옛 판을
 * 하고, index.html 은 새것·game.js 는 옛것인 어긋난 조합이 나올 수 있다.
 * 네트워크가 느리면 NET_TIMEOUT_MS 뒤에 저장본으로 물러선다 — 그것도 없으면 계속 기다린다.
 *
 * 글꼴(Google Fonts)은 주소가 바뀌지 않는 정적 파일이라 저장본 먼저.
 * 그 밖의 다른 출처(데이터 분석 전송 등)는 아예 건드리지 않는다 — 오프라인일 때
 * 실패하는 게 맞고, 응답을 저장할 이유도 없다.
 *
 * 저장소 이름에 버전을 붙여 두면 구조를 바꿀 때 옛 저장본을 통째로 치울 수 있다.
 * 게임을 고칠 때마다 올릴 필요는 없다 (네트워크 먼저라 저장본이 저절로 새것으로 바뀐다). */
const CACHE = 'defenehero-v1';
const FONT_CACHE = 'defenehero-fonts-v1';
const NET_TIMEOUT_MS = 4000;

const SHELL = [
  './',
  'index.html',
  'css/style.css',
  'dist/game.js',
  'manifest.webmanifest',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'icons/maskable-512.png',
  'icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    /* 하나라도 실패하면 addAll 전체가 실패한다 — 그러면 설치를 미루고 다음 방문에 다시 한다.
     * cache: 'reload' 로 HTTP 캐시를 거치지 않아야 옛 파일이 저장본에 박히지 않는다. */
    await cache.addAll(SHELL.map((u) => new Request(u, { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keep = new Set([CACHE, FONT_CACHE]);
    for (const key of await caches.keys()) if (!keep.has(key)) await caches.delete(key);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req, req.mode === 'navigate'));
  } else if (url.hostname === 'fonts.gstatic.com' || url.hostname === 'fonts.googleapis.com') {
    event.respondWith(fontCacheFirst(req));
  }
});

async function networkFirst(req, isPage) {
  const cache = await caches.open(CACHE);
  /* ?lang=en · ?mute 같은 주소 꼬리는 같은 화면이다 — 저장본을 찾을 때는 꼬리를 떼고 본다 */
  const cached = () => cache.match(req, { ignoreSearch: true })
    .then((r) => r || (isPage ? cache.match('./') : undefined));

  const net = fetch(req).then((res) => {
    if (res.ok && res.type === 'basic') {
      /* 꼬리 없는 주소로 저장해서 저장본이 ?demo= 같은 변형으로 불어나지 않게 한다 */
      const key = new URL(req.url); key.search = '';
      cache.put(isPage ? './' : key.href, res.clone());
    }
    return res;
  });

  const timeout = new Promise((resolve) => setTimeout(resolve, NET_TIMEOUT_MS, null));
  try {
    const first = await Promise.race([net, timeout]);
    if (first) return first;
    const saved = await cached();
    return saved || await net;          // 느리지만 저장본도 없다 — 끝까지 기다린다
  } catch {
    const saved = await cached();
    if (saved) return saved;
    throw new Error('offline and not cached');
  }
}

async function fontCacheFirst(req) {
  const cache = await caches.open(FONT_CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  /* 글꼴 파일은 cross-origin 이라 opaque 로 올 수 있다 — 그래도 그대로 쓸 수 있으니 저장한다 */
  if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
  return res;
}
