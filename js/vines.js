// 팔을 휘감는 덩굴. grow가 1이면 다 자란 상태, 0이면 물러나 사라진 상태
import * as T from '../vendor/three.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), PI = Math.PI, sin = Math.sin, cos = Math.cos;
const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(7);
function tube(c, r, M, N = 9) {
  const P = [], C = [], A = [], U = [], I = []; let t0 = V(), n = null; const pts = Array.from({ length: M + 1 }, (_, i) => c(i / M));
  for (let i = 0; i <= M; i++) {
    const t = V().subVectors(pts[Math.min(M, i + 1)], pts[Math.max(0, i - 1)]).normalize(); if (!n) n = V(0, 1, .3).cross(t).normalize(); else { n.addScaledVector(t, -n.dot(t)).normalize(); } const b = V().crossVectors(t, n), R = r(i / M);
    for (let j = 0; j <= N; j++) { const a = j / N * 2 * PI, k = R * (1 + .13 * sin(a * 3 + i * .31) + .10 * sin(i * .9 + a)), p = pts[i].clone().addScaledVector(n, cos(a) * k).addScaledVector(b, sin(a) * k); P.push(p.x, p.y, p.z); C.push(pts[i].x, pts[i].y, pts[i].z); A.push(i / M); U.push(i / M * M * .06, j / N * .5); }
  }
  for (let i = 0; i < M; i++) for (let j = 0; j < N; j++) { const a = i * (N + 1) + j, b = a + N + 1; I.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('center', new T.BufferAttribute(new Float32Array(C), 3)); g.setAttribute('along', new T.BufferAttribute(new Float32Array(A), 1)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(U), 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}
// 점들을 부드럽게 잇는 곡선(캣멀-롬)
function spline(P) {
  const n = P.length - 1, at = i => i < 0 ? P[0].clone().multiplyScalar(2).sub(P[1]) : i > n ? P[n].clone().multiplyScalar(2).sub(P[n - 1]) : P[i];
  return t => { const x = Math.min(n - 1e-6, Math.max(0, t) * n), i = Math.floor(x), f = x - i, q = [at(i - 1), at(i), at(i + 1), at(i + 2)], h = k => { const [a, b, c, d] = q.map(v => v[k]); return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f); }; return V(h('x'), h('y'), h('z')); };
}
export class Vines {
  constructor(arm) {
    this.root = new T.Group(); this.arm = arm; this.items = []; const map = arm.tex.w2.clone(); map.wrapS = map.wrapT = T.RepeatWrapping; map.needsUpdate = true;
    const mat = (col, sway) => { const u = { grow: { value: 0 }, now: { value: 0 }, sway: { value: sway } }, m = new T.MeshPhysicalMaterial({ color: new T.Color(col).multiplyScalar(2), map, bumpMap: map, bumpScale: 1.6, roughness: .52, clearcoat: .45, clearcoatRoughness: .3, side: T.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 center; attribute float along; uniform float grow, now, sway;').replace('#include <begin_vertex>', 'float gk = grow * 1.16 - along; vec3 transformed = center + ( position - center ) * smoothstep( 0., .16, gk ) * ( 1. + .05 * sin( now * 2.6 - along * 14. ) ); transformed += sway * along * vec3( sin( now * .9 + along * 5. ), cos( now * .7 + along * 4. ), sin( now * .6 + along * 3. ) * .6 );'); }; m.customProgramCacheKey = () => 'vine'; m.u = u; return m; };
    const add = (g, m, to, d = 0) => { const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); this.items.push({ o, u: m.u, d }); };
    // 팔과 손목을 감는 덩굴(손과 함께 움직인다)
    const E = arm.elbow, ax = E.clone().normalize(), L = E.length(), n = V(0, 0, 1).addScaledVector(ax, -ax.z).normalize(), b = V().crossVectors(ax, n);
    for (const [turn, ph, r, w, end, d] of [[2.6, .4, .058, .0085, -.035, 0], [-2.1, 2.2, .060, .0068, -.055, .1], [3.4, 4.1, .055, .0050, -.075, .22]]) add(tube(t => { const s = L * .85 * (1 - t) + end * t, a = ph + turn * 2 * PI * t, k = r * (1 + .10 * sin(t * 17 + ph)) * (s < .02 ? .80 + .2 * Math.max(0, (s + .08) / .10) : 1); return ax.clone().multiplyScalar(s).addScaledVector(n, cos(a) * k * .86).addScaledVector(b, sin(a) * k); }, t => w * (1.05 - .82 * t), 190), mat('#2f4a24', .0012), arm.in, d);
    // 지팡이를 타고 오르는 가는 덩굴
    const D = arm.D, p1 = V(0, 0, 1).addScaledVector(D, -D.z).normalize(), p2 = V().crossVectors(D, p1); for (const [ph, w, end, d] of [[0, .0026, .20, .3], [2.6, .0019, .155, .42]]) add(tube(t => { const s = .03 + (end - .03) * t, a = ph + t * 2 * PI * 4.2, k = .0098 - .0045 * t; return arm.P.clone().addScaledVector(D, s).addScaledVector(p1, cos(a) * k).addScaledVector(p2, sin(a) * k); }, t => w * (1.1 - .85 * t), 170, 7), mat('#46602f', .0008), arm.in, d);
    // 화면 가장자리에서 뻗어 오는 굵은 덩굴. x,y는 화면 반높이를 1로 본 위치
    const pt = (x, y, z) => V(x * .364 * z, y * .364 * z, -z);
    const E2 = [[[-1.9, -1.2, .5], [-1.35, -.1, .55], [-.75, -.35, .6], [-.52, .28, .62], [-.80, .52, .62]], [[-1.7, 1.2, .6], [-1.2, .5, .6], [-.95, -.2, .55], [-.55, -.62, .5], [-.2, -.72, .47]], [[1.9, .9, .6], [1.25, .75, .6], [1.05, .1, .55], [.70, -.02, .52], [.62, .32, .55]], [[1.7, -1.3, .4], [1.1, -.7, .42], [.62, -.62, .42], [.30, -.86, .40], [-.1, -.80, .42]], [[-.5, -1.4, .42], [-.42, -.8, .44], [-.10, -.56, .46], [.18, -.70, .44], [.36, -.52, .44]], [[.4, 1.4, .7], [.62, .95, .7], [.40, .62, .68], [.56, .36, .66], [.40, .22, .66]]];
    E2.forEach((k, i) => { const c = spline(k.map(q => pt(...q))), w = [.017, .012, .014, .013, .010, .008][i]; const curl = (t, p) => { const e = Math.max(0, t - .78) / .22; if (!e) return p; const a = e * 4.6, r = .020 * e; return p.add(V(cos(a) * r - r, sin(a) * r, .01 * e)); }; add(tube(t => curl(t, c(t)).add(V(sin(t * 23 + i) * .003, cos(t * 19 + i) * .003, 0)), t => w * (1 - .86 * t ** 1.3), 150), mat(i % 2 ? '#2c4322' : '#3a5a2a', .014), this.root, i * .07);
      for (let q = 0; q < 3; q++) { const t0 = .28 + .2 * q + rnd() * .08, o = c(t0), a = rnd() * 6.3; add(tube(t => o.clone().add(V((cos(a) * t + .22 * sin(t * 9 + a) * t) * .06, (sin(a) * t + .22 * cos(t * 8) * t) * .06, .03 * t)), t => w * .34 * (1 - .9 * t), 46, 6), mat('#54703a', .008), this.root, i * .07 + .25 + q * .06); } });
    this.g = 0;
  }
  step(to, t, dt) { this.g += (to - this.g) * (1 - Math.exp(-dt * (to < this.g ? 2.2 : 1.1))); const v = this.g > .004; for (const { o, u, d } of this.items) { o.visible = v; u.grow.value = Math.max(0, Math.min(1, this.g * 1.45 - d)) * (1 - .02 * sin(t * 1.3 + d * 9)); u.now.value = t; } }
}
