// 효과를 그리는 데 쓰는 도구: 빛 번짐, 불티, 빛줄기, 고리, 조각내어 그릴 그림
export const TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const ease = t => 1 - (1 - clamp(t)) ** 3, io = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const fade = (k, a = .1, b = .25) => Math.min(1, k / a, (1 - k) / b);

// 빛 번짐은 색마다 한 번만 그려 두고 크기를 바꿔 다시 쓴다(느린 컴퓨터에서도 끊기지 않도록)
const lamps = {};
function lamp(col) {
  if (lamps[col]) return lamps[col];
  const n = document.createElement('canvas'), R = 64; n.width = n.height = R * 2; const c = n.getContext('2d'), g = c.createRadialGradient(R, R, 0, R, R, R);
  g.addColorStop(0, `rgba(${col},1)`); g.addColorStop(.35, `rgba(${col},.38)`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(0, 0, R * 2, R * 2);
  return lamps[col] = n;
}
export function glow(c, x, y, r, col, a = 1) {
  if (r <= 0 || a <= 0) return;
  const old = c.globalAlpha; c.globalAlpha = old * Math.min(1, a); c.drawImage(lamp(col), x - r, y - r, r * 2, r * 2); c.globalAlpha = old;
}
export function spawn(e, n, f) { e.acc = (e.acc || 0) + n * e.dt; while (e.acc >= 1) { e.acc--; e.p.push({ a: 0, ...f() }); } }
export function burst(e, key, n, f) { if (e.s[key]) return; e.s[key] = 1; for (let i = 0; i < n; i++) e.p.push({ a: 0, ...f(i) }); }
export function move(e, g = 0, drag = 0) {
  for (const q of e.p) { q.a += e.dt; q.vy += g * e.u * e.dt; const d = Math.exp(-drag * e.dt); q.vx *= d; q.vy *= d; q.x += q.vx * e.dt; q.y += q.vy * e.dt; }
  e.p = e.p.filter(q => q.a < q.l);
}
export const sparks = (e, x, y, sp, cols, l = 1) => () => { const a = rnd(TAU), v = rnd(.2, 1) * sp * e.u; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.5, 1) * l, r: rnd(.006, .016) * e.u, c: cols[Math.floor(rnd(cols.length))] }; };
export function dots(e, a = 1) { const c = e.ctx; c.globalCompositeOperation = 'lighter'; for (const q of e.p) glow(c, q.x, q.y, q.r * 3, q.c, (1 - q.a / q.l) * a); }
export function beam(e, k, col, core = '255,255,255') {
  const c = e.ctx, { o, g, u } = e, h = ease(k * 1.4), x = mix(o.x, g.x, h), y = mix(o.y, g.y, h), b = clamp((k - .55) * 2.4), sx = mix(o.x, g.x, b), sy = mix(o.y, g.y, b);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  const n = 14, j = .018 * u; for (const [w, cl, a] of [[.05, col, .25], [.022, col, .8], [.008, core, 1]]) {
    c.strokeStyle = `rgba(${cl},${a})`; c.lineWidth = w * u; c.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n, m = Math.sin(t * Math.PI) * j; c[i ? 'lineTo' : 'moveTo'](mix(sx, x, t) + rnd(-m, m), mix(sy, y, t) + rnd(-m, m)); } c.stroke();
  }
  glow(c, x, y, .16 * u, col, .9);
}
export const at = (c, x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(c); c.restore(); };
export const shape = (c, d, fill, stroke, w) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } };
export const lamp3 = (x, y, col, pow, z = 1.5) => ({ x, y, z, col, pow });          // 방을 실제로 비추는 빛
export const hit = (t, t0, k) => t > t0 ? Math.exp(-(t - t0) * k) : 0;             // 부딪히는 순간 번쩍이고 사그라지는 빛
export const shot = (e, d) => { const h = ease(clamp(e.t / d) * 1.4); return { x: mix(e.o.x, e.g.x, h), y: mix(e.o.y, e.g.y, h) }; };
export const ring = (c, x, y, r, w, col, wob = 0, n = 9, ph = 0, sq = 1) => { if (r <= 0) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, q = r * (1 + wob * Math.sin(a * n + ph)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * sq); } c.stroke(); };
// 조각내어 그릴 때 쓰는 그림
const pics = {};
export function picture(name) {
  if (!(name in pics)) { pics[name] = null; const again = () => setTimeout(() => { delete pics[name]; }, 3000), u = f => new URL(`../assets/rooms/${f}`, import.meta.url).href; fetch(u('sprites.json'), { cache: 'no-cache' }).then(r => r.json()).then(j => { const i = new Image(); i.onload = () => { pics[name] = { i, ...j[name] }; }; i.onerror = again; i.src = u(`sp_${name}.webp`); }).catch(again); }          // 받지 못했으면 조금 뒤에 다시 받는다
  return pics[name];
}
