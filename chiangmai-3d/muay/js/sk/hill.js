// ยอดเขาตังกวน: พระเจดีย์หลวงกับลานกำแพงแก้ว ซุ้มสี่ทิศ ประภาคาร ศาลาพระวิหารแดง บันไดนาค และลิฟต์ขึ้นเขา
// ตำแหน่งและความสูงของเขามาจากแผนที่ รูปทรงปั้นตามลักษณะที่เห็นในภาพถ่ายสาธารณะ ไม่ได้วัดจากของจริง
import { hex } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { STEPS } from './keys.js';
import { at, line, slab, local, ORB, WHITE, STONE } from './kit.js';

const { hypot, max, min, round, PI, sin, cos } = Math, C = [-413.5, 196.2], TOP = 82.64, DEG = 97, U = 7.7, V = 15.8;
export const F = at(...C, DEG), LIGHT = [-417.4, 218.6];
const LIFT = [[-262.5, 261.5], [-386.5, 228]], STONEW = hex(0xf0ebdf), BRICK = hex(0x93493a), BROWN = hex(0x9a7a62), GOLDC = hex(0xe0a93e, 1), GL = [251, 1, 251, 1];
/** จุดตามแนว p ทุกระยะ d เมตร: [x, y, ทิศ x, ทิศ y, ระยะ] */
const walk = (p, d) => { const o = []; let left = 0, s = 0; for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, c, e] = p.slice(i, i + 4), L = hypot(c - a, e - b); if (L < 1e-6) continue; const ux = (c - a) / L, uy = (e - b) / L; for (; left < L; left += d) o.push([a + ux * left, b + uy * left, ux, uy, s + left]); left -= L; s += L; } return o; };

export function hill(K) {
  const L = K.L, P = K.P, G = K.at(...C, DEG, TOP), Z = (x, y) => land.at(x, y);
  const chedi = B => {
    const sq = (w, z, h, c = STONEW) => G.box(B, 0, 0, z, w, h, w, P, c, 2, 31);
    for (const [w, z, h] of [[9.6, 0, .55], [9.2, .55, .22], [8.4, .77, 1.35], [9.0, 2.12, .2], [8.0, 2.32, .24], [7.4, 2.56, .9], [7.9, 3.46, .18], [7.0, 3.64, .22]]) sq(w, z, h);
    K.turnup(B, G, 0, 0, 3.86, [[3.35, 0], [3.35, .22], [3.05, .34], [3.05, .62], [3.25, .74], [3.25, .92], [2.92, 1.04], [2.92, 1.30], [3.08, 1.40], [3.08, 1.58], [2.72, 1.72], [2.62, 1.95]], 32, P, STONEW);          // มาลัยเถา
    K.turnup(B, G, 0, 0, 5.80, [[2.62, 0], [2.58, .35], [2.44, .95], [2.30, 1.55], [2.20, 2.15], [2.10, 2.65], [1.92, 3.10], [1.60, 3.46], [1.15, 3.68], [.90, 3.74]], 32, P, STONEW);                             // องค์ระฆัง
    K.turnup(B, G, 0, 0, 7.55, [[2.33, 0], [2.36, .05], [2.27, .52], [2.22, .56]], 32, GL, GOLDC);                                                                                                                    // ผ้าทองห่มองค์พระ
    G.box(B, 0, 0, 9.48, 1.75, .72, 1.75, P, STONEW, 2, 31); G.box(B, 0, 0, 10.2, 2.0, .16, 2.0, P, STONEW, 2, 63); for (let i = 0; i < 8; i++) K.turnup(B, G, .62 * cos(i * PI / 4), .62 * sin(i * PI / 4), 10.36, [[.10, 0], [.10, .55]], 6, P, STONEW);
    const ring = [[.86, 0], [.86, .12]]; for (let i = 0; i < 13; i++) { const r = .80 - i * .052, z = .14 + i * .26; ring.push([r, z], [r + .05, z + .10], [r, z + .20]); } K.turnup(B, G, 0, 0, 10.9, ring, 20, GL, GOLDC); K.turnup(B, G, 0, 0, 14.4, [[.13, 0], [.16, .2], [.09, .5], [.05, 1.5], [.09, 1.62], [0, 1.95]], 10, GL, GOLDC);
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.turnup(B, G, a * 3.9, b * 3.9, 3.0, [[.42, 0], [.42, .3], [.34, .4], [.30, .85], [.16, 1.05], [.05, 2.1]], 10, P, STONEW);
  };
  const gate = (B, u, v, q) => {                            // ซุ้มประตูขาวขอบแดงเลือดหมู ยอดแหลมทรงเจดีย์
    const g = K.sub(G, u, v, q); for (const s of [1, -1]) { g.box(B, s * 1.15, 0, 0, .75, 2.7, 1.3, P, STONEW, 2, 31); g.box(B, s * 1.15, .67, .25, .42, 2.1, .05, P, BRICK); g.box(B, s * 1.15, -.67, .25, .42, 2.1, .05, P, BRICK); K.turnup(B, g, s * 1.54, 0, 1.55, [[0, 0]], 3, P, BRICK); }
    g.box(B, 0, 0, 2.7, 3.5, .28, 1.65, P, STONEW); g.box(B, 0, 0, 2.98, 2.9, .5, 1.4, P, BRICK); g.box(B, 0, 0, 3.48, 3.1, .16, 1.6, P, STONEW); K.turnup(B, g, 0, 0, 3.64, [[.95, 0], [.95, .16], [.72, .26], [.66, .75], [.42, 1.1], [.26, 1.2], [.22, 1.5], [.05, 2.5], [0, 2.7]], 14, P, STONEW);
    for (const s of [1, -1]) K.turnup(B, g, s * 1.25, 0, 3.64, [[.26, 0], [.22, .3], [.06, .9]], 8, P, STONEW);
  };
  const lighthouse = B => {
    const g = K.at(...LIGHT, 200, TOP); g.box(B, 0, 0, 0, 4.6, .4, 4.6, P, STONEW, 2, 31); K.turnup(B, g, 0, 0, .4, [[2.0, 0], [2.0, .3], [1.75, .4], [1.35, 6.6], [1.62, 6.8], [2.05, 7.0], [2.05, 7.18]], 20, P, WHITE); for (const z of [1.2, 4.4]) K.turnup(B, g, 0, 0, z, [[1.72 - z * .058, 0], [1.72 - z * .058, .16]], 20, P, BRICK);
    g.box(B, 0, 1.66, .4, .95, 2.0, .3, P, hex(0x5a3a26)); for (const z of [3.4, 5.4]) g.box(B, 0, 1.75 - z * .062, z, .5, .8, .2, P, hex(0x2c3a40)); K.turnup(B, g, 0, 0, 7.58, [[1.0, 0], [1.0, .5]], 12, P, WHITE); K.turnup(B, g, 0, 0, 8.08, [[.92, 0], [.92, 1.25]], 12, L('u_glass'), hex(0xdfe9ea)); K.turnup(B, g, 0, 0, 8.4, [[.32, 0], [.36, .3], [.32, .6]], 10, P, hex(0xfff3c4));
    K.turnup(B, g, 0, 0, 9.33, [[.05, 0], [1.25, 0], [1.22, .1], [.95, .5], [.42, .85], [.16, .95], [.2, 1.12], [0, 1.3]], 16, P, hex(0xb23b2c)); for (let i = 0; i < 16; i++) { const a = i * PI / 8; K.turnup(B, g, 1.92 * cos(a), 1.92 * sin(a), 7.58, [[.025, 0], [.025, .85]], 4, P, WHITE); } K.turnup(B, g, 0, 0, 8.40, [[1.95, 0], [1.95, .05]], 20, P, WHITE);
  };
  const lift = B => {                                       // รางลิฟต์เอียงสองเส้นบนเสา วางตามไหล่เขา
    const [[x0, y0], [x1, y1]] = LIFT, d = hypot(x1 - x0, y1 - y0), N = 28, h = []; for (let i = 0; i <= N; i++) { const t = i / N; h.push(Z(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t) + 1.5); } h[0] = 10.9; h[N] = 80.6;
    for (let k = 0; k < 40; k++) { const o = [...h]; for (let i = 1; i < N; i++) h[i] = max(o[i], (o[i - 1] + o[i + 1]) / 2 - .02); } for (let k = 0; k < 6; k++) for (let i = 1; i < N; i++) h[i] = max(h[i], (h[i - 1] + h[i + 1]) / 2);
    const F = at(x0, y0, Math.atan2(y1 - y0, x1 - x0) * 180 / PI), w = i => i / N * d, red = hex(0xb7402f), con = hex(0xc9c5bb); const seg = (u, wd, dz, t, c) => { for (let i = 0; i < N; i++) { const A = F.P(u - wd / 2, w(i), h[i] + dz), D = F.P(u + wd / 2, w(i), h[i] + dz), E = F.P(u + wd / 2, w(i + 1), h[i + 1] + dz), H = F.P(u - wd / 2, w(i + 1), h[i + 1] + dz), dn = p => [p[0], p[1] - t, p[2]], k = [0, 0, 1, .2]; K.face(B, A, D, E, H, k, P, c, [0, 1, 0]); K.face(B, dn(A), dn(D), dn(E), dn(H), k, P, c, [0, -1, 0]); for (const [p, q, s] of [[A, H, -1], [D, E, 1]]) { const a = F.P(0, 0, 0), b = F.P(s, 0, 0); K.face(B, dn(p), dn(q), q, p, k, P, c, [b[0] - a[0], 0, b[2] - a[2]]); } } };
    for (const u of [-1.05, 1.05]) { seg(u, .42, 0, .62, con); seg(u, .10, .14, .14, hex(0x5b6066)); } for (let i = 1; i < N; i += 2) { const q = F.o(0, w(i)), g = Z(...q); F.box(B, 0, w(i), h[i] - .7, 2.9, .3, .4, P, con); if (h[i] - g > .9) for (const u of [-1.05, 1.05]) F.box(B, u, w(i), g - .5, .42, h[i] - g - .1, .42, P, con, 2, 15); }
    for (const [t, c] of [[.34, red]]) { const i = round(t * N), z = h[i] + .55, v = w(i); F.box(B, 0, v, h[i] + .1, 2.7, .55, 3.4, P, hex(0x4a5056)); F.box(B, 0, v, z, 2.7, .75, 3.3, P, c); F.box(B, 0, v, z + .75, 2.6, 1.35, 3.2, L('s_glass'), hex(0xe8f0f0), 3); F.box(B, 0, v, z + 2.1, 2.8, .22, 3.5, P, WHITE); }
  };
  const big = B => { chedi(B); lighthouse(B); for (const [u, v, q] of [[0, V, 0], [U, 0, 3], [0, -V, 2], [-U, 0, 1]]) gate(B, u, v, q); };
  const rail = B => {
    const g = 1.95, c = STONEW; for (const [a, b] of [[[-U, V], [-g, V]], [[g, V], [U, V]], [[-U, -V], [-g, -V]], [[g, -V], [U, -V]], [[-U, -V], [-U, -g]], [[-U, g], [-U, V]], [[U, -V], [U, -g]], [[U, g], [U, V]]]) K.rail(B, G, [a, b], .06, .95, c, .36, .15);
    const t = L('f_brick'), y = .035; for (const [u0, v0, u1, v1] of [[-U, -V, U, V]]) K.face(B, G.P(u0, v0, y), G.P(u1, v0, y), G.P(u1, v1, y), G.P(u0, v1, y), [0, 0, (u1 - u0) / 1.6, (v1 - v0) / 1.6], t, hex(0xc07058), [0, 1, 0]);
    G.box(B, 0, 0, 0, U * 2 + .7, .06, .35, P, c); for (const s of [1, -1]) { G.box(B, 0, s * V, 0, U * 2 + .5, .07, .5, P, c); G.box(B, s * U, 0, 0, .5, .07, V * 2, P, c); }
    const br = hex(0x8c6a34), bell = (u, v, z, r) => K.turnup(B, G, u, v, z, [[r, 0], [r * .94, r * .15], [r * .72, r * .9], [r * .62, r * 1.5], [r * .3, r * 1.85], [.03, r * 1.95], [.03, r * 2.4]], 14, P, br);
    for (const s of [1, -1]) { for (let i = 0; i < 5; i++) bell(s * 5.9, -11.5 + i * 1.15, .95, .28); for (const w of [-12.2, -6.3]) G.box(B, s * 5.9, w, .06, .2, 1.75, .2, P, hex(0x6b3a28), 2, 31); G.box(B, s * 5.9, -9.25, 1.62, .16, .14, 6.2, P, hex(0x6b3a28)); }
    { const q = K.sub(G, 0, 11.2); for (const s of [1, -1]) K.column(B, q, s * 1.25, 0, .06, 2.7, .2, c, 10); q.box(B, 0, 0, 2.76, 3.3, .3, .7, P, c); K.thai(B, q, { len: 3.4, half: .7, z: 3.06, tan: 1.1, over: .3, tiers: 0, col: hex(0xa24a38), orn: GOLDC }); bell(0, 11.2, 1.35, .52); }            // ซุ้มระฆังใหญ่
    for (const s of [1, -1]) { K.flag(B, G, s * 9.2, 18.5, .0, 8.5, 1.5, .05); } for (const [u, v] of [[-4.4, 0], [4.4, 0]]) { const q = G; q.box(B, u * 1.42, v, .06, .8, .8, 1.5, P, STONEW, 2, 31); for (const e of [-.5, 0, .5]) K.turnup(B, G, u * 1.42, v + e, .86, [[.05, 0], [.05, .22], [0, .28]], 6, P, hex(0xd9a441)); }
    for (const w of [21, 27]) for (const s of [-1, 1]) K.globe(B, G, s * 6, w, 0, 2.6, .2);
  };
  /** บันไดคนขึ้นเขา: ลูกขั้นสีน้ำตาล ขอบขาว เสาหัวกลมสองข้าง */
  const stair = r => { const out = [], half = r.w / 2, P0 = walk(r.p, .44), M = walk(r.p, 5.2), H = P0.map(q => Z(q[0], q[1])); const cut = 60, flat = j => j < 0 || j + 1 >= H.length || Math.abs(H[j + 1] - H[j]) < .012;
    for (let a = 0; a < P0.length; a += cut) { const part = P0.slice(a, a + cut); out.push({ x: part[0][0], y: part[0][1], mid: B => { part.forEach((q, i) => { const h0 = H[a + i], h1 = H[min(H.length - 1, a + i + 1)], g = at(q[0], q[1], Math.atan2(q[3], q[2]) * 180 / PI), up = h1 >= h0, z = max(h0, h1), r0 = Math.abs(h1 - h0); if (r0 < .012) return; g.box(B, 0, .22, z - r0 - .10, half * 2 - .3, r0 + .16, .44, L('f_stone'), BROWN, 2, 16 + (up ? 4 : 1) + (flat(a + i + (up ? 1 : -1)) ? up ? 1 : 4 : 0)); }); } }); }
    out.push({ x: r.p[0], y: r.p[1], mid: B => { for (const [i, q] of M.entries()) { const g = at(q[0], q[1], Math.atan2(q[3], q[2]) * 180 / PI), n = M[i + 1]; for (const s of [1, -1]) { const p = g.o(s * half, 0), h = Z(...p); g.box(B, s * half, 0, h - .3, .36, 1.35, .36, P, STONEW, 2, 31); K.turnup(B, g, s * half, 0, h + 1.05, ORB(.17), 9, P, STONEW); if (n && n[4] - q[4] < 6 && (n[2] * q[2] + n[3] * q[3]) > .8) { const e = at(n[0], n[1], Math.atan2(n[3], n[2]) * 180 / PI).o(s * half, 0), k = Z(...e), W = .11, A = [p[0], h + .62, -p[1]], D = [e[0], k + .62, -e[1]], dn = v => [v[0], v[1] - .95, v[2]], nx = -(e[1] - p[1]) / 5.2 * W, ny = (e[0] - p[0]) / 5.2 * W, o = (v, t) => [v[0] + nx * t, v[1], v[2] - ny * t]; for (const t of [1, -1]) K.face(B, o(dn(A), t), o(dn(D), t), o(D, t), o(A, t), [0, 0, 2, .4], P, STONEW, [nx * t, 0, -ny * t]); K.face(B, o(A, 1), o(D, 1), o(D, -1), o(A, -1), [0, 0, 2, .1], P, STONEW, [0, 1, 0]); } } } } });
    return out; };
  const foot = B => {                                       // พญานาคเชิงบันไดด้านถนนราชดำเนินใน
    const [a, b, c, d] = STEPS[2].p, an = Math.atan2(b - d, a - c) * 180 / PI, g = K.at(a, b, an, Z(a, b)), len = 9, q = g.o(0, -len), rise = Z(...q) - Z(a, b), T = Object.create(K.T); for (const s of [-1, 1]) T.naga(B, (u, v, z) => g.P(v, u, z), -len, rise + .55, .4, .35, s * 2.75, 1.5, hex(0x3f8a5c)); for (const s of [-1, 1]) g.box(B, s * 2.75, .3, 0, .9, .5, 2.2, P, STONEW, 2, 31);
  };
  const st = K.at(-252.6, 262.6, 10.5, Z(-250, 262)), apes = B => { let k = 0; for (const [x, y, d] of [[-191, 149, 40], [-188.5, 151, 200], [-194, 147.5, 120], [-186, 146, 300], [-196, 152, 10], [-190, 143, 80], [-183, 150, 180]]) K.place(B, k++ % 3 ? 'apeA' : 'apeB', x, y, Z(x, y), d, 1.15); };
  const prow = K.at(-489.2, 155.15, 23.9, 61.5);
  return [{ x: C[0], y: C[1], big, mid: rail }, { x: -330, y: 243, big: lift }, ...STEPS.filter(r => r.p.length > 4).flatMap(stair), { x: STEPS[2].p[0], y: STEPS[2].p[1], mid: foot }, { x: -191, y: 149, near: apes },
    { x: st.o(0, 0)[0], y: st.o(0, 0)[1], plates: [{ F: st, v: .75, z: 4.6, w: 6.4, h: 1.2, bg: '#1d4f8f', fg: '#ffffff', edge: '#dfe8f5', t: [['สถานีลิฟต์เขาตังกวน', .44, .36, , 700], ['TANG KUAN HILL LIFT STATION', .22, .75]] }] }, { x: -505, y: 147, plates: [{ F: prow, v: .12, z: 3.5, w: 4.4, h: .8, bg: '#7d1f18', fg: '#f3cf6e', edge: '#f3cf6e', t: [['ศาลาพระวิหารแดง', .55, .5, , 700]] }] }];
}
export const gone = [1, 39, 189];
export const marks = { 188: { fl: 1, wall: 4.6, tan: .62, rc: 1, paint: 0x9e5c4a, skin: ['g_arcade', 1, 'g_arcade', 1], all: 1 }, 129: { paint: 0xf4f1ea, skin: ['s_glass', 1, 'u_gov', 1], all: 1, rc: 8 }, 316: { paint: 0xf4f1ea, skin: ['s_glass', 1, 's_glass', 1], all: 1 }, 326: { paint: 0xf4efe2, skin: ['g_arcade', 1, 'u_gov', 1], all: 1 }, 6806: { paint: 0xf4efe2, skin: ['u_vent', 1, 'u_vent', 1], fl: 1, wall: 3.4, all: 1 }, 7086: { paint: 0xf4efe2, skin: ['u_gov', 1, 'u_gov', 1], fl: 1, wall: 3.4 } };
export const solid = [...slab(F, -4.8, -4.8, 4.8, 4.8, 12), ...[[[-U, V], [-1.9, V]], [[1.9, V], [U, V]], [[-U, -V], [-1.9, -V]], [[1.9, -V], [U, -V]], [[-U, -V], [-U, -1.9]], [[-U, 1.9], [-U, V]], [[U, -V], [U, -1.9]], [[U, 1.9], [U, V]]].flatMap(l => line(F, l, 1.05, .16)), ...[[0, V, 1], [0, -V, 1], [U, 0, 0], [-U, 0, 0]].flatMap(([u, v, h]) => [-1, 1].flatMap(s => h ? slab(F, u + s * 1.15 - .38, v - .65, u + s * 1.15 + .38, v + .65, 3) : slab(F, u - .65, v + s * 1.15 - .38, u + .65, v + s * 1.15 + .38, 3))),
  ...slab(at(...LIGHT, 200), -2.3, -2.3, 2.3, 2.3, 8), ...[1, -1].flatMap(s => slab(F, s * 5.9 - .3, -12.3, s * 5.9 + .3, -6.2, 1.6)), ...[-1.25, 1.25].flatMap(u => slab(F, u - .25, 10.95, u + .25, 11.45, 3)), ...slab(F, -.5, 10.7, .5, 11.7, 1.4)];
const near = (x, y, p, r) => { for (let i = 0; i + 3 < p.length; i += 2) { const [a, b, c, d] = p.slice(i, i + 4), L = (c - a) ** 2 + (d - b) ** 2 || 1, t = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / L)); if (hypot(x - a - (c - a) * t, y - b - (d - b) * t) < r) return true; } return false; };
const free = (x, y) => { const [u, v] = local(F, x, y); return Math.abs(u) < 12 && v > -20 && v < 30; };
export const keep = { prop: (x, y) => !free(x, y), tree: (x, y) => !(free(x, y) || near(x, y, LIFT.flat(), 4.6) || STEPS.some(r => near(x, y, r.p, r.w / 2 + 1.1))) };
void STONE;
