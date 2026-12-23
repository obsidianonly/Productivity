// วิหารล้านนาและเจดีย์: รูปทรงสร้างจากขนาดและทิศของผังจริง แบบของแต่ละวัดเลือกตาม scripts/game_temples.json
import * as T from '../lib/three.min.js';
import { rnd, hex, cross } from './buf.js';

const GOLD = [251, 1, 251, 1], G = hex(0xe0a93e, 1), WH = hex(0xf3eee3), RED = hex(0x9a2c20), WHITE = [204, 204, 204, 0];
const poly = (n, r = 1, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r]; });
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
/** สี่เหลี่ยมย่อมุม k ชั้น */
const dent = (d, k = 2) => { const q = []; for (let i = 0; i <= k; i++) { q.push([1 - (k - i) * d, -1 + i * d]); if (i < k) q.push([1 - (k - i) * d, -1 + (i + 1) * d]); } const out = []; for (let r = 0; r < 4; r++) for (const [x, y] of q) out.push([[x, y], [-y, x], [-x, -y], [y, -x]][r]); return out; };
const DENT = dent(.13, 2), DENT3 = dent(.10, 3), OCT = poly(8, 1 / Math.cos(Math.PI / 8), Math.PI / 8), CIR = poly(20);

export class Temples {
  constructor(city, props, rows) { this.city = city; this.L = city.L; this.p = props; this.rows = rows; for (const r of rows) props.add(r.x, r.y, B => (r.k === 'chedi' ? this.chedi(B, r) : this.viharn(B, r)), 'temple'); }

  // ---------------------------------------------------------------- รูปทรงพื้นฐาน
  frame(r, a = r.a) { const c = Math.cos(a), s = Math.sin(a); return (u, v, h) => [r.x + c * u - s * v, h, -(r.y + s * u + c * v)]; }
  /** ชั้นหนึ่งของฐาน/องค์เจดีย์: ผังรูป shape ย่อขยายจาก s0 (สูง z0) เป็น s1 (สูง z1) */
  tier(B, P, shape, s0, z0, s1, z1, l, c, cap = true, k = 4, sm = false, under = false) {
    const n = shape.length, h = Math.hypot(z1 - z0, Math.abs(s1 - s0)) / (k * .825);
    let u = 0;
    for (let i = 0; i < n; i++) {
      const p = shape[i], q = shape[(i + 1) % n], d = Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.max(s0, s1) / k;
      const a = P(p[0] * s0, p[1] * s0, z0), b = P(q[0] * s0, q[1] * s0, z0), e = P(q[0] * s1, q[1] * s1, z1), f = P(p[0] * s1, p[1] * s1, z1);
      if (sm) {
        const N = (w) => { const o = P(0, 0, 0), t = P(w[0], w[1], 0), dz = (s0 - s1) / Math.max(1e-3, z1 - z0), x = t[0] - o[0], z = t[2] - o[2], m = Math.hypot(x, z, dz) || 1; return [x / m, dz / m, z / m]; };
        const i0 = B.n, n0 = N(p), n1 = N(q); B.need(4, 6);
        B.v(...a, ...n0, u, 0, l, c); B.v(...b, ...n1, u + d, 0, l, c); B.v(...e, ...n1, u + d, h, l, c); B.v(...f, ...n0, u, h, l, c); B.tri(i0, i0 + 1, i0 + 2); B.tri(i0, i0 + 2, i0 + 3);
      } else B.quad(a, b, e, f, [u, 0, u + d, h], l, c, 0, s1 < 1e-3 ? cross(a, b, f) : null);
      u += d;
    }
    if (under) { const o = B.n; B.need(n + 1, n * 3); B.v(...P(0, 0, z0), 0, -1, 0, 0, 0, l, c); for (const p of shape) B.v(...P(p[0] * s0, p[1] * s0, z0), 0, -1, 0, p[0] * s0 / k, p[1] * s0 / k, l, c); for (let i = 0; i < n; i++) B.tri(o, o + 1 + (i + 1) % n, o + 1 + i); }
    if (cap) { const o = B.n; B.need(n + 1, n * 3); const m = P(0, 0, z1); B.v(...m, 0, 1, 0, 0, 0, l, c); for (const p of shape) { const a = P(p[0] * s1, p[1] * s1, z1); B.v(...a, 0, 1, 0, p[0] * s1 / k, p[1] * s1 / k, l, c); } for (let i = 0; i < n; i++) B.tri(o, o + 1 + i, o + 1 + (i + 1) % n); }
  }
  /** ซ้อนหลายชั้น: rows = [[รูปผัง, s0, z0, s1, z1, ลาย, สี, เรียบ], ...] */
  stack(B, P, rows, S = 1, H = 1) { let last = 9; for (const [sh, s0, z0, s1, z1, l, c, sm] of rows) { this.tier(B, P, sh, s0 * S, z0 * H, s1 * S, z1 * H, l, c, true, 4, sm, s0 > last); last = s1; } }
  tube(B, pts, rad, n, l, c) {
    const m = pts.length; let pi = 0;
    for (let j = 0; j < m; j++) {
      const a = pts[Math.max(0, j - 1)], b = pts[Math.min(m - 1, j + 1)], d = norm(sub(b, a)), up = Math.abs(d[1]) > .95 ? [1, 0, 0] : [0, 1, 0], x = norm(crs(up, d)), y = crs(d, x), r = rad[j], i0 = B.n;
      B.need(n + 1, n * 6);
      for (let i = 0; i <= n; i++) { const t = i / n * 2 * Math.PI, q = Math.cos(t), w = Math.sin(t), nn = [x[0] * q + y[0] * w, x[1] * q + y[1] * w, x[2] * q + y[2] * w]; B.v(pts[j][0] + nn[0] * r, pts[j][1] + nn[1] * r, pts[j][2] + nn[2] * r, ...nn, i / n, j * .3, l, c); }
      if (j) for (let i = 0; i < n; i++) { B.tri(pi + i, pi + i + 1, i0 + i + 1); B.tri(pi + i, i0 + i + 1, i0 + i); }
      pi = i0;
    }
  }
  /** แผ่นรูปทรงบาง (ช่อฟ้า หางหงส์ ใบระกา): pts บนระนาบ (e1, ขึ้น) */
  blade(B, o, e1, pts, th, l, c) {
    const nn = norm(crs(e1, [0, 1, 0])), q = s => pts.map(([a, h]) => [o[0] + e1[0] * a + nn[0] * th * s, o[1] + h, o[2] + e1[2] * a + nn[2] * th * s]);
    const A = q(.5), C = q(-.5), n = pts.length, tr = T.ShapeUtils.triangulateShape(pts.map(p => new T.Vector2(p[0], p[1])), []);
    for (const [S, s] of [[A, 1], [C, -1]]) { const i0 = B.n; B.need(n, tr.length * 3); for (let i = 0; i < n; i++) B.v(...S[i], nn[0] * s, 0, nn[2] * s, pts[i][0], pts[i][1], l, c); for (const [x, y, z] of tr) s * this.wind(S[x], S[y], S[z], nn) > 0 ? B.tri(i0 + x, i0 + y, i0 + z) : B.tri(i0 + x, i0 + z, i0 + y); }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; B.quad(A[i], A[j], C[j], C[i], [0, 0, .1, .1], l, c); B.quad(C[i], C[j], A[j], A[i], [0, 0, .1, .1], l, c); }
  }
  wind(a, b, c, n) { const q = crs(sub(b, a), sub(c, a)); return q[0] * n[0] + q[1] * n[1] + q[2] * n[2]; }

  naga(B, P, u0, z0, u1, z1, v, s, col, head = GOLD) {                     // ราวบันไดนาค: ลำตัวเลื้อยลง เศียรชูที่เชิงบันได
    const pts = [], rad = [], n = 9, du = u1 - u0;
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(P(u0 + du * t, v, z0 + (z1 - z0) * t + .55 * s + Math.sin(t * 9) * .07 * s)); rad.push(.20 * s); }
    const sg = Math.sign(du) || 1;
    for (const [a, h, r] of [[.35, .50, .22], [.62, .72, .22], [.72, 1.05, .20], [.66, 1.40, .18], [.80, 1.62, .20], [1.10, 1.62, .13], [1.32, 1.52, .05]]) { pts.push(P(u1 + sg * a * s, v, z1 + h * s)); rad.push(r * s); }
    this.tube(B, pts, rad, 7, this.L('plain'), col);
    const o = P(u1, v, z1), q = P(u1 + sg, v, z1), e = [q[0] - o[0], 0, q[2] - o[2]], at = P(u1 + sg * .78 * s, v, z1 + 1.70 * s);
    this.blade(B, at, e, [[-.22, -.22], [.12, -.10], [.02, .16], [.10, .42], [-.03, .92], [-.14, .46], [-.30, .22], [-.30, -.02]].map(p => p.map(w => w * s)), .06 * s, head, G);
  }
  elephant(B, P, u, v, z, dir, s, l, c) {                                    // ช้างครึ่งตัวโผล่จากฐาน; dir = ทิศที่หัน (ในระบบผัง)
    const cd = Math.cos(dir), sd = Math.sin(dir), Q = (f, w, h) => P(u + (cd * f - sd * w) * s, v + (sd * f + cd * w) * s, z + h * s), p = this.p;
    const ball = (f, w, h, r, q = 1) => { const o = Q(f, w, h); p.lathe(B, o[0], o[1] - r * s * q, o[2], Array.from({ length: 6 }, (_, i) => { const a = -Math.PI / 2 + i / 5 * Math.PI; return [Math.max(0, Math.cos(a) * r * s), (Math.sin(a) + 1) * r * s * q]; }), 8, l, c); };
    ball(-.1, 0, 1.25, .62, 1.05); ball(.55, 0, 1.55, .42, 1.1);
    for (const w of [-.32, .32]) { const o = Q(.25, w, 0); p.lathe(B, o[0], o[1], o[2], [[.21 * s, 0], [.17 * s, .2 * s], [.20 * s, 1.1 * s]], 7, l, c); }
    this.tube(B, [Q(.80, 0, 1.55), Q(1.05, 0, 1.25), Q(1.10, 0, .75), Q(1.05, 0, .35), Q(1.18, 0, .16)], [.20 * s, .17 * s, .13 * s, .10 * s, .07 * s], 6, l, c);
    for (const w of [-1, 1]) { const o = Q(.35, w * .38, 1.62), a = Q(.05, w * .85, 1.85), b = Q(.05, w * .80, 1.05), e = Q(.38, w * .42, 1.10); B.quad(o, a, b, e, [0, 0, .2, .2], l, c); B.quad(a, o, e, b, [0, 0, .2, .2], l, c); }
  }

  // ---------------------------------------------------------------- วิหาร / อุโบสถ / หอไตร
  viharn(B, r) {
    const L = this.L, W = r.w, len = r.l, t = r.t, tall = t === 'hotrai', P = this.frame(r), big = Math.min(1.5, Math.max(.55, W / 11));
    const st = { luang: ['w_plain_a', 't_gable', 0xf4efe4, 0xa9512c], white: ['w_plain_a', 't_gable', 0xf4efe4, 0xa04a2b], gold: ['w_plain_a', 't_gable', 0xf0dfb4, 0xa4482a], ubosot: ['w_plain_a', 't_gable', 0xf4efe4, 0xa9532f], laikham: ['w_plain_a', 't_lai', 0xeadfc8, 0x8f4229],
      hotrai: ['w_plain_a', 't_lai', 0xf4efe4, 0x8d3f27], teak: ['t_teak', 't_teak', 0xffffff, 0x7c4a34], brick: ['t_brick', 't_gable', 0xdcc8ba, 0x8f4a30], pillar: ['w_plain_a', 't_gable', 0xf4efe4, 0xa64a2c] }[t] || ['w_plain_a', 't_gable', 0xf4efe4, 0xa04a2b];
    const lw = L(st[0]), lg = L(st[1]), cw = hex(st[2]), wood = t === 'teak', ph = tall ? 2.5 : Math.min(1.35, .55 + .05 * W), hw = (tall ? 2.5 : 2.5 + .13 * W), roof = L('r_lanna'), rc = hex(st[3]), lp = L('plain');
    const white = wood ? hex(0xd8cdbb) : WH;
    // ฐานปูนยกพื้น
    const box = (u0, u1, v0, v1, z0, z1, l, c, k = 4) => this.slab(B, P, u0, u1, v0, v1, z0, z1, l, c, k);
    const H = len / 2, V = W / 2;
    box(-H, H, -V, V, -.1, .22, lp, hex(0xc9c1b2)); box(-H + .12, H - .12, -V + .12, V - .12, .22, ph - .14, tall ? L('t_win') : lp, white, tall ? 3 : 4); box(-H, H, -V, V, ph - .14, ph, lp, white);
    // ผนัง มีหน้าต่าง และประตูหน้า
    const porch = tall || len < 9 ? .6 : Math.min(len * .20, 5), wu0 = -H + .75, wu1 = H - porch - .35, wv = V - (W > 6 ? 1.15 : .7), zt = ph + hw;
    const n = tall ? 2 : W > 12 ? 3 : len > 11 ? 2 : 1, up = .92 + .02 * W, zr = zt + V * up + .35, ze = ph + Math.max(1.9, hw - .75);
    const tierAt = k => this.profile(V + .42 - k * .32 * big, zr - k * .82 * big, ze - k * .82 * big * .42, big), front = tierAt(n - 1);
    const cut = (n === 3 ? [[-.46, .40], [-.74, .70], [-1, 1]] : n === 2 ? [[-.62, .56], [-1, 1]] : [[-1, 1]]).map(([p, q], k) => [p * H - (k === n - 1 ? .35 : 0), q * H + (k === n - 1 ? .45 : 0)]);
    const win = wood ? L('t_teak') : L('t_win'), nb = Math.max(1, Math.round((wu1 - wu0) / 3.6)), nf = Math.max(1, Math.round(2 * wv / 4)), wl = [...win.slice(0, 2), ...L('w_plain_a').slice(0, 2)];
    for (let k = 0; k < n; k++) for (const [p, q] of k ? [[cut[k][0], cut[k - 1][0]], [cut[k - 1][1], cut[k][1]]] : [cut[0]]) {      // ผนังข้างสูงถึงใต้หลังคาของแต่ละชั้น
      const x0 = Math.max(p, wu0), x1 = Math.min(q, wu1), z1 = this.under(tierAt(k), wv) + .04; if (x1 - x0 < .05) continue;
      const a = (x0 - wu0) / (wu1 - wu0) * nb, b = (x1 - wu0) / (wu1 - wu0) * nb, v = (z1 - ph) / hw * .999;
      B.quad(P(x0, -wv, ph), P(x1, -wv, ph), P(x1, -wv, z1), P(x0, -wv, z1), [a, 0, b, v], wl, cw); B.quad(P(x1, wv, ph), P(x0, wv, ph), P(x0, wv, z1), P(x1, wv, z1), [b, 0, a, v], wl, cw);
    }
    for (const [u, g, l] of [[wu0, -1, wl], [wu1, 1, wood ? lw : L('w_plain_a')]]) {                                                    // ผนังหน้า/หลังเต็มหน้าจั่ว
      const half = front.filter(q => q && q[0] < wv - .05), rim = [[wv, this.under(front, wv)], ...half.reverse()], pts = [[-wv, ph], [wv, ph], ...rim, ...rim.slice(0, -1).reverse().map(([v, z]) => [-v, z])];
      this.flat(B, pts.map(([v, z]) => [P(u, v, z), v / (2 * wv) * nf + nf / 2, (z - ph) / hw * .999]), pts, g, P, l, cw);
    }
    const dw = Math.min(3.6, wv * 1.15), dh = Math.min(hw * 1.02, dw * .95), dl = L('t_door');
    B.quad(P(wu1 + .05, -dw / 2, ph), P(wu1 + .05, dw / 2, ph), P(wu1 + .05, dw / 2, ph + dh), P(wu1 + .05, -dw / 2, ph + dh), [.12, .0, .88, .999], dl, cw);
    // เสาหน้ามุข
    const cols = W > 12 ? 6 : W > 5.5 ? 4 : 2, cl = wood ? L('w_wood') : t === 'white' ? lp : L('t_gable'), cc = wood ? hex(0xcdb49c) : t === 'white' ? WH : WHITE;
    if (porch > 1) for (let row = 0; row < 2; row++) for (let i = 0; i < cols; i++) {
      const v = (i / (cols - 1) * 2 - 1) * (V - .75), u = H - .55 - row * (porch - .6), q = P(u, v, ph), rr = .17 + .012 * W, top = this.under(front, Math.abs(v)) - .13;
      this.p.lathe(B, q[0], q[1], q[2], [[rr * 1.45, 0], [rr * 1.45, .22], [rr, .34], [rr * .92, top - ph - .3], [rr * 1.35, top - ph - .1], [rr * 1.5, top - ph]], 8, cl, cc, 0, 3);
    }
    // หลังคาซ้อนชั้น: ชั้นบนสุดอยู่กลางอาคาร ลดหลั่นไปหน้า-หลัง
    for (let k = 0; k < n; k++) {
      const [a, b] = cut[k];
      this.lannaRoof(B, P, a, b, tierAt(k), roof, rc, lg, wood, big, k === n - 1 || true, k);
    }
    if (t === 'pillar') { const P2 = this.frame(r, r.a + Math.PI / 2); for (const s of [0, 1]) { const o = V * .62, prof = this.profile(o - s * .3, zt + o * up + .3 - s * .7, ze - .1 - s * .3, big); this.lannaRoof(B, P2, -H * (.7 + s * .32), H * (.7 + s * .32), prof, roof, rc, lg, wood, big, true, s); } }
    // บันไดหน้า + นาค
    if (!tall) {
      const sw = Math.min(3.4, W * .34), steps = Math.max(2, Math.round(ph / .17)), run = .30;
      for (let i = 0; i < steps; i++) { const z1 = ph * (1 - i / steps) - .02; box(H + i * run - .1, H + (i + 1) * run, -sw / 2, sw / 2, -.1, z1 - .02, lp, white); }
      const u1 = H + steps * run;
      for (const s of [-1, 1]) this.naga(B, P, H - .1, ph - .25, u1 + .1, -.1, s * (sw / 2 + .24), .75 + .25 * big, wood ? hex(0xcfc2ac) : t === 'luang' ? hex(0x5f8a5e) : WH);
    }
  }
  slab(B, P, u0, u1, v0, v1, z0, z1, l, c, k = 4) {
    const f = (a, b, d) => B.quad(P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1), [0, 0, d / k, (z1 - z0) / k], l, c), A = [u0, v0], D = [u1, v0], E = [u1, v1], F = [u0, v1];
    f(A, D, u1 - u0); f(D, E, v1 - v0); f(E, F, u1 - u0); f(F, A, v1 - v0);
    B.quad(P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1), [0, 0, (u1 - u0) / k, (v1 - v0) / k], l, c);
  }
  /** หน้าตัดหลังคาครึ่งซีก: ตับบนชัน เว้นคอสอง แล้วตับล่างลาด (แอ่นเล็กน้อยแบบล้านนา) */
  profile(w, zr, ze, s) {
    const a = .54 * w, step = .30 * s, zb = ze + (w - a * .94) * .56 + .02, z1 = zb + step;
    return [[0, zr], [a * .48, zr - (zr - z1) * .545], [a, z1], null, [a * .92, zb], [w * .80, ze + (w * .20) * .50], [w, ze]];
  }
  /** แผ่นรูปหลายเหลี่ยมบนระนาบขวางอาคาร: V3 = [[จุด, u, v], ...], pts = พิกัด 2 มิติ, g = หันไปทาง +u หรือ -u */
  flat(B, V3, pts, g, P, l, c) {
    const tr = T.ShapeUtils.triangulateShape(pts.map(q => new T.Vector2(q[0], q[1])), []), i0 = B.n, o = P(g, 0, 0), z0 = P(0, 0, 0), nn = [o[0] - z0[0], 0, o[2] - z0[2]];
    B.need(pts.length, tr.length * 3);
    for (const [q, u, v] of V3) B.v(...q, ...nn, u, v, l, c);
    for (const [a, b, d] of tr) this.wind(V3[a][0], V3[b][0], V3[d][0], nn) > 0 ? B.tri(i0 + a, i0 + b, i0 + d) : B.tri(i0 + a, i0 + d, i0 + b);
  }
  /** ความสูงใต้หลังคาที่ระยะ v จากสัน */
  under(prof, v) { let z = 1e9; for (let i = 0; i + 1 < prof.length; i++) { const a = prof[i], b = prof[i + 1]; if (a && b && v >= a[0] - 1e-6 && v <= b[0] + 1e-6) z = Math.min(z, a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0] || 1)); } return z > 1e8 ? prof[prof.length - 1][1] : z; }
  lannaRoof(B, P, u0, u1, prof, l, c, lg, wood, s, orn, k) {
    const sof = this.L('w_wood'), sc = hex(0x8f6f58), th = .10;
    let len = 0;
    for (let i = 0; i + 1 < prof.length; i++) {
      const a = prof[i], b = prof[i + 1]; if (!a || !b) continue;
      const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const g of [1, -1]) {
        const A = P(u0, g * b[0], b[1]), D = P(u1, g * b[0], b[1]), E = P(u1, g * a[0], a[1]), F = P(u0, g * a[0], a[1]), dn = q => [q[0], q[1] - th, q[2]];
        const uv = [u0 / 2, -(len + d) / 2 + 50, u1 / 2, -len / 2 + 50];
        if (g > 0) { B.quad(D, A, F, E, [uv[2], uv[1], uv[0], uv[3]], l, c); B.quad(dn(A), dn(D), dn(E), dn(F), [0, 0, (u1 - u0) / 4, d / 4], sof, sc); }
        else { B.quad(A, D, E, F, uv, l, c); B.quad(dn(D), dn(A), dn(F), dn(E), [0, 0, (u1 - u0) / 4, d / 4], sof, sc); }
        if (i === 2 - 1 || i === prof.length - 2) { const q = [D, A]; g > 0 ? B.quad(dn(D), dn(A), A, D, [0, 0, 1, .05], sof, sc) : B.quad(dn(A), dn(D), D, A, [0, 0, 1, .05], sof, sc); }
      }
      len += d;
    }
    // สันหลังคา
    const zr = prof[0][1]; this.slab(B, P, u0, u1, -.11, .11, zr - .12, zr + .14, this.L('plain'), hex(0xd9cdb8));
    // หน้าบัน + ป้านลม ใบระกา ช่อฟ้า หางหงส์
    const gw = wood ? this.L('t_teak') : lg, gold = GOLD, half = prof.filter(Boolean), zb = half[half.length - 1][1];
    for (const e of [1, -1]) {
      const u = e > 0 ? u1 : u0, ui = u - e * .22, pts = [...half.map(([v, z]) => [v, z - .06]), ...half.slice(1).reverse().map(([v, z]) => [-v, z - .06])];
      const o = P(e, 0, 0), z0 = P(0, 0, 0), nn = [o[0] - z0[0], 0, o[2] - z0[2]];
      this.flat(B, pts.map(([v, z]) => [P(ui, v, z), v / 3 + .5, (z - zb) / 2.5]), pts, e, P, gw, WHITE);
      for (const g of [1, -1]) {
        for (let i = 0; i + 1 < prof.length; i++) {
          const a = prof[i], b = prof[i + 1]; if (!a || !b) continue;
          const bh = .30 * s, A = P(u, g * a[0], a[1] + .10), D = P(u, g * b[0], b[1] + .10), F = P(u, g * a[0], a[1] - bh), E = P(u, g * b[0], b[1] - bh), q = e * g > 0;
          q ? B.quad(F, E, D, A, [0, 0, .6, .1], this.L('plain'), wood ? hex(0x8a6a52) : WH) : B.quad(E, F, A, D, [0, 0, .6, .1], this.L('plain'), wood ? hex(0x8a6a52) : WH);
          const A2 = P(u - e * .3, g * a[0], a[1] + .10), D2 = P(u - e * .3, g * b[0], b[1] + .10);
          q ? B.quad(A, D, D2, A2, [0, 0, .6, .1], gold, G) : B.quad(D, A, A2, D2, [0, 0, .6, .1], gold, G);
          const d = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(d / (.42 * s)));
          for (let j = 0; j < m; j++) {                      // ใบระกา
            const t0 = (j + .12) / m, t1 = (j + .88) / m, tm = (j + .40) / m, at = (t, h) => P(u - e * .05, g * (a[0] + (b[0] - a[0]) * t), a[1] + (b[1] - a[1]) * t + .10 + h);
            const x = at(t0, 0), y = at(t1, 0), z = at(tm, .30 * s), nq = cross(x, y, z), ok = nq[0] * nn[0] + nq[2] * nn[2] > 0, i1 = B.n;
            B.need(3, 6); for (const w of [x, y, z]) B.v(...w, ...nn, 0, 0, gold, G); ok ? B.tri(i1, i1 + 1, i1 + 2) : B.tri(i1, i1 + 2, i1 + 1); ok ? B.tri(i1, i1 + 2, i1 + 1) : B.tri(i1, i1 + 1, i1 + 2);
          }
          if (i === 1 || i === prof.length - 2) {            // หางหงส์: เศียรนาคชูปลายป้านลม
            const o2 = P(u, g * b[0], b[1]), q2 = P(u, g * (b[0] + 1), b[1]), e1 = [q2[0] - o2[0], 0, q2[2] - o2[2]];
            this.blade(B, o2, e1, [[-.30, .02], [.05, -.06], [.26, .10], [.30, .38], [.20, .66], [.36, 1.02], [.10, .74], [.10, .44], [.02, .28], [-.20, .26]].map(w => w.map(y => y * s)), .07, gold, G);
          }
        }
      }
      const o3 = P(u, 0, zr), q3 = P(u + e, 0, zr);          // ช่อฟ้า
      this.blade(B, o3, [q3[0] - o3[0], 0, q3[2] - o3[2]], [[-.40, .0], [.10, .0], [.26, .22], [.20, .52], [.10, .80], [.18, 1.15], [.38, 1.62], [.06, 1.24], [-.06, .84], [-.02, .52], [-.10, .30], [-.36, .20]].map(w => w.map(y => y * (.75 + .35 * s))), .08, gold, G);
    }
  }

  // ---------------------------------------------------------------- เจดีย์
  chedi(B, r) {
    const L = this.L, P = this.frame(r), S = Math.min(r.l, r.w) / 2, H = r.h || 14, br = L('t_brick'), pl = L('plain'), lp = L('plain'), bc = hex(0xc9b4a6), wc = hex(0xefe9dc), g = GOLD;
    const spire = (z0, s, z1, l = g, c = G) => {            // ปล้องไฉน ปลียอด และฉัตร
      const o = P(0, 0, z0), h = z1 - z0, a = [], m = 9;
      a.push([s * 1.25, 0], [s * 1.25, h * .06], [s * .8, h * .08]);
      for (let i = 0; i < m; i++) { const t = i / m, q = s * (.95 - .62 * t); a.push([q, h * (.09 + .38 * t)], [q * 1.10, h * (.105 + .38 * t)], [q * .92, h * (.125 + .38 * t)]); }
      a.push([s * .30, h * .50], [s * .34, h * .54], [s * .14, h * .76], [0, h * .80]);
      this.p.lathe(B, o[0], o[1], o[2], a, 12, l, c);
      for (let i = 0; i < 4; i++) { const q = s * (.42 - .085 * i), z = h * (.80 + .045 * i); this.p.lathe(B, o[0], o[1] + z, o[2], [[q, 0], [q * 1.05, h * .012], [q * .15, h * .035]], 10, g, G); }
      this.p.lathe(B, o[0], o[1] + h * .78, o[2], [[s * .03, 0], [s * .03, h * .2], [0, h * .22]], 5, g, G);
    };
    const bell = (z0, s, z1, l, c) => { const o = P(0, 0, z0), h = z1 - z0; this.p.lathe(B, o[0], o[1], o[2], [[1.10, 0], [1.10, .06], [.98, .08], [1.0, .16], [.93, .40], [.80, .62], [.66, .80], [.52, .94], [.44, 1]].map(([a, b]) => [a * s, b * h]), 18, l, c, 0, 4); };
    const niches = (s, z0, z1, l, c) => { for (let i = 0; i < 4; i++) { const Q = this.frame(r, r.a + i * Math.PI / 2), w = s * .30, zt = z1 - (z1 - z0) * .22; this.slab(B, Q, s * .8, s * 1.10, -w, w, z0, zt, l, c); const a = Q(s * 1.105, -w * .55, z0 + .1), b = Q(s * 1.105, w * .55, z0 + .1), d = Q(s * 1.105, w * .55, zt - .4), e = Q(s * 1.105, -w * .55, zt - .4); B.quad(a, b, d, e, [0, 0, .3, .5], lp, hex(0x2a211c)); this.p.tri(B, Q(s * 1.12, -w * 1.15, zt), Q(s * 1.12, w * 1.15, zt), Q(s * 1.12, 0, zt + w * 1.3), l, c, .25); this.p.tri(B, Q(s * .8, w * 1.15, zt), Q(s * .8, -w * 1.15, zt), Q(s * .8, 0, zt + w * 1.3), l, c, .25); B.quad(Q(s * .8, w * 1.15, zt), Q(s * 1.12, w * 1.15, zt), Q(s * 1.12, 0, zt + w * 1.3), Q(s * .8, 0, zt + w * 1.3), [0, 0, .3, .4], l, c); B.quad(Q(s * 1.12, -w * 1.15, zt), Q(s * .8, -w * 1.15, zt), Q(s * .8, 0, zt + w * 1.3), Q(s * 1.12, 0, zt + w * 1.3), [0, 0, .3, .4], l, c); const bd = Q(s * .95, 0, z0 + .12); this.buddha(B, Q, s * 1.115, z0 + .12, Math.min(w * .62, (zt - z0) * .32)); } };
    switch (r.t) {
      case 'luang': {
        const R = [[SQUARE, 1, -.1, 1, 1.7], [SQUARE, .955, 1.7, .955, 2.5], [DENT, .80, 2.5, .785, 5.2], [DENT, .82, 5.2, .82, 5.9], [DENT, .765, 5.9, .715, 15.2], [DENT, .76, 15.2, .77, 16.2], [DENT, .63, 16.2, .62, 18.2], [DENT, .66, 18.2, .66, 18.9], [DENT, .53, 18.9, .505, 31], [DENT, .56, 31, .575, 32.3], [DENT3, .50, 32.3, .49, 34.4], [DENT3, .455, 34.4, .445, 36.6], [DENT3, .41, 36.6, .40, 38.8], [DENT3, .36, 38.8, .35, 41], [OCT, .30, 41, .29, 43.2], [OCT, .27, 43.2, .26, 45.4]];
        this.stack(B, P, R.map(q => [...q, br, bc]), S, H / 60);
        const o = P(0, 0, 45.4 * H / 60), k = H / 60;       // องค์ระฆังที่พังจากแผ่นดินไหว เหลือครึ่งบน
        this.p.lathe(B, o[0], o[1], o[2], [[.255, 0], [.25, 2.2], [.225, 5.5], [.18, 8.6], [.125, 11.2], [.075, 13.2], [.03, 14.2], [0, 14.6]].map(([a, b]) => [a * S, b * k]), 14, br, bc, 0, 4);
        for (let i = 0; i < 4; i++) {                        // บันไดนาคและซุ้มจระนำสี่ทิศ
          const Q = this.frame(r, r.a + i * Math.PI / 2), w = S * .115, z1 = 18.9 * k, u1 = S * .60, u0 = S * .93, m = 16;
          for (let j = 0; j < m; j++) this.slab(B, Q, u1 - .3, u0 + (u1 - u0) * j / m, -w, w, 2.4 + (z1 - 2.4) * j / m, 2.4 + (z1 - 2.4) * (j + 1) / m, br, hex(0xd8c7ba));
          for (const s of [-1, 1]) { this.slab(B, Q, u1 - .4, u1 + (u0 - u1) * .33, s * (w + .8) - .8, s * (w + .8) + .8, 2.4, z1 * .72, br, bc); this.slab(B, Q, u1, u1 + (u0 - u1) * .66, s * (w + .8) - .8, s * (w + .8) + .8, 2.4, z1 * .42, br, bc); this.naga(B, Q, u1 + 1, z1 * .92, u0 + 1.6, 1.6, s * (w + .7), 2.3, hex(0xcfc4b2)); }
          this.slab(B, Q, S * .5, S * .625, -w * 1.5, w * 1.5, 18.9 * k, 27.5 * k, br, bc);
          B.quad(Q(S * .627, -w * .78, 19 * k), Q(S * .627, w * .78, 19 * k), Q(S * .627, w * .78, 26 * k), Q(S * .627, -w * .78, 26 * k), [0, 0, .5, .5], lp, hex(0x1f1814));
          this.p.tri(B, Q(S * .628, -w * 1.7, 27.5 * k), Q(S * .628, w * 1.7, 27.5 * k), Q(S * .628, 0, 32.5 * k), br, bc, .25);
          B.quad(Q(S * .5, w * 1.7, 27.5 * k), Q(S * .628, w * 1.7, 27.5 * k), Q(S * .628, 0, 32.5 * k), Q(S * .5, 0, 32.5 * k), [0, 0, 1, 1], br, bc); B.quad(Q(S * .628, -w * 1.7, 27.5 * k), Q(S * .5, -w * 1.7, 27.5 * k), Q(S * .5, 0, 32.5 * k), Q(S * .628, 0, 32.5 * k), [0, 0, 1, 1], br, bc);
          this.buddha(B, Q, S * .632, 19.1 * k, 2.0, true);
        }
        for (let i = 0; i < 5; i++) if (i !== 2) this.elephant(B, P, (i / 4 - .5) * S * 1.12, -S * .735, 11.2 * k, -Math.PI / 2, 2.0, lp, hex(0xb9a797));
        break;
      }
      case 'gold': case 'elephant': case 'bell': {
        const all = r.t === 'gold', b = all ? g : pl, c = all ? G : r.t === 'elephant' ? hex(0xb8aa98) : wc, h = H;
        const base = r.t === 'elephant' ? .30 : .20;
        this.stack(B, P, [[SQUARE, 1, -.01, 1, .035, pl, wc], [SQUARE, .93, .035, .92, base * .8, pl, r.t === 'elephant' ? hex(0xa99a88) : wc], [SQUARE, .97, base * .8, .97, base * .9, b, c], [DENT, .80, base * .9, .78, base + .09, b, c], [DENT, .84, base + .09, .84, base + .115, b, c]], S, h);
        let z = base + .115;
        if (r.t === 'elephant') { niches(S * .66, z * h, (z + .16) * h, pl, hex(0xc9bba7)); this.stack(B, P, [[DENT, .64, z, .62, z + .15, pl, hex(0xc9bba7)], [DENT, .70, z + .15, .70, z + .17, g, G]], S, h); z += .17; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const Q = i * Math.PI / 2, o = (j / 3 - .5) * 1.72 * S, d = S * .98; this.elephant(B, P, Math.cos(Q) * d - Math.sin(Q) * o, Math.sin(Q) * d + Math.cos(Q) * o, .05 * h, Q, Math.min(1.25, S * .235), lp, hex(0xb5a896)); } }
        const top = all || r.t === 'elephant';
        const ub = top ? g : pl, uc = top ? G : wc;
        for (const [s, d] of [[.62, .045], [.55, .045], [.48, .04]]) { this.stack(B, P, [[OCT, s, z, s * .97, z + d * .7, ub, uc], [OCT, s * 1.05, z + d * .7, s * 1.05, z + d, ub, uc]], S, h); z += d; }
        bell(z * h, S * .40, (z + .17) * h, ub, uc); z += .17;
        this.stack(B, P, [[SQUARE, .165, z, .165, z + .035, ub, uc]], S, h);
        spire((z + .035) * h, S * .13, h);
        if (all) for (const [x, y] of SQUARE) { const o = P(x * S * .86, y * S * .86, base * .9 * h); this.p.lathe(B, o[0], o[1], o[2], [[.09, 0], [.09, .05], [.06, .06], [.07, .08], [.03, .16], [0, .24]].map(([a, q]) => [a * S, q * h * .55]), 8, g, G); }
        break;
      }
      case 'burma': {
        this.stack(B, P, [[SQUARE, 1, -.01, 1, .06, pl, wc], [DENT, .90, .06, .88, .15, pl, wc], [DENT, .92, .15, .92, .17, g, G], [DENT, .74, .17, .72, .25, pl, wc], [DENT, .76, .25, .76, .27, g, G], [OCT, .60, .27, .57, .34, pl, wc], [OCT, .60, .34, .60, .355, g, G]], S, H);
        const o = P(0, 0, .355 * H); this.p.lathe(B, o[0], o[1], o[2], [[.54, 0], [.56, .02], [.46, .05], [.40, .10], [.35, .16], [.27, .22], [.20, .26]].map(([a, b]) => [a * S, b * H]), 18, pl, wc, 0, 4);
        spire(.61 * H, S * .19, H);
        for (const [x, y] of SQUARE) { const q = P(x * S * .80, y * S * .80, .17 * H); this.p.lathe(B, q[0], q[1], q[2], [[.13, 0], [.13, .03], [.10, .04], [.11, .06], [.05, .14], [.02, .20], [0, .24]].map(([a, b]) => [a * S, b * H]), 8, g, G); }
        break;
      }
      case 'round7': {
        this.stack(B, P, [[SQUARE, 1, -.01, 1, .07, br, bc], [CIR, .82, .07, .80, .13, br, bc]], S, H);
        for (let i = 0; i < 7; i++) { const s = .74 - i * .083, z = .13 + i * .098, d = .098; this.stack(B, P, [[CIR, s, z, s * .97, z + d * .8, br, bc, true], [CIR, s * 1.06, z + d * .8, s * 1.06, z + d, br, hex(0xb7a192), true]], S, H); const m = 8; for (let j = 0; j < m; j++) { const a = j / m * 2 * Math.PI, Q = this.frame(r, r.a + a), w = s * S * .15; B.quad(Q(s * S * 1.012, -w, (z + .008) * H), Q(s * S * 1.012, w, (z + .008) * H), Q(s * S * 1.012, w, (z + d * .66) * H), Q(s * S * 1.012, -w, (z + d * .66) * H), [0, 0, .2, .2], lp, hex(0x3a2a22)); } }
        const o = P(0, 0, .816 * H); this.p.lathe(B, o[0], o[1], o[2], [[.14, 0], [.13, .05], [.08, .09], [.03, .15], [0, .18]].map(([a, b]) => [a * S, b * H]), 10, br, bc);
        break;
      }
      case 'pavilion': {
        this.stack(B, P, [[SQUARE, 1, -.01, 1, .08, lp, WH]], S, H);
        for (const [x, y] of SQUARE) { const q = P(x * S * .78, y * S * .78, .08 * H); this.p.lathe(B, q[0], q[1], q[2], [[.14, 0], [.12, .1], [.12, 2.6], [.16, 2.8]], 8, L('t_gable'), WHITE); }
        this.stack(B, P, [[SQUARE, 1.05, .46, .62, .60, L('r_lanna'), hex(0xa04a2b)], [SQUARE, .66, .60, .34, .74, L('r_lanna'), hex(0xa04a2b)], [SQUARE, .38, .74, .10, .86, L('r_lanna'), hex(0xa04a2b)]], S, H); spire(.84 * H, S * .10, H * 1.08);
        break;
      }
      default: {                                             // เจดีย์อิฐเก่า
        this.stack(B, P, [[SQUARE, 1, -.01, 1, .06, br, bc], [SQUARE, .90, .06, .88, .16, br, bc], [DENT, .80, .16, .78, .22, br, bc], [DENT, .84, .22, .84, .245, br, bc], [DENT, .66, .245, .63, .50, br, bc], [DENT, .72, .50, .72, .53, br, bc], [OCT, .55, .53, .52, .58, br, bc], [OCT, .47, .58, .44, .63, br, bc]], S, H);
        niches(S * .66, .245 * H, .48 * H, br, bc);
        const o = P(0, 0, .63 * H); this.p.lathe(B, o[0], o[1], o[2], [[.40, 0], [.39, .05], [.33, .12], [.22, .18], [.17, .20], [.15, .24], [.08, .31], [0, .37]].map(([a, b]) => [a * S, b * H]), 14, br, bc, 0, 4);
      }
    }
  }
  /** พระพุทธรูปในซุ้ม (รูปทรงอย่างง่าย ประทับนั่งหรือยืน) */
  buddha(B, Q, u, z, s, seat = false) {
    const o = (a, h) => Q(u + a * s, 0, z + h * s), p = this.p, L = (at, pts) => p.lathe(B, at[0], at[1], at[2], pts.map(([a, b]) => [a * s, b * s]), 8, GOLD, G);
    if (seat) { L(o(0, 0), [[.95, 0], [.95, .12], [.80, .20], [.85, .34], [.40, .52], [.46, .9], [.52, 1.15], [.20, 1.32], [.14, 1.40]]); L(o(0, 1.36), [[.10, 0], [.24, .14], [.26, .30], [.20, .46], [.10, .56], [.05, .72], [0, .80]]); }
    else { L(o(0, 0), [[.40, 0], [.40, .12], [.26, .16], [.30, .9], [.24, 1.4], [.36, 1.9], [.40, 2.1], [.12, 2.3], [.10, 2.36]]); L(o(0, 2.34), [[.09, 0], [.19, .12], [.20, .26], [.13, .40], [.05, .54], [0, .62]]); }
  }
}
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const k = 1 / (Math.hypot(...a) || 1); return a.map(v => v * k); };
