// ลานแหลมสมิหลา: ศาลาแปดเหลี่ยมหลังคาแดง (ขึ้นได้สี่ทาง เดินเข้าไปข้างในได้) และลานอิฐลายวงกลมกับแถบคลื่น
// ขนาดศาลา ตำแหน่งวงกลม และสี วัดจากภาพถ่ายที่ผู้ใช้ส่งให้เทียบกับแผนที่ ฝั่งที่ภาพไม่เห็นทำให้เข้าชุดกัน
import { hex, cross } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { at, line, slab, local, inside, WHITE, ORB } from './kit.js';

const { PI, sin, cos, hypot, atan2, min, max, floor, round, abs } = Math;
export const SALA = [315.59, 729.4];
const [CX, CY] = SALA, S8 = sin(PI / 8), C8 = cos(PI / 8), FLOOR = .91, OUT = 7.0, TOP = 5.42, COL = 5.17, EAVE = 6.35;
const side = R => R * S8, ap = R => R * C8, FACE = Array.from({ length: 8 }, (_, k) => at(CX, CY, 47.5 + 45 * k));     // ด้านคู่ = มีบันได
const V0 = ap(OUT), V1 = ap(TOP), RUN = (V0 - V1) / 5, RISE = FLOOR / 6;
/** ขอบลาน (เส้นทางเดินรอบลานในแผนที่) */
export const LOOP = [320, 756, 326, 754, 331, 751, 336, 747, 339, 742, 342, 736, 342, 730, 342, 724, 340, 718, 337, 713, 332, 708, 327, 705, 318, 703, 309, 703, 304, 706, 301, 707, 294, 713, 290, 721, 289, 730, 290, 739, 295, 747, 302, 753, 311, 756];
const BROWN = hex(0x3a302a), LACE = hex(0x2f2723), IVORY = hex(0xeeebe3), MARBLE = hex(0xdcd9d1), PAVE = .03;

/** รูปหลายเหลี่ยมในระนาบ หันออกตาม h พร้อมพิกัดลายของแต่ละจุด */
export function sheet(B, P, UV, l, c, h, bias = 0) {
  let n = cross(P[0], P[1], P[2]); const back = n[0] * h[0] + n[1] * h[1] + n[2] * h[2] < 0; if (back) n = n.map(v => -v); B.need(P.length, P.length * 3); const k = B.n;
  P.forEach((p, i) => B.v(p[0], p[1], p[2], ...n, ...UV[i], l, c, bias)); for (let i = 1; i + 1 < P.length; i++) back ? B.tri(k, k + i + 1, k + i) : B.tri(k, k + i, k + i + 1);
}
/** คานตรงจาก a ถึง b (จุดในฉาก) วางบนผิวที่ตั้งฉากกับ n: กว้าง w หนา th */
export function beam(K, B, a, b, n, w, th, l, c, k = 2) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = hypot(...d) || 1, s = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]].map(v => v / L * w / 2);
  const p = (q, e, t) => q.map((v, i) => v + s[i] * e + n[i] * th * t), A = [p(a, -1, 1), p(a, 1, 1), p(b, 1, 1), p(b, -1, 1)], Z = [p(a, -1, 0), p(a, 1, 0), p(b, 1, 0), p(b, -1, 0)], neg = v => v.map(x => -x);
  K.face(B, A[0], A[1], A[2], A[3], [0, 0, w / k, L / k], l, c, n); K.face(B, Z[1], A[1], A[2], Z[2], [0, 0, th / k, L / k], l, c, s); K.face(B, Z[0], A[0], A[3], Z[3], [0, 0, th / k, L / k], l, c, neg(s)); K.face(B, Z[0], Z[1], A[1], A[0], [0, 0, w / k, th / k], l, c, neg(d)); K.face(B, Z[3], Z[2], A[2], A[3], [0, 0, w / k, th / k], l, c, d);
}
/** แผ่นลายโปร่งมองเห็นสองด้าน */
export function lattice(B, a, b, c, d, uv, l, col) { B.quad(a, b, c, d, uv, l, col); B.quad(b, a, d, c, [uv[2], uv[1], uv[0], uv[3]], l, col); }

// ---------------------------------------------------------------- ลาน: วงกลมแต่ละวง [x, y, กลุ่ม] แถบคลื่นสีเทาฟ้าไหลระหว่างกลุ่ม
const HALF = [[305.80, 728.61, 3], [308.24, 722.45, 3], [308.65, 733.88, 3], [309.05, 740.01, 3], [301.03, 733.98, 1], [302.42, 739.73, 1], [300.76, 723.56, 2], [295.6, 728.7, 2], [294.4, 735.6, 1], [294.0, 722.0, 2], [297.6, 716.4, 2], [304.2, 716.6, 4], [311.5, 716.6, 3], [301.0, 710.3, 4], [308.0, 710.6, 4], [297.2, 743.8, 1], [305.2, 746.2, 5], [311.8, 747.6, 5]];
const CIRCLES = [...HALF, ...HALF.map(([x, y, g]) => [2 * CX - x, y, g === 3 ? 3 : g + 5]), [CX, 743.4, 3], [CX, 709.2, 3], [CX, 753.2, 5]];
const ringPts = []; for (let i = 0; i < LOOP.length; i += 2) ringPts.push([LOOP[i], LOOP[i + 1]]);
/** ระยะจาก (x, y) ไปตามทิศ (dx, dy) ถึงขอบลาน */
const edge = (x, y, dx, dy) => { let t = 99; ringPts.forEach((a, i) => { const b = ringPts[(i + 1) % ringPts.length], ex = b[0] - a[0], ey = b[1] - a[1], q = dx * ey - dy * ex; if (abs(q) < 1e-9) return; const u = ((a[0] - x) * ey - (a[1] - y) * ex) / q, w = ((a[0] - x) * dy - (a[1] - y) * dx) / q; if (u > 0 && w >= 0 && w <= 1) t = min(t, u); }); return t; };
const TERRA = hex(0xa67f73), TAN = hex(0xc0b6a6), BLUE = hex(0x93a0ab), GREY = hex(0x7a7b80), DGREY = hex(0x6b6c71);
function paving(K, B) {
  const l = K.L('k_pave'), N = 36, up = (x, y, dz) => [x, land.at(x, y) + PAVE + dz, -y];
  const ring = (x, y, r0, r1, c, dz, bias, n = N) => { const m = max(1, round(PI * ((typeof r0 === 'number' ? r0 : 3) + (typeof r1 === 'number' ? r1 : 3.4)))), k = B.n; B.need((n + 1) * 2, n * 6); for (let i = 0; i <= n; i++) { const a = i / n * 2 * PI, u = i / n * m, R = typeof r0 === 'number' ? r0 : r0[i % n], Q = typeof r1 === 'number' ? r1 : r1[i % n]; for (const r of [R, Q]) { const p = up(x + cos(a) * r, y + sin(a) * r, dz); B.v(...p, 0, 1, 0, u, r, l, c, bias); } } for (let i = 0; i < n; i++) { const a = k + i * 2; B.tri(a, a + 1, a + 2); B.tri(a + 1, a + 3, a + 2); } };
  const mid = [CX, 729.6]; for (let i = 0; i < ringPts.length; i++) { const a = ringPts[i], b = ringPts[(i + 1) % ringPts.length], P = [mid, a, b].map(p => up(...p, 0)); sheet(B, P, [mid, a, b].map(p => [p[0], p[1]]), l, BLUE, [0, 1, 0], 5); }
  const W = 1.02; for (const [x, y, g] of CIRCLES) {
    const raw = Array.from({ length: N }, (_, i) => { const ex = cos(i / N * 2 * PI), ey = sin(i / N * 2 * PI); let R = min(5.4, edge(x, y, ex, ey) - .75); for (const [p, q, h] of CIRCLES) { const dx = p - x, dy = q - y, dd = dx * dx + dy * dy; if (dd < .01 || dd > 196) continue; const e = ex * dx + ey * dy, w = h === g ? 0 : W; if (w + e > 0) R = min(R, (dd - w * w) / (2 * (w + e))); } return R; });
    const R = raw.map((r, i) => max(.05, min(r, (raw[(i + N - 1) % N] + 2 * r + raw[(i + 1) % N]) / 4))), cut = v => R.map(r => min(r, v)), full = min(...R) > 2.15;
    if (full) { ring(x, y, 0, .8, GREY, .008, 7); ring(x, y, .8, 1.6, GREY, .008, 7); ring(x, y, 1.6, 2.12, TERRA, .008, 7); ring(x, y, 2.12, cut(3.0), TAN, .008, 7); ring(x, y, cut(3.0), cut(4.1), TAN, .008, 7); ring(x, y, cut(4.1), R, TAN, .008, 7); }
    else { ring(x, y, 0, cut(1.6), GREY, .008, 7); ring(x, y, cut(1.6), cut(2.12), TERRA, .008, 7); ring(x, y, cut(2.12), R, TAN, .008, 7); }
  }
  ring(CX, CY, OUT - .5, 7.85, DGREY, .016, 9, 56); ring(CX, CY, 7.85, 8.9, BLUE, .016, 9, 56);
}

// ---------------------------------------------------------------- ศาลา
export function sala(K) {
  const P = K.P, L = K.L, dir = F => { const a = F.P(0, 0, 0), b = F.P(0, 1, 0); return [b[0] - a[0], 0, b[2] - a[2]]; }, UP = [0, 1, 0], DOWN = [0, -1, 0];
  const band = (B, F, R0, z0, R1, z1, l, c, k, h) => sheet(B, [F.P(-side(R0), ap(R0), z0), F.P(side(R0), ap(R0), z0), F.P(side(R1), ap(R1), z1), F.P(-side(R1), ap(R1), z1)], [[-side(R0) / k, 0], [side(R0) / k, 0], [side(R1) / k, hypot(ap(R0) - ap(R1), z1 - z0) / k], [-side(R1) / k, hypot(ap(R0) - ap(R1), z1 - z0) / k]], l, c, h);
  const body = B => {
    paving(K, B); const slate = L('k_slate'), red = hex(0x643f3b), tile = L('k_tile'), RT = hex(0x9e4a3f), wood = L('k_wood'), R0 = 6.88, z0 = .13, z1 = .82, sl = hypot(ap(R0) - ap(TOP), z1 - z0), sv = (ap(R0) - ap(TOP)) / sl, cv = (z1 - z0) / sl;
    FACE.forEach((F, k) => {
      const h = dir(F), n = [h[0] * cv, sv, h[2] * cv], S = (u, t, o = 0) => { const p = F.P(u, ap(R0) - t * sv, z0 + t * cv); return p.map((v, i) => v + n[i] * o); }, half = t => side(R0) - t * sv * (S8 / C8), open = k % 2 === 0;
      // ฐาน: ขอบล่างขาว ผนังลาดกรอบขาว แผ่นหินแดง
      band(B, F, OUT, -.3, OUT, z0, P, IVORY, 2, h); band(B, F, OUT, z0, R0, z0, P, IVORY, 2, UP); band(B, F, R0, z0, TOP, z1, P, IVORY, 2, n); band(B, F, TOP + .05, z1, TOP + .05, FLOOR, P, WHITE, 2, h); band(B, F, TOP + .05, FLOOR, TOP - .12, FLOOR, P, WHITE, 2, UP); band(B, F, TOP - .12, FLOOR, 0, FLOOR, L('f_conc'), hex(0xb9b1a6), 2, UP);
      const panel = (u0, u1, w0, w1) => { const t0 = .07, t1 = sl - .16, q = .17, a = t => u0 + (w0 - u0) * t / sl, b = t => u1 + (w1 - u1) * t / sl, A = [[a(t0), t0], [b(t0), t0], [b(t1 - q), t1 - q], [b(t1) - q * .75, t1 - q * .75], [b(t1) - q, t1], [a(t1) + q, t1], [a(t1) + q * .75, t1 - q * .75], [a(t1 - q), t1 - q]]; sheet(B, A.map(([u, t]) => S(u, t, .004)), A.map(([u, t]) => [u / 1.6 + k * .37, t / 1.6 + .2]), slate, red, n, 3); A.forEach((p, i) => { const e = A[(i + 1) % A.length]; beam(K, B, S(...p), S(...e), n, .05, .035, P, IVORY); }); };
      if (open) { for (const s of [1, -1]) { const a = [1.52, half(0) - .23], b = [1.16, half(sl) - .23]; s > 0 ? panel(a[0], a[1], b[0], b[1]) : panel(-a[1], -a[0], -b[1], -b[0]); } } else panel(-half(0) + .23, half(0) - .23, -half(sl) + .23, half(sl) - .23);
      for (const s of [1, -1]) beam(K, B, S(s * (half(0) - .10), 0), S(s * (half(sl) - .10), sl), n, .20, .05, P, IVORY);
      if (open) {                                                     // บันไดหินขาว 6 ขั้น มีแก้มสองข้าง
        for (let i = 1; i <= 5; i++) { const v = V0 - RUN * (i - .5), w = 2 * (.90 + .40 * (5.4 - i) / 5), z = RISE * i; F.box(B, 0, v, -.2, w, z + .2 - .04, RUN, P, hex(0xbdb9b1), 2, 1); F.box(B, 0, v + .015, z - .04, w, .04, RUN + .03, P, MARBLE, 2, 49); }
        F.box(B, 0, V1 - .01, RISE * 5, 1.8, RISE - .04, .06, P, hex(0xbdb9b1), 2, 1); F.box(B, 0, V1 - .10, RISE * 6 - .04, 1.72, .045, .30, P, MARBLE, 2, 49);
        for (const s of [1, -1]) { const a = F.P(s * 1.32, V0 + .10, .03), b = F.P(s * .95, V1 - .02, FLOOR + .06); beam(K, B, a, b, n, .24, .20, P, WHITE); F.box(B, s * 1.32, V0 + .06, -.2, .25, .46, .16, P, WHITE, 2, 31); }
      }
      // เสา หัวเสาไม้ฉลุ คาน เพดาน ชายคา
      { const u = -side(COL), v = ap(COL); K.turnup(B, F, u, v, FLOOR, [[.20, 0], [.20, .10], [.155, .16], [.145, 3.10], [.17, 3.16], [.17, 3.36]], 12, P, IVORY, PI / 12, false); }
      const wv = ap(COL), hs = side(COL); F.box(B, 0, wv, 4.24, 2 * hs + .06, .27, .15, P, BROWN, 2, 63);
      band(B, F, EAVE, 4.50, COL - .06, 4.50, wood, hex(0x5e5046), 1.1, DOWN); band(B, F, COL - .06, 4.44, 0, 4.44, wood, hex(0x5b4d42), 1.3, DOWN);
      band(B, F, EAVE, 4.42, EAVE, 4.70, P, BROWN, 2, h); band(B, F, EAVE - .05, 4.70, EAVE - .05, 4.42, P, BROWN, 2, [-h[0], 0, -h[2]]); band(B, F, EAVE + .07, 4.62, EAVE + .07, 4.86, P, hex(0x443830), 2, h); band(B, F, EAVE + .07, 4.62, EAVE, 4.62, P, BROWN, 2, DOWN);
      { const R = 6.52, zb = 4.84, zt = 8.06, a = F.P(-side(R), ap(R), zb), b = F.P(side(R), ap(R), zb), c = F.P(0, 0, zt), s = hypot(ap(R), zt - zb), m = hypot(ap(R), zt - zb), nn = [h[0] * (zt - zb) / m, ap(R) / m, h[2] * (zt - zb) / m]; sheet(B, [a, b, c], [[-side(R) / 2, 0], [side(R) / 2, 0], [0, s / 2]], tile, RT, nn); band(B, F, R, zb - .05, R, zb, P, hex(0x7d3b33), 2, h); band(B, F, R, zb - .05, EAVE, zb - .05, P, BROWN, 2, DOWN);
        const H = [], rad = []; for (let i = 0; i <= 26; i++) { const t = i / 26, r = (R + .03) * (1 - t); H.push(F.P(-side(r), ap(r), zb + (zt - zb) * t + .035)); rad.push(i % 2 ? .115 : .085); } K.tube(B, H, rad, 6, P, hex(0x97463b)); }
    });
    const o = at(CX, CY, 0); K.turnup(B, o, 0, 0, 7.92, [[.36, 0], [.34, .12], [.20, .20], [.23, .30], [.13, .42], [.115, .52], [.075, .95], [.03, 1.40], [0, 1.42]], 12, P, IVORY);
  };
  /** ลูกกรงปูนปั้น เสาหัวบัว ลายฉลุชายคา ม้านั่ง ลายไม้บนเพดาน */
  const detail = B => {
    const lace = L('x_lace'), v = ap(COL), hs = side(COL), iron = hex(0x24262a), wd = hex(0x7a5236);
    const rail = (F, u0, u1, n) => { const m = (u0 + u1) / 2, w = u1 - u0; F.box(B, m, v, FLOOR + .10, w, .09, .13, P, IVORY, 2, 63); F.box(B, m, v, FLOOR + .74, w, .07, .12, P, IVORY, 2, 63); F.box(B, m, v, FLOOR + .81, w, .09, .21, P, WHITE, 2, 63); for (let i = 0; i < n; i++) K.turnup(B, F, u0 + w * (i + .5) / n, v, FLOOR + .19, [[.050, 0], [.030, .06], [.058, .17], [.052, .24], [.024, .34], [.034, .44], [.050, .50], [.050, .55]], 6, P, IVORY); for (const e of [.2, .8]) F.box(B, u0 + w * e, v, FLOOR, .16, .10, .12, P, IVORY, 2, 15); };
    FACE.forEach((F, k) => {
      if (k % 2) rail(F, -hs + .14, hs - .14, 15); else for (const s of [1, -1]) { s > 0 ? rail(F, 1.05, hs - .14, 4) : rail(F, -hs + .14, -1.05, 4); F.box(B, s * .95, v, FLOOR - .05, .21, 1.0, .21, P, WHITE, 2, 31); F.box(B, s * .95, v, FLOOR + .95, .27, .07, .27, P, WHITE, 2, 63); K.turnup(B, F, s * .95, v, FLOOR + 1.02, ORB(.115), 10, P, IVORY); }
      { const R = EAVE - .02, a = side(R), y = ap(R), n = round(2 * a / .88); lattice(B, F.P(-a, y, 4.14), F.P(a, y, 4.14), F.P(a, y, 4.44), F.P(-a, y, 4.44), [0, 0, n, .9995], lace, LACE); }
      { const n = round(2 * hs / 1.2); lattice(B, F.P(-hs, v, 3.90), F.P(hs, v, 3.90), F.P(hs, v, 4.26), F.P(-hs, v, 4.26), [0, 0, n, .9995], lace, LACE); for (const s of [1, -1]) K.blade(B, F, s * (hs - .13), v, 3.62, -s, 0, [[0, 0], [.07, .10], [.10, .30], [.24, .46], [.46, .54], [.50, .64], [0, .64]], .05, P, LACE); }
      // ไม้คิ้วบนเพดาน: เส้นจากกลาง และข้าวหลามตัดซ้อน
      const bat = (u0, a0, u1, a1) => beam(K, B, F.P(u0, a0, 4.44), F.P(u1, a1, 4.44), DOWN, .07, .03, P, hex(0x2c2521)); bat(-hs, v, 0, 0); for (const [q, r] of [[.92, .50], [.66, .30]]) for (const s of [1, -1]) bat(0, v * q, s * side(COL) * (q + r) / 2, v * (q + r) / 2); bat(-side(COL) * .5, v * .5, side(COL) * .5, v * .5);
      if (k % 2) { const y = v - .62; for (const s of [1, -1]) { for (const [q, z, w, t] of [[.20, 0, .045, .42], [-.20, 0, .045, .42], [0, .40, .46, .045], [.22, .40, .045, .48]]) F.box(B, s * .72, y + q, FLOOR + z, .045, t, w, P, iron, 2, 63); } for (let i = 0; i < 4; i++) F.box(B, 0, y - .17 + i * .115, FLOOR + .445, 1.56, .03, .095, P, wd, 2, 63); for (let i = 0; i < 3; i++) F.box(B, 0, y + .225 + i * .018, FLOOR + .56 + i * .12, 1.56, .095, .03, P, wd, 2, 63); }
    });
  };
  /** ขอบนั่งปูนขาวริมลานฝั่งตะวันตกเฉียงเหนือ และป้ายประกาศ */
  const EDGE = [[289.2, 727], [290.2, 739], [295.2, 746.8], [299.2, 750.2]];
  const kerb = B => { for (let i = 0; i + 1 < EDGE.length; i++) { const [x0, y0] = EDGE[i], [x1, y1] = EDGE[i + 1], d = hypot(x1 - x0, y1 - y0), F = at((x0 + x1) / 2, (y0 + y1) / 2, atan2(y1 - y0, x1 - x0) * 180 / PI - 90); F.box(B, 0, 0, -.2, d + .2, .54, .36, P, IVORY, 2, 31); F.box(B, 0, 0, .34, d + .3, .08, .46, P, WHITE, 2, 63); } };
  const SF = K.at(334.4, 736.6, 226), post = B => { for (const s of [1, -1]) SF.box(B, s * .95, -.05, -.2, .06, 1.75, .06, P, hex(0x2b2d30), 2, 63); SF.box(B, 0, -.03, .52, 2.44, 1.1, .035, P, hex(0xe9ecee), 2, 63); };
  const T = [['แหลมสมิหลา', .25, .20, '#b3262c', 700], ['โปรดช่วยกันรักษาความสะอาด', .13, .45, '#1d4f9c'], ['ระวังคลื่นลมแรงในฤดูมรสุม', .13, .64, '#1d4f9c'], ['LAEM SAMILA, SONGKHLA', .10, .84, '#1d4f9c']];
  return [{ x: CX, y: CY, big: body, mid: B => { detail(B); kerb(B); post(B); }, plates: [{ F: SF, v: 0, z: .54, w: 2.4, h: 1.05, bg: '#f7f8f8', edge: '#c1272d', t: T }] }];
}

// ---------------------------------------------------------------- เดินได้ตรงไหน สูงเท่าไร
const D8 = FACE.map(F => { const a = F.o(0, 0), b = F.o(0, 1); return [b[0] - a[0], b[1] - a[1]]; });
export const decks = [
  { x0: 288, y0: 702, x1: 343, y1: 757, at: (x, y) => inside(x, y, LOOP) ? land.at(x, y) + PAVE + .01 : null },
  { x0: CX - 7, y0: CY - 7, x1: CX + 7, y1: CY + 7, at: (x, y) => { let k = 0, m = -1; D8.forEach((d, i) => { const q = d[0] * (x - CX) + d[1] * (y - CY); if (q > m) { m = q; k = i; } }); if (m <= V1 + .02) return FLOOR; if (k % 2 || m > V0 + .02) return null; const [u] = local(FACE[k], x, y); return abs(u) < 1.35 ? RISE * (5 - floor((m - V1) / RUN * .999)) : null; } },
];
export const solid = [
  ...FACE.flatMap((F, k) => { const a = side(OUT) - .03, v = V0 - .02, c = side(COL), w = ap(COL); return k % 2 ? [...line(F, [[-a, v], [a, v]], .8, .05), ...line(F, [[-c, w], [c, w]], 1.7, .06)] : [1, -1].flatMap(s => [...line(F, [[s * a, v], [s * 1.36, v], [s * 1.0, V1], [s * 1.0, w]], .8, .05), ...line(F, [[s * c, w], [s * 1.0, w]], 1.7, .06)]); }),
  ...FACE.flatMap((F, k) => k % 2 ? slab(F, -.8, ap(COL) - .92, .8, ap(COL) - .3, 1.75) : []),
  ...[[289.2, 727], [290.2, 739], [295.2, 746.8]].flatMap((p, i) => [[...p, ...[[290.2, 739], [295.2, 746.8], [299.2, 750.2]][i], .2, .45]]), [333.7, 735.9, 335.1, 737.3, .06, 1.6],
];
export const gone = [73];
const clear = (x, y) => hypot(x - CX, y - CY) > 11 && !inside(x, y, LOOP);
export const keep = { prop: (x, y) => !inside(x, y, LOOP), tree: clear, palms: [[3113, 7485, 121, 50, 5], [3202, 7409, 114, 48, 5], [2976, 7256, 125, 52, 5], [3375, 7455, 106, 44, 5], [3392, 7185, 118, 47, 5], [2925, 7125, 110, 46, 5]] };
void slab;
