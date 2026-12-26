// ประตูเมืองสงขลาหน้าย่านเมืองเก่า: หอขาวช่องประตูกรอบอิฐ กำแพงโค้งสองข้างเจาะช่องโค้งแหลม ลานยกพื้นมีบันได ลูกกรงลายเพชร สิงโตแดง
// และตัวอักษร SONGKHLA OLDTOWN กลางแปลงเฟื่องฟ้า รูปทรงดูจากภาพถ่ายใน Wikimedia Commons (ใช้ดูเป็นแบบเท่านั้น) ขนาดประมาณจากภาพและย่อให้พอดีเกาะกลางถนน
import { hex } from '../../../game/js/buf.js';
import { at, line, slab, local, inside, WHITE } from './kit.js';
import { lion } from './shrine.js';
import { letters } from './letters.js';
import { lamppost } from './street.js';

const { abs, min, max, sin, cos, PI, round } = Math, DEG = -71.6, k = .86, G = (() => { const F = at(-316, -1708.2, DEG); return at(...F.o(-2.1, 0), DEG); })();
/** กรอบย่อส่วน: ตัวเลขทั้งหมดของซุ้มวัดเป็นเมตรจากภาพ แล้วคูณ k */
const S = { ...G, P: (u, v, h) => G.P(u * k, v * k, h * k), box: (B, u, v, h, w, t, d, l, c, q, f) => G.box(B, u * k, v * k, h * k, w * k, t * k, d * k, l, c, q, f) };
const H = 1.4, VF = 1.62, RUN = 1.75, SW = 2.2, IN = 1.62, RED = hex(0x8f1916), LION = hex(0xa31f1c), BRICK = hex(0xc9713c), LIME = hex(0xead9bd), INK = hex(0x23262b), OFF = hex(0xece8dc), GL = [251, 1, 251, 1], GOLD = hex(0xe0a93e, 1);
const smooth = t => { t = max(0, min(1, t)); return t * t * (3 - 2 * t); }, topOf = a => a < 3.90 ? 6.2 - 1.40 * smooth((a - 2.42) / 1.42) : 4.55 - 2.25 * smooth((a - 4.40) / 1.22);
/** ขอบเขตลานปูกระเบื้องรอบซุ้ม (พื้นที่ในเกาะ) */
const ISLE = [-8.72 + 2.1, -6, -.9 + 2.1, 22.9, 0 + 2.1, 22.9, 2.47 + 2.1, 2.72, 4.35 + 2.1, 2.72, 4.75 + 2.1, -2.9, 3.15 + 2.1, -2.9, 3.15 + 2.1, -4.4];
/** แปลงดอกไม้: [u ซ้าย, u ขวา, v ใกล้ซุ้ม, v ไกล] (เมตรจริง) */
const BEDS = [[-3.35, 4.35, 4.55, 6.35], [-3.6, 4.05, 8.75, 10.35]], SIGN = [.22, 7.55];

export function gate(K) {
  const P = K.P, L = K.L.bind(K), pl = L('w_plain_a'), up = [0, 1, 0], o = S.P(0, 0, 0), dir = (u, v, z) => { const p = S.P(u, v, z); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; };
  const wall = (B, a, b, z0, z1, c = WHITE, l = P) => { const h = dir(a[1] - b[1], b[0] - a[0], 0), n = Math.hypot(b[0] - a[0], b[1] - a[1]) / 4; K.face(B, S.P(...a, z0), S.P(...b, z0), S.P(...b, z1), S.P(...a, z1), [0, .28, n, .28 + (z1 - z0) / 4], l, c, h); };
  /** ช่องลายเพชรสีขาวบนพื้นเข้ม ทั้งหน้าและหลัง */
  const lattice = (B, u, v, z, w, h, e = 1) => {
    S.box(B, u, v, z, w, h, .06, P, INK, 2, 5); const y = v + e * .045, cx = u, cz = z + h / 2, a = w * .40, b = h * .40, t = .035, q = (p, r) => { const dx = r[0] - p[0], dz = r[1] - p[1], n = Math.hypot(dx, dz), x = -dz / n * t, w2 = dx / n * t; K.face(B, S.P(p[0] - x, y, p[1] - w2), S.P(r[0] - x, y, r[1] - w2), S.P(r[0] + x, y, r[1] + w2), S.P(p[0] + x, y, p[1] + w2), [0, 0, .1, .1], P, WHITE, dir(0, e, 0)); };
    const N = [[cx, cz + b], [cx + a, cz], [cx, cz - b], [cx - a, cz]]; N.forEach((p, i) => q(p, N[(i + 1) % 4])); q([cx - w / 2, cz], [cx - a, cz]); q([cx + a, cz], [cx + w / 2, cz]); q([cx, cz + b], [cx, cz + h / 2]); q([cx, cz - b], [cx, cz - h / 2]);
  };
  const beast = (B, u, v, z, s = .42) => { S.box(B, u, v, z, .40, .05, .40, P, OFF, 2, 63); lion(K, B, G, u * k, v * k, (z + .05) * k, s * k, LION, hex(0x2c2624), P, u > 0 ? 1 : -1); };
  const post = (B, u, v, z0, z1, w = .46) => { S.box(B, u, v, z0, w, z1 - z0, w, P, WHITE, 2, 31); S.box(B, u, v, z1 - .02, w + .12, .09, w + .12, P, WHITE, 2, 63); };

  const terrace = B => {
    const w = 6.6; for (const e of [1, -1]) {
      K.face(B, S.P(-w, 0, H), S.P(w, 0, H), S.P(w, e * VF, H), S.P(-w, e * VF, H), [0, 0, w * 2 / 4, VF / 4], L('o_terra'), hex(0xc9b9ad), up);
      for (const s of [1, -1]) {
        const a = [s * (SW + .2), e * VF], b = [s * w, e * VF]; s * e > 0 ? wall(B, a, b, 0, H, WHITE, pl) : wall(B, b, a, 0, H, WHITE, pl);
        S.box(B, s * (SW + w + .2) / 2, e * (VF + .03), 0, w - SW - .2, .16, .10, P, OFF, 2, 31); S.box(B, s * (SW + w + .2) / 2, e * (VF + .03), H - .12, w - SW - .2, .12, .10, P, WHITE, 2, 63);
        for (let i = 0; i < 6; i++) lattice(B, s * (3.0 + i * .52), e * VF + e * .01, .26, .46, .34, e);
        // ลูกกรง: คานล่าง คานบน ช่องลายเพชรหกช่อง
        const u0 = SW + .42, u1 = w - .42, m = 6, d = (u1 - u0) / m; S.box(B, s * (u0 + u1) / 2, e * (VF - .12), H, u1 - u0, .13, .22, P, WHITE, 2, 31); S.box(B, s * (u0 + u1) / 2, e * (VF - .12), H + .66, u1 - u0, .14, .28, P, WHITE, 2, 63);
        for (let i = 0; i <= m; i++) S.box(B, s * (u0 + i * d), e * (VF - .12), H + .13, .13, .53, .17, P, WHITE, 2, 15); for (let i = 0; i < m; i++) { lattice(B, s * (u0 + (i + .5) * d), e * (VF - .12), H + .15, d - .14, .49, e); lattice(B, s * (u0 + (i + .5) * d), e * (VF - .12), H + .15, d - .14, .49, -e); }
        post(B, s * (w - .22), e * (VF - .1), 0, H + 1.0); beast(B, s * (w - .22), e * (VF - .1), H + 1.07);
        post(B, s * (SW + .22), e * (VF - .12), 0, H + 1.05, .44); beast(B, s * (SW + .22), e * (VF - .12), H + 1.12, .46); post(B, s * (SW + .22), e * (VF + RUN - .1), 0, H + .30, .44); beast(B, s * (SW + .22), e * (VF + RUN - .1), H + .37, .46);
        // กำแพงเตี้ยข้างบันได ลาดตามขั้น
        const q = (v, z, g) => S.P(s * (SW + .22 + g * .13), e * v, z); for (const g of [1, -1]) K.face(B, q(VF + .1, 0, g), q(VF + RUN - .3, 0, g), q(VF + RUN - .3, .95, g), q(VF + .1, H + .5, g), [0, .3, .4, .6], pl, WHITE, dir(s * g, 0, 0)); K.face(B, q(VF + .1, H + .5, -1), q(VF + .1, H + .5, 1), q(VF + RUN - .3, .95, 1), q(VF + RUN - .3, .95, -1), [0, 0, .1, .4], P, WHITE, dir(0, e, 1));
      }
      const n = 6; for (let i = 0; i < n; i++) S.box(B, 0, e * (VF + RUN * (i + .5) / n), 0, SW * 2, H * (n - i) / (n + 1) + .02, RUN / n + .02, L('f_conc'), hex([0x9a8f80, 0x8d8375][i % 2]), 2, 31);
    }
    for (const s of [1, -1]) { const a = [s * w, VF], b = [s * w, -VF]; s > 0 ? wall(B, a, b, 0, H, WHITE, pl) : wall(B, b, a, 0, H, WHITE, pl); S.box(B, s * (w - .12), 0, H, .22, .82, VF * 2 - .5, P, WHITE, 2, 63); for (const v of [-.8, 0, .8]) S.box(B, s * (w + .012), v, H + .2, .02, .42, .52, P, INK, 2, 10); }
  };
  /** กำแพงโค้งคอหงส์: ด้านหน้า หลัง สัน และช่องโค้งแหลม */
  const wing = (B, s) => {
    const t = .17, n = 40, a0 = 2.38, a1 = 5.66, X = i => a0 + (a1 - a0) * i / n, c = 3.36, r = .42, sill = 2.2, arch = a => { const q = min(1, abs(a - c) / r); return 3.05 + .78 * Math.sqrt(max(0, 1 - q * q)) * (.80 + .20 * (1 - q)); };
    const cut = [...new Set([...Array.from({ length: n + 1 }, (_, i) => X(i)), c - r, c + r])].sort((p, q) => p - q);
    for (let i = 0; i + 1 < cut.length; i++) {
      const a = cut[i], b = cut[i + 1], m = (a + b) / 2, hole = abs(m - c) < r; if (b - a < 1e-4) continue;
      for (const e of [1, -1]) { const f = (za, zb, ta, tb) => K.face(B, S.P(s * a, e * t, za), S.P(s * b, e * t, zb), S.P(s * b, e * t, tb), S.P(s * a, e * t, ta), [a / 4, .28 + za / 9, b / 4, .28 + ta / 9], pl, WHITE, dir(0, e, 0)); if (hole) { f(H, H, sill, sill); f(arch(a), arch(b), topOf(a), topOf(b)); } else f(H, H, topOf(a), topOf(b)); }
      K.face(B, S.P(s * a, -t - .05, topOf(a) + .02), S.P(s * b, -t - .05, topOf(b) + .02), S.P(s * b, t + .05, topOf(b) + .02), S.P(s * a, t + .05, topOf(a) + .02), [0, 0, .1, .1], P, WHITE, up); for (const e of [1, -1]) K.face(B, S.P(s * a, e * (t + .05), topOf(a) - .13), S.P(s * b, e * (t + .05), topOf(b) - .13), S.P(s * b, e * (t + .05), topOf(b) + .02), S.P(s * a, e * (t + .05), topOf(a) + .02), [0, 0, .1, .1], P, WHITE, dir(0, e, 0));
      if (hole) { K.face(B, S.P(s * a, t, sill), S.P(s * b, t, sill), S.P(s * b, -t, sill), S.P(s * a, -t, sill), [0, 0, .1, .1], P, OFF, up); K.face(B, S.P(s * a, t, arch(a)), S.P(s * b, t, arch(b)), S.P(s * b, -t, arch(b)), S.P(s * a, -t, arch(a)), [0, 0, .1, .1], P, OFF, [0, -1, 0]); }
    }
    for (const g of [1, -1]) K.face(B, S.P(s * (c + g * r), t, sill), S.P(s * (c + g * r), -t, sill), S.P(s * (c + g * r), -t, arch(c + g * r)), S.P(s * (c + g * r), t, arch(c + g * r)), [0, 0, .1, .3], P, OFF, dir(-s * g, 0, 0));
    K.face(B, S.P(s * a1, t, H), S.P(s * a1, -t, H), S.P(s * a1, -t, topOf(a1)), S.P(s * a1, t, topOf(a1)), [0, 0, .1, .3], P, WHITE, dir(s, 0, 0));
    post(B, s * 4.14, 0, H, 5.0, .48); beast(B, s * 4.14, 0, 5.07, .42); post(B, s * 5.72, 0, H, 2.55, .40); beast(B, s * 5.72, 0, 2.62, .40);
  };
  const brick = (B, u, e, d, w, z1 = 6.24) => { S.box(B, u, e * (d + .015), H, w, z1 - H, .03, P, BRICK, .9, e > 0 ? 11 : 14); for (let i = 1; i * .13 < z1 - H; i++) { const z = H + i * .13, v = e * (d + .034); K.face(B, S.P(u - w / 2, v, z), S.P(u + w / 2, v, z), S.P(u + w / 2, v, z + .018), S.P(u - w / 2, v, z + .018), [0, 0, .1, .1], P, LIME, dir(0, e, 0)); const x = u + (i % 2 ? .25 : -.2) * w; K.face(B, S.P(x - .008, v, z), S.P(x + .008, v, z), S.P(x + .008, v, z + .13), S.P(x - .008, v, z + .13), [0, 0, .1, .1], P, LIME, dir(0, e, 0)); } };
  const tower = B => {
    const d = 1.45, z1 = 6.24; for (const s of [1, -1]) {
      S.box(B, s * (IN + 2.40) / 2, 0, H, 2.40 - IN - .02, z1 - H, d * 2, pl, WHITE, 4, 15); for (const e of [1, -1]) { brick(B, s * (IN + .13), e, d, .26); brick(B, s * 2.36, e, d, .12); S.box(B, s * 2.08, e * (d + .06), H, .34, 3.6, .12, P, WHITE, 2, e > 0 ? 27 : 30); S.box(B, s * 2.08, e * (d + .08), H, .44, .34, .16, P, WHITE, 2, 31); S.box(B, s * 2.08, e * (d + .08), H + 3.6, .46, .10, .18, P, WHITE, 2, 63); S.box(B, s * 2.08, e * (d + .07), H + 3.7, .38, .22, .14, P, WHITE, 2, 63); S.box(B, s * 2.08, e * (d + .09), H + 3.92, .50, .10, .20, P, WHITE, 2, 63); S.box(B, s * 2.08, e * (d + .06), H + 4.02, .36, z1 - H - 4.02, .12, P, WHITE, 2, e > 0 ? 27 : 30); }
      S.box(B, s * (IN - .008), 0, H, .016, z1 - H, d * 2, P, BRICK, .9, 10); for (let i = 1; i * .13 < z1 - H; i++) K.face(B, S.P(s * (IN - .018), d, H + i * .13), S.P(s * (IN - .018), -d, H + i * .13), S.P(s * (IN - .018), -d, H + i * .13 + .018), S.P(s * (IN - .018), d, H + i * .13 + .018), [0, 0, .1, .1], P, LIME, dir(-s, 0, 0));
    }
    S.box(B, 0, 0, 5.22, IN * 2, z1 - 5.22, d * 2 - .5, P, hex(0x5b3a26), 2, 63); for (const e of [1, -1]) { S.box(B, 0, e * (d - .20), 5.16, IN * 2, .07, .14, GL, GOLD, 2, 63); S.box(B, 0, e * (d - .20), z1 - .10, IN * 2, .07, .14, GL, GOLD, 2, 63); }
    S.box(B, 0, 0, z1, 4.80, .32, d * 2 + .04, pl, WHITE, 4, 63); S.box(B, 0, 0, 6.56, 5.02, .10, d * 2 + .30, P, WHITE, 2, 63); S.box(B, 0, 0, 6.66, 4.80, .08, d * 2 + .12, P, WHITE, 2, 63);
    S.box(B, 0, 0, 6.74, 4.48, 1.98, d * 2 - .2, pl, WHITE, 4, 15); const f = d - .1; for (const e of [1, -1]) for (const u of [-1.1, 1.1]) { S.box(B, u, e * f, 7.18, .98, .98, .10, P, WHITE, 2, 63); for (const [a, b] of [[-.2, 7.29], [.2, 7.29], [-.2, 7.69], [.2, 7.69]]) lattice(B, u + a, e * (f + .045), b, .36, .36, e); }
    for (const s of [1, -1]) { S.box(B, s * 2.24, 0, 7.18, .10, .98, .98, P, WHITE, 2, 63); S.box(B, s * 2.292, 0, 7.29, .02, .76, .76, P, INK, 2, 10); }
    // หลังคาปั้นหยาเตี้ย กระเบื้องดินเผา สันขาวปลายเชิด
    const z0 = 8.72, e0 = [2.52, 1.72], e1 = [1.30, .02], zt = 9.42, tl = L('r_china'), tc = hex(0xc56a45), C = (s, e) => S.P(s * e0[0], e * e0[1], z0 + .12), R = s => S.P(s * e1[0], 0, zt); S.box(B, 0, 0, z0, 4.9, .13, 3.3, P, WHITE, 2, 63);
    for (const e of [1, -1]) K.face(B, C(-1, e), C(1, e), R(1), R(-1), [0, 0, 2.2, .9], tl, tc, dir(0, e, 1.5)); for (const s of [1, -1]) K.face(B, C(s, 1), C(s, -1), R(s), R(s), [0, 0, 1.5, .8], tl, tc, dir(s, 0, 1.5));
    const tip = (a, b, h) => { const n = round(Math.hypot((b[0] - a[0]), (b[1] - a[1])) / .17); for (let i = 0; i < n; i++) { const t = (i + .5) / n, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t, q = (g, y, z) => S.P(u + (b[0] - a[0]) / n * g * .46 + h[0] * y, v + (b[1] - a[1]) / n * g * .46 + h[1] * y, z0 + z), c = hex([0xc56a45, 0xb65c3a, 0xd07a52][i * 5 % 3]); K.face(B, q(-1, .05, .02), q(1, .05, .02), q(.8, -.22, .34), q(-.8, -.22, .34), [0, 0, .1, .1], P, c, dir(h[0], h[1], .7)); K.face(B, q(-1, .05, .02), q(1, .05, .02), q(1, -.02, .0), q(-1, -.02, .0), [0, 0, .1, .1], P, hex(0x7a3b26), [0, -1, 0]); } };
    for (const e of [1, -1]) tip([-e0[0], e * e0[1]], [e0[0], e * e0[1]], [0, e]); for (const s of [1, -1]) tip([s * e0[0], -e0[1]], [s * e0[0], e0[1]], [s, 0]);
    for (const s of [1, -1]) for (const e of [1, -1]) K.tube(B, [[1.25, 0, 9.50], [1.75, .60, 9.18], [2.25, 1.32, 8.98], [2.52, 1.66, 9.12], [2.66, 1.80, 9.52], [2.80, 1.92, 10.0], [3.02, 2.06, 10.42]].map(([u, v, z]) => S.P(s * u, e * v, z)), [.12, .13, .15, .16, .12, .07, .015], 7, P, WHITE);
    const n = 14, M = []; for (let i = 0; i <= n; i++) { const x = -1 + 2 * i / n; M.push([x * 1.45, 9.30 + .26 * x * x + max(0, abs(x) - .82) * 1.4]); } for (let i = 0; i < n; i++) { const [a, za] = M[i], [b, zb] = M[i + 1]; for (const e of [1, -1]) K.face(B, S.P(a, e * .10, 9.25), S.P(b, e * .10, 9.25), S.P(b, e * .10, zb + .22), S.P(a, e * .10, za + .22), [0, 0, .1, .1], P, WHITE, dir(0, e, 0)); K.face(B, S.P(a, -.10, za + .22), S.P(b, -.10, zb + .22), S.P(b, .10, zb + .22), S.P(a, .10, za + .22), [0, 0, .1, .1], P, WHITE, up); if (i && i < n - 1) for (const e of [1, -1]) S.box(B, (a + b) / 2, e * .10, 9.36 + .2 * (((a + b) / 2) / 1.45) ** 2, .10, .13, .012, P, hex(0x7f8f9a), 2, 5); }
    for (const s of [1, -1]) K.tube(B, [[1.38, 9.66], [1.52, 9.92], [1.60, 10.22], [1.78, 10.62]].map(([u, z]) => S.P(s * u, 0, z)), [.13, .10, .06, .012], 7, P, WHITE);
  };
  const garden = B => {
    K.S.city.poly(B, [area], .146, L('o_terra'), hex(0xc2aaa4), 4, 4); 
    for (const [u0, u1, v0, v1] of BEDS) { G.box(B, (u0 + u1) / 2, (v0 + v1) / 2, .10, u1 - u0, .20, v1 - v0, L('f_dirt'), hex(0xcccccc), 2, 31); for (const v of [v0, v1]) for (let i = 0, m = round((u1 - u0) / .24); i < m; i++) G.box(B, u0 + (i + .5) * (u1 - u0) / m, v, .14, .215, .15 + .02 * (i % 2), .11, P, hex([0xa9683c, 0x9a5b34, 0xb67444][i * 7 % 3]), 2, 31); for (const u of [u0, u1]) for (let i = 0, m = round((v1 - v0) / .24); i < m; i++) G.box(B, u, v0 + (i + .5) * (v1 - v0) / m, .14, .11, .15 + .02 * (i % 2), .215, P, hex([0xa9683c, 0x9a5b34, 0xb67444][i * 5 % 3]), 2, 31); }
    G.box(B, SIGN[0], SIGN[1], .14, 8.5, .26, .52, L('f_conc'), hex(0x55524e), 2, 31); letters(K, B, G, 'SONGKHLA OLDTOWN', .645, .395, SIGN[1], .26, () => RED, .235);
  };
  const X = [L('x_flow'), L('x_bush')], card = (B, u, v, z, w, h, q, a, l, c) => { const x = (q & 1) * .5, y = q > 1 ? 0 : .5, uv = [x + .012, y + .012, x + .488, y + .488], du = cos(a) * w / 2, dv = sin(a) * w / 2, n = dir(-sin(a) * .4, cos(a) * .4, .9), p = [G.P(u - du, v - dv, z), G.P(u + du, v + dv, z), G.P(u + du, v + dv, z + h), G.P(u - du, v - dv, z + h)]; B.quad(...p, uv, X[l], c, 0, n); B.quad(p[1], p[0], p[3], p[2], [uv[2], uv[1], uv[0], uv[3]], X[l], c, 0, n); };
  /** เฟื่องฟ้าชมพู ม่วง ขาว แดง แถวหน้าเป็นไม้ใบเขียว */
  const flowers = B => { let q = 7; const r = () => (q = (q * 16807) % 2147483647) / 2147483647, C = [[3, 0xcccccc], [3, 0xc0a4e6], [2, 0xd6d2d0], [3, 0xd8b4d8], [2, 0xccc8cc], [3, 0xb898e8], [0, 0xd8a0a8], [3, 0xe0c0c8]]; for (const [n, [u0, u1, v0, v1]] of BEDS.entries()) { const R = 5, m = round((u1 - u0) / .34); for (let j = 0; j < R; j++) for (let i = 0; i < m; i++) { const u = u0 + .24 + (i + .5 * (j % 2) + .25 * r()) * (u1 - u0 - .48) / m, v = v0 + .22 + j * (v1 - v0 - .44) / (R - 1), leaf = (n ? j : 0) === R - 1, h = (leaf ? .27 : .34 + .07 * r()) - (n ? .02 * j : 0), [k, t] = leaf ? [r() < .7 ? 0 : 1, 0xc4ccb0] : C[Math.floor(r() * C.length)]; for (const a of [.35 + r() * .5, 1.9 + r() * .5]) card(B, u, v, .22, .56 + .1 * r(), h, k, a, +leaf, hex(t)); } } };
  const board = e => ({ F: e > 0 ? G : K.sub(G, 0, 0, 2), u: 0, v: 1.215 * k + .012, z: 5.26 * k, w: 3.16 * k, h: .86 * k, bg: '#2d2a30', fg: '#e9b94a', edge: '#8a6a2c', t: [['เมือง สงขลา', .56, .5, , 700]] });
  const fret = (g, w, h) => { g.strokeStyle = '#9fb0bb'; g.lineWidth = h * .13; g.lineCap = 'round'; const n = 13, d = w / n; for (let i = 0; i < n; i++) { const x = i * d; g.beginPath(); g.moveTo(x + d * .08, h * .72); g.lineTo(x + d * .36, h * .22); g.lineTo(x + d * .92, h * .22); g.moveTo(x + d * .08, h * .22 + h * .5); g.lineTo(x + d * .64, h * .72); g.lineTo(x + d * .92, h * .22); g.stroke(); } };
  const [x, y] = G.o(0, 0), [x2, y2] = G.o(0, 8), Lp = [[4.75, 5.6], [-3.9, 7.6]].map(p => at(...G.o(...p), DEG)), bird = at(...G.o(-4.5, 3.6), DEG);
  return [
    { x, y, big: B => { terrace(B); wing(B, 1); wing(B, -1); tower(B); garden(B); }, plates: [board(1), board(-1), ...[0, 2].map(q => ({ F: K.sub(G, 0, 0, q), u: 0, v: 1.35 * k + .012, z: 8.30 * k, w: 4.3 * k, h: .27 * k, px: 420, bg: '#f1eee6', draw: fret, t: [] }))] },
    { x: x2, y: y2, far: flowers },
    { x: x2, y: y2, far: B => { for (const F of Lp) lamppost(K, B, F, false); const T = (z, p, n, c = INK, l = P) => K.turnup(B, bird, 0, 0, z, p, n, l, c); T(.13, [[.22, 0], [.22, .12], [.15, .2], [.13, .7], [.09, .8], [.06, 1.0], [.05, 4.1], [.09, 4.15], [.09, 4.25], [0, 4.25]], 10); bird.box(B, 0, 0, 3.52, 1.25, .06, .06, P, INK, 2, 63); for (const s of [1, -1]) { const E = K.turn(bird, s * .62, 0, 0); for (const f of [1, -1]) for (let i = 0; i < 18; i++) { const a = i * PI / 9, b = (i + 1) * PI / 9, h0 = E.P(0, f, 0), h1 = E.P(0, 0, 0), h = [h0[0] - h1[0], 0, h0[2] - h1[2]], p = (r, t, v) => E.P(cos(t) * r, f * v, 3.55 + sin(t) * r); K.face(B, p(0, 0, .05), p(.30, a, .05), p(.30, b, .05), p(.30, b, .05), [0, 0, .1, .1], P, INK, h); K.face(B, p(0, 0, .06), p(.25, a, .06), p(.25, b, .06), p(.25, b, .06), [0, 0, .1, .1], P, OFF, h); } for (let i = 0; i < 18; i++) { const a = i * PI / 9, b = (i + 1) * PI / 9, p = (t, v) => E.P(cos(t) * .30, v, 3.55 + sin(t) * .30), h = dir(cos((a + b) / 2), 0, sin((a + b) / 2)); K.face(B, p(a, -.05), p(b, -.05), p(b, .05), p(a, .05), [0, 0, .1, .1], P, INK, h); } }
      // หงส์ทองบนยอดเสา
      const g = (p, r) => K.tube(B, p.map(q => bird.P(q[0], 0, 4.38 + q[1])), r, 7, GL, GOLD); g([[-.42, .52], [-.30, .30], [-.10, .16], [.12, .16], [.24, .32], [.20, .52], [.26, .66], [.40, .66]], [.02, .07, .14, .13, .07, .05, .06, .015]); for (const s of [1, -1]) K.tube(B, [[.04, .06, .24], [-.10, .22, .46], [-.34, .34, .72], [-.52, .40, .80]].map(([u, v, z]) => bird.P(u, s * v, 4.38 + z)), [.08, .07, .05, .01], 6, GL, GOLD); g([[-.02, -.12], [-.02, .1]], .03); } }
  ];
}

// ---------------------------------------------------------------- เดินขึ้นลงบันได และสิ่งกีดขวาง
const hw = SW * k, vf = VF * k, vr = (VF + RUN) * k, top = H * k;
const box = [G.o(-7, -4), G.o(7, -4), G.o(7, 4), G.o(-7, 4)], X = box.map(p => p[0]), Y = box.map(p => p[1]);
const area = ISLE.reduce((a, _, i) => i % 2 ? a : [...a, ...G.o(ISLE[i], ISLE[i + 1])], []), AX = area.filter((_, i) => i % 2 === 0), AY = area.filter((_, i) => i % 2);
export const decks = [{ x0: min(...AX), y0: min(...AY), x1: max(...AX), y1: max(...AY), at: (x, y) => inside(x, y, area) ? .146 : null }, { x0: min(...X), y0: min(...Y), x1: max(...X), y1: max(...Y), at(x, y) { const [u, v] = local(G, x, y), a = abs(v); if (a > vr || abs(u) > 6.6 * k || a > vf && abs(u) > hw + .1) return null; return a <= vf ? top : top * (vr - a) / (vr - vf); } }];
export const solid = [
  ...[1, -1].flatMap(e => [1, -1].flatMap(s => line(G, [[s * hw, e * vr], [s * hw, e * vf], [s * 6.6 * k, e * vf]], 2.2, .12))), ...[1, -1].flatMap(s => [...line(G, [[s * 6.6 * k, vf], [s * 6.6 * k, -vf]], 2.2, .12), ...line(G, [[s * (IN + .1) * k, -vf], [s * (IN + .1) * k, vf]], 6, .12)]),
  ...BEDS.flatMap(([a, b, c, d]) => slab(G, a, c, b, d, .5)), ...line(G, [[SIGN[0] - 4.1, SIGN[1]], [SIGN[0] + 4.1, SIGN[1]]], 1.0, .16), ...[[4.75, 5.6], [-3.9, 7.6], [-4.5, 3.6]].flatMap(([u, v]) => line(G, [[u, v], [u + .01, v]], 3, .2))
];
const yard = (x, y) => { const [u, v] = local(G, x, y); return inside(x, y, area) || abs(u) < 7 && abs(v) < 4.4 || abs(u) < 5 && v > 0 && v < 26; };
export const keep = { prop: (x, y) => !yard(x, y), tree: (x, y) => !yard(x, y) && (() => { const [u, v] = local(G, x, y); return !(abs(u) < 11 && v > -8 && v < 27); })() };
