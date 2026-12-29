// 주문이 발동했을 때의 효과. 모두 캔버스에 직접 그린다.
// e: { ctx, W, H, u(짧은 변), t(초), k(0~1), dt, tip(지금 지팡이 끝), o(시전 지점), g(목표 지점), p(입자), s(효과별 상태), bare(미션을 해결할 때: 장면을 가리는 소품은 빼고 빛만) }
const TAU = Math.PI * 2, rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const ease = t => 1 - (1 - clamp(t)) ** 3, io = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const fade = (k, a = .1, b = .25) => Math.min(1, k / a, (1 - k) / b);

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
function spawn(e, n, f) { e.acc = (e.acc || 0) + n * e.dt; while (e.acc >= 1) { e.acc--; e.p.push({ a: 0, ...f() }); } }
function burst(e, key, n, f) { if (e.s[key]) return; e.s[key] = 1; for (let i = 0; i < n; i++) e.p.push({ a: 0, ...f(i) }); }
function move(e, g = 0, drag = 0) {
  for (const q of e.p) { q.a += e.dt; q.vy += g * e.u * e.dt; const d = Math.exp(-drag * e.dt); q.vx *= d; q.vy *= d; q.x += q.vx * e.dt; q.y += q.vy * e.dt; }
  e.p = e.p.filter(q => q.a < q.l);
}
const sparks = (e, x, y, sp, cols, l = 1) => () => { const a = rnd(TAU), v = rnd(.2, 1) * sp * e.u; return { x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, l: rnd(.5, 1) * l, r: rnd(.006, .016) * e.u, c: cols[Math.floor(rnd(cols.length))] }; };
function dots(e, a = 1) { const c = e.ctx; c.globalCompositeOperation = 'lighter'; for (const q of e.p) glow(c, q.x, q.y, q.r * 3, q.c, (1 - q.a / q.l) * a); }
function beam(e, k, col, core = '255,255,255') {
  const c = e.ctx, { o, g, u } = e, h = ease(k * 1.4), x = mix(o.x, g.x, h), y = mix(o.y, g.y, h), b = clamp((k - .55) * 2.4), sx = mix(o.x, g.x, b), sy = mix(o.y, g.y, b);
  c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.lineJoin = 'round';
  const n = 14, j = .018 * u; for (const [w, cl, a] of [[.05, col, .25], [.022, col, .8], [.008, core, 1]]) {
    c.strokeStyle = `rgba(${cl},${a})`; c.lineWidth = w * u; c.beginPath();
    for (let i = 0; i <= n; i++) { const t = i / n, m = Math.sin(t * Math.PI) * j; c[i ? 'lineTo' : 'moveTo'](mix(sx, x, t) + rnd(-m, m), mix(sy, y, t) + rnd(-m, m)); } c.stroke();
  }
  glow(c, x, y, .16 * u, col, .9);
}
const at = (c, x, y, s, r, f) => { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); f(c); c.restore(); };
const shape = (c, d, fill, stroke, w) => { const p = new Path2D(d); if (fill) { c.fillStyle = fill; c.fill(p); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.stroke(p); } };

const FX = {
  protego: { d: 3.4, f(e) {
    const { ctx: c, W, H, u, t, k } = e, a = fade(k, .05, .25), r = ease(t * 1.6) * .46 * u, x = W / 2, y = H / 2;
    c.globalCompositeOperation = 'lighter';
    const g = c.createRadialGradient(x, y, r * .2, x, y, r); g.addColorStop(0, 'rgba(110,190,255,0)'); g.addColorStop(.75, `rgba(110,190,255,${.16 * a})`); g.addColorStop(.97, `rgba(190,235,255,${.75 * a})`); g.addColorStop(1, 'rgba(190,235,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip(); const s = .075 * u; c.lineWidth = .003 * u;
    for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
      const hx = x + (i + (j & 1) / 2) * s * 1.73, hy = y + j * s * 1.5, d = Math.hypot(hx - x, hy - y), w = Math.max(0, 1 - Math.abs(d - ((t * .55) % .7) * u) / (.12 * u));
      c.strokeStyle = `rgba(200,240,255,${a * (.1 + .6 * w)})`; c.beginPath(); for (let q = 0; q < 7; q++) { const z = q * TAU / 6 + Math.PI / 6; c[q ? 'lineTo' : 'moveTo'](hx + Math.cos(z) * s, hy + Math.sin(z) * s); } c.stroke();
    } c.restore();
    // 날아온 주문이 방패에 부딪혀 튕겨 나간다
    const b = (t - .9) / .5; if (b > 0 && b < 1) { const bx = mix(W * 1.05, x + r * .72, b), by = mix(-.05 * H, y - r * .69, b); c.strokeStyle = 'rgba(255,90,70,.9)'; c.lineWidth = .012 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + .1 * u, by - .1 * u); c.stroke(); glow(c, bx, by, .09 * u, '255,90,70', .9); }
    if (b >= 1) burst(e, 'hit', 60, sparks(e, x + r * .72, y - r * .69, .9, ['255,120,90', '200,240,255'], .9)); move(e, .4, 1.5); dots(e);
  } },
  stupefy: { d: 2.2, f(e) {
    const { ctx: c, u, t, g, k } = e; if (t < .75) beam(e, t / .75, '255,50,40');
    if (t > .35) burst(e, 'b', 90, sparks(e, g.x, g.y, 1.1, ['255,60,45', '255,150,120', '255,30,60'], 1.3));
    if (t > .35) { const r = ease((t - .35) * 1.3) * .55 * u, a = clamp(1 - (t - .35) / .9); c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, r * 1.2, '255,60,45', .55 * a); c.strokeStyle = `rgba(255,140,120,${a})`; c.lineWidth = .015 * u * a; c.beginPath(); c.arc(g.x, g.y, r, 0, TAU); c.stroke(); }
    move(e, .5, 1.4); dots(e, fade(k, .01, .2));
  } },
  lumos: { d: 5, f(e) {
    const { ctx: c, W, H, u, t, k, tip } = e, a = fade(k, .1, .16), f = 1 + .05 * Math.sin(t * 17) + .04 * Math.sin(t * 29);
    const g = c.createRadialGradient(tip.x, tip.y, .08 * u, tip.x, tip.y, .95 * u * f); g.addColorStop(0, 'rgba(2,8,14,0)'); g.addColorStop(1, `rgba(2,8,14,${.88 * a})`); c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'lighter'; glow(c, tip.x, tip.y, .75 * u * f, '255,236,180', .4 * a); glow(c, tip.x, tip.y, .24 * u * f, '255,248,225', .9 * a); glow(c, tip.x, tip.y, .07 * u, '255,255,255', a);
    c.lineCap = 'round'; for (let i = 0; i < 12; i++) { const z = i * TAU / 12 + t * .25, l = (.13 + .05 * Math.sin(t * 5 + i * 2)) * u * a; c.strokeStyle = `rgba(255,246,214,${.5 * a})`; c.lineWidth = .004 * u; c.beginPath(); c.moveTo(tip.x + Math.cos(z) * .05 * u, tip.y + Math.sin(z) * .05 * u); c.lineTo(tip.x + Math.cos(z) * l, tip.y + Math.sin(z) * l); c.stroke(); }
    spawn(e, 14, () => ({ x: tip.x + rnd(-.3, .3) * u, y: tip.y + rnd(-.3, .3) * u, vx: rnd(-.03, .03) * u, vy: -.05 * u, l: 1.6, r: .004 * u, c: '255,240,200' })); move(e); dots(e, a);
  } },
  expelliarmus: { d: 3, f(e) {
    const { ctx: c, W, u, t, g, k } = e, h = t - .4; if (t < .75) beam(e, t / .75, '255,95,50');
    const x = h > 0 ? g.x + h * .28 * W * .6 : g.x, y = h > 0 ? g.y - h * 1.15 * u + h * h * .72 * u : g.y; c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade(k, .02, .15);
    if (!e.bare) at(c, x, y, u / 100, h > 0 ? h * 13 : -.6, c => { shape(c, 'M-17 1.6L15 .5L15 -.5L-17 -1.6Z', '#3a2016'); shape(c, 'M-17 2.4L-7 1.8L-7 -1.8L-17 -2.4Q-19 0 -17 2.4Z', '#7b4a2a'); shape(c, 'M-9 2.2L-7.6 2.2L-7.6 -2.2L-9 -2.2Z', '#d8b36a'); }); c.globalAlpha = 1;
    if (h > 0) { burst(e, 'b', 55, sparks(e, g.x, g.y, .9, ['255,120,60', '255,200,120'], 1)); if (h < 1.6 && !e.bare) spawn(e, 60, () => ({ x, y, vx: rnd(-.05, .05) * u, vy: rnd(-.05, .05) * u, l: .7, r: .006 * u, c: '255,170,90' })); }
    move(e, .3, 1); dots(e);
  } },
  wingardium: { d: 5, f(e) {
    const { ctx: c, W, H, u, t, k, tip, g } = e, y = e.bare ? g.y : mix(H * .92, H * .34, io(t / 3)) + Math.sin(t * 2.1) * .02 * u, x = e.bare ? g.x : mix(W / 2, tip.x, .35 * io(t / 2)) + Math.sin(t * 1.5) * .05 * u;
    c.globalAlpha = fade(k, .06, .15); if (!e.bare) at(c, x, y, u / 100, Math.sin(t * 1.5) * .22 + .35, c => {
      shape(c, 'M0 22C-13 12 -13 -12 0 -26C12 -12 12 11 0 22Z', '#f7fbff'); shape(c, 'M0 22C-13 12 -13 -12 0 -26Z', '#d3e2ee');
      shape(c, 'M0 34L0 -22M0 14L-8 6M0 6L-9 -3M0 -3L-8 -12M0 14L8 5M0 6L9 -4M0 -3L7 -12', null, '#8fa9bb', .8); shape(c, 'M-10 8L-5 10M9 9L4 11', null, '#0d2b30', 1); }); c.globalAlpha = 1;
    spawn(e, 40, () => ({ x: x + rnd(-.13, .13) * u, y: y + .2 * u, vx: rnd(-.03, .03) * u, vy: rnd(-.22, -.06) * u, l: 1.3, r: .006 * u, c: rnd() < .5 ? '255,232,160' : '255,255,255' })); move(e); dots(e, fade(k));
  } },
  incendio: { d: 3.8, f(e) {
    const { ctx: c, W, H, u, t, k, tip, g } = e, dx = g.x - tip.x, dy = g.y - tip.y, L = Math.hypot(dx, dy) || 1;
    if (k < .72) spawn(e, 230, () => { const v = rnd(.5, 1.05) * u, s = rnd(-.24, .24); return { x: tip.x, y: tip.y, vx: (dx / L * Math.cos(s) - dy / L * Math.sin(s)) * v, vy: (dy / L * Math.cos(s) + dx / L * Math.sin(s)) * v, l: rnd(.5, 1.1), r: rnd(.03, .07) * u }; });
    move(e, -.75, 1); c.globalCompositeOperation = 'lighter'; glow(c, W / 2, H, 1.1 * u, '255,90,20', .28 * fade(k));
    for (const q of e.p) { const z = q.a / q.l; glow(c, q.x, q.y, q.r * (1 + z * 1.3), z < .25 ? '255,235,150' : z < .55 ? '255,150,40' : '220,50,15', (1 - z) * .55); }
  } },
  aguamenti: { d: 3.8, f(e) {
    const { ctx: c, u, H, t, k, tip, g } = e, dx = g.x - tip.x, dy = g.y - tip.y, L = Math.hypot(dx, dy) || 1;
    if (k < .72) spawn(e, 260, () => { const v = rnd(.95, 1.2) * u, s = rnd(-.07, .07); return { x: tip.x, y: tip.y, vx: (dx / L + s) * v, vy: (dy / L + s) * v - .32 * u, l: rnd(.9, 1.4), r: rnd(.008, .02) * u }; });
    move(e, 1.05, .2);
    for (const q of [...e.p]) if (!q.d && (q.y > H * .97 || (Math.hypot(q.x - g.x, q.y - g.y) < .06 * u && rnd() < .5))) { q.d = 1; q.vx = rnd(-.5, .5) * u; q.vy = rnd(-.6, -.2) * u; q.r *= .6; q.a = 0; q.l = .5; }
    c.lineCap = 'round'; for (const q of e.p) { const z = 1 - q.a / q.l; c.strokeStyle = `rgba(90,190,255,${.55 * z})`; c.lineWidth = q.r * 1.5; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * .035, q.y - q.vy * .035); c.stroke(); c.strokeStyle = `rgba(235,250,255,${.75 * z})`; c.lineWidth = q.r * .45; c.stroke(); }
    c.globalCompositeOperation = 'lighter'; glow(c, tip.x, tip.y, .12 * u, '120,205,255', .6 * fade(k));
  } },
  arresto: { d: 4.4, f(e) {
    const { ctx: c, W, H, u, t, k } = e; if (!e.s.i) e.s.i = Array.from({ length: 11 }, (_, i) => ({ x: (i + .5) / 11 * W + rnd(-.03, .03) * W, y: -rnd(.05, .9) * H, r: rnd(TAU), w: rnd(-5, 5), z: i % 3 }));
    const sp = t < .75 ? 1 : Math.max(.025, Math.exp(-(t - .75) * 3.6)); c.globalAlpha = fade(k, .02, .15);
    if (!e.bare) for (const q of e.s.i) { q.y += sp * 1.25 * H * e.dt; q.r += q.w * sp * e.dt; at(c, q.x, q.y, u / 100, q.r, c => q.z === 0 ? (shape(c, 'M-6 -5L6 -5L5 5Q0 8 -5 5Z', '#e9f1ee'), shape(c, 'M6 -3Q11 -2 5.4 2', null, '#e9f1ee', 1.6)) : q.z === 1 ? (shape(c, 'M-7 -5L7 -5L7 5L-7 5Z', '#9c3d3a'), shape(c, 'M-5.4 5L-5.4 -5', null, '#e2c58a', 1), shape(c, 'M-7 3.6L7 3.6', null, '#f3ead6', 1.6)) : (shape(c, 'M0 -8C7 -4 7 4 0 8C-7 4 -7 -4 0 -8Z', '#7fae72'), shape(c, 'M0 8L0 -6', null, '#4e7a4a', .8))); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const z = (t - .7 - i * .28) / 1.9; if (z > 0 && z < 1) { c.strokeStyle = `rgba(190,240,220,${(1 - z) * .7})`; c.lineWidth = .008 * u; c.beginPath(); c.ellipse(W / 2, H / 2, z * .8 * u, z * .62 * u, 0, 0, TAU); c.stroke(); } }
  } },
  alohomora: { d: 3.6, f(e) {
    const { ctx: c, u, t, g, k } = e, op = ease((t - .8) * 1.8), shake = t < .8 ? Math.sin(t * 60) * .006 * u : 0; c.globalAlpha = fade(k, .06, .18);
    if (!e.bare) at(c, g.x + shake, g.y, u / 100 * 1.15, 0, c => {
      c.save(); c.translate(10, -6); c.rotate(op * .75); c.translate(-10, 6 - op * 4); shape(c, 'M-10 -3L-10 -13A10 10 0 0 1 10 -13L10 -3', null, '#7d8f96', 5); shape(c, 'M-10 -3L-10 -13A10 10 0 0 1 3 -22.5', null, '#cbd9dd', 1.6); c.restore();
      shape(c, 'M-17 -4Q-17 -7 -14 -7L14 -7Q17 -7 17 -4L17 17Q17 21 13 21L-13 21Q-17 21 -17 17Z', '#c08a35'); shape(c, 'M4 -7L14 -7Q17 -7 17 -4L17 17Q17 21 13 21L4 21Z', '#96651f'); shape(c, 'M-15 -5L15 -5', null, '#ecc676', 1.2);
      shape(c, 'M0 0A3.6 3.6 0 0 1 2.2 6.4L3.4 13L-3.4 13L-2.2 6.4A3.6 3.6 0 0 1 0 0Z', op > 0 ? '#fff3c4' : '#3a240c'); });
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; if (t > .8) { burst(e, 'b', 80, sparks(e, g.x, g.y - .05 * u, .8, ['255,215,110', '255,245,200'], 1.5)); glow(c, g.x, g.y, .5 * u, '255,210,110', .5 * clamp(1 - (t - .8) / 1.4)); } move(e, .6, 1.2); dots(e);
  } },
  locomotor: { d: 4.6, f(e) {
    const { ctx: c, W, H, u, t, k, tip } = e; e.s.x ??= -.25 * W; e.s.y ??= H * .8; const tx = t < 3.4 ? tip.x : W * 1.4, ty = t < 3.4 ? clamp(tip.y + .2 * u, .3 * H, .84 * H) : H * .5; const px = e.s.x; e.s.x += (tx - e.s.x) * (1 - Math.exp(-2.4 * e.dt)); e.s.y += (ty - e.s.y) * (1 - Math.exp(-2 * e.dt));
    const x = e.s.x, y = e.s.y + Math.sin(t * 3) * .012 * u, v = (x - px) / Math.max(e.dt, .001) / W;
    c.strokeStyle = 'rgba(214,179,255,.35)'; c.lineWidth = .004 * u; c.setLineDash([.01 * u, .02 * u]); c.beginPath(); c.moveTo(tip.x, tip.y); c.lineTo(x, y - .1 * u); c.stroke(); c.setLineDash([]);
    at(c, x, y, u / 100, clamp(v * .5, -.35, .35), c => { shape(c, 'M-19 -9Q-19 -13 -15 -13L15 -13Q19 -13 19 -9L19 11L-19 11Z', '#7a4630'); shape(c, 'M-19 -1L19 -1L19 11L-19 11Z', '#5c3323'); shape(c, 'M-19 -1L19 -1M-11 -13L-11 11M11 -13L11 11', null, '#d3a65c', 2); shape(c, 'M-3 -4L3 -4L3 3L-3 3Z', '#f0cf8a'); shape(c, 'M-6 -13Q0 -19 6 -13', null, '#3b2016', 2); });
    spawn(e, 50, () => ({ x: x + rnd(-.18, .18) * u, y: y + .13 * u, vx: rnd(-.05, .05) * u, vy: rnd(.02, .14) * u, l: .9, r: .007 * u, c: '205,165,255' })); move(e); dots(e, fade(k, .05, .15));
  } },
  revelio: { d: 4.4, f(e) {
    const { ctx: c, W, H, u, t, k, o } = e, R = Math.hypot(W, H), r = ease(t / 2.2) * R; c.globalCompositeOperation = 'lighter';
    if (t < 2.4) { c.strokeStyle = `rgba(155,231,255,${.8 * (1 - t / 2.4)})`; c.lineWidth = .025 * u; c.beginPath(); c.arc(o.x, o.y, r, 0, TAU); c.stroke(); }
    e.s.f ||= Array.from({ length: 9 }, (_, i) => ({ x: W * (.08 + i * .105), y: H * (.86 - i * .075) + (i % 2 ? .05 : -.05) * u, a: 1.05 }));
    if (!e.bare) e.s.f.forEach((q, i) => { const a = clamp((r - Math.hypot(q.x - o.x, q.y - o.y)) / (.2 * u)) * fade(k, .01, .25); if (a > 0) at(c, q.x, q.y, u / 100 * .85, q.a, c => { c.globalAlpha = a; glow(c, 0, -2, 17, '127,220,255', .8); shape(c, i % 2 ? 'M-3 -8C2 -10 4 -4 2 1L-3 1C-5 -3 -6 -6 -3 -8ZM-3 3L2 3C3 8 -3 9 -3 3Z' : 'M3 -8C-2 -10 -4 -4 -2 1L3 1C5 -3 6 -6 3 -8ZM3 3L-2 3C-3 8 3 9 3 3Z', '#c9f3ff'); }); });
    spawn(e, 40, () => ({ x: rnd(W), y: rnd(H), vx: 0, vy: -.03 * u, l: 1.2, r: .005 * u, c: '155,231,255' })); move(e); dots(e, fade(k));
  } },
  silencio: { d: 3.4, f(e) {
    const { ctx: c, W, u, t, k, g } = e, m = t < .7 ? 1 : Math.max(0, 1 - (t - .7) / .9), a = fade(k, .05, .2), n = 34; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < n; i++) { const x = g.x + (i - n / 2 + .5) * .026 * u, h = (.012 + m * .17 * Math.abs(Math.sin(t * 11 + i * .9) * Math.sin(t * 7 + i * .35))) * u; c.strokeStyle = `rgba(${m > .02 ? '201,212,255' : '130,150,200'},${.85 * a})`; c.lineWidth = .012 * u; c.beginPath(); c.moveTo(x, g.y - h); c.lineTo(x, g.y + h); c.stroke(); }
    const z = ease((t - .5) / 1.1); if (z > 0) { const r = mix(.75, .32, z) * u; c.strokeStyle = `rgba(201,212,255,${a * z})`; c.lineWidth = .012 * u; c.beginPath(); c.arc(g.x, g.y, r, 0, TAU); c.stroke(); glow(c, g.x, g.y, r * 1.3, '140,160,255', .22 * a); const s = ease((t - 1.5) * 3); if (s > 0) { c.beginPath(); c.moveTo(g.x - r * .707, g.y - r * .707); c.lineTo(g.x + r * .707 * (2 * s - 1), g.y + r * .707 * (2 * s - 1)); c.stroke(); } }
  } },
  reparo: { d: 4, f(e) {
    const { ctx: c, u, t, k, g } = e, z = io((t - .5) / 1.7), S = u / 100 * 1.25; e.s.v ||= Array.from({ length: 10 }, (_, i) => ({ dx: Math.cos(i * 2.4) * rnd(24, 44), dy: Math.sin(i * 2.4) * rnd(18, 34), r: rnd(-3, 3) }));
    c.globalAlpha = fade(k, .05, .18); const cup = new Path2D('M-15 -16L15 -16L12 9Q11 16 0 16Q-11 16 -12 9Z');
    if (!e.bare) for (let i = 0; i < 10; i++) { const v = e.s.v[i], q = 1 - z; at(c, g.x + v.dx * q * S, g.y + v.dy * q * S, S, v.r * q, c => { const a0 = i * TAU / 10, a1 = a0 + TAU / 10 + .02; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a0) * 40, Math.sin(a0) * 40); c.lineTo(Math.cos(a1) * 40, Math.sin(a1) * 40); c.closePath(); c.clip(); c.fillStyle = '#eef6f4'; c.fill(cup); shape(c, 'M3 -16L15 -16L12 9Q11 16 3 16Z', '#cddedd'); shape(c, 'M-14 -8L14 -8M-13.4 -4.5L13.4 -4.5', null, '#3f8f9b', 1.6); }); }
    if (z > .97 && !e.bare) at(c, g.x, g.y, S, 0, c => shape(c, 'M14 -10Q25 -9 20 1Q17 7 12.4 7', null, '#eef6f4', 3)); c.globalAlpha = 1;
    c.globalCompositeOperation = 'lighter'; if (z > 0 && z < 1) for (let i = 0; i < 3; i++) { const y = g.y + Math.sin(t * 6 + i * 2.1) * .2 * u, x = g.x + Math.cos(t * 6 + i * 2.1) * .28 * u; glow(c, x, y, .06 * u, '150,255,215', .9); spawn(e, 40, () => ({ x, y, vx: 0, vy: 0, l: .6, r: .007 * u, c: '150,255,215' })); }
    if (z >= 1) { burst(e, 'b', 40, sparks(e, g.x, g.y, .6, ['150,255,215', '255,255,255'], 1.1)); glow(c, g.x, g.y, .45 * u, '150,255,215', .5 * clamp(1 - (t - 2.2) / .8)); } move(e, 0, 1.4); dots(e);
  } },
  riddikulus: { d: 4.8, f(e) {
    const { ctx: c, W, u, t, k, g } = e, pop = t - 1, S = u / 100 * 1.05; c.globalAlpha = fade(k, .06, .14);
    if (pop < 0) { if (e.bare) glow(c, g.x, g.y, .4 * u * t, '255,190,225', .5); else { const j = Math.sin(t * 40) * .008 * u * t; at(c, g.x + j, g.y, S * (1 + t * .15), 0, c => { shape(c, 'M0 -24C15 -24 18 -8 17 6L22 24L13 19L7 26L0 19L-7 26L-13 19L-22 24L-17 6C-18 -8 -15 -24 0 -24Z', '#0a0f14'); shape(c, 'M-9 -9L-3 -6L-9 -3ZM9 -9L3 -6L9 -3Z', '#ff4b3a'); shape(c, 'M-8 4L-5 7L-2 4L1 7L4 4L8 7', null, '#ff4b3a', 1.3); }); } }
    else { const b = Math.abs(Math.sin(pop * 5)) * .07 * u, x = g.x + Math.sin(pop * 1.7) * .2 * u, sq = 1 + Math.sin(pop * 10) * .06; if (!e.bare) at(c, x, g.y - b, S, Math.sin(pop * 5) * .14, c => { c.scale(1 / sq, sq);
      shape(c, 'M0 -18C16 -18 19 -5 18 8C17 19 9 22 0 22C-9 22 -17 19 -18 8C-19 -5 -16 -18 0 -18Z', '#ff9ccf'); shape(c, 'M6 -17C17 -14 19 -4 18 8C17 19 9 22 3 22C14 12 13 -6 6 -17Z', '#e673b0');
      shape(c, 'M-9 -17L1 -40L10 -16Z', '#4bb7c9'); shape(c, 'M-6 -23L7.4 -23M-3 -30.5L4.6 -30.5', null, '#fff2b0', 2.4); shape(c, 'M1 -44A4 4 0 1 1 .9 -44Z', '#fff2b0');
      shape(c, 'M-7 -8A3.6 4.4 0 1 1 -7.1 -8ZM7 -8A3.6 4.4 0 1 1 6.9 -8Z', '#fff'); shape(c, 'M-6.4 -5A1.8 1.8 0 1 1 -6.5 -5ZM7.6 -5A1.8 1.8 0 1 1 7.5 -5Z', '#1a1020'); shape(c, 'M0 -2A3.6 3.6 0 1 1 -.1 -2Z', '#ff4b3a'); shape(c, 'M-10 8Q0 19 10 8Z', '#7c1f4d');
      shape(c, 'M-12 22L-3 22L-3 26L-13 26ZM3 22L12 22L13 26L3 26Z', '#ffd65c'); for (const w of [-11, -5, 5, 11]) shape(c, `M${w} 26.2A1.9 1.9 0 1 1 ${w - .1} 26.2Z`, '#263238'); });
      if (!e.s.c) { e.s.c = Array.from({ length: 90 }, () => { const a = rnd(TAU), v = rnd(.3, 1.2) * u; return { x: g.x, y: g.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .4 * u, r: rnd(TAU), w: rnd(-9, 9), c: ['#ff7352', '#ffd65c', '#4bb7c9', '#ff9ccf', '#a8ffe0'][Math.floor(rnd(5))] }; }); }
      for (const q of e.s.c) { q.vy += .95 * u * e.dt; q.vx *= .985; q.x += q.vx * e.dt; q.y += q.vy * e.dt; q.r += q.w * e.dt; at(c, q.x, q.y, u / 100, q.r, c => { c.fillStyle = q.c; c.fillRect(-1.3, -.7 * Math.cos(q.r * 2), 2.6, 1.4 * Math.cos(q.r * 2)); }); }
      c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, .6 * u, '255,190,225', .7 * clamp(1 - pop / .4)); }
    c.globalAlpha = 1;
  } },
  finite: { d: 3.4, f(e) {
    const { ctx: c, W, H, u, t, k } = e, x = W / 2, y = H / 2, z = io(t / 1.7); c.globalCompositeOperation = 'lighter';
    if (t < 1.7) for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * 2.6, r = (1 - z) * (.3 + (i % 7) * .075) * u, col = ['255,115,82', '255,214,92', '155,231,255', '214,179,255'][i % 4]; for (let j = 0; j < 5; j++) glow(c, x + Math.cos(a - j * .09) * r, y + Math.sin(a - j * .09) * r * .8, (.05 - j * .008) * u, col, .8 - j * .15); }
    const q = (t - 1.6) / 1.2; if (q > 0 && q < 1) { c.strokeStyle = `rgba(240,248,255,${1 - q})`; for (const m of [1, .72, .45]) { c.lineWidth = .016 * u * (1 - q) * m; c.beginPath(); c.arc(x, y, ease(q) * .85 * u * m, 0, TAU); c.stroke(); } glow(c, x, y, .55 * u, '235,245,255', .75 * (1 - q)); }
    if (t > 1.6) burst(e, 'b', 70, sparks(e, x, y, .8, ['235,245,255', '180,205,230'], 1.5)); move(e, .15, 1.6); dots(e);
  } },
  patronum: { d: 6.2, f(e) {
    const { ctx: c, W, H, u, t, k, tip, o } = e, a = fade(k, .05, .14); c.fillStyle = `rgba(4,14,30,${.5 * a})`; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'lighter';
    if (t < 1.4) { glow(c, tip.x, tip.y, .5 * u * ease(t), '190,225,255', .7); spawn(e, 120, () => ({ x: tip.x, y: tip.y, vx: rnd(-.4, .4) * u, vy: rnd(-.4, .4) * u, l: 1.2, r: rnd(.01, .025) * u, c: '185,222,255' })); }
    const z = (t - .8) / 4.6; if (z > 0) { const x = mix(-.25, 1.25, z) * W, ph = t * 8.5, y = H * .56 - Math.abs(Math.sin(ph / 2)) * .045 * u, S = u / 100 * .82;
      spawn(e, 150, () => ({ x: x - rnd(.0, .32) * u, y: y + rnd(-.12, .2) * u, vx: rnd(-.12, .02) * u, vy: rnd(-.05, .05) * u, l: rnd(.8, 1.9), r: rnd(.008, .02) * u, c: '165,212,255' }));
      glow(c, x, y, .62 * u, '150,205,255', .42 * a); c.globalAlpha = a; at(c, x, y, S, Math.sin(ph) * .035, c => haloStag(c, ph, S)); c.globalAlpha = 1; }
    move(e, 0, .8); dots(e, .55 * a);
  } },
};
// 사슴을 따로 한 장에 그린 뒤 그 그림 전체에 후광을 한 번만 준다
let sheet;
function haloStag(c, ph, S) {
  const k = Math.min(3, S), w = Math.ceil(100 * k), h = Math.ceil(112 * k); sheet ||= document.createElement('canvas');
  if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
  const q = sheet.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(k, 0, 0, k, 40 * k, 62 * k); stag(q, ph);
  c.shadowColor = '#9fd4ff'; c.shadowBlur = 20; c.drawImage(sheet, -40, -62, 100, 112); c.shadowBlur = 0;
}
function stag(c, ph) {
  const F = 'rgba(226,243,255,.92)';
  const leg = (x, y, p, back) => { const s = Math.sin(p) * .75, b = Math.max(0, Math.cos(p)) * (back ? .9 : 1.1); c.save(); c.translate(x, y); c.rotate(s); shape(c, 'M-3.2 -4Q0 -6 3.2 -4L1.5 14L-1.5 14Z', F); c.translate(0, 13); c.rotate(back ? -b : b); shape(c, 'M-1.5 -1L1.5 -1L1 15L2.6 18L-1.6 18L-1 15Z', F); c.restore(); };
  leg(-17, 8, ph, true); leg(15, 8, ph + 2.4); c.globalAlpha *= .75; leg(-13, 8, ph + .7, true); leg(19, 7, ph + 3.1); c.globalAlpha /= .75;
  shape(c, 'M-24 0C-23 -9 -8 -8 2 -8C12 -8 18 -14 24 -24L30 -20C28 -8 28 6 19 11C10 13 -2 8 -10 11C-20 14 -25 8 -24 0Z', F);
  shape(c, 'M22 -22C24 -31 31 -34 36 -30L45 -23C46 -20 43 -19 41 -19L33 -19C31 -17 30 -16 29 -14Z', F); shape(c, 'M26 -30L19 -34L27 -33Z', F); shape(c, 'M-24 -3L-30 -7L-26 1Z', F);
  shape(c, 'M29 -32C24 -42 16 -44 12 -56M24 -41C26 -47 24 -52 23 -57M18 -46C13 -46 9 -47 5 -51M32 -32C33 -42 41 -45 43 -56M35 -41C32 -47 34 -52 35 -57M40 -47C45 -47 49 -49 52 -53', null, F, 1.7);
  shape(c, 'M37 -27A.9 .9 0 1 1 36.9 -27Z', '#3f7fb5');
}

export class Effects {
  constructor() { this.now = null; }
  play(id, o, g, onend, bare) { this.now = { id, bare, o: { ...o }, g: { ...g }, t: 0, p: [], s: {}, onend }; return FX[id].d; }
  stop() { this.now = null; }
  draw(ctx, W, H, dt, tip) {
    const e = this.now; if (!e) return; const F = FX[e.id];
    e.t += dt; if (e.t >= F.d) { this.now = null; e.onend?.(); return; }
    if (tip) e.last = tip; Object.assign(e, { ctx, W, H, u: Math.min(W, H), dt, k: e.t / F.d, tip: e.last || e.o });
    ctx.save(); F.f(e); ctx.restore();
  }
}
export { shape, at, clamp, mix, ease, io, rnd };
