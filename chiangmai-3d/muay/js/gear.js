// ของที่ถือในมือและอุปกรณ์ฝึก: ไม้ มีดไม้ (มีดซ้อม) กระเป๋า กระสอบทราย เป้าล่อ ต้นกล้วย เชือกกระโดด
import * as T from '../../game/lib/three.min.js';
import { material } from '../../game/js/light.js';
import { B, rot } from './pose.js';

const VERT = `uniform mat4 viewMatrix, projectionMatrix, modelMatrix; in vec3 position, normal, color; out vec3 vP, vN, vC; void main() { vec4 p = modelMatrix * vec4(position, 1.); vP = p.xyz; vN = mat3(modelMatrix) * normal; vC = color; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAG = `in vec3 vP, vN, vC; out vec4 o; void main() { vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float s = sunlight(vP, n); vec3 v = normalize(uCam - vP), h = normalize(uSun + v); vec3 c = lit(vC, n, vP, 1., s) + uSunC * s * pow(max(dot(n, h), 0.), 40.) * .06; o = vec4(tone(haze(c, vP)), 1.); }`;
/** ทรงกระบอก/กรวยต่อกันตามแกน y: rows = [[y, รัศมี, [r,g,b]], ...] */
function lathe(rows, seg = 14, ex = 1) { const P = [], N = [], C = [], I = []; rows.forEach(([y, r, c], i) => { const a = rows[Math.max(0, i - 1)], b = rows[Math.min(rows.length - 1, i + 1)], dy = b[0] - a[0], dr = b[1] - a[1], m = Math.hypot(dy, dr) || 1; for (let k = 0; k <= seg; k++) { const t = k / seg * Math.PI * 2, s = Math.sin(t), q = Math.cos(t); P.push(s * r * ex, y, q * r); N.push(s * dy / m, -dr / m, q * dy / m); C.push(...c); if (i && k) { const n = seg + 1, z = i * n + k; I.push(z - n - 1, z - n, z, z - n - 1, z, z - 1); } } }); return { P, N, C, I }; }
function box(w, h, d, c, o = [0, 0, 0]) { const P = [], N = [], C = [], I = []; for (const [n, u, v] of [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]]) { const k = P.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { P.push((n[0] + u[0] * a + v[0] * b) * w / 2 + o[0], (n[1] + u[1] * a + v[1] * b) * h / 2 + o[1], (n[2] + u[2] * a + v[2] * b) * d / 2 + o[2]); N.push(...n); C.push(...c); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); } return { P, N, C, I }; }
const join = (...L) => { const o = { P: [], N: [], C: [], I: [] }; for (const g of L) { const k = o.P.length / 3; o.P.push(...g.P); o.N.push(...g.N); o.C.push(...g.C); for (const i of g.I) o.I.push(i + k); } return o; };
const wood = [.36, .22, .11], dark = [.10, .08, .07], red = [.42, .03, .03], leather = [.30, .10, .05], blue = [.05, .12, .34], green = [.20, .34, .10], cream = [.62, .55, .40], steel = [.42, .44, .46];
const SHAPE = {
  stick: () => lathe([[-.16, .0, dark], [-.16, .016, dark], [.06, .017, dark], [.061, .015, wood], [.62, .021, wood], [.63, .0, wood]], 10),
  knife: () => join(lathe([[-.07, 0, dark], [-.07, .013, dark], [.045, .012, dark], [.046, .0, dark]], 8, .7), box(.006, .19, .026, steel, [0, .14, .002])),
  bag: () => join(lathe([[0, 0, leather], [0, .12, leather], [.05, .14, leather], [.20, .13, leather], [.24, .06, leather], [.25, 0, leather]], 12, .5), lathe([[.22, .045, dark], [.24, .055, dark], [.42, .05, dark], [.44, .04, dark]], 10, .2)),
  sack: () => join(lathe([[.52, 0, red], [.52, .15, red], [.56, .175, red], [.90, .18, red], [.901, .182, cream], [.97, .182, cream], [.971, .18, red], [1.62, .175, red], [1.66, .15, dark], [1.66, .0, dark]], 20), lathe([[1.64, .012, steel], [2.5, .012, steel]], 6)),
  frame: () => join(box(.10, 2.6, .10, wood, [-1.0, 1.3, 0]), box(.10, 2.6, .10, wood, [1.0, 1.3, 0]), box(2.3, .12, .12, wood, [0, 2.56, 0])),
  banana: () => join(lathe([[0, .13, green], [.5, .115, [.26, .38, .14]], [1.2, .10, [.30, .42, .16]], [1.75, .085, [.36, .46, .20]], [1.76, .0, [.60, .62, .40]]], 14)),
  pad: () => join(box(.20, .36, .09, blue, [0, 0, .05]), box(.16, .30, .02, red, [0, 0, .105])),
};
export class Gear {
  constructor() { this.group = new T.Group(); this.mat = material({ vert: VERT, frag: FRAG, side: T.DoubleSide }); this.geo = {}; this.pool = {}; this.n = {}; this.M = new T.Matrix4(); this.fixed = []; }
  shape(k) { if (!this.geo[k]) { const s = SHAPE[k](), g = this.geo[k] = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(s.P), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(s.N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(s.C), 3)); g.setIndex(s.I); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); } return this.geo[k]; }
  mesh(k) { const m = new T.Mesh(this.shape(k), this.mat); m.matrixAutoUpdate = false; m.frustumCulled = false; this.group.add(m); return m; }
  begin() { for (const k in this.pool) this.n[k] = 0; } end() { for (const k in this.pool) this.pool[k].forEach((m, i) => { m.visible = i < this.n[k]; }); }
  take(k) { const L = this.pool[k] ||= []; this.n[k] ||= 0; const i = this.n[k]++; return L[i] ||= this.mesh(k); }
  /** ของในมือขวา: แกน y ของของ = ทิศตั้งฉากกับแขน ออกทางหัวแม่มือ */
  hold(f, k = f.weapon) { const b = f.a.body, i = B.handR, p = f.a.pt('fistR'); if (!p || !SHAPE[k]) return; const v = [0, 0, 0], u = [0, 0, 0], tilt = k === 'bag' ? [0, -1, 0] : [0, -.42, .91]; rot(v, 0, b.w, i * 4, ...tilt); rot(u, 0, b.w, i * 4, 1, 0, 0); const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], m = this.take(k), s = f.a.sc, q = rot([0, 0, 0], 0, b.w, i * 4, 0, .025 * s, 0); m.matrixWorld.set(u[0] * s, v[0] * s, w[0] * s, p[0] + q[0], u[1] * s, v[1] * s, w[1] * s, p[1] + q[1], u[2] * s, v[2] * s, w[2] * s, p[2] + q[2], 0, 0, 0, 1); }
  /** ของตั้งพื้นถาวร: คืน mesh ให้ขยับเองได้ */
  stand(k, x, y, z, yaw = 0, s = 1) { const m = this.mesh(k); m.matrixWorld.makeRotationY(yaw).scale(new T.Vector3(s, s, s)).setPosition(x, y, z); this.fixed.push(m); return m; }
}
