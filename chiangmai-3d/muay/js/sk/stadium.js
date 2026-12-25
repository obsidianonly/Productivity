// สนามกีฬาติณสูลานนท์: อัฒจันทร์ประธานด้านถนนราชดำเนิน กล่องสีแดงคาดกระจก หลังคายื่นเอียงบนเสารูปตัววี ลานอิฐลายข้าวหลามตัด
// ผังมาจากแผนที่ รูปด้านหน้าปั้นตามภาพถ่ายที่ผู้เล่นส่งมาเป็นแบบ (ไม่ได้ใช้ภาพในเกม)
import { hex } from '../../../game/js/buf.js';
import { at, line, slab, local, WHITE, STONE } from './kit.js';

export const F = at(531.4, -171, 193.75), E = at(639.9, -128.55, 195.6);     // v+ = หน้าสนาม (ตะวันตก), u+ = ใต้
const RED = hex(0xc0392b), BLUE = hex(0x2f62a8), GREY = hex(0xb9b7b0), LIGHT = hex(0xeceae4), MAST = [[-60, -34], [58, -36], [-60, -128], [58, -130]], POSTS = [-27.5, -16.5, -5.5, 5.5, 16.5, 27.5], { cos, sin, PI, hypot, abs } = Math;

export function stadium(K) {
  const L = K.L, P = K.P, red = L('s_red'), glass = L('s_glass'), louvre = L('s_louvre'), conc = L('w_plain_b'), up = z => [0, z, 0], strut = (B, a, b, r, c) => K.tube(B, [a, b], r, 6, P, c);
  /** แผ่นหลังคาเอียง: จาก (v0,z0) ถึง (v1,z1) หนา t */
  const sheet = (B, F, u0, u1, v0, z0, v1, z1, t, top, under) => { const A = F.P(u0, v0, z0), D = F.P(u1, v0, z0), C = F.P(u1, v1, z1), G = F.P(u0, v1, z1), dn = p => [p[0], p[1] - t, p[2]], w = u1 - u0, d = hypot(v1 - v0, z1 - z0); K.face(B, A, D, C, G, [0, 0, w / 2, d / 2], L('r_metal'), top, up(1)); K.face(B, dn(A), dn(D), dn(C), dn(G), [0, 0, w / 2, d / 2], L('r_metal'), under, up(-1)); for (const [p, q, h] of [[A, D, v0 - v1], [G, C, v1 - v0]]) { const a = F.P(0, 0, 0), b = F.P(0, h, 0); K.face(B, dn(p), dn(q), q, p, [0, 0, w / 2, .1], P, GREY, [b[0] - a[0], 0, b[2] - a[2]]); } for (const [p, q, h] of [[A, G, -1], [D, C, 1]]) { const a = F.P(0, 0, 0), b = F.P(h, 0, 0); K.face(B, dn(p), dn(q), q, p, [0, 0, d / 2, .1], P, GREY, [b[0] - a[0], 0, b[2] - a[2]]); } };
  /** อัฒจันทร์ขั้นบันได: แถวบนสุดชิด v0 ลงไปทาง s */
  const seats = (B, F, u0, u1, v0, z0, s, n, run, rise, cols) => { const w = u1 - u0; for (let i = 0; i < n; i++) { const z = z0 - i * rise, vv = v0 + s * run * (i + .5); F.box(B, (u0 + u1) / 2, vv, Math.max(0, z - rise - .15), w, z - Math.max(0, z - rise - .15), run, L('f_conc'), hex(0xc4c0b6), 2, 31); const m = Math.round(w / 9), q = w / m; for (let k = 0; k < m; k++) F.box(B, u0 + (k + .5) * q, vv - s * run * .12, z, q - 1.2, .34, .42, P, cols[(k + (i >> 2)) % cols.length], 2, 31); } };
  const big = B => {
    // ชั้นล่างร่นเข้าไป: กระจกกลาง พื้นชั้นลอย เสาหน้าโคนดำ
    for (const [a, b, l, c] of [[-29, -13, L('u_gov'), GREY], [-13, 13, glass, LIGHT], [13, 29, L('u_gov'), GREY]]) K.wall(B, F, [a, -4.2], [b, -4.2], 0, 5, l, c, 4, 1.4);
    F.box(B, 0, -2.6, 3.0, 58, .34, 3.4, P, LIGHT); F.box(B, 0, -1.0, 3.3, 58, .75, .10, P, LIGHT); for (const u of POSTS) { F.box(B, u, -.7, 0, .75, 1.5, .75, P, hex(0x3b4048), 2, 31); F.box(B, u, -.7, 1.5, .62, 3.6, .62, P, LIGHT, 2, 31); }
    // กล่องแดง คาดกระจกเขียวฟ้า
    const box = (z0, z1, l, c, o) => { for (const [p, q, n] of [[[-29, o], [29, o], 14], [[29, o], [29, -8.5], 2], [[-29, -8.5], [-29, o], 2]]) F.wall(B, p, q, z0, z1, l, c, n, Math.max(.4, (z1 - z0) / 3.3)); }; box(5, 7, red, RED, 0); box(7, 10.7, glass, LIGHT, -.12); box(10.7, 15.2, red, RED, 0); F.box(B, 0, -4.2, 4.86, 58, .16, 8.6, P, hex(0x9c958a)); K.wall(B, F, [29, -8.5], [-29, -8.5], 8, 13.4, L('u_glass'), LIGHT, 4, 1.4);
    sheet(B, F, -34.5, 34.5, 6.4, 16.9, -8.5, 13.6, .42, hex(0xc9c6be), hex(0xd8d2c4)); sheet(B, F, -34.5, 34.5, -8.5, 13.6, -25.5, 17, .42, hex(0xc9c6be), hex(0xd8d2c4)); for (const u of [-34, -28.5, -23, -17.5, -12, -6.5, 0, 6.5, 12, 17.5, 23, 28.5, 34]) for (const [v0, z0, v1, z1] of [[6.2, 16.4, -8.5, 13.1], [-8.5, 13.1, -25, 16.5]]) strut(B, F.P(u, v0, z0), F.P(u, v1, z1), .14, GREY);
    for (const u of POSTS) for (const e of [1, -1]) strut(B, F.P(u, .1, 4.6), F.P(u + e * 3.1, 5.9, 16.45), .13, RED); for (const u of [-30, -15, 0, 15, 30]) strut(B, F.P(u, -9.4, 8), F.P(u, -17, 14.9), .16, GREY);
    // ปีกอัฒจันทร์สองข้าง: ครีบตั้งขาวสลับเทา
    for (const [a, b, vf] of [[-46.8, -29, -5.2], [29, 48.8, -8.4]]) { K.wall(B, F, [a, vf], [b, vf], 3.4, 10, louvre, hex(0xf4f4f2), 4, 2); K.wall(B, F, [a, vf - 1.6], [b, vf - 1.6], 0, 3.4, L('u_gov'), GREY); for (let u = a + 1; u < b; u += 4.4) F.box(B, u, vf - .4, 0, .6, 3.4, .6, P, hex(0x3b4048), 2, 15); F.box(B, (a + b) / 2, vf - 1, 3.25, b - a, .25, 2.2, P, LIGHT); const o = a < 0 ? a : b; for (const s of [1, -1]) F.wall(B, s > 0 ? [o, vf] : [o, -9], s > 0 ? [o, -9] : [o, vf], 0, 10, conc, GREY, 1, 3); F.box(B, (a + b) / 2, (vf - 9) / 2, 9.95, b - a, .2, 9 + vf + .4, P, GREY); }
    seats(B, F, -46.8, 48.8, -8.6, 9.2, -1, 15, .98, .56, [BLUE, BLUE, hex(0xd8d4c8), BLUE]); for (const u of [-46.9, 48.9]) for (const s of [1, -1]) for (let i = 0; i < 15; i++) F.box(B, u, -8.6 - .98 * (i + .5), 0, .2, 9.6 - i * .56, .98, conc, GREY, 3, 10), s > 0 && 0;
    // อัฒจันทร์ฝั่งทะเล
    seats(B, E, -25.4, 25.4, -9.8, 5.4, 1, 10, .98, .46, [BLUE, hex(0xc0392b), hex(0xe0a93e)]); K.wall(B, E, [25.6, -10], [-25.6, -10], 0, 6.4, conc, GREY, 4, 2); for (const u of [-25.5, 25.5]) for (let i = 0; i < 10; i++) E.box(B, u, -9.8 + .98 * (i + .5), 0, .2, 5.8 - i * .46, .98, conc, GREY, 3, 10);
    // เสาไฟสนาม
    for (const [u, w] of MAST) { K.turnup(B, F, u, w, 0, [[.55, 0], [.42, 14], [.28, 31]], 10, P, hex(0xc9ccd0)); const a = Math.atan2(-80 - w, -1 - u), q = K.turn(F, u, w, a - PI / 2); q.box(B, 0, .3, 28.6, 5.2, 3.6, .22, P, hex(0x8d949b)); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) q.box(B, -2.15 + i * .86, .52, 28.85 + j * .85, .56, .56, .3, P, hex(0xfaf8ef)); }
  };
  const flat = (B, pts, l, c, y = .02, k = 1, bias = 3) => { const q = pts.map(([u, v]) => F.P(u, v, y)), d = hypot(pts[1][0] - pts[0][0], pts[1][1] - pts[0][1]) / k, e = hypot(pts[2][0] - pts[1][0], pts[2][1] - pts[1][1]) / k, [a, b, g, h] = q, n = (b[0] - a[0]) * (h[2] - a[2]) - (b[2] - a[2]) * (h[0] - a[0]) < 0; n ? B.quad(a, b, g, h, [0, 0, d, e], l, c, bias, [0, 1, 0]) : B.quad(b, a, h, g, [0, 0, d, e], l, c, bias, [0, 1, 0]); };
  const strip = (B, a, b, w = .14) => { const d = hypot(b[0] - a[0], b[1] - a[1]), x = (b[1] - a[1]) / d * w / 2, y = -(b[0] - a[0]) / d * w / 2; flat(B, [[a[0] + x, a[1] + y], [b[0] + x, b[1] + y], [b[0] - x, b[1] - y], [a[0] - x, a[1] - y]], P, WHITE, .03, 1, 5); };
  const mid = B => {
    // ลานอิฐหน้าสนาม: พื้นแดง แผ่นข้าวหลามตัดสีครีมขอบส้ม
    const pv = L('f_paver'), M = 11.4; for (let i = -4; i < 4; i++) for (let j = 0; j < 3; j++) { const u = (i + .5) * M, w = 13 + (j + .5) * M; flat(B, [[u - M / 2, w - M / 2], [u + M / 2, w - M / 2], [u + M / 2, w + M / 2], [u - M / 2, w + M / 2]], pv, hex((i + j) & 1 ? 0xb48c80 : 0xad8375), .015, 2, 2); for (const [r, c, y] of [[4.7, 0xc8a57e, .02], [4.1, 0xcfc9bb, .025]]) flat(B, [[u, w - r], [u + r, w], [u, w + r], [u - r, w]], pv, hex(c), y, 2, y > .02 ? 4 : 3); }
    // เส้นสนามฟุตบอลและเสาประตู
    const cu = -1, cv = -80, X = 49, Y = 32, G = (a, b) => [cu + a, cv + b]; for (const [a, b] of [[[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]], [[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]], [[0, -Y], [0, Y]]]) strip(B, G(...a), G(...b)); for (const s of [1, -1]) for (const [d, h] of [[16.5, 20.15], [5.5, 9.16]]) { strip(B, G(s * X, -h), G(s * (X - d), -h)); strip(B, G(s * (X - d), -h), G(s * (X - d), h)); strip(B, G(s * (X - d), h), G(s * X, h)); } for (let k = 0; k < 40; k++) strip(B, G(9.15 * cos(k * PI / 20), 9.15 * sin(k * PI / 20)), G(9.15 * cos((k + 1) * PI / 20), 9.15 * sin((k + 1) * PI / 20)));
    for (const s of [1, -1]) { for (const w of [-3.66, 3.66]) F.box(B, cu + s * X, cv + w, 0, .12, 2.5, .12, P, WHITE, 2, 15); F.box(B, cu + s * X, cv, 2.44, .12, .12, 7.4, P, WHITE); }
    // รั้วเตี้ยหน้าอาคาร เสาธง พุ่มไม้
    for (const [a, b] of [[-44, -8], [-4, 44]]) { for (const z of [.35, .85]) F.box(B, (a + b) / 2, 11.6, z, b - a, .07, .07, P, hex(0x7a4a34)); for (let u = a; u <= b; u += 2) F.box(B, u, 11.6, 0, .10, 1.0, .10, P, hex(0x7a4a34), 2, 31); }
    K.flag(B, F, -6, 9.4, 0, 9.5, 1.9, .05); for (const u of [-24, 15, 30]) { K.turnup(B, F, u, 9.4, 0, [[.05, 0], [.035, 7]], 6, P, hex(0xe8e6e0)); F.box(B, u + .62, 9.4, 5.9, 1.2, .85, .03, P, hex(0x7a4aa0)); } for (let i = 0; i < 9; i++) K.bush(B, F, -26 + i * 6.4 + (i % 2), 3.6 + (i % 3) * .6, 0, .95, 1.1, i % 2 ? 0xa9a83a : 0x5f8a3a);
  };
  const plates = [{ F, u: -.5, v: .07, z: 11.35, w: 17, h: 2.7, bg: '#c04438', fg: '#f6f2ea', t: [['สนามกีฬาติณสูลานนท์', .44, .30, , 700, .58, .80], ['องค์การบริหารส่วนจังหวัดสงขลา', .28, .74, , 600, .58, .80]], draw: (g, w, h) => { g.fillStyle = g.strokeStyle = '#f6f2ea'; const x = w * .085, y = h * .5, r = h * .36; g.lineWidth = h * .035; g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.beginPath(); g.arc(x, y, r * .72, 0, 7); g.fill(); g.fillStyle = '#c04438'; g.beginPath(); g.moveTo(x - r * .45, y + r * .3); g.quadraticCurveTo(x, y - r * .1, x + r * .45, y + r * .3); g.lineTo(x, y - r * .5); g.fill(); } }];
  void STONE; return [{ x: 531, y: -171, big, mid, plates }];
}
export const gone = [391, 1024, 759, 3730, 6312];
export const solid = [
  ...slab(F, -29, -8.6, 29, -4.2, 13), ...POSTS.flatMap(u => slab(F, u - .4, -1.1, u + .4, -.3, 5)), ...slab(F, -46.8, -23.4, -29, -5.2, 9), ...slab(F, 29, -23.4, 48.8, -8.4, 9), ...line(F, [[-29, -23.4], [29, -23.4]], 1.2),
  ...slab(E, -25.6, -10, 25.6, 0, 5), ...MAST.flatMap(([u, v]) => slab(F, u - .5, v - .5, u + .5, v + .5, 20)), ...line(F, [[-44, 11.6], [-8, 11.6]], 1), ...line(F, [[-4, 11.6], [44, 11.6]], 1), ...[-1, 1].flatMap(s => [-3.66, 3.66].flatMap(w => slab(F, -1 + s * 49 - .1, -80 + w - .1, -1 + s * 49 + .1, -80 + w + .1, 2.4))),
];
const front = (x, y) => { const [u, v] = local(F, x, y); return abs(u) < 52 && v > -26 && v < 48; }, field = (x, y) => { const [u, v] = local(F, x, y); return abs(u + 1) < 54 && v < -44 && v > -116; }, east = (x, y) => { const [u, v] = local(E, x, y); return abs(u) < 27 && v < 1 && v > -11; };
export const keep = { prop: (x, y, kind) => kind === 'pole' || !(front(x, y) || field(x, y) || east(x, y)), tree: (x, y) => !(front(x, y) || field(x, y) || east(x, y)), palms: [[-50, 6, 92], [-53, 1, 104], [-57, 7, 88], [-55, 12, 98], [-60, 2, 110], [-62, 10, 95], [55, 4, 90], [59, -1, 100]].map(([u, v, h]) => { const p = F.o(u, v); return [Math.round(p[0] * 10), Math.round(p[1] * 10), h, Math.round(h * .30), 5]; }) };
