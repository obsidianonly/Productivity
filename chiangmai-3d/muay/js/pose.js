// กระดูกและมุมหมุน: ควอเทอร์เนียน (x,y,z,w) เก็บเรียงในตารางเดียว, สูตรกระดูกช่วยตรงกับ scripts/muay/rig.py
import { chains } from './toon.js';
export const BONES = ['hips', 'spine1', 'spine2', 'chest', 'neck', 'head', 'claL', 'armL', 'foreL', 'handL', 'claR', 'armR', 'foreR', 'handR', 'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR'];
export const PARENT = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
export const NB = 22, NS = 58, B = Object.fromEntries(BONES.map((n, i) => [n, i]));
export const FLIP = [0, 1, 2, 3, 4, 5, 10, 11, 12, 13, 6, 7, 8, 9, 18, 19, 20, 21, 14, 15, 16, 17];
const HELP = 22, FING = 36, SPR = 46;                       // ช่วงของกระดูกช่วย นิ้ว และสปริง
export const SPRING = { clFL: 46, clOL: 47, clBL: 48, clFR: 49, clOR: 50, clBR: 51, tail1: 52, tail2: 53, tail3: 54, bandL: 55, bandR: 56 };

// ---------- ควอเทอร์เนียนบนตาราง (o = ช่องเริ่ม)
export function mul(r, o, a, i, b, j) {
  const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3];
  r[o] = aw * bx + ax * bw + ay * bz - az * by; r[o + 1] = aw * by - ax * bz + ay * bw + az * bx; r[o + 2] = aw * bz + ax * by - ay * bx + az * bw; r[o + 3] = aw * bw - ax * bx - ay * by - az * bz; return r;
}
/** a^-1 * b */
export function rel(r, o, a, i, b, j) {
  const ax = -a[i], ay = -a[i + 1], az = -a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3];
  r[o] = aw * bx + ax * bw + ay * bz - az * by; r[o + 1] = aw * by - ax * bz + ay * bw + az * bx; r[o + 2] = aw * bz + ax * by - ay * bx + az * bw; r[o + 3] = aw * bw - ax * bx - ay * by - az * bz; return r;
}
export function rot(r, o, q, i, x, y, z) {
  const a = q[i], b = q[i + 1], c = q[i + 2], w = q[i + 3], tx = 2 * (b * z - c * y), ty = 2 * (c * x - a * z), tz = 2 * (a * y - b * x);
  r[o] = x + w * tx + b * tz - c * ty; r[o + 1] = y + w * ty + c * tx - a * tz; r[o + 2] = z + w * tz + a * ty - b * tx; return r;
}
export const unrot = (r, o, q, i, x, y, z) => { T4[0] = -q[i]; T4[1] = -q[i + 1]; T4[2] = -q[i + 2]; T4[3] = q[i + 3]; return rot(r, o, T4, 0, x, y, z); };
const T4 = new Float64Array(4);
export function norm(q, o) { const k = 1 / Math.sqrt(q[o] * q[o] + q[o + 1] * q[o + 1] + q[o + 2] * q[o + 2] + q[o + 3] * q[o + 3]); q[o] *= k; q[o + 1] *= k; q[o + 2] *= k; q[o + 3] *= k; }
/** ผสมสองมุมตามทางสั้น (nlerp แก้ความเร็ว) */
export function mix(r, o, a, i, b, j, t) {
  let d = a[i] * b[j] + a[i + 1] * b[j + 1] + a[i + 2] * b[j + 2] + a[i + 3] * b[j + 3], s = 1; if (d < 0) { d = -d; s = -1; }
  let u = 1 - t, v = t; if (d < .9995) { const h = Math.acos(d), k = 1 / Math.sin(h); u = Math.sin(u * h) * k; v = Math.sin(v * h) * k; } v *= s;
  r[o] = a[i] * u + b[j] * v; r[o + 1] = a[i + 1] * u + b[j + 1] * v; r[o + 2] = a[i + 2] * u + b[j + 2] * v; r[o + 3] = a[i + 3] * u + b[j + 3] * v; norm(r, o); return r;
}
export function exp(r, o, x, y, z) { const a = Math.hypot(x, y, z), k = a > 1e-7 ? Math.sin(a / 2) / a : .5; r[o] = x * k; r[o + 1] = y * k; r[o + 2] = z * k; r[o + 3] = Math.cos(a / 2); return r; }
export function log(r, o, q, i) { const s = q[i + 3] < 0 ? -1 : 1, n = Math.hypot(q[i], q[i + 1], q[i + 2]), a = 2 * Math.atan2(n, q[i + 3] * s), k = n > 1e-7 ? s * a / n : 2 * s; r[o] = q[i] * k; r[o + 1] = q[i + 1] * k; r[o + 2] = q[i + 2] * k; return r; }
/** หมุนสั้นที่สุดจากทิศ a ไป b (เวกเตอร์หน่วย) */
export function turn(r, o, ax, ay, az, bx, by, bz) {
  let w = 1 + ax * bx + ay * by + az * bz; if (w < 1e-6) { const f = Math.abs(ax) > .9; r[o] = f ? -az : 0; r[o + 1] = f ? 0 : az; r[o + 2] = f ? ax : -ay; r[o + 3] = 0; }
  else { r[o] = ay * bz - az * by; r[o + 1] = az * bx - ax * bz; r[o + 2] = ax * by - ay * bx; r[o + 3] = w; } norm(r, o); return r;
}
export const quat = (x = 0, y = 0, z = 0) => exp(new Float64Array(4), 0, x, y, z);

const unit = (x, y, z) => { const k = 1 / Math.hypot(x, y, z); return [x * k, y * k, z * k]; };
const REF = { arm: unit(.82, -.42, .38), thigh: unit(.12, -.86, .5) }, H = new Float64Array(64);
const CR = {}; for (const k in REF) for (const s of [1, -1]) { const d = REF[k]; CR[k + s] = turn(new Float64Array(4), 0, 0, -1, 0, d[0] * s, d[1], d[2]); }
/** แขนขา: แยกการบิดรอบแกน เหลือไว้ตามสัดส่วน keep; l = มุมเทียบข้อแม่ */
export function untwist(r, o, l, i, kind, s, keep) {
  const d = REF[kind]; rot(H, 0, l, i, 0, -1, 0); turn(H, 4, d[0] * s, d[1], d[2], H[0], H[1], H[2]); mul(H, 8, H, 4, CR[kind + s], 0);
  if (!keep) { r[o] = H[8]; r[o + 1] = H[9]; r[o + 2] = H[10]; r[o + 3] = H[11]; return; }
  rel(H, 12, H, 8, l, i); const y = Math.atan2(H[13], H[15]) * 2, a = (y > Math.PI ? y - 2 * Math.PI : y < -Math.PI ? y + 2 * Math.PI : y) * keep / 2; H[16] = 0; H[17] = Math.sin(a); H[18] = 0; H[19] = Math.cos(a); mul(r, o, H, 8, H, 16);
}

export class Rig {
  /** ข้อมูลโครงของตัวละครหนึ่งแบบ (จากไฟล์ cast-*.bin) */
  constructor(m) { Object.assign(this, { o: Float64Array.from(m.o), J: Float64Array.from(m.J), Bq: Float64Array.from(m.B), stand: m.stand, leg: m.leg, sole: m.sole, ball: m.ball, height: m.height, tip: m.tip, arm: m.arm, toon: m.toon || null, ape: m.ape || null, pts: m.pts || null }); const u = this.o; for (const [k, g] of [['L', 1], ['R', -1]]) { const a = unit(...m.tip['t1' + k]), b = unit(...m.tip['t2' + k]), d1 = unit(-g * .52, -.78, .30), d2 = unit(-g * .30, -.42, -.85), q = turn(new Float64Array(4), 0, ...a, ...d1), c = unrot([0, 0, 0], 0, q, 0, ...d2); this['th' + k] = [q, turn(new Float64Array(4), 0, ...b, ...c)]; } this.L = { thigh: Math.hypot(u[45], u[46], u[47]), shin: Math.hypot(u[48], u[49], u[50]), arm: Math.hypot(u[24], u[25], u[26]), fore: Math.hypot(u[27], u[28], u[29]) }; }
}

/** ท่าของตัวละครหนึ่งตัว: มุมเทียบข้อแม่ q, มุมโลก w, ตำแหน่งข้อโลก p */
export class Body {
  constructor(rig) { this.rig = rig; this.q = new Float64Array(NB * 4); this.w = new Float64Array(NS * 4); this.p = new Float64Array(NS * 3); this.root = [0, 0, 0]; this.spring = new Float64Array(12 * 4); for (let i = 0; i < NB; i++) this.q[i * 4 + 3] = 1; for (let i = 0; i < 12; i++) this.spring[i * 4 + 3] = 1; this.grip = [1, 1]; this.k = 1; this.jaw = 0; this.chains = rig.toon || rig.ape ? chains(rig) : null; }
  /** คำนวณมุมและตำแหน่งโลกจากมุมข้อต่อ; k = ขนาดตัว */
  fk() {
    const { q, w, p, rig: { o }, k } = this; for (let j = 0; j < 4; j++) w[j] = q[j]; p[0] = this.root[0]; p[1] = this.root[1]; p[2] = this.root[2];
    for (let i = 1; i < NB; i++) { const a = PARENT[i]; mul(w, i * 4, w, a * 4, q, i * 4); rot(p, i * 3, w, a * 4, o[i * 3] * k, o[i * 3 + 1] * k, o[i * 3 + 2] * k); p[i * 3] += p[a * 3]; p[i * 3 + 1] += p[a * 3 + 1]; p[i * 3 + 2] += p[a * 3 + 2]; }
  }
  /** จุดบนกระดูก b ที่ระยะ (x,y,z) ในกรอบของมัน */
  at(b, x, y, z, r = [0, 0, 0]) { const k = this.k; rot(r, 0, this.w, b * 4, x * k, y * k, z * k); r[0] += this.p[b * 3]; r[1] += this.p[b * 3 + 1]; r[2] += this.p[b * 3 + 2]; return r; }
  /** กระดูกช่วย นิ้ว สปริง */
  extra() {
    const { w, p, q, rig } = this, C = E;
    for (let s = 0; s < 2; s++) {
      const g = s ? -1 : 1, c = (6 + 4 * s) * 4, a = c + 4, f = c + 8, h = c + 12, t = (14 + 4 * s) * 4, n = t + 4, b = (HELP + 7 * s) * 4, cp = p => p;
      untwist(C, 0, q, a, 'arm', g, 0); mul(C, 4, w, c, C, 0); mix(w, b, w, c, C, 4, .5); untwist(C, 0, q, a, 'arm', g, .5); mul(w, b + 4, w, c, C, 0); mix(w, b + 8, w, a, w, f, .5);
      const y = q[h + 3] < 0 ? Math.atan2(-q[h + 1], -q[h + 3]) : Math.atan2(q[h + 1], q[h + 3]); C[8] = 0; C[9] = Math.sin(y * .5); C[10] = 0; C[11] = Math.cos(y * .5); mul(w, b + 12, w, f, C, 8);
      untwist(C, 0, q, t, 'thigh', g, 0); mul(C, 4, w, 0, C, 0); mix(w, b + 16, w, 0, C, 4, .5); untwist(C, 0, q, t, 'thigh', g, .5); mul(w, b + 20, w, 0, C, 0); mix(w, b + 24, w, t, w, n, .5);
      const at = (i, j) => { p[i * 3] = p[j * 3]; p[i * 3 + 1] = p[j * 3 + 1]; p[i * 3 + 2] = p[j * 3 + 2]; }, B0 = HELP + 7 * s, A = a / 4; at(B0, A); at(B0 + 1, A); at(B0 + 2, A + 1); at(B0 + 3, A + 1); at(B0 + 4, t / 4); at(B0 + 5, t / 4); at(B0 + 6, n / 4);
      if (rig.toon) { for (let k = 0; k < 3; k++) { const i = SPR + 3 * s + k; at(i, t / 4); mul(w, i * 4, this.spring, (3 * s + k) * 4, w, t); } continue; }
      // นิ้วมือ: 0 = แบผ่อนคลาย, 1 = กำหมัด, ลบ = เหยียดตรง
      const F = FING + 5 * s, H0 = h / 4, G = this.grip[s], u = G > 0 ? [.12 + 1.18 * G, .10 + 1.42 * G, .05 + .72 * G] : [.12 + .3 * G, .1 + .25 * G, .05]; let par = H0;
      for (let k = 0; k < 3; k++) { this.kid(F + k, par); exp(C, 0, 0, 0, -g * u[k]); mul(w, (F + k) * 4, w, par * 4, C, 0); par = F + k; }
      const v = Math.max(0, G), th = rig[s ? 'thR' : 'thL']; this.kid(F + 3, H0); mix(C, 0, ONE, 0, th[0], 0, v); mul(w, (F + 3) * 4, w, h, C, 0); this.kid(F + 4, F + 3); mix(C, 0, ONE, 0, th[1], 0, v); mul(w, (F + 4) * 4, w, (F + 3) * 4, C, 0); if (rig.ape) continue;
      for (let k = 0; k < 3; k++) { const i = SPR + 3 * s + k; at(i, t / 4); mul(w, i * 4, this.spring, (3 * s + k) * 4, w, t); }
      const i = SPR + 9 + s; this.kid(i, A); mul(w, i * 4, this.spring, (9 + s) * 4, w, a);
    }
    if (rig.toon) { for (const c of this.chains) c.write(this); return; }
    if (rig.ape) { for (const c of this.chains) c.write(this); const j = rig.ape.jaw; this.kid(j, B.head); exp(C, 0, this.jaw, 0, 0); mul(w, j * 4, w, B.head * 4, C, 0); for (let i = j + 1; i < NS; i++) { this.kid(i, B.head); for (let k = 0; k < 4; k++) w[i * 4 + k] = w[B.head * 4 + k]; } return; }     // ลิง: หางและขากรรไกรล่าง
    let par = B.head; for (let k = 0; k < 3; k++) { const i = SPR + 6 + k; this.kid(i, par); mul(w, i * 4, this.spring, (6 + k) * 4, w, B.head * 4); par = i; }
    this.kid(SPR + 11, B.head); for (let j = 0; j < 4; j++) w[(SPR + 11) * 4 + j] = w[B.head * 4 + j];
  }
  /** วางกระดูก i ตามกระดูกแม่ a โดยใช้ระยะจากท่าต้นแบบ */
  kid(i, a) { const { J, Bq } = this.rig, k = this.k; unrot(E, 20, Bq, a * 4, J[i * 3] - J[a * 3], J[i * 3 + 1] - J[a * 3 + 1], J[i * 3 + 2] - J[a * 3 + 2]); rot(this.p, i * 3, this.w, a * 4, E[20] * k, E[21] * k, E[22] * k); this.p[i * 3] += this.p[a * 3]; this.p[i * 3 + 1] += this.p[a * 3 + 1]; this.p[i * 3 + 2] += this.p[a * 3 + 2]; }
  /** เขียนเมทริกซ์ผิวลงตารางภาพ (3 ช่องต่อกระดูก) */
  write(out, o) {
    const { w, p, rig: { J, Bq }, k } = this;
    for (let i = 0; i < NS; i++, o += 12) {
      const a = i * 4, b = i * 3, bx = -Bq[a], by = -Bq[a + 1], bz = -Bq[a + 2], bw = Bq[a + 3], ax = w[a], ay = w[a + 1], az = w[a + 2], aw = w[a + 3];
      const x = aw * bx + ax * bw + ay * bz - az * by, y = aw * by - ax * bz + ay * bw + az * bx, z = aw * bz + ax * by - ay * bx + az * bw, v = aw * bw - ax * bx - ay * by - az * bz;
      const m0 = (1 - 2 * (y * y + z * z)) * k, m1 = 2 * (x * y - z * v) * k, m2 = 2 * (x * z + y * v) * k, m3 = 2 * (x * y + z * v) * k, m4 = (1 - 2 * (x * x + z * z)) * k, m5 = 2 * (y * z - x * v) * k, m6 = 2 * (x * z - y * v) * k, m7 = 2 * (y * z + x * v) * k, m8 = (1 - 2 * (x * x + y * y)) * k, X = J[b], Y = J[b + 1], Z = J[b + 2];
      out[o] = m0; out[o + 1] = m1; out[o + 2] = m2; out[o + 3] = p[b] - m0 * X - m1 * Y - m2 * Z; out[o + 4] = m3; out[o + 5] = m4; out[o + 6] = m5; out[o + 7] = p[b + 1] - m3 * X - m4 * Y - m5 * Z; out[o + 8] = m6; out[o + 9] = m7; out[o + 10] = m8; out[o + 11] = p[b + 2] - m6 * X - m7 * Y - m8 * Z;
    }
  }
}
const E = new Float64Array(24), ONE = new Float64Array([0, 0, 0, 1]);
