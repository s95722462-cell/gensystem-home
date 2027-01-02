// 키니 웹판 (아이폰용, 한국어). 그림·소리·키우는 규칙은 안드로이드 앱(D:\screenpet_app 1.1.0)에서 옮겼다.
// 아이폰은 다른 앱 위를 돌아다닐 수 없으므로 「키니의 방」 안에서 논다.
// 행동 하나 = 제너레이터 하나. 매 장면마다 yield 하고 지난 시간(초)을 돌려받는다.
'use strict';
const $ = (id) => document.getElementById(id), rnd = (a, b) => a + Math.random() * (b - a), pick = (a) => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k) { try { return JSON.parse(localStorage.getItem('kini-' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('kini-' + k, JSON.stringify(v)); } catch (e) { /* 저장 막힘 */ } } };
const KEYS = ['tower', 'bed', 'bowl', 'post', 'box'];
const set = Object.assign({ name: '키니', sound: true, loud: true, quiet: false, awake: true, tower: true, bed: true, bowl: true, post: true, box: true }, store.get('set'));
const night = () => { const h = new Date().getHours(); return h >= 22 || h < 8; };

// ── 키우기 (앱의 Care 와 같은 숫자) ──
const num = (v, d) => Number.isFinite(v) ? v : d;
const care = (() => { const c = store.get('care') || {}; return { food: clamp(num(c.food, 80), 0, 100), mood: clamp(num(c.mood, 80), 0, 100), energy: clamp(num(c.energy, 80), 0, 100), at: num(c.at, Date.now()), asleep: c.asleep === true, patAt: num(c.patAt, 0), needAt: num(c.needAt, 0) }; })();
let fed = (store.get('fed') || []).filter(Number.isFinite);
function tickCare() {          // 지난 시간만큼 한꺼번에. 시계가 뒤로 갔으면 0, 길어도 48시간
  const now = Date.now(), h = clamp(now - care.at, 0, 48 * 3600e3) / 3600e3; care.at = now;
  care.food = clamp(care.food - 8 * h, 0, 100); care.mood = clamp(care.mood - 5 * h, 0, 100); care.energy = clamp(care.energy + (care.asleep ? 25 : -4) * h, 0, 100);
  store.set('care', care); showCare();
}
const lowest = () => [['hungry', care.food, 30], ['bored', care.mood, 30], ['tired', care.energy, 20]].filter((x) => x[1] < x[2]).sort((a, b) => a[1] - b[1]).map((x) => x[0])[0];
const ago = (t) => { const m = Math.max(0, Math.floor((Date.now() - t) / 60000)); return m < 1 ? '방금' : m < 60 ? m + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; };
const when = (t) => { const d = new Date(t), hm = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), n = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return (n === 0 ? '오늘 ' : n === 1 ? '어제 ' : `${d.getMonth() + 1}월 ${d.getDate()}일 `) + hm; };
function showCare() {
  for (const k of ['food', 'mood', 'energy']) { const v = Math.round(care[k]), b = $('b-' + k); $('v-' + k).textContent = v; b.style.width = v + '%'; b.className = v < (k === 'energy' ? 20 : 30) ? 'low' : ''; }
  $('sleep').textContent = care.asleep ? '깨우기' : '재우기'; $('name').textContent = set.name; $('fed').textContent = '마지막 밥: ' + (fed.length ? when(fed[fed.length - 1]) + ' (' + ago(fed[fed.length - 1]) + ')' : '아직 없음');
}

// ── 소리 ──
let ac = null, src = null; const raw = {}, buf = {};
const session = () => { try { if (navigator.audioSession) navigator.audioSession.type = set.loud ? 'playback' : 'ambient'; } catch (e) { /* 옛 아이폰 */ } };
function wakeAudio() {         // 손가락으로 누른 순간에만 소리를 열 수 있다
  if (!set.sound) return; session();
  try { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); for (const k in raw) decode(k); } if (ac.state !== 'running') ac.resume().catch(() => {}); } catch (e) { /* 소리 없이 논다 */ }
}
const decode = (k) => ac.decodeAudioData(raw[k].slice(0), (b) => { buf[k] = b; }, () => {});
SND.forEach((k) => fetch('snd/' + k + '.mp3').then((r) => r.ok ? r.arrayBuffer() : Promise.reject()).then((b) => { raw[k] = b; if (ac) decode(k); }).catch(() => {}));
function sound(k) {
  if (!set.sound || !ac || !buf[k]) return; if (ac.state !== 'running') { ac.resume().catch(() => {}); return; }
  if (src) try { src.stop(); } catch (e) { /* 이미 끝남 */ }
  src = ac.createBufferSource(); src.buffer = buf[k]; src.playbackRate.value = rnd(0.96, 1.05); src.connect(ac.destination); src.start();
}
let lastMeow = 0;
function meow() { let n; do n = 1 + Math.floor(Math.random() * 8); while (n === lastMeow); lastMeow = n; sound('cat_' + n); return 'v' + n; }
const purr = () => sound(pick(['cat_purr', 'cat_purr_2', 'cat_purr_3']));

// ── 장면 그림: 동작별 한 덩어리를 받아 두고, 쓸 장면만 풀어 둔다 ──
const pack = {}, off = {}, got = new Map(), asked = new Set(), MAX = 56;
for (const k in SIZES) { let o = 0; off[k] = SIZES[k].map((n) => [o, o += n]); }
const count = (c) => SIZES[c].length;
async function fetchPack(k) { for (let i = 0; i < 4; i++) { try { const r = await fetch('art/' + k + '.bin'); if (r.ok) { pack[k] = await r.blob(); return; } } catch (e) { /* 다시 */ } await new Promise((s) => setTimeout(s, 1500 * (i + 1))); } }
function ask(c, i) {
  const k = c + ':' + i; if (!pack[c] || !off[c][i] || got.has(k) || asked.has(k)) return; asked.add(k);
  createImageBitmap(pack[c].slice(off[c][i][0], off[c][i][1], 'image/webp')).then((b) => { got.set(k, b); for (const [q, old] of got) { if (got.size <= MAX) break; if (q !== cat.key && q !== mouse.key) { got.delete(q); old.close(); } } }, () => {}).finally(() => asked.delete(k));
}
function need(o, c, i, ahead) {  // 아직 안 풀렸으면 앞 장면을 그대로 둔다
  const k = c + ':' + i, b = got.get(k); if (b) { got.delete(k); got.set(k, b); o.key = k; } else ask(c, i);
  if (ahead) for (const j of ahead) ask(c, j);
}

// ── 방 ──
const cv = $('room'), cx = cv.getContext('2d');
let vw, vh, S, W, wall, bottom, back, items = {}, cam = 0, camHold = 0;
const SIZE = { post: [0.65, 1.3], bowl: [0.8, 0.38], bed: [1.6, 0.5], box: [1.5, 0.95], tower: [1.5, 1.75] };
function layout() {
  const old = S; vw = innerWidth; vh = innerHeight; const d = Math.min(devicePixelRatio || 1, 2.5); cv.width = Math.round(vw * d); cv.height = Math.round(vh * d); cx.setTransform(d, 0, 0, d, 0, 0);
  const floor = vh - $('nav').offsetHeight; S = clamp(Math.min(vw * 0.36, floor * 0.235), 60, 190); bottom = floor - 10; wall = floor - clamp(floor * 0.3, 70, 260); back = wall + S * 0.2;
  const on = ['post', 'bowl', 'bed', 'box', 'tower'].filter((k) => set[k]); let x = S * 0.9; items = {};
  for (const k of on) { const w = SIZE[k][0] * S, h = SIZE[k][1] * S; x += k === 'bowl' || k === 'post' ? S * 0.9 : S * 0.35; items[k] = { x, w, h, y: back }; x += w; }
  W = Math.max(vw, x + S * 0.9); if (old) { cat.x *= S / old; cat.z = 0; cat.y = clamp(cat.y, wall + S * 0.35, bottom); cat.x = clamp(cat.x, S * 0.7, W - S * 0.7); cancel(); }
}
const R = (x, y, w, h, r, c) => { cx.fillStyle = c; cx.beginPath(); cx.roundRect ? cx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)) : cx.rect(x, y, w, h); cx.fill(); };
const O = (x, y, a, b, c) => { cx.fillStyle = c; cx.beginPath(); cx.ellipse(x, y, a, b, 0, 0, 7); cx.fill(); };
const P = (pts, c) => { cx.fillStyle = c; cx.beginPath(); pts.forEach(([x, y], i) => i ? cx.lineTo(x, y) : cx.moveTo(x, y)); cx.fill(); };
function drawRoom() {
  const h = new Date().getHours(), dark = h >= 20 || h < 6, dusk = !dark && (h >= 17 || h < 8);
  cx.fillStyle = dark ? '#d3c7ba' : '#f0e4d2'; cx.fillRect(0, 0, vw, wall); cx.fillStyle = dark ? '#a98a63' : '#c8a47a'; cx.fillRect(0, wall, vw, vh - wall);
  cx.save(); cx.translate(-cam, 0); cx.strokeStyle = 'rgba(120,80,45,.35)'; cx.lineWidth = 1.5;
  for (let x = -S; x < W + S; x += S * 0.8) { cx.beginPath(); cx.moveTo(x, wall); cx.lineTo(x + (x - cam - vw / 2) * 0.35, vh); cx.stroke(); }
  cx.fillStyle = '#fbf6ec'; cx.fillRect(-S, wall - S * 0.09, W + 2 * S, S * 0.09);
  for (let x = W * 0.42; x < W; x += S * 6) {   // 창문: 지금 시각의 하늘
    const w = S * 1.5, t = Math.max(wall - S * 2.3, 96), g = Math.max(S * 0.8, wall - S * 0.55 - t); R(x - 8, t - 8, w + 16, g + 16, 8, '#fff');
    const s = cx.createLinearGradient(0, t, 0, t + g); (dark ? ['#16233f', '#33466e'] : dusk ? ['#8fa9cf', '#f6b98b'] : ['#a9d4f0', '#dcf0fa']).forEach((c, i) => s.addColorStop(i, c)); cx.fillStyle = s; cx.fillRect(x, t, w, g);
    O(x + w * 0.74, t + g * (dusk ? 0.68 : 0.26), S * 0.15, S * 0.15, dark ? '#f4f0dc' : '#fff1bd'); if (dark) for (let i = 0; i < 9; i++) O(x + w * ((i * 37 % 91) / 100 + 0.04), t + g * ((i * 53 % 83) / 100 + 0.06), 1.3, 1.3, '#fff');
    cx.fillStyle = '#fff'; cx.fillRect(x + w / 2 - 4, t, 8, g); cx.fillRect(x, t + g / 2 - 4, w, 8);
  }
  const ry = (wall + S * 0.5 + bottom) / 2; for (let x = W * 0.5; x < W + S; x += W) { O(x, ry, S * 1.9, (bottom - wall) * 0.27, '#e6c5af'); cx.strokeStyle = '#f5e2d6'; cx.lineWidth = 3; cx.beginPath(); cx.ellipse(x, ry, S * 1.65, (bottom - wall) * 0.22, 0, 0, 7); cx.stroke(); }
  cx.restore();
}
function drawItem(k) {         // 앱의 PetArt.item 과 같은 모양 (100×100 눈금)
  const q = items[k]; cx.save(); cx.translate(q.x - cam, q.y - q.h); const x = q.w / 100, y = q.h / 100, r = (a, b, c, d, e, f) => R(a * x, b * y, (c - a) * x, (d - b) * y, e * x, f);
  const rope = (a, b, t, e, st) => { cx.strokeStyle = '#b99b6b'; cx.lineWidth = 2; for (let i = t; i < e; i += st) { cx.beginPath(); cx.moveTo(a * x, i * y); cx.lineTo(b * x, (i + 1.8) * y); cx.stroke(); } };
  O(50 * x, 100 * y, 50 * x, S * 0.06, 'rgba(60,35,15,.22)');
  if (k === 'tower') { r(44, 14, 56, 95, 0, '#d9c29a'); rope(44, 56, 18, 94, 4); r(10, 94, 90, 100, 3, '#8a6f4d'); r(14, 12, 86, 17, 3, '#c98f7a'); r(14, 11, 86, 13.5, 3, '#e7b9a6'); r(4, 52, 58, 57, 3, '#c98f7a'); r(4, 51, 58, 53.5, 3, '#e7b9a6'); cx.strokeStyle = '#7a6a58'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(80 * x, 17 * y); cx.lineTo(80 * x, 30 * y); cx.stroke(); O(80 * x, 32 * y, 4 * x, 4 * x, '#e2574c'); }
  else if (k === 'bed') { r(2, 30, 98, 100, 18, '#7fa7c9'); r(10, 24, 90, 78, 16, '#a9c8e2'); }
  else if (k === 'bowl') { O(50 * x, 30 * y, 36 * x, 22 * y, '#9b6a3f'); for (let i = 0; i < 9; i++) O((24 + i * 6.5) * x, (18 + i % 3 * 6) * y, 3.2 * x, 3.2 * x, '#7a4f2b'); P([[6 * x, 30 * y], [94 * x, 30 * y], [80 * x, 98 * y], [20 * x, 98 * y]], '#e2574c'); r(4, 26, 96, 38, 4, '#f3a39c'); O(50 * x, 70 * y, 6 * x, 5 * x, '#fff'); for (const a of [41, 50, 59]) O(a * x, (a === 50 ? 51 : 56) * y, 3 * x, 3 * x, '#fff'); }
  else if (k === 'post') { r(4, 92, 96, 100, 4, '#8a6f4d'); r(32, 8, 68, 94, 6, '#d9c29a'); rope(32, 68, 12, 92, 4.5); r(22, 2, 78, 11, 6, '#c98f7a'); }
  else { P([[2 * x, 22 * y], [16 * x, 2 * y], [30 * x, 24 * y]], '#b98a57'); P([[98 * x, 22 * y], [84 * x, 2 * y], [70 * x, 24 * y]], '#b98a57'); r(8, 22, 92, 100, 0, '#cfa06c'); r(8, 22, 92, 30, 0, '#a97a48'); r(44, 30, 56, 100, 0, '#e7d3b0'); }
  cx.restore();
}

// ── 키니 ── x = 몸 가운데, y = 발이 닿은 바닥, z = 바닥에서 뜬 높이
const cat = { x: 0, y: 0, z: 0, dir: 1, rot: 0, key: '', clip: 'sit', voice: null, calm: false, mood: '안정' }, mouse = { key: '' };
let cur = null, hunt = null, drag = null, T = 0;
const show = (c, i, ahead) => { cat.clip = c; need(cat, c, i, ahead); };
const face = (x) => { if (Math.abs(x - cat.x) > 2) cat.dir = x < cat.x ? -1 : 1; };
const start = (g) => { hunt = null; cat.calm = false; cat.voice = null; cat.rot = 0; cur = g; };
const cancel = () => start(care.asleep ? nap(Infinity) : idle(3));
/** 높은 곳에 있으면 먼저 내려온 다음에 한다. */
const then = (f) => start((function* () { if (cat.z > 2) yield* leap(clamp(cat.x - S * 0.9, S * 0.7, W - S * 0.7), back + S * 0.35, 0); yield* f(); })());
function* seq(c, a, b, ms) { const d = b >= a ? 1 : -1, n = Math.abs(b - a); for (let t = 0; t <= n * ms + ms - 1;) { const k = Math.min(n, Math.floor(t / ms)); show(c, a + d * k, [1, 2, 3, 4].filter((j) => k + j <= n).map((j) => a + d * (k + j))); t += (yield) * 1000; } }
function* idle(sec) {           // 앉아서 가끔 꼬리를 움직이고 둘러본다
  cat.calm = true; let c = rnd(-5, 0);
  for (let t = 0; t < sec;) { if (cat.voice) { const v = cat.voice; cat.voice = null; yield* seq(v, 0, count(v) - 1, 83); } const f = c > 0 ? Math.floor(c / 0.083) : 0; if (f >= count('sit')) c = rnd(-9, -4); show('sit', c > 0 && f < count('sit') ? f : 0, [1, 2, 3, 4].map((j) => (c > 0 ? f : 0) + j)); const dt = yield; t += dt; c += dt; }
  cat.calm = false;
}
let run = 0;
function stride(dx, dy, dt, sp) { const d = Math.hypot(dx, dy), fast = sp > S; run += d; if (Math.abs(dx) > 0.1) cat.dir = dx < 0 ? -1 : 1; cat.x += dx; cat.y += dy; const c = fast ? 'run' : 'walk', n = count(c), f = Math.floor(run / (S * (fast ? 0.075 : 0.03))) % n; show(c, f, [1, 2, 3, 4].map((j) => (f + j) % n)); }
function* go(x, y, sp) { for (;;) { const dt = yield, dx = x - cat.x, dy = y - cat.y, d = Math.hypot(dx, dy), s = sp * dt; if (d <= s || d < 1) { cat.x = x; cat.y = y; return; } stride(dx / d * s, dy / d * s, dt, sp); } }
function* leap(x, y, z) {       // 웅크렸다가 포물선으로 뛴다
  face(x); for (let i = 3; i < 23; i++) ask('leap', i); cat.rot = 0; yield* seq('crouch', 0, 13, 32);
  const a = { x: cat.x, y: cat.y, z: cat.z }, up = z > a.z, dur = 0.36 + Math.hypot(x - a.x, y - a.y, z - a.z) / (S * 8.5);
  for (let u = 0; u < 1;) { u = Math.min(1, u + (yield) / dur); cat.x = a.x + (x - a.x) * u; cat.y = a.y + (y - a.y) * u; cat.z = a.z + (z - a.z) * u + S * 1.4 * u * (1 - u); cat.rot = (up ? -22 + 26 * u : 4 + 12 * u) * cat.dir; show('leap', 3 + Math.min(19, Math.floor(u * 20))); }
  cat.rot = 0;
}
function* nap(sec) {            // 식빵 자세로 숨만 쉰다
  cat.mood = '잠'; if (cat.clip !== 'lie') yield* seq('lie', 0, 7, 190);
  for (let t = 0; t < sec;) { show('lie', 7); cat.nap = true; t += yield; } cat.nap = false; yield* seq('lie', 7, 0, 110);
}
function* belly() { say('발라당'); yield* seq('lie', 0, 7, 130); yield* seq('belly', 0, 60, 83); yield* seq('belly', 60, 46, 120); yield* seq('belly', 28, 0, 55); yield* seq('lie', 7, 0, 110); }
function* shake(sec, c, deg) { for (let t = 0; t < sec;) { show(c, 0); cat.rot = deg * Math.sin(t * 28); t += yield; } cat.rot = 0; }
const spots = {
  *tower(q) { cat.mood = '호기심'; yield* go(q.x - S * 0.15, back + S * 0.15, S * 0.65);
    if (Math.random() < 0.25) { yield* leap(q.x + q.w * 0.5 - S * 0.22, back + 1, q.h * 0.58 - S * 0.5); cat.dir = 1; cat.rot = -72; say('매달리기!'); for (let t = 0; t < 4;) { show('leap', 7); t += yield; } cat.rot = 0; }
    else { yield* leap(q.x + q.w * 0.31, back + 1, q.h * 0.48 - S * 0.02); yield* leap(q.x + q.w * 0.5, back + 1, q.h * 0.885 - S * 0.02); if (!hush()) speak(); yield* idle(rnd(14, 26)); if (Math.random() < 0.3) yield* nap(20); yield* leap(q.x + q.w * 0.31, back + 1, q.h * 0.48 - S * 0.02); }
    yield* leap(q.x - S * 0.4, back + S * 0.35, 0); },
  *bed(q) { yield* go(q.x - S * 0.1, back + S * 0.1, S * 0.65); yield* leap(q.x + q.w * 0.5, back + 1, q.h * 0.28 - S * 0.02); say('꾹꾹… 꾹꾹…'); if (!hush()) purr(); yield* seq('knead', 0, 60, 70); say('쿨쿨…'); yield* nap(care.asleep ? Infinity : rnd(20, 40)); yield* leap(q.x - S * 0.5, back + S * 0.35, 0); },
  *bowl(q) { yield* go(q.x + q.w * 0.3 - S * 0.5, back - 1, S * 0.75); cat.dir = 1; say('냠냠'); for (let t = 0; t < 4;) { const k = Math.floor(t * 9) % 26; show('crouch', k < 14 ? k : 26 - k); t += yield; } say('잘 먹었어요'); yield* idle(5); },
  *post(q) { yield* go(q.x + q.w * 0.25 - S * 0.5, back + 1, S * 0.65); cat.dir = 1; say('발톱 꺼내서 벅벅벅'); yield* seq('knead', 0, 40, 45); yield* idle(3); },
  *box(q) { yield* go(q.x - S * 0.2, back + S * 0.1, S * 0.65); yield* leap(q.x + q.w * 0.5, back - 1, S * 0.3); cat.mood = '호기심'; say('빼꼼'); yield* idle(rnd(14, 24)); yield* leap(q.x - S * 0.4, back + S * 0.35, 0); }
};
const visit = (k) => function* () { const q = items[k]; if (q) yield* spots[k](q); };
function* life() {              // 할 일이 없을 때 스스로 고르는 행동
  if (care.asleep) { if (items.bed && cat.z < 2) yield* visit('bed')(); return yield* nap(Infinity); }
  const h = new Date().getHours(), lively = (h >= 5 && h <= 8) || (h >= 17 && h <= 21) ? 1 : h >= 9 && h <= 16 ? 0.6 : 0.4, r = Math.random(), have = Object.keys(items).filter((k) => k !== 'bowl'); cat.mood = '안정';
  if (care.food < 15 || care.mood < 15) { cat.mood = '불안'; if (r < 0.3) { say('(불안해서 자꾸 핥아요)'); yield* shake(1.6, 'sit', 2); return yield* idle(5); } }
  if (r < 0.28 && have.length) return yield* visit(pick(have))();
  if (r < 0.28 + 0.07 * lively) return yield* chase();
  if (r < 0.42) return yield* belly();
  if (r < 0.42 + (1 - lively) * 0.25) { say('쿨쿨…'); return yield* nap(rnd(20, 45)); }
  if (r > 1 - 0.06 * lively) { say('우다다다!'); cat.mood = '흥분'; for (let i = 0; i < 4; i++) yield* go(rnd(S, W - S), rnd(wall + S * 0.35, bottom), S * 2.6); }
  else { const slow = Math.random() < 0.35; if (slow) { say('킁킁'); cat.mood = '호기심'; } yield* go(clamp(cat.x + rnd(-2.6, 2.6) * S, S, W - S), rnd(wall + S * 0.35, bottom), S * (slow ? 0.28 : 0.5)); }
  yield* seq('land', 18, 18, 250); yield* idle(rnd(5, 14));
}

// ── 쥐 잡기 (앱의 Hunt 를 지금 보이는 방 안으로) ──
function* chase() {
  cat.mood = '흥분'; const L = cam, half = S * 0.45, V = S * 2, lo = wall + S * 0.35, right = cat.x - L < vw / 2;
  const m = hunt = { x: right ? L + vw + half : L - half, y: clamp(cat.y + rnd(-0.5, 0.5) * S, lo, bottom), dir: right ? -1 : 1, run: 0, moving: true, held: false }; let tx = right ? L + vw - half : L + half, ty = m.y, tries = 1 + Math.floor(Math.random() * 3); const win = Math.random() < 0.8;
  const move = (sp, dt) => { const dx = tx - m.x, dy = ty - m.y, d = Math.hypot(dx, dy), s = sp * dt; m.moving = true; if (d <= s || d < 1) { m.x = tx; m.y = ty; return true; } m.x += dx / d * s; m.y += dy / d * s; m.run += s; if (Math.abs(dx) > 2) m.dir = dx < 0 ? -1 : 1; return false; };
  const flee = () => { let best = -1; for (let i = 0; i < 10; i++) { const a = rnd(L + half, L + vw - half), b = rnd(lo, bottom), d = Math.hypot(a - cat.x, b - cat.y) + rnd(0, 0.6) * S; if (Math.hypot(a - m.x, b - m.y) > S * 0.6 && d > best) { best = d; tx = a; ty = b; } } };
  const near = (sp, dt) => { const gx = clamp(m.x + (m.x >= cat.x ? -1 : 1) * S * 0.9, S * 0.5, W - S * 0.5), dx = gx - cat.x, dy = m.y - cat.y, d = Math.hypot(dx, dy), s = Math.min(d, sp * dt); if (d > 3) stride(dx / d * s, dy / d * s, dt, sp); else { face(m.x); show('crouch', Math.floor(T * 11) % 13); } };
  for (let i = 0; i < 14; i++) ask('crouch', i);
  for (let at = false; !at;) { const dt = yield; at = move(V * 0.7, dt); face(m.x); show('crouch', Math.floor(T * 11) % 13); }
  say('…(노려보는 중)'); if (!hush()) sound('cat_chatter'); m.moving = false; for (let t = 0; t < 1.4;) { const dt = yield; t += dt; near(V * 0.32, dt); }
  for (;;) {
    flee(); let turn = 0.7;
    for (let t = 0; t < 6;) { const dt = yield; t += dt; if (move(t < 2.5 ? V : V * 0.7, dt) || (t > turn && t < 2.2 && Math.hypot(m.x - cat.x, m.y - cat.y) < S * 1.3)) { turn = t + 0.7; flee(); } near(V * (t < 2.5 ? 1.05 : 1.25), dt); const gx = Math.abs(m.x - cat.x); if (t > 2 && gx < S * 1.6 && gx > S * 0.5 && Math.abs(m.y - cat.y) < S * 0.35) break; }
    const last = tries-- <= 1; m.moving = false; face(m.x); for (let i = 0; i < 23; i++) ask('leap', i); yield* seq('crouch', 2, 13, 26);
    const a = cat.x, b = cat.y, hx = clamp(m.x - cat.dir * S * 0.55, S * 0.4, W - S * 0.4), hy = clamp(m.y + 1, lo, bottom); let gone = false;
    for (let u = 0; u < 1;) { const dt = yield; u = Math.min(1, u + dt / 0.72); const k = clamp((u - 0.2) / 0.5, 0, 1), e = k * k * (3 - 2 * k); cat.x = a + (hx - a) * e; cat.y = b + (hy - b) * e; cat.z = S * 0.4 * e * (1 - e); show('leap', Math.min(22, Math.floor(u * 23))); if (!gone && u > 0.3 && (!last || !win)) { gone = true; if (last) { tx = m.x >= cat.x ? L + vw + S : L - S; ty = m.y; } else { say('앗!'); flee(); } } if (gone) move(V * 1.3, dt); }
    cat.z = 0; if (!last) continue;
    if (win) { m.held = true; m.x = cat.x + cat.dir * S * 0.66; m.y = cat.y + 1; say('잡았다!'); cat.mood = '호기심'; if (!hush()) meow(); for (let t = 0; t < 3;) { const k = Math.floor(t * 9) % 8; show('land', k < 5 ? k : 8 - k); t += yield; } m.held = false; tx = cat.dir > 0 ? L + vw + S : L - S; ty = m.y; say('다음에 또 놀자'); } else say('놓쳤다…');
    for (let t = 0, out = false; !out || t < 1.4;) { const dt = yield; t += dt; if (!out) out = move(V * 1.35, dt); show('land', Math.min(18, Math.floor(t * 13))); }
    hunt = null; return yield* idle(6);
  }
}

// ── 말풍선·떠오르는 표시·울기 ──
let bubT = 0, fx = null, nextTalk = 7;
const hush = () => night() || set.quiet;
function say(t) { $('bubble').textContent = t; $('bubble').hidden = false; bubT = 3; }
function speak(t) { const v = meow(); say(t || pick(SAY.cat)); if (cat.calm) cat.voice = v; return v; }
function mark(t, rise) { fx = { t, rise, u: 0 }; }
function talk() {               // 혼자 하는 말: 돌봐 달라는 말은 한 시간에 한 번, 가장 낮은 것 하나만
  if (care.asleep || cat.nap || hunt || !$('sheet').hidden) return; const low = lowest(), now = Date.now();
  if (low && (now < care.needAt || now - care.needAt > 3600e3)) { care.needAt = now; store.set('care', care); say(pick(SAY[low])); if (!hush()) { if (low === 'hungry') { sound('cat_beg'); if (cat.calm) cat.voice = 'vb'; } else { const v = meow(); if (cat.calm) cat.voice = v; } } return; }
  if (set.quiet || !cat.calm) return; if (night()) say(pick(SAY.cat)); else speak();
}

// ── 돌보기 버튼 ──
function wake() { cat.nap = false; if (care.asleep) { care.asleep = false; cat.mood = '안정'; } }
const done = () => { store.set('care', care); showCare(); };
$('feed').onclick = () => { wakeAudio(); tickCare(); wake(); fed.push(Date.now()); fed = fed.slice(-30); store.set('fed', fed); if (care.food >= 95) { say(pick(SAY.full)); } else { care.food = clamp(care.food + 35, 0, 100); if (!night()) speak(pick(SAY.feed)); else say(pick(SAY.feed)); if (items.bowl) then(visit('bowl')); else { mark('🍚'); then(() => idle(6)); } } done(); };
$('play').onclick = () => { wakeAudio(); tickCare(); wake(); if (care.energy < 10) { say(pick(SAY.sleepy)); then(() => idle(6)); } else { care.mood = clamp(care.mood + 20, 0, 100); care.energy = clamp(care.energy - 10, 0, 100); if (!night()) meow(); say(pick(SAY.play)); if (!hunt) then(chase); } done(); };
$('pat').onclick = () => { wakeAudio(); tickCare(); wake(); const now = Date.now(); if (now - care.patAt >= 10000 || now < care.patAt) { care.patAt = now; care.mood = clamp(care.mood + 8, 0, 100); } mark('❤️', true); say(pick(SAY.pat)); if (!night()) purr(); if (!hunt) { if (cat.z > 2) start(idle(8)); else if (Math.random() < 0.6) start((function* () { yield* idle(0.8); yield* belly(); yield* idle(5); })()); else start(idle(6)); } done(); };
$('sleep').onclick = () => { wakeAudio(); tickCare(); if (care.asleep) { wake(); if (!night()) speak(pick(SAY.wake)); else say(pick(SAY.wake)); start((function* () { yield* seq('lie', 7, 0, 110); yield* idle(3); if (cat.z > 2) yield* leap(clamp(cat.x - S * 1.2, S * 0.7, W - S * 0.7), back + S * 0.35, 0); })()); } else { care.asleep = true; cat.mood = '잠'; say(pick(SAY.sleep)); then(items.bed ? visit('bed') : () => nap(Infinity)); } done(); };

// ── 손가락: 키니를 누르면 울고, 끌면 옮겨지고, 빈 곳을 밀면 방을 둘러본다 ──
const onCat = (e) => Math.abs(e.clientX + cam - cat.x) < S * 0.62 && e.clientY < cat.y - cat.z + S * 0.1 && e.clientY > cat.y - cat.z - S;
cv.onpointerdown = (e) => { if (drag) return; wakeAudio(); try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 없어도 됨 */ } drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cat: onCat(e), cam, cx: cat.x, cy: cat.y - cat.z, moved: false }; };
cv.onpointermove = (e) => {
  if (!drag || e.pointerId !== drag.id) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 10) return;
  if (!drag.moved) { drag.moved = true; if (drag.cat) start((function* () { for (;;) { show('sit', 0); yield; } })()); }
  if (!drag.cat) { if (!hunt) { cam = clamp(drag.cam - dx, 0, W - vw); camHold = 4; } return; }
  cat.x = clamp(drag.cx + dx, S * 0.5, W - S * 0.5); const y = Math.min(drag.cy + dy, bottom); cat.y = Math.max(y, wall + S * 0.35); cat.z = cat.y - y; camHold = 0.5;
};
cv.onpointerup = cv.onpointercancel = (e) => {
  if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null; if (!d.cat) return;
  if (d.moved) { start((function* () { for (let v = 0; cat.z > 0;) { const dt = yield; v += S * 14 * dt; cat.z = Math.max(0, cat.z - v * dt); } if (care.asleep) yield* nap(Infinity); if (Math.random() < 0.33) { cat.mood = '경계'; say('깜짝!'); } yield* idle(5); })()); return; }
  if (e.type === 'pointercancel') return;
  if (care.asleep) return $('sleep').click();
  const v = speak(); if (!hunt && !cat.calm) { if (cat.nap) { cat.nap = false; start((function* () { yield* seq('lie', 7, 0, 110); yield* idle(8); })()); } else if (cat.z < 2) start((function* () { yield* seq(v, 0, count(v) - 1, 83); yield* idle(4); })()); }
};

// ── 그리기 ──
function shadow(x, y, w) { O(x - cam, y, w, S * 0.055, 'rgba(50,30,15,.25)'); }
function drawCat() {
  const b = got.get(cat.key); if (!b) return; const w = S * 1.85; if (cat.z < S * 0.6 && (cat.z < 2 || cat.clip === 'leap' || cat.clip === 'sit' && drag)) shadow(cat.x, cat.y, S * 0.55 * (1 - cat.z / S));
  cx.save(); cx.translate(cat.x - cam, cat.y - cat.z + S * 0.02); cx.rotate(cat.rot * Math.PI / 180); cx.scale(cat.dir, cat.nap ? 1 + 0.02 * Math.sin(T * 1.4) : 1); cx.drawImage(b, -w / 2, -S, w, S); cx.restore();
}
function drawMouse() {
  const m = hunt, c = m.moving ? 'mrun' : 'midle', n = count(c), f = (m.moving ? Math.floor(m.run / (S * 0.057)) : Math.floor(T * (m.held ? 16 : 8))) % n; need(mouse, c, f, [1, 2, 3].map((j) => (f + j) % n)); const b = got.get(mouse.key); if (!b) return;
  const w = S * 0.82, h = w * b.height / b.width; shadow(m.x, m.y, S * 0.22); cx.save(); cx.translate(m.x - cam, m.y); cx.scale(m.dir, 1); cx.drawImage(b, -w * 0.66, -h, w, h); cx.restore();
}
function draw() {
  drawRoom(); const q = Object.keys(items).map((k) => [items[k].y, () => drawItem(k)]); q.push([cat.y, drawCat]); if (hunt) q.push([hunt.y, drawMouse]); q.sort((a, b) => a[0] - b[0]).forEach((x) => x[1]());
  const hx = cat.x - cam, hy = cat.y - cat.z - S;
  if (fx) { cx.globalAlpha = fx.rise ? clamp(1.4 - fx.u, 0, 1) : 1; cx.font = Math.round(S * 0.3) + 'px sans-serif'; cx.textAlign = 'center'; cx.fillText(fx.t, hx, fx.rise ? hy + S * 0.3 - fx.u * S * 0.6 : hy + S); cx.globalAlpha = 1; }
  const el = $('bubble'); if (!el.hidden) { const w = el.offsetWidth, h = el.offsetHeight; el.style.transform = `translate(${clamp(hx - w / 2, 6, vw - w - 6)}px,${Math.max(76, hy - h + (/^(lie|belly|crouch)/.test(cat.clip) ? S * 0.35 : 0))}px)`; }
  $('mood').textContent = cat.mood;
}
let prev = 0;
function frame(now) {
  requestAnimationFrame(frame); if (now - prev < 24) return; const dt = prev ? Math.min((now - prev) / 1000, 0.1) : 0; prev = now; T += dt;
  if (!cur) start(life()); try { if (cur.next(dt).done) start(life()); } catch (e) { start(idle(3)); throw e; }
  if (camHold > 0) camHold -= dt; if (!hunt && !(drag && !drag.cat) && camHold <= 0) cam += (clamp(cat.x - vw / 2, 0, W - vw) - cam) * Math.min(1, dt * 2.5);
  if (bubT > 0 && (bubT -= dt) <= 0) $('bubble').hidden = true; if (fx && (fx.u += dt) > (fx.rise ? 1.4 : 2.4)) fx = null;
  if ((nextTalk -= dt) <= 0) { nextTalk = rnd(40, 90); talk(); } draw();
}

// ── 설정 ──
function openSheet() {
  $('s-name').value = set.name; for (const k of ['sound', 'loud', 'quiet', 'awake', ...KEYS]) $('s-' + k).checked = set[k];
  const ol = $('log'); ol.textContent = ''; for (const t of fed.slice(-10).reverse()) { const li = document.createElement('li'); li.textContent = when(t); ol.append(li); } if (!fed.length) ol.textContent = '아직 기록이 없어요'; $('sheet').hidden = false;
}
const closeSheet = () => { set.name = $('s-name').value.trim() || '키니'; store.set('set', set); $('s-name').blur(); $('sheet').hidden = true; showCare(); };
$('gear').onclick = openSheet; $('close').onclick = closeSheet; $('sheet').onclick = (e) => { if (e.target === $('sheet')) closeSheet(); };
for (const k of ['sound', 'loud', 'quiet', 'awake', ...KEYS]) $('s-' + k).onchange = (e) => { set[k] = e.target.checked; store.set('set', set); if (KEYS.includes(k)) layout(); else if (k === 'awake') keepOn(); else if (set.sound) wakeAudio(); else if (src) try { src.stop(); } catch (x) { /* 끝남 */ } };

// ── 화면 켜 두기: 보는 동안 자동으로 잠기지 않게 ──
let lock = null, locking = false;
async function keepOn() {
  const want = set.awake && !document.hidden;
  if (!want) { if (lock) { const l = lock; lock = null; l.release().catch(() => {}); } return; }
  if (lock || locking || !navigator.wakeLock) return; locking = true;
  try { const l = await navigator.wakeLock.request('screen'); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null; }); } catch (e) { /* 저전력 모드 등 */ }
  locking = false; if (lock && !(set.awake)) keepOn();
}
document.addEventListener('visibilitychange', keepOn);
document.addEventListener('pointerup', keepOn); keepOn();

// ── 처음 ──
document.addEventListener('visibilitychange', () => { if (!document.hidden) { prev = 0; tickCare(); nextTalk = Math.min(nextTalk, 6); } else tickCare(); });
addEventListener('resize', () => { if ($('sheet').hidden) layout(); });
setInterval(tickCare, 15000); tickCare(); layout();
if (care.asleep && items.bed) { cat.x = items.bed.x + items.bed.w / 2; cat.y = back + 1; cat.z = items.bed.h * 0.28 - S * 0.02; } else { cat.x = W * 0.45; cat.y = (wall + S * 0.35 + bottom) / 2; } cam = clamp(cat.x - vw / 2, 0, W - vw);
start(care.asleep ? nap(Infinity) : idle(5)); requestAnimationFrame(frame);
(async () => { for (const k of ['sit', 'lie', 'walk']) await fetchPack(k); await Promise.all(['leap', 'crouch', 'land', 'run', 'mrun', 'midle'].map(fetchPack)); for (const k in SIZES) if (!pack[k]) await fetchPack(k); if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); })();
