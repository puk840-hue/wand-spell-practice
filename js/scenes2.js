// 나중에 더한 미션 장면 스물한 가지. 쓰는 법은 scenes.js와 같다. m.tip: 지금 지팡이 끝, m.side: 손의 반대편(-1이면 왼쪽)
// cam: 시점(확대, 가로, 세로), ex: 화면 밝기, hush: 해결되면 장소의 소리도 멎는다
import { TAU, glow, clamp, mix, ease, io } from './effects.js';
import { clouds, rain, bolt, glint, NOTE } from './effects2.js';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, NOTES = typeof Path2D === 'undefined' ? null : new Path2D(NOTE);
export const ss = (a, b, x) => io((x - a) / (b - a)), pop = (t, t0, k) => t > t0 ? Math.exp(-(t - t0) * k) : 0;
export const at = (st, u, v) => st.pic(u, v), IH = st => st.H / st.cover()[1], R1 = i => (i * .6180339) % 1, R2 = i => (i * .7548777) % 1, R3 = i => (i * .5698403) % 1;
export const shade = (x, y, w, a, k = .11) => ({ name: 'cloud', x, y, h: w * k, stretch: w, tint: [0, 0, 0], lum: 0, a });          // 물건 밑의 그림자
export const add = (c, f) => { c.save(); c.globalCompositeOperation = 'lighter'; f(); c.restore(); };
// 대연회장 가운데에 선 나무 인형. d_로 시작하는 그림은 모두 발의 자리와 크기를 맞추어 그려 두었다
export const FOOT = .048, spot = st => ({ ...at(st, .5, .125), h: IH(st) * .60 });
export const man = (st, act, f = 0, o = {}) => { const p = spot(st); return { name: 'd_' + act, x: p.x, y: p.y, h: p.h, full: 1, piv: [.5, FOOT], f, lum: .54, lit: .45, ...o }; };
// 잠든 이의 머리 위로 피어오르는 글자
export const zzz = (c, x, y, U, t) => { for (let i = 0; i < 4; i++) { const q = (t * .45 + i / 4) % 1, s = (.016 + .024 * q) * U; c.save(); c.translate(x + (.03 + .10 * q) * U, y - .20 * q * U); c.rotate(-.12 + .1 * sin(t * 2 + i)); c.globalAlpha = Math.min(1, q * 6) * (1 - q); c.lineCap = c.lineJoin = 'round'; for (const [w, col] of [[.42, 'rgba(60,54,130,.55)'], [.22, '#dfe2ff']]) { c.strokeStyle = col; c.lineWidth = w * s; c.beginPath(); c.moveTo(-.55 * s, -.6 * s); c.lineTo(.55 * s, -.6 * s); c.lineTo(-.55 * s, .6 * s); c.lineTo(.55 * s, .6 * s); c.stroke(); } c.restore(); } };
// 화면을 메우는 안개
export const fog = (st, t, n, k, y0, y1, tint, a) => Array.from({ length: n }, (_, i) => { const q = ((R1(i + 1) + t * .020 * (i % 2 ? 1 : -1)) % 1 + 1) % 1; return { name: 'cloud', f: i % 3, x: st.W * (q * 1.3 - .15), y: st.H * mix(y0, y1, R2(i + 1)), h: (.24 + .18 * R3(i)) * st.U, stretch: (.9 + .6 * R1(i + 4)) * st.U, tint, lum: .7, lit: .25, a: a * k * sin(Math.min(1, q * 6, (1 - q) * 6) * Math.PI / 2) }; });
// 연구실 주문에 걸린 결투 상대의 모습. T: 맞은 뒤 흐른 시각. 얼굴이 달라지는 것은 머리만 크게 그린 그림을 겹친다
const face = (p, name, f, o = {}) => ({ name, full: 1, x: p.x, y: p.y - p.h * .705, h: p.h * .407, piv: [.5, .5], f, lum: .54, lit: .45, ...o }), jolt = (T, k = .05, w = 11, d = 1.6) => sin(T * w) * k * Math.exp(-T * d);
// 몸을 묶은 빛나는 끈
function cords(st, name, col) { if (st.sprites[name]) return; const v = document.createElement('canvas'); v.width = 460; v.height = 602; const c = v.getContext('2d'); c.lineCap = 'round'; for (const [y, r] of [[240, 68], [282, 68], [326, 66], [404, 45], [494, 37]]) for (const [w, a, q] of [[26, .12, col], [15, .34, col], [7, .95, col], [2.6, .9, '255,252,240']]) { c.strokeStyle = `rgba(${q},${a})`; c.lineWidth = w; c.beginPath(); c.moveTo(230 - r, y - 5); c.quadraticCurveTo(230, y + 17, 230 + r, y - 5); c.stroke(); } st.paint(name, v); }
const HIT = {
  petrificus: (st, p, T) => [man(st, 'stiff', 0, { rot: jolt(T, .06) })],
  impedimenta: (st, p, T, m) => [man(st, 'aim', idle(m.t0 + (1 - Math.exp(-T * 2.2)) * .5), { tint: [.86, .95, 1.10] })],
  immobulus: (st, p, T, m) => [man(st, 'aim', idle(m.t0), { tint: [.72, .92, 1.16] })],
  incarcerous: (st, p, T) => [man(st, 'rope', clamp(T / 1.1) * 8, { rot: jolt(Math.max(0, T - 1), .04, 9, .8) * (T > 1) })],
  brachiabindo: (st, p, T) => { cords(st, 'cords_b', '150,196,255'); return [man(st, 'stiff', 0, { rot: jolt(T, .05, 13, .5) }), man(st, 'x', 0, { name: 'cords_b', rot: jolt(T, .05, 13, .5), lum: .95, lit: 0, a: ease(T * 2.4) * (.62 + .20 * sin(T * 4)) })]; },
  fulgari: (st, p, T) => { cords(st, 'cords_f', '255,196,84'); return [man(st, 'stiff', 0, { rot: jolt(T, .05, 13, .5) }), man(st, 'x', 0, { name: 'cords_f', rot: jolt(T, .05, 13, .5), lum: 1.25, lit: 0, a: ease(T * 2.4) * (.88 + .12 * sin(T * 5)) })]; },
  somnium: (st, p, T) => [man(st, 'sleep', clamp(T / 1.3) * 9, { rot: sin(T * 1.5) * .010 })],
  levicorpus: (st, p, T) => [{ ...man(st, 'upside', T * 9, { loop: 1 }), y: p.y - p.h * mix(.62, 1.07, ease(T / .6)), piv: [.5, .965], rot: sin(T * 2.1) * .10 * Math.exp(-T * .18) }],
  rictusempra: (st, p, T) => [man(st, 'tickle', Math.floor(T * 15), { loop: 1, x: p.x + sin(T * 17) * .006 * st.U })],
  densaugeo: (st, p, T) => [man(st, 'still', 0, { rot: 0 }), face(p, 'd_teeth', clamp(T / 1.5) * 9)],
  anteoculatia: (st, p, T) => [man(st, 'still'), face(p, 'd_antler', clamp(T / 1.6) * 9, { y: p.y - p.h * .774, h: p.h * .4625 })],
  langlock: (st, p, T) => [man(st, 'still', 0), face(p, 'd_tongue', T < .3 ? 2.4 * (1 - T / .3) : .9 * Math.max(0, sin(T * 11)) * clamp((3.4 - T) * .5))],
  slugulus: (st, p, T) => [man(st, 'retch', T * 1.75, { loop: 1 }), ...[0, 1, 2, 3].map(i => { const z = clamp((T - .55 - i * .57) / .3), d = i % 2 ? 1 : -1, x = p.x + (.03 + d * (.03 + .055 * i) * (.6 + .4 * z)) * p.h; return z <= 0 ? null : { name: 'slug', f: i % 2, x, y: p.y - (z < 1 ? (1 - z * z) * .62 * p.h : 0) + .012 * i * p.h, h: .050 * p.h * (1 + .05 * sin(T * 6 + i)), stretch: .108 * p.h * (1 - .07 * sin(T * 6 + i)), piv: [.5, 0], flip: d < 0, rot: z < 1 ? z * 7 : 0, tint: [1.1, 1.2, .8], lum: .85, lit: .35 }; }).filter(Boolean)],
  mucus: (st, p, T) => { const q = (T + .5) % 1.15, w = q < .5 ? -.05 * (q / .5) ** 2 : .15 * Math.exp(-(q - .5) * 6); return [man(st, 'still', 0, { rot: w, y: p.y, h: p.h * (1 + (q < .5 ? .015 * q : -.05 * Math.exp(-(q - .5) * 7))) })]; },
  melofors: (st, p, T) => [man(st, 'pump', T * 8, { loop: 1, x: p.x + sin(T * 1.9) * .03 * p.h })],
  entomorphis: (st, p, T) => [man(st, 'bug', T * 12, { loop: 1, x: p.x + Math.round(sin(T * 2.3) * 3) / 3 * .03 * p.h })],
  cantis: (st, p, T) => [man(st, 'sing', T * 9, { loop: 1 })],
  colloshoo: (st, p, T) => [man(st, 'wobble', T * 9, { loop: 1 })],
  locomotormortis: (st, p, T) => [man(st, 'wobble', T * 6.5, { loop: 1, x: p.x + sin(T * 2.6) * .02 * p.h })],
  inflatus: (st, p, T) => { const k = ease(T / .9), g = st.sprites.d_still?.got; return [man(st, 'still', 0, { y: p.y - (.10 * k + .025 * sin(T * 1.7) * k) * p.h, x: p.x + sin(T * .9) * .06 * p.h * k, rot: sin(T * 1.2) * .10 * k, stretch: g ? g.px[0] * p.h / g.full[1] * (1 + .62 * k + .03 * sin(T * 30) * (1 - k)) : undefined })]; },
};
// 상대를 바꾼 주문이 화면에 남기는 것들: 잠, 노래, 재채기
function aftermath(c, id, T, p, U, t) {
  if (id === 'somnium' && T > .8) zzz(c, p.x, p.y - p.h * .80, Math.max(U * .8, p.h * 1.1), t);
  if (id === 'cantis') { c.save(); for (let i = 0; i < 6; i++) { const q = (T * .42 + i / 6) % 1, s = (.0026 + .0022 * R1(i)) * p.h, a = Math.min(1, q * 6) * (1 - q) * ease(T * 2); c.save(); c.translate(p.x + (.05 + .30 * q * (i % 2 ? 1 : -1) + .02 * sin(T * 4 + i)) * p.h, p.y - (.74 + .34 * q) * p.h); c.rotate(.25 * sin(T * 3 + i)); c.scale(s, s); c.globalAlpha = a; c.lineWidth = 3; c.strokeStyle = 'rgba(70,34,10,.8)'; c.stroke(NOTES); c.fillStyle = i % 2 ? '#ffe08a' : '#ffc4e6'; c.fill(NOTES); c.restore(); } c.restore(); }
  if (id === 'mucus') { const q = (T + .5) % 1.15 - .5; if (q > 0 && T > .1) { c.save(); for (let i = 0; i < 22; i++) { const z = q / (.35 + .3 * R1(i)); if (z >= 1) continue; const a = -.2 + .9 * R2(i), v = (.12 + .34 * R3(i)) * p.h, d = i % 2 ? 1 : -1, x = p.x + d * cos(a) * v * z, y = p.y - .74 * p.h + sin(a) * v * z * .6 + z * z * .10 * p.h; c.fillStyle = `rgba(206,236,150,${.75 * (1 - z)})`; c.beginPath(); c.arc(x, y, (.004 + .006 * R1(i + 3)) * p.h, 0, TAU); c.fill(); } c.restore(); } }
}
const TIP = [[.551, .825], [.558, .819], [.583, .817], [.576, .821], [.596, .789], [.503, .680], [.554, .718], [.593, .815]], idle = t => abs((t * 2.6) % 6 - 3);
const wandAt = (st, f) => { const p = spot(st), i = clamp(Math.floor(f), 0, 7), a = TIP[i], b = TIP[Math.min(7, i + 1)], q = f - i; return { x: p.x + (mix(a[0], b[0], q) - .5) * p.h * 460 / 602, y: p.y - (mix(a[1], b[1], q) - FOOT) * p.h }; };          // 인형이 쥔 지팡이의 끝(d_aim의 장마다 잰 자리)
// 붉은 주문이 a에서 b로 날아간다
function streak(c, a, b, k, U, col = '255,86,62') { if (k <= 0 || k >= 1) return; const x = mix(a.x, b.x, k), y = mix(a.y, b.y, k), q = Math.max(0, k - .22), x0 = mix(a.x, b.x, q), y0 = mix(a.y, b.y, q); add(c, () => { c.lineCap = 'round'; for (const [w, al, cl] of [[.040, .22, col], [.016, .75, col], [.005, 1, '255,240,226']]) { c.strokeStyle = `rgba(${cl},${al})`; c.lineWidth = w * U * (.4 + .9 * k); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke(); } glow(c, x, y, .13 * U * (.4 + .9 * k), col, .9); }); }

export const SCENE2 = {
  /* ---------- 1학년 ---------- */
  // 안개가 걷히면 호수 건너 성의 창에 불이 켜져 있다
  fog: { room: 'dock', pics: ['cloud'], amb: 'amb_lake', d: 4, f(t, s, st) {
    const { W, H, U } = st, k = 1 - ss(.05, .8, s), n = 28; return { w: [1 - .45 * k, 1, .20 + .80 * ss(.35, 1, s)], sprites: s >= 1 ? [] : Array.from({ length: n }, (_, i) => { const a = R1(i + 1), b = R2(i + 1), dir = a < .5 ? -1 : 1, go = ss(.0, .75, s * 1.1 - b * .18), z = i / n; return { name: 'cloud', f: i % 3, x: (a * 1.3 - .15) * W + sin(t * .10 + i * 2) * .06 * W + dir * go * W * 1.05, y: H * (.02 + .92 * b) + sin(t * .16 + i) * .015 * H - go * .10 * H, h: (.42 + .30 * R3(i)) * U * (.8 + .5 * z) * (1 + go * .4), stretch: (1.5 + .8 * R3(i + 5)) * U * (1 + go * .5), flip: i % 2, tint: [.80, .90, 1.05], lum: .62, lit: .20, fog: [.02, .03, .045], mist: .35, a: .62 * (1 - go) }; }) };
  } },
  mud: { room: 'corr', d: 2.8, f(t, s) { return { clip: { name: 'mud', f: 0, a: 1 - ss(0, .95, s) } }; }, over(c, t, s, st, W, H, U) { if (s <= 0 || s >= 1) return; for (let i = 0; i < 12; i++) { const z = s * 1.5 - R1(i + 3) * .5; if (z <= 0 || z >= 1) continue; const p = at(st, .22 + .56 * R2(i + 2), .05 + .34 * R3(i + 1)); glint(c, p.x, p.y, .06 * U * sin(z * Math.PI), sin(z * Math.PI), '214,240,255'); } } },
  // 연습용 인형이 쉴 새 없이 저주를 쏜다. 방패가 서면 튕겨 나간 저주에 제가 맞고 넘어진다
  guard: { room: 'great', pics: ['d_aim', 'd_knock', 'cloud'], d: 3, snd: [[.12, 'zap'], [.34, 'clack']], beat: t => Math.floor((t + .85) / 3.2), beatSnd: 'zap', f(t, s, st, m) {
    const T0 = m.t || 0, on = s > 0, q = on ? T0 < 1.3 ? T0 + 2.0 : 0 : t % 3.2, f = q > 2.0 && q < 2.9 ? 4 + (q - 2.0) / .9 * 3 : idle(t), hurt = on && T0 > 1.02, b = (q - 2.38) / .34, back = on ? (T0 - .74) / .28 : 0, p = spot(st), w = wandAt(st, f);
    return { sprites: [shade(p.x, p.y, p.h * .34, .6), hurt ? man(st, 'knock', clamp((T0 - 1.02) / 1.15) * 14, { y: p.y + .10 * p.h * ss(1.4, 2.1, T0) }) : man(st, 'aim', f)], lights: [b > 0 && b < 1 ? { ...w, z: 2.4, col: '255,80,60', pow: 3.4 } : { ...w, z: 3, col: '255,90,70', pow: hurt ? 0 : 1.1 * clamp((q - 1.2) / .8) }], b, back, tip: w, p, on, hurt, q };
  }, over(c, t, s, st, W, H, U, o) {
    const far = o.on ? { x: W * .47, y: H * .60 } : { x: W * (.18 + .10 * (Math.floor(t / 3.2) % 3)), y: H * 1.12 }; if (!o.hurt && o.q > 1.2 && o.q < 2.4) add(c, () => glow(c, o.tip.x, o.tip.y, (.02 + .05 * (o.q - 1.2)) * U, '255,96,70', .9)); streak(c, o.tip, far, o.b, U); if (o.on) streak(c, far, { x: o.p.x, y: o.p.y - o.p.h * .62 }, o.back, U);
  } },

  /* ---------- 2학년 ---------- */
  // 호수 한가운데 바위에 놓인 열쇠. 주문이 닿으면 물 위를 날아와 지팡이 끝에 머문다
  key: { room: 'dock', pics: ['key'], amb: 'amb_lake', d: 1.7, snd: [[.03, 'whish'], [.94, 'keys']], f(t, s, st, m) {
    const U = st.U, a = at(st, .456, .352), T = m.tip || a, z = s ** 1.8, x = mix(a.x, T.x + (m.side || -1) * .05 * U, z), y = mix(a.y, T.y - .07 * U, z) - sin(z * Math.PI) * .16 * U + (s >= 1 ? sin(t * 2) * .008 * U : 0), h = mix(.085 * IH(st), .30 * U, z ** 1.6);
    return { sprites: [{ name: 'key', x, y, h, rot: mix(.62, -.32, z) + (s > 0 && s < 1 ? z * TAU * 2 : 0) + (s >= 1 ? sin(t * 1.6) * .10 : 0), lum: .95, lit: .5 }], lights: [{ x, y, z: 2.6, col: '255,214,130', pow: .9 + .5 * sin(t * 2.2) ** 2 + 2.5 * pop(m.t || 0, 1.65, 3) }], x, y, h, z };
  }, over(c, t, s, st, W, H, U, o) { const q = (t % 2.6) / .7, a = s > 0 ? 0 : sin(clamp(q) * Math.PI); add(c, () => { glow(c, o.x, o.y, o.h * (.9 + .1 * sin(t * 3)), '255,210,120', .30); if (s > 0 && s < 1) for (let i = 1; i < 9; i++) { const p = at(st, .456, .352); glow(c, mix(o.x, p.x, i * .03 * o.z), mix(o.y, p.y, i * .03 * o.z) + sin(i * 2 + t * 9) * .008 * U, (.030 - i * .003) * U, '255,226,150', .6); } }); glint(c, o.x + o.h * .12, o.y - o.h * .26, .055 * U * a, a, '255,236,180'); } },
  // 복도를 꽉 막은 호박
  pumpkin: { room: 'corr', pics: ['giant', 'cloud'], d: 2.6, snd: [[.84, 'pop']], f(t, s, st) {
    const k = [.04, .30, .56].reduce((q, z) => q + ss(z, z + .20, s), 0) / 3, p = at(st, .5, mix(.050, .175, k)), h = IH(st) * mix(.86, .10, k), j = s > 0 && k < 1 ? sin(t * 34) * .035 : 0; return { sprites: [shade(p.x, p.y - h * .01, h * 1.2, .75), { name: 'giant', x: p.x, y: p.y, h: h * (1 + j), stretch: h * 1.02 * (1 - j), piv: [.5, .02], lum: .13, lit: .36, tint: [1.12, .74, .52] }], lights: [{ x: p.x, y: p.y - h * .5, z: 3, col: '170,222,255', pow: 1.5 * ss(0, .1, s) * (1 - ss(.7, 1, s)) }] };
  } },
  // 장난감만 한 조각배가 사람이 탈 만큼 커진다
  boat: { room: 'dock', pics: ['boat'], amb: 'amb_lake', d: 2.8, snd: [[.05, 'splash']], f(t, s, st, m) {
    const q = clamp(s / .82), k = io(q) + .10 * sin(q * 22) * (1 - q) * q, a = at(st, .575, .205), z = at(st, .5, .125), h = mix(IH(st) * .050, Math.min(IH(st) * .335, st.W * .36), k), p = { x: mix(a.x, clamp(st.W / 2 + (m.side || -1) * .17 * st.U, h * 1.13, st.W - h * 1.13), k), y: mix(a.y, z.y, k) }, b = sin(t * 1.15) * .010 * h * 2, r = sin(t * .9) * .018, y = p.y + b;
    return { sprites: [{ name: 'boat', x: p.x, y: y + h * .10, h: -h * .80, stretch: -h * 2.207, flip: 1, piv: [.5, .06], rot: -r, lum: .16, lit: .2, tint: [.55, .72, 1.1], a: .55, wave: .010 }, { name: 'boat', x: p.x, y, h, piv: [.5, .10], rot: r, lum: .24, lit: .55, tint: [.60, .74, .98] }], lights: [{ x: p.x + h * .77, y: y - h * .66, z: 2.6, col: '255,184,96', pow: .5 + 2.4 * k }], x: p.x, y, h, k };
  }, over(c, t, s, st, W, H, U, o) { add(c, () => { glow(c, o.x + o.h * .765, o.y - o.h * .62, o.h * .34, '255,190,104', .75); glow(c, o.x + o.h * .765, o.y - o.h * .62, o.h * .07, '255,240,200', .9); }); c.save(); c.lineWidth = .003 * U; for (let i = 0; i < 4; i++) { const z = (t * .28 + i / 4) % 1, w = o.h * (1.15 + z * (.35 + 1.1 * ss(0, .3, s) * (1 - ss(.8, 1, s)))); c.strokeStyle = `rgba(170,200,232,${.26 * (1 - z) * Math.min(1, z * 5)})`; c.beginPath(); c.ellipse(o.x, o.y + o.h * .02, w, w * .085, 0, 0, TAU); c.stroke(); } c.restore(); } },

  /* ---------- 3학년 ---------- */
  wilt: { room: 'green', pics: ['bloom'], amb: 'amb_night', d: 4.2, f(t, s, st) { const p = at(st, .5, .178); return { sprites: [bloom(st, p, 15 * clamp((s - .02) / .94))], lights: [{ x: p.x, y: p.y - st.U * .25, z: 2.2, col: '190,255,150', pow: 1.8 * ss(0, .3, s) * (1 - ss(.7, 1, s)) }], p }; },
    over(c, t, s, st, W, H, U, o) { if (s <= .1) return; add(c, () => { for (let i = 0; i < 26; i++) { const z = (t * (.10 + .06 * R1(i)) + R2(i)) % 1; glow(c, o.p.x + (R1(i) - .5) * .95 * U + sin(t + i) * .02 * U, o.p.y - z * .75 * U, (.004 + .004 * R3(i)) * U * 3, i % 3 ? '200,255,150' : '255,236,190', .55 * sin(z * Math.PI) * ss(.1, .5, s)); } }); } },
  // 꽃밭을 갉아 먹는 벌레 떼. 새들이 날아와 쫓는다(새는 아비스 주문의 효과가 그린다)
  bugs: { room: 'green', pics: ['bloom', 'bird'], amb: 'amb_bugs', hush: 1, d: 3.6, f(t, s, st, m) { const p = at(st, .5, .178), ice = s > 0 && m.spell === 'immobulus'; if (s <= 0) m.t0 = t; return { sprites: [bloom(st, p, 15)], p, ice, still: ice ? m.t0 + Math.max(0, (m.t || 0) - 1.7) : null, cold: ice ? 1 - ss(.42, .5, s) : 0 }; }, over(c, t, s, st, W, H, U, o) {
    if (o.ice) { t = o.still; s = clamp((s - .47) / .53); } const n = 110; c.save(); for (let i = 0; i < n; i++) { const off = clamp(s * 1.5 - R2(i) * .55) ** 2; if (off >= 1) continue; const a = i * 2.399, r = (.10 + .42 * R1(i)) * U, w = t * (1.1 + R3(i)) * (i % 2 ? 1 : -1) + a, x = o.p.x + cos(w) * r * 1.05 + sin(t * 5 + i) * .015 * U + cos(a) * off * W * .8, y = o.p.y - (.10 + .52 * R2(i + 9)) * U + sin(w * 1.7) * r * .22 + cos(t * 7 + i * 3) * .010 * U - off * H * .5, z = (.0045 + .0045 * R3(i + 2)) * U, fl = sin(t * 60 + i * 5);
      c.save(); c.translate(x, y); c.rotate(sin(w * 2 + i) * .7); c.fillStyle = 'rgba(210,220,230,.38)'; for (const d of [-1, 1]) { c.beginPath(); c.ellipse(d * z * 1.1, -z * .5, z * 1.5, z * (.35 + .35 * abs(fl)), d * (.5 + .4 * fl), 0, TAU); c.fill(); } if (o.cold > 0) glow(c, 0, 0, z * 4.5, '150,214,255', .5 * o.cold); c.fillStyle = '#17120c'; c.beginPath(); c.ellipse(0, 0, z * .75, z * 1.35, 0, 0, TAU); c.fill(); c.fillStyle = '#5c7a24'; c.beginPath(); c.ellipse(0, z * .25, z * .45, z * .75, 0, 0, TAU); c.fill(); c.restore(); } c.restore();
  } },
  // 길을 막고 선 빈 갑옷. 맞으면 이음매가 풀려 뒤로 무너진다(무너지는 시각은 물리 계산에서 뽑은 장면의 시각)
  knight: { room: 'corr', d: 3.3, snd: [[.10, 'armor']], beat: t => Math.floor((t + 1.6) / 7), beatSnd: 'visor', f(t, s) {
    if (s <= 0) { const q = (t * 1.5) % 10; return { clip: { name: 'knight', f: (q < 5 ? q : 10 - q) / 21 } }; } const T = s * 3.3, F = [1, 4, 7, 9, 11, 13, 15, 17, 19, 21, 24, 28, 33, 40, 52, 78]; let i = 0; while (i < 14 && F[i + 1] / 24 < T) i++; return { clip: { name: 'knight', f: (6 + Math.min(15, i + clamp((T * 24 - F[i]) / (F[i + 1] - F[i])))) / 21 } };
  } },
  // 천장 가까이 떠올라 버린 여행 가방
  case: { room: 'great', pics: ['case', 'cloud'], d: 3.4, snd: [[.86, 'thud']], beat: t => Math.floor(t / 4.3), beatSnd: 'creak', f(t, s, st) {
    const U = st.U, k = ss(.02, .86, s), a = at(st, .5, .79), b = at(st, .5, .125), y = mix(a.y, b.y, k) + sin(t * 1.3) * .012 * U * (1 - k), x = a.x + sin(t * .7) * .035 * U * (1 - k), h = IH(st) * mix(.15, .19, k), r = (sin(t * .9) * .13 + .05) * (1 - ss(.6, .9, s)); return { sprites: [shade(b.x, b.y, h * 1.2 * (.4 + .6 * k), .65 * k), { name: 'case', x, y: y - h * .5 * k, h, rot: r, lum: .80, lit: .5, tint: [1.42, .84, .62] }], lights: [{ x, y, z: 2.4, col: '199,184,255', pow: 1.4 * ss(0, .1, s) * (1 - ss(.8, 1, s)) }] };
  } },

  /* ---------- 4학년 ---------- */
  // 굴 입구를 막은 돌무더기. 산산이 부서지면 빛이 든다
  rubble: { room: 'vine', pics: ['rubble', 'chunk', 'cloud'], amb: 'amb_pit', d: 2.6, snd: [[.05, 'rocks']], f(t, s, st, m) {
    const U = st.U, h = IH(st) * .605, p = at(st, .5, .143), T0 = m.t || 0, g = at(st, .5, .42), id = m.spell, calm = s > 0 && (id === 'evanesco' || id === 'deprimo'), gone = s > .03 && !calm, base = { name: 'rubble', full: 1, x: p.x, y: p.y, h, piv: [.5, .042], lum: .50, lit: .55, tint: [.78, .96, .90] };
    if (calm) { const k = ss(.02, id === 'evanesco' ? .62 : .50, s), sink = id === 'deprimo', D = sink && T0 < 2.6 ? Array.from({ length: 9 }, (_, i) => ({ name: 'cloud', f: i % 3, x: g.x + (i - 4) * .12 * U, y: p.y - (.06 + .10 * R1(i)) * U - T0 * .05 * U, h: (.22 + .16 * R2(i)) * U * (1 + T0 * .4), tint: [.62, .72, .66], lum: .7, lit: .3, a: .7 * clamp(T0 * 5) * clamp(1 - T0 / 2.6) })) : []; return { vines: 0, w: [1, .42 + 1.98 * ss(.1, 1, s)], sprites: [...(sink ? [{ ...base, f: 1, a: ss(.5, 1, k) }] : []), ...(k < 1 ? [{ ...base, f: 0, y: p.y + (sink ? .42 * h * k * k + sin(t * 47) * .004 * U * (1 - k) : 0), melt: sink ? 0 : k, a: sink ? 1 - ss(.55, 1, k) : 1 }] : []), ...D] }; }
    const L = [{ ...base, f: gone ? 1 : 0 }];
    if (gone && T0 < 2.4) { for (let i = 0; i < 26; i++) { const a = R1(i) * TAU, v = (.35 + .9 * R2(i)) * U, y = g.y + (sin(a) * v * .8 - .55 * U) * T0 + 1.1 * U * T0 * T0 + (R3(i) - .5) * .3 * U; if (y < st.H * 1.15) L.push({ name: 'chunk', f: i % 6, x: g.x + (R2(i + 7) - .5) * .4 * U + cos(a) * v * T0, y, h: (.05 + .09 * R3(i + 4)) * U * (1 + T0 * .6), rot: a + T0 * (R1(i + 2) - .5) * 16, lum: .42, lit: .4, tint: [.58, .80, .72] }); } }
    if (gone && T0 < 3) for (let i = 0; i < 9; i++) L.push({ name: 'cloud', f: i % 3, x: g.x + (i - 4) * .11 * U * (1 + T0 * .5), y: g.y + (.12 - .10 * R1(i)) * U - T0 * .05 * U, h: (.30 + .20 * R2(i)) * U * (1 + T0 * .5), tint: [.62, .72, .66], lum: .7, lit: .3, a: .75 * clamp(T0 * 8) * clamp(1 - T0 / 3) }); return { vines: 0, w: [1, gone ? 1 + 1.4 * ss(.1, 1, s) : .42], sprites: L };
  }, over(c, t, s, st, W, H, U) { if (s <= .1) return; const p = at(st, .5, .46), h = IH(st), k = ss(.15, .8, s); add(c, () => { glow(c, p.x, p.y, h * .34, '255,214,150', .34 * k); glow(c, p.x, p.y, h * .16, '255,240,206', .36 * k); }); } },
  // 갈림길. 북쪽을 가리킨 빛이 숲을 빠져나가는 길로 이끈다
  forest: { room: 'forest', amb: 'amb_wood', d: 5, f(t, s, st, m) {
    const k = ss(.30, 1, s); return { w: [1, .55 + 1.1 * k], cam: s > .3 ? [1 + .9 * k, mix(.5, .79, k), mix(.5, .37, k)] : null, k, id: m.spell };
  }, over(c, t, s, st, W, H, U, o) {
    const G = [[.445, .04], [.50, .13], [.575, .215], [.66, .285], [.735, .345], [.80, .385], [.855, .405]], P = z => { const f = clamp(z) * 5.999, i = Math.floor(f), q = f - i, [a, b, d, e] = [G[Math.max(0, i - 1)], G[i], G[i + 1], G[Math.min(6, i + 2)]], cr = j => .5 * (2 * b[j] + (d[j] - a[j]) * q + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * q * q + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * q ** 3); return at(st, cr(0), cr(1)); };
    add(c, () => { if (s <= 0) { for (let i = 0; i < 3; i++) { const p = at(st, [.20, .50, .77][i] + sin(t * .5 + i * 2) * .015, .44 + sin(t * .8 + i) * .015), a = .55 + .25 * sin(t * 1.7 + i * 2.1); glow(c, p.x, p.y, .085 * U, '96,170,255', a); glow(c, p.x, p.y, .034 * U, '176,220,255', a * 1.3); glow(c, p.x, p.y, .011 * U, '245,250,255', 1); } return; }
      if (o.id === 'vermillious') { const z = s < .5 ? mix(1, .30, ss(.12, .5, s)) : mix(.30, 1, ss(.56, .98, s)), h = P(z), r = mix(.040, .012, z) * U, x = h.x + sin(t * 3.4) * r * .8, y = h.y - r * (2.2 + .25 * abs(sin(t * 5))), a = ss(.10, .16, s); glow(c, h.x, h.y, r * 5, '255,190,96', .34 * a); glow(c, x, y, r * 6, '255,176,84', .50 * a); glow(c, x, y, r * 1.7, '255,222,150', .95 * a); glow(c, x, y, r * .6, '255,252,232', a); const e = P(1); glow(c, e.x, e.y, IH(st) * .20, '255,206,130', .40 * o.k); return; }
      if (o.id === 'apparevestigium') { const run = ss(.05, .70, s), n = 26; for (let i = 0; i < n; i++) { const z = i / (n - 1); if (z > run) break; const a = P(z), b = P(Math.min(1, z + .02)), q = Math.atan2(b.y - a.y, b.x - a.x), r = mix(.020, .0052, z) * U, d = i % 2 ? 1 : -1, x = a.x - sin(q) * d * r * 1.1, y = a.y + cos(q) * d * r * .5, on = clamp((run - z) * 14), w = .75 + .25 * sin(t * 3 - i * .6); glow(c, x, y, r * 3.2, '255,190,90', .45 * on * w); c.fillStyle = `rgba(255,232,164,${.92 * on * w})`; c.save(); c.translate(x, y); c.scale(1, .55); c.rotate(q); c.beginPath(); c.ellipse(r * .35, 0, r * .72, r * .44, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(-r * .75, 0, r * .36, r * .32, 0, 0, TAU); c.fill(); c.restore(); } const e = P(1); glow(c, e.x, e.y, IH(st) * .20, '255,206,130', .40 * o.k); return; }
      const run = ss(.15, .75, s), n = 34; for (let i = 0; i < n; i++) { const z = i / (n - 1); if (z > run) break; const p = P(z), q = .55 + .45 * sin(t * 4 - i * .7), r = mix(.030, .010, z) * U; glow(c, p.x, p.y, r * 2.2, '255,216,130', .55 * q); glow(c, p.x, p.y, r * .7, '255,248,220', .8 * q); } const h = P(run); glow(c, h.x, h.y, .09 * U * (1 - run * .5), '255,226,150', .9); const e = P(1); glow(c, e.x, e.y, IH(st) * .20, '255,206,130', .40 * o.k); });
  } },
  // 마른 우물 바닥. 위로 솟구쳐 별이 가득한 하늘로 나온다
  well: { room: 'well', pics: ['sky'], amb: 'amb_pit', d: 3.2, f(t, s, st) {
    const k = clamp((s - .06) / .8) ** 1.7, z = 1 + 7.5 * k, a = ss(.42, .74, s), h = Math.max(st.H, st.W / 1.6) * (1.16 - .10 * ss(.42, 1, s)); return { cam: s > 0 && s < 1 ? [z, .5, .5 + .21 * Math.min(1, k * 40)] : null, w: [1 + .5 * k, 1 - .8 * k], sprites: a > 0 ? [{ name: 'sky', x: st.W / 2 + sin(t * .5) * .006 * st.W, y: st.H / 2 + sin(t * .9) * .010 * st.H - (1 - ss(.42, 1, s)) * .06 * st.H, h, raw: 1, lit: 0, a }] : [], a };
  }, over(c, t, s, st, W, H, U, o) { if (o.a <= .3) return; add(c, () => { for (let i = 0; i < 26; i++) glow(c, R1(i) * W, R2(i) * H * .42, (.004 + .006 * R3(i) ** 2) * U, '226,236,255', o.a * Math.max(0, sin(t * (.8 + R3(i)) + i * 2)) ** 3); }); } },
  // 결투 상대가 주문을 쏘려는 순간
  bout: { room: 'great', pics: ['d_aim', 'd_knock', 'd_still', 'wand'], more: { petrificus: ['d_stiff'], brachiabindo: ['d_stiff'], fulgari: ['d_stiff'], incarcerous: ['d_rope'], somnium: ['d_sleep'], levicorpus: ['d_upside'] }, d: 2.6, snd: [[.10, 'clack']], f(t, s, st, m) {
    const p = spot(st), T0 = m.t || 0, w = wandAt(st, idle(t)), arm = m.id === 'expelliarmus', q = .5 + .5 * sin(t * 5); if (s <= 0) { m.t0 = t; return { sprites: [shade(p.x, p.y, p.h * .34, .6), man(st, 'aim', idle(t))], lights: [{ ...w, z: 2.6, col: '255,84,60', pow: 1.6 + 1.8 * q }], tip: w, q }; } const pose = HIT[m.spell]; if (pose) return { sprites: [shade(p.x, p.y, p.h * .34, .6), ...pose(st, p, T0, m)], id: m.spell, T0, p };
    if (!arm) return { sprites: [shade(p.x, p.y, p.h * .34, .6 * (1 - ss(.1, .5, s))), man(st, 'knock', clamp((T0 - .04) / 1.2) * 14, { y: p.y + .10 * p.h * ss(.4, 1.1, T0) })] }; const h = Math.min(T0, 1.7); return { sprites: [shade(p.x, p.y, p.h * .34, .6), man(st, 'still'), ...(T0 < 1.7 ? [{ name: 'wand', x: w.x + h * .34 * st.W, y: w.y - h * 1.0 * st.U + h * h * .85 * st.U, h: .26 * p.h, rot: -h * 13, lum: .85, lit: .5 }] : [])] };
  }, over(c, t, s, st, W, H, U, o) { if (s > 0) { if (o.id) aftermath(c, o.id, o.T0, o.p, U, t); return; } add(c, () => { glow(c, o.tip.x, o.tip.y, (.05 + .025 * o.q) * U, '255,84,60', .9); glow(c, o.tip.x, o.tip.y, .014 * U, '255,236,220', 1); for (let i = 0; i < 9; i++) { const z = (t * 1.3 + i / 9) % 1, a = i * 2.4 + t * 2; glow(c, o.tip.x + cos(a) * (1 - z) * .11 * U, o.tip.y + sin(a) * (1 - z) * .11 * U, .010 * U, '255,130,96', sin(z * Math.PI)); } }); } },

  /* ---------- 5학년 ---------- */
  // 터지기 직전의 마법약. 거품 막이 솥을 감싸 폭발을 가둔다(막은 에버블리오 주문의 효과가 그린다)
  potion: { room: 'fire', pics: ['boom'], amb: 'amb_boil', hush: 1, d: 3.6, snd: [[.36, 'muffle']], f(t, s, st, m) {
    const U = st.U, c = at(st, .684, .455), hot = 1 - ss(.45, .85, s), T0 = m.t || 0, B = (T0 - 1.3) / 1.5, j = s <= 0 ? .5 + .5 * clamp(sin(t * .9) * 1.6) : hot * .6; return { w: [1 - .15 * hot, .10], key: .5 + .5 * (1 - hot), cam: hot > .02 ? [1.03, .5 + sin(t * 47) * .035 * j, .5 + sin(t * 59 + 1) * .035 * j] : null, lights: [{ x: c.x, y: c.y - .05 * U, z: 2.0, col: '110,255,84', pow: (2.6 + 1.5 * sin(t * 13) * sin(t * 7.3)) * hot }], sprites: B > 0 && B < 1 ? [{ name: 'boom', x: c.x, y: c.y - .02 * U, h: .56 * U, f: B * 15, tint: [.50, 1.15, .42], raw: 1, a: 1 - ss(.7, 1, B) }] : [], hot, c };
  }, over(c, t, s, st, W, H, U, o) {
    if (o.hot <= .01) return; const n = 34; c.save(); for (let i = 0; i < n; i++) { const z = (t * (.5 + .5 * R1(i)) + R2(i)) % 1, x = o.c.x + (R3(i) - .5) * .13 * U + sin(t * 3 + i) * .015 * U * z, y = o.c.y - .02 * U - z ** 1.4 * .30 * U, r = (.007 + .016 * R1(i + 3)) * U * (1 - z * .3), a = o.hot * sin(z * Math.PI); c.fillStyle = `rgba(120,240,80,${.22 * a})`; c.strokeStyle = `rgba(206,255,170,${.8 * a})`; c.lineWidth = .0016 * U; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke(); } for (let i = 0; i < 8; i++) { const z = (t * .22 + i / 8) % 1; glow(c, o.c.x + sin(t * .8 + i * 2) * .06 * U * (1 + z), o.c.y - z * .48 * U, (.07 + .13 * z) * U, '120,190,96', .24 * o.hot * sin(z * Math.PI)); }
    c.globalCompositeOperation = 'lighter'; glow(c, o.c.x, o.c.y, .17 * U, '130,255,90', (.45 + .2 * sin(t * 11)) * o.hot); for (let i = 0; i < 12; i++) { const z = (t * 1.6 + R2(i)) % 1, a = -1.57 + (R1(i + Math.floor(t * 1.6 + R2(i)) * 3) - .5) * 2.2; glow(c, o.c.x + cos(a) * z * .26 * U, o.c.y + sin(a) * z * .30 * U + z * z * .16 * U, .008 * U, '214,255,150', o.hot * (1 - z)); } c.restore();
  } },
  // 상처 없이 이겨야 하는 결투: 맞힌 징크스대로 인형이 우스꽝스러워진다
  duel: { room: 'great', goal: (st, id) => { const p = spot(st), k = { densaugeo: .650, langlock: .650, mucus: .677, anteoculatia: .80, colloshoo: .02, locomotormortis: .22 }[id]; return k ? { x: p.x, y: p.y - p.h * k } : at(st, .5, .46); }, pics: ['d_aim', 'd_still', 'd_dance', 'd_tickle', 'd_jelly', 'd_boils', 'd_tongue'], more: { densaugeo: ['d_teeth'], anteoculatia: ['d_antler'], slugulus: ['d_retch', 'slug'], melofors: ['d_pump'], entomorphis: ['d_bug'], cantis: ['d_sing'], colloshoo: ['d_wobble'], locomotormortis: ['d_wobble'], levicorpus: ['d_upside'] }, d: 1.6, f(t, s, st, m) {
    const p = spot(st), T0 = m.t || 0, sh = shade(p.x, p.y, p.h * .34, .6); if (s <= 0) return { sprites: [sh, man(st, 'aim', idle(t))] };
    const pose = HIT[m.spell]; if (pose) return { sprites: [sh, ...pose(st, p, T0, m)], id: m.spell, T0, p };
    const act = { tarantallegra: 'dance', titillando: 'tickle', locomotorwibbly: 'jelly' }[m.id]; if (act) return { sprites: [sh, man(st, act, Math.floor(T0 * 12), { loop: 1 })] }; if (m.id === 'furnunculus') return { sprites: [sh, man(st, 'boils', clamp(T0 / 1.7) * 11)] };
    return { sprites: [sh, man(st, 'still'), { name: 'd_tongue', full: 1, x: p.x, y: p.y - p.h * .705, h: p.h * .407, piv: [.5, .5], f: clamp(T0 / 2.2) * 14, lum: .54, lit: .45 }] };
  }, over(c, t, s, st, W, H, U, o) { if (o.id) aftermath(c, o.id, o.T0, o.p, U, t); } },

  /* ---------- 6학년 ---------- */
  // 천장에 걸린 날씨 마법이 고장 나 대연회장에 진짜 폭풍이 분다
  storm: { room: 'great', pics: ['cloud'], amb: 'amb_storm', hush: 1, d: 3.8, beat: t => Math.floor((t + 3.2) / 6.4), beatSnd: 'thunder', f(t, s, st) {
    const { W, H, U } = st, k = 1 - ss(.05, .8, s), q = (t + 3.2) % 6.4, fl = st.calm ? 0 : (q < .10 ? 1 : q > .16 && q < .24 ? .7 : 0) * k; return { w: [mix(1, .55, k) + fl * 1.8, mix(1, .16, k)], key: mix(1, .5, k), sprites: k > .01 ? clouds({ W, H, u: U, t }, 1, 1 - k, [.085, .100, .135].map(v => v * (1 + 2.6 * fl)), k) : [], lights: [{ x: W * (.3 + .4 * R1(Math.floor((t + 3.2) / 6.4))), y: H * .08, z: 2.4, col: '190,212,255', pow: 13 * fl }], k, fl };
  }, over(c, t, s, st, W, H, U, o) { if (o.k > .02) { rain({ ctx: c, W, H, u: U, t }, o.k, 240); if (o.fl > .3) { c.save(); const x = W * (.3 + .4 * R1(Math.floor((t + 3.2) / 6.4))); bolt(c, x, -4, x + (R2(Math.floor(t / 6.4)) - .5) * .3 * W, H * .46, .06 * U, '180,206,255', .0042 * U); c.restore(); } } } },
  // 열쇠 구멍이 없는 상자
  chest: { room: 'vault', pics: ['chestopen', 'cloud'], amb: 'amb_drip', d: 3, snd: [[.12, 'coins']], f(t, s, st) {
    const p = at(st, .5, .228), h = IH(st) * .47, k = ss(.08, .55, s); return { sprites: [shade(p.x, p.y - h * .015, h * .86, .75), { name: 'chestopen', x: p.x + (s > 0 && s < .1 ? sin(t * 60) * .004 * st.U : 0), y: p.y, h, full: 1, piv: [.5, .215], f: 13 * ss(.08, .62, s), lum: .40, lit: .45, tint: [1.08, .92, .78] }], lights: k > 0 ? [{ x: p.x, y: p.y - h * .36, z: 2.2, col: '255,206,104', pow: 3.0 * k * (1 + .08 * sin(t * 5)) }] : [], p, h, k };
  }, over(c, t, s, st, W, H, U, o) { if (o.k <= 0) return; add(c, () => { glow(c, o.p.x, o.p.y - o.h * .32, o.h * .60, '255,204,96', .34 * o.k); for (let i = 0; i < 16; i++) { const z = (t * .22 + R1(i)) % 1; glow(c, o.p.x + (R2(i) - .5) * o.h * .6, o.p.y - o.h * (.30 + z * .8), .010 * U, '255,226,140', .8 * sin(z * Math.PI) * o.k); } }); for (let i = 0; i < 3; i++) { const z = ((t * .5 + i / 3) % 1) * 2; if (z < 1) glint(c, o.p.x + [-.15, .13, .02][i] * o.h, o.p.y - o.h * [.26, .29, .25][i], .05 * U * sin(z * Math.PI), o.k * sin(z * Math.PI), '255,236,170'); } } },
  // 쥐를 잔으로 바꾸다 만 변신술 숙제
  rat: { room: 'hall', pics: ['ratgoblet', 'rat', 'cloud'], d: 3, snd: [[.42, 'squeak']], beat: t => Math.floor((t + 2) / 5.5), beatSnd: 'squeak', f(t, s, st, m) {
    const U = st.U, p = { x: st.W * .5, y: Math.min(st.H * .985, at(st, .5, .045).y) }, h = .56 * U, T0 = m.t || 0, z = ss(.10, .40, s), q = (t + 2) % 5.5, j = s > 0 ? sin(t * 44) * .03 * (1 - ss(.3, .42, s)) : sin(t * 30) * .045 * clamp(1 - q / .5), run = Math.max(0, T0 - 2.1), dir = m.side || -1, hop = run ? abs(sin(t * 17)) * .018 * U : 0;
    return { sprites: [shade(p.x + dir * run * run * st.W * .4, p.y, .40 * U, .6), ...(z < 1 ? [{ name: 'ratgoblet', x: p.x, y: p.y, h, piv: [.40, 0], rot: j, a: 1 - z, lum: .85, lit: .45 }] : []), ...(z > 0 ? [{ name: 'rat', x: p.x + dir * run * run * st.W * .4, y: p.y - hop, h: .20 * U, flip: dir > 0, piv: [.5, 0], rot: run ? sin(t * 17) * .03 : sin(t * 3) * .01, a: z, lum: .95, lit: .5 }] : [])], lights: [{ x: p.x, y: p.y - h * .5, z: 1.6, col: '182,255,208', pow: 3.4 * ss(0, .15, s) * (1 - ss(.4, .8, s)) }] };
  } },

  /* ---------- 7학년 ---------- */
  // 숨어 있는 야영지로 다가오는 불빛. 보호 마법이 서면 알아채지 못하고 지나간다
  camp: { room: 'camp', pics: ['cloud'], amb: 'amb_camp', d: 5, beat: t => Math.floor((t + 1) / 6), beatSnd: 'twig', f(t, s, st, m) {
    const ih = IH(st), hot = st.now?.hot || [], blaze = hot.map(([u, v, h], i) => { const p = at(st, u, v), z = h * ih * 1.45; return { x: p.x, y: p.y, w: z * .84, h: z, s: (i * .29) % 1, a: .95 }; }), away = ss(.30, 1, s), L = [0, 1, 2].map(i => { const near = s > 0 ? 1 : ss(0, 14, t), a = [.13, .60, .87][i], b = [.24, .50, .74][i], u = mix(a, b, near) + sin(t * .35 + i * 2) * .025 + away * (i === 0 ? -.45 : .62), v = .445 + .012 * sin(t * 3.1 + i * 2) + .02 * near, p = at(st, u, v); return { ...p, k: (.55 + .45 * near) * (1 - ss(.75, 1, s)), sw: sin(t * .8 + i * 2.2) * .55 + (away ? (i ? 1 : -1) * away : 0) }; });
    return { dome: s <= 0 || m.spell === 'nebulus' ? 0 : m.spell === 'caveinimicum' ? 1 - ss(.45, .9, s) : m.spell === 'muffliato' ? .45 : 1, sprites: s > 0 && m.spell === 'nebulus' ? fog(st, t, 16, ss(.02, .35, s), .34, 1.0, [.74, .82, .96], .66) : [], blaze, lights: [L[1].k > 0 ? { x: L[1].x, y: L[1].y, z: 5, col: '205,226,255', pow: 2.8 * L[1].k } : null, L[0].k > 0 ? { x: L[0].x, y: L[0].y, z: 5, col: '205,226,255', pow: 2.4 * L[0].k } : null].filter(Boolean), L, ih };
  }, over(c, t, s, st, W, H, U, o) {
    add(c, () => { for (const p of o.L) { if (p.k <= 0) continue; const a = 1.45 + p.sw, l = .34 * o.ih; for (const [w, al] of [[.16, .11], [.08, .15]]) { const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, l); g.addColorStop(0, `rgba(214,232,255,${al * 2.4 * p.k})`); g.addColorStop(1, 'rgba(190,216,255,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(p.x, p.y); c.arc(p.x, p.y, l, a - w, a + w); c.fill(); } glow(c, p.x, p.y, .075 * o.ih, '200,222,255', .75 * p.k); glow(c, p.x, p.y, .016 * o.ih, '255,255,255', p.k); } });
    if (s > .02 && o.dome > 0) {          // 땅에서 솟은 보호막: 가장자리로 갈수록 짙고, 땅에 가까울수록 옅다
      const q = at(st, .44, .10), R = .60 * o.ih * ease(s * 3), k = ss(.02, .30, s) * o.dome, up = a => { const g = c.createLinearGradient(0, q.y - R, 0, q.y); g.addColorStop(0, `rgba(176,246,236,${a * k})`); g.addColorStop(.5, `rgba(176,246,236,${a * .62 * k})`); g.addColorStop(1, 'rgba(176,246,236,0)'); return g; };
      add(c, () => {
        for (const [w, a, d] of [[.22, .030, .885], [.12, .040, .935], [.055, .065, .970], [.022, .13, .988], [.0055, .62 + .10 * sin(t * 2.2), 1]]) { c.strokeStyle = up(a); c.lineWidth = w * o.ih; c.beginPath(); c.arc(q.x, q.y, R * d, Math.PI, Math.PI * 2); c.stroke(); }
        for (let i = 0; i < 4; i++) { const z = cos(t * .22 + i * Math.PI / 4); c.strokeStyle = up(.10 + .10 * Math.abs(z)); c.lineWidth = .004 * o.ih; c.beginPath(); c.ellipse(q.x, q.y, Math.max(1, R * Math.abs(z)), R, 0, Math.PI, Math.PI * 2); c.stroke(); }
        for (let i = 0; i < 10; i++) { const a = Math.PI * (1.08 + .84 * R1(i + 2)), z = Math.max(0, sin(t * (.7 + R2(i)) + i * 2)) ** 4; glow(c, q.x + cos(a) * R, q.y + sin(a) * R, .016 * o.ih, '214,255,248', z * k * .8); }
      });
    }
  } },
  // 무거운 여행 짐이 떠올라 복도 끝 문까지 앞장선다
  trunk: { room: 'corr', pics: ['trunk', 'cloud'], d: 4, snd: [[.03, 'heave']], f(t, s, st) {
    const up = ss(.0, .28, s), go = ss(.24, 1, s), a = at(st, .5, .055), b = at(st, .5, .40), h = IH(st) * mix(.50, .085, go), y = mix(a.y, b.y, go) - up * h * .30 - (s > 0 ? sin(t * 2.3) * h * .035 : 0), x = a.x + sin(t * 1.1) * h * .05 * up; return { sprites: [shade(a.x, mix(a.y, at(st, .5, .355).y, go) - h * .03, h * 1.35, .75 - .35 * up), { name: 'trunk', x, y, h, piv: [.5, .02], rot: sin(t * 1.7) * .03 * up, lum: .34, lit: .5, tint: [1.08, .90, .76] }], lights: [{ x, y, z: 2.4, col: '205,170,255', pow: 2 * up * (1 - .7 * go) }] };
  } },
};
// 온실 한가운데 화단. f: 0이면 시들어 있고 15면 활짝 피어 있다
function bloom(st, p, f) { return { name: 'bloom', full: 1, x: p.x, y: p.y, h: IH(st) * .625, piv: [.5, .142], f, lum: .54, lit: .34, tint: [1, .96, .93] }; }
