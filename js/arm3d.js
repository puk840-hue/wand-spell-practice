// 1인칭 손과 지팡이를 실시간 3D로 그린다. 손과 소매는 assets/arm.bin, 지팡이는 고른 부품대로 여기서 깎아 만든다.
import * as T from '../vendor/three.js';
import { get } from './wand.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), sin = Math.sin, cos = Math.cos, PI = Math.PI;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ss = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const LEN = .335, BUTT = .052;      // 지팡이 길이와, 쥔 자리에서 손잡이 끝까지의 거리(m)
const loader = new T.TextureLoader();
export function texture(file, o = {}) {
  return new Promise((ok, no) => loader.load(new URL(`../assets/${file}`, import.meta.url).href, t => {
    t.colorSpace = o.data ? T.NoColorSpace : T.SRGBColorSpace; t.flipY = o.flip ?? true; t.anisotropy = o.aniso ?? 8;
    if (o.repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...o.repeat); } ok(t);
  }, undefined, () => no(new Error(file))));
}

/* ---------- 재질 ---------- */
const SKIN = { a: '#e7b797', b: '#c08e6e', c: '#855d49', d: '#4a332a' };
const WOOD = { walnut: ['#5b3520', 2, .34], oak: ['#a8763f', 1, .4], cherry: ['#7a2f1c', 2, .26], ebony: ['#1d1715', 2, .2], birch: ['#d9bd8d', 1, .42], moss: ['#5d6a3a', 1, .5], yew: ['#a35a26', 2, .3], elder: ['#7d735f', 1, .52] };
// 나무가 아닌 재질: 흑요석은 검은 유리, 수정은 속이 비쳐 보인다
const STONE = { obsidian: { color: '#0a0b10', roughness: .07, clearcoat: 1, clearcoatRoughness: .03, specularIntensity: 1, sheen: 0 }, crystal: { color: '#d3ecf6', roughness: .04, clearcoat: 1, clearcoatRoughness: .02, transparent: true, opacity: .62, emissive: '#7fc4e6', emissiveIntensity: .10, iridescence: .7, iridescenceIOR: 1.5, ior: 1.7 } };
const METAL = { gold: ['#f0b64a', .2], silver: ['#dfe4e8', .16], copper: ['#d98458', .24], iron: ['#4b4f55', .38], rose: ['#eba78f', .18], verdigris: ['#5aa48c', .5, .55], steel: ['#3e66b4', .2] };
const twice = c => new T.Color(c).multiplyScalar(2);     // 무늬 그림은 평균이 0.5가 되게 저장했다
// 살갗: 빛이 살 속으로 조금 번져 그림자 가장자리가 붉게 물들게 한다
function fleshy(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', T.ShaderChunk.lights_physical_pars_fragment.replace(
      'vec3 irradiance = dotNL * directLight.color;',
      'float rawNL = dot( geometryNormal, directLight.direction ); vec3 wrapNL = vec3( .30, .09, .045 ); vec3 irradiance = pow( clamp( ( rawNL + wrapNL ) / ( 1. + wrapNL ), 0., 1. ), vec3( 1.15 ) ) * directLight.color;'));
  };
}
// 소매: 끝단을 따라 색 띠와 금실 한 줄을 두른다
function trimmed(m, u) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vRaw;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvRaw = uv;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vRaw; uniform vec3 band; float gBand, gGold;')
      .replace('#include <map_fragment>', '#include <map_fragment>\n float bw = fwidth( vRaw.y ) + 1e-5; gBand = smoothstep( .0235 - bw, .0235 + bw, vRaw.y ) * ( 1. - smoothstep( .043 - bw, .043 + bw, vRaw.y ) ); float st = smoothstep( .1, .3, abs( fract( vRaw.x * 260. ) - .5 ) ); gGold = ( 1. - smoothstep( .0006, .0006 + bw, abs( vRaw.y - .0465 ) ) ) * st; diffuseColor.rgb = mix( diffuseColor.rgb, band * diffuseColor.rgb / diffuse * vec3( 1.04, 1.37, 1.85 ), gBand ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .75, .45, .12 ), gGold );')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix( roughnessFactor, .42, max( gGold, gBand * .35 ) );');
  };
}

/* ---------- 지팡이 깎기 ---------- */
const hash = (a, b) => { const s = sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const wob = (x, k) => { const i = Math.floor(x), f = x - i, t = f * f * (3 - 2 * f); return hash(i, k) * (1 - t) + hash(i + 1, k) * t; };
const TURN = [.09, .27, .45, .62, .78], SH = .135, body = {
  straight: { r: (y, u) => .0009 * (Math.exp(-(((y - .150) / .0016) ** 2)) + Math.exp(-(((y - .1565) / .0012) ** 2))) - .0004 * Math.exp(-(((y - .1532) / .001) ** 2)) + .0005 * Math.exp(-(((y - .213) / .0014) ** 2)) + .0005 * Math.exp(-(((y - .2175) / .0014) ** 2)), x: () => 0, z: () => 0 },
  curve: { r: (y, u) => .0004 * sin(u * 9), x: u => .0135 * sin(PI * u * 1.02) * (1 - .15 * u) - .004 * sin(2 * PI * u), z: u => .003 * sin(PI * u) },
  knot: { r: (y, u, a) => [.1, .36, .63].reduce((s, k, i) => s + (.0021 - i * .0004) * Math.exp(-(((u - k) / .035) ** 2)) * (1 + .5 * sin(a * 2 + i * 2 + 20 * u)), 0) + .0006 * (wob(y * 210, 3) - .5) + .0005 * sin(a * 3 + y * 150), x: u => .0032 * sin(u * 9.2) * ss(0, .1, u), z: u => .0026 * cos(u * 7.1 + 1) * ss(0, .1, u) },
  turned: { r: (y, u) => TURN.reduce((s, k, i) => s + (.0021 - i * .00022) * Math.exp(-(((u - k) / .017) ** 2)) - .0006 * (Math.exp(-(((u - k - .042) / .008) ** 2)) + Math.exp(-(((u - k + .042) / .008) ** 2))), 0), x: () => 0, z: () => 0 },
  flute: { N: 72, r: (y, u, a) => .00075 * (1 - .55 * u) * (Math.abs(cos(a * 4)) ** .7 * 2 - 1.5) * ss(.02, .08, u) * (1 - ss(.90, .97, u)) + .0010 * Math.exp(-(((u - .035) / .012) ** 2)), x: () => 0, z: () => 0 },
  // 세 가닥을 땋은 모양: 가운데에서 바깥으로 쏜 선이 가장 멀리 닿는 가닥의 겉면
  braid: { N: 56, r: (y, u, a) => { const A = .0025 * (1 - .62 * u), R = .0034 * (1 - .60 * u); let m = 0; for (let i = 0; i < 3; i++) { const q = y * 112 + i * 2.0944, px = A * sin(q), pz = A * .62 * sin(2 * q), f = px * cos(a) + pz * sin(a), d = R * R - (px * px + pz * pz - f * f); if (d > 0) m = Math.max(m, f + Math.sqrt(d)); } return (m - (.0056 - .0035 * u ** .85)) * ss(.01, .06, u) * (1 - ss(.93, .99, u)); }, x: () => 0, z: () => 0 },
  thorn: { r: (y, u, a) => .0007 * (wob(y * 190 + 3, 5) - .5) + .00045 * sin(a * 2 + y * 90), x: u => .0052 * sin(u * 6.4) * ss(0, .12, u), z: u => .0030 * sin(u * 8.8 + .6) * ss(0, .12, u) },
  twist: { r: (y, u, a) => (.0013 - .0008 * u) * (Math.abs(cos(a - y * 175)) ** .8 * 2 - 1.15) * ss(0, .06, u) * (1 - ss(.9, 1, u)), x: () => 0, z: () => 0 },
};
function sweep(prof, off, y0, y1, M, N, rep) {      // prof(y,각도) 반지름, off(y) 중심선
  const pos = [], uv = [], idx = [];
  for (let j = 0; j <= M; j++) { const y = y0 + (y1 - y0) * j / M, [ox, oz] = off(y); for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, r = prof(y, a); pos.push(ox + cos(a) * r, y, oz + sin(a) * r); uv.push(y * rep[1], i / N * rep[0]); } }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let j = 0; j <= M; j++) { const a = j * (N + 1), b = a + N, x = n.getX(a) + n.getX(b), y = n.getY(a) + n.getY(b), z = n.getZ(a) + n.getZ(b), l = Math.hypot(x, y, z) || 1; n.setXYZ(a, x / l, y / l, z / l); n.setXYZ(b, x / l, y / l, z / l); }
  return g;
}
const lathe = (pts, N = 40) => { const at = y => { let i = 0; while (i < pts.length - 2 && pts[i + 1][0] <= y) i++; const [a, r] = pts[i], [b, s] = pts[i + 1], t = clamp((y - a) / (b - a || 1)); return r + (s - r) * t * t * (3 - 2 * t); }; return sweep(at, () => [0, 0], pts[0][0], pts[pts.length - 1][0], pts.length * 7, N, [2, 40]); };
const bead = (y, h, r, k = 0) => Array.from({ length: 9 }, (_, i) => [y + h * i / 8, Math.max(k, r * (.72 + .28 * sin(PI * i / 8) ** .55))]);
const bent = (g, h) => { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) / h + .5; P.setX(i, P.getX(i) + .0011 * t * t); } g.computeVertexNormals(); };          // 끝이 조금 휜 가시
// 점들을 잇는 굵기가 변하는 관
function tube(at, r, M, N, rep = [1, 1]) {
  const pos = [], uv = [], idx = [], c = []; for (let j = 0; j <= M; j++) c.push(at(j / M)); let n = V(1, 0, 0);
  for (let j = 0; j <= M; j++) { const d = V().subVectors(c[Math.min(M, j + 1)], c[Math.max(0, j - 1)]).normalize(); n = n.addScaledVector(d, -n.dot(d)).normalize(); const b = V().crossVectors(d, n), q = r(j / M); for (let i = 0; i <= N; i++) { const a = i / N * 2 * PI, x = cos(a) * q, y = sin(a) * q; pos.push(c[j].x + n.x * x + b.x * y, c[j].y + n.y * x + b.y * y, c[j].z + n.z * x + b.z * y); uv.push(j / M * rep[1], i / N * rep[0]); } n = n.clone(); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function buildWand(w, M) {
  const g = new T.Group(), b = body[w.body], u = y => clamp((y - SH) / (LEN - SH)), wood = M.wood(w), metal = M.metal(w), wrap = w.grip === 'wrap', orb = w.grip === 'orb';
  const off = y => y < SH ? [b.x(0), b.z(0)] : [b.x(u(y)), b.z(u(y))];
  const handle = y => .0069 + .0007 * sin(clamp(y / .12) * PI) + (w.grip === 'plain' ? .0016 * Math.exp(-(((y - .003) / .008) ** 2)) + [.019, .0245, .105, .1105].reduce((s, k) => s - .0009 * Math.exp(-(((y - k) / .0011) ** 2)), 0) + .0011 * Math.exp(-(((y - .119) / .005) ** 2)) : 0) - (wrap && y > .012 && y < .118 ? .0006 : 0);
  const prof = (y, a) => {
    const cap = y < .004 ? Math.sqrt(clamp(y / .004)) : y > LEN - .003 ? Math.sqrt(clamp((LEN - y) / .003)) : 1;
    const shaft = .0056 - .0035 * u(y) ** .85, h = handle(y), k = ss(.121, .134, y); return Math.max(.00005, (h * (1 - k) + shaft * k + (y > SH - .004 ? b.r(y, u(y), a) : 0)) * cap);
  };
  const add = (geo, mat) => { const m = new T.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  add(sweep(prof, off, 0, LEN, b.N ? 340 : 260, b.N || 28, [.35, 3.2]), wood);
  if (w.body === 'thorn') for (let i = 0; i < 17; i++) { const v = .05 + i * .053, y = SH + (LEN - SH) * v, a = i * 2.399, h = .0085 * (1 - .55 * v), [x, z] = off(y), m = add(new T.ConeGeometry(.0021 * (1 - .45 * v), h, 12, 6, true), wood), d = V(cos(a), .62, sin(a)).normalize(), k = .0052 - .0035 * v ** .85; bent(m.geometry, h); m.quaternion.setFromUnitVectors(V(0, 1, 0), d); m.position.set(x + cos(a) * k, y, z + sin(a) * k).addScaledVector(d, h * .42); }
  if (wrap) add(sweep((y, a) => { const s = y * 118 - a / (2 * PI), f = s - Math.floor(s); return .0072 + .0009 * Math.min(1, 6 * f, 6 * (1 - f)) ** .5; }, () => [0, 0], .0125, .1165, 260, 32, [1, 22]), M.leather);
  if (w.grip !== 'plain') {
    add(lathe([...bead(.1165, .0034, .0094), ...bead(.1202, .007, .0084).slice(1), ...bead(.1275, .0036, .0088).slice(1), ...bead(.1312, .0022, .0072).slice(1)]), metal);
    if (w.grip === 'ring') { add(lathe([[-.0035, .0002], [-.0033, .003], [-.0025, .0062], [0, .0088], [.003, .0096], [.0062, .0093], [.0075, .0083], [.0105, .0081], [.0118, .0089], [.0136, .0087]]), metal); for (const y of [.0245, .029]) add(lathe(bead(y, .003, .0084)), metal); }
    if (wrap) add(lathe([[-.003, .0002], [-.0028, .0035], [-.0018, .0068], [.001, .0091], [.004, .0096], [.0075, .0086], [.0095, .0084], [.0118, .0091], [.0135, .0088]]), metal);
    if (['snake', 'moon', 'shard'].includes(w.grip)) add(lathe([[-.0028, .0003], [-.0025, .0034], [-.0014, .0066], [.0012, .0088], [.0042, .0092], [.0072, .0083], [.0095, .0084], [.0118, .0090], [.0136, .0087]]), metal);
    // 뱀: 손 위에서부터 몸통을 감고 올라가 지팡이 끝을 바라본다
    if (w.grip === 'snake') {
      const y0 = .1335, y1 = .222, turns = 3.4, coil = t => { const y = y0 + (y1 - y0) * t ** 1.05, a = t * turns * 2 * PI, [x, z] = off(y), k = .0056 - .0035 * u(y) ** .85 + .0014 + .0022 * ss(.93, 1, t); return V(x + cos(a) * k, y, z + sin(a) * k); };
      add(tube(coil, t => .0021 * (.18 + .82 * ss(0, .22, t)) * (1 - .22 * ss(.80, .95, t)), 190, 14, [1, 26]), metal);
      const e = coil(1), d = V().subVectors(e, coil(.985)).normalize().addScaledVector(V(0, 1, 0), .9).normalize(), out = V(e.x - off(y1)[0], 0, e.z - off(y1)[1]).normalize(), h = new T.Group(), q = new T.Matrix4(), s = V().crossVectors(d, out).normalize(), o2 = V().crossVectors(s, d); q.makeBasis(s, d, o2); h.quaternion.setFromRotationMatrix(q); h.position.copy(e).addScaledVector(d, .0030); g.add(h);
      const head = new T.SphereGeometry(1, 26, 18), P = head.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = y > 0 ? 1 - .42 * y * y : 1 - .30 * y * y; P.setXYZ(i, P.getX(i) * .0036 * k, y * .0058, P.getZ(i) * .0024 * k); } head.computeVertexNormals(); const m = new T.Mesh(head, metal); m.castShadow = m.receiveShadow = true; h.add(m);
      for (const k of [-1, 1]) { const g2 = new T.Mesh(new T.SphereGeometry(.00074, 12, 10), M.gem(w)); g2.position.set(k * .0024, .0016, .0014); h.add(g2); }
    }
    // 초승달: 끝에 매단 달과 그 품에 안긴 보석
    if (w.grip === 'moon') {
      const s = new T.Shape(), R = .0121, k = .0110, dx = .0044; for (let i = 0; i <= 40; i++) { const a = .62 + (2 * PI - 1.24) * i / 40; s[i ? 'lineTo' : 'moveTo'](cos(a) * R, sin(a) * R); } const a0 = Math.atan2(sin(.62) * R, cos(.62) * R - dx), a1 = 2 * PI - a0; for (let i = 0; i <= 34; i++) { const a = a1 + (a0 - a1) * i / 34; s.lineTo(dx + cos(a) * k, sin(a) * k); }
      const geo = new T.ExtrudeGeometry(s, { depth: .0004, bevelEnabled: true, bevelThickness: .0024, bevelSize: .0021, bevelSegments: 9, curveSegments: 12 }); geo.translate(0, 0, -.0002); const m = add(geo, metal); m.rotation.z = -PI / 2; m.position.y = -.0150; const b = add(new T.SphereGeometry(.0040, 28, 20), M.gem(w)); b.position.y = -.0172;
    }
    // 다듬지 않은 수정 다발
    if (w.grip === 'shard') for (const [a, tilt, L, r] of [[0, 0, .0250, .0052], [.5, .46, .0165, .0036], [2.5, .50, .0180, .0034], [4.4, .44, .0150, .0038], [5.6, .62, .0115, .0028]]) {
      const c = new T.CylinderGeometry(r * .92, r, L * .66, 6, 1).toNonIndexed(), p = new T.ConeGeometry(r * .92, L * .34, 6, 1).toNonIndexed(); c.translate(0, L * .33, 0); p.translate(0, L * .83, 0); c.computeVertexNormals(); p.computeVertexNormals(); const h = new T.Group(); h.rotation.set(0, a, 0); const q = new T.Group(); q.rotation.z = PI + tilt; h.add(q); h.position.y = .0005; for (const x of [c, p]) { const m = new T.Mesh(x, M.gem(w)); m.castShadow = true; q.add(m); } g.add(h);
    }
    if (orb) {
      add(lathe([[-.0015, .0045], [0, .0072], [.0024, .0093], [.005, .0088], [.0068, .0078], [.0095, .0085], [.0118, .0082]]), metal);
      for (let i = 0; i < 4; i++) { const p = []; for (let j = 0; j <= 10; j++) { const t = -.35 + 1.5 * j / 10; p.push([sin(PI / 2 + t * .9) * .0113, -.0108 - sin(t * .95) * .0113 + .0035]); } const c = sweep((y, a) => .00125 * (1 - .55 * y), y => { const f = y * 10, k = Math.min(9, Math.floor(f)), t = f - k, q = p[k][0] + (p[k + 1][0] - p[k][0]) * t; return [q, 0]; }, 0, 1, 20, 8, [1, 1]), P = c.attributes.position; for (let j = 0; j < P.count; j++) { const f = P.getY(j) * 10, k = Math.min(9, Math.floor(f)), t = f - k; P.setY(j, p[k][1] + (p[k + 1][1] - p[k][1]) * t); } c.computeVertexNormals(); add(c, metal).rotation.y = i * PI / 2 + .4; }
      const s = add(new T.SphereGeometry(.0102, 40, 28), M.gem(w)); s.position.y = -.0092;
    }
  }
  const [tx, tz] = off(LEN); g.userData.tip = V(tx, LEN, tz); return g;
}

/* ---------- 손 불러오기 ---------- */
async function parts() {
  const r = await fetch(new URL('../assets/arm.bin', import.meta.url)); if (!r.ok) throw new Error('arm.bin'); const b = await r.arrayBuffer(), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), o = 4 + n;
  for (const p of h.parts) {
    const g = new T.BufferGeometry(), P = new Uint16Array(b, o + p.pos, p.n * 4), N = new Int8Array(b, o + p.nor, p.n * 4), U = new Uint16Array(b, o + p.uv, p.n * 2), A = new Uint8Array(b, o + p.ao, p.n), pos = new Float32Array(p.n * 3), nor = new Float32Array(p.n * 3), uv = new Float32Array(p.n * 2), col = new Float32Array(p.n * 3);
    for (let i = 0; i < p.n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = p.lo[k] + (p.hi[k] - p.lo[k]) * P[i * 4 + k] / 65535; nor[i * 3 + k] = N[i * 4 + k] / 127; col[i * 3 + k] = A[i] / 255; } for (let k = 0; k < 2; k++) uv[i * 2 + k] = p.ul[k] + (p.uh[k] - p.ul[k]) * U[i * 2 + k] / 65535; }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setIndex(new T.BufferAttribute(new Uint16Array(b, o + p.idx, p.i), 1)); p.geo = g;
  }
  return h;
}

export class Arm {
  async load() {
    const [h, hk, hn, ho, w1, w2, lk, ln, fk, fn] = await Promise.all([parts(), texture('hand_k.webp'), texture('hand_n.webp', { data: 1 }), texture('hand_orm.webp', { data: 1 }), texture('wood1_k.webp', { repeat: [1, 1] }), texture('wood2_k.webp', { repeat: [1, 1] }), texture('leather_k.webp', { repeat: [1, 1] }), texture('leather_n.webp', { repeat: [1, 1], data: 1 }), texture('wool_k.webp', { repeat: [22, 22] }), texture('wool_n.webp', { repeat: [22, 22], data: 1 })]);
    const g = n => h.parts.find(p => p.name === n).geo, P = V(...h.P0), D = V(...h.D).normalize(); this.P = P; this.D = D; this.elbow = V(...h.elbow);
    this.skin = new T.MeshPhysicalMaterial({ map: hk, normalMap: hn, normalScale: new T.Vector2(1.15, 1.15), roughnessMap: ho, roughness: 1, aoMap: ho, metalness: 0, sheen: .25, sheenRoughness: .45, sheenColor: new T.Color('#ffb59a'), specularIntensity: .75 }); fleshy(this.skin);
    this.shirt = new T.MeshPhysicalMaterial({ color: twice('#e9e6df').multiplyScalar(.92), map: fk.clone(), normalMap: fn.clone(), normalScale: new T.Vector2(.22, .22), roughness: .82, vertexColors: true, sheen: .3, sheenRoughness: .6 }); for (const t of [this.shirt.map, this.shirt.normalMap]) { t.repeat.set(60, 60); t.needsUpdate = true; }
    this.band = { band: { value: new T.Color('#7a1222') } };
    this.robe = new T.MeshPhysicalMaterial({ color: twice('#1b2026'), map: fk, normalMap: fn, normalScale: new T.Vector2(1.1, 1.1), roughness: .92, vertexColors: true, sheen: .55, sheenRoughness: .5, sheenColor: new T.Color('#5b6675'), side: T.DoubleSide }); trimmed(this.robe, this.band);
    this.root = new T.Group(); this.in = new T.Group(); this.root.add(this.in); const put = (n, m) => { const o = new T.Mesh(g(n), m); o.castShadow = o.receiveShadow = true; this.in.add(o); return o; };
    this.hand = put('Hand', this.skin); this.cuff = put('Cuff', this.shirt); this.sleeve = put('Robe', this.robe); this.button = put('Button', new T.MeshPhysicalMaterial({ color: '#efe9da', roughness: .25, clearcoat: .8, vertexColors: true }));
    this.tex = { w1, w2, lk, ln }; this.mats = {}; this.wands = new Map(); const me = this;
    this.M = {
      wood(w) { const k = 'wood' + w.wood; if (STONE[w.wood]) return me.mats[k] ||= new T.MeshPhysicalMaterial(STONE[w.wood]); const [c, t, r] = WOOD[w.wood], m = t === 1 ? w1 : w2; return me.mats[k] ||= new T.MeshPhysicalMaterial({ color: twice(c), map: m, bumpMap: m, bumpScale: .35, roughness: r, clearcoat: w.wood === 'moss' ? .15 : .65, clearcoatRoughness: .22 }); },
      metal(w) { const [c, r, m = 1] = METAL[w.metal], k = 'metal' + w.metal; return me.mats[k] ||= new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r, bumpMap: lk, bumpScale: .12 }); },
      gem(w) { const c = new T.Color(`rgb(${get(w, 'glow')[0]})`), k = 'gem' + w.glow; return me.mats[k] ||= new T.MeshPhysicalMaterial({ color: c.clone().multiplyScalar(.35), roughness: .04, clearcoat: 1, clearcoatRoughness: .02, emissive: c, emissiveIntensity: .35, iridescence: w.glow === 'rainbow' ? 1 : .5, iridescenceIOR: w.glow === 'rainbow' ? 2.1 : 1.6 }); },
      leather: new T.MeshPhysicalMaterial({ color: twice('#4a2616'), map: lk, normalMap: ln, normalScale: new T.Vector2(1.2, 1.2), roughness: .55, clearcoat: .15, clearcoatRoughness: .5 }),
    };
    this.lag = null; return this;
  }
  // 고른 부품에 맞춰 지팡이와 옷, 피부색을 바꾼다
  dress(w) {
    const key = ['wood', 'body', 'grip', 'metal', 'glow'].map(k => w[k]).join(); if (key !== this.key) { this.key = key; if (this.wand) this.in.remove(this.wand); this.wand = this.make(w); this.wand.quaternion.setFromUnitVectors(V(0, 1, 0), this.D); this.wand.position.copy(this.P).addScaledVector(this.D, -BUTT); this.in.add(this.wand); this.wand.updateMatrix(); { const t = this.wand.userData.tip; this.tip = V(t.x, t.y, t.z).applyMatrix4(this.wand.matrix); }; }
    if (w.skin !== this.tone) { this.tone = w.skin; this.skin.color.copy(twice(SKIN[w.skin])); this.skin.sheenColor.set(w.skin > 'b' ? '#7a4632' : '#ffb59a'); }
    if (w.sleeve !== this.trim) { this.trim = w.sleeve; this.band.band.value.set(get(w, 'sleeve')[0]).multiplyScalar(.75); }
    if (w.robe !== this.cloth) { this.cloth = w.robe; const c = get(w, 'robe')[0] || '#1b2026'; this.robe.color.copy(twice(c)); this.robe.sheenColor.set(c).lerp(new T.Color('#8a9ab0'), .35); }
    this.side = w.hand === 'left' ? -1 : 1;
  }
  // 만든 지팡이는 최근 것 열두 자루만 갖고 있는다. ‘무작위로 만들기’를 계속 눌러도 메모리가 쌓이지 않는다
  make(w) {
    const key = ['wood', 'body', 'grip', 'metal', 'glow'].map(k => w[k]).join(), L = this.wands, g = L.get(key) || buildWand(w, this.M); L.delete(key); L.set(key, g);
    if (L.size > 12) { const [k, old] = L.entries().next().value; L.delete(k); old.traverse(o => o.geometry?.dispose()); } return g.clone();
  }
  only(k) { const v = k !== 'wand'; if (this.shown !== v) { this.shown = v; for (const o of [this.hand, this.cuff, this.sleeve, this.button]) o.visible = v; } }
  // 지팡이 끝을 정확히 tip(카메라 좌표)에 두고, 어깨 쪽 축을 향해 팔을 뻗는다
  place(tip, pivot, dt, roll = -.22) {
    const s = this.side, u = V().subVectors(tip, V(pivot.x * s, pivot.y, pivot.z)).normalize(); if (!this.lag) this.lag = u.clone(); this.lag.lerp(u, 1 - Math.exp(-dt * 14)).normalize(); const a = this.lag;
    const am = V().subVectors(this.tip, this.elbow).normalize(), cm = V(0, 0, 1).addScaledVector(am, -am.z).normalize(), bm = V().crossVectors(cm, am);
    const hand = tip.clone().addScaledVector(a, -.27), up = V(0, 1, 0), n = hand.clone().negate().normalize().multiplyScalar(.75).addScaledVector(up, .4); n.addScaledVector(a, -n.dot(a)).normalize().applyAxisAngle(a, roll * s); const b = V().crossVectors(n, a);
    // 왼손은 거울상: x를 뒤집은 모형을 뒤집은 목표에 맞춘다
    const f = v => V(v.x * s, v.y, v.z), Mt = new T.Matrix4().makeBasis(f(a), f(b).multiplyScalar(s), f(n)), Mm = new T.Matrix4().makeBasis(am, bm, cm).transpose(), R = Mt.multiply(Mm);
    this.in.matrixAutoUpdate = false; const t = f(tip).sub(this.tip.clone().applyMatrix4(R)); R.setPosition(t); this.in.matrix.copy(R); this.root.scale.x = s; this.root.updateMatrixWorld(true);
  }
}
