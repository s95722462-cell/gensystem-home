// 인터넷 없이도 열리게 한다. 화면 파일은 새 것 먼저, 그림·소리는 한 번 받으면 다시 받지 않는다(바꾸면 ART 번호를 올릴 것).
const C = 'kini-1', ART = 'kini-art-1';
const FILES = ['./', 'style.css', 'clips.js', 'app.js', 'manifest.json', 'icon-180.png'];
const ARTS = ["art/belly.bin", "art/crouch.bin", "art/knead.bin", "art/land.bin", "art/leap.bin", "art/lie.bin", "art/run.bin", "art/sit.bin", "art/v1.bin", "art/v2.bin", "art/v3.bin", "art/v4.bin", "art/v5.bin", "art/v6.bin", "art/v7.bin", "art/v8.bin", "art/vb.bin", "art/vc.bin", "art/walk.bin", "art/midle.bin", "art/mrun.bin", "snd/cat_1.mp3", "snd/cat_2.mp3", "snd/cat_3.mp3", "snd/cat_4.mp3", "snd/cat_5.mp3", "snd/cat_6.mp3", "snd/cat_7.mp3", "snd/cat_8.mp3", "snd/cat_beg.mp3", "snd/cat_chatter.mp3", "snd/cat_purr.mp3", "snd/cat_purr_2.mp3", "snd/cat_purr_3.mp3"];
self.addEventListener('install', (e) => e.waitUntil(Promise.all([caches.open(C).then((c) => c.addAll(FILES)), caches.open(ART).then((c) => c.addAll(ARTS))]).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('kini-') && k !== C && k !== ART).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/\/(art|snd)\//.test(u.pathname)) return e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request)));
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(C).then((c) => c.put(e.request, copy))); } return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
