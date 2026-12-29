// 내 지팡이: 고를 수 있는 부품과, 1인칭으로 지팡이를 쥔 팔 그림
import { store } from './store.js';
export const PARTS = {
  wood: { kr: '나무', list: { walnut: ['호두나무', '#a8703f', '#7a4a28', '#4a2a16'], oak: ['참나무', '#d6a566', '#ab773e', '#6f4a24'], cherry: ['벚나무', '#c4654a', '#8f3b2a', '#571f18'], ebony: ['흑단', '#5d5450', '#332c2a', '#171312'], birch: ['자작나무', '#f6ead0', '#dcc79c', '#a58c62'], moss: ['이끼나무', '#93a56c', '#647a46', '#3b4b2a'] } },
  body: { kr: '몸통', list: { straight: ['곧은'], curve: ['휘어진'], knot: ['마디진'], twist: ['꼬인'] } },
  grip: { kr: '손잡이', list: { plain: ['민무늬'], ring: ['금속 고리'], wrap: ['가죽 감기'], orb: ['구슬 장식'] } },
  metal: { kr: '장식', list: { gold: ['금', '#ffe9a3', '#d9a83d', '#8a621a'], silver: ['은', '#ffffff', '#b9c6cf', '#6c7a85'], copper: ['구리', '#ffc9a0', '#c97845', '#7d4322'], iron: ['검은 쇠', '#8b949a', '#474f55', '#1f2427'] } },
  glow: { kr: '불빛', list: { white: ['흰빛', '217,247,255'], gold: ['금빛', '255,214,110'], ember: ['불씨', '255,130,80'], leaf: ['초록', '140,245,170'], blue: ['파랑', '110,185,255'], violet: ['보라', '205,155,255'] } },
  sleeve: { kr: '소매', list: { red: ['빨강', '#b3263a'], green: ['초록', '#1f7a4d'], blue: ['파랑', '#2f5fa8'], yellow: ['노랑', '#e0a92e'], gray: ['은회색', '#a9b6bd'] } },
  skin: { kr: '손', list: { a: ['밝은', '#ffe1c8', '#f3c3a0', '#c98a66'], b: ['중간', '#f2c39a', '#dba077', '#a66a48'], c: ['짙은', '#b87d57', '#93603f', '#5f3a24'], d: ['아주 짙은', '#80563d', '#5f3d2a', '#382116'] } },
  hand: { kr: '드는 손', list: { right: ['오른손'], left: ['왼손'] } },
};
export const PRESETS = [
  { kr: '학자', wood: 'walnut', body: 'straight', grip: 'wrap', metal: 'gold', glow: 'white' },
  { kr: '달빛', wood: 'birch', body: 'straight', grip: 'ring', metal: 'silver', glow: 'blue' },
  { kr: '불씨', wood: 'cherry', body: 'twist', grip: 'ring', metal: 'gold', glow: 'ember' },
  { kr: '밤하늘', wood: 'ebony', body: 'curve', grip: 'orb', metal: 'silver', glow: 'violet' },
  { kr: '숲지기', wood: 'oak', body: 'knot', grip: 'plain', metal: 'copper', glow: 'gold' },
  { kr: '덩굴', wood: 'moss', body: 'twist', grip: 'orb', metal: 'copper', glow: 'leaf' },
];
const { kr: _, ...first } = PRESETS[0];
export const my = { ...first, sleeve: 'red', skin: 'a', hand: 'right', ...store.get('wand', {}) };
for (const k in PARTS) if (!PARTS[k].list[my[k]]) my[k] = Object.keys(PARTS[k].list)[0];
export const setWand = o => { for (const k in PARTS) if (o[k]) my[k] = o[k]; store.set('wand', my); };
export const get = (w, k) => PARTS[k].list[w[k]];
export const same = p => ['wood', 'body', 'grip', 'metal', 'glow'].every(k => p[k] === my[k]);

// 끝점이 (0,0), 손잡이 끝이 (0,100)인 지팡이
export function drawWand(c, w) {
  const [, hi, mid, lo] = get(w, 'wood'), [, mh, mm, ml] = get(w, 'metal'), N = 60, G = .7;
  const bend = t => w.body === 'curve' ? Math.sin(Math.min(1, t / G) * Math.PI) * 3.2 : 0;
  const half = t => {
    let r = t < G ? .9 + t / G * 1.5 : 2.9 + Math.sin((t - G) / (1 - G) * Math.PI) * .7;
    if (w.body === 'knot') for (const k of [.16, .33, .52]) r += 1.15 * Math.exp(-(((t - k) / .022) ** 2));
    if (w.body === 'twist' && t < G) r += Math.sin(t * 62) * .42 * (.4 + t);
    return r;
  };
  const side = d => Array.from({ length: N + 1 }, (_, i) => { const t = i / N; return [bend(t) + d * half(t), t * 100]; });
  const out = [...side(-1), ...side(1).reverse()];
  const trace = () => { c.beginPath(); out.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](...p)); c.closePath(); };
  const g = c.createLinearGradient(-3.4, 0, 3.6, 0); g.addColorStop(0, hi); g.addColorStop(.42, mid); g.addColorStop(1, lo);
  c.save(); c.lineJoin = c.lineCap = 'round'; trace(); c.fillStyle = g; c.fill(); c.save(); trace(); c.clip();
  if (w.body === 'twist') { c.strokeStyle = lo; c.lineWidth = .55; for (let y = 2; y < 70; y += 5.1) { c.beginPath(); c.moveTo(-4, y + 3); c.quadraticCurveTo(0, y + 2, 4, y - 2); c.stroke(); } }
  else { c.strokeStyle = lo; c.globalAlpha = .4; c.lineWidth = .35; for (const [x, a, b] of [[-.5, 20, 48], [.8, 34, 66], [-1.2, 52, 69]]) { c.beginPath(); c.moveTo(x + bend(a / 100), a); c.quadraticCurveTo(x + bend((a + b) / 200) + .4, (a + b) / 2, x + bend(b / 100), b); c.stroke(); } c.globalAlpha = 1; }
  if (w.body === 'knot') { c.fillStyle = lo; for (const y of [16, 33, 52]) { c.beginPath(); c.ellipse(.7, y, .8, 1.2, 0, 0, 7); c.fill(); } }
  if (w.grip === 'wrap') { c.fillStyle = '#2c1c16'; c.fillRect(-6, 73, 12, 24); c.strokeStyle = '#7a563f'; c.lineWidth = .7; for (let y = 72; y < 100; y += 3) { c.beginPath(); c.moveTo(-5, y + 2.4); c.lineTo(5, y - .6); c.stroke(); } }
  c.restore();
  const band = (y, h, r) => { const m = c.createLinearGradient(-r, 0, r, 0); m.addColorStop(0, mm); m.addColorStop(.3, mh); m.addColorStop(.6, mm); m.addColorStop(1, ml); c.fillStyle = m; c.beginPath(); c.roundRect(-r, y, r * 2, h, h * .4); c.fill(); };
  if (w.grip === 'ring') { band(67.5, 2.6, 3.5); band(71.4, 1.4, 3.3); band(96, 3.4, 3.7); }
  if (w.grip === 'wrap') { band(70.4, 2.6, 3.7); band(96.6, 3.2, 3.9); }
  if (w.grip === 'orb') { band(68.4, 2.4, 3.6); band(97, 2.2, 3.6); const [, rgb] = get(w, 'glow'), b = c.createRadialGradient(-1.4, 101.6, .4, 0, 103, 4.8); b.addColorStop(0, '#fff'); b.addColorStop(.4, `rgb(${rgb})`); b.addColorStop(1, ml); c.fillStyle = b; c.beginPath(); c.arc(0, 103, 4.6, 0, 7); c.fill(); }
  if (w.grip === 'plain') { c.strokeStyle = lo; c.lineWidth = .8; for (const y of [70, 72.4, 97]) { c.beginPath(); c.moveTo(-2.6, y); c.quadraticCurveTo(0, y + .8, 2.8, y); c.stroke(); } }
  c.restore();
}

// 끝점 tip(px)에 지팡이 끝이 닿도록 팔을 놓는다. 팔은 화면 아래 바깥의 팔꿈치에서 뻗어 나온다
const GRIP = 88, ang = { v: null };
export function drawArm(c, w, tip, W, H, dt, bare) {
  const U = Math.min(W, H), sd = w.hand === 'left' ? -1 : 1, q = U * .0046, L = q;
  const P = { x: W / 2 + sd * U * .44, y: H + U * .34 }, E = { x: W / 2 + sd * U * .62, y: H + U * .5 };
  let a = Math.atan2(P.x - tip.x, P.y - tip.y); a = ang.v = ang.v === null ? a : ang.v + (a - ang.v) * (1 - Math.exp(-dt * 16));   // 손목이 살짝 늦게 따라온다
  // 아래쪽을 겨눌 때는 지팡이를 앞으로 뻗은 것처럼 짧게 보여 손이 화면 안에 남게 한다
  const sin = Math.sin(a), cos = Math.cos(a), k = bare ? 1 : Math.max(.42, Math.min(1, (H - U * .1 - tip.y) / (GRIP * L * Math.max(.3, cos)))), hold = GRIP * k, at = (x, y) => ({ x: tip.x + x * cos * L + y * sin * L, y: tip.y - x * sin * L + y * cos * L });
  const place = () => { c.translate(tip.x, tip.y); c.rotate(-a); c.scale(L, L); };
  if (bare) { c.save(); place(); drawWand(c, w); c.restore(); return; }
  const [, sh, sm, sl] = get(w, 'skin'), lining = get(w, 'sleeve')[1];
  const wr = at(sd * 3, hold + 18), d = Math.hypot(E.x - wr.x, E.y - wr.y) || 1, fx = (E.x - wr.x) / d, fy = (E.y - wr.y) / d, nx = -fy, ny = fx;
  const on = (l, s) => [wr.x + fx * l + nx * s, wr.y + fy * l + ny * s], cuff = Math.min(24 * q, d * .5), end = d + U * .3;
  const poly = p => { c.beginPath(); p.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](...v)); c.closePath(); };
  const across = (r, ...cs) => { const g = c.createLinearGradient(...on(0, r), ...on(0, -r)); cs.forEach((v, i) => g.addColorStop(i / (cs.length - 1), v)); return g; };
  c.save(); c.lineJoin = c.lineCap = 'round';
  // 팔목
  poly([on(-7 * q, 9 * q), on(cuff + 8 * q, 11.5 * q), on(cuff + 8 * q, -11.5 * q), on(-7 * q, -9 * q)]); c.fillStyle = across(11 * q, sd > 0 ? sm : sl, sh, sd > 0 ? sl : sm); c.fill();
  // 소매
  const robe = across(30 * q, '#141d25', '#33434f', '#1c2731', '#0c1218');
  c.fillStyle = robe; c.beginPath(); c.moveTo(...on(cuff, 16 * q)); c.quadraticCurveTo(...on(cuff + 30 * q, 19 * q), ...on(end, 44 * q)); c.lineTo(...on(end, -44 * q)); c.quadraticCurveTo(...on(cuff + 30 * q, -19 * q), ...on(cuff, -16 * q)); c.quadraticCurveTo(...on(cuff - 5 * q, 0), ...on(cuff, 16 * q)); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 1.6 * q; for (const [s0, s1, l0] of [[8, 16, 14], [-5, -9, 20], [-11, -26, 12]]) { c.beginPath(); c.moveTo(...on(cuff + l0 * q, s0 * q)); c.quadraticCurveTo(...on(cuff + 44 * q, s0 * 1.05 * q), ...on(end, s1 * q)); c.stroke(); }
  // 소매 끝단
  c.fillStyle = lining; c.beginPath(); c.moveTo(...on(cuff - 1 * q, 17 * q)); c.quadraticCurveTo(...on(cuff - 6.5 * q, 0), ...on(cuff - 1 * q, -17 * q)); c.lineTo(...on(cuff + 7 * q, -17.6 * q)); c.quadraticCurveTo(...on(cuff + 1.5 * q, 0), ...on(cuff + 7 * q, 17.6 * q)); c.closePath(); c.fill();
  c.strokeStyle = 'rgba(255,255,255,.28)'; c.lineWidth = .9 * q; c.beginPath(); c.moveTo(...on(cuff + 5 * q, 16.6 * q)); c.quadraticCurveTo(...on(cuff - .4 * q, 0), ...on(cuff + 5 * q, -16.6 * q)); c.stroke();
  // 손과 지팡이
  place(); const flip = f => { c.save(); c.translate(0, hold); c.scale(sd * .88, .88); f(); c.restore(); };
  const S = d => new Path2D(d), finger = (d, r) => { c.strokeStyle = sl; c.lineWidth = r + 1.5; c.stroke(S(d)); c.strokeStyle = sm; c.lineWidth = r; c.stroke(S(d)); c.save(); c.translate(-.5, -r * .2); c.strokeStyle = sh; c.lineWidth = r * .42; c.stroke(S(d)); c.restore(); };
  flip(() => { const g = c.createLinearGradient(-14, 0, 20, 6); g.addColorStop(0, sh); g.addColorStop(.6, sm); g.addColorStop(1, sl); const p = S('M-8 25C-15 16 -15 2 -9 -9C-4 -16 11 -17 16 -10C22 0 20 14 13 27C6 32 -3 31 -8 25Z'); c.fillStyle = g; c.fill(p); c.strokeStyle = sl; c.lineWidth = .9; c.stroke(p); });
  c.save(); c.scale(1, k); drawWand(c, w); c.restore();
  flip(() => {
    finger('M13 13.5Q5 10.5 -6 13.5', 7); finger('M16 6Q5 2 -8.5 5.6', 7.8); finger('M16.5 -2.4Q5 -6.8 -9 -2.6', 8.2); finger('M13.6 -10.4Q4 -15 -7.4 -11', 8);
    finger('M-8 21Q-14.5 9 -8.6 -5.5', 8.6); c.fillStyle = 'rgba(255,240,230,.75)'; c.beginPath(); c.ellipse(-8.9, -6.4, 2.1, 3, .35, 0, 7); c.fill();
  });
  c.restore();
}

const seen = {};
export function wandThumb(w) {
  const key = ['wood', 'body', 'grip', 'metal', 'glow'].map(k => w[k]).join(); if (seen[key]) return seen[key];
  const n = document.createElement('canvas'); n.width = 300; n.height = 120; const c = n.getContext('2d'), rgb = get(w, 'glow')[1];
  const g = c.createRadialGradient(30, 22, 0, 30, 22, 30); g.addColorStop(0, `rgba(${rgb},1)`); g.addColorStop(.4, `rgba(${rgb},.4)`); g.addColorStop(1, `rgba(${rgb},0)`); c.fillStyle = g; c.fillRect(0, 0, 70, 60);
  c.translate(30, 22); c.rotate(-1.27); c.scale(2.42, 3.1); c.scale(1.35, .78); drawWand(c, w); return seen[key] = n.toDataURL();
}
