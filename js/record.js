// 내 목소리로 주문 녹음하기. 녹음은 이 기기(IndexedDB)에만 저장한다.
import { context, setMine, duck } from './audio.js';
import { lang } from './lang.js';

const DB = 'spell-practice', T = 'voice', RATE = 32000, MAX = 5000;
let dbp = null, cache = {}; export const have = new Set();
// 같은 주문도 언어마다 따로 녹음한다. 한국어 녹음의 이름은 예전 그대로 둔다
const key = id => lang === 'ko' ? id : `${lang}:${id}`; export const got = id => have.has(key(id));
const db = () => dbp ||= new Promise((ok, no) => { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(T); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const once = (mode, f) => db().then(d => new Promise((ok, no) => { const t = d.transaction(T, mode), q = f(t.objectStore(T)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error); }));
const run = (mode, f) => once(mode, f).catch(() => { dbp = null; return once(mode, f); });          // 다른 앱에 다녀온 뒤에는 저장소와 연결이 끊겨 있을 수 있다. 한 번 다시 연다
export async function list() { try { for (const k of await run('readonly', s => s.getAllKeys())) have.add(k); } catch {} return have; }
export async function clear() { cache = {}; have.clear(); try { await run('readwrite', s => s.clear()); } catch {} }
export async function mine(id, ac) {
  id = key(id); if (cache[id]) return cache[id]; if (!have.has(id)) return null;
  try { const r = await run('readonly', s => s.get(id)); if (!r) return null; const p = new Int16Array(r.pcm), b = ac.createBuffer(1, p.length, r.rate), x = b.getChannelData(0); for (let i = 0; i < p.length; i++) x[i] = p[i] / 32767; return cache[id] = b; } catch { return null; }
}
setMine(mine);

// 앞뒤의 조용한 부분을 잘라 내고 크기를 고르게 맞춘다. 말소리가 없으면 null
export function trim(x, rate) {
  const n = Math.round(rate * .02), e = []; for (let i = 0; i + n <= x.length; i += n) { let s = 0; for (let j = i; j < i + n; j++) s += x[j] * x[j]; e.push(Math.sqrt(s / n)); }
  const top = Math.max(...e, 0), base = [...e].sort((a, b) => a - b)[Math.floor(e.length * .15)] || 0, cut = Math.max(top * .09, base * 2.2, .004); if (top < .012 || top < base * 3) return null;
  let a = e.findIndex((v, i) => v > cut && e[i + 1] > cut), b = e.length - 1; while (b > a && !(e[b] > cut && e[b - 1] > cut)) b--; if (a < 0 || b - a < 6) return null;
  const s = Math.max(0, a * n - Math.round(rate * .06)), t = Math.min(x.length, (b + 1) * n + Math.round(rate * .16)), y = x.slice(s, t); let hp = 0, px = 0; const k = Math.exp(-2 * Math.PI * 75 / rate); for (let i = 0; i < y.length; i++) { const v = y[i]; hp = k * (hp + v - px); px = v; y[i] = hp; }
  let sum = 0, c = 0, pk = 0; for (const v of y) { const q = Math.abs(v); pk = Math.max(pk, q); if (q > cut * .5) { sum += v * v; c++; } } const g = Math.min(.92 / (pk || 1) * 1.6, .17 / (Math.sqrt(sum / (c || 1)) || 1)); const f = Math.round(rate * .012);
  for (let i = 0; i < y.length; i++) { let v = y[i] * g; v = Math.tanh(v * 1.1) / Math.tanh(1.1) * .92; y[i] = v * Math.min(1, i / f, (y.length - 1 - i) / f); } return y;
}
let live = null, turn = 0;          // turn: 마이크를 켜는 사이에 그만두었는지 가려낸다
export function stop() { live?.finish(); }
export function cancel() { turn++; if (live) { live.drop = true; live.finish(); } }
// 녹음한다. onlevel(0~1)로 소리 크기를 알려 주고, 말이 끝나면 스스로 멈춘다
export async function record(spell, onlevel) {
  const id = key(spell); cancel(); const call = turn; if (!navigator.mediaDevices?.getUserMedia) throw { name: 'Insecure' };
  const st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); if (call !== turn) { st.getTracks().forEach(t => t.stop()); return null; } const ac = context(); duck('rec', .0);
  const src = ac.createMediaStreamSource(st), an = ac.createAnalyser(); an.fftSize = 1024; src.connect(an); const chunks = [], mr = window.MediaRecorder ? new MediaRecorder(st) : null; if (!mr) { st.getTracks().forEach(t => t.stop()); duck('rec'); throw { name: 'NoRecorder' }; }
  const buf = new Float32Array(1024), t0 = performance.now(); let heard = 0, quiet = 0, top = .02, raf = 0;
  const me = live = { id, drop: false, finish() { if (mr.state !== 'inactive') mr.stop(); } }; mr.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const watch = () => { an.getFloatTimeDomainData(buf); let s = 0; for (const v of buf) s += v * v; const r = Math.sqrt(s / buf.length); top = Math.max(top * .9995, r); onlevel?.(Math.min(1, r * 5)); const now = performance.now(); if (r > Math.max(.02, top * .22)) { heard = now; quiet = 0; } else if (heard) quiet = now - heard; if (now - t0 > MAX || (heard && quiet > 1000 && now - t0 > 900)) return me.finish(); raf = requestAnimationFrame(watch); };
  try {
    await new Promise((ok, no) => { mr.onstop = ok; mr.onerror = no; mr.start(100); raf = requestAnimationFrame(watch); });
    if (me.drop) return null; const b = await new Promise((ok, no) => new Blob(chunks, { type: mr.mimeType }).arrayBuffer().then(a => ac.decodeAudioData(a, ok, no)));
    const off = new OfflineAudioContext(1, Math.max(1, Math.ceil(b.duration * RATE)), RATE), s = off.createBufferSource(); s.buffer = b; s.connect(off.destination); s.start(); const x = trim((await off.startRendering()).getChannelData(0), RATE); if (!x) throw { name: 'Silent' };
    const pcm = new Int16Array(x.length); for (let i = 0; i < x.length; i++) pcm[i] = Math.max(-1, Math.min(1, x[i])) * 32767; if (me.drop) return null; delete cache[id]; await run('readwrite', s => s.put({ rate: RATE, pcm: pcm.buffer }, id)); have.add(id); return x.length / RATE;
  } finally { cancelAnimationFrame(raf); src.disconnect(); st.getTracks().forEach(t => t.stop()); duck('rec'); if (live === me) live = null; onlevel?.(0); }
}
