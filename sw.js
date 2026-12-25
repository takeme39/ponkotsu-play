const CACHE = "ponkotsu-66ffd6939dad", FILES = ["./","fonts/OFL.txt","fonts/fonts.css","icons/180.png","icons/192.png","icons/512.png","js/audio/notes.js","js/audio/sfx.js","js/audio/synth.js","js/core/game.js","js/core/race.js","js/core/rng.js","js/core/work.js","js/data/parts.js","js/data/people.js","js/data/sprites.js","js/data/version.js","js/main.js","js/render/pixels.js","js/render/view.js","js/save/codec.js","js/save/migrate.js","js/save/store.js","js/ui/flows.js","js/ui/kit.js","js/ui/news.js","js/ui/race.js","js/ui/wrap.js","manifest.webmanifest","offline.css","offline.js","style.css"];
// 機内用。ゲームの全ファイルを端末に入れ、通信なしで開けるようにする。
// CACHE と FILES は tools/offline.mjs が先頭に書き足す。中身が変わると CACHE の名前も変わる
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))))); // 1つでも取れなければ入れ替えない
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(names => Promise.all(names.filter(n => n.startsWith('ponkotsu-') && n !== CACHE).map(n => caches.delete(n))))));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !e.request.url.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith(caches.open(CACHE).then(c => c.match(key, { ignoreSearch: true, ignoreVary: true })).then(r => r ?? fetch(e.request)));
});
