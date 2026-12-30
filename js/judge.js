// 궤적 판정. 점의 순서를 지키며 비교하므로(DTW) 거꾸로 그리면 다른 동작으로 본다.
import { PLAY, byId } from './spells.js';
import { t as text } from './lang.js';
const N = 64, BAND = 9;
export const PASS = 0.115;   // 이 값보다 가까우면 같은 모양으로 본다

export function resample(p, n = N) {
  const d = [0];
  for (let i = 1; i < p.length; i++) d.push(d[i - 1] + Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y));
  const L = d[d.length - 1], out = [];
  for (let i = 0, j = 0; i < n; i++) {
    const t = L * i / (n - 1);
    while (j < p.length - 2 && d[j + 1] < t) j++;
    const f = d[j + 1] === d[j] ? 0 : (t - d[j]) / (d[j + 1] - d[j]);
    out.push({ x: p[j].x + (p[j + 1].x - p[j].x) * f, y: p[j].y + (p[j + 1].y - p[j].y) * f });
  }
  return out;
}
export function normalize(p) {
  const xs = p.map(q => q.x), ys = p.map(q => q.y);
  const w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys), m = Math.max(w, h) || 1;
  const cx = xs.reduce((a, b) => a + b) / p.length, cy = ys.reduce((a, b) => a + b) / p.length;
  return p.map(q => ({ x: (q.x - cx) / m, y: (q.y - cy) / m }));
}
function dtw(a, b) {
  let prev = new Float64Array(N + 1).fill(1e9), cur = new Float64Array(N + 1); prev[0] = 0;
  for (let i = 1; i <= N; i++) {
    cur.fill(1e9);
    for (let j = Math.max(1, i - BAND); j <= Math.min(N, i + BAND); j++) {
      const c = Math.hypot(a[i - 1].x - b[j - 1].x, a[i - 1].y - b[j - 1].y);
      cur[j] = c + Math.min(prev[j], cur[j - 1], prev[j - 1]);
    }
    [prev, cur] = [cur, prev];
  }
  return prev[N] / N;
}
const rot = (p, a) => { const c = Math.cos(a), s = Math.sin(a); return p.map(q => ({ x: q.x * c - q.y * s, y: q.x * s + q.y * c })); };
const TILT = [0, -6, 6, -12, 12].map(d => d * Math.PI / 180);   // 팔이 조금 기운 것은 봐준다
const best = (u, t) => Math.min(...TILT.map(a => dtw(a ? rot(u, a) : u, t)));

const T = {}, gap = {};
export const forget = id => { delete T[id]; for (const k in gap) if (k.split(' ').includes(id)) delete gap[k]; };       // 연구실에서 동작을 바꾸면 다시 만든다
function form(id) {
  if (T[id]) return T[id];
  const f = normalize(resample(byId[id].pts)), v = { rev: [...f].reverse(), mir: f.map(q => ({ x: -q.x, y: q.y })), flip: f.map(q => ({ x: q.x, y: -q.y })) };
  v.mirrev = [...v.mir].reverse();
  // 원래 동작과 거의 같은 변형(대칭)은 오답 후보가 될 수 없다
  return T[id] = { f, v: Object.entries(v).filter(([, t]) => dtw(f, t) > LIKE) };
}
// 동작이 아주 닮은 주문끼리는 서로 가려내지 않는다. 같은 동작으로 다른 주문이 나갈 수 있기 때문이다
const LIKE = 0.16;
export const gapOf = (a, b) => { const k = a < b ? a + ' ' + b : b + ' ' + a; return a === b ? 0 : gap[k] ??= Math.min(best(form(a).f, form(b).f), best(form(b).f, form(a).f)); }, twins = (a, b) => gapOf(a, b) < LIKE;
const box = p => { const xs = p.map(q => q.x), ys = p.map(q => q.y); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)]; };

export function judge(points, id) {
  if (points.length < 6) return { shape: false, dir: false, score: 0, why: text.judge.short };
  const u = normalize(resample(points)), t = form(id);
  const d = best(u, t.f), score = Math.round(Math.max(0, Math.min(1, 1.12 - d / PASS * 0.42)) * 100);
  let k = null, kd = 1e9;   // 비슷하면 '거꾸로'를 먼저 알려 준다
  for (const [n, q] of t.v) { const e = best(u, q); if (e < kd * (k === 'rev' ? .85 : 1)) { kd = e; k = n; } }
  if (kd < PASS && kd < d) return { shape: true, dir: false, score: Math.min(score, 40), why: text.judge[k], d };
  // 다른 주문에 훨씬 가까우면 그 주문을 한 것으로 본다
  const top = classify(points)[0];
  if (top.d < PASS && top.d < d * 0.82 && !twins(top.id, id)) return { shape: false, dir: null, score: Math.min(score, 50), why: text.judge.closer(byId[top.id].title), d };
  if (d < PASS) return { shape: true, dir: true, score, why: '', d };
  const [uw, uh] = box(u), [tw, th] = box(t.f);
  const why = text.judge[uw / uh > tw / th * 1.6 ? 'wide' : uh / uw > th / tw * 1.6 ? 'thin' : d < PASS * 1.5 ? 'near' : 'far'];
  return { shape: false, dir: null, score: Math.min(score, 60), why, d };
}
// 어떤 주문인지 모를 때: 가까운 순서대로
export function classify(points) {
  if (points.length < 6) return [];
  const u = normalize(resample(points));
  return PLAY.map(s => ({ id: s.id, d: best(u, form(s.id).f) })).sort((a, b) => a.d - b.d);
}
// 따라 그린 궤적이 어떤 점들과 얼마나 다른지(연구실에서 쓴다)
export const apart = (points, pts) => points.length < 6 ? 1e9 : best(normalize(resample(points)), normalize(resample(pts)));
