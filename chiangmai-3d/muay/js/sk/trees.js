// ต้นไม้เมืองสงขลา (จากต้นไม้ของเมืองเชียงใหม่ เพิ่มสนทะเล และยืนบนพื้นที่สูงต่ำ): ใกล้ตัว = กิ่งใบจริงเป็นแผ่น, ไกล = ภาพถ่ายของต้นเดียวกัน (ถ่ายเองตอนเริ่มเกม)
import * as T from '../../../game/lib/three.min.js';
import { material, U } from '../../../game/js/light.js';
import { rnd } from '../../../game/js/buf.js'
import { uLand, uFrame, uGrid, LANDY } from './shade.js';

const KIND = [ // รูปทรงแต่ละชนิด: ช่องใบ, จำนวนพุ่ม, ขนาดพุ่ม, ฐานเรือนยอด, แบน, สีลำต้น
  { cell: 1, n: 62, s: .60, y0: .42, flat: .62, bark: [.20, .165, .13] },      // ใหญ่ (ฉำฉา ยางนา)
  { cell: 0, n: 52, s: .62, y0: .34, flat: .82, bark: [.17, .135, .10] },      // กลาง (มะม่วง ขนุน)
  { cell: 0, n: 30, s: .78, y0: .20, flat: .95, bark: [.19, .15, .11] },       // เล็ก/ไม้พุ่ม
  { cell: 2, n: 15, s: 1.0, y0: .86, flat: 1, bark: [.30, .27, .22] },         // มะพร้าว หมาก
  { cell: 3, n: 24, s: .66, y0: .34, flat: .70, bark: [.36, .33, .28] },       // ลีลาวดี
  { cell: 4, n: 132, s: .62, y0: .24, flat: .9, bark: [.235, .20, .17] },       // สนทะเล
];
const VAR = 2;

/** ต้นไม้ 1 ต้นในกล่องสูง 1 รัศมี 1 */
function model(kind, seed) {
  const K = KIND[kind], p = [], n = [], u = [], c = [], idx = [], r = k => rnd(seed * 131 + k, kind * 7 + 3);
  let q = 0;
  const next = () => r(q++);
  const vert = (P, N, U, C) => { p.push(...P); n.push(...N); u.push(...U); c.push(...C); return p.length / 3 - 1; };
  const tube = (a, b, r0, r1, seg = 6, col = K.bark) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], k = Math.hypot(...d) || 1, D = d.map(v => v / k), X = norm(crs(Math.abs(D[1]) > .9 ? [1, 0, 0] : [0, 1, 0], D)), Y = crs(D, X), i0 = p.length / 3;
    for (let i = 0; i <= seg; i++) { const t = i / seg * 6.28318, cs = Math.cos(t), sn = Math.sin(t), N = [0, 1, 2].map(j => X[j] * cs + Y[j] * sn); vert(a.map((v, j) => v + N[j] * r0), N, [-1, 0], [...col, 1]); vert(b.map((v, j) => v + N[j] * r1), N, [-1, 0], [...col, 1]); }
    for (let i = 0; i < seg; i++) { const o = i0 + i * 2; idx.push(o, o + 2, o + 1, o + 1, o + 2, o + 3); }
  };
  const cx = (K.cell % 2) * .5, cy = K.cell < 2 ? .5 : 0, V0 = kind === 5 ? 0 : 1 / 3;                        // ช่องใน leaf.webp (แถวบนของภาพ = v สูง)
  if (kind === 3) {                                                              // ปาล์ม: ลำต้นโค้งนิด ๆ + ทางใบโค้งลง
    const lean = (next() - .5) * .35, top = [lean, .86, (next() - .5) * .3];
    let a = [0, 0, 0]; for (let i = 1; i <= 4; i++) { const t = i / 4, b = [top[0] * t * t, top[1] * t, top[2] * t * t]; tube(a, b, .085 - .03 * (t - .25), .085 - .03 * t); a = b; }
    for (let i = 0; i < K.n; i++) {
      const an = i / K.n * 6.283 * 1.6 + next() * .4, up = .9 - 1.25 * (i / K.n), dx = Math.cos(an), dz = Math.sin(an), w = .30, L = .92 + .2 * next();
      let pr = null; const sg = 4;
      for (let j = 0; j <= sg; j++) {
        const t = j / sg, h = up * t - 1.05 * t * t, ox = top[0] + dx * L * t * (1 - .12 * t), oz = top[2] + dz * L * t * (1 - .12 * t), oy = top[1] + .02 + h * .165, N = norm([-dx * (h - .3) * .5, 1, -dz * (h - .3) * .5]), sh = .62 + .38 * t;
        const A = vert([ox - dz * w, oy - .02, oz + dx * w], N, [cx + .10, cy + .02 + t * .46], [sh, sh, sh, 0]), B = vert([ox + dz * w, oy - .02, oz - dx * w], N, [cx + .40, cy + .02 + t * .46], [sh, sh, sh, 0]), M = vert([ox, oy + .012, oz], N, [cx + .25, cy + .02 + t * .46], [sh, sh, sh, 0]);
        if (pr) idx.push(pr[0], pr[2], A, A, pr[2], M, pr[2], pr[1], M, M, pr[1], B); pr = [A, B, M];
      }
    }
    for (let i = 1; i < u.length; i += 2) if (u[i - 1] >= 0) u[i] = u[i] * 2 / 3 + V0;
    return { p, n, u, c, idx };
  }
  if (kind === 5) {                                                              // สนทะเล: ลำต้นตรงถึงยอด กิ่งแผ่เฉียงขึ้น พู่ใบเส้นห้อยลงเป็นชั้น
    const bend = [(next() - .5) * .30, (next() - .5) * .30], at = h => [bend[0] * h * h, h, bend[1] * h * h];
    let a = [0, -.02, 0]; for (let i = 1; i <= 4; i++) { const h = .94 * i / 4, b = at(h); tube(a, b, .070 * (1.12 - (i - 1) / 4), .070 * (1.12 - i / 4), 6); a = b; }
    for (let i = 0; i < K.n; i++) {
      // กิ่งชี้เฉียงขึ้นรอบลำต้น พู่ใบเป็นกระจุกฟู ๆ ไม่เท่ากัน ยอดเรียว
      const t = (i + .5) / K.n, limb = Math.floor(i / 6), an = limb * 2.39996 + next() * .55, side = .5 + .5 * Math.sin(limb * 1.7 + seed), w = Math.pow(Math.sin(Math.PI * (.16 + .82 * t)), .75) * (.55 + .45 * side), out = (.30 + .70 * ((i % 6) + next() * .6) / 6), d = w * out;
      const dx = Math.cos(an), dz = Math.sin(an), h = Math.min(.95, K.y0 + (.97 - K.y0) * (limb * 6 + 1) / K.n + out * .095 * (1 - .4 * t) + (next() - .5) * .05), c = at(h), up = .05 + .55 * next(), tw = (next() - .5) * 2.8;
      if (i % 6 === 0) tube(at(h - .06), [c[0] + dx * w * .9, h + .085, c[2] + dz * w * .9], .016, .004, 4);
      const X = [dx * Math.cos(tw) - dz * Math.sin(tw), up, dz * Math.cos(tw) + dx * Math.sin(tw)], s = .15 + .13 * next() + .07 * w, hh = .048 + .040 * next(), f = next() < .5 ? 0 : .5, sh = .46 + .26 * t + .30 * out * (.6 + .4 * next()), N = norm([dx * (.35 + d), .7, dz * (.35 + d)]), q4 = [], lean = .16 * (next() - .35);
      for (const [p2, q2] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) q4.push(vert([c[0] + dx * d + X[0] * p2 * s + dx * lean * q2, h + X[1] * p2 * s * .55 + q2 * hh, c[2] + dz * d + X[2] * p2 * s + dz * lean * q2], N, [f + (p2 + 1) / 4, .06 + (q2 + 1) * .2], [sh, sh, sh * .96, 0]));
      idx.push(q4[0], q4[1], q4[2], q4[0], q4[2], q4[3]);
    }
    for (let i = 1; i < u.length; i += 2) if (u[i - 1] >= 0) u[i] = u[i] * 2 / 3 + V0;
    return { p, n, u, c, idx };
  }
  const th = [.075, .07, .06, 0, .10][kind], fork = K.y0 * (kind === 4 ? .55 : .95), base = [(next() - .5) * .12, fork, (next() - .5) * .12];
  tube([0, -.02, 0], base, th * 1.25, th * .85, 7);
  const arms = kind === 4 ? 6 : kind === 2 ? 3 : 5;
  for (let i = 0; i < arms; i++) { const a = i / arms * 6.283 + next(), e = .45 + .2 * next(), t = [Math.cos(a) * e, K.y0 + (1 - K.y0) * (.35 + .3 * next()), Math.sin(a) * e]; tube(base, t, th * .6, th * .22, 5); }
  const yc = (1 + K.y0) / 2, hy = (1 - K.y0) / 2;
  for (let i = 0; i < K.n; i++) {                                               // แผ่นใบหันออกจากกลางพุ่ม
    const t = (i + .5) / K.n, el = Math.asin(1 - 1.72 * t), an = i * 2.39996 + next() * .5, d = .62 + .26 * next(), ce = Math.cos(el);
    const D = [ce * Math.cos(an), Math.sin(el), ce * Math.sin(an)], P = [D[0] * d, yc + D[1] * hy * d * (kind === 0 && D[1] < 0 ? .7 : 1), D[2] * d];
    const N = norm([D[0] + (next() - .5) * 1.1, D[1] * .9 + .35 + (next() - .5) * .8, D[2] + (next() - .5) * 1.1]), X = norm(crs([next() - .5, 1, next() - .5], N)), Y = crs(N, X), s = K.s * (.8 + .45 * next()) * .62, hk = hy * 1.45, f = next() < .5 ? 0 : .5;
    const sh = .50 + .5 * Math.min(1, Math.max(0, .55 + D[1] * .5)) * (.75 + .5 * next()), wn = norm([D[0] * .8, D[1] * .9 + .28, D[2] * .8]), q4 = [];
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const O = [P[0] + (X[0] * a + Y[0] * b) * s, P[1] + (X[1] * a + Y[1] * b) * s * hk, P[2] + (X[2] * a + Y[2] * b) * s];
      q4.push(vert(O, norm([wn[0] + O[0] * .35, wn[1], wn[2] + O[2] * .35]), [cx + (f ? 1 - (a + 1) / 2 : (a + 1) / 2) * .5, cy + (b + 1) / 4], [sh, sh, sh, 0]));
    }
    idx.push(q4[0], q4[1], q4[2], q4[0], q4[2], q4[3]);
  }
  for (let i = 1; i < u.length; i += 2) if (u[i - 1] >= 0) u[i] = u[i] * 2 / 3 + V0;
  return { p, n, u, c, idx };
}
const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const k = 1 / (Math.hypot(...a) || 1); return a.map(v => v * k); };

const NV = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform float uTime;
${LANDY}
in vec3 position; in vec3 normal; in vec2 uv; in vec4 color; in vec4 iP; in vec4 iS;   // iP = x,z,สูง,รัศมี  iS = หมุน,สุ่ม,โทน,-
out vec3 vP; out vec3 vN; out vec2 vT; out vec4 vC; flat out float vS;
void main() {
  float c = cos(iS.x), s = sin(iS.x);
  vec3 q = position * vec3(iP.w, iP.z, iP.w);
  float bark = color.a;
  if (bark > .5) q.xz = position.xz * mix(iP.w, iP.z * .32, .75);
  q.xz = mat2(c, -s, s, c) * q.xz;
  vec3 n = normal / vec3(iP.w, iP.z * .55, iP.w); n.xz = mat2(c, -s, s, c) * n.xz;
  float sway = position.y * position.y * (1. - bark * .6);
  q.xz += sway * vec2(sin(uTime * .9 + iP.x * .3 + position.y * 2.), cos(uTime * .7 + iP.y * .3)) * .05 * iP.z * .12;
  if (bark < .5) q += .035 * vec3(sin(uTime * 2.3 + q.x * 1.7 + iP.y), sin(uTime * 2.9 + q.z * 1.3), cos(uTime * 2.1 + q.y * 1.9 + iP.x));
  vP = vec3(iP.x, landY(iP.xy), iP.y) + q; vN = normalize(n); vT = uv; vC = color; vC.rgb = bark > .5 ? color.rgb : color.rgb * vec3(1. + iS.z * .22, 1. + iS.z * .06, 1. - iS.z * .1) * (.9 + .25 * iS.y);
  vS = iS.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const LEAFLIT = /* glsl */`
vec3 leafLight(vec3 a, vec3 n, vec3 p, float shade, float sun) {
  vec3 v = normalize(uCam - p);
  float d = dot(n, uSun), wrap = clamp(d * .62 + .38, 0., 1.), thru = pow(clamp(dot(-v, uSun), 0., 1.), 3.) * .55 + clamp(-d, 0., 1.) * .22;
  float o = .3 + .7 * skyOpen(vec3(p.x, max(p.y, 5.), p.z));
  return a * (uSunC * sun * (wrap * shade + thru * vec3(1.15, 1.25, .45)) + mix(uGndC * .8, uSkyC, n.y * .5 + .5) * o * (.35 + .75 * shade));
}`;
const NF = /* glsl */`
uniform sampler2D uLeaf; uniform vec2 uFade; uniform vec3 uHead;
in vec3 vP; in vec3 vN; in vec2 vT; in vec4 vC; flat in float vS; out vec4 o;
${LEAFLIT}
void main() {
  float d = distance(vP.xz, uCam.xz), dz = hash(gl_FragCoord.xy);
  if (d > mix(uFade.x, uFade.y, dz)) discard;
  if (d < 12.) { vec3 b = uHead - uCam, q = vP - uCam; float t = clamp(dot(q, b) / max(dot(b, b), 1e-3), 0., 1.); if (length(q - b * t) < mix(.35, 1.15, dz)) discard; }     // ใบไม้ที่บังตัวผู้เล่น
  vec3 n = normalize(vN);
  if (vC.a > .5) { float m = texture(uNoise, vec2(vP.x + vP.z, vP.y * .35) * .55).r; vec3 a = vC.rgb * (.65 + .7 * m); o = vec4(tone(haze(lit(a, n, vP, .85, sunlight(vP, n)), vP)), 1.); return; }
  vec4 t = texture(uLeaf, vT);
  if (t.a < .42) discard;
  vec3 a = pow(t.rgb, vec3(2.2)) * vec3(1.10, .90, 1.05);
  float sh = vC.g;
  o = vec4(tone(haze(leafLight(a * vC.rgb / max(sh, .01), n, vP, sh, sunlight(vP, uSun)), vP)), 1.);
}`;
// ถ่ายภาพต้นไม้ลงแผ่นภาพ: สี + ความทึบ (ไม่ใส่แสง) เก็บความมืดในพุ่มไว้ในสี
const CV = /* glsl */`uniform mat4 uM; in vec3 position; in vec3 normal; in vec2 uv; in vec4 color; out vec2 vT; out vec4 vC;
void main() { vT = uv; vC = color; gl_Position = uM * vec4(position, 1.); }`;
const CF = /* glsl */`uniform sampler2D uLeaf; in vec2 vT; in vec4 vC; out vec4 o;
void main() { if (vC.a > .5) { o = vec4(pow(vC.rgb, vec3(1. / 2.2)), 1.); return; } vec4 t = texture(uLeaf, vT); if (t.a < .4) discard; o = vec4(t.rgb * pow(vC.g, .45), 1.); }`;
const FV = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform vec3 uCam; uniform vec2 uFade; uniform float uFar;
${LANDY}
in vec2 position; in vec4 iP; in vec4 iS; out vec2 vT; out vec2 vQ; out vec3 vP; out vec3 vR; flat out vec4 vS;
void main() {
  vec3 c = vec3(iP.x, landY(iP.xy), iP.y); vec2 d = c.xz - uCam.xz; float L = length(d);
  if (L < uFade.x - iP.w || L > uFar * (1. + 1.5 * smoothstep(8., 16., c.y))) { gl_Position = vec4(2., 2., 2., 1.); return; }
  vR = normalize(vec3(-d.y, 0., d.x)); vS = iS;
  vP = c + vR * position.x * iP.w * 1.12 + vec3(0., position.y * iP.z * 1.02, 0.);
  vQ = position; vT = vec2((iS.w + (position.x * (fract(iS.y * 7.) < .5 ? 1. : -1.) + 1.) * .5) / ${(KIND.length * VAR).toFixed(1)}, position.y);
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
}`;
const FF = /* glsl */`
uniform sampler2D uAtlas; uniform vec2 uFade;
in vec2 vT; in vec2 vQ; in vec3 vP; in vec3 vR; flat in vec4 vS; out vec4 o;
${LEAFLIT}
void main() {
  float d = distance(vP.xz, uCam.xz), dz = hash(gl_FragCoord.xy);
  if (d < mix(uFade.x, uFade.y, dz)) discard;
  vec4 t = texture(uAtlas, vT, -.6);
  if (t.a < .38) discard;
  vec3 a = pow(t.rgb / t.a, vec3(2.2)) * vec3(1., .82, .95) * vec3(1. + vS.z * .22, 1. + vS.z * .06, 1. - vS.z * .1) * (.9 + .25 * vS.y);
  vec3 v = normalize(vec3(uCam.x - vP.x, 0., uCam.z - vP.z));
  vec3 n = normalize(vR * vQ.x * 1.1 + vec3(0., (vQ.y - .45) * 1.7, 0.) + v * .75);
  float sh = .55 + .45 * smoothstep(.1, .95, vQ.y);
  o = vec4(tone(haze(leafLight(a, n, vP, sh, sunlight(vP + v * .4 * abs(vQ.x), uSun)), vP)), 1.);
}`;

export class Trees {
  constructor(rows, leafImage, renderer) {
    const leaf = new T.Texture(leafImage); leaf.flipY = false; leaf.colorSpace = T.NoColorSpace; leaf.generateMipmaps = true; leaf.minFilter = T.LinearMipmapLinearFilter; leaf.anisotropy = 4; leaf.needsUpdate = true;
    this.fade = { value: new T.Vector2(55, 65) }; this.far = { value: 900 };
    this.group = new T.Group(); this.n = rows.length;
    // ข้อมูลต่อต้น
    this.a = new Float32Array(this.n * 4); this.s = new Float32Array(this.n * 4); this.kind = new Uint8Array(this.n);
    this.cell = new Map();
    rows.forEach((r, i) => {
      const k = r[4], x = r[0] / 10, y = r[1] / 10, v = rnd(i, 3) < .5 ? 0 : 1;
      this.a.set([x, -y, r[2] / 10, r[3] / 10 * (k === 3 || k === 5 ? 1 : 1.08)], i * 4); if (k === 3) this.a[i * 4 + 3] = Math.max(2.3, this.a[i * 4 + 3]);
      this.s.set([rnd(i, 1) * 6.283, rnd(i, 2), rnd(i, 4) * 2 - 1, k * VAR + v], i * 4); this.kind[i] = k * VAR + v;
      const c = Math.floor(x / 32) + ',' + Math.floor(y / 32); if (!this.cell.has(c)) this.cell.set(c, []); this.cell.get(c).push(i);
    });
    // ใบ: พลิกภาพให้ v ขึ้น (แถวบนของภาพ = v สูง)
    const land = { uLand, uFrame, uGrid }; this.mat = material({ vert: NV, frag: NF, own: { uLeaf: { value: leaf }, uFade: this.fade, uHead: U.uHead, ...land }, side: T.DoubleSide });
    this.models = []; this.near = [];
    const cap = [70, 90, 90, 40, 40, 60];
    for (let k = 0; k < KIND.length; k++) for (let v = 0; v < VAR; v++) {
      const m = model(k, v + 1), g = new T.InstancedBufferGeometry();
      for (let i = 1; i < m.u.length; i += 2) if (m.u[i - 1] >= 0) m.u[i] = 1 - m.u[i];                 // ภาพไม่ได้พลิก: v ลงล่าง
      g.setAttribute('position', new T.BufferAttribute(new Float32Array(m.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(m.n), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(m.u), 2)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(m.c), 4)); g.setIndex(m.idx);
      const c = cap[k], P = new T.InstancedBufferAttribute(new Float32Array(c * 4), 4), S = new T.InstancedBufferAttribute(new Float32Array(c * 4), 4); P.setUsage(T.DynamicDrawUsage); S.setUsage(T.DynamicDrawUsage);
      g.setAttribute('iP', P); g.setAttribute('iS', S); g.instanceCount = 0;
      g.boundingSphere = new T.Sphere(new T.Vector3(), 2000); const o = new T.Mesh(g, this.mat); o.frustumCulled = false; o.matrixAutoUpdate = false; this.near.push({ o, P, S, cap: c, g, tri: m.idx.length / 3 }); this.group.add(o);
    }
    this.atlas(renderer, leaf);
    const g = new T.InstancedBufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, 0, 1, 0, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('iP', new T.InstancedBufferAttribute(this.a, 4)); g.setAttribute('iS', new T.InstancedBufferAttribute(this.s, 4)); g.instanceCount = this.n; g.boundingSphere = new T.Sphere(new T.Vector3(), 2000);
    this.board = new T.Mesh(g, material({ vert: FV, frag: FF, own: { uAtlas: { value: this.rt.texture }, uFade: this.fade, uFar: this.far, ...land }, side: T.DoubleSide }));
    this.board.frustumCulled = false; this.board.matrixAutoUpdate = false; this.group.add(this.board);
    this.last = [1e9, 1e9];
  }
  atlas(R, leaf) {
    const N = KIND.length * VAR, C = 192, rt = this.rt = new T.WebGLRenderTarget(C * N, 256, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
    const mat = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: 'precision highp float;\n' + CV, fragmentShader: 'precision highp float;\n' + CF, uniforms: { uLeaf: { value: leaf }, uM: { value: new T.Matrix4() } }, side: T.DoubleSide });
    const sc = new T.Scene(), cam = new T.Camera(), col = new T.Color(); R.getClearColor(col); const al = R.getClearAlpha();
    R.setRenderTarget(rt); R.setClearColor(0x000000, 0); R.autoClear = false; R.clear();
    this.near.forEach((m, i) => {
      const o = new T.Mesh(m.g.clone(), mat); o.geometry = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv', 'color']) o.geometry.setAttribute(k, m.g.getAttribute(k)); o.geometry.setIndex(m.g.index); o.frustumCulled = false; sc.add(o);
      mat.uniforms.uM.value.set(1 / 1.12, 0, 0, 0, 0, 2 / 1.02, 0, -1, 0, 0, -.35, 0, 0, 0, 0, 1);
      rt.viewport.set(i * C, 0, C, 256); rt.scissor.set(i * C, 0, C, 256); rt.scissorTest = true; R.setRenderTarget(rt); R.render(sc, cam); sc.remove(o);
    });
    rt.scissorTest = false; rt.viewport.set(0, 0, C * N, 256); R.setRenderTarget(null); R.setClearColor(col, al); R.autoClear = true;
  }
  /** วัสดุสำหรับถ่ายเงา: ใช้รูปใบเดียวกับที่เห็น */
  depthMaterial(shadow) { return this.dm ||= shadow.make(NV, 'uniform sampler2D uLeaf; in vec2 vT; in vec4 vC; out vec4 o; void main() { if (vC.a < .5 && texture(uLeaf, vT).a < .42) discard; o = vec4(1.); }', { uniforms: { uLeaf: this.mat.uniforms.uLeaf, uTime: this.mat.uniforms.uTime, uLand, uFrame, uGrid } }); }
  /** เลือกต้นที่อยู่ใกล้กล้องมาวาดเป็นกิ่งใบจริง */
  update(x, y, force = false) {
    if (!force && Math.hypot(x - this.last[0], y - this.last[1]) < 5) return;
    this.last = [x, y];
    const R = this.fade.value.y + 8, list = this.near.map(() => []), k = Math.ceil(R / 32), ci = Math.floor(x / 32), cj = Math.floor(y / 32);
    for (let i = -k; i <= k; i++) for (let j = -k; j <= k; j++) for (const t of this.cell.get((ci + i) + ',' + (cj + j)) || []) { const d = Math.hypot(this.a[t * 4] - x, -this.a[t * 4 + 1] - y); if (d < R + this.a[t * 4 + 3]) list[this.kind[t]].push([d, t]); }
    list.forEach((L, v) => { const m = this.near[v]; if (L.length > m.cap) L.sort((a, b) => a[0] - b[0]); const n = Math.min(L.length, m.cap); for (let i = 0; i < n; i++) { const t = L[i][1] * 4; m.P.array.set(this.a.subarray(t, t + 4), i * 4); m.S.array.set(this.s.subarray(t, t + 4), i * 4); } m.g.instanceCount = n; m.P.needsUpdate = m.S.needsUpdate = true; });
  }
}
