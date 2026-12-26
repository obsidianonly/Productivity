// เครื่องมือปั้นของเมืองสงขลา: หลังคาไทยซ้อนชั้น เสา ลูกกรง บันได และรูปปั้นจากไฟล์ sculpt.bin
import { hex, cross } from '../../../game/js/buf.js';
import { Temples } from '../../../game/js/temples.js';
import { Frame } from '../marks-cm.js';

export const WHITE = hex(0xf4f1ea), GOLD = hex(0xe0a93e, 1), G = [251, 1, 251, 1], STONE = hex(0xd8d0c2), DARK = hex(0x3a3632);
const { max, min, hypot, ceil, round, cos, sin, abs, PI } = Math, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
let art = null;
export const sculpt = { load(f) { art = f; }, get art() { return art; } };

/** กรอบอ้างอิงที่ (x, y) หันหน้าไปทิศ deg (องศา ทวนเข็มจากตะวันออก) ฐานสูง z */
export function at(x, y, deg, z = 0) {
  const a = deg * PI / 180, F = Frame(x, y, -sin(a), cos(a)), P = F.P; F.z = z; F.o = (u, v) => { const q = P(u, v, 0); return [q[0], -q[2]]; }; if (!z) return F;
  F.P = (u, v, h) => P(u, v, h + z); F.box = (B, u, v, h, w, t, d, l, c, k = 2, f = 63) => { const q = P(u, v, 0); B.box(q[0], h + z, q[2], w, t, d, F.ux, -F.uy, l, c, k, f); };
  F.wall = (B, a, b, z0, z1, l, c, nb, fl = 1) => B.quad(F.P(a[0], a[1], z0), F.P(b[0], b[1], z0), F.P(b[0], b[1], z1), F.P(a[0], a[1], z1), [0, 0, nb, fl - .0005], l, c); return F;
}
export const inside = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };
/** พิกัดเมือง -> (u, v) ของกรอบ */
export const local = (F, x, y) => { const a = F.o(0, 0), dx = x - a[0], dy = y - a[1]; return [dx * F.ux + dy * F.uy, dx * F.uy - dy * F.ux]; };
/** สิ่งกีดขวาง: แนวผนังตามจุด (u, v) ของกรอบ F และกล่องสี่เหลี่ยม */
export const line = (F, pts, h, r = .08, shut = false) => (shut ? [...pts, pts[0]] : pts).slice(1).map((b, i) => [...F.o(...pts[i]), ...F.o(...b), r, h]);
export const slab = (F, u0, v0, u1, v1, h) => line(F, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], h, .06, true);

export class Kit {
  constructor(S) { this.S = S; this.L = S.L; this.T = Object.create(Temples.prototype); this.T.L = S.L; this.T.p = S; this.P = S.L('plain'); }
  /** กรอบอ้างอิง: u ตามแนวหน้า, v ออกด้านหน้า; deg = ทิศ (องศา ทวนเข็มจากตะวันออก) ที่ด้านหน้าหันไป */
  at(x, y, deg, z = 0) { return at(x, y, deg, z); }
  /** กรอบย่อย: จุดเริ่ม (u, v) หมุน q ครั้งละ 90 องศา */
  sub(F, u, v, q = 0, z = 0) { const p = F.P(u, v, 0), d = q * PI / 2, c = round(cos(d)), s = round(sin(d)), ux = F.ux * c + F.uy * s, uy = F.uy * c - F.ux * s, a = Math.atan2(-ux, uy) * 180 / PI; return this.at(p[0], -p[2], a, (F.z || 0) + z); }
  /** สี่เหลี่ยมที่หันออกตามทิศ h เสมอ */
  face(B, a, b, c, d, uv, l, col, h) { let n = cross(a, b, d); if (!(n[0] * n[0] + n[1] * n[1] + n[2] * n[2] > .5)) n = cross(a, b, c); if (n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0) B.quad(b, a, d, c, [uv[2], uv[1], uv[0], uv[3]], l, col, 0, [-n[0], -n[1], -n[2]]); else B.quad(a, b, c, d, uv, l, col, 0, n); }
  /** ผนังตรงจาก a ไป b (u, v) แบ่งช่องกว้าง bay เมตร ใช้ลายเดียว */
  wall(B, F, a, b, z0, z1, l, c, bay = 4, fl = 1) { F.wall(B, a, b, z0, z1, l, c, max(1, round(hypot(b[0] - a[0], b[1] - a[1]) / bay)), fl); }
  /** ผนังล้อมสี่เหลี่ยม (u0..u1, v0..v1) */
  room(B, F, u0, v0, u1, v1, z0, z1, l, c, bay = 4, fl = 1) { const q = [[u0, v1], [u0, v0], [u1, v0], [u1, v1]]; for (let i = 0; i < 4; i++) this.wall(B, F, q[(i + 1) % 4], q[i], z0, z1, l, c, bay, fl); }
  /** เสากลม/แปดเหลี่ยม มีฐานและหัวเสา */
  column(B, F, u, v, z, h, r, c = WHITE, n = 12, l = this.P) { const q = F.P(u, v, z); this.S.lathe(B, q[0], q[1], q[2], [[r * 1.35, 0], [r * 1.35, .22], [r * 1.05, .34], [r * .92, h - .50], [r * 1.2, h - .38], [r * 1.3, h - .20], [r * 1.3, h]], n, l, c); }
  turnup(B, F, u, v, z, pts, n, l, c, rot = 0, sm = true) { const q = F.P(u, v, z); this.S.lathe(B, q[0], q[1], q[2], pts, n, l, c, rot, 2, sm); }
  /** ลูกกรงปูนตามแนว pts (u, v) */
  rail(B, F, pts, z, h = .9, c = WHITE, step = .42, ball = 0) { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = pts[i], [p, q] = pts[i + 1], d = hypot(p - a, q - b); if (d < .3) continue; const Q = this.sub(F, a, b), ang = Math.atan2(q - b, p - a), R = this.turn(F, a, b, ang), n = max(1, round(d / step)); void Q;
    R.box(B, d / 2, 0, z, d, .16, .22, this.P, c, 2, 63); R.box(B, d / 2, 0, z + h - .14, d, .14, .24, this.P, c, 2, 63); for (let k = 1; k < n; k++) R.box(B, d * k / n, 0, z + .16, .12, h - .30, .12, this.P, c, 2, 15); for (const e of [0, d]) { R.box(B, e, 0, z, .34, h + .18, .34, this.P, c, 2, 63); if (ball) this.turnup(B, R, e, 0, z + h + .18, ORB(ball), 10, this.P, c); } } }
  /** กรอบที่ (u, v) ของ F หมุน ang เรเดียนในระนาบ (u, v) */
  turn(F, u, v, ang) { const p = F.P(u, v, 0), c = cos(ang), s = sin(ang), ux = F.ux * c + F.uy * s, uy = F.uy * c - F.ux * s; return this.at(p[0], -p[2], Math.atan2(-ux, uy) * 180 / PI, F.z || 0); }
  /** บันได: ชั้นบนสุดชิด v0 ลงไปทาง +v */
  steps(B, F, u, v0, w, z, n, run = .34, l = this.L('f_stone'), c = STONE) { for (let i = 0; i < n; i++) F.box(B, u, v0 + run * (i + .5), 0, w, z * (n - i) / (n + 1), run, l, c, 2, 31); }
  tube(B, pts, rad, n, l, c) { this.T.tube(B, pts, Array.isArray(rad) ? rad : pts.map(() => rad), n, l, c); }
  blade(B, F, u, v, z, eu, ev, pts, th, l, c) { const o = F.P(u, v, z), q = F.P(u + eu, v + ev, z), d = hypot(q[0] - o[0], q[2] - o[2]); this.T.blade(B, o, [(q[0] - o[0]) / d, 0, (q[2] - o[2]) / d], pts, th, l, c); }

  /** หลังคาไทยหน้าจั่ว สันตามแกน u ของกรอบ F: ซ้อน tiers ตับ (ตับนอกต่ำกว่า) ปั้นลมขาว ช่อฟ้า หางหงส์
      o = { len, half, z (ระดับชายคา), tan, over, tiers, step, drop, col, layer, trim, orn, gable(B, F, u, dir, half, z, rise) } */
  thai(B, F, o) {
    const { len, half, z, tan = .95, over = 1.1, tiers = 1, step = 1.6, drop = .72, layer = this.L('r_tile'), col = hex(0x8a5a3c), trim = WHITE, orn = GOLD, ol = this.P } = o, P = this.P, ends = o.ends || [1, -1];
    for (let k = tiers; k >= 0; k--) {
      const dz = -k * drop, zt = z + tan * half + dz, inn = k ? len / 2 - tiers * step + (k - 1) * step - .3 : 0, out = len / 2 - (tiers - k) * step, hw = half + over, zb = z - tan * over * .55 + dz, bm = hw * .46, zm = zt - (zt - zb) * .56;
      for (const e of k ? ends : [0]) {
        const a0 = e ? min(e * inn, e * out) : ends.includes(-1) ? -out : -len / 2, a1 = e ? max(e * inn, e * out) : ends.includes(1) ? out : len / 2, w = (a1 - a0) / 2;
        for (const s of [1, -1]) for (const [b0, z0, b1, z1] of [[0, zt, bm, zm], [bm, zm, hw, zb]]) {
          const A = F.P(a0, s * b1, z1), D = F.P(a1, s * b1, z1), E = F.P(a1, s * b0, z0), H = F.P(a0, s * b0, z0), h = sub(F.P(0, s, 1), F.P(0, 0, 0)), q = hypot(b1 - b0, z1 - z0) / 2, dn = p => [p[0], p[1] - .16, p[2]];
          this.face(B, A, D, E, H, [0, 0, w, q], layer, col, h); this.face(B, dn(A), dn(D), dn(E), dn(H), [0, 0, w, q], P, hex(0xe2dccf), [-h[0], -h[1], -h[2]]);
          if (b1 === hw) this.face(B, dn(A), dn(D), D, A, [0, 0, w, .1], P, trim, sub(F.P(0, s, 0), F.P(0, 0, 0)));
        }
        F.box(B, (a0 + a1) / 2, 0, zt - .10, a1 - a0, .30, .34, P, trim, 2, 31);
      }
      for (const e of ends) {                                        // ปั้นลม หน้าบัน ช่อฟ้า
        const a = e * out, out1 = [[0, zt + .16], [bm, zm + .16], [hw, zb + .14]], hx = sub(F.P(e, 0, 0), F.P(0, 0, 0)), W = .44;
        for (const s of [1, -1]) for (let i = 0; i < 2; i++) { const [b0, z0] = out1[i], [b1, z1] = out1[i + 1], t = .13; for (const f of [1, -1]) { const u = a + e * f * t / 2; this.face(B, F.P(u, s * b0, z0 - W), F.P(u, s * b1, z1 - W), F.P(u, s * b1, z1), F.P(u, s * b0, z0), [0, 0, 1, .2], P, trim, [hx[0] * f, 0, hx[2] * f]); } this.face(B, F.P(a - t / 2, s * b0, z0), F.P(a + t / 2, s * b0, z0), F.P(a + t / 2, s * b1, z1), F.P(a - t / 2, s * b1, z1), [0, 0, .1, 1], P, trim, [0, 1, 0]); this.face(B, F.P(a - t / 2, s * b0, z0 - W), F.P(a + t / 2, s * b0, z0 - W), F.P(a + t / 2, s * b1, z1 - W), F.P(a - t / 2, s * b1, z1 - W), [0, 0, .1, 1], P, trim, [0, -1, 0]); }
        const g = a - e * .62, gz = z + dz - .3, gl = o.gl || P, gc = o.gc || WHITE; if (o.fill === 0) continue; this.face(B, F.P(g, -hw + .5, gz), F.P(g, hw - .5, gz), F.P(g, bm, zm - .2), F.P(g, -bm, zm - .2), [0, 0, half / 2, (zm - gz) / 3], gl, gc, hx); this.face(B, F.P(g, -bm, zm - .2), F.P(g, bm, zm - .2), F.P(g, .02, zt - .12), F.P(g, -.02, zt - .12), [0, 0, half / 2, (zt - zm) / 3], gl, gc, hx); { const r = g - e * .05, bk = [-hx[0], 0, -hx[2]], ic = hex(0xe2dccf); this.face(B, F.P(r, -hw + .5, gz), F.P(r, hw - .5, gz), F.P(r, bm, zm - .2), F.P(r, -bm, zm - .2), [0, 0, 2, 1], P, ic, bk); this.face(B, F.P(r, -bm, zm - .2), F.P(r, bm, zm - .2), F.P(r, .02, zt - .12), F.P(r, -.02, zt - .12), [0, 0, 2, 1], P, ic, bk); }   // ด้านหลังหน้าบัน มองจากในศาลาไม่โปร่ง
        if (orn) { const m = .72 + half * .045; this.blade(B, F, a, 0, zt + .1, e, 0, CHOFA.map(p => p.map(v => v * m)), .13, ol, orn); for (const s of [1, -1]) this.blade(B, F, a, s * hw, zb + .05, 0, s, HANG.map(p => p.map(v => v * m)), .12, ol, orn); }
        if (o.gable && k === tiers) o.gable(B, F, a - e * .55, e, half, z + dz, zt);
      }
    }
  }
  /** วางรูปปั้น: name จาก sculpt.bin, z = ระดับฐาน, deg = ทิศที่หน้าหันไป */
  place(B, name, x, y, z, deg, k = 1, tint = 1, bias = 0) {
    const m = art?.models[name]; if (!m) return; const p = art.a[name + '.p'], n = art.a[name + '.n'], c = art.a[name + '.c'], t = art.a[name + '.t'], s = m.s * k, a = deg * PI / 180, fx = cos(a), fy = sin(a), rx = sin(a), ry = -cos(a), i0 = B.n, uv = art.a[name + '.u'], q = art.a[name + '.l'], lay = m.lay?.map(v => this.L(v)); B.need(m.n, t.length);
    for (let i = 0; i < m.n; i++) { const u = p[i * 3] * s, v = p[i * 3 + 1] * s, nu = n[i * 3] / 127, nv = n[i * 3 + 1] / 127; B.v(x + rx * u + fx * v, z + p[i * 3 + 2] * s, -(y + ry * u + fy * v), rx * nu + fx * nv, n[i * 3 + 2] / 127, -(ry * nu + fy * nv), uv ? uv[i * 2] * m.k : .5, uv ? uv[i * 2 + 1] * m.k : .5, lay ? lay[q[i]] : this.P, [min(255, c[i * 3] * tint), min(255, c[i * 3 + 1] * tint), min(255, c[i * 3 + 2] * tint), 0], bias); }
    for (let i = 0; i < t.length; i += 3) B.tri(i0 + t[i], i0 + t[i + 1], i0 + t[i + 2]);
  }
  /** ธงชาติบนเสา: เสาที่ (u, v) ธงโบกไปทาง +u */
  flag(B, F, u, v, z, h, w = 1.35, pole = .035) { this.turnup(B, F, u, v, z, [[pole, 0], [pole * .7, h]], 6, this.P, hex(0xe8e6e0)); const H = w * 2 / 3, C = [[0, 1, 0xb5202c], [1, 1, 0xf4f1ea], [2, 2, 0x2a2f66], [4, 1, 0xf4f1ea], [5, 1, 0xb5202c]], n = 4; for (let i = 0; i < n; i++) { const g = k => [k * w / n, sin(k * 1.9 + u * 3) * .09 * k / n * 2]; const [a, p] = g(i), [b, q] = g(i + 1); for (const [k, t, c] of C) { const z0 = z + h - .08 - H + k * H / 6, z1 = z0 + t * H / 6, A = F.P(u + a, v + p, z0), D = F.P(u + b, v + q, z0), E = F.P(u + b, v + q, z1), G = F.P(u + a, v + p, z1); B.quad(A, D, E, G, [0, 0, .1, .1], this.P, hex(c)); B.quad(D, A, G, E, [0, 0, .1, .1], this.P, hex(c)); } } }
  /** พุ่มไม้ตัดแต่ง: กลม กรวย หรือแนวรั้ว */
  bush(B, F, u, v, z, r, h, c = 0x5f8a3a, cone = false) { const g = this.L('f_grass'), k = hex(c, (u * 7 + v * 13) & 63); this.turnup(B, F, u, v, z, cone ? [[.10, 0], [.09, .5], [r, .55], [r * .86, h * .45], [r * .42, h * .82], [0, h]] : [[r * .5, 0], [r * .95, h * .25], [r, h * .55], [r * .7, h * .88], [0, h]], 9, g, k); }
  /** ไม้ดอก (เฟื่องฟ้า ยี่โถ): พุ่มเขียวมีช่อดอกเกาะเต็ม */
  bloom(B, F, u, v, z, r, h, c) { this.bush(B, F, u, v, z, r * .92, h * .9, 0x5b7f3a); const s = (u * 12.9 + v * 7.1) % 97; for (let i = 0; i < 26; i++) { const a = i * 3.5803 + s, e = .12 + .86 * ((i * .7549 + s * .1) % 1), q = r * (.55 + .50 * cos((e - .45) * 2.2)), t = r * (.20 + .13 * ((i * .37) % 1)), k = .80 + .32 * ((i * .73) % 1); this.turnup(B, F, u + cos(a) * q * .9, v + sin(a) * q * .9, z + h * e - t, [[0, 0], [t * .9, t * .6], [t * .8, t * 1.3], [0, t * 1.9]], 6, this.P, hex(c).map((x, j) => j < 3 ? min(255, x * k) : x)); } }
  hedge(B, F, u0, v0, u1, v1, z, h = .7, w = .8, c = 0x4f7a34) { const q = this.turn(F, u0, v0, Math.atan2(v1 - v0, u1 - u0)), d = hypot(u1 - u0, v1 - v0); q.box(B, d / 2, 0, z - (F.z ? 0 : 0), d, h, w, this.L('f_grass'), hex(c), 1.4, 31); }
  /** โคมสนาม: เสาดำ ลูกโคมขาว */
  globe(B, F, u, v, z, h = 2.4, r = .19) { this.turnup(B, F, u, v, z, [[.10, 0], [.05, .3], [.045, h]], 6, this.P, hex(0x23262a)); this.turnup(B, F, u, v, z + h, ORB(r), 10, this.P, hex(0xfbf8ee)); }
  /** ตัวหนังสือบนป้าย (ใช้ระบบป้ายเดียวกับป้ายสถานที่) */
  sign(B, S, F, text, cat, v, w, z, off = .06) { const q = F.P(0, v, 0); this.S.name(B, S, text, cat, q[0], -q[2], F.ux, F.uy, w, z + (F.z || 0), off); }
}
export const CHOFA = [[-.12, 0], [.12, -.06], [.20, .30], [.12, .62], [.18, .95], [.42, 1.42], [.10, 1.12], [-.03, .78], [-.02, .46], [-.14, .24]];
export const HANG = [[-.10, -.08], [.34, -.06], [.72, .22], [.80, .74], [.62, .46], [.36, .26], [.02, .22]];
export const ORB = r => Array.from({ length: 7 }, (_, i) => { const a = -PI / 2 + i / 6 * PI; return [max(0, cos(a)) * r, (sin(a) + 1) * r]; });
void abs; void ceil;
