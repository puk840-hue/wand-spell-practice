// 주문 연구실: 모양만 알려진 주문 69개의 시작점과 방향을 직접 정하게 한다. 정한 주문은 PLAY에 들어가 다른 주문처럼 시전하고 획득한다.
// 정한 것은 ‘시작점.도는 방향’으로 적는다. 예: '1.2'는 두 번째 시작점에서 시작해 두 번째 고리만 반대로 돈다
import { LAB, PLAY, byId, sample } from './spells.js';
import { apart, forget } from './judge.js';
import { store } from './store.js';

const N = 160;
// 고리가 있는 자리: 선의 길이를 1로 볼 때 고리가 시작하고 끝나는 곳. 고리는 반대로 돌 수도 있다. 겹친 고리는 안쪽부터 적는다
const LOOPS = {
  vermillious: [[.4556, .8539]], flagrante: [[.1763, .8194]], fumos: [[.1707, .8293]], nebulus: [[.2256, .4292], [.6046, .7935]], araniaexumai: [[.4365, .7629]], apparevestigium: [[.359, .7349]], orchideous: [[.1278, .8722]], avifors: [[.1167, .543]],
  strigiforma: [[.0969, .4034], [.5712, .8701]], deprimo: [[.1618, .9018]], immobulus: [[.1909, .8091]], brachiabindo: [[.3615, .9566]], fulgari: [[.1482, .4687], [.5703, .8908]], obscuro: [[.2735, .9055]], legilimens: [[.3145, .926]], langlock: [[.2246, .8313]], vipera: [[.3827, .7228]],
};
const CLOSED = { skurge: [[62, 40], [60, 62], [34, 50]] };          // 양 끝이 없이 이어진 모양에서 시작할 만한 자리
// 모양의 어려운 정도. 금지된 주문은 맨 끝에 따로 둔다
const LEVEL = [
  'serpensortia impedimenta colovaria densaugeo confundo caveinimicum depulso relashio defodio inflatus impervius locomotormortis slugulus colloportus duro colloshoo confringo waddiwasi diffindo ferula levicorpus deletrius episkey',
  'langlock immobulus flagrante deprimo fumos felifors mobilicorpus veraverto anteoculatia vermillious petrificus lacarnum diminuendo obscuro mobiliarbus rictusempra flipendomaxima nox homenum orchideous obliviate surgito vipera',
  'somnium cantis mucus evanesco strigiforma legilimens fulgari pack avifors entomorphis spongify apparevestigium nebulus muffliato glacius incarcerous brachiabindo skurge araniaexumai aparecium melofors vulnera',
  'avadakedavra',
].map(l => l.split(' ').map(id => byId[id]));
export const LEVELS = LEVEL, levelOf = s => LEVEL.findIndex(l => l.includes(s));

// 고를 수 있는 시작점들. 시작점마다 도는 방향에 따라 여러 길(vars)이 있다
export function ways(s) {
  if (s.ways) return s.ways; const p = sample(s.path, N), ends = CLOSED[s.id];
  if (ends) { const o = p.slice(0, -1); return s.ways = ends.map(([x, y]) => { const i = o.reduce((b, q, k) => Math.hypot(q.x - x, q.y - y) < Math.hypot(o[b].x - x, o[b].y - y) ? k : b, 0), a = [...o.slice(i), ...o.slice(0, i), o[i]]; return { ...o[i], vars: [a, [...a].reverse()] }; }); }
  const L = (LOOPS[s.id] || []).map(z => z.map(f => Math.round(f * (N - 1)))), flip = b => L.reduce((q, [i, j], k) => b >> k & 1 ? [...q.slice(0, i), ...q.slice(i, j + 1).reverse(), ...q.slice(j + 1)] : q, p), all = Array.from({ length: 1 << L.length }, (_, b) => flip(b));
  return s.ways = [{ ...p[0], vars: all }, { ...p[N - 1], vars: all.map(v => [...v].reverse()) }];
}
export const read = code => { const m = /^(\d)\.(\d)$/.exec(code || ''); return m ? [+m[1], +m[2]] : null; };
export const path = (s, code) => { const c = read(code); return c ? ways(s)[c[0]]?.vars[c[1]] : undefined; };
export const closed = s => !!CLOSED[s.id], loops = s => CLOSED[s.id] ? 1 : (LOOPS[s.id] || []).length;

/* ---------- 말로 옮기기: 시작점의 이름, 처음 나아가는 쪽, 도는 방향, 끝나는 곳 ---------- */
// 이름은 [가로, 세로]로 돌려준다. 가로는 -1 왼쪽 1 오른쪽, 세로는 -1 위 1 아래, 0은 말하지 않는다. 글로 바꾸는 일은 lang/*.js가 한다
function side(p, q) { const x = p.x - q.x, y = p.y - q.y, a = Math.abs(x), b = Math.abs(y), far = 14; return [a > far || (a >= b && b <= far) ? Math.sign(x) : 0, b > far || (b > a && a <= far) ? Math.sign(y) : 0]; }
const middle = p => ({ x: p.reduce((a, q) => a + q.x, 0) / p.length, y: p.reduce((a, q) => a + q.y, 0) / p.length });
export function spots(s) { const w = ways(s), m = CLOSED[s.id] && middle(w[0].vars[0]); return w.map((p, i) => side(p, m || w[1 - i])); }
const spin = p => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i].x * q.y - q.x * p[i].y; } return a > 0 ? 1 : -1; };          // 1: 시계 방향(화면은 아래로 갈수록 y가 커진다)
export function route(s, code) {
  const p = path(s, code), [i, v] = read(code), w = ways(s), S = spots(s), at = p.findIndex(q => Math.hypot(q.x - p[0].x, q.y - p[0].y) > 9), q = p[Math.max(at, 3)], dx = q.x - p[0].x, dy = q.y - p[0].y, m = Math.max(Math.abs(dx), Math.abs(dy)) * .42;
  const turns = CLOSED[s.id] ? [spin(p)] : (LOOPS[s.id] || []).map(([a, b]) => { const [x, y] = i ? [1 - b, 1 - a] : [a, b]; return [x, spin(p.slice(Math.round(x * (N - 1)), Math.round(y * (N - 1)) + 1))]; }).sort((a, b) => a[0] - b[0]).map(z => z[1]);
  return { from: S[i], head: [Math.abs(dx) > m ? Math.sign(dx) : 0, Math.abs(dy) > m ? Math.sign(dy) : 0], turns, to: CLOSED[s.id] ? null : S[1 - i], round: !!CLOSED[s.id], w, v };
}
// 도는 방향 단추에서 k번째로 만나는 고리를 뒤집은 새 이름
export function turn(s, code, k) { const [i, v] = read(code), n = loops(s); return `${i}.${v ^ (1 << (CLOSED[s.id] || !i ? k : n - 1 - k))}`; }

/* ---------- 정하고, 되살리고, 지우기 ---------- */
function apply(id, code) { const s = byId[id], p = LAB.includes(s) && path(s, code); if (!p) return false; s.pts = p; s.way = code; forget(id); if (!PLAY.includes(s)) PLAY.push(s); return true; }
export const chosen = store.get('lab', {});
for (const id of Object.keys(chosen)) if (!apply(id, chosen[id])) delete chosen[id];
export function decide(id, code) { if (!apply(id, code)) return false; chosen[id] = code; store.set('lab', chosen); return true; }
export function clear() { for (const id of Object.keys(chosen)) { const s = byId[id]; delete s.pts; delete s.way; forget(id); PLAY.splice(PLAY.indexOf(s), 1); delete chosen[id]; } store.set('lab', chosen); }
export const mine = () => PLAY.filter(s => s.year === null);          // 연구실에서 정한 주문들

// 따라 그린 선이 어느 길과 같은지. 아주 다르면 null
export function match(s, points) {
  let top = null, d = .17; ways(s).forEach((w, i) => w.vars.forEach((p, v) => { const e = apart(points, p); if (e < d) { d = e; top = `${i}.${v}`; } })); return top;
}

/* ---------- 칠판에 분필로 그린 모양 ---------- */
// 모양은 100x100 칸이고 둘레에 10칸씩 여백을 둔다
export function chalk(s, n = 720) {
  const cv = document.createElement('canvas'), c = cv.getContext('2d'), k = n / 120, p = new Path2D(s.path); cv.width = cv.height = n; let a = 7; const r = () => { a = a * 16807 % 2147483647; return a / 2147483647; };
  c.setTransform(k, 0, 0, k, 10 * k, 10 * k); c.lineCap = c.lineJoin = 'round';
  for (const [w, o, x, y] of [[5.2, .05, .5, .9], [2.9, .20, 0, 0], [2.4, .34, .25, -.15], [1.7, .42, -.2, .2]]) { c.save(); c.translate(x, y); c.strokeStyle = `rgba(243,240,228,${o})`; c.lineWidth = w; c.stroke(p); c.restore(); }
  // 돌의 결이 드러나도록 비스듬한 잔줄로 긁어내고, 떨어진 가루를 흩뿌린다
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.lineWidth = 1;
  for (let i = 0; i < n * 60; i++) { const x = r() * n, y = r() * n, l = 1 + r() * 5; c.strokeStyle = `rgba(0,0,0,${.2 + r() * .7})`; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - l * .35); c.stroke(); }
  c.globalCompositeOperation = 'source-over'; for (const q of ways(s)[0].vars[0]) for (let i = 0; i < 3; i++) { c.fillStyle = `rgba(240,238,226,${r() * .28})`; c.fillRect((q.x + 10 + (r() - .5) * 6.5) * k, (q.y + 10 + r() * 7 - 2.4) * k, 1.4, 1.4); }
  return cv;
}
