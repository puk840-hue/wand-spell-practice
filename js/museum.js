// 박물관: 퀴즈에서 번 갈레온으로 그동안 만든 물건과 그림을 모은다. 전시품 목록, 구입, 받침대 위에 진열하기
import { store } from './store.js';
import { RATE, pay } from './purse.js';

const { sin, cos, abs, exp, PI } = Math, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), io = x => { x = cl(x); return x * x * (3 - 2 * x); };
// 움직임에 쓰는 함수. t는 시계(초), b는 눌러서 움직이기 시작한 뒤의 시간(초). 누르지 않았으면 b는 음수다
const hop = (b, n = 2, d = .36) => b < 0 || b > n * d ? 0 : abs(sin(b / d * PI)) * (1 - b / (n * d) * .6);          // 폴짝폴짝
const bump = (b, d) => b < 0 || b > d ? 0 : sin(b / d * PI);                                                        // 갔다가 돌아오기
const ring = (b, w = 18, k = 2.6) => b < 0 ? 0 : sin(b * w) * exp(-b * k);                                          // 흔들리다 멈추기
const grow = (b, d) => b < 0 || b > d ? 1 : io(b / d);                                                             // 처음부터 다시 자라기
const flip = (b, d, n = 1) => { const c = b < 0 || b > d ? 1 : cos(io(b / d) * 2 * PI * n); return { sx: Math.max(.06, abs(c)), flip: c < 0 }; };          // 세로축으로 한 바퀴 돌기
const drift = (t, y, k = 1) => ({ dy: y + sin(t * 1.3) * .008 * k, r: sin(t * .9) * .04 * k });                     // 공중에 떠 있기
const loop = (t, fps) => ({ f: t * fps, loop: 1 });
// 뱀 그림: 0~7 고개를 들고, 8~17 되풀이해 흔들린다
const snake = t => { const f = t < 8 ? t : 8 + (t - 8) % 10, i = Math.floor(f), z = cl((f - i - .3) / .4); return i + z * z * (3 - 2 * z); };
const doll = (n, more) => ({ n: `d_${n}`, full: 1, piv: [.5, .048], ...more }), bust = (n, k, b, d) => ({ n: `d_${n}`, full: 1, piv: [.5, 0], f: grow(b, d) * k, r: ring(b - d, 15, 3) * .02 });

/* 이름: [값(갈레온), 높이, 소리, 움직임(t, b), 소리 크기]. 높이는 방 그림의 높이를 1로 잰다.
   움직임이 돌려주는 값: n(그림 이름), f(장 번호), dx·dy(오른쪽·위로 옮긴 거리), r(기울기), sx·sy(가로·세로 배율), 나머지는 무대의 그림과 같다 */
const LIST = {
  life: {
    owl: [1, .20, 'hoot', (t, b) => ({ f: t % 4.3 < .15 || bump(b - .2, .3) > .3 ? 1 : 0, dy: hop(b) * .03, r: sin(t * 1.1) * .014 })],
    cat: [1, .19, 'meow', (t, b) => ({ sy: 1 + .012 * sin(t * 2.1), r: bump(b, 1.2) * .08, dy: hop(b, 1) * .02 })],
    rat: [1, .085, 'squeaks', (t, b) => ({ dx: ring(b, 9, 1.4) * .035, r: ring(b, 30, 1.8) * .03, sy: 1 + .015 * sin(t * 5) })],
    bird: [1, .13, 'avis', (t, b) => { const k = 1 + bump(b, 2.4) * .8, v = cos(t * 1.1); return { ...loop(t, 14), dx: sin(t * 1.1) * .09 * k, dy: .07 + sin(t * 2.2) * .018 * k, flip: v < 0, r: -.12 * abs(v) * sin(t * 2.2) }; }, .5],
    slug: [1, .065, 'plash', (t, b) => ({ f: b >= 0 && b < 2.4 ? 1 : 0, sx: 1 - .07 * sin(t * 2.6), sy: 1 + .06 * sin(t * 2.6), dx: sin(t * .35) * .025 })],
    spider: [2, .145, 'scuttle', (t, b) => ({ ...loop(b >= 0 && b < 2 ? b * 15 : 0, 1), dx: ring(b, 5, .9) * .05, sy: 1 + .02 * sin(t * 1.7) })],
    snake: [2, .19, 'hiss', (t, b) => ({ f: snake(b >= 0 ? b * 7.5 : 8 + t * 5) })],
    funny: [3, .175, 'squeak', (t, b) => ({ ...loop(t, 3.2), dx: sin(t * 1.1) * .05 * (1 + bump(b, 2)), r: sin(t * 2.1) * .05 + bump(b, .9) * .35 })],
    troll: [3, .35, 'roar', (t, b) => b >= 0 && b < 3 ? { n: 'trollfall', full: 1, piv: [.5, .0845], f: b < 2.2 ? cl(b / .8) ** 1.5 * 4 : 4 - io((b - 2.2) / .8) * 4, sy: 1 } : { n: 'trollidle', full: 1, piv: [.5, .0845], ...loop(t, 2.6) }, .7],
    wraith: [3, .33, 'nox', (t, b) => ({ ...loop(t, 3.4), dy: .03 + sin(t * .8) * .012, dx: sin(t * .45) * .02, sx: 1 + .28 * bump(b, 2.2), sy: 1 + .22 * bump(b, 2.2), a: .95 })],
    firehead: [3, .15, 'lacarnum', (t, b) => ({ ...loop(t, 13), raw: 1, lum: 1.05, lit: 0, piv: [.5, .5], dy: .14 + sin(t * 2) * .015, dx: sin(t * 1.3) * .02 + bump(b, 1.2) * .10, r: sin(t * 1.9) * .06, sx: 1 + .25 * bump(b, 1.2), light: ['255,140,50', 1.5] })],
    stag: [4, .28, 'patronum', (t, b) => ({ ...loop(t, b >= 0 && b < 3 ? 12 : 5), lum: 1.45, lit: 0, tint: [.86, .96, 1.12], dy: .012 + abs(sin(t * 2.1)) * .008, dx: sin(t * .6) * .03, sy: 1 + .10 * bump(b, 1.6), sx: 1 + .10 * bump(b, 1.6), light: ['170,215,255', 1.3] }), .6],
  },
  thing: {
    goblet: [1, .155, 'clack', (t, b) => ({ r: ring(b, 17, 2.2) * .16 }), .6],
    vase: [1, .185, 'clack', (t, b) => ({ r: ring(b, 13, 1.8) * .13 }), .6],
    potion: [1, .165, 'ebublio', (t, b) => ({ r: ring(b, 16, 2) * .12, light: ['200,130,255', .5 + .5 * bump(b, 1.6)] }), .6],
    specs: [1, .075, 'clack', (t, b) => ({ ...drift(t, .09), ...flip(b, 1.3) }), .5],
    key: [1, .20, 'keys', (t, b) => ({ ...drift(t, .03), ...flip(b, 1.6, 2) })],
    feather: [1, .22, 'wingardium', (t, b) => ({ ...drift(t, .03, 1.6), dx: sin(t * .8) * .015, dy: .03 + sin(t * 1.2) * .012 + bump(b, 2.6) * .10, r: sin(t * .9) * .10 + bump(b, 2.6) * .5 }), .5],
    parchment: [1, .20, 'page', (t, b) => ({ ...drift(t, .03), ...flip(b, 1.2) })],
    ball: [1, .15, 'inflatus', (t, b) => { const e = b >= 0 && b < .7 ? 1 - io(b / .7) : b >= .7 && b < 2.2 ? io((b - .7) / 1.5) : 1; return { f: e * 7, dy: hop(b - 2.2, 3, .42) * .09 }; }, .6],
    cauldron: [2, .165, 'steam', (t, b) => [{ r: ring(b, 22, 2.4) * .03, light: ['130,255,120', .6 + .5 * bump(b, 2)] }, ...[0, 1, 2].map(i => { const z = (t * .28 + i / 3) % 1; return { n: 'cloud', h: .035 + .05 * z, dx: sin(i * 5 + t * .6) * .02, dy: .15 + z * .11, a: .42 * bump(z, 1) * (1 + bump(b, 2)), tint: [.62, 1, .60], lum: .8, piv: [.5, .5] }; })], .6],
    ratgoblet: [2, .165, 'squeaks', (t, b) => ({ dy: hop(b, 3, .3) * .03, r: ring(b, 20, 1.6) * .06 + sin(t * 2.3) * .012 })],
    compass: [2, .19, 'tick', (t, b) => ({ ...drift(t, .03), r: sin(t * .7) * .12 + (b >= 0 && b < 2.4 ? io(b / 2.4) * 4 * PI : 0) })],
    opera: [2, .095, 'visor', (t, b) => ({ ...drift(t, .08), ...flip(b, 1.4) }), .6],
    broom: [2, .155, 'whish', (t, b) => ({ ...drift(t, .09), dx: b < 0 || b > 1.9 ? 0 : b < .7 ? 1.5 * (b / .7) ** 2 : -1.5 * (1 - (b - .7) / 1.2) ** 2, r: sin(t * 1.1) * .05 })],
    chandelier: [2, .27, 'creak', (t, b) => ({ piv: [.5, 1], dy: .33, r: sin(t * .9) * .03 + ring(b, 3.2, .7) * .30, tint: [1.15, 1, .85], light: ['255,190,110', 1.2] })],
    trunk: [2, .175, 'thud', (t, b) => ({ dy: hop(b, 2, .3) * .025, r: ring(b, 26, 2.2) * .035 }), .7],
    ice: [2, .19, 'glacius', (t, b) => { const e = .12 + .88 * grow(b, 1.1); return { f: 2, sx: .3 + .7 * e, sy: e, lum: .62, light: ['150,215,255', .7] }; }, .6],
    club: [2, .24, 'bonk', (t, b) => ({ r: b < 0 || b > 1.4 ? 0 : b < .22 ? -1.25 * (b / .22) ** 2 : -1.25 * (1 - io((b - .5) / .9)), dx: bump(b, 1.4) * -.03 })],
    chest: [3, .40, 'creak', (t, b) => { const z = b < 0 || b > 4 ? 0 : b < 1 ? io(b) : b < 3 ? 1 : 1 - io(b - 3); return { n: 'chestopen', full: 1, piv: [.5, .20], f: z * 13, light: ['255,205,110', 1.6 * z] }; }],
    skull: [3, .22, 'morsmordre', (t, b) => ({ ...drift(t, .03, 1.4), sx: 1 + .35 * bump(b, 2), sy: 1 + .35 * bump(b, 2), a: .9, light: ['110,255,150', 1.1] }), .5],
    boat: [4, .15, 'splash', (t, b) => ({ dy: .025 + sin(t * 1.2) * .008, r: sin(t * .8) * .025 + ring(b, 3.6, .8) * .16, dx: sin(t * .4) * .02 }), .7],
  },
  plant: {
    pumpkin: [1, .15, 'pop', (t, b) => ({ sx: 1 + ring(b, 14, 2.4) * .16, sy: 1 - ring(b, 14, 2.4) * .16 })],
    bouquet: [1, .22, 'orchideous', (t, b) => ({ r: sin(t * .9) * .02 + ring(b, 9, 1.5) * .10, sy: .3 + .7 * grow(b, .9) }), .6],
    plant: [1, .31, 'herbivicus', (t, b) => ({ full: 1, piv: [.5, .135], f: grow(b, 2.6) * 17, r: sin(t * 1.3) * .010 }), .6],
    leaves: [1, .06, 'ventus', (t, b) => [0, 1, 2, 3, 4, 5].map(i => { const a = t * (1.1 + .08 * i) + i * 1.05, k = 1 + bump(b, 2.4) * .9; return { n: 'leaf', f: i % 4, h: .045 + .006 * (i % 3), dx: cos(a) * (.07 + .012 * i) * k, dy: .05 + i * .028 * k + sin(a * 1.7) * .014, r: a * 1.3, piv: [.5, .5] }; }), .5],
    bloom: [2, .235, 'herbivicus', (t, b) => ({ full: 1, piv: [.5, .142], f: grow(b, 2.6) * 15 }), .6],
    giant: [2, .21, 'engorgio', (t, b) => { const e = .45 + .55 * grow(b, 1.4); return { sx: e, sy: e, r: ring(b - 1.4, 12, 2.4) * .04 }; }, .6],
    xtree: [3, .31, 'star', (t, b) => ({ r: ring(b, 12, 2) * .04, light: ['255,214,130', .7 + .35 * sin(t * 3.1) + bump(b, 2)] })],
  },
  doll: {
    still: [1, .29, 'clack', (t, b) => doll('still', { r: ring(b, 15, 2) * .08 })],
    stone: [1, .29, 'duro', (t, b) => doll('stone', { dx: ring(b, 40, 2.4) * .004 }), .6],
    dance: [1, .29, 'tarantallegra', (t, b) => doll('dance', { ...loop(t, b >= 0 && b < 4 ? 12 : 6), dy: hop(b, 5, .45) * .02 }), .7],
    patrol: [1, .29, 'step', (t, b) => doll('patrol', { ...loop(t, b >= 0 && b < 3 ? 12 : 7), dx: sin(t * .5) * .03 })],
    tickle: [2, .29, 'titillando', (t, b) => doll('tickle', { ...loop(t, b >= 0 && b < 3 ? 16 : 8), r: ring(b, 17, .9) * .05 }), .7],
    sing: [2, .29, 'cantis', (t, b) => doll('sing', { ...loop(t, 7), r: sin(t * 1.6) * .03 * (1 + bump(b, 4)) }), .7],
    puppet: [2, .29, 'imperio', (t, b) => doll('puppet', { ...loop(t, b >= 0 && b < 4 ? 11 : 6), dy: bump(b, 2.4) * .04 }), .6],
    jelly: [2, .29, 'locomotorwibbly', (t, b) => doll('jelly', loop(t, b >= 0 && b < 3 ? 15 : 7)), .7],
    sleep: [2, .29, 'somnium', (t, b) => doll('sleep', { f: grow(b - .4, 1.7) * (b >= 0 && b < .4 ? 0 : 9), sy: 1 + .010 * sin(t * 1.5) }), .6],
    bandage: [2, .29, 'ferula', (t, b) => doll('bandage', { f: grow(b, 2) * 8, r: sin(t * 1.2) * .008 }), .7],
    upside: [2, .29, 'levicorpus', (t, b) => doll('upside', { ...loop(t, b >= 0 && b < 3 ? 13 : 6), piv: [.5, .965], dy: .30 + sin(t * 1.2) * .006, r: sin(t * 1.5) * .05 + ring(b, 4, .8) * .3 }), .6],
    teeth: [2, .25, 'densaugeo', (t, b) => bust('teeth', 9, b, 1.6), .6],
    tongue: [2, .25, 'mimblewimble', (t, b) => bust('tongue', 14, b, 2.2), .6],
    antler: [3, .27, 'anteoculatia', (t, b) => bust('antler', 9, b, 1.7), .6],
    pump: [3, .29, 'melofors', (t, b) => doll('pump', { ...loop(t, b >= 0 && b < 3 ? 12 : 6), dx: ring(b, 6, 1) * .02 }), .6],
    bug: [3, .29, 'entomorphis', (t, b) => doll('bug', { ...loop(t, b >= 0 && b < 3 ? 13 : 7), dy: hop(b, 3, .4) * .05 }), .6],
  },
};
// 그림: 앱에 나오는 방을 유화로 옮긴 것. 구입하면 그림 속으로 들어가 볼 수 있다
const ROOMS = { fire: 1, glasses: 1, letter: 1, boggart: 1, vine: 1, troll: 1, door: 1, hall: 2, lab: 2, scream: 2, corr: 2, well: 2, vault: 2, gate: 2, great: 3, green: 3, forest: 3, camp: 3, dementor: 3, dock: 4 };
const FR = { u: .505, v: .534, w: .625, h: .535 };          // 금박 액자 그림에서 그림이 들어갈 자리(가운데와 크기)
const hang = room => [ROOMS[room], .40, 'page', (t, b) => { const r = ring(b, 7, 1.3) * .035, h = .40, w = h * 731 / 538, dy = .012; return [{ n: `p_${room}`, h: h * FR.h, dx: (FR.u - .5) * w - sin(r) * h * FR.v, dy: dy + h * FR.v * cos(r), r, piv: [.5, .5], lum: .92 }, { n: 'pframe', h, dy, r, piv: [.5, 0] }]; }];
LIST.paint = Object.fromEntries(Object.keys(ROOMS).map(r => [`p_${r}`, hang(r)]));

export const SECT = Object.keys(LIST);
export const ITEMS = SECT.flatMap(s => Object.entries(LIST[s]).map(([id, [cost, h, snd, act, vol = .8]]) => ({ id, s, cost, h, snd, act, vol, room: s === 'paint' ? id.slice(2) : '' })));
export const item = id => ITEMS.find(e => e.id === id), wing = s => ITEMS.filter(e => e.s === s), at = id => ITEMS.findIndex(e => e.id === id);
/* ---------- 구입 ---------- */
let own = store.get('museum', []);
export const owned = id => own.includes(id), mine = () => own.filter(item), price = e => e.cost * RATE;
export const setOwn = l => { own = [...new Set(l.filter(item))]; store.set('museum', own); };
export function buy(id) { const e = item(id); if (!e || owned(id) || !pay(price(e))) return false; setOwn([...own, id]); return true; }
/* ---------- 진열 ---------- */
// 받침대 셋: 가운데와 양옆. 자리는 방 그림의 비율로 적고, k는 물건의 크기 배율
const PLINTH = [{ u: .5, v: .272, k: 1.12 }, { u: .2645, v: .3715, k: .74 }, { u: .7355, v: .3715, k: .74 }];
let slot = [], shade = null;
// 전시실에 나와 있는 세 점: 전시품 화면에서는 고른 것과 그 앞뒤, 첫 화면에서는 가장 나중에 모은 것들
export function front(mu) {
  if (mu.on === 'item') { const L = wing(item(mu.id).s), i = L.findIndex(e => e.id === mu.id), n = L.length; return [L[i], L[(i + n - 1) % n], L[(i + 1) % n]].map(e => e.id); }
  const L = mine().slice(-3).reverse(), rest = ITEMS.filter(e => !owned(e.id) && ['owl', 'key', 'plant', 'cat', 'p_fire', 'still'].includes(e.id)).map(e => e.id); return [...L, ...rest, ...ITEMS.map(e => e.id)].filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
}
export const pics = mu => front(mu).flatMap(id => { const m = item(id).act(0, -1); return [m].flat().map(q => q.n || id); }).concat('drape');
// 화면의 어느 전시품을 눌렀는지. 0은 가운데, 1과 2는 양옆
export function touched(stage, x, y) { const h = abs(stage.pic(0, 1).y - stage.pic(0, 0).y); return PLINTH.findIndex(p => { const q = stage.pic(p.u, p.v); return abs(x - q.x) < h * .20 * p.k && y < q.y + h * .16 * p.k && y > q.y - h * .46 * p.k; }); }
const OPEN = 1.15;          // 천을 걷는 데 걸리는 시간(초)
// 무대에 전시품을 올린다. mu.b: 움직이기 시작한 때, mu.won: 구입한 때(시계의 초)
export function gallery(stage, o, t, mu, calm) {
  if (shade?.stage !== stage) { const n = document.createElement('canvas'); n.width = 128; n.height = 48; const c = n.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.55, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.setTransform(1, 0, 0, .375, 0, 0); c.fillStyle = g; c.fillRect(0, 0, 128, 128); stage.paint('shade', n); shade = { stage }; }
  const IH = abs(stage.pic(0, 1).y - stage.pic(0, 0).y), F = front(mu), since = mu.won === undefined ? 99 : t - mu.won, fresh = since < OPEN + 1.6;
  F.forEach((id, i) => { if (slot[i]?.id !== id) slot[i] = { id, t }; });
  const one = (id, i) => {
    const e = item(id), P = PLINTH[i], p = stage.pic(P.u, P.v), k = IH * P.k, a = io((t - slot[i].t) / .4), first = i === 0 && fresh, has = owned(id), z = first ? cl((since - .25) / (OPEN - .35)) : has ? 1 : 0, b = i === 0 && mu.b !== undefined ? t - mu.b : i ? -1 : -1;
    const put = q => { const n = q.n || (e.s === 'doll' ? `d_${id}` : id), s = stage.sprites[n]?.got, h = (q.h ?? e.h) * k, w = s ? h / (q.full ? s.full[1] : s.px[1]) * s.px[0] : 0, pop = first ? .72 + .28 * io((since - .45) / .5) + .10 * bump(since - .75, .5) : 1; o.sprites.push({ name: n, x: p.x + (q.dx || 0) * k, y: p.y - (q.dy || 0) * k, h: h * (q.sy ?? 1) * pop, ...(s ? { stretch: w * (q.sx ?? 1) * pop } : {}), f: q.f || 0, loop: q.loop, rot: calm ? 0 : q.r || 0, flip: q.flip, piv: q.piv || [.5, 0], full: q.full, a: (q.a ?? 1) * a * (first ? io((since - .4) / .3) : 1), lum: q.lum ?? (i ? .62 : .82), lit: q.lit ?? .35, tint: q.tint, raw: q.raw }); if (q.light && !i) o.lights.push({ x: p.x, y: p.y - .13 * k, z: 1.9, col: q.light[0], pow: q.light[1] * a }); };
    const L = z > 0 ? [e.act(calm ? 0 : t, calm && b > 0 ? -1 : b)].flat() : [], up = L.length && !(L[0].piv?.[1] === 1) ? cl((L[0].dy || 0) / .12) : 0, wide = e.s === 'paint' ? .36 : e.h * (e.s === 'doll' ? .55 : .95);
    o.sprites.push({ name: 'shade', x: p.x, y: p.y + .004 * k, h: .040 * k, stretch: cl(wide, .10, .32) * k * (1 - .25 * up), piv: [.5, .5], raw: 1, a: a * (.75 - .45 * up) }); L.forEach(put);
    if (z < 1) o.sprites.push({ name: 'drape', x: p.x, y: p.y, h: .70 * k, full: 1, piv: [.5, .251], f: z * 6, a: a * (1 - io((z - .86) / .14)), lum: i ? .50 : .66, lit: .35 });
  };
  one(F[1], 1); one(F[2], 2); one(F[0], 0);
  const glow = fresh ? bump(since - .35, 2) : 0; o.w = [.9, 1.05, .34 + .22 * glow]; if (glow > 0) o.lights.push({ x: stage.pic(.5, .4).x, y: stage.pic(.5, .4).y, z: 1.7, col: '255,226,160', pow: 1.6 * glow });
}
