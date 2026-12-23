// รถทุกคัน: รถจอดริมทาง (นิ่ง) และรถที่วิ่งอยู่ วาดรวมทีละแบบ
import * as T from '../lib/three.min.js';
import { material, SUN } from './light.js';
import { SHADOW_FRAG, SHADOW_OPT } from './people.js';
import { Contact } from './contact.js';

const VERT = /* glsl */`
uniform mat4 viewMatrix, projectionMatrix;
in vec3 position; in vec3 normal; in vec2 aK; in vec4 iP; in vec4 iC;       // iP = x, y, z, ทิศ
out vec3 vP; out vec3 vN; out vec3 vL; flat out float vK; out float vA; flat out vec4 vT;
void main() {
  float c = cos(iP.w), s = sin(iP.w); mat3 R = mat3(c, 0., -s, 0., 1., 0., s, 0., c);
  vL = position; vP = R * position + iP.xyz; vN = R * normal; vK = aK.x; vA = aK.y / 255.; vT = iC;
#ifdef SHADOW
  vP -= uSunV * ((vP.y - iP.y) / uSunV.y); vP.y = iP.y + .012;
#endif
  gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
#ifdef SHADOW
  gl_Position.z -= 3.5e-5 * gl_Position.w;
#endif
}`;
const FRAG = /* glsl */`
in vec3 vP; in vec3 vN; in vec3 vL; flat in float vK; in float vA; flat in vec4 vT; out vec4 o;
void main() {
  vec3 n = normalize(vN), v = normalize(uCam - vP); int k = int(vK + .5);
  vec3 a = k == 0 ? vT.rgb : k == 1 ? vec3(.020, .026, .030) : k == 2 ? vec3(.022) : k == 3 ? vec3(.27, .28, .29) : k == 4 ? vec3(.80, .80, .76) : k == 5 ? vec3(.48, .025, .018) : k == 6 ? vec3(.055, .035, .032) : k == 7 ? vec3(.74, .70, .60) : k == 8 ? vec3(.80, .46, .05) : mix(vec3(.05, .13, .36), vec3(.62, .55, .40), step(.5, vT.a));
  float gloss = k == 0 ? .55 : k == 1 ? 1. : k == 3 ? .5 : k == 4 ? .6 : k == 5 ? .5 : .06, sun = sunlight(vP, n);
  if (k == 0) a *= (.97 + .06 * texture(uNoise, vL.xz * .35 + vL.y * .2).r) * (1. - .22 * smoothstep(.75, .3, vL.y));   // ฝุ่นชายล่างของรถ
  vec3 c = lit(a, n, vP, vA, sun), r = reflect(-v, n);
  float fr = (.045 + .85 * pow(1. - max(dot(n, v), 0.), 4.)) * gloss;
  vec3 env = mix(uGndC * .45, skyColor(vec3(r.x, abs(r.y), r.z)), smoothstep(-.02, .28, r.y)) * mix(.4, 1., skyOpen(vP)) * mix(.35, 1., vA);
  c = mix(c, env, fr) + uSunC * sun * gloss * 1.8 * pow(max(dot(r, uSun), 0.), 160.);
  o = vec4(tone(haze(c, vP)), 1.);
}`;
const lin = h => [((h >> 16 & 255) / 255) ** 2.2, ((h >> 8 & 255) / 255) ** 2.2, ((h & 255) / 255) ** 2.2];
export const RED = 0xc2281c;
export const CARC = [0xe8e8e6, 0xb9bcbf, 0x2b2d30, 0xe8e8e6, 0x6d7276, 0x8d1f1c, 0x274566, 0xc9c4b6, 0x3c4a3c, 0x7c8084];
export const BIKEC = [0x1f2022, 0xb3251d, 0x1f4d86, 0xe6e4de, 0x4a4d50, 0xa61f3a, 0x2f7f86, 0xd9a02b];
const TUKC = [0x1f5fa8, 0x2f8a4a, 0xd9a02b, 0xb3251d];

class Batch {
  constructor(geo, mats, cap, dynamic) {
    this.cap = cap; this.n = 0;
    this.P = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4); this.C = new T.InstancedBufferAttribute(new Float32Array(cap * 4), 4);
    if (dynamic) { this.P.setUsage(T.DynamicDrawUsage); this.C.setUsage(T.DynamicDrawUsage); }
    this.m = mats.map(mat => { const g = new T.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'aK']) g.setAttribute(k, geo.getAttribute(k)); g.setIndex(geo.index); g.setAttribute('iP', this.P); g.setAttribute('iC', this.C); g.instanceCount = 0; g.boundingSphere = new T.Sphere(new T.Vector3(), 4000); const m = new T.Mesh(g, mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; return m; });
  }
  reset() { this.n = 0; }
  push(x, y, z, a, rgb, acc = 0) { if (this.n >= this.cap) return; const i = this.n++ * 4; this.P.array[i] = x; this.P.array[i + 1] = y; this.P.array[i + 2] = z; this.P.array[i + 3] = a; this.C.array[i] = rgb[0]; this.C.array[i + 1] = rgb[1]; this.C.array[i + 2] = rgb[2]; this.C.array[i + 3] = acc; }
  flush() { for (const m of this.m) { m.geometry.instanceCount = this.n; m.visible = this.n > 0; } if (this.n) this.P.needsUpdate = this.C.needsUpdate = true; }
}

export class Vehicles {
  constructor(rows, props, ground = () => 0) {
    const own = { uSunV: { value: SUN } };
    this.mat = material({ vert: VERT, frag: FRAG }); this.smat = material({ vert: 'uniform vec3 uSunV;\n' + VERT, frag: SHADOW_FRAG, own, defs: { SHADOW: 1 }, ...SHADOW_OPT });
    this.parked = new T.Group(); this.moving = new T.Group(); this.shadow = new T.Group(); this.B = {}; this.size = {}; this.under = new Contact(300); this.underMove = new Contact(48); this.shadow.add(this.under.mesh, this.underMove.mesh);
    for (const [name, lod, p, n, k, idx] of rows) {
      const g = new T.BufferGeometry(), c = p.length / 3;
      g.setAttribute('position', new T.BufferAttribute(Float32Array.from(p, v => v / 1000), 3)); g.setAttribute('normal', new T.BufferAttribute(Int8Array.from(n), 3, true)); g.setAttribute('aK', new T.BufferAttribute(Uint8Array.from(k), 2)); g.setIndex(new T.BufferAttribute(new Uint16Array(idx), 1));
      if (!this.size[name]) { const b = [9, -9, 9, -9]; for (let i = 0; i < p.length; i += 3) if (p[i + 1] < 450) { const u = p[i] / 1000, w = p[i + 2] / 1000; b[0] = Math.min(b[0], u); b[1] = Math.max(b[1], u); b[2] = Math.min(b[2], w); b[3] = Math.max(b[3], w); } this.size[name] = [(b[0] + b[1]) / 2, (b[2] + b[3]) / 2, (b[1] - b[0]) / 2, (b[3] - b[2]) / 2]; } // ขนาดท้องรถ
      const b = (this.B[name] ||= { still: [], move: [] });
      const cap = name === 'bike' ? 420 : 160, s = b.still[lod] = new Batch(g, [this.mat], cap, false), v = b.move[lod] = new Batch(g, [this.mat, this.smat], 40, true);
      this.parked.add(s.m[0]); this.moving.add(v.m[0]); this.shadow.add(v.m[1]);
    }
    // รถจอดจากข้อมูลแผนที่
    this.cell = new Map(); this.still = [];
    for (const r of props) if (r[0] === 'car' || r[0] === 'bike') {
      const v = r[4], bike = r[0] === 'bike', kind = bike ? 'bike' : v % 11 === 0 ? 'songthaew' : v % 13 === 5 ? 'tuktuk' : v % 5 < 2 ? 'pickup' : 'sedan';
      const rgb = lin(kind === 'songthaew' ? RED : kind === 'tuktuk' ? TUKC[v % 4] : bike ? BIKEC[v % 8] : CARC[(v * 7) % 10]);
      const o = { kind, x: r[1], y: r[2], h: ground(r[1], r[2]), a: r[3] + Math.PI / 2, rgb, acc: v % 2 }, k = Math.floor(o.x / 64) + ',' + Math.floor(o.y / 64);
      this.still.push(o); if (!this.cell.has(k)) this.cell.set(k, []); this.cell.get(k).push(o);
    }
    this.last = [1e9, 1e9]; this.near = 42; this.far = 210;
  }
  /** เงาใต้ท้องรถหนึ่งคัน */
  shade(C, o, h) { const [u, w, a, b] = this.size[o.kind], c = Math.cos(o.a), s = Math.sin(o.a), two = o.kind === 'bike'; C.push(o.x + c * u + s * w, h, -o.y - s * u + c * w, o.a, two ? .13 : a - .08, b - .08, two ? .24 : .34, two ? .62 : .86); }
  depthMaterial(shadow) { return this.dm ||= shadow.make(VERT, 'out vec4 o; void main() { o = vec4(1.); }'); }
  /** เลือกรถจอดรอบตัวมาวาด (ทำใหม่เมื่อเดินไปเกิน 6 ม.) */
  update(x, y, force = false) {
    if (!force && Math.hypot(x - this.last[0], y - this.last[1]) < 6) return false;
    this.last = [x, y];
    for (const k in this.B) for (const b of this.B[k].still) b.reset(); this.under.reset();
    const R = Math.ceil(this.far / 64), ci = Math.floor(x / 64), cj = Math.floor(y / 64), L = [];
    for (let i = -R; i <= R; i++) for (let j = -R; j <= R; j++) for (const o of this.cell.get((ci + i) + ',' + (cj + j)) || []) { const d = Math.hypot(o.x - x, o.y - y); if (d < (o.kind === 'bike' ? this.far * .6 : this.far)) L.push([d, o]); }
    L.sort((a, b) => a[0] - b[0]);
    for (const [d, o] of L) { this.B[o.kind].still[d > this.near ? 1 : 0].push(o.x, o.h, -o.y, o.a, o.rgb, o.acc); if (d < 66) this.shade(this.under, o, o.h); }
    for (const k in this.B) for (const b of this.B[k].still) b.flush(); this.under.flush();
    return true;
  }
  /** รถที่กำลังวิ่ง: list = [{kind, x, y(แผนที่), h, a, rgb}] */
  draw(list, cx, cy) {
    for (const k in this.B) for (const b of this.B[k].move) b.reset(); this.underMove.reset();
    for (const o of list) { const d = Math.hypot(o.x - cx, o.y - cy); this.B[o.kind].move[d > this.near ? 1 : 0].push(o.x, o.h || 0, -o.y, o.a, o.rgb, o.acc || 0); if (d < 60) this.shade(this.underMove, o, o.h || 0); }
    for (const k in this.B) for (const b of this.B[k].move) b.flush(); this.underMove.flush();
  }
}
export const paint = lin;
