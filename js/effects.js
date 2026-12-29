// 주문이 발동했을 때의 효과. 빛줄기와 불티는 캔버스에 그리고, 물건과 불길, 방을 비추는 빛은 무대(stage3d)에 넘긴다.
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
const lamp3 = (x, y, col, pow, z = 1.5) => ({ x, y, z, col, pow });          // 방을 실제로 비추는 빛
const hit = (t, t0, k) => t > t0 ? Math.exp(-(t - t0) * k) : 0;             // 부딪히는 순간 번쩍이고 사그라지는 빛
const shot = (e, d) => { const h = ease(clamp(e.t / d) * 1.4); return { x: mix(e.o.x, e.g.x, h), y: mix(e.o.y, e.g.y, h) }; };
const ring = (c, x, y, r, w, col, wob = 0, n = 9, ph = 0, sq = 1) => { if (r <= 0) return; c.strokeStyle = col; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * TAU, q = r * (1 + wob * Math.sin(a * n + ph)); c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q * sq); } c.stroke(); };
// 조각내어 그릴 때 쓰는 그림
const pics = {};
export function picture(name) {
  if (!(name in pics)) { pics[name] = null; const u = f => new URL(`../assets/rooms/${f}`, import.meta.url).href; fetch(u('sprites.json')).then(r => r.json()).then(j => { const i = new Image(); i.onload = () => { pics[name] = { i, ...j[name] }; }; i.src = u(`sp_${name}.webp`); }).catch(() => {}); }
  return pics[name];
}

// f: 캔버스에 그리는 부분, s: 무대에 넘기는 부분 { lights, sprites, blaze, ex(방의 밝기), tip(지팡이 끝 빛) }
const FX = {
  // 주문책에만 있는 주문: 지팡이 끝에서 갈래 색의 빛이 터져 한 바퀴 돌며 흩어진다
  spark: { d: 2.3, f(e) {
    const { ctx: c, u, t, k, o, col } = e, w = '255,255,255', h = ease(t * 2.2), x = mix(o.x, e.g.x, h), y = mix(o.y, e.g.y, h) - Math.sin(h * 3.14) * .08 * u, r = ease((t - .42) * 1.7) * .30 * u, a = 1 - io((t - 1.2) / 1.1);
    if (t < .5) spawn(e, 190, sparks(e, x, y, .16, [col, col, w], .7)); if (t > .45) burst(e, 'b', 90, i => { const z = i / 90 * TAU * 2, v = (.32 + .5 * (i % 7) / 7) * u; return { x: e.g.x, y: e.g.y, vx: Math.cos(z) * v, vy: Math.sin(z) * v - .1 * u, l: rnd(.7, 1.7), r: rnd(.004, .013) * u, c: i % 3 ? col : w }; });
    c.globalCompositeOperation = 'lighter'; if (t < .55) { glow(c, x, y, .15 * u, col, .9); glow(c, x, y, .04 * u, w, 1); } else { glow(c, e.g.x, e.g.y, (.16 + .5 * hit(t, .45, 4)) * u, col, a * .8); ring(c, e.g.x, e.g.y, r, .012 * u * a, `rgba(${col},${.7 * a})`); ring(c, e.g.x, e.g.y, r * .72, .005 * u * a, `rgba(255,255,255,${.6 * a})`);
      for (let i = 0; i < 5; i++) { const z = t * 2.4 + i / 5 * TAU; glow(c, e.g.x + Math.cos(z) * r, e.g.y + Math.sin(z) * r, .035 * u, col, a); glow(c, e.g.x + Math.cos(z) * r, e.g.y + Math.sin(z) * r, .012 * u, w, a); } }
    move(e, .22, 1.3); dots(e);
  }, s: e => ({ lights: [lamp3(e.g.x, e.g.y, e.col, 5 * hit(e.t, .45, 2.2), 1.7)], tip: { col: e.col, pow: 1.5 + 2.5 * hit(e.t, 0, 4) } }) },
  protego: { d: 3.4, f(e) {
    const { ctx: c, W, H, u, t, k } = e, a = fade(k, .05, .25), r = ease(t * 1.6) * .46 * u, x = W / 2, y = H * .48, hx = x + r * .66, hy = y - r * .66; if (r < 1) return;
    c.globalCompositeOperation = 'lighter';
    let g = c.createRadialGradient(x, y, r * .15, x, y, r); g.addColorStop(0, 'rgba(90,170,255,0)'); g.addColorStop(.7, `rgba(100,180,255,${.10 * a})`); g.addColorStop(.93, `rgba(150,215,255,${.38 * a})`); g.addColorStop(.985, `rgba(225,245,255,${.85 * a})`); g.addColorStop(1, 'rgba(190,235,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.save(); c.beginPath(); c.arc(x, y, r * .985, 0, TAU); c.clip();
    for (let i = 0; i < 22; i++) { const q = i / 22, yy = y + (q * 2 - 1) * r, w = Math.sqrt(Math.max(0, 1 - (q * 2 - 1) ** 2)) * r; c.strokeStyle = `rgba(170,225,255,${a * (.05 + .11 * Math.max(0, Math.sin(t * 2.2 + i * 1.7)))})`; c.lineWidth = (.004 + .010 * Math.abs(Math.sin(i * 2.3 + t))) * u; c.beginPath(); for (let j = 0; j <= 24; j++) { const z = j / 24 * 2 - 1; c[j ? 'lineTo' : 'moveTo'](x + z * w, yy + Math.sin(z * 5 + t * 1.6 + i) * .014 * u + z * z * .05 * u * (q - .5)); } c.stroke(); }     // 물결처럼 흐르는 빛무늬
    const v = t - 1.4; if (v > 0) for (let i = 0; i < 4; i++) { const q = v * 1.1 - i * .13; if (q > 0 && q < 1) ring(c, hx, hy, q * r * 1.9, .014 * u * (1 - q), `rgba(215,240,255,${(1 - q) * .8 * a})`, .012, 8, t * 5); } c.restore();
    c.lineCap = 'round'; c.strokeStyle = `rgba(255,255,255,${.5 * a})`; c.lineWidth = .012 * u; c.beginPath(); c.arc(x, y, r * .90, 3.6, 4.35); c.stroke(); c.lineWidth = .007 * u; c.beginPath(); c.arc(x, y, r * .86, 4.5, 4.66); c.stroke();
    // 날아온 주문이 방패에 부딪혀 튕겨 나간다
    const b = (t - .9) / .5; if (b > 0 && b < 1) { const bx = mix(W * 1.05, hx, b), by = mix(-.05 * H, hy, b); for (const [w, q] of [[.030, .25], [.012, .9]]) { c.strokeStyle = `rgba(255,95,70,${q})`; c.lineWidth = w * u; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + .13 * u, by - .13 * u); c.stroke(); } glow(c, bx, by, .10 * u, '255,90,70', .9); }
    if (b >= 1) burst(e, 'hit', 70, sparks(e, hx, hy, .9, ['255,120,90', '200,240,255', '255,235,220'], .9)); move(e, .4, 1.5); dots(e);
  }, s(e) { const { W, H, u, t, k } = e, a = fade(k, .05, .25), b = clamp((t - .9) / .5); return { lights: [lamp3(W / 2, H * .48, '120,190,255', 2.4 * a, 1.7), b > 0 && b < 1 ? lamp3(mix(W * 1.05, W / 2 + .3 * u, b), mix(0, H * .3, b), '255,90,65', 3) : lamp3(W / 2 + .3 * u, H * .48 - .3 * u, '255,150,120', 9 * hit(t, 1.4, 5))] }; } },
  stupefy: { d: 2.2, f(e) {
    const { ctx: c, u, t, g, k } = e; if (t < .75) beam(e, t / .75, '255,50,40');
    if (t > .35) burst(e, 'b', 110, sparks(e, g.x, g.y, 1.2, ['255,60,45', '255,150,120', '255,30,60', '255,225,190'], 1.3));
    if (t > .35) { const r = ease((t - .35) * 1.3) * .55 * u, a = clamp(1 - (t - .35) / .9); c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, r * 1.2, '255,60,45', .5 * a); glow(c, g.x, g.y, .16 * u, '255,235,215', a * a); ring(c, g.x, g.y, r, .014 * u * a, `rgba(255,140,120,${a})`, .01, 11, t * 9); ring(c, g.x, g.y, r * .72, .008 * u * a, `rgba(255,190,170,${a * .7})`, .02, 7, -t * 7); }
    move(e, .5, 1.4); dots(e, fade(k, .01, .2));
  }, s(e) { const p = shot(e, .75), t = e.t; return { lights: [t < .4 ? lamp3(p.x, p.y, '255,55,40', 3.4) : lamp3(e.g.x, e.g.y, '255,70,48', 9 * hit(t, .35, 2.6))] }; } },
  lumos: { d: 5, f(e) {
    const { ctx: c, u, t, k, tip } = e, a = fade(k, .1, .16), f = 1 + .05 * Math.sin(t * 17) + .04 * Math.sin(t * 29); c.globalCompositeOperation = 'lighter'; glow(c, tip.x, tip.y, .46 * u * f, '255,232,180', .30 * a); glow(c, tip.x, tip.y, .17 * u * f, '255,246,222', .75 * a); glow(c, tip.x, tip.y, .055 * u, '255,255,255', a);
    c.lineCap = 'round'; for (let i = 0; i < 14; i++) { const z = i * TAU / 14 + t * .25, l = (.11 + .06 * Math.sin(t * 5 + i * 2)) * u * a, g = c.createLinearGradient(tip.x, tip.y, tip.x + Math.cos(z) * l, tip.y + Math.sin(z) * l); g.addColorStop(0, `rgba(255,248,222,${.55 * a})`); g.addColorStop(1, 'rgba(255,240,200,0)'); c.strokeStyle = g; c.lineWidth = .0045 * u; c.beginPath(); c.moveTo(tip.x + Math.cos(z) * .02 * u, tip.y + Math.sin(z) * .02 * u); c.lineTo(tip.x + Math.cos(z) * l, tip.y + Math.sin(z) * l); c.stroke(); }
    spawn(e, 14, () => ({ x: tip.x + rnd(-.3, .3) * u, y: tip.y + rnd(-.3, .3) * u, vx: rnd(-.03, .03) * u, vy: -.05 * u, l: 1.6, r: .0035 * u, c: '255,240,200' })); move(e); dots(e, a);
  }, s(e) { const a = fade(e.k, .1, .16), f = 1 + .05 * Math.sin(e.t * 17) + .04 * Math.sin(e.t * 29); return { ex: 1 - .45 * a, tip: { col: '255,236,196', pow: .5 + 7.5 * a * f, z: 1.1 } }; } },
  expelliarmus: { d: 3, f(e) {
    const { ctx: c, u, t, g, k } = e, h = t - .4; if (t < .75) beam(e, t / .75, '255,95,50');
    if (h > 0) { burst(e, 'b', 75, sparks(e, g.x, g.y, 1., ['255,120,60', '255,200,120', '255,240,210'], 1)); c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, .42 * u, '255,150,80', .7 * hit(t, .4, 4)); const p = this.fly(e); if (h < 1.6 && !e.bare) spawn(e, 60, () => ({ x: p.x, y: p.y, vx: rnd(-.05, .05) * u, vy: rnd(-.05, .05) * u, l: .7, r: .006 * u, c: '255,170,90' })); }
    move(e, .3, 1); dots(e, fade(k, .01, .15));
  }, fly(e) { const h = Math.max(0, e.t - .4); return { x: e.g.x + h * .17 * e.W, y: e.g.y - h * 1.15 * e.u + h * h * .72 * e.u, r: h > 0 ? h * 13 - 1.1 : -1.1 }; },
  s(e) { const p = this.fly(e), q = shot(e, .75), t = e.t; return { lights: [t < .42 ? lamp3(q.x, q.y, '255,95,50', 3) : lamp3(e.g.x, e.g.y, '255,120,60', 8 * hit(t, .4, 3))], sprites: e.bare ? [] : [{ name: 'wand', x: p.x, y: p.y, h: .46 * e.u, rot: -p.r, a: fade(e.k, .02, .15), lum: .8, lit: .5 }] }; } },
  wingardium: { d: 5, at(e) { const { W, H, u, t, tip, g } = e; return e.bare ? { x: g.x, y: g.y } : { x: mix(W * .5, tip.x, .3 * io(t / 2)) + Math.sin(t * 1.5) * .06 * u, y: mix(H * .95, H * .36, io(t / 3)) + Math.sin(t * 2.1) * .02 * u }; }, f(e) {
    const { ctx: c, u, t, k } = e, { x, y } = this.at(e); c.globalCompositeOperation = 'lighter'; glow(c, x, y, .30 * u, '255,226,150', .22 * fade(k));
    spawn(e, 46, () => ({ x: x + rnd(-.13, .13) * u, y: y + .2 * u, vx: rnd(-.03, .03) * u, vy: rnd(-.24, -.06) * u, l: 1.4, r: rnd(.003, .007) * u, c: rnd() < .6 ? '255,226,150' : '255,255,255' })); for (let i = 0; i < 2; i++) { c.strokeStyle = `rgba(255,232,170,${.16 * fade(k)})`; c.lineWidth = .006 * u; c.beginPath(); for (let j = 0; j <= 40; j++) { const q = j / 40, a = q * 9 + t * 3 + i * Math.PI; c[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * .13 * u * (1 - q * .5), y + (.24 - q * .42) * u); } c.stroke(); } move(e); dots(e, fade(k));
  }, s(e) { const p = this.at(e), a = fade(e.k); return { lights: [lamp3(p.x, p.y + .08 * e.u, '255,222,150', 1.8 * a)], sprites: e.bare ? [] : [{ name: 'feather', x: p.x, y: p.y, h: .46 * e.u, rot: Math.sin(e.t * 1.5) * .24 - .35, a: fade(e.k, .06, .15), lum: .8, lit: .45 }] }; } },
  incendio: { d: 3.8, f(e) {
    const { ctx: c, u, t, k, tip, g } = e, dx = g.x - tip.x, dy = g.y - tip.y, L = Math.hypot(dx, dy) || 1;
    if (k < .72) spawn(e, 170, () => { const v = rnd(.5, 1.1) * u, s = rnd(-.20, .20); return { x: tip.x, y: tip.y, vx: (dx / L * Math.cos(s) - dy / L * Math.sin(s)) * v, vy: (dy / L * Math.cos(s) + dx / L * Math.sin(s)) * v, l: rnd(.5, 1.1), r: rnd(.02, .05) * u, q: rnd() < .3 }; });
    move(e, -.75, 1); c.globalCompositeOperation = 'lighter';
    for (const q of e.p) { const z = q.a / q.l; if (q.q) glow(c, q.x, q.y, .008 * u, '255,214,140', 1 - z); else glow(c, q.x, q.y, q.r * (1 + z * 1.5), z < .25 ? '255,225,150' : z < .55 ? '255,140,40' : '210,50,15', (1 - z) * .34); }
  }, s(e) {
    const { u, t, k, tip, g } = e, a = clamp(t / .35) * clamp((1 - k) / .28), reach = ease(t / .7), blaze = []; for (let i = 0; i < 8; i++) { const q = (i + .6) / 8 * reach, h = (.10 + .34 * q) * u * a; blaze.push({ x: mix(tip.x, g.x, q) + Math.sin(t * 7 + i * 2) * .01 * u, y: mix(tip.y, g.y, q) + h * .28, w: h * .95, h: h * 1.15, s: (i * .37) % 1, a: a * (1.05 - .25 * q) }); }
    for (let i = 0; i < 3; i++) { const h = [.56, .44, .40][i] * u * a * clamp((t - .4) * 2); blaze.push({ x: g.x + [0, -.13, .14][i] * u, y: g.y + h * .34, w: h * .9, h, s: .2 + i * .3, a }); }
    const f = 1 + .12 * Math.sin(t * 23) + .1 * Math.sin(t * 37); return { blaze, lights: [lamp3(g.x, g.y, '255,120,38', 7 * a * reach * f, 1.8), lamp3(mix(tip.x, g.x, .4), mix(tip.y, g.y, .4), '255,140,50', 3 * a * f, 1.2)] };
  } },
  aguamenti: { d: 3.8, f(e) {
    const { ctx: c, u, t, k, tip, g } = e, dx = g.x - tip.x, dy = g.y - tip.y, L = Math.hypot(dx, dy) || 1, on = clamp((t - .02) / .42), off = clamp((k - .72) / .12), V = 1.25 * u, G = 1.05 * u, T = L / V, vy0 = dy / T - G * T / 2, vx0 = dx / T;      // T초 뒤에 과녁에 닿는 포물선
    if (k < .72) spawn(e, 260, () => { const s = rnd(.94, 1.06); return { x: tip.x, y: tip.y, vx: vx0 * s + rnd(-.045, .045) * u, vy: vy0 * s + rnd(-.045, .045) * u, l: T * 1.5 + .2, r: rnd(.003, .010) * u }; });
    move(e, 1.05, 0);
    for (const q of e.p) if (!q.d && (q.x - g.x) * dx + (q.y - g.y) * dy > -.02 * u * L) { q.d = 1; const z = rnd(-2.7, -.4), v = rnd(.12, .62) * u; q.vx = Math.cos(z) * v; q.vy = Math.sin(z) * v; q.r *= rnd(.5, 1.1); q.a = 0; q.l = rnd(.3, .75); }
    const at = (s, o = 0) => { const q = s * T, w = (Math.sin(s * 9 - t * 15 + o * 5) + .6 * Math.sin(s * 23 - t * 27 + o * 9)) * .0065 * u * s; return [tip.x + vx0 * q - dy / L * w, tip.y + vy0 * q + G * q * q / 2 + dx / L * w]; }, n = 30;
    if (off < on) {
      const A = [], B = []; for (let i = 0; i <= n; i++) { const s = mix(off, on, i / n), [x, y] = at(s), [x2, y2] = at(s + .02), l = Math.hypot(x2 - x, y2 - y) || 1, w = (.006 + .030 * s ** .8 * (1 + .22 * Math.sin(s * 31 - t * 38))) * u; A.push([x - (y2 - y) / l * w, y + (x2 - x) / l * w]); B.unshift([x + (y2 - y) / l * w, y - (x2 - x) / l * w]); }
      const q = c.createLinearGradient(tip.x, tip.y, g.x, g.y); q.addColorStop(0, 'rgba(196,228,246,.72)'); q.addColorStop(.55, 'rgba(128,182,216,.50)'); q.addColorStop(1, 'rgba(150,196,224,.30)'); c.fillStyle = q; c.beginPath(); [...A, ...B].forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.fill(); c.lineCap = c.lineJoin = 'round';
      for (const [o, d, w, col] of [[.2, .55, .0085, 'rgba(38,84,122,.34)'], [.9, -.62, .0062, 'rgba(34,78,116,.28)'], [1.7, -.18, .0050, 'rgba(250,254,255,.78)'], [2.6, .30, .0034, 'rgba(236,248,255,.62)'], [3.4, -.86, .0028, 'rgba(255,255,255,.55)'], [4.1, .84, .0026, 'rgba(240,250,255,.50)']]) { c.strokeStyle = col; c.lineWidth = w * u; c.beginPath(); for (let i = 0; i <= n; i++) { const s = mix(off, on, i / n), [x, y] = at(s, o * .25), z = d * (.006 + .026 * s ** .8) * u; c[i ? 'lineTo' : 'moveTo'](x - dy / L * z, y + dx / L * z); } c.stroke(); }
    }
    for (const q of e.p) { const z = 1 - q.a / q.l, v = q.d ? .030 : .022; c.lineCap = 'round'; c.strokeStyle = `rgba(150,200,230,${.40 * z})`; c.lineWidth = q.r * 1.7; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(q.x - q.vx * v, q.y - q.vy * v); c.stroke(); c.strokeStyle = `rgba(250,254,255,${.75 * z})`; c.lineWidth = q.r * .5; c.stroke(); }
    if (on >= 1) { const a = (1 - off) * clamp((t - .4) * 2); for (let i = 0; i < 5; i++) glow(c, g.x + Math.sin(t * 9 + i * 2.1) * .07 * u, g.y + Math.cos(t * 7 + i * 1.7) * .04 * u, (.13 + .03 * Math.sin(t * 13 + i)) * u, '206,228,240', .15 * a); }      // 부서진 물보라
    c.globalCompositeOperation = 'lighter'; glow(c, tip.x, tip.y, .07 * u, '150,215,255', .45 * fade(k));
  }, s(e) { const a = fade(e.k, .08, .3); return { lights: [lamp3(mix(e.tip.x, e.g.x, .5), mix(e.tip.y, e.g.y, .5), '130,200,255', 1.6 * a)] }; } },
  arresto: { d: 4.4, f(e) {
    const { ctx: c, W, H, u, t } = e; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const z = (t - .7 - i * .28) / 1.9; if (z > 0 && z < 1) ring(c, W / 2, H / 2, z * .8 * u, .012 * u * (1 - z), `rgba(190,240,220,${(1 - z) * .65})`, .006, 12, t * 2, .78); }
    if (t > .7) { const a = clamp((t - .7) * 3) * clamp((4.2 - t) / .8); for (let i = 0; i < 48; i++) { const z = i * 2.399, r = (.12 + .60 * ((i * .618) % 1)) * u, x = W / 2 + Math.cos(z + t * .05) * r, y = H / 2 + Math.sin(z + t * .05) * r * .8; glow(c, x, y, .008 * u, '205,250,230', a * (.35 + .35 * Math.sin(t * 2 + i))); } }     // 멈춘 듯 떠 있는 먼지
  }, s(e) {
    const { W, H, u, t, k } = e; if (!e.s.i) e.s.i = Array.from({ length: 9 }, (_, i) => ({ x: (i + .5) / 9 * W + rnd(-.04, .04) * W, y: -rnd(.05, .9) * H, r: rnd(TAU), w: rnd(-4, 4), z: i % 2, h: rnd(.85, 1.2) })); const sp = t < .75 ? 1 : Math.max(.025, Math.exp(-(t - .75) * 3.6)), a = fade(k, .02, .15); if (!e.bare) for (const q of e.s.i) { q.y += sp * 1.25 * H * e.dt; q.r += q.w * sp * e.dt; }
    return { lights: [lamp3(W / 2, H / 2, '175,240,212', 2.2 * clamp((t - .7) * 2) * a)], sprites: e.bare ? [] : e.s.i.map(q => ({ name: q.z ? 'feather' : 'goblet', x: q.x, y: q.y, h: (q.z ? .24 : .19) * u * q.h, rot: q.r, a, lum: .7, lit: .5 })) };
  } },
  alohomora: { d: 3.6, f(e) {
    const { ctx: c, u, t, g } = e; c.globalCompositeOperation = 'lighter'; if (t < .8) { glow(c, g.x, g.y + .05 * u, .10 * u, '255,226,140', t); return; }
    burst(e, 'b', 80, sparks(e, g.x, g.y - .05 * u, .8, ['255,215,110', '255,245,200'], 1.5)); glow(c, g.x, g.y, .5 * u, '255,210,110', .45 * clamp(1 - (t - .8) / 1.4)); move(e, .6, 1.2); dots(e);
  }, s(e) {
    const { u, t, g, k } = e, op = ease((t - .8) * 1.8), j = t < .8 ? Math.sin(t * 60) * .006 * u : 0, a = fade(k, .06, .18), h = .95 * u, w = h * .75, base = { full: 1, h, a, lum: .75, lit: .45 };
    return { lights: [lamp3(g.x, g.y, '255,214,120', 1 + 6 * hit(t, .8, 1.7))], sprites: e.bare ? [] : [{ ...base, name: 'shackle', x: g.x + j - w * .1755, y: g.y - h * .04 - op * .045 * u, piv: [.3245, .54], rot: op * .42 }, { ...base, name: 'padlock', x: g.x + j, y: g.y, piv: [.5, .5] }] };
  } },
  locomotor: { d: 4.6, f(e) {
    const { ctx: c, u, t, k, tip } = e, q = e.s.at; if (!q) return; c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(206,170,255,${.22 * fade(k)})`; c.lineWidth = (.010 - i * .003) * u; c.beginPath(); for (let j = 0; j <= 20; j++) { const z = j / 20, s = Math.sin(z * Math.PI) * .03 * u * Math.sin(t * 6 + z * 9 + i * 2); c[j ? 'lineTo' : 'moveTo'](mix(tip.x, q.x, z) + s, mix(tip.y, q.y - .1 * u, z) + s); } c.stroke(); }
    spawn(e, 50, () => ({ x: q.x + rnd(-.18, .18) * u, y: q.y + .13 * u, vx: rnd(-.05, .05) * u, vy: rnd(.02, .14) * u, l: .9, r: rnd(.003, .008) * u, c: '205,165,255' })); move(e); dots(e, fade(k, .05, .15));
  }, s(e) {
    const { W, H, u, t, tip } = e, q = e.s.at ||= { x: -.25 * W, y: H * .82 }, tx = t < 3.4 ? tip.x : W * 1.4, ty = t < 3.4 ? clamp(tip.y + .2 * u, .3 * H, .84 * H) : H * .5, px = q.x; q.x += (tx - q.x) * (1 - Math.exp(-2.4 * e.dt)); q.y += (ty - q.y) * (1 - Math.exp(-2 * e.dt)); const v = (q.x - px) / Math.max(e.dt, .001) / W, y = q.y + Math.sin(t * 3) * .012 * u;
    return { lights: [lamp3(q.x, y + .12 * u, '190,150,255', 2 * fade(e.k))], sprites: [{ name: 'chest', x: q.x, y, h: .36 * u, rot: -clamp(v * .5, -.3, .3), lum: .6, lit: .3 }] };
  } },
  revelio: { d: 4.4, f(e) {
    const { ctx: c, W, H, u, t, k, o } = e, R = Math.hypot(W, H), r = ease(t / 2.2) * R; c.globalCompositeOperation = 'lighter';
    if (t < 2.4) { const a = 1 - t / 2.4; ring(c, o.x, o.y, r, .045 * u, `rgba(120,200,255,${.16 * a})`, .008, 10, t * 3); ring(c, o.x, o.y, r, .014 * u, `rgba(190,238,255,${.7 * a})`, .008, 10, t * 3); ring(c, o.x, o.y, r * .86, .006 * u, `rgba(155,231,255,${.4 * a})`, .012, 8, -t * 3); }
    const fx = .92 * W, fy = -.62 * H, fl = Math.hypot(fx, fy), n = Math.max(6, Math.round(fl / (.155 * u))), ang = Math.atan2(fx, -fy); e.s.f ||= Array.from({ length: n }, (_, i) => { const z = (i + .5) / n, o = (i % 2 ? .034 : -.034) * u; return { x: W * .04 + fx * z - fy / fl * o, y: H * .86 + fy * z + fx / fl * o, a: ang + (i % 2 ? .10 : -.10) }; });
    if (!e.bare) e.s.f.forEach((q, i) => { const a = clamp((r - Math.hypot(q.x - o.x, q.y - o.y)) / (.2 * u)) * fade(k, .01, .25) * (.78 + .22 * Math.sin(t * 2.2 + i)); if (a <= 0) return; glow(c, q.x, q.y, .085 * u, '96,196,255', .42 * a); at(c, q.x, q.y, u / 100 * .52, q.a, c => { if (i % 2) c.scale(-1, 1); for (const [w, z] of [[1.6, .10], [.8, .16], [0, .50]]) { c.globalAlpha = a * z; shape(c, 'M-1.2 -9.4C2.2 -10 4.3 -6.6 3.9 -3.2C3.6 -.9 2.6 .8 2.3 2.6L-2.4 2.2C-2.6 .2 -3.7 -1.4 -3.9 -3.9C-4.1 -6.8 -3.2 -9.1 -1.2 -9.4ZM-2.3 4.1L2.2 4.4C2.7 7.6 1.6 9.6 -.3 9.5C-2.2 9.4 -2.9 7.2 -2.3 4.1Z', '#d9f5ff', w ? '#8fdcff' : null, w); } }); });
    spawn(e, 40, () => ({ x: rnd(W), y: rnd(H), vx: 0, vy: -.03 * u, l: 1.2, r: .004 * u, c: '155,231,255' })); move(e); dots(e, fade(k));
  }, s(e) { const { W, H, t, k, o } = e, q = clamp(t / 1.8); return { ex: 1 - .25 * fade(k), lights: [lamp3(mix(o.x, W / 2, q), mix(o.y, H / 2, q), '140,215,255', 4.5 * fade(k, .05, .5), 1.4 + 2 * q)] }; } },
  silencio: { d: 3.4, f(e) {
    const { ctx: c, u, t, k, g } = e, a = fade(k, .05, .2), m = 1 - io((t - .5) / 1.1); c.globalCompositeOperation = 'lighter';
    if (m > .01) for (let i = 0; i < 7; i++) { const q = (t * .9 + i / 7) % 1, r = (.06 + q * .62) * u * mix(.25, 1, m); ring(c, g.x, g.y, r, .011 * u * (1 - q) * m, `rgba(220,225,255,${.75 * (1 - q) * m * a})`, .035 * m, 13, t * 24 + i, .92); }      // 퍼지던 소리가 한 점으로 움츠러든다
    const z = ease((t - .5) / 1.1); if (z > 0) { const r = mix(.75, .30, z) * u, q = c.createRadialGradient(g.x, g.y, r * .5, g.x, g.y, r); q.addColorStop(0, 'rgba(120,140,220,0)'); q.addColorStop(.9, `rgba(170,185,255,${.26 * a * z})`); q.addColorStop(.98, `rgba(235,240,255,${.7 * a * z})`); q.addColorStop(1, 'rgba(200,210,255,0)'); c.fillStyle = q; c.beginPath(); c.arc(g.x, g.y, r, 0, TAU); c.fill(); if (t > 1.6) { burst(e, 'b', 34, sparks(e, g.x, g.y, .45, ['215,225,255', '255,255,255'], 1.1)); glow(c, g.x, g.y, .3 * u, '190,205,255', .6 * hit(t, 1.6, 4)); } } move(e, .08, 1.6); dots(e, a);
  }, s(e) { const a = fade(e.k, .05, .2), z = clamp((e.t - .4) / 1.2); return { ex: 1 - .30 * z * a, lights: [lamp3(e.g.x, e.g.y, '180,195,255', 1.2 * a + 5 * hit(e.t, 1.6, 4))] }; } },
  reparo: { d: 4, f(e) {
    const { ctx: c, u, t, k, g } = e, z = io((t - .5) / 1.7), P = picture('vase'), n = 11, h = .52 * u; e.s.v ||= Array.from({ length: n }, (_, i) => ({ dx: Math.cos(i * 2.4) * rnd(.22, .46), dy: Math.sin(i * 2.4) * rnd(.16, .36), r: rnd(-3, 3), a: (i + rnd(-.28, .28)) * TAU / n }));
    if (!e.bare && P) {
      const w = h * P.px[0] / P.px[1], cx = 0, cy = .10 * h; c.globalAlpha = fade(k, .05, .18);
      for (let i = 0; i < n; i++) { const v = e.s.v[i], b = e.s.v[(i + 1) % n], q = (1 - z) ** 1.2, a0 = v.a, a1 = b.a + (i === n - 1 ? TAU : 0); c.save(); c.translate(g.x + v.dx * q * u, g.y + (v.dy * q + .10 * q * Math.sin(t * 2 + i) * .3) * u); c.rotate(v.r * q); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a0) * h, cy + Math.sin(a0) * h); c.lineTo(cx + Math.cos((a0 + a1) / 2) * h * 1.2, cy + Math.sin((a0 + a1) / 2) * h * 1.2); c.lineTo(cx + Math.cos(a1) * h, cy + Math.sin(a1) * h); c.closePath(); if (z < 1) c.clip(); if (z < 1 || i === 0) c.drawImage(P.i, 0, 0, ...P.px, -w / 2, -h / 2, w, h); c.restore(); }
      // 이어지는 금을 따라 빛이 흐른다
      const s = clamp((z - .75) * 4) * clamp(1 - (t - 2.3) / .9); if (s > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (const v of e.s.v) { const l = h * .30; c.strokeStyle = `rgba(170,255,220,${.8 * s})`; c.lineWidth = .005 * u; c.beginPath(); c.moveTo(g.x, g.y + cy); c.lineTo(g.x + Math.cos(v.a) * l * .55, g.y + cy + Math.sin(v.a) * l); c.stroke(); } c.restore(); } c.globalAlpha = 1;
    }
    c.globalCompositeOperation = 'lighter'; if (z > 0 && z < 1) for (let i = 0; i < 3; i++) { const y = g.y + Math.sin(t * 6 + i * 2.1) * .22 * u, x = g.x + Math.cos(t * 6 + i * 2.1) * .28 * u; glow(c, x, y, .05 * u, '150,255,215', .9); spawn(e, 40, () => ({ x, y, vx: 0, vy: 0, l: .6, r: .006 * u, c: '150,255,215' })); }
    if (z >= 1) { burst(e, 'b', 46, sparks(e, g.x, g.y, .6, ['150,255,215', '255,255,255'], 1.1)); glow(c, g.x, g.y, .45 * u, '150,255,215', .4 * clamp(1 - (t - 2.2) / .8)); } move(e, 0, 1.4); dots(e);
  }, s(e) { const z = io((e.t - .5) / 1.7); return { lights: [lamp3(e.g.x, e.g.y, '150,255,215', 1.8 * z * fade(e.k) + 5 * hit(e.t, 2.2, 3))] }; } },
  riddikulus: { d: 4.8, f(e) {
    const { ctx: c, u, t, k, g } = e, pop = t - 1;
    if (pop < 0) { if (e.bare) { c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, .4 * u * t, '255,190,225', .5); return; }
      for (let i = 0; i < 22; i++) { const a = i * 2.4, r = (.05 + .17 * ((i * .618) % 1)) * u, x = g.x + Math.cos(a + t * .9) * r * .8, y = g.y + Math.sin(a + t * .9) * r * 1.25 - .03 * u; glow(c, x, y, (.13 + .04 * Math.sin(t * 5 + i)) * u, '6,7,11', .62 * clamp(t * 4)); } c.globalCompositeOperation = 'lighter'; for (const d of [-1, 1]) { glow(c, g.x + d * .045 * u, g.y - .07 * u, .045 * u, '255,50,30', .9); glow(c, g.x + d * .045 * u, g.y - .07 * u, .014 * u, '255,220,180', 1); } return; }       // 겁을 주는 검은 연기 덩어리
    if (!e.s.c) e.s.c = Array.from({ length: 100 }, () => { const a = rnd(TAU), v = rnd(.3, 1.2) * u; return { x: g.x, y: g.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .4 * u, r: rnd(TAU), w: rnd(-9, 9), c: ['#e8553a', '#f2c34d', '#3f9fb0', '#ef8abf', '#8fe3c0'][Math.floor(rnd(5))] }; });
    c.globalAlpha = fade(k, .02, .14); for (const q of e.s.c) { q.vy += .95 * u * e.dt; q.vx *= .985; q.x += q.vx * e.dt; q.y += q.vy * e.dt; q.r += q.w * e.dt; const s = Math.cos(q.r * 2); at(c, q.x, q.y, u / 100, q.r, c => { c.fillStyle = q.c; c.fillRect(-1.2, -.65 * s, 2.4, 1.3 * s); c.fillStyle = `rgba(255,255,255,${.35 * Math.max(0, s)})`; c.fillRect(-1.2, -.65 * s, 2.4, .5 * s); }); }
    c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; glow(c, g.x, g.y, .6 * u, '255,190,225', .7 * clamp(1 - pop / .4));
  }, s(e) { const { u, t, g, k } = e, pop = t - 1, b = Math.abs(Math.sin(pop * 5)) * .06 * u; return { lights: [lamp3(g.x, g.y, '255,185,222', .6 + 7 * hit(t, 1, 3))], sprites: e.bare || pop < 0 ? [] : [{ name: 'funny', x: g.x + Math.sin(pop * 1.7) * .14 * u, y: g.y + .34 * u - b, h: .66 * u * (.6 + .4 * ease(pop * 4)), piv: [.5, 0], f: t * 3.2, loop: 1, rot: Math.sin(pop * 5) * .08, a: fade(k, .02, .14), lum: .9, lit: .25 }] }; } },
  finite: { d: 3.4, f(e) {
    const { ctx: c, W, H, u, t } = e, x = W / 2, y = H / 2, z = io(t / 1.7); c.globalCompositeOperation = 'lighter';
    if (t < 1.7) for (let i = 0; i < 26; i++) { const a = i * 2.4 + t * 2.6, r = (1 - z) * (.3 + (i % 7) * .075) * u, col = ['255,115,82', '255,214,92', '155,231,255', '214,179,255'][i % 4]; for (let j = 0; j < 6; j++) glow(c, x + Math.cos(a - j * .09) * r, y + Math.sin(a - j * .09) * r * .8, (.040 - j * .005) * u, col, .8 - j * .13); glow(c, x + Math.cos(a) * r, y + Math.sin(a) * r * .8, .012 * u, '255,255,255', .9); }
    const q = (t - 1.6) / 1.2; if (q > 0 && q < 1) { for (const m of [1, .72, .45]) ring(c, x, y, ease(q) * .85 * u * m, .016 * u * (1 - q) * m, `rgba(240,248,255,${1 - q})`, .006, 9, t * 4); glow(c, x, y, .55 * u, '235,245,255', .75 * (1 - q)); }
    if (t > 1.6) burst(e, 'b', 80, sparks(e, x, y, .8, ['235,245,255', '180,205,230'], 1.5)); move(e, .15, 1.6); dots(e);
  }, s(e) { const { W, H, t, k } = e; return { ex: 1 - .35 * clamp(t / 1.6) * fade(k, .01, .3), lights: [lamp3(W / 2, H / 2, '235,240,255', 1.2 * clamp(t / 1.6) * fade(k, .01, .3) + 10 * hit(t, 1.6, 3))] }; } },
  patronum: { d: 6.2, at(e) { const z = (e.t - .8) / 4.6; return z > 0 && { x: mix(-.3, 1.3, z) * e.W, y: e.H * .52 }; }, f(e) {
    const { ctx: c, u, t, k, tip } = e, a = fade(k, .05, .14), p = this.at(e); c.globalCompositeOperation = 'lighter';
    if (t < 1.4) { glow(c, tip.x, tip.y, .5 * u * ease(t), '190,225,255', .6); spawn(e, 120, () => ({ x: tip.x, y: tip.y, vx: rnd(-.4, .4) * u, vy: rnd(-.4, .4) * u, l: 1.2, r: rnd(.006, .018) * u, c: '185,222,255' })); }
    if (p) { spawn(e, 170, () => ({ x: p.x - rnd(-.18, .34) * u, y: p.y + rnd(-.10, .30) * u, vx: rnd(-.14, .02) * u, vy: rnd(-.06, .05) * u, l: rnd(.8, 2), r: rnd(.006, .022) * u, c: '165,212,255' })); glow(c, p.x, p.y, .70 * u, '150,205,255', .30 * a); glow(c, p.x + .16 * u, p.y - .18 * u, .26 * u, '215,235,255', .22 * a); }
    move(e, 0, .8); dots(e, .42 * a);
  }, s(e) { const { u, t, k } = e, a = fade(k, .05, .14), p = this.at(e); return { ex: 1 - .42 * a, tip: { col: '190,220,255', pow: .5 + 4 * clamp(t) * clamp((2.2 - t) / 1.2) }, lights: p ? [lamp3(p.x, p.y, '165,205,255', 7 * a, 1.7)] : [], sprites: p ? [{ name: 'stag', x: p.x, y: p.y, h: .86 * u, f: t * 11, loop: 1, a, lum: 1.45, lit: 0, tint: [.86, .96, 1.12], rot: Math.sin(t * 4.3) * .03 }] : [] }; } },
};

export class Effects {
  constructor() { this.now = null; }
  play(id, o, g, onend, bare, col) { this.now = { id, bare, col, o: { ...o }, g: { ...g }, t: 0, dt: 0, k: 0, p: [], s: {}, onend }; if (id === 'reparo') picture('vase'); return FX[id].d; }
  stop() { this.now = null; }
  // 시간을 흘리고 무대에 넘길 것을 돌려준다. 그리기(draw)보다 먼저 부른다
  step(W, H, dt, tip) {
    const e = this.now; if (!e) return null; const F = FX[e.id]; e.t += dt; if (e.t >= F.d) { this.now = null; e.onend?.(); return null; }
    if (tip) e.last = tip; Object.assign(e, { W, H, u: Math.min(W, H), dt, k: e.t / F.d, tip: e.last || e.o }); return F.s(e);
  }
  draw(ctx) { const e = this.now; if (!e || !e.u) return; e.ctx = ctx; ctx.save(); FX[e.id].f(e); ctx.restore(); }
}
export { shape, at, clamp, mix, ease, io, rnd };
