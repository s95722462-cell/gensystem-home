'use strict';
const $ = (id) => document.getElementById(id);
const KEY = 'retrovu-test';
const ASK = ['소리가 나고 바늘이 움직인다', '화면을 꺼도 계속 들린다', '다른 앱으로 가도 계속 들린다', '잠금 화면의 버튼이 듣는다'];
let st = { m: 1, r: {} };
try { st = Object.assign(st, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* 처음 */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* 막힘 */ } };
const fmt = (s) => { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

let file = null, url = '', levels = null, err = '', kept = '아직', calc = '';
let ac = null, an = null, buf = null;
const au = () => $(st.m === 1 ? 'a1' : 'a2');

// ── 곡 보관 (이 기기 안) ──
const db = () => new Promise((ok, no) => { const q = indexedDB.open('retrovu-test', 1); q.onupgradeneeded = () => q.result.createObjectStore('f'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
async function store(f) {
  const d = await db();
  const data = { name: f.name, type: f.type, buf: await f.arrayBuffer() };
  await new Promise((ok, no) => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put(data, 'song'); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); });
}
async function restore() {
  const d = await db();
  const v = await new Promise((ok, no) => { const q = d.transaction('f').objectStore('f').get('song'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  return v ? new File([v.buf], v.name, { type: v.type }) : null;
}

// ── 바늘 미리 계산: 분석 장치(1024칸·44.1kHz)와 같은 눈금이 되게 512칸·22.05kHz, 1초에 20번 ──
const FPS = 20, N = 512, RATE = 22050;
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const a = -2 * Math.PI / len, h = len >> 1;
    for (let k = 0; k < h; k++) { const wr = Math.cos(a * k), wi = Math.sin(a * k); for (let i = k; i < N; i += len) { const j = i + h, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } }
  }
}
async function analyse(f) {
  const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext, oc = new OC(1, 1, RATE), raw = await f.arrayBuffer();
  const b = await new Promise((ok, no) => { const p = oc.decodeAudioData(raw, ok, no); if (p && p.catch) p.catch(no); });
  const L = b.getChannelData(0), R = b.numberOfChannels > 1 ? b.getChannelData(1) : L, step = b.sampleRate / FPS, cnt = Math.floor(b.length / step);
  const out = new Uint8Array(cnt * 2), re = new Float32Array(N), im = new Float32Array(N), sm = new Float32Array(N / 2), w = new Float32Array(N), K = Math.pow(0.75, 60 / FPS);
  for (let i = 0; i < N; i++) w[i] = (0.42 - 0.5 * Math.cos(2 * Math.PI * i / N) + 0.08 * Math.cos(4 * Math.PI * i / N)) / N;
  let brk = performance.now();
  for (let k = 0; k < cnt; k++) {
    const s = Math.floor(k * step) - N; im.fill(0);
    for (let i = 0; i < N; i++) { const q = s + i; re[i] = q < 0 ? 0 : (L[q] + R[q]) / 2 * w[i]; }
    fft(re, im);
    const byte = (i) => { sm[i] = K * sm[i] + (1 - K) * Math.hypot(re[i], im[i]); const d = 20 * Math.log10(sm[i] + 1e-12); return Math.min(255, Math.max(0, (d + 100) / 70 * 255)); };
    let a = 0, t = 0; for (let i = 0; i < 7; i++) a += byte(i); for (let i = 46; i < 186; i++) t += byte(i);
    out[k * 2] = a / 7; out[k * 2 + 1] = Math.min(255, t / 140 * 1.6);
    if (performance.now() - brk > 40) { $('title').textContent = '바늘 계산 중 ' + Math.round(k / cnt * 100) + '%'; await new Promise((r) => setTimeout(r)); brk = performance.now(); }
  }
  return out;
}

async function useFile(f, keep) {
  err = ''; file = f; levels = null; $('play').disabled = true; $('a1').pause(); $('a2').pause();
  if (url) URL.revokeObjectURL(url);
  url = URL.createObjectURL(f); $('a1').src = url; $('a2').src = url;
  if (keep) { try { await store(f); kept = '됨'; } catch (e) { kept = '안 됨(' + e.name + ')'; } }
  const t = performance.now();
  try { levels = await analyse(f); calc = ((performance.now() - t) / 1000).toFixed(1) + '초'; } catch (e) { calc = '안 됨(' + (e.name || e) + ')'; }
  $('title').textContent = f.name; $('play').disabled = false; draw();
}

// ── 재생 ──
function setup1() {
  if (ac) return;
  ac = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' });
  an = ac.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.75; buf = new Uint8Array(an.frequencyBinCount);
  ac.createMediaElementSource($('a1')).connect(an); an.connect(ac.destination);
}
function play() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 옛 아이폰 */ }
  if (st.m === 1) { setup1(); if (ac.state !== 'running') ac.resume().catch(() => {}); } else if (ac && ac.state === 'running') ac.suspend().catch(() => {});
  au().play().catch((e) => { err = '재생 오류: ' + e.name; draw(); });
}
if (navigator.mediaSession) {
  const h = (k, f) => { try { navigator.mediaSession.setActionHandler(k, f); } catch (e) { /* 지원 안 함 */ } };
  h('play', () => { st.btn = (st.btn || 0) + 1; play(); }); h('pause', () => { st.btn = (st.btn || 0) + 1; au().pause(); });
}
for (const id of ['a1', 'a2']) {
  $(id).onplay = () => { if (navigator.mediaSession && window.MediaMetadata) { navigator.mediaSession.metadata = new MediaMetadata({ title: file ? file.name : '', artist: '레트로 앰프' }); navigator.mediaSession.playbackState = 'playing'; } draw(); };
  $(id).onpause = () => { if (navigator.mediaSession) navigator.mediaSession.playbackState = 'paused'; draw(); };
  $(id).onerror = () => { if ($(id).getAttribute('src')) { err = '이 파일은 틀 수 없습니다'; draw(); } };
}

// ── 화면을 벗어난 동안 음악이 얼마나 나아갔나 ──
let out = null;
document.addEventListener('visibilitychange', () => {
  const a = au(), now = Date.now();
  if (document.hidden) { out = a.paused ? null : { at: now, t: a.currentTime, c: ac ? ac.currentTime : 0, btn: st.btn || 0 }; return; }
  if (!out) return;
  const gone = (now - out.at) / 1000, d = a.duration || 0; let moved = a.currentTime - out.t; if (moved < -1 && d) moved += d * Math.ceil(-moved / d);
  const heard = st.m === 1 ? Math.min(moved, ac.currentTime - out.c) : moved, full = !d || gone < d;
  const ok = heard > gone * 0.9 - 1.5;
  $('log').textContent = `방식 ${st.m}: 화면 밖 ${gone.toFixed(0)}초 동안 음악은 ${Math.max(0, heard).toFixed(0)}초 나아감 → ${!full ? '곡보다 오래 나가 있어 판단 못 함' : ok ? '이어진 것으로 보임' : '중간에 멈춤'}` + (a.paused ? '\n돌아왔을 때 멈춰 있음' : '') + (st.m === 1 ? '\n소리 장치: ' + ac.state : '') + ((st.btn || 0) > out.btn ? '\n잠금 화면 버튼이 눌림' : '');
  out = null;
  if (st.m === 1 && !a.paused && ac.state !== 'running') ac.resume().catch(() => {});
  draw();
});

// ── 바늘 ──
let nb = 0, nt = 0, glow = 0, lastTxt = '';
function frame() {
  requestAnimationFrame(frame);
  const a = au(); let b = 0, t = 0;
  if (!a.paused) {
    if (st.m === 1 && an) { an.getByteFrequencyData(buf); for (let i = 0; i < 7; i++) b += buf[i]; for (let i = 46; i < 186; i++) t += buf[i]; b /= 7 * 255; t = Math.min(1, t / 140 / 255 * 1.6); }
    else if (levels) { const x = Math.min(levels.length / 2 - 1, a.currentTime * FPS), i = Math.floor(x), j = Math.min(i + 1, levels.length / 2 - 1), k = x - i; if (i >= 0) { b = (levels[i * 2] * (1 - k) + levels[j * 2] * k) / 255; t = (levels[i * 2 + 1] * (1 - k) + levels[j * 2 + 1] * k) / 255; } }
  }
  nb = a.paused ? nb * 0.9 : b; nt = a.paused ? nt * 0.9 : t; glow += ((nb + nt) / 2 - glow) * 0.08;
  $('needle-bass').style.transform = `rotate(${nb * 130 - 65}deg)`; $('needle-treble').style.transform = `rotate(${nt * 130 - 65}deg)`;
  $('glow-bass').style.opacity = $('glow-treble').style.opacity = 0.12 + glow * 0.75;
  const s = fmt(a.currentTime) + ' / ' + fmt(a.duration); if (s !== lastTxt) $('time').textContent = lastTxt = s;
}

function draw() {
  document.querySelectorAll('#modes button').forEach((b) => { b.classList.toggle('on', +b.dataset.m === st.m); b.setAttribute('aria-pressed', +b.dataset.m === st.m); });
  $('play').textContent = au().paused ? '재생' : '멈춤';
  $('grid').innerHTML = ASK.map((q, i) => '<tr><th>' + q + '</th>' + [1, 2].map((m) => { const v = st.r[m + '-' + i] || ''; return `<td><button data-k="${m}-${i}" class="${v === '○' ? 'y' : v ? 'n' : ''}" aria-label="방식 ${m} ${q} ${v || '안 적음'}">${v || '–'}</button></td>`; }).join('') + '</tr>').join('');
  const home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  $('info').textContent = ['연 곳: ' + (home ? '홈 화면' : '브라우저') + ' · 곡 저장: ' + kept, '바늘 계산: ' + (calc || '아직') + (file ? ' · ' + (file.size / 1048576).toFixed(1) + 'MB' : ''), '소리 방식 지원: ' + (navigator.audioSession ? '됨' : '안 됨') + ' · 잠금 화면 버튼: ' + (st.btn || 0) + '번', err].filter(Boolean).join('\n');
}
$('pick').onclick = () => $('file').click();
$('file').onchange = (e) => { const f = e.target.files[0]; e.target.value = ''; if (f) { $('title').textContent = '읽는 중'; useFile(f, true).catch((x) => { err = '곡 읽기 오류: ' + x.name; draw(); }); } };
$('modes').onclick = (e) => { const b = e.target.closest('button'); if (!b || +b.dataset.m === st.m) return; const t = au().currentTime; au().pause(); st.m = +b.dataset.m; if (file) { try { au().currentTime = t; } catch (x) { /* 아직 못 옮김 */ } } save(); draw(); };
$('play').onclick = () => { if (au().paused) play(); else au().pause(); };
$('grid').onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const v = st.r[b.dataset.k]; st.r[b.dataset.k] = v === '○' ? '✕' : v ? '' : '○'; save(); draw(); };
draw(); frame();
restore().then((f) => { if (f && !file) { kept = '됨 (다시 열어도 남음)'; useFile(f, false); } }).catch((e) => { kept = '안 됨(' + e.name + ')'; draw(); });
