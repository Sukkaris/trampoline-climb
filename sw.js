// ==== Service Worker：全ファイルをキャッシュしてオフラインで起動できるようにする ====
// キャッシュ名は js/version.js の VERSION から作る（ゲーム内表示と必ず揃う）
importScripts('js/version.js');
const CACHE = `trampoline-climb-${VERSION}`;

// キャッシュするファイル。ファイルを増やしたらここにも足す
const FILES = [
  './',
  'index.html',
  'css/style.css',
  'js/version.js',
  'js/config.js',
  'js/characters.js',
  'js/storage.js',
  'js/audio.js',
  'js/sprites.js',
  'js/render.js',
  'js/physics.js',
  'js/input.js',
  'js/screens.js',
  'fonts/DotGothic16-subset.woff2',
  'manifest.webmanifest',
  'icons/icon-180.png',
  'icons/icon-192.png',
  'icons/icon-512.png',
];

self.addEventListener('install', e => {
  // 古いHTTPキャッシュを掴まないよう、取り込み時は必ずサーバーから取る
  e.waitUntil(
    caches.open(CACHE)
      .then(c => c.addAll(FILES.map(f => new Request(f, {cache: 'reload'}))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  // 版が変わったら古いキャッシュを消す
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('trampoline-climb-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  // 版番号だけは、つながっていれば常に最新を取る。
  // ページはこの版番号で sw.js?v=… を登録するので、版が上がると新しい Service Worker に入れ替わる
  if (url.pathname.endsWith('/js/version.js')){
    // 電波が弱いときに起動を待たせないよう、2秒で諦めてキャッシュを使う
    const cached = () => caches.match(req, {ignoreSearch: true});
    const timeout = new Promise(res => setTimeout(() => res(cached()), 2000));
    e.respondWith(Promise.race([fetch(req, {cache: 'no-store'}).catch(cached), timeout]));
    return;
  }
  // それ以外は、キャッシュにあればそれを返す（オフラインでも動く）。無ければネットから取る
  e.respondWith(
    caches.open(CACHE).then(c =>
      c.match(req, {ignoreSearch: true}).then(hit => hit ||
        fetch(req).catch(() => req.mode === 'navigate' ? c.match('index.html') : Response.error()))
    )
  );
});
