// ตัวการ์ตูน (แมว ช้าง) หัวโตขาสั้น: แปลงท่าของคนให้เข้ากับสัดส่วน และหาง หู งวง ริบบิ้นแกว่งตามแรง
import { mul, rel, rot, unrot, turn, exp, Body } from './pose.js';

const { sin, cos, min, max, hypot, abs, sqrt, acos } = Math, Q = new Float64Array(16), V = [0, 0, 0], R0 = new Float64Array(4), clamp = (v, a, b) => max(a, min(b, v)), step = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** สายโซ่ของกระดูกที่แกว่งได้ แขวนกับกระดูกหลักหนึ่งชิ้น คงทรงเดิมด้วยสปริง */
class Chain {
  constructor(rig, c) {
    this.c = c; const J = rig.J, n = this.n = c.b.length, q = i => i < n ? [J[c.b[i] * 3], J[c.b[i] * 3 + 1], J[c.b[i] * 3 + 2]] : c.tip, a = q(0), p = c.p * 3; this.base = [a[0] - J[p], a[1] - J[p + 1], a[2] - J[p + 2]];
    this.v = Array.from({ length: n }, (_, i) => { const x = q(i), y = q(i + 1); return [y[0] - x[0], y[1] - x[1], y[2] - x[2]]; }); this.L = this.v.map(v => hypot(...v)); this.x = new Float64Array(n * 3).fill(NaN); this.s = new Float64Array(n * 3); this.w = new Float64Array(n * 4); this.at = [NaN, 0, 0]; this.go = [0, 0, 0]; this.t = Math.random() * 9;
  }
  /** กรอบโลกของรูปต้นแบบที่เกาะกับกระดูกแม่ -> R0, จุดโคน -> V */
  root(b) { const p = this.c.p, B = b.rig.Bq, k = b.k; Q[0] = -B[p * 4]; Q[1] = -B[p * 4 + 1]; Q[2] = -B[p * 4 + 2]; Q[3] = B[p * 4 + 3]; mul(R0, 0, b.w, p * 4, Q, 0); rot(V, 0, R0, 0, this.base[0] * k, this.base[1] * k, this.base[2] * k); V[0] += b.p[p * 3]; V[1] += b.p[p * 3 + 1]; V[2] += b.p[p * 3 + 2]; }
  /** เดินเวลา; sway = แกว่งเล่นตอนยืน, keep(x,y,z,r) = ดันออกจากสิ่งกีดขวาง */
  step(b, dt, sway = 1, keep = null) {
    const { c, n, x, s, w } = this, k = b.k; this.root(b); let ax = V[0], ay = V[1], az = V[2]; const far = !(abs(ax - this.at[0]) + abs(ay - this.at[1]) + abs(az - this.at[2]) < 1.2), h = min(dt, 1 / 30); this.t += h;
    for (let i = 0; i < 3; i++) this.go[i] = far || h <= 0 ? 0 : max(-9, min(9, (V[i] - this.at[i]) / h)); this.at[0] = ax; this.at[1] = ay; this.at[2] = az; let P = R0, o = 0; const e = Math.exp(-c.d * h), ride = c.lag ? .72 : .5;
    for (let i = 0; i < n; i++) {
      let [vx, vy, vz] = this.v[i]; if (this.bend) { const [b0, b1, b2] = this.bend, a = i ? b1 / (n - 1) : b0, ca = Math.cos(a), sa = sin(a), y = (i ? .6 / (n - 1) : .4) * b2, cy = Math.cos(y), sy = sin(y); [vy, vz] = [vy * ca - vz * sa, vz * ca + vy * sa]; [vx, vz] = [vx * cy + vz * sy, vz * cy - vx * sy]; } if (c.lag && sway) { const a = sway * .13 * sin(this.t * 1.9 - i * .7), ca = Math.cos(a), sa = sin(a); [vx, vz] = [vx * ca + vz * sa, vz * ca - vx * sa]; }
      rot(V, 0, P, o, vx * k, vy * k, vz * k); const L = this.L[i] * k, j = i * 3, tx = V[0], ty = V[1], tz = V[2]; if (far || !(x[j] === x[j])) { x[j] = ax + tx; x[j + 1] = ay + ty; x[j + 2] = az + tz; s[j] = this.go[0]; s[j + 1] = this.go[1]; s[j + 2] = this.go[2]; }
      let X = x[j], Y = x[j + 1], Z = x[j + 2]; const G = this.go; s[j] = G[0] * ride + (s[j] - G[0] * ride) * e + c.k * (ax + tx - X) * h; s[j + 1] = G[1] * ride + (s[j + 1] - G[1] * ride) * e + (c.k * (ay + ty - Y) - c.g * 3) * h; s[j + 2] = G[2] * ride + (s[j + 2] - G[2] * ride) * e + c.k * (az + tz - Z) * h; const X0 = X, Y0 = Y, Z0 = Z; X += s[j] * h; Y += s[j + 1] * h; Z += s[j + 2] * h;
      if (c.lag && !c.p && !c.free) { const H = b.w; unrot(Q, 12, H, 0, X - b.p[0], Y - b.p[1], Z - b.p[2]); const lim = -(.15 + i * .05) * k; if (Q[14] > lim) { const u = lim - Q[14]; rot(Q, 12, H, 0, 0, 0, u); X += Q[12]; Y += Q[13]; Z += Q[14]; } }
      if (keep && c.r) { const r = keep(X, Y, Z, c.r * k); if (r) { X = r[0]; Y = r[1]; Z = r[2]; } }
      let dx = X - ax, dy = Y - ay, dz = Z - az, m = 1 / (hypot(dx, dy, dz) || 1e-4); dx *= m; dy *= m; dz *= m; const q = 1 / L, d = (dx * tx + dy * ty + dz * tz) * q, lim = c.free || (c.lag ? .86 : .62); if (d < lim) { const ex = dx - tx * q * d, ey = dy - ty * q * d, ez = dz - tz * q * d, n = hypot(ex, ey, ez) || 1, u = sqrt(1 - lim * lim) / n; dx = tx * q * lim + ex * u; dy = ty * q * lim + ey * u; dz = tz * q * lim + ez * u; m = 1 / hypot(dx, dy, dz); dx *= m; dy *= m; dz *= m; }
      X = ax + dx * L; Y = ay + dy * L; Z = az + dz * L; if (h > 0) { s[j] = max(-12, min(12, (X - X0) / h)); s[j + 1] = max(-12, min(12, (Y - Y0) / h)); s[j + 2] = max(-12, min(12, (Z - Z0) / h)); } x[j] = X; x[j + 1] = Y; x[j + 2] = Z;
      turn(Q, 4, tx * q, ty * q, tz * q, dx, dy, dz); Q[8] = P[o]; Q[9] = P[o + 1]; Q[10] = P[o + 2]; Q[11] = P[o + 3]; mul(w, i * 4, Q, 4, Q, 8); P = w; o = i * 4; ax = X; ay = Y; az = Z;
    }
    this.live = true;
  }
  /** เขียนมุมและตำแหน่งลงกระดูกจริง (ยังไม่เคยเดินเวลา = ทรงเดิม) */
  write(b) {
    this.root(b); let ax = V[0], ay = V[1], az = V[2]; const k = b.k;
    for (let i = 0; i < this.n; i++) { const g = this.c.b[i], W = this.live ? this.w : R0, o = this.live ? i * 4 : 0; for (let j = 0; j < 4; j++) b.w[g * 4 + j] = W[o + j]; b.p[g * 3] = ax; b.p[g * 3 + 1] = ay; b.p[g * 3 + 2] = az; const v = this.v[i]; rot(V, 0, W, o, v[0] * k, v[1] * k, v[2] * k); ax += V[0]; ay += V[1]; az += V[2]; }
  }
}
export const chains = rig => (rig.toon || rig.ape).chains.map(c => new Chain(rig, c));

// ---------------------------------------------------------------- แปลงท่า
const HIPS = 0, SP1 = 1, SP2 = 2, CHEST = 3, NECK = 4, HEAD = 5, ARM = 7, THIGH = 14, PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];
/** ระยะข้อต่อของคนสูง 1.72 ที่ท่าทั้งคลังปั้นไว้ (22 ชิ้น เรียงแบบเดียวกับ BONES) */
const MAN = Float64Array.from([[0, .9414, -.0028], [0, .081, -.0303], [0, .1213, -.0001], [0, .1345, -.0202], [0, .2, .0582], [0, .093, .039], [.0216, .1291, .0696], [.1804, -.0279, -.0052], [0, -.2627, 0], [0, -.2567, 0], [-.0216, .1291, .0696], [-.1804, -.0279, -.0052], [0, -.2627, 0], [0, -.2567, 0], [.1028, -.0172, .0008], [0, -.4285, 0], [0, -.4294, 0], [0, -.0404, .1341], [-.1028, -.0172, .0008], [0, -.4285, 0], [0, -.4294, 0], [0, -.0404, .1341]].flat());
/** ผิวของคนที่อาจแตะพื้น: กระดูก จุด รัศมี */
const SKIN = [[16, 0, -.050, -.03, .021], [20, 0, -.050, -.03, .021], [17, 0, 0, 0, .030], [21, 0, 0, 0, .030], [17, 0, -.01, .045, .015], [21, 0, -.01, .045, .015], [0, 0, 0, -.01, .095], [2, 0, 0, .05, .10], [3, 0, .03, .06, .11], [5, 0, .055, .005, .10], [15, 0, 0, .005, .055], [19, 0, 0, .005, .055], [8, 0, 0, 0, .040], [12, 0, 0, 0, .040], [9, 0, -.08, 0, .040], [13, 0, -.08, 0, .040]];
/** ลำตัวของคู่ต่อสู้แบบลูกกลมต่อกัน ใช้กันหัวโตทะลุตัวเขา */
const FOE = [[5, 0, .055, .005, .105], [4, 0, .03, 0, .065], [3, 0, .06, .05, .13], [2, 0, .02, .055, .13], [1, 0, 0, .05, .125], [0, 0, 0, 0, .14], [8, 0, 0, 0, .045], [12, 0, 0, 0, .045], [9, 0, -.07, 0, .045], [13, 0, -.07, 0, .045], [15, 0, .10, 0, .07], [19, 0, .10, 0, .07], [15, 0, -.12, 0, .06], [19, 0, -.12, 0, .06], [15, 0, -.32, 0, .055], [19, 0, -.32, 0, .055], [16, 0, -.03, .05, .06], [20, 0, -.03, .05, .06]];
/** ผิวคนเป็นแท่งมน: กระดูก ช่วง y ในกรอบกระดูก ระยะ z รัศมี ใช้หาว่ามือแตะส่วนไหนของคู่ต่อสู้ */
const TOUCH = [[5, .02, .10, .005, .095], [4, -.02, .09, 0, .060], [3, -.05, .16, .05, .12], [2, -.05, .10, .055, .12], [1, -.08, .08, .045, .125], [0, -.10, .05, 0, .13], [7, -.263, 0, 0, .048], [11, -.263, 0, 0, .048], [8, -.257, 0, 0, .040], [12, -.257, 0, 0, .040], [9, -.12, 0, 0, .035], [13, -.12, 0, 0, .035], [14, -.43, -.05, 0, .075], [18, -.43, -.05, 0, .075], [15, -.43, 0, 0, .052], [19, -.43, 0, 0, .052], [16, -.06, -.02, .05, .045], [20, -.06, -.02, .05, .045]];
/** ขนาดคู่ต่อสู้ที่ใช้คำนวณท่าคู่ (เทียบคนสูง 1.72) */
const PS = 1.012;
const HC = [0, .055, .005], HR = [.078, .105, .10], P = [0, 0, 0], P2 = [0, 0, 0], P3 = [0, 0, 0], U = [0, 0, 0];

const SZ = b => b.k * b.rig.height / 1.72;
/** งวงและริบบิ้นไม่ทะลุคู่ต่อสู้: ดันจุด (x,y,z) รัศมี r ออกจากตัวคน b */
export const dodge = b => (x, y, z, r) => { let hit = null; for (let i = 0; i < 6; i++) { const [g, a, c, d, R] = FOE[i]; b.at(g, a, c, d, P3); const m = R * SZ(b) + r, dx = x - P3[0], dy = y - P3[1], dz = z - P3[2], l = hypot(dx, dy, dz); if (l >= m || l < 1e-4) continue; const k = m / l; x = P3[0] + dx * k; y = P3[1] + dy * k; z = P3[2] + dz * k; hit = [x, y, z]; } return hit; };

export class Fit {
  constructor(lib, rig) {
    const t = rig.toon, o = rig.o; Object.assign(this, { lib, rig, all: new Map(), far: new Map(), G: new Body({ o: MAN }), G2: new Body({ o: MAN }), G3: new Body({ o: MAN }), W: new Body(rig), k: rig.leg / lib.leg }); this.head = [t.head.c, t.head.r]; this.brim = t.brim; const [bx, bz] = t.body.r; this.trunk = [[0, .01, 0], [bx + .012, .25, bz + .012]]; this.hips = [[0, -.045, 0], [bx + .035, .20, bz + .025]]; this.rf = t.fist * .84; this.cf = t.fist * .80; this.re = t.limb.arm[1] * .92; this.rk = t.limb.leg[1] * .92; this.dx = o[THIGH * 3] - MAN[THIGH * 3] * this.k; this.hy = o[THIGH * 3 + 1]; this.anc = [0, 0, 0]; this.anb = [0, 0, 0]; this.quick = false;
  }
  /** จุดปะทะของท่าเดี่ยว: y,x,z = ปลายอาวุธ, s = ข้อต้น (ไหล่/สะโพก), L = ระยะจากข้อต้น, a = จุดยืนที่เดินหน้าไปแล้ว */
  reach(c) {
    let r = this.far.get(c.name); if (r) return r; const ev = c.main || { t: c.T * .4, b: 'fistR', h: 'head' }, { W, rig } = this, A = [0, 0, 0], q = rig.pts[ev.b] || rig.pts.fistR; this.sample(c, ev.t, 0, W.q, W.root); W.fk(); if (!c.loop) c.anchor(ev.t, 0, A); const p = W.at(...q, [0, 0, 0]), j = (q[0] < THIGH ? ARM + (q[0] >= ARM + 4 ? 4 : 0) : THIGH + (q[0] >= THIGH + 4 ? 4 : 0)) * 3, s = [W.p[j], W.p[j + 1], W.p[j + 2]]; r = { ev, t: ev.t, x: p[0], y: p[1], z: (A[1] + p[2]) / (rig.height / 1.72), s, a: A[1], L: hypot(p[0] - s[0], p[1] - s[1], p[2] - s[2]) }; this.far.set(c.name, r); return r;
  }
  /** คำนวณทุกท่าล่วงหน้าในเบื้องหลัง (raw = clips.bin ที่อ่านแล้ว, foe = ท่าคู่ที่อาจเป็นฝ่ายโดน) เครื่องที่ทำเบื้องหลังไม่ได้ให้ทำทีละท่าระหว่างเฟรมด้วย next */
  ahead(raw, foe) {
    if (this.todo) return; const L = Object.values(this.lib.c), rank = c => c.bodies > 1 ? 3 : /^(st\.(guard|stand)|step|walk|jog|run|sprint)/.test(c.name) ? 0 : c.main ? 1 : 2; this.todo = L.sort((a, b) => rank(a) - rank(b)).map(c => [c.name, 0]).concat(foe.map(n => [n, 1])); this.idle = false;
    const own = () => { this.idle = true; }; try { const w = new Worker(new URL('./toon-work.js', import.meta.url), { type: 'module' }); w.onmessage = e => { if (!e.data) { this.todo = []; w.terminate(); return; } const [k, o] = e.data; if (!this.all.has(k)) this.all.set(k, o); }; w.onerror = () => { w.terminate(); own(); }; w.postMessage({ clips: raw, rig: { ...this.rig }, list: this.todo }); } catch { own(); }
  }
  /** ทำต่อเองหนึ่งท่า */
  next() { let q; while ((q = this.todo.shift()) && this.all.has(q[0] + q[1])); if (q) this.get(this.lib.get(q[0]), q[1]); }
  get(c, b) { const k = c.name + b; let r = this.all.get(k); if (!r) this.all.set(k, r = this.build(c, b)); return r; }
  build(c, b) {
    const n = c.n, q = new Float32Array(n * 88), r = new Float32Array(n * 3), d = c.bodies > 1 ? new Float32Array(n * 2) : null, duo = c.bodies > 1, D = duo ? this.gap(c, b) : null, y = duo && !b ? c.ev.map(e => this.lib.pts[e.v] ? (this.mate(c, e.t, b), this.G2.at(...this.lib.pts[e.v], [0, 0, 0])[1]) : 0) : null; for (let i = 0; i < n; i++) { this.frame(c, i, b, D && D.subarray(i * 3, i * 3 + 3)); q.set(this.W.q, i * 88); for (let a = 0; a < 3; a++) r[i * 3 + a] = this.W.root[a] - (a === 1 ? 0 : this.anc[a ? 1 : 0] + (D ? D[i * 3 + a] : 0)); if (D) { d[i * 2] = D[i * 3]; d[i * 2 + 1] = D[i * 3 + 2]; } } return { n, q, r, y, d, d0: D ? -D[2] : 0 };
  }
  /** จุดยืน A ของท่าคู่ เลื่อนตามที่คำนวณไว้ (ขนาดจริง s) */
  shift(c, t, b, A, s) { const { n, d } = this.get(c, b); if (!d) return; const f = clamp(t * 60, 0, n - 1), i = min(Math.floor(f), max(0, n - 2)), g = f - i, j = min(i + 1, n - 1); A[0] += (d[i * 2] * (1 - g) + d[j * 2] * g) * s; A[1] += (d[i * 2 + 1] * (1 - g) + d[j * 2 + 1] * g) * s; }
  /** คู่ต่อสู้ในท่าคู่ ณ เวลา t: G3 = ตามที่ปั้นท่าไว้, G2 = ขนาดและระยะห่างจริงในเกม */
  mate(c, t, b) {
    const { G2, G3, anb: A } = this, o = 1 - b; c.sample(t, o, G3.q, G3.root); G3.fk(); c.anchor(t, o, A); G2.q.set(G3.q); G2.k = PS; G2.root[0] = A[0] + (G3.root[0] - A[0]) * PS; G2.root[1] = G3.root[1] * PS; G2.root[2] = A[1] + (G3.root[2] - A[1]) * PS + hypot(c.at[1][0], c.at[1][1]) * ((this.rig.height / 1.72 + PS) / 2 - 1) * (b ? -1 : 1); G2.fk();
  }
  /** ระยะจากจุด p ถึงผิวคู่ต่อสู้; จุดเดียวกันบนตัวจริง เผื่อความหนา r -> o */
  touch(p, r, o) {
    const { G2, G3 } = this; let best = 9; for (const [i, y0, y1, z, R] of TOUCH) { unrot(V, 0, G3.w, i * 4, p[0] - G3.p[i * 3], p[1] - G3.p[i * 3 + 1], p[2] - G3.p[i * 3 + 2]); const y = clamp(V[1], y0, y1), dx = V[0], dy = V[1] - y, dz = V[2] - z, m = hypot(dx, dy, dz) || 1e-4, d = m - R; if (d < best) { best = d; const g = (R + r + max(0, d - .045)) / m; G2.at(i, dx * g, y + dy * g, z + dz * g, o); } } return best;
  }
  /** ท่าคู่: เลื่อนตัวการ์ตูนทีละเฟรม ไม่ให้หัวโตทะลุคู่ต่อสู้ และให้แขนขาสั้นเอื้อมถึงจังหวะปะทะ (กระโดดเข้าใส่เมื่อเป้าอยู่สูง) */
  gap(c, b) {
    const { W, G, G2, rig, lib } = this, H = 20, n = Math.ceil(c.T * H) + 1, K = [], X = new Float64Array(n * 3), o = rig.o, len = i => hypot(o[i * 3], o[i * 3 + 1], o[i * 3 + 2]), ua = len(ARM + 1), fa = len(ARM + 2), th = len(THIGH + 1), sh = len(THIGH + 2), parts = [[HEAD, this.head], [CHEST, this.trunk], [HIPS, this.hips]], pos = i => [W.p[i * 3], W.p[i * 3 + 1], W.p[i * 3 + 2]]; this.quick = true;
    const far = b ? .55 : .42, off = new Set(); for (const e of b ? [] : c.ev) { if (!lib.pts[e.b] || !lib.pts[e.v] || e.k === 'grab') continue; this.mate(c, e.t, b); c.sample(e.t, b, G.q, G.root); G.fk(); G.at(...lib.pts[e.b], P2); this.G3.at(...lib.pts[e.v], P3); if (hypot(P2[0] - P3[0], P2[1] - P3[1], P2[2] - P3[2]) > .24) off.add(e); }
    for (let j = 0; j < n; j++) {
      const t = min(c.T, j / H), k = { p: [] }; this.frame(c, min(c.n - 1, Math.round(t * 60)), b, null); k.e = parts.map(([i, [p, r]]) => [W.w.slice(i * 4, i * 4 + 4), W.at(i, ...p, [0, 0, 0]), r]); k.f = FOE.map(([i, x, y, z, r]) => [G2.at(i, x, y, z, [0, 0, 0]), r * PS, i > 5 && i < 10 ? .4 : 1]);
      if (!b) for (let s = 0; s < 2; s++) { const T = [0, 0, 0], a = ARM + 4 * s; G.at(a + 2, 0, -.075, 0, P2); const w = 1 - step(.06, .13, this.touch(P2, this.rf * .9, T)); if (w > .05) k.p.push({ S: pos(a), T, lo: .16, hi: ua + fa * .97 + this.cf, w: w * .5 }); }
      for (const e of c.ev) {
        const m = /^(fist|palm|elb|fore|wri|knee|shin|shinU|inst|heel|sol|ank|ball|toe)([LR])$/.exec(e.b || ''); if (!m || !e.v || !lib.pts[e.v]) continue; const w = 1 - step(.03, .16, abs(t - e.t)); if (w <= .02) continue; if (off.has(e)) continue; const soft = e.k === 'parry' || e.k === 'block' || e.k === 'step' ? .5 : 1;
        if (b) { const T = G2.at(...lib.pts[e.b], [0, 0, 0]), q = rig.pts[e.v], i = q[0]; k.p.push({ at: W.at(...q, [0, 0, 0]), T, i: i === HEAD ? 0 : i === CHEST || i === SP2 ? 1 : i < 2 ? 2 : -1, w: w * soft }); continue; }
        const s = m[2] === 'R' ? 4 : 0, T = G2.at(...lib.pts[e.v], [0, 0, 0]), q = rig.pts[e.b], z = hypot(q[1], q[2], q[3]); if (m[1] === 'elb') k.p.push({ S: pos(ARM + s), T, lo: ua - .01, hi: ua + this.re * 1.1, w }); else if (/^(fist|palm|wri|fore)$/.test(m[1])) k.p.push({ S: pos(ARM + s), T, lo: .2, hi: ua + (m[1] === 'fore' ? z : fa * .97 + z), w: w * soft });
        else k.p.push({ S: pos(THIGH + s), T, lo: m[1] === 'knee' ? th - .02 : .26, hi: m[1] === 'knee' ? th + z : /^shin/.test(m[1]) ? th + z * .97 : (th + sh) * .975 + z * .5, w: w * soft });
      }
      K.push(k);
    }
    this.quick = false; const top = b ? .10 : .46;
    for (let it = 0; it < 22; it++) {
      for (let j = 0; j < n; j++) {
        const a = j * 3, k = K[j];
        for (const p of k.p) {
          if (p.at) { // เป็นฝ่ายโดน: ผิวตัวเลื่อนไปรับอาวุธ
            const [i, w] = [p.i, p.w * .5]; if (i < 0) { X[a] += (p.T[0] - p.at[0] - X[a]) * w * .5; X[a + 2] += (p.T[2] - p.at[2] - X[a + 2]) * w * .5; continue; } const [q, e, r] = k.e[i]; unrot(V, 0, q, 0, p.T[0] - e[0] - X[a], p.T[1] - e[1] - X[a + 1], p.T[2] - e[2] - X[a + 2]); const m = hypot(V[0] / r[0], V[1] / r[1], V[2] / r[2]) || 1, g = 1 - 1 / max(m, .3); rot(V, 0, q, 0, V[0] * g, V[1] * g, V[2] * g); X[a] += V[0] * w; X[a + 1] += V[1] * w * .3; X[a + 2] += V[2] * w; continue;
          }
          const x = p.T[0] - p.S[0] - X[a], y = p.T[1] - p.S[1] - X[a + 1], z = p.T[2] - p.S[2] - X[a + 2], l = hypot(x, y, z) || 1, f = l > p.hi ? l - p.hi : l < p.lo ? l - p.lo : 0; if (f) { const g = f / l * p.w * .6; X[a] += x * g; X[a + 1] += y * g; X[a + 2] += z * g; }
        }
        for (const [q, e, r] of k.e) for (const [f, R, w] of k.f) { unrot(V, 0, q, 0, f[0] - e[0] - X[a], f[1] - e[1] - X[a + 1], f[2] - e[2] - X[a + 2]); const g = R + .02, m = hypot(V[0] / (r[0] + g), V[1] / (r[1] + g), V[2] / (r[2] + g)); if (m >= 1) continue; const u = (1 / max(m, .2) - 1) * w * .7; rot(V, 0, q, 0, V[0] * u, V[1] * u, V[2] * u); X[a] -= V[0]; X[a + 1] += max(0, -V[1]) * .5; X[a + 2] -= V[2]; }
        X[a + 1] = clamp(X[a + 1], -.10, top); const l = hypot(X[a], X[a + 2]); if (l > far) { X[a] *= far / l; X[a + 2] *= far / l; }
      }
      if (it > 20) break; for (let x = 0; x < 3; x++) { let u = X[x]; for (let j = 0; j < n; j++) { const a = j * 3 + x, v = X[a]; X[a] = (u + 2 * v + (j < n - 1 ? X[a + 3] : v)) / 4 * .985; u = v; } }
    }
    const D = new Float64Array(c.n * 3); for (let i = 0; i < c.n; i++) { const f = i / 60 * H, j = min(n - 2, Math.floor(f)), g = f - j, w = c.st[b]?.[0] === 'clinch' || c.st[b]?.[0] === 'bent' ? 1 : step(0, .12, i / 60); for (let x = 0; x < 3; x++) { const v = q => X[clamp(q, 0, n - 1) * 3 + x], p0 = v(j - 1), p1 = v(j), p2 = v(j + 1), p3 = v(j + 2); D[i * 3 + x] = (p1 + .5 * g * (p2 - p0 + g * (2 * p0 - 5 * p1 + 4 * p2 - p3 + g * (3 * (p1 - p2) + p3 - p0)))) * w; } } return D;
  }
  /** อาวุธขาในท่าคู่: งอเข่าและหมุนขาให้จุดปะทะแตะเป้าบนตัวคู่ต่อสู้ */
  kick(c, t) {
    const { W, G2, rig, lib } = this; for (const e of c.ev) {
      const m = /^(knee|shin|shinU|inst|heel|sol|ank|ball|toe)([LR])$/.exec(e.b || ''); if (!m || !lib.pts[e.v]) continue; const u = 1 - step(.03, .15, abs(t - e.t)); if (u <= .01) continue; const a = THIGH + (m[2] === 'R' ? 4 : 0), k = a + 1, q = rig.pts[e.b], T = G2.at(...lib.pts[e.v], [0, 0, 0]), S = [W.p[a * 3], W.p[a * 3 + 1], W.p[a * 3 + 2]], p = W.at(...q, [0, 0, 0]), g = u * min(1, .5 / (hypot(T[0] - p[0], T[1] - p[1], T[2] - p[2]) || 1)); for (let x = 0; x < 3; x++) T[x] = p[x] + (T[x] - p[x]) * g;
      if (m[1] !== 'knee') { const N = [W.p[k * 3], W.p[k * 3 + 1], W.p[k * 3 + 2]], ux = S[0] - N[0], uy = S[1] - N[1], uz = S[2] - N[2], vx = p[0] - N[0], vy = p[1] - N[1], vz = p[2] - N[2], l1 = hypot(ux, uy, uz), l2 = hypot(vx, vy, vz), ang = r => acos(clamp((l1 * l1 + l2 * l2 - r * r) / (2 * l1 * l2), -.995, 1)), f = clamp(ang(hypot(T[0] - S[0], T[1] - S[1], T[2] - S[2])) - ang(hypot(p[0] - S[0], p[1] - S[1], p[2] - S[2])), -1.1, 1.1); let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = hypot(nx, ny, nz); if (l > 1e-5) this.bend(k, nx / l * f, ny / l * f, nz / l * f); W.at(...q, p); }
      aim2(W, a, null, S, p, 0, T);
    }
  }
  /** มุมข้อ 22 ชิ้น -> q, สะโพกเทียบจุดยืน -> r (หน่วยของตัวการ์ตูน) */
  sample(c, t, b, q, r) {
    const { n, q: A, r: R } = this.get(c, b), f = c.loop && n > 1 ? ((t / c.T) % 1 + 1) % 1 * (n - 1) : clamp(t * 60, 0, n - 1), i = min(Math.floor(f), max(0, n - 2)), g = n > 1 ? f - i : 0, a = i * 88, e = n > 1 ? a + 88 : a;
    for (let k = 0; k < 88; k += 4) { const x = a + k, y = e + k, v = A[x] * A[y] + A[x + 1] * A[y + 1] + A[x + 2] * A[y + 2] + A[x + 3] * A[y + 3] < 0 ? -g : g, u = 1 - g, q0 = A[x] * u + A[y] * v, q1 = A[x + 1] * u + A[y + 1] * v, q2 = A[x + 2] * u + A[y + 2] * v, q3 = A[x + 3] * u + A[y + 3] * v, m = 1 / sqrt(q0 * q0 + q1 * q1 + q2 * q2 + q3 * q3); q[k] = q0 * m; q[k + 1] = q1 * m; q[k + 2] = q2 * m; q[k + 3] = q3 * m; }
    const j = i * 3, l = n > 1 ? j + 3 : j; for (let k = 0; k < 3; k++) r[k] = R[j + k] * (1 - g) + R[l + k] * g; return r;
  }
  /** หมุนกระดูก i ในกรอบโลก (ลูกตามไปด้วย) */
  bend(i, x, y, z) { const W = this.W; exp(Q, 0, x, y, z); mul(Q, 4, Q, 0, W.w, i * 4); if (i) rel(W.q, i * 4, W.w, PAR[i] * 4, Q, 4); else W.q.set(Q.subarray(4, 8), 0); W.fk(); }
  /** ความเอียงของแกนตั้งของกระดูก i; ทิศแกนที่หมุนแล้วตั้งตรงขึ้น -> U */
  tilt(i) { rot(P, 0, this.W.w, i * 4, 0, 1, 0); const m = hypot(P[0], P[2]) || 1; U[0] = -P[2] / m; U[1] = 0; U[2] = P[0] / m; return acos(clamp(P[1], -1, 1)); }
  /** จุดต่ำสุดของวงรีที่ติดกระดูก i */
  low(i, [c, r]) { const w = this.W.w, o = i * 4, a = w[o], b = w[o + 1], d = w[o + 2], e = w[o + 3]; this.W.at(i, c[0], c[1], c[2], P); return P[1] - hypot(2 * (a * b + d * e) * r[0], (1 - 2 * (a * a + d * d)) * r[1], 2 * (b * d - a * e) * r[2]); }
  /** ดันจุด p (รัศมี r) ออกจากวงรี */
  out(p, r, i, [c, R]) { const W = this.W; W.at(i, c[0], c[1], c[2], P); const x = P[0], y = P[1], z = P[2]; unrot(V, 0, W.w, i * 4, p[0] - x, p[1] - y, p[2] - z); const m = hypot(V[0] / (R[0] + r), V[1] / (R[1] + r), V[2] / (R[2] + r)); if (m >= 1 || m < .02) return; rot(V, 0, W.w, i * 4, V[0] / m, V[1] / m, V[2] / m); p[0] = x + V[0]; p[1] = y + V[1]; p[2] = z + V[2]; }
  free(p, r) { this.out(p, r, CHEST, this.trunk); this.out(p, r, HIPS, this.hips); this.out(p, r, HEAD, this.head); if (p[1] < r) p[1] = r; }

  /** กลางต้นแขนต้องไม่จมหัว: ดันศอกออก */
  half(S, E) { const p = [(S[0] + E[0] * 2) / 3, (S[1] + E[1] * 2) / 3, (S[2] + E[2] * 2) / 3], x = p[0], y = p[1], z = p[2]; this.out(p, this.re * .8, HEAD, this.head); E[0] += (p[0] - x) * 1.4; E[1] += (p[1] - y) * 1.4; E[2] += (p[2] - z) * 1.4; }

  /** แปลงเฟรมที่ i ของท่า c คนที่ b; D = เลื่อนตัวเพิ่ม (ท่าคู่) -> this.W */
  frame(c, i, b, D) {
    const { G, W, k, anc: A, lib } = this, t = c.loop ? (c.n > 1 ? i / (c.n - 1) * c.T : 0) : i / 60; c.sample(t, b, G.q, G.root); G.fk(); if (c.loop) A[0] = A[1] = A[2] = 0; else c.anchor(t, b, A); W.q.set(G.q); W.root[0] = W.root[1] = W.root[2] = 0; W.fk();
    let clr = 9; for (const [j, x, y, z, r] of SKIN) clr = min(clr, G.at(j, x, y, z, P)[1] - r); clr = max(0, clr - .012); const up = step(.42, .68, G.p[1] - clr), Y = y => this.rig.sole + (y - clr - lib.sole) * k + clr;
    // หัวใหญ่หนัก: ลดการเอียงของลำตัวและหัว ให้น้ำหนักอยู่เหนือขาที่ยืน
    let a = this.tilt(CHEST), d = up * .40 * max(0, a - .28); if (d > .004) { const [x, , z] = U; for (const j of [SP1, SP2, CHEST]) this.bend(j, x * d / 3, 0, z * d / 3); } a = this.tilt(HEAD); d = .30 * max(0, a - .16); if (d > .004) { const [x, , z] = U; this.bend(NECK, x * d / 2, 0, z * d / 2); this.bend(HEAD, x * d / 2, 0, z * d / 2); }
    if (!c.loop && c.bodies < 2 && c.main && (c.name === 'upper' || /^(elb|knee)/.test(c.main.b))) { const w = -.17 * (1 - step(.02, .24, abs(t - c.main.t))); if (w < -.002) { this.bend(NECK, w, 0, 0); this.bend(HEAD, w, 0, 0); } }
    // สะโพก: ย่อเส้นทางตามความยาวขา
    G.at(HIPS, 0, MAN[THIGH * 3 + 1], MAN[THIGH * 3 + 2], P); rot(P2, 0, W.w, 0, 0, this.hy, 0); const O = W.root; O[0] = A[0] + (P[0] - A[0]) * k - P2[0]; O[1] = Y(P[1]) - P2[1]; O[2] = A[1] + (P[2] - A[1]) * k - P2[2]; if (D) { O[0] += D[0]; O[1] += D[1]; O[2] += D[2]; } W.fk(); let l = this.low(HIPS, this.seat || (this.seat = [[0, 0, 0], [this.hips[1][0] - .03, .11, this.hips[1][2] - .045]])); if (l < 0) { O[1] -= l; W.fk(); }
    // ขา: เท้าอยู่ที่เดิมตามสัดส่วน; ยืนกางกว่าคนเท่าที่สะโพกกว้างกว่า
    const bits = c.plant(t, b), legs = () => { for (let s = 0; s < 2; s++) { const g = s ? -1 : 1, h = (THIGH + 2 + 4 * s) * 3, on = bits >> s & 1 && up > .5 ? 1 : 0; rot(P2, 0, W.w, 0, g * this.dx, 0, 0); if (on) { P2[0] = P2[0] * .4 + g * this.dx * cos(A[2]) * .6; P2[2] = P2[2] * .4 - g * this.dx * sin(A[2]) * .6; } two(W, THIGH + 4 * s, A[0] + (G.p[h] - A[0]) * k + P2[0] + (D ? D[0] : 0), max(this.rig.sole * .82, Y(G.p[h + 1]) + (D ? max(0, D[1]) * .55 : 0)), A[1] + (G.p[h + 2] - A[1]) * k + P2[2] + (D ? D[2] : 0)); } }; legs();
    const kn = min(W.p[(THIGH + 1) * 3 + 1], W.p[(THIGH + 5) * 3 + 1]) - this.rk; if (kn < 0 && W.p[1] > .20) { O[1] -= kn; W.fk(); legs(); }
    // หัวกับอกต้องไม่จมพื้น: ยกช่วงบนขึ้นด้วยสันหลัง
    for (let j = 0; j < 4; j++) { const u = this.low(HEAD, this.head), v = this.low(CHEST, this.trunk0 || (this.trunk0 = [[0, .01, 0], [this.trunk[1][0] - .02, .14, this.trunk[1][2] - .02]])); if (u > -.004 && v > -.004) break; W.at(HEAD, ...this.head[0], P); const x = P[0] - W.p[3], z = P[2] - W.p[5], m = hypot(x, z); if (m < .12) { O[1] -= min(u, v); W.fk(); legs(); continue; } const e = clamp(max(-u / m, -v / m * 1.6), 0, .5), ax = -z / m * e, az = x / m * e; this.bend(SP1, ax * .34, 0, az * .34); this.bend(SP2, ax * .22, 0, az * .22); this.bend(CHEST, ax * .20, 0, az * .20); this.bend(NECK, ax * .24, 0, az * .24); }
    if (c.bodies > 1) { this.mate(c, t, b); if (!b && !this.quick) this.kick(c, t); } if (!this.quick) this.arms(c, t, b, clr);
  }
  /** แขน: มือที่อยู่ใกล้หัวคน ให้อยู่ใกล้ผิวหัวการ์ตูนตำแหน่งเดียวกัน และไม่ให้แขนจมหัว ลำตัว หรือพื้น */
  arms(c, t, b, clr) {
    const { G, W, G2, lib } = this, duo = c.bodies > 1, tp = [0, 0, 0], goal = [null, null], F = [[0, 0, 0], [0, 0, 0]], T = [[0, 0, 0], [0, 0, 0]], hit = [0, 0], el = [0, 0]; if (!b) for (const e of c.ev) { const m = /^(fist|palm|elb|fore)([LR])$/.exec(e.b || ''); if (m) { const s = m[2] === 'R' ? 1 : 0, w = 1 - step(.05, .20, abs(t - e.t)); hit[s] = max(hit[s], w); if (m[1] === 'elb') el[s] = max(el[s], w); if (duo && w > .01 && lib.pts[e.v] && (m[1] === 'elb' || m[1] === 'fore')) goal[s] = { k: m[1], w, T: G2.at(...lib.pts[e.v], [0, 0, 0]) }; } }
    for (let s = 0; s < 2; s++) {
      const h = ARM + 2 + 4 * s; W.at(h, 0, -this.cf, 0, F[s]); const p = T[s]; p[0] = F[s][0]; p[1] = F[s][1]; p[2] = F[s][2]; G.at(h, 0, -.075, 0, P2); G.at(HEAD, ...HC, P); const ground = 1 - step(.05, .14, P2[1] - clr - .045); unrot(V, 0, G.w, HEAD * 4, P2[0] - P[0], P2[1] - P[1], P2[2] - P[2]); const x = V[0] / HR[0], y = V[1] / HR[1], z = V[2] / HR[2], m = hypot(x, y, z) || 1, dist = (1 - 1 / m) * hypot(V[0], V[1], V[2]) - .045, w = (1 - step(.10, .32, dist)) * (1 - hit[s] * .85);
      if (w > 0) { const [hc, hr] = this.head, X = x / m * hr[0], Y = y / m * hr[1], Z = z / m * hr[2], g = 1 + (max(0, dist) + this.rf) / hypot(X, Y, Z); W.at(HEAD, hc[0] + X * g, hc[1] + Y * g, hc[2] + Z * g, P); for (let a = 0; a < 3; a++) p[a] += (P[a] - p[a]) * w; } if (ground > 0) p[1] += (this.rf * .8 - p[1]) * ground;
      if (duo) { const g = 1 - step(.065, .16, this.touch(P2, this.rf * .9, tp)); if (g > 0) for (let a = 0; a < 3; a++) p[a] += (tp[a] - p[a]) * g; }
    }
    // สองมือแตะกัน (พนมมือ กอดคอ กำด้ามเดียวกัน) ให้ยังแตะกัน
    G.at(ARM + 2, 0, -.075, 0, P2); G.at(ARM + 6, 0, -.075, 0, P3); const near = 1 - step(.10, .20, hypot(P2[0] - P3[0], P2[1] - P3[1], P2[2] - P3[2])); if (near > 0) { const [a, e] = T, dx = P2[0] - P3[0], dy = P2[1] - P3[1], dz = P2[2] - P3[2], m = this.rf * 1.02 / (hypot(dx, dy, dz) || 1); for (let j = 0; j < 3; j++) { const mid = (a[j] + e[j]) / 2, v = [dx, dy, dz][j] * m; a[j] += (mid + v - a[j]) * near; e[j] += (mid - v - e[j]) * near; } }
    for (let s = 0; s < 2; s++) {
      const a = ARM + 4 * s, f = a + 1, S = [W.p[a * 3], W.p[a * 3 + 1], W.p[a * 3 + 2]], E = [W.p[f * 3], W.p[f * 3 + 1], W.p[f * 3 + 2]], l1 = hypot(E[0] - S[0], E[1] - S[1], E[2] - S[2]), H = [...F[s]], l2 = hypot(H[0] - E[0], H[1] - E[1], H[2] - E[2]), M = [...T[s]], tie = (q, o, l) => { const x = q[0] - o[0], y = q[1] - o[1], z = q[2] - o[2], m = l / (hypot(x, y, z) || 1e-4); q[0] = o[0] + x * m; q[1] = o[1] + y * m; q[2] = o[2] + z * m; };
      const O = goal[s]; if (O) { const T0 = O.T, d = [S[0] - T0[0], S[1] - T0[1], S[2] - T0[2]], m = hypot(...d) || 1, x = O.k === 'elb' ? E : [(E[0] + H[0]) / 2, (E[1] + H[1]) / 2, (E[2] + H[2]) / 2]; for (let q = 0; q < 3; q++) { const v = (T0[q] + d[q] / m * this.re - x[q]) * O.w; E[q] += v; M[q] += v; } }
      for (let j = 0; j < 8; j++) { if (el[s] < .5) tie(E, M, l2); this.half(S, E); this.free(E, this.re); tie(E, S, l1); for (let q = 0; q < 3; q++) H[q] = M[q]; this.free(H, this.rf); tie(H, E, l2); if (j > 2) for (let q = 0; q < 3; q++) M[q] += (H[q] - M[q]) * .5; }
      aim2(W, a, [f, f + 1], S, W.p, f * 3, E); W.at(f + 1, 0, -this.cf, 0, P2); aim2(W, f, [f + 1], [W.p[f * 3], W.p[f * 3 + 1], W.p[f * 3 + 2]], P2, 0, H);
    }
  }
}
/** หมุนกระดูก a (และลูก) ให้จุด p[o..] ชี้ไปทาง T จากจุดหมุน S */
function aim2(W, a, kids, S, p, o, T) { const x = p[o] - S[0], y = p[o + 1] - S[1], z = p[o + 2] - S[2], l = hypot(x, y, z), X = T[0] - S[0], Y = T[1] - S[1], Z = T[2] - S[2], L = hypot(X, Y, Z); if (l < 1e-4 || L < 1e-4) return; turn(Q, 0, x / l, y / l, z / l, X / L, Y / L, Z / L); mul(Q, 4, Q, 0, W.w, a * 4); rel(W.q, a * 4, W.w, PAR[a] * 4, Q, 4); W.fk(); }
/** ขาสองท่อน: พาข้อเท้าไป (x,y,z) โดยคงทิศเข่าและมุมฝ่าเท้าเดิม */
function two(W, a, x, y, z) {
  const m = a + 1, c = a + 2, p = W.p, w = W.w, A = a * 3, M = m * 3, C = c * 3, foot = [w[c * 4], w[c * 4 + 1], w[c * 4 + 2], w[c * 4 + 3]]; let ux = p[M] - p[A], uy = p[M + 1] - p[A + 1], uz = p[M + 2] - p[A + 2], vx = p[C] - p[M], vy = p[C + 1] - p[M + 1], vz = p[C + 2] - p[M + 2]; const l1 = hypot(ux, uy, uz), l2 = hypot(vx, vy, vz), d0 = hypot(ux + vx, uy + vy, uz + vz), D = clamp(hypot(x - p[A], y - p[A + 1], z - p[A + 2]), abs(l1 - l2) + .02, (l1 + l2) * .998), ang = r => acos(clamp((l1 * l1 + l2 * l2 - r * r) / (2 * l1 * l2), -1, 1)), e = ang(D) - ang(d0);
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const n = hypot(nx, ny, nz); if (n < 1e-5) { rot(V, 0, w, a * 4, 1, 0, 0); nx = V[0]; ny = V[1]; nz = V[2]; } else { nx /= n; ny /= n; nz /= n; } exp(Q, 0, -nx * e, -ny * e, -nz * e); mul(Q, 4, Q, 0, w, m * 4); rel(W.q, m * 4, w, a * 4, Q, 4); W.fk(); aim2(W, a, null, [p[A], p[A + 1], p[A + 2]], p, C, [x, y, z]); Q[8] = foot[0]; Q[9] = foot[1]; Q[10] = foot[2]; Q[11] = foot[3]; rel(W.q, c * 4, W.w, m * 4, Q, 8); W.fk();
}
