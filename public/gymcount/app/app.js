// 운동 카운터 웹판 (한국어). 화면과 세는 규칙은 안드로이드 앱(D:\gymcount_app)과 같다.
'use strict';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text, fn) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; if (fn) e.onclick = fn; if (tag === 'button') e.type = 'button'; return e; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const PRESETS = ['스쿼트', '푸시업', '윗몸일으키기', '런지', '버피', '턱걸이', '레그레이즈', '덤벨 컬'];
const PLAY = 'https://play.google.com/store/apps/details?id=kr.co.gensystem.gymcount';

// ── 저장 (이 기기 안에만) ──────────────────────────────
const KEY = 'gymcount';
const D = { items: [{ n: '스쿼트', r: 20, s: 3, c: 3, x: null }, { n: '푸시업', r: 15, s: 3, c: 3, x: null }], lead: 5, rest: 45, log: {}, voice: null, tip: false };
try {
  const m = JSON.parse(localStorage.getItem(KEY));
  if (m && Array.isArray(m.items)) Object.assign(D, m);
  localStorage.removeItem('gymcount-sound-test');
} catch (e) { /* 처음이거나 저장을 막아 둔 브라우저 */ }
function save() {
  const ks = Object.keys(D.log).sort();
  while (ks.length > 60) delete D.log[ks.shift()];
  try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* 저장이 막혀 있어도 운동은 된다 */ }
}
const today = () => { const d = new Date(), p = (x) => String(x).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
function addLog(name, n) { const d = D.log[today()] || (D.log[today()] = {}); d[name] = (d[name] || 0) + n; save(); }

// ── 소리: 아이폰 시험에서 고른 「방식 3」(무음 스위치를 켜도 남) ──
const synth = window.speechSynthesis;
const U = ['', '하나', '둘', '셋', '넷', '다섯', '여섯', '일곱', '여덟', '아홉'];
const T = ['', '열', '스물', '서른', '마흔', '쉰', '예순', '일흔', '여든', '아흔'];
const numWord = (n) => (n > 0 && n < 100 ? T[Math.floor(n / 10)] + U[n % 10] : String(n));
let ac = null, mute = 0, keepU = null;
const voices = () => (synth ? synth.getVoices().filter((v) => /^ko/i.test(v.lang)) : []);
/** 반드시 누른 순간에 부른다 — 아이폰은 그때 낸 소리부터 허락한다. */
function wakeSound(fresh) {
  mute = 0;
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* 옛 아이폰 */ }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (fresh && ac) { try { ac.close(); } catch (e) { /* 이미 닫힘 */ } ac = null; }
  if (!ac || ac.state === 'closed') ac = new AC();
  if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => {}); }
}
function say(text) {
  if (!synth) { mute = 9; return; }
  if (synth.speaking || synth.pending) synth.cancel();
  const u = new SpeechSynthesisUtterance(text), vs = voices();
  const v = vs.find((x) => x.voiceURI === D.voice) || vs.find((x) => x.localService) || vs[0];
  u.lang = 'ko-KR'; if (v) u.voice = v; u.rate = 1.15;
  mute++; u.onstart = () => { mute = 0; };   // 연달아 시작되지 않으면 화면에 알린다
  synth.speak(u); keepU = u;                 // 사파리는 참조가 없으면 도중에 지우는 일이 있다
}
const hush = () => { if (synth) synth.cancel(); };
function beep(long) {
  if (!ac || ac.state !== 'running') return;
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, d = long ? 0.5 : 0.12;
  o.frequency.value = long ? 880 : 660;
  g.gain.setValueAtTime(0.35, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d);
}
let lock = null, wantLock = false;
async function keepOn(on) {
  wantLock = on;
  if (!on) { if (lock) { lock.release().catch(() => {}); lock = null; } return; }
  if (!navigator.wakeLock) return;
  try { const l = await navigator.wakeLock.request('screen'); if (wantLock) { if (lock && lock !== l) lock.release().catch(() => {}); lock = l; } else l.release().catch(() => {}); } catch (e) { /* 절전 중 등 */ }
}

// ── 메트로놈: 추를 위로 끌면 느려지고 아래로 끌면 빨라진다 ──
const MIN = 1, MAX = 10;
const snap = (p) => Math.round((MIN + p * (MAX - MIN)) * 2) / 2;
class Metro {
  constructor(cv, o) {           // o: sec(), count(), running(), onSec(v), onBeat()
    this.cv = cv; this.o = o; this.phase = 0; this.beats = 0; this.last = 0; this.p = (o.sec() - MIN) / (MAX - MIN);
    let y = null;
    const set = (p) => { const a = snap(this.p); this.p = clamp(p, 0, 1); const b = snap(this.p); if (a !== b) { o.onSec(b); this.aria(); } };
    cv.onpointerdown = (e) => { y = e.clientY; try { cv.setPointerCapture(e.pointerId); } catch (x) { /* 무시 */ } };
    cv.onpointermove = (e) => { if (y === null) return; const d = e.clientY - y; y = e.clientY; set(this.p - d / (cv.clientHeight * 0.78 * 0.62)); };
    cv.onpointerup = cv.onpointercancel = () => { y = null; };
    cv.onkeydown = (e) => { const k = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (k) { e.preventDefault(); set(this.p + k * 0.5 / (MAX - MIN)); } };
    cv.tabIndex = 0; cv.setAttribute('role', 'slider'); cv.setAttribute('aria-label', '세는 속도'); cv.setAttribute('aria-valuemin', MIN); cv.setAttribute('aria-valuemax', MAX);
    this.aria(); this.loop = this.loop.bind(this); this.raf = requestAnimationFrame(this.loop);
  }
  aria() { this.cv.setAttribute('aria-valuenow', this.o.sec()); this.cv.setAttribute('aria-valuetext', this.o.sec().toFixed(1) + '초에 한 번'); }
  reset() { this.phase = 0; this.beats = 0; this.p = (this.o.sec() - MIN) / (MAX - MIN); this.aria(); }
  stop() { cancelAnimationFrame(this.raf); this.dead = true; }
  loop() {
    if (this.dead) return;
    const now = performance.now(), dt = this.last ? (now - this.last) / 1000 : 0; this.last = now;
    if (this.o.running()) {
      this.phase += dt / this.o.sec();
      if (Math.floor(this.phase) > this.beats) { this.beats = Math.floor(this.phase); this.o.onBeat(); }
    }
    if (!this.cv.hidden) this.draw();
    if (!this.dead) this.raf = requestAnimationFrame(this.loop);
  }
  draw() {
    const cv = this.cv, w = cv.clientWidth, h = cv.clientHeight, k = window.devicePixelRatio || 1;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) { cv.width = Math.round(w * k); cv.height = Math.round(h * k); }
    const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, w, h);
    const cx = w / 2, by = h * 0.94, rod = h * 0.78, bw = Math.min(w * 0.62, rod * 0.62), tw = bw * 0.3, top = by - rod * 0.92;
    const line = (x1, y1, x2, y2, col, lw) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = col; c.lineWidth = lw; c.lineCap = 'round'; c.stroke(); };
    c.beginPath(); c.moveTo(cx - bw / 2, by); c.lineTo(cx - tw / 2, top); c.lineTo(cx + tw / 2, top); c.lineTo(cx + bw / 2, by); c.closePath();
    c.fillStyle = '#20252d'; c.fill(); c.strokeStyle = '#39414e'; c.lineWidth = 3; c.stroke();
    for (let i = 0; i <= 9; i++) { const y = by - rod * (0.25 + 0.62 * i / 9); line(cx - 14, y, cx + 14, y, '#4a5362', 2); }
    const F = '-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif';
    c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#9aa4b2'; c.font = '15px ' + F;
    c.fillText('빠르게', cx + bw / 2 + 8, by - rod * 0.25); c.fillText('느리게', cx + bw / 2 + 8, by - rod * 0.87);
    c.save(); c.translate(cx, by); c.rotate(-Math.cos(this.phase * 2 * Math.PI) * 0.42);
    line(0, 0, 0, -rod, '#fff', 6);
    const r = rod * (0.25 + 0.62 * this.p), wr = Math.max(30, rod * 0.11), rw = wr * 2.3, rh = wr * 1.7, q = wr * 0.4;
    c.beginPath(); c.moveTo(-rw / 2 + q, -r - rh / 2);
    c.arcTo(rw / 2, -r - rh / 2, rw / 2, -r + rh / 2, q); c.arcTo(rw / 2, -r + rh / 2, -rw / 2, -r + rh / 2, q); c.arcTo(-rw / 2, -r + rh / 2, -rw / 2, -r - rh / 2, q); c.arcTo(-rw / 2, -r - rh / 2, rw / 2, -r - rh / 2, q);
    c.closePath(); c.fillStyle = this.o.running() ? '#ff8a3d' : '#8a93a1'; c.fill();
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.font = '900 ' + wr * 1.1 + 'px ' + F; c.fillText(String(this.o.count()), 0, -r + wr * 0.05);
    c.restore(); c.beginPath(); c.arc(cx, by, 12, 0, 7); c.fillStyle = '#fff'; c.fill();
  }
}

// ── 뒤로 가기(밀어서 뒤로)로 창과 운동 화면이 닫히게 ──
let onBack = null;
function opened(close) { onBack = close; history.pushState({ gym: 1 }, ''); }
const goBack = () => { if (onBack) history.back(); };
window.addEventListener('popstate', () => { const f = onBack; onBack = null; if (f) f(); });

// ── 첫 화면 ────────────────────────────────────────────
function stepper(host, label, value, ds, fn) {
  host.textContent = '';
  if (label) host.append(el('span', '', label));
  const mk = (d) => { const b = el('button', '', (d > 0 ? '+' : '−') + Math.abs(d), () => fn(d)); b.setAttribute('aria-label', (label || '쉬기') + ' ' + (d > 0 ? '늘리기 ' : '줄이기 ') + Math.abs(d)); return b; };
  ds.filter((d) => d < 0).forEach((d) => host.append(mk(d)));
  host.append(el('b', '', value));
  ds.filter((d) => d > 0).forEach((d) => host.append(mk(d)));
}
const restText = (x) => (x === 0 ? '쉬지 않음' : x + '초 쉬기');
function drawHome() {
  const log = Object.entries(D.log[today()] || {});
  $('today').textContent = log.length ? '오늘: ' + log.map(([k, v]) => k + ' ' + v).join(' · ') : '오늘은 아직 기록이 없습니다';
  const box = $('list'), y = box.scrollTop; box.textContent = '';
  if (!D.items.length) box.append(el('p', 'empty', '「운동 추가」로 할 운동을 넣어 주세요'));
  D.items.forEach((e, i) => {
    const c = el('div', 'card'), top = el('div', 'top'), info = el('div'), acts = el('div', 'acts');
    info.append(el('div', 'name', (i + 1) + '. ' + e.n), el('div', 'sum', `${e.r}회 × ${e.s}세트 · ${e.c.toFixed(1)}초에 한 번` + (e.x == null ? '' : ` · 쉬기 ${e.x}초`)));
    top.append(info, el('button', 'only', '이것만', () => startRun([e])));
    const mv = (d) => () => { const j = i + d; if (j < 0 || j >= D.items.length) return; [D.items[i], D.items[j]] = [D.items[j], D.items[i]]; save(); drawHome(); };
    acts.append(el('button', 'txt', '고치기', () => openEditor(i)), el('button', 'txt', '위로', mv(-1)), el('button', 'txt', '아래로', mv(1)),
      el('button', 'del', '빼기', () => { D.items.splice(i, 1); save(); drawHome(); }));
    c.append(top, acts); box.append(c);
  });
  box.scrollTop = y;
  stepper($('st-lead'), '시작 누르고', D.lead + '초 후 시작', [-1, 1], (d) => { D.lead = clamp(D.lead + d, 1, 60); save(); drawHome(); });
  stepper($('st-rest'), '공통 쉬기', restText(D.rest), [-5, 5], (d) => { D.rest = clamp(D.rest + d, 0, 600); save(); drawHome(); });
  $('b-all').disabled = !D.items.length;
}
function drawTip() {
  const ua = navigator.userAgent, home = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1), android = /Android/.test(ua);
  if (D.tip || home || !(ios || android)) return;
  const s = el('span');
  if (ios) s.innerHTML = '공유 버튼 <svg viewBox="0 0 18 20" aria-hidden="true"><path d="M9 13V2M5.5 5 9 1.5 12.5 5M5 8H2.5v10.5h13V8H13"/></svg> → 「홈 화면에 추가」를 누르면 앱처럼 쓸 수 있습니다. 기록은 추가한 뒤부터 새로 쌓입니다.';
  else { s.append('안드로이드는 Play 스토어 앱이 더 편합니다. '); const a = el('a', '', '앱 받기'); a.href = PLAY; s.append(a); }
  $('tip').append(s, el('button', 'txt', '닫기', () => { D.tip = true; save(); $('tip').hidden = true; }));
  $('tip').hidden = false;
}

// ── 아래에서 올라오는 창 ───────────────────────────────
let sheetEnd = null;
function openSheet(okText, onOk, onEnd) {
  $('s-body').textContent = ''; $('s-body').scrollTop = 0; $('s-ok').textContent = okText; $('s-ok').onclick = () => { onOk(); goBack(); };
  sheetEnd = onEnd || null; $('shade').hidden = false;
  opened(() => { $('shade').hidden = true; if (sheetEnd) sheetEnd(); sheetEnd = null; drawHome(); });
  return $('s-body');
}
$('shade').onclick = (e) => { if (e.target === $('shade')) goBack(); };
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('shade').hidden) goBack(); });

function openEditor(i) {
  const isNew = i === undefined, e = isNew ? { n: PRESETS[0], r: 20, s: 3, c: 3, x: null } : { ...D.items[i] };
  let metro;
  const b = openSheet('저장', () => { e.n = e.n.trim() || PRESETS[0]; if (isNew) D.items.push(e); else Object.assign(D.items[i], e); save(); }, () => metro.stop());
  const chips = el('div', 'chips'), lab = el('label', '', '운동 이름(직접 써도 됩니다)'), inp = el('input');
  inp.id = 'e-name'; lab.htmlFor = 'e-name'; inp.maxLength = 20; inp.value = e.n; inp.enterKeyHint = 'done'; inp.autocomplete = 'off';
  const drawChips = () => { chips.textContent = ''; PRESETS.forEach((p) => { const k = el('button', p === e.n ? 'on' : '', p, () => { e.n = inp.value = p; drawChips(); }); k.setAttribute('aria-pressed', p === e.n); chips.append(k); }); };
  inp.oninput = () => { e.n = inp.value; drawChips(); }; inp.onkeydown = (k) => { if (k.key === 'Enter') inp.blur(); };
  const reps = el('div', 'step'), sets = el('div', 'step'), spd = el('div', 'spd'), cv = el('canvas'), rc = el('div', 'chips'), rs = el('div', 'step');
  cv.id = 'e-metro';
  const draw = () => {
    stepper(reps, '횟수', e.r + '회', [-5, -1, 1, 5], (d) => { e.r = clamp(e.r + d, 1, 99); draw(); });
    stepper(sets, '세트', e.s + '세트', [-1, 1], (d) => { e.s = clamp(e.s + d, 1, 10); draw(); });
    spd.textContent = e.c.toFixed(1) + '초에 한 번';
    rc.textContent = '';
    rc.append(el('button', e.x == null ? 'on' : '', `공통 값(${D.rest}초)`, () => { e.x = null; draw(); }), el('button', e.x == null ? '' : 'on', '이 운동만 따로', () => { if (e.x == null) e.x = D.rest; draw(); }));
    rs.hidden = e.x == null;
    if (e.x != null) stepper(rs, '', restText(e.x), [-5, 5], (d) => { e.x = clamp(e.x + d, 0, 600); draw(); });
  };
  drawChips(); draw();
  b.append(el('h2', '', isNew ? '운동 추가' : '운동 고치기'), chips, lab, inp, reps, sets, el('h3', '', '속도'), spd, el('p', 'hint', '추를 위아래로 끌기'), cv, el('h3', '', '쉬기'), rc, rs);
  metro = new Metro(cv, { sec: () => e.c, count: () => e.r, running: () => true, onSec: (v) => { e.c = v; draw(); }, onBeat() {} });
}

function openSettings() {
  const b = openSheet('닫기', () => {}, hush);
  const chips = el('div', 'chips'), warn = el('p', 'warn', '한국어 음성을 찾지 못했습니다. 아이폰 「설정」의 「손쉬운 사용」에서 한국어 음성을 받아 주세요.');
  const draw = () => {
    const vs = voices().slice(0, 8); warn.hidden = vs.length > 0; chips.textContent = '';
    const mk = (uri, text) => { const k = el('button', D.voice === uri ? 'on' : '', text, () => { D.voice = uri; save(); wakeSound(); say('하나, 둘, 셋'); draw(); }); k.setAttribute('aria-pressed', D.voice === uri); chips.append(k); };
    mk(null, '기본'); vs.forEach((v, i) => mk(v.voiceURI, '목소리 ' + (i + 1)));
  };
  draw(); if (synth) synth.onvoiceschanged = () => { if (!$('shade').hidden) draw(); };
  b.append(el('h2', '', '설정'), el('h3', '', '목소리 · 눌러서 들어 보고 고르세요'), warn, chips,
    el('h3', '', '소리'), el('p', 'hint', '무음으로 해 두어도 소리가 납니다. 소리 크기는 옆 버튼으로 맞추세요. 듣던 음악은 멈출 수 있습니다.'),
    el('h3', '', '기록'), el('p', 'hint', '운동 목록과 기록은 이 기기 안에만 저장됩니다. 몸의 움직임을 재지 않으며 의료 기기가 아닙니다.'));
}

// ── 운동 중 ────────────────────────────────────────────
let R = null;
function startRun(q) {
  if (!q.length || R) return;
  wakeSound(); keepOn(true);
  R = { q, xi: 0, set: 1, n: 0, saved: 0, ph: 'lead', left: 0, lastSec: -1, t0: 0, used: 0, paused: false, endT: 0 };
  const r = R, ex = () => r.q[r.xi];
  $('run').hidden = false;
  r.metro = new Metro($('r-metro'), { sec: () => ex().c, count: () => r.n, running: () => !r.paused && r.ph === 'count' && r.n < ex().r, onSec: (v) => { ex().c = v; drawRun(); }, onBeat: beat });
  wait('lead', D.lead, ex().n + ' 준비');
  r.tm = setInterval(tick, 50);
  opened(endRun); drawRun();
}
function endRun() {
  const r = R; if (!r) return;
  clearInterval(r.tm); clearTimeout(r.endT); r.metro.stop(); flush(); R = null; hush(); keepOn(false); save();
  $('run').hidden = true; drawHome();
}
function flush() { if (R.n > R.saved) { addLog(R.q[R.xi].n, R.n - R.saved); R.saved = R.n; } }
const used = () => R.used + (R.paused ? 0 : performance.now() - R.t0);
const remain = () => Math.max(0, R.left - Math.floor(used() / 1000));
function wait(ph, s, text) { Object.assign(R, { ph, left: s, lastSec: -1, used: 0, t0: performance.now() }); say(text); }
function tick() {
  if (R.paused || (R.ph !== 'lead' && R.ph !== 'rest')) return;
  const rem = remain(); if (rem === R.lastSec) return;
  R.lastSec = rem;
  if (rem <= 0) { beep(true); say('시작'); R.ph = 'count'; R.n = R.saved = 0; R.metro.reset(); } else if (rem <= 3) beep(); else if (R.ph === 'rest' && rem === 10) say('십 초 전');
  drawRun();
}
function beat() {
  const ex = R.q[R.xi]; if (R.paused || R.ph !== 'count' || R.n >= ex.r) return;
  R.n++; say(numWord(R.n)); drawRun();
  if (R.n >= ex.r) R.endT = setTimeout(setEnd, 900);
}
function setEnd() {
  if (!R || R.ph !== 'count') return;
  flush();
  const ex = R.q[R.xi], lastSet = R.set >= ex.s;
  if (lastSet && R.xi >= R.q.length - 1) { R.ph = 'done'; beep(true); say('모두 끝났습니다. 수고하셨습니다.'); keepOn(false); return drawRun(); }
  if (lastSet) { R.xi++; R.set = 1; } else R.set++;
  R.n = R.saved = 0;
  const next = lastSet ? '다음은 ' + R.q[R.xi].n : `다음은 ${R.set}세트`, rest = ex.x == null ? D.rest : ex.x;
  if (rest > 0) wait('rest', rest, '쉬는 시간. ' + next); else wait('lead', 3, next);
  drawRun();
}
function pause(on) {
  if (!R || R.ph === 'done' || R.paused === on) return;
  clearTimeout(R.endT);
  if (on) { R.used = used(); R.paused = true; flush(); hush(); } else {
    R.paused = false; R.t0 = performance.now(); wakeSound(); keepOn(true);
    if (R.ph === 'count' && R.n >= R.q[R.xi].r) R.endT = setTimeout(setEnd, 900);
  }
  drawRun();
}
function drawRun() {
  const r = R, ex = r.q[r.xi], waiting = r.ph === 'lead' || r.ph === 'rest', done = r.ph === 'done';
  $('r-name').textContent = ex.n; $('r-prog').textContent = `${r.xi + 1}/${r.q.length}번째 운동 · ${r.set}/${ex.s}세트`;
  $('r-label').textContent = done ? '수고하셨습니다' : r.ph === 'lead' ? '곧 시작합니다' : r.ph === 'rest' ? '쉬는 시간' : `${ex.r}까지 · ${ex.c.toFixed(1)}초에 한 번`;
  $('r-label').className = waiting ? 'wait' : ''; $('r-pause').hidden = !r.paused;
  $('r-metro').hidden = r.ph !== 'count'; $('r-big').hidden = r.ph === 'count';
  $('r-big').textContent = done ? '끝' : waiting ? remain() : ''; $('r-big').className = done ? 'done' : '';
  $('b-skip').hidden = r.ph !== 'rest'; $('b-pause').hidden = done; $('b-pause').textContent = r.paused ? '계속' : '잠시 멈춤';
  $('b-quit').textContent = done ? '돌아가기' : '그만하기'; $('b-quit').className = done ? 'end' : '';
  $('r-sound').hidden = done || mute < 3;
}
$('b-pause').onclick = () => pause(!R.paused);
$('b-quit').onclick = goBack;
$('b-skip').onclick = () => { if (R.ph === 'rest') { R.paused = false; wakeSound(); wait('lead', 3, '준비'); drawRun(); } };
$('r-sound').onclick = () => { wakeSound(true); say('소리 확인'); drawRun(); };
$('b-all').onclick = () => startRun(D.items.slice());
$('b-add').onclick = () => openEditor();
$('b-set').onclick = openSettings;
// 화면을 벗어나면 웹은 멈춘다 → 센 만큼 적어 두고 잠시 멈춤. 돌아와서 「계속」을 누르면 이어진다.
document.addEventListener('visibilitychange', () => { if (document.hidden) pause(true); else if (!R) drawHome(); });
window.addEventListener('pagehide', () => { if (R) flush(); });

if (synth) synth.getVoices();
if (history.state && history.state.gym) history.replaceState(null, '');
drawTip(); drawHome();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
