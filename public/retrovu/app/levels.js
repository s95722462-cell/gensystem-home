'use strict';
// ── 바늘 미리 계산: 분석 장치(1024칸·44.1kHz)와 같은 눈금이 되게 512칸·22.05kHz, 1초에 20번 ──
const FPS = 20, N = 512, RATE = 22050;
function fft(re, im) {
  for (let i = 1, j = 0; i < N; i++) { let b = N >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
  for (let len = 2; len <= N; len <<= 1) {
    const a = -2 * Math.PI / len, h = len >> 1;
    for (let k = 0; k < h; k++) { const wr = Math.cos(a * k), wi = Math.sin(a * k); for (let i = k; i < N; i += len) { const j = i + h, xr = re[j] * wr - im[j] * wi, xi = re[j] * wi + im[j] * wr; re[j] = re[i] - xr; im[j] = im[i] - xi; re[i] += xr; im[i] += xi; } }
  }
}
/** @returns 1초에 20번, [저음, 고음] 0~255. 못 읽는 파일이면 예외 */
async function analyse(f, onPct) {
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
    if (performance.now() - brk > 40) { if (onPct) onPct(Math.round(k / cnt * 100)); await new Promise((r) => setTimeout(r)); brk = performance.now(); }
  }
  return out;
}
