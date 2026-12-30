// 3D를 쓸 수 없는 기기를 위한 평면 무대. stage3d.js와 같은 함수를 갖추고, 미리 그려 둔 그림만 겹쳐 보여 준다
import { glow, clamp } from './effects.js';
import { get } from './wand.js';
import { art } from './lang.js';
const FRESH = { cache: 'no-cache' };          // 그림의 치수는 늘 새것으로 받는다
const src = f => new URL(`../assets/${f}`, import.meta.url).href, img = f => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error(f)); i.src = src(f); });
// 문이 있는 방: 문 안쪽 그림과 닫힌 문짝을 가림판 모양대로 오려 둔다
function leaves(L, mask) {
  const w = L[0].width, h = L[0].height, make = f => { const n = document.createElement('canvas'); n.width = w; n.height = h; f(n.getContext('2d')); return n; }, hole = make(c => { c.drawImage(mask, 0, 0, w, h); const d = c.getImageData(0, 0, w, h); for (let i = 0; i < d.data.length; i += 4) d.data[i + 3] = d.data[i]; c.putImageData(d, 0, 0); });
  const cut = f => make(c => { f(c); c.globalCompositeOperation = 'destination-in'; c.drawImage(hole, 0, 0); }); return [cut(c => c.drawImage(L[2], 0, 0)), cut(c => { c.drawImage(L[0], 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = .8; c.drawImage(L[1], 0, 0); c.globalAlpha = 1; })];
}
const TIP = [.1, .06];          // 손 그림에서 지팡이 끝이 있는 자리

// 흔들리는 불꽃 혀. 바깥은 붉고 안은 노랗다. 더하지 않고 덮어 그려야 하얗게 타지 않는다
function tongue(c, x, y, w, h, sway, stops) {
  const g = c.createLinearGradient(0, y + h * .05, 0, y - h); for (const [k, col] of stops) g.addColorStop(k, col); c.fillStyle = g; c.beginPath(); c.moveTo(x, y + h * .05);
  c.bezierCurveTo(x - w * 1.5, y, x - w * 1.1, y - h * .42, x + sway * .25 - w * .18, y - h * .66); c.quadraticCurveTo(x + sway * .5, y - h * .84, x + sway, y - h); c.quadraticCurveTo(x + sway * .7 + w * .3, y - h * .8, x + sway * .25 + w * .5, y - h * .56); c.bezierCurveTo(x + w * 1.2, y - h * .3, x + w * 1.4, y, x, y + h * .05); c.fill();
}
function flame(c, f, t) {
  const a = f.a ?? 1; if (a < .03) return; const was = c.globalCompositeOperation; glow(c, f.x, f.y - f.h * .3, f.h * .7, '255,92,22', .09 * a); c.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 4; i++) {
    const q = f.s * 40 + i * 1.9, u = (i - 1.5) / 1.5, h = f.h * (.96 - .34 * Math.abs(u)) * (.80 + .16 * Math.sin(t * (5.2 + i * .9) + q) + .06 * Math.sin(t * 13 + q * 2)), x = f.x + u * f.w * .30, sw = Math.sin(t * 2.9 + q) * f.w * .11 + Math.sin(t * 7.3 + q) * f.w * .04;
    tongue(c, x, f.y, f.w * .17, h, sw, [[0, 'rgba(255,128,30,0)'], [.12, `rgba(255,140,36,${.80 * a})`], [.45, `rgba(246,92,16,${.72 * a})`], [.8, `rgba(206,44,6,${.42 * a})`], [1, 'rgba(160,20,0,0)']]);
    if (i % 3) tongue(c, x, f.y, f.w * .10, h * .66, sw * .6, [[0, 'rgba(255,214,120,0)'], [.14, `rgba(255,232,150,${.88 * a})`], [.5, `rgba(255,190,70,${.72 * a})`], [1, 'rgba(255,130,30,0)']]);
  }
  c.globalCompositeOperation = was;
}
export class Flat {
  constructor(cv) { this.cv = cv; this.c = cv.getContext('2d'); this.rooms = {}; this.sprites = {}; this.now = null; this.zoom = 1; this.focus = [.5, .5]; this.t = 0; this.seen = 0; }
  async load() { [this.meta, this.hand] = await Promise.all([fetch(src('rooms/sprites.json'), FRESH).then(r => r.json()), img('arm2d.webp').catch(() => null)]); return this; }
  size(W, H) { this.W = W; this.H = H; this.U = Math.min(W, H); const d = Math.min(1.5, devicePixelRatio || 1); this.cv.width = Math.round(W * d); this.cv.height = Math.round(H * d); this.c.setTransform(d, 0, 0, d, 0, 0); }
  room(name) { return this.rooms[name] ||= (async () => { const j = await (await fetch(src(`rooms/${name}.json`), FRESH)).json(); const L = await Promise.all(j.sets.map(s => img(`rooms/${name}_${s}.webp`))); return { name, ...j, L, K: {}, leaf: j.door ? leaves(L, await img(`rooms/${name}_d.webp`)) : null }; })(); }
  async clip(name) { const r = await this.room(name); for (const k of Object.keys(r.clips || {})) { const f = art(`${name}_${k}`); if (r.K[k]?.name !== f) { r.K[k] = await img(`rooms/${f}.webp`); r.K[k].name = f; } } return r; }
  sprite(name) { return this.sprites[name] ||= img(`rooms/sp_${name}.webp`).then(t => this.sprites[name].got = { ...this.meta[name], t }).catch(() => null); }
  paint(name, cv) { const p = this.sprites[name] = Promise.resolve(); p.got = { n: 1, grid: [1, 1], px: [cv.width, cv.height], full: [cv.width, cv.height], at: [0, 0], t: cv }; }
  async enter(name) { this.want = name; const r = await this.clip(name); if (this.want === name && this.now !== r) { this.now = r; this.seen = 0; } }
  cover() { const a = this.now?.aspect || 1.6, k = this.W / this.H, z = 1 / this.zoom; return k > a ? [z, a / k * z] : [k / a * z, z]; }
  pic(u, v) { const [cx, cy] = this.cover(), k = 1 - 1 / this.zoom; return { x: ((u - .5 - (this.focus[0] - .5) * k) / cx + .5) * this.W, y: (.5 - (v - .5 - (this.focus[1] - .5) * k) / cy) * this.H }; }
  // 색을 입힌 한 장. 같은 장, 같은 색이면 전에 칠한 것을 다시 쓴다 (사파리에는 canvas filter가 없어 곱하기로 칠한다)
  ink(s, f, T) {
    const [w, h] = s.px, q = T.map(v => Math.min(255, Math.round(clamp(v) ** .45 * 32) * 8)), key = `${f}:${q}`, L = s.inks ||= new Map(); let g = L.get(key); if (g) return g;
    if (L.size > 5) { const [k, old] = L.entries().next().value; L.delete(k); g = old; } else { g = document.createElement('canvas'); g.width = w; g.height = h; }
    const c = g.getContext('2d'), at = [(f % s.grid[0]) * w, Math.floor(f / s.grid[0]) * h, w, h, 0, 0, w, h]; c.globalCompositeOperation = 'copy'; c.drawImage(s.t, ...at); c.globalCompositeOperation = 'multiply'; c.fillStyle = `rgb(${q})`; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-in'; c.drawImage(s.t, ...at); L.set(key, g); return g;
  }
  put(p) {
    const s = this.sprites[p.name]?.got, c = this.c; if (!s) { this.sprite(p.name); return; } const n = s.n, f = Math.floor(p.loop ? ((p.f % n) + n) % n : clamp(p.f || 0, 0, n - 1)), [w, h] = s.px, k = p.h / (p.full ? s.full[1] : h); let [a, b] = p.piv || [.5, .5];
    if (p.full) { a = (a * s.full[0] - s.at[0]) / w; b = 1 - ((1 - b) * s.full[1] - s.at[1]) / h; } const X = p.stretch || w * k, Y = h * k, m = p.melt || 0, z = m < 0 ? 1 - clamp(-m * 1.6 - .4) : 1, T = p.tint, dyed = T && Math.min(...T) < .97; if (z <= 0) return;
    c.save(); c.globalAlpha = (p.a ?? 1) * this.seen * (1 - (p.mist || 0) * .6) * (1 - Math.max(0, m)); c.translate(p.x, p.y); c.rotate(-(p.rot || 0)); if (p.flip) c.scale(-1, 1);
    c.drawImage(dyed ? this.ink(s, f, T) : s.t, dyed ? 0 : (f % s.grid[0]) * w, dyed ? 0 : Math.floor(f / s.grid[0]) * h, w, h * z, -a * X, -(1 - b) * Y, X, Y * z); c.restore();
  }
  frame(o, dt) {
    const { c, W, H, U } = this, r = this.now; this.t += dt; this.seen = Math.min(1, this.seen + dt * 1.6); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#080503'; c.fillRect(0, 0, W, H); if (!r) return;
    const a = this.pic(0, 1), b = this.pic(1, 0), w = b.x - a.x, h = b.y - a.y, fl = .92 + .05 * Math.sin(this.t * 9) + .03 * Math.sin(this.t * 17); r.L.forEach((im, i) => { if (r.leaf && i === 2) return; c.globalCompositeOperation = i ? 'lighter' : 'source-over'; c.globalAlpha = clamp((o.w?.[i] ?? 1) * (i ? .8 * fl : 1)); c.drawImage(im, a.x, a.y, w, h); });
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (r.leaf && o.door > 0) { const d = r.door, u = d.w / (d.y * 2 * r.aspect * Math.tan(r.fov * Math.PI / 360)), k = Math.max(.12, Math.cos(o.door * 1.47)), [far, shut] = r.leaf, X = shut.width / w; c.drawImage(far, a.x, a.y, w, h); for (const g of [-1, 1]) { const hx = a.x + (.5 + g * u) * w, lw = u * w; c.save(); c.translate(hx, 0); c.scale(k, 1); c.drawImage(shut, (g < 0 ? hx - a.x : w / 2) * X, 0, lw * X, shut.height, g < 0 ? 0 : -lw, a.y, lw, h); c.restore(); } }
    const q = o.clip, K = q && r.K[q.name], m = K && r.clips[q.name];
    if (m && q.a !== 0) { const f = q.loop ? Math.floor(((q.f % m.n) + m.n) % m.n) : Math.round(clamp(q.f) * (m.n - 1)), cw = K.width / m.grid[0], ch = K.height / m.grid[1], [x0, y0, x1, y1] = m.crop; c.globalAlpha = q.a ?? 1; c.drawImage(K, (f % m.grid[0]) * cw, Math.floor(f / m.grid[0]) * ch, cw, ch, a.x + x0 * w, a.y + (1 - y1) * h, (x1 - x0) * w, (y1 - y0) * h); }
    c.globalAlpha = clamp(1 - (o.ex ?? 1) * this.seen); if (c.globalAlpha > .01) { c.fillStyle = '#080503'; c.fillRect(0, 0, W, H); } c.globalAlpha = 1; c.globalCompositeOperation = 'lighter';
    if ((o.w?.[1] ?? 1) > .3) for (const [u, v, fh] of r.flames) { const p = this.pic(u, v), s = fh * h; glow(c, p.x, p.y - s * .4, s * 2.4, '255,140,50', .35 * fl); glow(c, p.x, p.y - s * .4, s * .7, '255,226,150', .9); }
    for (const l of o.lights) glow(c, l.x, l.y, U * .5, l.col, Math.min(.5, l.pow * .06)); for (const f of o.blaze || []) if (!f.top) flame(c, f, this.t);
    c.globalCompositeOperation = 'source-over'; for (const p of o.sprites || []) this.put(p); for (const f of o.blaze || []) if (f.top) flame(c, f, this.t); if (o.show) this.wand(c, o.wand, o.show.x, o.show.y, o.show.len, o.show.rot);
    if (this.hand && o.arm !== false) { const s = U * 1.5, k = s / this.hand.width; c.save(); c.translate(o.tip.x, o.tip.y); if (o.wand.hand === 'left') c.scale(-1, 1); c.drawImage(this.hand, -TIP[0] * s, -TIP[1] * this.hand.height * k, s, this.hand.height * k); c.restore(); }
  }
  // 손잡이가 아래로 가게 세운 지팡이. (x, y)는 가운데
  wand(c, w, x, y, L, rot) {
    const [a, b, d] = get(w, 'wood'), [m1, m2, m3] = get(w, 'metal'); c.save(); c.translate(x, y); c.rotate(-rot); const g = c.createLinearGradient(-L * .02, 0, L * .02, 0); g.addColorStop(0, d); g.addColorStop(.35, a); g.addColorStop(1, d);
    c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = L * .02; c.shadowOffsetY = L * .012; c.fillStyle = g; c.beginPath(); c.moveTo(-L * .006, -L / 2); c.lineTo(L * .006, -L / 2); c.lineTo(L * .016, L * .14); c.lineTo(L * .021, L / 2); c.lineTo(-L * .021, L / 2); c.lineTo(-L * .016, L * .14); c.closePath(); c.fill(); c.shadowColor = 'transparent';
    const n = c.createLinearGradient(-L * .026, 0, L * .026, 0); n.addColorStop(0, m3); n.addColorStop(.4, m1); n.addColorStop(.7, m2); n.addColorStop(1, m3); c.fillStyle = n; if (w.grip !== 'plain') for (const z of [.13, .47]) c.fillRect(-L * .025, L * z, L * .05, L * .022); if (w.grip === 'orb') glow(c, 0, L * .52, L * .04, get(w, 'glow')[0], 1); c.strokeStyle = b; c.restore();
  }
  thumb(w, X = 300, Y = 120) { const n = document.createElement('canvas'); n.width = X * 2; n.height = Y * 2; const c = n.getContext('2d'), g = c.createRadialGradient(X * .7, Y * .5, 10, X, Y, X * 1.2); g.addColorStop(0, '#8d1c30'); g.addColorStop(1, '#3f0a14'); c.fillStyle = g; c.fillRect(0, 0, X * 2, Y * 2); this.wand(c, w, X, Y, X * 1.72, Math.PI / 2 - .12); return n.toDataURL('image/webp', .86); }
}
