// 지팡이 끝 찾기. 좌표는 거울처럼 뒤집은 영상 기준 0~1.
export function hsv(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  let h = 0;
  if (d) h = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, mx ? d / mx : 0, mx / 255];
}
const CORE = 0.62;
const dh = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

export class ColorTracker {
  constructor(color) { this.color = ['h', 's', 'v'].every(k => Number.isFinite(color?.[k])) ? color : null; this.c = document.createElement('canvas'); this.x = this.c.getContext('2d', { willReadFrequently: true }); this.last = null; this.miss = 0; }
  #grab(video) {
    const a = video.videoWidth / video.videoHeight, w = Math.round(a > 1 ? 208 : 156), h = Math.round(w / a);
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.x.setTransform(-1, 0, 0, 1, w, 0); this.x.drawImage(video, 0, 0, w, h);
    return this.x.getImageData(0, 0, w, h);
  }
  // 화면에서 누른 곳의 색을 등록한다
  pick(video, px, py) {
    const { data, width: w, height: h } = this.#grab(video), all = [];
    const cx = Math.round(px * w), cy = Math.round(py * h);
    for (let y = Math.max(0, cy - 3); y <= Math.min(h - 1, cy + 3); y++) for (let x = Math.max(0, cx - 3); x <= Math.min(w - 1, cx + 3); x++) {
      const i = (y * w + x) * 4; all.push(hsv(data[i], data[i + 1], data[i + 2]));
    }
    // 배경이 조금 섞여도 스티커 색이 잡히도록 가장 선명한 절반만 쓴다
    all.sort((a, b) => b[1] * b[2] - a[1] * a[2]); const top = all.slice(0, Math.ceil(all.length / 2));
    const r = top.reduce((s, q) => [s[0] + Math.cos(q[0] * Math.PI / 180), s[1] + Math.sin(q[0] * Math.PI / 180)], [0, 0]);
    const mean = k => top.reduce((s, q) => s + q[k], 0) / top.length;
    this.color = { a: 0, h: (Math.atan2(r[1], r[0]) * 180 / Math.PI + 360) % 360, s: mean(1), v: mean(2) }; this.last = null;
    // 누른 덩어리의 크기를 기억하고, 그 밖에 이미 비슷한 색인 곳은 배경으로 표시해 둔다
    this.back = null; const n = w * h, m = this.#mask(data, n), any = Uint8Array.from(m, q => q > 0 ? 1 : 0), all2 = this.#find(m, w, h);
    const me = all2.map(q => ({ q, d: Math.hypot(q.x - px, q.y - py) - (q.core ? 0.03 : 0) })).sort((p, q) => p.d - q.d)[0]?.q;
    const back = new Uint8Array(n), R = me ? 2.2 * Math.sqrt(me.a / Math.PI) + 2 : 0; let same = 0;
    for (let i = 0; i < n; i++) if (any[i]) { same++; const x = i % w; if (!me || Math.hypot(x - me.x * w, (i - x) / w - me.y * h) > R) back[i] = 1; }
    this.back = back; if (me) { this.color.a = me.a / n; this.last = me; }
    const share = same / n;
    const warn = this.color.s < 0.35 || this.color.v < 0.2 ? 'pale' : share > 0.06 ? 'many' : '';          // 글은 lang/*.js의 cam에 있다
    return { ...this.color, share, warn };
  }
  // 0이면 다른 색, 1에 가까울수록 등록한 색 그대로
  #match(d, i) {
    const [h, s, v] = hsv(d[i], d[i + 1], d[i + 2]), c = this.color, e = dh(h, c.h);
    if (e > 18 || s < Math.max(0.24, c.s * 0.5) || v < Math.max(0.16, c.v * 0.38)) return 0;
    return Math.min(1, s / c.s) * Math.min(1, 0.35 + 0.65 * v / c.v) * (1 - e / 40);
  }
  #mask(data, n) {
    if (this.m?.length !== n) { this.m = new Float32Array(n); this.q = new Int32Array(n); }
    for (let i = 0; i < n; i++) this.m[i] = this.#match(data, i * 4);
    return this.m;
  }
  // 색이 뚜렷한 중심부를 먼저 따로 묶는다. 비슷한 색 배경과 겹쳐도 스티커만 골라내기 위해서다
  #find(m, w, h) {
    const core = Float32Array.from(m, q => q > CORE ? q : 0);
    return this.#blobs(core, w, h).map(q => ({ ...q, core: true })).concat(this.#blobs(m, w, h));
  }
  #blobs(m, w, h) {
    const out = [], back = this.back?.length === w * h ? this.back : null, Q = this.q;
    for (let s = 0; s < m.length; s++) {
      if (!m[s]) continue;
      let sum = 0, sx = 0, sy = 0, old = 0, head = 0, tail = 0; Q[tail++] = s; let g = m[s]; m[s] = 0; const W = [g];
      while (head < tail) {
        const p = Q[head], x = p % w, y = (p - x) / w; g = W[head++]; sum += g; sx += x * g; sy += y * g; if (back?.[p]) old++;
        for (let yy = Math.max(0, y - 1); yy <= Math.min(h - 1, y + 1); yy++) for (let xx = Math.max(0, x - 1); xx <= Math.min(w - 1, x + 1); xx++) {
          const k = yy * w + xx; if (m[k]) { Q[tail++] = k; W.push(m[k]); m[k] = 0; }
        }
      }
      if (tail >= 3) out.push({ x: (sx / sum + .5) / w, y: (sy / sum + .5) / h, a: tail, q: sum / tail, old: old / tail });
    }
    return out;
  }
  update(video) {
    if (!this.color || !video.videoWidth) return null;
    const { data, width: w, height: h } = this.#grab(video), n = w * h, a0 = Math.max(6, (this.color.a || 0.004) * n);
    let best = null, bs = 0;
    for (const c of this.#find(this.#mask(data, n), w, h)) {
      // 색이 정확할수록, 크기가 비슷할수록, 직전 위치에 가까울수록 높은 점수
      const near = this.last ? 0.25 + 0.75 * Math.exp(-Math.hypot(c.x - this.last.x, c.y - this.last.y) / 0.2) : 1;
      const size = Math.sqrt(Math.min(1, c.a / a0)) * (c.a > a0 * 6 ? 0.3 : 1), v = c.q ** 3 * size * near * (1 - 0.7 * c.old);
      if (v > bs) { bs = v; best = c; }
    }
    if (bs < 0.02) best = null;
    if (best) { this.last = best; this.miss = 0; } else if (++this.miss > 12) this.last = null;
    return best;
  }
}

const MP = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21';
export class FingerTracker {
  async load() {
    const v = await import(`${MP}/vision_bundle.mjs`);
    const files = await v.FilesetResolver.forVisionTasks(`${MP}/wasm`);
    const make = delegate => v.HandLandmarker.createFromOptions(files, { baseOptions: { modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task', delegate }, runningMode: 'VIDEO', numHands: 1 });
    try { this.h = await make('GPU'); } catch { this.h = await make('CPU'); }
  }
  update(video, now) {
    if (!this.h || !video.videoWidth) return null;
    if (video.currentTime === this.vt) return this.last;
    this.vt = video.currentTime;
    const p = this.h.detectForVideo(video, now).landmarks?.[0]?.[8];
    return this.last = p ? { x: 1 - p.x, y: p.y } : null;
  }
}

// 떨림은 줄이고 빠른 움직임은 그대로 따라간다
export class Smooth {
  reset() { this.p = null; }
  push(q) {
    if (!this.p) return this.p = { ...q };
    const d = Math.hypot(q.x - this.p.x, q.y - this.p.y), k = Math.min(1, 0.32 + d * 22);
    return this.p = { x: this.p.x + (q.x - this.p.x) * k, y: this.p.y + (q.y - this.p.y) * k };
  }
}
