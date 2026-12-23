// ตัวละครทุกตัว: กระดูก 13 ชิ้นต่อคน คำนวณท่าเดิน/วิ่ง/ยืน/นั่ง/ไหว้ สด ๆ แล้วส่งให้การ์ดจอเป็นตารางเดียว
import * as T from '../lib/three.min.js';
import { material, U, SUN } from './light.js';
import { Contact } from './contact.js';

const NB = 13, NC = 11, WIDTH = NB * 3 + NC + 1;           // 3 ช่องต่อกระดูก + สี 11 ส่วน + ความสูงพื้น
export const [SKIN, HAIR, SHIRT, PANTS, SHOES, EXTRA, DARK, TRIM] = Array(8).keys();

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; uniform highp sampler2D uPose;
in vec3 position; in vec3 normal; in vec4 aK; in float aW; in float iRow;
out vec3 vP; out vec3 vN; out vec3 vL; flat out vec4 vC; out float vA; flat out float vG;
void main() {
  int r = int(iRow + .5), a = int(aK.z + .5) * 3, b = int(aK.w + .5) * 3;
  vec4 p = vec4(position, 1.);
  vec4 x = mix(texelFetch(uPose, ivec2(b, r), 0), texelFetch(uPose, ivec2(a, r), 0), aW), y = mix(texelFetch(uPose, ivec2(b + 1, r), 0), texelFetch(uPose, ivec2(a + 1, r), 0), aW), z = mix(texelFetch(uPose, ivec2(b + 2, r), 0), texelFetch(uPose, ivec2(a + 2, r), 0), aW);
  vP = vec3(dot(x, p), dot(y, p), dot(z, p));
  vN = vec3(dot(x.xyz, normal), dot(y.xyz, normal), dot(z.xyz, normal));
  vL = position; vC = texelFetch(uPose, ivec2(${NB * 3} + int(aK.x + .5), r), 0); vA = aK.y / 255.;
  vG = texelFetch(uPose, ivec2(${WIDTH - 1}, r), 0).x;
#ifdef SHADOW
  vP -= uSunV * ((vP.y - vG) / uSunV.y); vP.y = vG + .012;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef SHADOW
  gl_Position.z -= 3.5e-5 * gl_Position.w;
#endif
}`;
const FRAG = /* glsl */`
in vec3 vP; in vec3 vN; in vec3 vL; flat in vec4 vC; in float vA; flat in float vG; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uCam - vP), a = vC.rgb; float k = vC.a;
  if (k > .8 && k < .9) {                                 // สำริด (พระบรมรูป)
    float w = texture(uNoise, vL.xy * .8 + vL.z).r; vec3 r = reflect(-v, n);
    float sun = sunlight(vP, n);
    vec3 c = lit(a * (.7 + .6 * w), n, vP, vA, sun) + vec3(.55, .42, .26) * skyColor(vec3(r.x, abs(r.y), r.z)) * smoothstep(-.2, .5, r.y) * .30 * vA + uSunC * sun * vec3(.5, .4, .25) * pow(max(dot(r, uSun), 0.), 22.) * .8;
    o = vec4(tone(haze(c, vP)), 1.); return;
  }
  float ang = atan(vL.x, vL.z);
  if (k > .05 && k < .2) a *= mix(.62, 1., smoothstep(.42, .58, abs(fract(vL.y * 17.) - .5) * 2.));                                  // ลายขวาง
  else if (k > .2 && k < .4) { vec2 q = vec2(ang * 5., vL.y * 26.); q.x += step(1., mod(q.y, 2.)) * .5; vec2 f = fract(q) - .5; float d = length(f); a = mix(a, mix(vec3(.95, .9, .8), vec3(.8, .55, .15), step(d, .1)), smoothstep(.30, .24, d * (1. + .3 * sin(atan(f.y, f.x) * 5.)))); }   // ลายดอก
  else if (k > .4 && k < .6) { vec2 q = vec2(ang * 4., vL.y * 15.); vec2 f = abs(fract(q) - .5); a = mix(a, vec3(.88, .80, .62), smoothstep(.06, .02, abs(f.x + f.y - .36)) + smoothstep(.05, .02, abs(fract(vL.y * 5.) - .5)) * .8); }       // ลายผ้าซิ่น
  float w = texture(uNoise, vL.xy * 2.3 + vL.zz * 1.7).r;
  a *= .90 + .20 * w;
  float sun = sunlight(vP, n), d = dot(n, uSun);
  vec3 c = lit(a, n, vP, vA, sun);
  if (k < 0.) c += a * uSunC * sun * vec3(.30, .13, .07) * smoothstep(-.35, .25, d) * (1. - smoothstep(.1, .6, d)) * vA;               // ผิวหนัง: แสงซึมขอบเงา
  c += a * uSkyC * pow(1. - max(dot(n, v), 0.), 3.) * .35 * vA;
  o = vec4(tone(haze(c, vP)), 1.);
}`;
/** เงาทอดบนพื้น: คูณสีพื้นให้มืดเฉพาะจุดที่แดดส่องถึงจริง */
export const SHADOW_FRAG = /* glsl */`
in vec3 vP; out vec4 o;
void main() { float s = sunlight(vP, vec3(0., 1., 0.)) * (1. - smoothstep(45., 70., distance(vP, uCam))); o = vec4(mix(vec3(1.), vec3(.47, .52, .61), s), 1.); }`;
export const SHADOW_OPT = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp };

// ---------------------------------------------------------------- ท่าทาง: มุมข้อต่อ (องศา) ทุก 10% ของรอบก้าว
const WALK = { hip: [30, 25, 15, 4, -6, -11, -2, 18, 31, 33], knee: [4, 17, 15, 8, 5, 14, 40, 60, 44, 12], ankle: [0, -6, 2, 6, 10, 4, -18, -8, 0, 2] };
const RUN = { hip: [36, 30, 14, -6, -14, -4, 24, 48, 54, 46], knee: [16, 38, 40, 22, 14, 42, 88, 104, 76, 32], ankle: [4, 6, 14, 12, -14, -22, -10, 0, 4, 4] };
const D = Math.PI / 180;
const curve = (a, t) => { t = (t - Math.floor(t)) * 10; const i = Math.floor(t), f = t - i, p = a[(i + 9) % 10], q = a[i % 10], r = a[(i + 1) % 10], s = a[(i + 2) % 10]; return q + .5 * f * (r - p + f * (2 * p - 5 * q + 4 * r - s + f * (3 * (q - r) + s - p))); };
const mix = (a, b, t) => a + (b - a) * t, sat = v => Math.min(1, Math.max(0, v)), smooth = (a, b, v) => { v = sat((v - a) / (b - a)); return v * v * (3 - 2 * v); };

export class People {
  constructor(rows, max = 110) {
    this.rig = rows[0][1]; this.max = max; this.group = new T.Group(); this.shadow = new T.Group(); this.under = new Contact(max); this.shadow.add(this.under.mesh);
    this.data = new Float32Array(WIDTH * max * 4);
    this.tex = new T.DataTexture(this.data, WIDTH, max, T.RGBAFormat, T.FloatType); this.tex.minFilter = this.tex.magFilter = T.NearestFilter;
    const own = { uPose: { value: this.tex }, uSunV: { value: SUN } };
    this.mat = material({ vert: VERT, frag: FRAG, own });
    this.smat = material({ vert: 'uniform vec3 uSunV;\n' + VERT, frag: SHADOW_FRAG, own, defs: { SHADOW: 1 }, ...SHADOW_OPT });
    this.models = {};
    for (const [name, lod, p, n, k, idx] of rows.slice(1)) {
      const c = p.length / 3, P = Float32Array.from(p, v => v / 1000), N = Int8Array.from(n), K = new Uint8Array(c * 4), W = new Uint8Array(c);
      for (let i = 0; i < c; i++) { K.set(k.slice(i * 5, i * 5 + 4), i * 4); W[i] = k[i * 5 + 4]; }
      const make = mat => {
        const g = new T.InstancedBufferGeometry(); g.setAttribute('position', this.at(name + lod + 'p', () => new T.BufferAttribute(P, 3))); g.setAttribute('normal', this.at(name + lod + 'n', () => new T.BufferAttribute(N, 3, true))); g.setAttribute('aK', this.at(name + lod + 'k', () => new T.BufferAttribute(K, 4))); g.setAttribute('aW', this.at(name + lod + 'w', () => new T.BufferAttribute(W, 1, true)));
        g.setIndex(this.at(name + lod + 'i', () => new T.BufferAttribute(new Uint16Array(idx), 1)));
        const r = this.at(name + lod + 'r', () => { const a = new T.InstancedBufferAttribute(new Float32Array(max), 1); a.setUsage(T.DynamicDrawUsage); return a; }); g.setAttribute('iRow', r); g.instanceCount = 0;
        const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; return { m, g, r };
      };
      const a = make(this.mat), b = make(this.smat);
      this.group.add(a.m); this.shadow.add(b.m); (this.models[name] ||= [])[lod] = { a, b, rows: a.r };
    }
    this.shadow.renderOrder = 5;
    this.M = Array.from({ length: NB }, () => new Float64Array(12)); this.R = new Float64Array(NB * 3); this.free = Array.from({ length: max }, (_, i) => max - 1 - i);
  }
  at(k, f) { return (this.cache ||= {})[k] ||= f(); }
  /** เพิ่มคน: look = {ส่วน: [สี sRGB, ลาย]} */
  add(o) {
    if (!this.free.length) return null;
    const p = { model: 'man', x: 0, z: 0, y: 0, a: 0, s: 1, v: 0, phase: Math.random(), mode: 'walk', wai: 0, look: {}, t: Math.random() * 100, turn: 0, nod: 0, sit: 0, ...o, row: this.free.pop() };
    this.paint(p); return p;
  }
  remove(p) { if (p.row >= 0) { this.free.push(p.row); p.row = -1; } }
  paint(p) {
    const base = { [SKIN]: [0xd9a680, -1], [HAIR]: [0x231a16, 0], [SHIRT]: [0xe8e4da, 0], [PANTS]: [0x3d4a5e, 0], [SHOES]: [0x3a3531, 0], [EXTRA]: [0xd8c49a, 0], [DARK]: [0x241a18, 0], [TRIM]: [0xe9e6de, 0], 8: [0x4a5a48, 0], 9: [0x2f2b28, 0], 10: [0x5fa8c4, 0], ...p.look };
    for (let k = 0; k < NC; k++) { const [h, q] = base[k], i = (p.row * WIDTH + NB * 3 + k) * 4; this.data[i] = ((h >> 16 & 255) / 255) ** 2.2; this.data[i + 1] = ((h >> 8 & 255) / 255) ** 2.2; this.data[i + 2] = ((h & 255) / 255) ** 2.2; this.data[i + 3] = q; }
  }
  /** คำนวณกระดูกของคนหนึ่ง */
  pose(p, dt) {
    const { rig, M, R } = this; R.fill(0); p.t += dt;
    const rot = (b, x, y = 0, z = 0) => { R[b * 3] += x * D; R[b * 3 + 1] += y * D; R[b * 3 + 2] += z * D; };
    const v = p.v, go = smooth(.05, .7, v), run = smooth(2.6, 3.9, v), amp = Math.min(1.25, .42 + .40 * v), stride = mix(1.04 * amp, 2.55, run) * p.s;
    p.phase = (p.phase + v * dt / stride) % 1;
    const t = p.phase, c = Math.cos(t * 2 * Math.PI), s2 = Math.sin(t * 4 * Math.PI), br = Math.sin(p.t * 1.7), seat = p.sit, st = go * (1 - seat);
    for (const [o, b] of [[0, 7], [.5, 10]]) {
      const h = mix(curve(WALK.hip, t + o) * amp, curve(RUN.hip, t + o), run), k = mix(curve(WALK.knee, t + o) * Math.min(1.1, amp), curve(RUN.knee, t + o), run), a = mix(curve(WALK.ankle, t + o), curve(RUN.ankle, t + o), run), sd = o ? -1 : 1;
      rot(b, -h * st - 84 * seat, 0, sd * (1 - st) * 2.2 + sd * 9 * seat); rot(b + 1, k * st + 88 * seat + (1 - go) * (1 - seat) * 2); rot(b + 2, (h - k - a * .9) * 0 + -a * st * 1.0 + (h - k) * st * 0, sd * 6);
      const arm = b === 7 ? 3 : 5, sw = mix(24 * amp, 46, run) * c * sd, w = p.wai, hold = p.hold || 0;
      rot(arm, (sw * st - 3 - 4 * run) * (1 - w) * (1 - hold) - 40 * w - 46 * seat * (1 - w) - 62 * hold, 0, (sd * (2 + 4 * run + (1 - st) * br * .8)) * (1 - w) - sd * 5 * w);
      rot(arm + 1, -(mix(14 + 10 * sat(-c * sd), 82, run) * st + 9 * (1 - st)) * (1 - w) * (1 - hold) - 104 * w - 34 * seat * (1 - w) - 78 * hold, 0, -sd * 44 * w - sd * 20 * hold);
    }
    rot(0, mix(1.5, 9, run) * go * (1 - seat), 0, 0); R[1] += c * 5 * D * st;                                     // สะโพกบิดตามก้าว
    rot(1, 1 + br * .5 + 6 * p.wai, 0, 0); R[4] -= c * 9 * D * st * (1 + run * .4);
    rot(2, -mix(1, 7, run) * go + p.nod + 17 * p.wai - br * .4, p.turn + c * 4 * st, 0);
    // ลูกโซ่กระดูก: M = M(แม่) * T(จุดหมุน) * R * T(-จุดหมุน)
    const ca = Math.cos(p.a), sa = Math.sin(p.a), s = p.s, root = [ca * s, 0, sa * s, p.x, 0, s, 0, 0, -sa * s, 0, ca * s, p.z];
    for (let b = 0; b < NB; b++) {
      const [px, py, pz, par] = rig[b], X = R[b * 3], Y = R[b * 3 + 1], Z = R[b * 3 + 2], cx = Math.cos(X), sx = Math.sin(X), cy = Math.cos(Y), sy = Math.sin(Y), cz = Math.cos(Z), sz = Math.sin(Z);
      // R = Ry * Rx * Rz
      const a00 = cy * cz + sy * sx * sz, a01 = -cy * sz + sy * sx * cz, a02 = sy * cx, a10 = cx * sz, a11 = cx * cz, a12 = -sx, a20 = -sy * cz + cy * sx * sz, a21 = sy * sz + cy * sx * cz, a22 = cy * cx;
      const tx = px - a00 * px - a01 * py - a02 * pz, ty = py - a10 * px - a11 * py - a12 * pz, tz = pz - a20 * px - a21 * py - a22 * pz, m = par < 0 ? root : M[par], o = M[b];
      for (let r = 0; r < 3; r++) { const i = r * 4, A = m[i], B = m[i + 1], C = m[i + 2]; o[i] = A * a00 + B * a10 + C * a20; o[i + 1] = A * a01 + B * a11 + C * a21; o[i + 2] = A * a02 + B * a12 + C * a22; o[i + 3] = A * tx + B * ty + C * tz + m[i + 3]; }
    }
    // วางเท้าให้แตะพื้น
    let low = 1e9; const yy = (m, x, y, z) => m[4] * x + m[5] * y + m[6] * z + m[7];
    for (const [b, x] of [[9, .105], [12, -.105]]) low = Math.min(low, yy(M[b], x, 0, -.075), yy(M[b], x, 0, .15));
    const air = run * go * (.055 + .055 * -Math.cos(t * 4 * Math.PI + .9)) * s, lift = seat > .5 ? p.y : p.y - low + air + (p.jump || 0), i0 = p.row * WIDTH * 4;
    for (let b = 0; b < NB; b++) { const m = M[b], i = i0 + b * 12; for (let k = 0; k < 12; k++) this.data[i + k] = m[k]; this.data[i + 7] += lift; }
    this.data[i0 + (WIDTH - 1) * 4] = p.g ?? p.y;
  }
  /** วาดเฉพาะคนที่ส่งมา; far = ระยะที่เปลี่ยนเป็นแบบไกล */
  draw(list, cam, dt, far = 20, shadowFar = 45) {
    for (const k in this.models) for (const m of this.models[k]) m.n = m.sn = 0;
    const S = []; this.under.reset();
    for (const p of list) {
      if (p.row < 0) continue;
      this.pose(p, dt);
      const d = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z), M = this.models[p.model], m = M[d > far && M[1] ? 1 : 0];
      if (p.hide) continue;
      m.rows.array[m.n++] = p.row;
      if (d < shadowFar && !p.noShadow) S.push([p, m]);
      if (d < 45 && !p.sit) this.under.push(p.x, p.g ?? p.y, p.z, p.a, .16, .15, .20, .50 * Math.max(0, 1 - 2.2 * (p.jump || 0)));
    }
    for (const k in this.models) for (const m of this.models[k]) { m.a.g.instanceCount = m.n; m.a.m.visible = m.n > 0; m.b.g.instanceCount = 0; m.b.m.visible = false; if (m.n) m.rows.needsUpdate = true; }
    for (const [, m] of S) { m.b.g.instanceCount = m.n; m.b.m.visible = true; }
    this.under.flush(); this.tex.needsUpdate = true;
  }
}
