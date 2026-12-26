// ศาลจังหวัดสงขลา: ตึกยาวสีขาวสามชั้น หลังคาไทยกระเบื้องน้ำตาลปั้นลมขาว มุขกลางหกเสาติดครุฑทอง ปีกหน้าจั่วซ้อนสองข้าง
// ขนาดผังมาจากแผนที่ รูปทรงปั้นตามภาพถ่ายที่ผู้เล่นส่งมาเป็นแบบ (ไม่ได้ใช้ภาพในเกม)
import { hex } from '../../../game/js/buf.js';
import { garuda } from '../marks-cm.js';
import { at, line, slab, local, inside, WHITE, STONE } from './kit.js';

export const F = at(669.4, -480.3, 106.05), RAPHI = at(592.6, -456.6, 146.4);   // u+ = ตะวันตก, v+ = หน้าศาล (เหนือ)
const TILE = hex(0x7e5546), WALL = hex(0xf6f4ee), WINGS = [[38.2, 1], [-40.3, -1]], v = u => 51.8 + (66.7 - u) / 132.8 * 2.3;
const GATES = [[22, 3.2], [-22, 3.2]], SIGN = [2, 7.6];
/** แนวรั้วโปร่งด้านถนน เว้นประตูและป้ายชื่อ */
const runs = () => { const cut = [...GATES, SIGN].map(([u, w]) => [u - w, u + w]).sort((a, b) => a[0] - b[0]), o = []; let a = -66; for (const [p, q] of cut) { o.push([a, p]); a = q; } o.push([a, 66.4]); return o; };

export function court(K) {
  const L = K.L, P = K.P, low = L('c_breeze', 1, 'c_breeze', 1), band = L('c_band'), wing = L('c_wing', 1, 'c_wing', 1), plain = L('w_plain_b');
  const shelf = (B, F, u0, u1, v0, d, z) => F.box(B, (u0 + u1) / 2, v0 + d / 2, z - .10, u1 - u0, .22, d, P, WALL);
  const big = B => {
    // ปีกกลาง: สองชั้นล่างบล็อกช่องลมสลับหน้าต่าง ชั้นบนกระจกยาว ชายคาปูนคั่นชั้น
    for (const [a, b, vv, s] of [[-34, -5.8, 0, 1], [5.8, 32, 0, 1], [-34, -5.8, -11.7, -1], [5.8, 32, -11.7, -1]]) { const p = s > 0 ? [a, vv] : [b, vv], q = s > 0 ? [b, vv] : [a, vv]; K.wall(B, F, p, q, 0, 8, low, WALL, 4, 2); K.wall(B, F, p, q, 8, 12, band, WALL, 4); for (const z of [8, 12]) shelf(B, F, a, b, s > 0 ? vv : vv - (z > 8 ? 1.2 : .8), z > 8 ? 1.2 : .8, z); }
    for (const [u, e] of WINGS) {
      const l = u - 6.2, r = u + 6.2; K.wall(B, F, [l, 8.8], [r, 8.8], 0, 12, plain, WALL, 3, 3); K.wall(B, F, [r, -30.8], [l, -30.8], 0, 12, wing, WALL, 4, 3);
      for (const s of [1, -1]) { const a = u + s * 6.2, p = s > 0 ? [a, 8.8] : [a, -30.8], q = s > 0 ? [a, -30.8] : [a, 8.8]; K.wall(B, F, p, q, 0, 8, low, WALL, 4, 2); K.wall(B, F, p, q, 8, 12, band, WALL, 4); for (const z of [8, 12]) F.box(B, a + s * .55, -11, z - .10, 1.1, .22, 41.6, P, WALL); }
      for (const z of [0, 4, 8]) { K.wall(B, F, [u - 2.9, 10.5], [u + 2.9, 10.5], z, z + 4, L('c_wing'), WALL, 6); for (const s of [1, -1]) { K.wall(B, F, s > 0 ? [u + 2.9, 10.5] : [u - 2.9, 8.8], s > 0 ? [u + 2.9, 8.8] : [u - 2.9, 10.5], z, z + 4, plain, WALL, 2); F.box(B, u + s * 4.7, 8.80, z + 2.7, 2.1, .85, .06, L('u_glass'), WALL, 4, 1); } F.box(B, u, 9.5, z + 3.9, z ? 14.6 : 7, .22, z ? 2.9 : 2.3, P, WALL); }
      const G = K.sub(F, u, -10.6, 1), J = K.sub(F, u, 4.6, 1); K.thai(B, G, { len: 41.6, half: 6.2, z: 12.3, tan: 1.02, over: 1.3, tiers: 0, col: TILE, orn: WHITE, gable: (B, G, a, d, h, z, zt) => K.face(B, G.P(a + d * .1, -1.6, z + 1.2), G.P(a + d * .1, 1.6, z + 1.2), G.P(a + d * .1, .9, zt - 2.6), G.P(a + d * .1, -.9, zt - 2.6), [0, 0, 1, 1], L('u_glass'), WALL, hint(G, d)) });
      K.thai(B, J, { len: 15.2, half: 3.0, z: 12.2, tan: 1.02, over: 1.0, tiers: 0, col: TILE, orn: WHITE, ends: [1], gable: (B, G, a, d, h, z, zt) => { K.face(B, G.P(a + d * .1, -2.4, z + .15), G.P(a + d * .1, 2.4, z + .15), G.P(a + d * .1, .25, zt - .95), G.P(a + d * .1, -.25, zt - .95), [0, 0, 2, 1], L('u_glass'), WALL, hint(G, d)); for (const s of [-1.6, 0, 1.6]) G.box(B, a + d * .12, s, z + .15, .06, 2.5 - Math.abs(s) * 1.1, .10, P, WALL); } });
      const a = e > 0 ? 44.4 : -52.6, b = e > 0 ? 49.7 : -46.5; K.room(B, F, a, -11.8, b, 0, 0, 11, plain, WALL, 4, 3); F.box(B, (a + b) / 2, -5.9, 11, b - a + .8, .3, 12.6, P, WALL); for (const z of [1.3, 5.3, 8.7]) F.box(B, e > 0 ? b + .02 : a - .02, -5.9, z, .06, 1.5, 3.4, L('u_glass'), WALL, 3, 10);
    }
    K.room(B, F, -5.8, -30.9, 5.8, -11.7, 0, 12, wing, WALL, 4, 3); for (const z of [8, 12]) F.box(B, 0, -21.8, z - .10, 13.4, .22, 19.6, P, WALL);
    // หลังคาปีกกลาง ยกสูงขึ้นอีกตับเหนือมุข
    K.thai(B, K.sub(F, -1, -5.85), { len: 68, half: 5.85, z: 12.2, tan: 1.02, over: 1.25, tiers: 0, col: TILE, ends: [] });
    K.thai(B, K.sub(F, 0, -5.85), { len: 25, half: 5.85, z: 13.5, tan: 1.02, over: 1.25, tiers: 0, col: TILE, orn: WHITE });
    // มุขกลาง: เสาสูงสองชั้นหกต้น ระเบียงชั้นสาม หน้าจั่วซ้อน ครุฑ
    K.room(B, F, -5.8, -1, 5.8, 3.3, 0, 8, L('g_glass_a', 1, 'u_glass', 1), WALL, 4, 2); K.room(B, F, -5.8, -1, 5.8, 3.3, 8, 12, L('c_wing'), WALL, 4); F.box(B, 0, 4.7, 7.9, 15.4, .34, 6.0, P, WALL); F.box(B, 0, 2, 12.0, 13.6, .3, 6.4, P, WALL);
    for (const u of [-6.4, -3.9, -1.5, 1.5, 3.9, 6.4]) K.column(B, F, u, 6.6, .75, 7.15, .36, WALL, 12); K.rail(B, F, [[-7.4, 2.4], [-7.4, 7.4], [7.4, 7.4], [7.4, 2.4]], 8.24, .95, WALL, .5);
    K.steps(B, F, 0, 5.6, 14.2, .75, 5, .42); F.box(B, 0, 3.4, 0, 14.2, .75, 4.6, L('f_stone'), STONE, 2, 31); F.box(B, 0, 4.9, 12.2, 9.2, 1.25, .5, P, WALL);
    K.thai(B, K.sub(F, 0, -13.2, 1), { len: 36.4, half: 5.9, z: 12.5, tan: 1.08, over: 1.3, tiers: 0, col: TILE, orn: WHITE }); K.thai(B, K.sub(F, 0, 2.4, 1), { len: 8.4, half: 4.2, z: 13.0, tan: 1.06, over: .95, tiers: 0, col: TILE, orn: WHITE, ends: [1] }); garuda(B, F, 6.08, 14.75, 1.15, P);
    // เสาวิทยุขาวแดงหลังอาคาร
    for (let i = 0; i < 12; i++) for (const [a, b] of [[-.5, -.4], [.5, -.4], [0, .5]]) F.box(B, -14 + a * (1 - i * .05), -44 + b * (1 - i * .05), i * 3, .13, 3, .13, P, hex(i % 2 ? 0xf2efe8 : 0xc23a2c), 2, 15); for (let i = 1; i < 24; i++) F.box(B, -14, -44, i * 1.5, 1, .06, .8, P, hex(0xcfc6bc), 2, 15);
  };
  const mid = B => {
    // ป้ายหินแกรนิตดำในกรอบปูนทรงจั่ว
    const q = K.sub(F, 2, v(2), 0), c = hex(0xb9b2a6); for (const s of [1, -1]) { q.box(B, s * 7.35, 0, 0, .5, 2.55, .75, P, c); const A = s > 0 ? [7.7, 2.5] : [-7.7, 2.5]; for (const [y, h] of [[.38, 1], [-.38, -1]]) K.face(B, q.P(A[0], y, A[1] - .32), q.P(0, y, 3.62), q.P(0, y, 4.0), q.P(A[0], y, A[1] + .06), [0, 0, 3, .2], P, c, dir(q, h)); K.face(B, q.P(A[0], .38, A[1] + .06), q.P(0, .38, 4), q.P(0, -.38, 4), q.P(A[0], -.38, A[1] + .06), [0, 0, 3, .3], P, c, [0, 1, 0]); K.face(B, q.P(A[0], .38, A[1] - .32), q.P(0, .38, 3.62), q.P(0, -.38, 3.62), q.P(A[0], -.38, A[1] - .32), [0, 0, 3, .3], P, c, [0, -1, 0]); K.face(B, q.P(A[0], .38, A[1] - .32), q.P(A[0], -.38, A[1] - .32), q.P(A[0], -.38, A[1] + .06), q.P(A[0], .38, A[1] + .06), [0, 0, .3, .2], P, c, hint(q, s)); K.face(B, q.P(s * 7.1, .20, 2.2), q.P(0, .20, 2.2), q.P(0, .20, 3.72), q.P(s * 7.1, .20, 2.45), [0, 0, 1, .1], P, hex(0x14161a), dir(q, 1)); K.face(B, q.P(s * 7.1, -.20, .5), q.P(0, -.20, .5), q.P(0, -.20, 3.72), q.P(s * 7.1, -.20, 2.45), [0, 0, 2, 1], P, c, dir(q, -1)); }
    q.box(B, 0, .55, 0, 15.6, .55, 1.1, L('t_brick'), hex(0xb0644a), 1.6); for (let i = 0; i < 26; i++) K.bush(B, q, -7.2 + i * .58, .75, .5, .32, .38, 0x6f9a48); for (let i = 0; i < 60; i++) K.turnup(B, q, -7.3 + i * .247, .75 + Math.sin(i * 5) * .28, .80 + (i % 3) * .04, [[0, 0], [.08, .06], [0, .13]], 5, P, hex(i % 4 ? 0xf6f2ec : 0xb765b0));
    // รั้วบล็อกโปร่งขาวบนฐานอิฐแดง
    for (const [a, b] of runs()) { const n = Math.max(1, Math.round((b - a) / 3)), R = K.turn(F, a, v(a), Math.atan2(v(b) - v(a), b - a)), d = Math.hypot(b - a, v(b) - v(a)), w = d / n; R.box(B, d / 2, 0, 0, d, .5, .34, L('t_brick'), hex(0xb0644a), 1.6, 31); for (let i = 0; i < n; i++) { const m = (i + .5) * w; R.box(B, m, 0, .5, w, .12, .16, P, WALL); R.box(B, m, 0, 1.78, w, .12, .18, P, WALL); for (let j = 0; j < 4; j++) if (j) R.box(B, m, 0, .56 + j * .305, w, .09, .13, P, WALL, 2, 63); for (let k = 0; k <= 5; k++) R.box(B, i * w + k * w / 5, 0, .5, k % 5 ? .10 : .24, k % 5 ? 1.3 : 1.62, k % 5 ? .13 : .26, P, WALL, 2, 31); } K.hedge(B, R, 0, -1.0, d, -1.0, 0, .85, .8); }
    for (const [u, w] of GATES) for (const s of [1, -1]) F.box(B, u + s * w, v(u), 0, .6, 2.4, .6, P, WALL, 2, 31);
    for (let u = -60; u <= 60; u += 8) if (Math.abs(u - 2) > 6 && Math.abs(Math.abs(u) - 22) > 4) K.flag(B, F, u, v(u) - .5, 0, 4.2, 1.2, .025); K.flag(B, F, 2, 43, 0, 15, 2.2, .07); F.box(B, 2, 43, 0, 1.8, .5, 1.8, L('f_stone'), STONE, 2, 31);
    // สนามหน้าศาล: ไม้ดัดทรงกรวย เฟื่องฟ้า แนวพุ่มเตี้ย
    for (const u of [-46, -37, -26, -20, -14, 13, 19, 25, 36, 46]) K.bush(B, F, u, Math.abs(u) > 30 ? 13.2 : 3.6, 0, Math.abs(u) > 30 ? 1.25 : .9, Math.abs(u) > 30 ? 6.2 : 4.4, 0x4c7438, true); for (const [u, c] of [[-31, 0xd6458f], [-25, 0xc93a4a], [-17, 0xd6458f], [-11, 0xc93a4a], [11, 0xd6458f], [16, 0xd6458f], [27, 0xc8323c], [31, 0xd6458f], [42, 0xc8323c]]) K.bloom(B, F, u, 18, 0, 1.45, 2.4, c);
    for (const [a, b] of [[-44, -30], [-27, -12], [12, 27], [30, 44]]) K.hedge(B, F, a, 20.4, b, 20.4, 0, .75, 1.1);
    // ลานอนุสาวรีย์พระองค์เจ้ารพีฯ หัวมุมถนน: ขั้นกว้างห้าขั้น แท่นหินอ่อนขาวชมพู
    const R = RAPHI, tz = hex(0xb7a993), mb = hex(0xe9d7cd); for (let i = 0; i < 5; i++) { const w = 15 - i * 1.3, d = 11 - i * 1.15; R.box(B, 0, 3 - d / 2 + 1 + (4 - i) * .25, i * .15, w, .15, d, L('f_conc'), tz, 2, 31); }
    for (const [w, d, z, h] of [[2.9, 2.6, .75, .24], [2.55, 2.25, .99, .22], [2.25, 1.95, 1.21, .16], [1.95, 1.65, 1.37, 1.5], [2.1, 1.8, 2.87, .14]]) R.box(B, 0, -3.2, z, w, h, d, P, mb); R.box(B, 0, -2.36, 1.75, 1.45, .75, .06, P, hex(0x2a2c30)); K.place(B, 'prince', ...R.o(0, -3.2), 3.01, 146.4, 1.36);
    R.box(B, 0, -1.2, 1.25, 1.1, .08, .55, P, hex(0xf2ece4)); R.box(B, 0, -1.2, .75, .3, .5, .3, P, hex(0xf2ece4)); R.box(B, 0, -1.2, 1.33, .34, .16, .24, P, hex(0x7a5a30)); for (const [u, w] of [[-7.4, -3.5], [7.4, -3.5], [-6.6, 2.6], [6.6, 2.6]]) K.globe(B, R, u, w, .3, 2.6, .21);
    R.box(B, 0, -5.6, .3, 13, .75, .3, L('t_brick'), hex(0xb27a60), 1.6, 31); K.hedge(B, R, -6.6, -6.4, 6.6, -6.4, .2, 1.1, 1);
  };
  const gold = '#d6b45a', q = K.sub(F, 2, v(2), 0), R = RAPHI;
  return [{ x: 669, y: -470, big, mid, plates: [{ F, v: 5.17, z: 12.32, w: 8.6, h: 1.05, bg: '#f1eee6', fg: '#7c5a1e', t: [['ศาลจังหวัดสงขลา', .74, .5, , 700]] }, { F: q, v: .22, z: .55, w: 14.1, h: 1.66, bg: '#14161a', t: [['ศาลจังหวัดสงขลา', .42, .5, gold, 700], ['SONGKHLA PROVINCIAL COURT', .12, .6, gold, 600, .15, .24], ['THE OFFICE OF', .12, .48, gold, 600, .85, .24], ['THE SONGKHLA PROVINCIAL COURT', .12, .66, gold, 600, .85, .25]] }, { F: q, v: .23, z: 2.3, w: .9, h: .9, bg: '#14161a', draw: emblem }] },
    { x: R.o(0, 0)[0], y: R.o(0, 0)[1], plates: [{ F: R, v: -2.32, z: 1.78, w: 1.38, h: .69, bg: '#26282c', fg: gold, edge: '#8a7440', t: [['พระเจ้าบรมวงศ์เธอ พระองค์เจ้ารพีพัฒนศักดิ์', .17, .32], ['กรมหลวงราชบุรีดิเรกฤทธิ์', .17, .54], ['พระบิดาแห่งกฎหมายไทย', .14, .77]] }] }];
}
const dir = (F, s) => { const a = F.P(0, 0, 0), b = F.P(0, s, 0); return [b[0] - a[0], 0, b[2] - a[2]]; }, hint = (F, s) => { const a = F.P(0, 0, 0), b = F.P(s, 0, 0); return [b[0] - a[0], 0, b[2] - a[2]]; };
/** ตราศาลแบบย่อ: ตราชูบนพานในวงกลม */
function emblem(g, w, h) { g.strokeStyle = g.fillStyle = '#d6b45a'; g.lineWidth = w * .035; const c = w / 2; g.beginPath(); g.arc(c, h * .56, w * .34, 0, 7); g.stroke(); g.beginPath(); g.moveTo(c, h * .30); g.lineTo(c, h * .74); g.moveTo(c - w * .2, h * .42); g.lineTo(c + w * .2, h * .42); g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.arc(c + s * w * .2, h * .52, w * .09, 0, Math.PI); g.fill(); } g.fillRect(c - w * .16, h * .74, w * .32, h * .05); g.beginPath(); g.moveTo(c - w * .08, h * .2); g.lineTo(c, h * .03); g.lineTo(c + w * .08, h * .2); g.fill(); }

const R0 = RAPHI;
export const solid = [
  ...slab(F, -34, -11.7, 32, 0, 17), ...WINGS.flatMap(([u]) => [...slab(F, u - 6.2, -30.8, u + 6.2, 8.8, 18), ...slab(F, u - 2.9, 8.8, u + 2.9, 10.5, 12)]), ...slab(F, 44.4, -11.8, 49.7, 0, 11), ...slab(F, -52.6, -11.8, -46.5, 0, 11), ...slab(F, -5.8, -30.9, 5.8, -11.7, 18), ...slab(F, -7.1, 0, 7.1, 7.7, 8),
  ...runs().flatMap(([a, b]) => line(F, [[a, v(a)], [b, v(b)]], 2.1, .2)), ...line(F, [[SIGN[0] - 7.7, v(2)], [SIGN[0] + 7.7, v(2)]], 3.4, .5), ...GATES.flatMap(([u, w]) => line(F, [[u - w, v(u)], [u + w, v(u)]], 1.2, .1)), ...slab(F, 1.1, 42.1, 2.9, 43.9, .5),
  ...slab(R0, -7.5, -7.2, 7.5, 5.2, .8),
];
/** ในเขตศาล ตัดรั้ว ต้นไม้ และรถที่ระบบวางเองในสนามหน้าอาคาร */
const AREA = [[591, -449], [718, -410], [752, -503], [608, -552], [583, -458]].flat();
export const gone = [181, 4871, 6081];                                     // ตัวอาคารเดิมจากแผนที่ และหลังเล็กในสนามที่ไม่มีในภาพจริง
export const keep = {
  prop: (x, y, kind) => !inside(x, y, AREA) || kind === 'pole' && local(F, x, y)[1] > 50,
  tree: (x, y) => { const [s, v] = local(F, x, y); if (v > 40 && v < 64 && Math.abs(s) < 60 || Math.hypot(x - R0.o(0, 0)[0], y - R0.o(0, 0)[1]) < 21) return false; /* ริมถนนหน้าศาลโล่งตามภาพถ่าย */ if (!inside(x, y, AREA) && Math.hypot(x - R0.o(0, 0)[0], y - R0.o(0, 0)[1]) > 9) return true; const [u, w] = local(F, x, y), [a, b] = local(R0, x, y); return !(w > -34 && w < 41 || w > 46 || Math.abs(a) < 9 && b > -8) && Math.abs(u) < 66; },
  palms: [[587, -466, 82], [597, -470, 90], [601, -468, 78], [606, -464, 88], [612, -466, 80]].map(([x, y, h]) => [x * 10, y * 10, h, 28, 3]),
};
