// 레트로 앰프 플레이어 웹판 (아이폰용, 한국어). 화면은 안드로이드 앱(D:\retrovu_app)과 같다.
// 듣는 길이 둘이다.
//   이어 듣기(way 2): 아이폰이 곡을 직접 튼다 → 화면을 꺼도 이어지게. 바늘은 곡을 넣을 때 미리 계산해 둔 값으로 움직인다.
//   막대 쓰기(way 1): 소리를 분석 장치로 거친다 → 볼륨·밸런스 막대를 쓸 수 있지만 화면을 끄면 멈출 수 있다.
'use strict';
const $ = (id) => document.getElementById(id);
const get = (k, d) => { try { return localStorage.getItem('rv-' + k) ?? d; } catch (e) { return d; } };
const put = (k, v) => { try { localStorage.setItem('rv-' + k, String(v)); } catch (e) { /* 저장 막힘 */ } };
const TITLE = '레트로 앰프 플레이어';
const fmt = (s) => { if (!isFinite(s) || s < 0) s = 0; s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const note = (t) => { $('note').textContent = t || ''; $('note').hidden = !t; };

let list = [];                 // { id, name } — 곡 내용은 보관함에서 필요할 때 꺼낸다
let curId = null, way = get('way', '2') === '1' ? 1 : 2, mode = clampInt(get('mode', 0), 0, 2), vol = clampNum(get('vol', 1), 0, 1), bal = clampNum(get('bal', 0), -1, 1);
let awake = get('awake', '0') === '1';
let levels = null, seeking = false, wantPlay = false;
function clampNum(v, a, b) { v = Number(v); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : b; }
function clampInt(v, a, b) { return Math.round(clampNum(v, a, b)); }
const A = { 1: $('a1'), 2: $('a2') }, au = () => A[way];
const idx = (id) => list.findIndex((t) => t.id === id);

// ── 보관함: 이 기기 안에만 (곡 내용 f, 바늘 값 v, 이름 m) ──
let dbP = null;
const db = () => dbP || (dbP = new Promise((ok, no) => {
  const q = indexedDB.open('retrovu', 1);
  q.onupgradeneeded = () => ['f', 'v', 'm'].forEach((s) => q.result.createObjectStore(s));
  q.onsuccess = () => { q.result.onversionchange = () => q.result.close(); ok(q.result); }; q.onerror = () => no(q.error);
}));
async function tx(stores, rw, fn) {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction(stores, rw ? 'readwrite' : 'readonly'); const r = fn(t); t.oncomplete = () => ok(r && r.result); t.onerror = t.onabort = () => no(t.error || new Error('저장 실패')); });
}
const read = (s, k) => tx([s], false, (t) => t.objectStore(s).get(k));

// 지금·앞·뒤 곡은 미리 꺼내 둔다 — 화면이 꺼진 동안 곡이 끝나도 바로 다음 곡을 틀 수 있게
const ready = new Map();       // id → url
async function load(id) {
  if (ready.has(id)) return ready.get(id);
  const f = await read('f', id); if (!f) throw new Error('곡 없음');
  if (!ready.has(id)) ready.set(id, URL.createObjectURL(new Blob([f.buf], { type: f.type })));
  return ready.get(id);
}
let bag = [], nextId = null;
function plan() {              // 다음 곡을 미리 정한다 (무순서는 한 바퀴 도는 동안 겹치지 않게)
  nextId = null; const i = idx(curId);
  if (list.length && curId !== null) {
    if (mode === 2 && list.length > 1) {
      bag = bag.filter((id) => id !== curId && idx(id) >= 0);
      if (!bag.length) bag = list.map((t) => t.id).filter((id) => id !== curId);
      nextId = bag[Math.floor(Math.random() * bag.length)];
    } else nextId = list[(i + 1) % list.length].id;
  }
  const keep = [curId, nextId, i >= 0 ? list[(i - 1 + list.length) % list.length].id : null];
  for (const [id, u] of ready) if (!keep.includes(id)) { URL.revokeObjectURL(u); ready.delete(id); }
  keep.filter((id) => id !== null).forEach((id) => load(id).catch(() => {}));
}

// ── 소리 길 (막대 쓰기) ──
let ac = null, an = null, gain = null, pan = null, buf = null;
function setup() {
  if (ac) return;
  ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
  an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.75; buf = new Uint8Array(an.frequencyBinCount);
  gain = ac.createGain(); gain.gain.value = vol;
  pan = ac.createStereoPanner(); pan.pan.value = bal;
  const c = ac.createDynamicsCompressor(); c.threshold.value = -3; c.knee.value = 6; c.ratio.value = 4; c.attack.value = 0.003; c.release.value = 0.25;
  ac.createMediaElementSource(A[1]).connect(an); an.connect(gain); gain.connect(pan); pan.connect(c); c.connect(ac.destination);
}
function play() {              // 누른 순간에 불러야 한다
  wantPlay = true;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 옛 아이폰 */ }
  if (way === 1) { setup(); if (ac.state !== 'running') ac.resume().catch(() => {}); }
  au().play().catch((e) => { if (e.name === 'NotAllowedError') { wantPlay = false; note('「재생」을 한 번 더 눌러 주세요.'); } });
}

let turn = 0;
function playTrack(id, from, hold) {
  if (idx(id) < 0) return;
  const my = ++turn; curId = id; put('last', id); levels = null; note('');
  $('now-playing').textContent = list[idx(id)].name;
  const go = (u) => {
    if (my !== turn) return;
    const a = au(); a.src = u;
    if (from) a.addEventListener('loadedmetadata', () => { if (my === turn) a.currentTime = from; }, { once: true });
    if (!hold) play();
    meta(); plan();
  };
  if (ready.has(id)) go(ready.get(id)); else load(id).then(go, () => { if (my === turn) fail(); });
  read('v', id).then((v) => { if (my === turn) levels = v && v.length ? v : null; }).catch(() => {});
  draw();
}
function toggle() {
  note('');
  if (!list.length) return $('file-input').click();
  if (curId === null) return playTrack(idx(Number(get('last'))) >= 0 ? Number(get('last')) : list[0].id);
  if (au().paused) play(); else { wantPlay = false; au().pause(); }
}
const next = () => { if (list.length) playTrack(nextId ?? list[0].id); };
function prev() {
  if (!list.length) return;
  if (au().currentTime > 3) { au().currentTime = 0; return; }
  playTrack(list[(idx(curId) - 1 + list.length) % list.length].id);
}
let bad = 0;
function fail() {              // 못 트는 곡은 건너뛰되, 전부 못 틀면 멈춘다
  $('protect-led').classList.add('active'); setTimeout(() => $('protect-led').classList.remove('active'), 1500);
  const t = list[idx(curId)]; note(`「${t ? t.name : ''}」을 틀 수 없습니다.`);
  if (++bad < list.length && wantPlay) { const my = turn; setTimeout(() => { if (my === turn) { const n = $('note').textContent; next(); note(n); } }, 400); } else wantPlay = false;
}
for (const w of [1, 2]) {
  const a = A[w], mine = (f) => (e) => { if (w === way) f(e); };
  a.onplay = a.onpause = mine(() => { if (ms) ms.playbackState = a.paused ? 'paused' : 'playing'; draw(); });
  a.onplaying = mine(() => { bad = 0; });
  a.onended = mine(() => { if (mode === 1 || list.length === 1) { a.currentTime = 0; play(); } else next(); });
  a.onerror = mine(() => { if (a.getAttribute('src') && curId !== null) fail(); });
  a.ontimeupdate = a.ondurationchange = mine(() => { if (!seeking) showTime(); });
}
function showTime() {
  const a = au(), d = a.duration; $('t-cur').textContent = fmt(a.currentTime); $('t-dur').textContent = fmt(d);
  $('seek').value = isFinite(d) && d > 0 ? Math.round(a.currentTime / d * 1000) : 0;
}
$('seek').oninput = () => { seeking = true; const d = au().duration; if (isFinite(d)) $('t-cur').textContent = fmt(d * $('seek').value / 1000); };
$('seek').onchange = () => { const d = au().duration; if (isFinite(d) && d > 0) au().currentTime = d * $('seek').value / 1000; seeking = false; };

// ── 잠금 화면 ──
const ms = navigator.mediaSession || null;
function meta() { if (ms && window.MediaMetadata) ms.metadata = new MediaMetadata({ title: list[idx(curId)].name, artist: TITLE, artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] }); }
if (ms) for (const [k, f] of [['play', () => toggleTo(true)], ['pause', () => toggleTo(false)], ['nexttrack', next], ['previoustrack', prev], ['seekto', (e) => { au().currentTime = e.seekTime; }]]) { try { ms.setActionHandler(k, f); } catch (e) { /* 지원 안 함 */ } }
function toggleTo(on) { if (on === au().paused) toggle(); }
// 전화 등으로 소리 장치가 멈췄다가 돌아왔을 때
document.addEventListener('visibilitychange', () => { if (!document.hidden && way === 1 && ac && !au().paused && ac.state !== 'running') ac.resume().catch(() => {}); });

// ── 곡 넣기 ──
$('add-files-btn').onclick = () => $('file-input').click();
$('file-input').onchange = async (e) => {
  const fs = Array.from(e.target.files || []); e.target.value = ''; if (!fs.length) return;
  let done = 0, why = '';
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  for (const f of fs) {
    note(`곡 넣는 중 ${done + 1}/${fs.length}`);
    try { await addSong(f); done++; } catch (x) { why = x && x.name === 'QuotaExceededError' ? '저장 공간이 모자랍니다.' : '파일을 읽지 못했습니다.'; if (x && x.name === 'QuotaExceededError') break; }
  }
  note(done === fs.length ? '' : `${fs.length}곡 가운데 ${done}곡을 넣었습니다. ${why}`);
  if (curId !== null) plan();
  work();
};
async function addSong(f) {
  const b = await f.arrayBuffer(), id = Math.max(Date.now(), ...list.map((t) => t.id + 1)), name = f.name.normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i, '');
  const m = { id, name };
  await tx(['f', 'm'], true, (t) => { t.objectStore('f').put({ buf: b, type: f.type }, id); t.objectStore('m').put(m, id); });
  list.push(m); drawList();
}
async function remove(id) {
  try { await tx(['f', 'v', 'm'], true, (t) => { ['f', 'v', 'm'].forEach((s) => t.objectStore(s).delete(id)); }); } catch (e) { return note('빼지 못했습니다. 다시 눌러 주세요.'); }
  list = list.filter((t) => t.id !== id);
  if (id === curId) { turn++; wantPlay = false; const a = au(); a.pause(); a.removeAttribute('src'); a.load(); curId = null; levels = null; $('now-playing').textContent = TITLE; showTime(); if (ms) ms.metadata = null; }
  if (!list.length) eject(false);
  plan(); draw();
}
// 바늘 값 미리 계산: 한 곡씩 뒤에서
let busy = false, pct = {};
async function work() {
  if (busy) return; busy = true;
  try {
    const have = new Set(await tx(['v'], false, (t) => t.objectStore('v').getAllKeys())), tried = new Set();
    for (let t; (t = list.find((x) => !have.has(x.id) && !tried.has(x.id)));) {
      tried.add(t.id); pct[t.id] = 0; drawList(); let v;
      try { const f = await read('f', t.id); if (!f) continue; v = await analyse(new Blob([f.buf]), (p) => { pct[t.id] = p; const s = document.querySelector(`[data-id="${t.id}"] small`); if (s) s.textContent = `바늘 준비 ${p}%`; }); } catch (e) { v = null; } // 못 한 곡은 다음에 열 때 다시 해 본다
      delete pct[t.id];
      if (v && idx(t.id) >= 0) { await tx(['v'], true, (q) => { q.objectStore('v').put(v, t.id); }); if (t.id === curId) levels = v.length ? v : null; }
      drawList();
    }
  } catch (e) { /* 다음에 열 때 다시 한다 */ }
  busy = false;
}

// ── 막대 ──
let last = 0;
function tick() {              // 칸이 바뀔 때 나는 짧은 소리
  const now = performance.now(); if (now - last < 25) return; last = now;
  setup(); if (ac.state !== 'running') ac.resume().catch(() => {});
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.setValueAtTime(2200, t); o.frequency.exponentialRampToValueAtTime(900, t + 0.012);
  g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.016); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + 0.02);
}
function bar(id, min, max, init, show, set) {
  const b = $(id + '-bar'), v = () => min + (max - min) * b.value / 100; let n;
  const draw1 = () => { $(id + '-value').textContent = show(v()); }, step = () => Math.round(b.value / 5);
  b.value = Math.round((init - min) / (max - min) * 100); n = step(); draw1();
  b.oninput = () => { set(v()); draw1(); if (step() !== n) tick(); n = step(); };
  return (x) => { b.value = Math.round((x - min) / (max - min) * 100); b.oninput(); };
}
bar('volume', 0, 1, vol, (v) => Math.round(v * 100) + '%', (v) => { vol = v; put('vol', v); if (gain) gain.gain.setTargetAtTime(v, ac.currentTime, 0.015); });
const setBal = bar('balance', -1, 1, bal, (v) => { const p = Math.round(Math.abs(v) * 100); return p < 3 ? 'C' : (v < 0 ? 'L' : 'R') + p; }, (v) => { bal = v; put('bal', v); if (pan) pan.pan.setTargetAtTime(v, ac.currentTime, 0.02); });
$('balance-value').onclick = () => setBal(0);

// ── 버튼 ──
$('play-pause-btn').onclick = toggle; $('next-btn').onclick = next; $('prev-btn').onclick = prev;
$('mode-btn').onclick = () => { mode = (mode + 1) % 3; put('mode', mode); bag = []; plan(); draw(); };
$('way-btn').onclick = () => {
  const a = au(), on = !a.paused, t = a.currentTime; way = way === 1 ? 2 : 1; put('way', way); a.pause(); a.removeAttribute('src'); a.load();
  if (curId !== null) { const old = curId; playTrack(old, t, !on); } draw();
};
let ejecting = false;
function eject(on) { ejecting = on && list.length > 0; $('playlist').classList.toggle('ejecting', ejecting); $('eject-btn').classList.toggle('on', ejecting); $('eject-btn').textContent = ejecting ? '✓ 완료' : '⏏︎ 빼기'; }
$('eject-btn').onclick = () => eject(!ejecting);
function drawList() {
  const ul = $('playlist'); ul.textContent = ''; $('empty-tip').hidden = list.length > 0;
  for (const t of list) {
    const li = document.createElement('li'), del = document.createElement('button'), s = document.createElement('span'), p = document.createElement('small');
    li.className = 'playlist-item' + (t.id === curId ? ' active' : ''); li.dataset.id = t.id; li.tabIndex = 0;
    del.className = 'delete-btn'; del.textContent = '⏏︎'; del.setAttribute('aria-label', t.name + ' 빼기'); del.onclick = (e) => { e.stopPropagation(); remove(t.id); };
    s.textContent = t.name; if (t.id in pct) p.textContent = `바늘 준비 ${pct[t.id]}%`;
    li.onclick = () => { if (!ejecting) playTrack(t.id); }; li.onkeydown = (e) => { if (e.key === 'Enter' && e.target === li) li.click(); };
    li.append(del, s, p); ul.append(li);
  }
}
function draw() {
  $('play-pause-btn').textContent = au().paused ? '재생' : '멈춤';
  $('mode-btn').textContent = ['↻ 연속 듣기', '↻1 1곡 반복', '⇄ 무순서'][mode];
  $('way-btn').textContent = way === 2 ? '이어 듣기' : '막대 쓰기'; $('way-btn').setAttribute('aria-label', '듣는 방식 바꾸기, 지금 ' + $('way-btn').textContent);
  $('way-tip').textContent = way === 2 ? '화면을 꺼도 이어 듣는 방식 · 음량은 옆 버튼으로' : '볼륨·밸런스를 쓰는 방식 · 화면을 끄면 멈출 수 있음';
  $('awake-btn').textContent = awake ? '화면 켜 두기: 켬' : '화면 켜 두기: 끔'; $('awake-btn').setAttribute('aria-pressed', awake);
  $('bars').hidden = way === 2; drawList();
}

// ── 화면 켜 두기: 보는 동안 자동으로 잠기지 않게 ──
let lock = null, locking = false;
async function keepOn() {
  const want = awake && !document.hidden;
  if (!want) { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
  if (lock || locking || !navigator.wakeLock) return; locking = true;
  try { const l = await navigator.wakeLock.request('screen'); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (e) { /* 저전력 모드 등 */ }
  locking = false; if (lock && !(awake)) keepOn();
}
document.addEventListener('visibilitychange', keepOn);
$('awake-btn').onclick = () => { awake = !awake; put('awake', awake ? 1 : 0); keepOn(); draw(); };
document.addEventListener('pointerup', keepOn);

// ── 바늘과 조명 ──
let nb = 0, nt = 0, glow = 0;
function frame() {
  requestAnimationFrame(frame);
  const a = au(); let b = 0, t = 0;
  if (!a.paused && way === 1 && an) { an.getByteFrequencyData(buf); for (let i = 0; i < 7; i++) b += buf[i]; for (let i = 46; i < 186; i++) t += buf[i]; b /= 7 * 255; t = Math.min(1, t / 140 / 255 * 1.6); }
  else if (!a.paused && way === 2 && levels) { const m = levels.length / 2 - 1, x = Math.min(m, a.currentTime * FPS), i = Math.floor(x), j = Math.min(i + 1, m), k = x - i; b = (levels[i * 2] * (1 - k) + levels[j * 2] * k) / 255; t = (levels[i * 2 + 1] * (1 - k) + levels[j * 2 + 1] * k) / 255; }
  nb = a.paused ? nb * 0.9 : b; nt = a.paused ? nt * 0.9 : t; glow += ((nb + nt) / 2 - glow) * 0.08;
  $('needle-bass').style.transform = `rotate(${nb * 130 - 65}deg)`; $('needle-treble').style.transform = `rotate(${nt * 130 - 65}deg)`;
  $('glow-bass').style.opacity = $('glow-treble').style.opacity = 0.12 + glow * 0.75;
}

// ── 배경 별똥별 ──
const cv = $('background-canvas'), cx = cv.getContext('2d'); let stars = [];
const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
window.addEventListener('resize', size); size();
(function sky() {
  requestAnimationFrame(sky); if (!stars.length) return;
  cx.clearRect(0, 0, cv.width, cv.height);
  stars = stars.filter((s) => {
    s.x += s.vx; s.y += s.vy; const x = s.x - s.vx * s.tail, y = s.y - s.vy * s.tail, g = cx.createLinearGradient(s.x, s.y, x, y);
    g.addColorStop(0, `hsla(200,100%,70%,${s.o})`); g.addColorStop(0.6, 'hsla(220,100%,50%,0.1)'); g.addColorStop(1, 'hsla(0,0%,0%,0)');
    cx.beginPath(); cx.moveTo(s.x, s.y); cx.lineTo(x, y); cx.strokeStyle = g; cx.lineWidth = 2; cx.stroke();
    return s.x > -s.tail * 15 && s.y < cv.height + 100;
  });
})();
(function star() { if (!document.hidden) stars.push({ x: cv.width + Math.random() * 300, y: Math.random() * cv.height * 0.8, tail: Math.random() * 15 + 10, vx: -(Math.random() * 4 + 6), vy: Math.random() * 2 + 3, o: Math.random() * 0.5 + 0.3 }); setTimeout(star, Math.random() * 5000 + 3000); })();

// ── 처음 ──
async function fromTest() {    // 시험판에서 넣어 둔 곡을 목록으로 옮긴다 (한 번만)
  if (get('moved')) return; put('moved', 1);
  if (indexedDB.databases && !(await indexedDB.databases()).some((d) => d.name === 'retrovu-test')) return;
  const d = await new Promise((ok, no) => { const q = indexedDB.open('retrovu-test'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  const v = d.objectStoreNames.contains('f') ? await new Promise((ok) => { const q = d.transaction('f').objectStore('f').get('song'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }) : null;
  d.close(); if (v) await addSong(new File([v.buf], v.name, { type: v.type }));
  indexedDB.deleteDatabase('retrovu-test'); try { localStorage.removeItem('retrovu-test'); } catch (e) { /* 무시 */ }
}
document.body.classList.add('lang-ko'); $('now-playing').textContent = TITLE; eject(false); draw(); frame(); keepOn();
tx(['m'], false, (t) => t.objectStore('m').getAll()).then(async (r) => {
  list = r.sort((a, b) => a.id - b.id); await fromTest().catch(() => {}); drawList();
  const l = Number(get('last')); if (idx(l) >= 0) { curId = null; load(l).catch(() => {}); } else if (list[0]) load(list[0].id).catch(() => {});
  work();
}).catch(() => note('이 브라우저에서는 곡을 저장할 수 없습니다. 비공개 창이 아닌지 확인해 주세요.'));
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
