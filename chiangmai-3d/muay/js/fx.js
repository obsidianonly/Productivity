// เอฟเฟกต์แบบหนังแอ็กชัน: ฝุ่น เหงื่อกระเซ็น แสงกระแทก วงเตือนก่อนโดนตี (ไม่มีเลือด)
import * as T from '../../game/lib/three.min.js';
import { material } from '../../game/js/light.js';

const { random, min, max, cos, sin, PI } = Math, rand = (a, b) => a + random() * (b - a), CAP = 260;
const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in vec4 iP, iC, iK; out vec2 vQ; out vec3 vP; flat out vec4 vC, vK;        // iP = จุด+ขนาด  iC = สี+ทึบ  iK = ชนิด มุม ยืด อายุ 0-1
void main() {
  vQ = position.xy; vC = iC; vK = iK; float c = cos(iK.y), s = sin(iK.y); vec2 q = position.xy * iP.w * vec2(1., iK.z); q = vec2(c * q.x - s * q.y, s * q.x + c * q.y); vec4 e;
  if (iK.x > 3.5 && iK.x < 4.5) { vP = iP.xyz + vec3(q.x, 0., q.y); e = viewMatrix * vec4(vP, 1.); } else { vP = iP.xyz; e = viewMatrix * vec4(iP.xyz, 1.); e.xy += q; if (iK.x > 1.5 && iK.x < 3.5) e.z += .28; }
  gl_Position = projectionMatrix * e;
}`;
const FRAG = /* glsl */`
in vec2 vQ; in vec3 vP; flat in vec4 vC, vK; out vec4 o;
void main() {
  float r = length(vQ), a = 0.; vec3 c = vC.rgb; int k = int(vK.x + .5); if (r > 1.) discard;
  if (k == 0) { float n = texture(uNoise, vQ * .16 + vK.y * .37 + vP.xz * .05).r, m = texture(uNoise, vQ * .4 + vK.y).g; a = smoothstep(1., .15, r + (n - .5) * .9) * (.55 + .5 * m); vec3 N = normalize(vec3(vQ.x, .75, vQ.y)); c = c * (uSunC * .34 * sunlight(vP, vec3(0., 1., 0.)) + uSkyC * .62); }
  else if (k == 1) { a = smoothstep(1., .35, r); c = c * (uSunC * .5 + uSkyC); }
  else if (k == 2) { float g = atan(vQ.y, vQ.x), w = pow(abs(sin(g * 4.5 + vK.y * 3.)), 9.) * .55 + .16; a = smoothstep(w + .16, w * .4, r) + smoothstep(.10, .0, abs(r - .30 - .66 * vK.w)) * .5 * (1. - vK.w); c *= 2.4; }
  else if (k == 3) { float w = .055 + .03 * vK.w; a = smoothstep(w, w * .35, abs(r - .90)) + .16 * smoothstep(.9, .2, r); c *= 1.5; }
  else if (k == 4) { float n = texture(uNoise, vec2(atan(vQ.y, vQ.x) * .5, r * .3) + vK.y).r; a = smoothstep(.34, .0, abs(r - .72)) * (.35 + n * .9); c = c * (uSunC * .5 * sunlight(vP + vec3(0., .1, 0.), vec3(0., 1., 0.)) + uSkyC * .6); }
  else { a = smoothstep(1., .82, r); }
  o = vec4(tone(haze(c, vP)), clamp(a, 0., 1.) * vC.a);
}`;

export class FX {
  constructor() {
    const at = n => { const a = new T.InstancedBufferAttribute(new Float32Array(CAP * n), n); a.setUsage(T.DynamicDrawUsage); return a; }, g = this.g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex(new T.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1)); g.setAttribute('iP', this.P = at(4)); g.setAttribute('iC', this.C = at(4)); g.setAttribute('iK', this.K = at(4)); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
    this.mesh = new T.Mesh(g, material({ vert: VERT, frag: FRAG, transparent: true, depthWrite: false, side: T.DoubleSide })); this.mesh.frustumCulled = false; this.mesh.matrixAutoUpdate = false; this.scene = new T.Scene(); this.scene.matrixWorldAutoUpdate = false; this.scene.add(this.mesh); this.L = []; this.level = 1;
  }
  add(o) { if (this.L.length < CAP) this.L.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: .1, gs: 0, c: [1, 1, 1], a: 1, k: 0, r: random() * 6.28, sp: 0, st: 1, t: 0, T: .5, g: 0, d: 0, ...o }); }
  dust(x, y, z, n = 5, v = .8, s = .16, vx = 0, vz = 0) { n = Math.round(n * this.level); for (let i = 0; i < n; i++) { const a = random() * 6.28, q = rand(.3, 1) * v; this.add({ k: 0, x: x + cos(a) * .06, y: y + .05, z: z + sin(a) * .06, vx: cos(a) * q + vx, vy: rand(.1, .45) * v, vz: sin(a) * q + vz, s: s * rand(.6, 1.1), gs: rand(.5, 1.1) * s * 5, c: [.62, .54, .43], a: rand(.20, .38), T: rand(.5, 1.0), d: 3.4 }); } }
  sweat(x, y, z, dx, dz, n = 7, v = 2.6) { n = Math.round(n * this.level); for (let i = 0; i < n; i++) { const q = v * rand(.4, 1.2); this.add({ k: 1, x, y, z, vx: dx * q + rand(-.8, .8), vy: rand(.2, 1.8), vz: dz * q + rand(-.8, .8), s: rand(.005, .013), st: rand(1, 2.2), c: [.85, .9, .95], a: .8, T: rand(.25, .55), g: 7 }); } }
  /** แสงกระแทก */
  hit(P, dx, dz, w, kind) { const c = kind === 'block' ? [.75, .85, 1] : kind === 'parry' ? [1, .86, .45] : [1, .95, .82]; this.add({ k: 2, x: P[0], y: P[1], z: P[2], s: .10 + .16 * w, gs: .9, c, a: .85, T: .11 + .06 * w }); if (kind !== 'block') this.sweat(P[0], P[1], P[2], dx, dz, 4 + w * 7, 1.6 + w * 1.8); if (w > .8) this.dust(P[0], P[1], P[2], 2, .7, .10, dx, dz); }
  /** วงเตือน: หดเข้าหาตัวศัตรูจนถึงจังหวะปะทะ */
  tell(f, type, T) { const c = { x: [1, .16, .10], g: [1, .16, .10], k: [1, .50, .08], n: [1, .62, .10], e: [.16, .95, .70] }[type] || [1, .84, .20]; const o = { k: 3, s: .46, c, a: .95, T, r: 0, ring: true, f, y0: ('kn'.includes(type) ? .95 : 1.36) * (f.beast ? .62 : 1) }; this.L.push({ x: f.x, y: 0, z: f.z, vx: 0, vy: 0, vz: 0, gs: 0, sp: 0, st: 1, t: 0, g: 0, d: 0, ...o }); }
  slam(x, y, z, w = 1) { this.add({ k: 4, x, y: y + .03, z, s: .25, gs: 2.6 * w, c: [.66, .58, .46], a: .5, T: .42 }); this.dust(x, y, z, 7 * w, 1.5, .20); }
  clear() { this.L.length = 0; }
  update(dt) {
    const P = this.P.array, C = this.C.array, K = this.K.array; let n = 0; const L = this.L; for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.t += dt; if (o.t >= o.T || o.ring && (o.f.out || o.f.s !== 'atk' && o.f.s !== 'wind')) { L[i] = L[L.length - 1]; L.pop(); } }
    for (const o of L) {
      const u = o.t / o.T, e = Math.exp(-o.d * dt); o.vx *= e; o.vy = o.vy * e - o.g * dt; o.vz *= e; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.r += o.sp * dt; let s = o.s + o.gs * o.t, a = o.a * (o.k === 0 || o.k === 4 ? min(1, u * 9) * (1 - u) : o.k === 1 ? 1 - u * u : 1 - u); if (o.k === 4) s = o.s + o.gs * o.T * (1 - (1 - u) * (1 - u)); if (o.ring) { const p = o.f.a.body.p; o.x = p[0] * .5 + o.f.a.x * .5; o.z = p[2] * .5 + o.f.a.z * .5; o.y = o.f.a.g + o.y0 * o.f.a.sc; s = .13 + .38 * (1 - u); a = o.a * min(1, u * 7); }
      const q = n * 4; P[q] = o.x; P[q + 1] = o.y; P[q + 2] = o.z; P[q + 3] = s; C[q] = o.c[0]; C[q + 1] = o.c[1]; C[q + 2] = o.c[2]; C[q + 3] = a; K[q] = o.k; K[q + 1] = o.r; K[q + 2] = o.st; K[q + 3] = u; n++;
    }
    this.g.instanceCount = n; this.mesh.visible = n > 0; if (n) this.P.needsUpdate = this.C.needsUpdate = this.K.needsUpdate = true;
  }
}
