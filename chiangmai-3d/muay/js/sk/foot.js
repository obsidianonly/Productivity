// ตีนเขาตังกวนสองฝั่งและของบนยอด: ลานหน้าสถานีลิฟต์ (แผงอาหารลิง ไอศกรีมกะทิ ป้ายเตือนลิง) เชิงบันไดพญานาคริมถนนราชดำเนินใน จุดชมวิว และศาลาหลวงปู่ทวด
// ตำแหน่งอาคาร ถนน และความสูงมาจากแผนที่ ส่วนการจัดลาน แผงขายของ และป้าย ทำตามคำบรรยายของคนที่ไปเที่ยว ไม่ได้วัดจากของจริง
import { hex } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { at, line, slab, local, WHITE } from './kit.js';

const { max, round, PI, sin, cos, abs } = Math, Z = F => (u, v) => land.at(...F.o(u, v));
/** ลานหน้าสถานีลิฟต์: v ออกหาถนน u ไปทางเหนือ */
export const Y = at(-252.75, 263.2, 10.4);
/** เชิงบันไดพญานาค: v ออกหาถนน */
export const R = at(-739.41, 103.52, 124.3);
const YU = [-21, 19.4], YV = [-.2, 15.6], WALL = [[[-21.2, .5], [-21.2, 14]], [[19.6, 3.4], [19.6, 14]]];
/** แผงขายของ: กรอบอ้างอิง (u, v ของลาน) หันหน้าไปทิศ q (o = ตามกรอบ n = ไปทาง +u s = ไปทาง -u) */
const SHOPS = [
  { F: Y, u: -17.4, v: 4.0, q: 'n', k: 'banana', th: 'อาหารลิง กล้วย ถั่ว ข้าวโพด', en: 'MONKEY FOOD', c: [0x2f8f5b, 0xf2efe6] },
  { F: Y, u: -17.4, v: 8.2, q: 'n', k: 'icecream', th: 'ไอศกรีมกะทิสด', en: 'COCONUT ICE CREAM', c: [0xd8516a, 0xf2efe6] },
  { F: Y, u: -17.4, v: 12.4, q: 'n', k: 'drink', th: 'น้ำปั่น ชาเย็น น้ำมะพร้าว', en: 'COLD DRINKS', c: [0x2a7fae, 0xf2efe6] },
  { F: Y, u: 16.2, v: 7.2, q: 's', k: 'grill', th: 'ลูกชิ้นปิ้ง ไส้กรอก', en: 'GRILLED MEATBALLS', c: [0xc7402f, 0xf0c65a] },
  { F: Y, u: 16.2, v: 11.4, q: 's', k: 'gift', th: 'หมวก เสื้อ ของฝากสงขลา', en: 'SOUVENIRS', c: [0x6f4a9a, 0xf2efe6] },
  { F: R, u: 6.6, v: -1.4, q: 'o', k: 'drink', th: 'น้ำดื่ม น้ำอ้อย ผ้าเย็น', en: 'COLD DRINKS', c: [0x2f8f5b, 0xf2efe6] },
].map(s => { const d = Math.atan2(s.F.o(0, 1)[1] - s.F.o(0, 0)[1], s.F.o(0, 1)[0] - s.F.o(0, 0)[0]) * 180 / PI, [x, y] = s.F.o(s.u, s.v), deg = d + (s.q === 'n' ? 90 : s.q === 's' ? -90 : 0); return { ...s, x, y, deg, G: at(x, y, deg) }; });
/** คนขายประจำแผง: แถวแบบเดียวกับรถเข็น [x, y, มุม, 1 = มีแผงของตัวเอง ไม่ต้องวางรถเข็น] */
export const vendors = SHOPS.map(s => [+s.x.toFixed(2), +s.y.toFixed(2), +((s.deg - 90) * PI / 180).toFixed(3), 1]);
const PLANT = [[-14.5, 14.2], [13.6, 14.4]], LAMP = [[-20.4, 14.6], [18.8, 14.6], [-9.5, 14.9], [8.5, 14.9]], WARN = [[-6.4, 13.6], [4.6, 13.4]], TABLE = [[-10.2, 7.4], [-10.2, 11.2], [9.6, 9.4]];
/** จุดชมวิวริมลานด้านทะเล และศาลาหลวงปู่ทวด */
const S0 = 80.5, VIEW = at(-395.4, 207.5, 4, 82.5), SAN = at(-396.6, 219.2, 186, S0), VW = 6.4, VD = 3.4;
export const decks = [{ x0: -400.5, y0: 200.5, x1: -391, y1: 214.5, at: (x, y) => { const [u, v] = local(VIEW, x, y); return abs(u) < VW && v > -VD && v < VD ? 82.5 : null; } }, { x0: -402, y0: 214.5, x1: -392, y1: 224, at: (x, y) => { const [u, v] = local(SAN, x, y); return abs(u) < 2.6 && v > -2.6 && v < 2.6 ? S0 + .36 : abs(u) < 1.6 && v < 3.0 && v > 0 ? S0 + .18 : null; } }];
const pt = (F, u, v, r, h) => { const p = F.o(u, v); return [...p, ...p, r, h]; }, BENCH = [[-3.4, 1.9], [0, 1.9], [3.4, 1.9]];
export const solid = [...WALL.flatMap(l => line(Y, l, .6, .16)), ...PLANT.map(p => pt(Y, ...p, 1.15, .6)), ...LAMP.map(p => pt(Y, ...p, .12, 3)), ...WARN.flatMap(([u, v]) => [pt(Y, u - .9, v, .07, 2), pt(Y, u + .9, v, .07, 2)]), ...TABLE.map(p => pt(Y, ...p, .62, .8)),
  ...SHOPS.flatMap(s => [...line(s.G, [[-1.05, 0], [1.05, 0]], .9, .34), ...[-1, 1].flatMap(i => [[i * 1.22, .72], [i * 1.22, -1.35]].map(p => pt(s.G, ...p, .05, 2.3)))]), pt(Y, -3.2, 3.0, .16, 3.4), pt(Y, 3.2, 3.0, .16, 3.4),
  ...line(VIEW, [[-VW, -VD], [-VW, VD], [VW, VD], [VW, -VD]], 1.05, .1), ...BENCH.flatMap(([u, v]) => line(VIEW, [[u - .8, v], [u + .8, v]], .5, .2)), ...slab(SAN, -.95, -1.5, .95, -.1, 2), ...[-1, 1].flatMap(i => [-1, 1].map(j => pt(SAN, i * 2.2, j * 2.2, .16, 3))),
  ...[-4.35, 4.35].flatMap(u => [pt(R, u - 1.1, -3.1, .08, 2.4), pt(R, u + 1.1, -3.1, .08, 2.4)])];
const yard = (x, y, m = 0) => { const [u, v] = local(Y, x, y); return u > YU[0] - 1 - m && u < YU[1] + 1 + m && v > -2 - m && v < 19 + m; }, gate = (x, y, r) => Math.hypot(x + 739, y - 103) < r;
export const keep = { tree: (x, y) => !(yard(x, y, 1.5) || gate(x, y, 10.5) || Math.hypot(x + 396, y - 213) < 11 || Math.hypot(x + 403, y - 214) < 7), prop: (x, y, k) => !(yard(x, y) || k === 'fence' && gate(x, y, 7)) };
/** ต้นไม้ในกระถางใหญ่ [x10, y10, สูง10, รัศมี10, ชนิด] */
keep.palms = PLANT.map(p => { const [x, y] = Y.o(...p); return [round(x * 10), round(y * 10), 74, 32, 0]; });
/** มอเตอร์ไซค์จอดหน้าลาน */
export const props = [-6.6, -5.8, -5.0, 4.0, 4.8].map((u, i) => { const [x, y] = Y.o(u + (i > 2 ? 3.2 : 0), 1.7); return ['bike', +x.toFixed(2), +y.toFixed(2), +((10.4 + 180) * PI / 180 + (i % 2 ? .12 : -.08)).toFixed(2), [12, 47, 83, 25, 66][i]]; });

/** ที่ประจำของลิงตีนเขา: บนกำแพง กระถางต้นไม้ โต๊ะ ป้าย หลังคาแผง และหน้าแผงกล้วย { x, y, yaw, acts, h, z, size, roam, pair } */
export function seats() {
  const L = [], put = (F, u, v, h, du, dv, acts, o = {}) => { const [x, y] = F.o(u, v), a = F.o(0, 0), b = F.o(du, dv); L.push({ x, y, yaw: Math.atan2(b[0] - a[0], -(b[1] - a[1])), acts, ...(h ? { h, z: land.at(x, y) + .035 + h } : {}), ...o }); }, eat = ['sitEat', 'sit'], sit = ['sit', 'scratch'], S = i => at(SHOPS[i].x, SHOPS[i].y, SHOPS[i].deg);
  put(Y, -21.2, 7.0, .57, 1, .2, sit); put(Y, -21.2, 7.6, .57, 1, 0, ['sit'], { size: .85 }); put(Y, 19.6, 9.2, .57, -1, 0, eat); put(Y, -13.5, 13.9, .74, .8, -.6, eat); put(Y, 12.7, 14.0, .74, -.7, -.7, sit); put(Y, 13.4, 13.5, .74, -.2, -1, ['perch', 'sit'], { size: .9 });
  put(S(0), -.5, 1.5, 0, .1, -1, ['beg', 'sit']); put(S(0), .7, 1.9, 0, -.2, -1, eat, { size: 1.22 }); put(Y, -10.2, 7.4, .77, .4, 1, eat); put(Y, -1.2, 3.1, 3.32, .1, 1, sit); put(Y, 2.2, 3.2, 3.32, -.3, 1, ['sit'], { size: .88 }); put(S(3), .2, -.2, 2.40, .1, 1, sit); put(Y, WARN[1][0] + .3, WARN[1][1], 2.16, .1, 1, ['perch', 'sit']);
  put(Y, 8.2, 5.6, 0, -.6, .8, 0, { pair: true }); put(Y, -4.4, 9.5, 0, .5, .9, ['sit', 'beg', 'scratch'], { roam: 7 }); put(Y, 5.4, 10.4, 0, -.4, .9, eat, { roam: 6 }); put(R, -4.8, -3.1, 2.44, .2, 1, sit); put(R, 4.9, .4, 0, -.9, .5, ['beg', 'sitEat']); put(R, -5.6, -1.2, .50, .1, 1, ['sit'], { size: .86 });
  return L;
}

export function foot(K) {
  const L = K.L, P = K.P, wood = L('k_wood'), cem = L('k_cem'), GREY = hex(0xc9c2b4), STEEL = hex(0xa9aeb2), out = [], N = (F, u, v) => { const o = F.P(0, 0, 0), q = F.P(u, v, 0); return [q[0] - o[0], 0, q[2] - o[2]]; };
  /** พื้นปูแผ่นแนบดิน */
  const pave = (B, F, u0, u1, v0, v1, l, c, k = 1.2, d = 2.1, z = .035) => { const n = max(1, Math.ceil((u1 - u0) / d)), m = max(1, Math.ceil((v1 - v0) / d)), at3 = (i, j) => { const u = u0 + (u1 - u0) * i / n, v = v0 + (v1 - v0) * j / m, [x, y] = F.o(u, v); return [x, land.at(x, y) + z, -y]; }; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = [(u1 - u0) * i / n / k, (v1 - v0) * j / m / k, (u1 - u0) * (i + 1) / n / k, (v1 - v0) * (j + 1) / m / k]; K.face(B, at3(i, j), at3(i + 1, j), at3(i + 1, j + 1), at3(i, j + 1), a, l, c, [0, 1, 0]); } };
  /** ป้ายไม้สองขา หันหน้า +v */
  const board = (B, G, w, h, z, c) => { for (const s of [-1, 1]) G.box(B, s * (w / 2 + .10), 0, -.3, .10, z + h + .45, .10, wood, c, 1, 31); G.box(B, 0, 0, z - .05, w + .1, h + .1, .06, wood, c, 1, 63); };
  // ---------------------------------------------------------------- ของบนแผง
  const goods = {
    banana(B, G, z) { const Yl = [0xe8c33a, 0xd9b52e, 0xb9c24a]; for (let i = 0; i < 7; i++) { const u = -.92 + i * .235, v = i % 2 ? .14 : -.12; for (let k = 0; k < 5; k++) { const a = (k - 2) * .30, x = u + sin(a) * .05, w = sin(a) * .20; K.tube(B, [G.P(x, v - .02, z + .02), G.P(x + w * .6, v + .07, z + .045), G.P(x + w, v + .15, z + .10)], [.022, .024, .010], 5, P, hex(Yl[i % 3])); } } for (let i = 0; i < 6; i++) G.box(B, .80, -.22 + i * .09, z, .13, .20 + (i % 3) * .02, .07, P, hex(0xd9b98a), 1, 63); for (let i = 0; i < 5; i++) K.tube(B, [G.P(.42 + i * .06, -.30, z + .03), G.P(.42 + i * .06, .02, z + .03)], [.028, .022], 6, P, hex(i % 2 ? 0xe6c64a : 0x8fae4a)); },
    icecream(B, G, z) { K.turnup(B, G, -.55, 0, z, [[.30, 0], [.32, .04], [.32, .42], [.27, .46]], 16, P, STEEL); K.turnup(B, G, -.55, 0, z + .44, [[.27, 0], [.20, .05], [0, .07]], 14, P, WHITE); for (let i = 0; i < 6; i++) { const u = .05 + (i % 3) * .28, v = i < 3 ? .20 : -.12; K.turnup(B, G, u, v, z, [[.04, 0], [.11, .05], [.125, .11], [.10, .11]], 10, P, hex(0x6b4a2c)); K.turnup(B, G, u, v, z + .10, [[.10, 0], [.075, .05], [0, .09]], 10, P, WHITE); } for (let i = 0; i < 3; i++) K.turnup(B, G, .92, -.2 + i * .2, z, [[.05, 0], [.06, .13], [.045, .13]], 8, P, hex([0xd98f3a, 0x7a4a2a, 0xc94f4f][i])); },
    drink(B, G, z) { for (let i = 0; i < 8; i++) { const u = -.95 + i * .15, c = [0xd9772b, 0x8a4b2a, 0xe0b53a, 0xc6465a, 0x6fae4a, 0xe9e1cf, 0x7d3f8a, 0xd9772b][i]; K.turnup(B, G, u, -.24, z, [[.045, 0], [.045, .22], [.02, .27], [.02, .31]], 8, P, hex(c)); } for (let i = 0; i < 6; i++) { K.turnup(B, G, -.9 + i * .20, .16, z, [[.036, 0], [.050, .15]], 8, P, hex([0xd98a3f, 0x9a5a34, 0xe5cf6a, 0xcf5a6a, 0x86b85a, 0xe7dcc4][i])); K.turnup(B, G, -.9 + i * .20, .16, z + .15, [[.052, 0], [.03, .04], [0, .05]], 8, P, hex(0xf4f4f0)); } for (let i = 0; i < 4; i++) { K.turnup(B, G, .52 + (i % 2) * .24, -.12 + (i > 1 ? .26 : 0), z, [[.05, 0], [.12, .06], [.12, .16], [.05, .22], [0, .22]], 10, P, hex(0x7fa048)); } },
    grill(B, G, z) { G.box(B, -.25, 0, z, 1.35, .16, .46, P, hex(0x3b3d40), 1, 31); G.box(B, -.25, 0, z + .16, 1.25, .015, .38, P, hex(0x8a3a22), 1, 16); for (let i = 0; i < 9; i++) { const u = -.82 + i * .145; K.tube(B, [G.P(u, -.20, z + .20), G.P(u, .28, z + .20)], [.006, .006], 4, P, hex(0xcaa873)); for (let k = 0; k < 4; k++) K.turnup(B, G, u, -.14 + k * .085, z + .165, [[0, 0], [.034, .018], [.040, .038], [.030, .062], [0, .075]], 7, P, hex(i % 3 === 2 ? 0xb5552f : 0x9a6236)); } for (let i = 0; i < 3; i++) K.turnup(B, G, .66 + i * .17, .05, z, [[.06, 0], [.07, .14], [.05, .14]], 9, P, hex([0xb8321f, 0xc9671f, 0x4a7a34][i])); },
    gift(B, G, z) { for (let i = 0; i < 4; i++) K.turnup(B, G, -.85 + i * .36, .05, z + .02, [[.17, 0], [.17, .012], [.085, .03], [.08, .10], [0, .13]], 12, P, hex([0xd9bd84, 0xe6d2a4, 0xc9a86a, 0xd8b98c][i])); for (let i = 0; i < 9; i++) G.box(B, .55 + (i % 3) * .17, -.24 + floor3(i) * .2, z, .12, .09, .14, P, hex([0xe06a5a, 0x4f9ab8, 0xf0c65a, 0x79b06a, 0xb77ab0][i % 5]), 1, 63); for (let i = 0; i < 6; i++) { const u = -1.0 + i * .4, c = hex([0xf4f1ea, 0x3a6ea5, 0xd95f4a, 0x2f7f5a, 0xf2c14e, 0x3b3b46][i]); G.box(B, u, -1.12, 1.35, .34, .50, .03, P, c, 1, 63); for (const s of [-1, 1]) G.box(B, u + s * .20, -1.12, 1.68, .12, .16, .03, P, c, 1, 63); } },
  };
  const floor3 = i => Math.floor(i / 3);
  const shop = s => B => {
    const G = s.G, [c1, c2] = s.c.map(c => hex(c)), W = 2.6, H0 = 2.16, H1 = 2.62, V0 = .82, V1 = -1.42; G.box(B, 0, 0, .78, 2.2, .05, .84, P, hex(0xdfe3e4), 1, 63); G.box(B, 0, 0, .10, 2.12, .68, .74, P, c1, 1, 15); G.box(B, 0, .375, .34, 1.9, .30, .012, P, c2, 1, 63);
    for (const i of [-1, 1]) for (const [v, h] of [[.72, H0], [-1.35, H1]]) G.box(B, i * 1.22, v, 0, .045, h, .045, P, STEEL, 1, 15);
    const n = 8, up = [0, 1, 0], f = N(G, 0, 1); for (let i = 0; i < n; i++) { const a = -W / 2 + W * i / n, b = a + W / n, c = i % 2 ? c2 : c1, q = [G.P(a, V0, H0), G.P(b, V0, H0), G.P(b, V1, H1), G.P(a, V1, H1)], uv = [0, 0, .1, .1]; K.face(B, ...q, uv, P, c, up); K.face(B, ...q.map(p => [p[0], p[1] - .012, p[2]]), uv, P, c, [0, -1, 0]); const w = [G.P(a, V0, H0), G.P(b, V0, H0), G.P(b, V0 + .01, H0 - .20), G.P(a, V0 + .01, H0 - .20)]; K.face(B, ...w, uv, P, c, f); K.face(B, ...w, uv, P, c, f.map(v => -v)); }
    goods[s.k](B, G, .83);
  };
  const plateOf = s => ({ F: s.G, v: .80, z: 2.24, w: 2.3, h: .46, bg: '#fffaf0', fg: '#7a1f1a', edge: '#c9a24a', t: [[s.th, .46, .36, , 700], [s.en, .24, .78, '#33506a']] });
  for (const s of SHOPS) s.G = at(s.x, s.y, s.deg, land.at(s.x, s.y) + .03);
  for (const s of SHOPS) out.push({ x: s.x, y: s.y, mid: shop(s), plates: [plateOf(s)] });

  // ---------------------------------------------------------------- ลานหน้าสถานีลิฟต์
  const zy = Z(Y), A = K.at(...Y.o(0, 0), 10.4, zy(0, 1)), floor = B => {
    pave(B, Y, YU[0], YU[1], YV[0], YV[1], L('k_pave'), hex(0xb9b2a4)); pave(B, Y, -2.2, 2.2, .1, YV[1], L('k_pave'), hex(0xb07a60), 1.2, 2.1, .05); for (const u of [-2.3, 2.3]) pave(B, Y, u - .12, u + .12, .1, YV[1], cem, GREY, 1, 2.1, .055);
    for (const [[u0, v0], [, v1]] of WALL) { const n = 7; for (let i = 0; i < n; i++) { const a = v0 + (v1 - v0) * i / n, b = v0 + (v1 - v0) * (i + 1) / n, m = (a + b) / 2, z = max(zy(u0, a), zy(u0, b)); Y.box(B, u0, m, z - .8, .30, 1.32, b - a, cem, hex(0xd8d0bd), 2, 15); Y.box(B, u0, m, z + .52, .40, .08, b - a + .02, cem, hex(0xe6dfcd), 2, 31); } }
    for (const [u, v] of PLANT) { const G = K.at(...Y.o(u, v), 0, zy(u, v)); K.turnup(B, G, 0, 0, -.2, [[1.12, 0], [1.12, .66], [1.18, .68], [1.18, .76], [.96, .76], [.96, .62]], 20, cem, hex(0xd8d0bd)); K.turnup(B, G, 0, 0, .42, [[.97, 0], [0, .05]], 14, L('f_dirt'), WHITE); for (let i = 0; i < 7; i++) K.bush(B, G, .68 * cos(i * .9), .68 * sin(i * .9), .42, .22, .36, [0x5f8a3a, 0x7a9a40, 0x9a4a52][i % 3]); }
    for (const [u, v] of LAMP) K.globe(B, K.at(...Y.o(u, v), 0, zy(u, v)), 0, 0, 0, 2.9, .18);
    // ชายคาหน้าทางเข้า ช่องขายตั๋ว
    A.box(B, 0, 1.7, 3.12, 8.4, .22, 3.6, P, WHITE, 2, 63); A.box(B, 0, 3.52, 2.98, 8.4, .50, .10, P, hex(0x1d4f8f), 2, 63); for (const u of [-3.2, 3.2]) K.column(B, A, u, 3.0, 0, 3.14, .15, WHITE, 12); A.box(B, 0, .06, 0, 3.0, 2.5, .14, L('s_glass'), hex(0xdfe9ea), 3, 1); for (const u of [-1.55, 1.55]) A.box(B, u, .10, 0, .12, 2.6, .2, P, STEEL, 2, 15); A.box(B, 0, .10, 2.5, 3.2, .12, .2, P, STEEL, 2, 63);
    A.box(B, -3.35, .16, .95, 1.5, .08, .42, P, STEEL, 1, 63); A.box(B, -3.35, .05, 1.05, 1.4, .95, .10, P, hex(0x23323a), 1, 1); for (const u of [-4.1, -2.6]) A.box(B, u, .08, 1.0, .08, 1.05, .14, P, WHITE, 1, 15);
    for (const [u, v] of TABLE) { const G = K.at(...Y.o(u, v), 20, zy(u, v)); K.turnup(B, G, 0, 0, 0, [[.24, 0], [.24, .04], [.05, .06], [.05, .70], [.42, .72], [.42, .76]], 14, P, hex(0xc8442f)); for (let i = 0; i < 3; i++) K.turnup(B, G, .72 * cos(i * 2.1), .72 * sin(i * 2.1), 0, [[.15, 0], [.13, .42], [.17, .44], [0, .46]], 10, P, hex(0x2f7f9a)); }
    for (const [u, v] of [[-8.0, 13.9], [7.0, 13.7]]) { const G = K.at(...Y.o(u, v), 10, zy(u, v)); K.turnup(B, G, 0, 0, 0, [[.20, 0], [.25, .66], [.27, .68]], 12, P, hex(0x2f6f4a)); K.turnup(B, G, 0, 0, .68, [[.28, 0], [.28, .05], [0, .18]], 12, P, hex(0x245a3b)); }
  };
  const WG = WARN.map(([u, v]) => K.at(...Y.o(u, v), 10.4, zy(u, v))), monkeyT = [['ระวังลิง !', .25, .23, '#b3201a', 800], ['เก็บอาหารและกระเป๋าให้มิดชิด', .12, .46, '#2a2320', , , .84], ['ไม่แหย่ ไม่ทำร้าย ไม่จ้องตาลิง', .12, .62, '#2a2320', , , .84], ['BEWARE OF MONKEYS', .12, .80, '#b3201a', 700, , .84]];
  const foodT = [['ให้อาหารลิงเฉพาะจุดนี้', .18, .22, '#1f5a34', 700, , .84], ['ไม่ให้ขนมหวานและถุงพลาสติก', .12, .45, '#2a2320', , , .84], ['ทิ้งขยะลงถัง', .12, .62, '#2a2320'], ['Please keep our hill clean', .11, .80, '#1f5a34', , , .84]];
  out.push({ x: Y.o(0, 7)[0], y: Y.o(0, 7)[1], mid: floor, near: B => { for (const G of WG) board(B, G, 1.6, 1.12, 1.0, hex(0x7b5236)); },
    plates: [{ F: A, v: 3.585, z: 3.03, w: 7.8, h: .40, bg: '#1d4f8f', fg: '#ffffff', t: [['ทางขึ้นลิฟต์เขาตังกวน   LIFT TO KHAO TANG KUAN', .62, .5, , 700]] }, { F: A, u: -3.35, v: .12, z: 2.10, w: 1.5, h: .36, bg: '#f6d04d', fg: '#7a1f1a', t: [['จำหน่ายตั๋ว TICKETS', .56, .5, , 700]] }, { F: A, u: 3.35, v: .04, z: 1.1, w: 1.5, h: 1.1, bg: '#ffffff', fg: '#1d3f6e', edge: '#1d4f8f', t: [['เวลาเปิดลิฟต์', .17, .2, , 700], ['ประมาณ 8.30 - 18.00 น.', .15, .47], ['เดินขึ้นบันไดได้', .13, .70], ['ฝั่งถนนราชดำเนินใน', .13, .86]] },
      ...WG.flatMap((G, i) => [{ F: G, v: .035, z: 1.0, w: 1.6, h: 1.12, bg: i ? '#f3f7ee' : '#f6d04d', fg: '#222', edge: i ? '#1f5a34' : '#b3201a', t: i ? foodT : monkeyT }, { F: K.sub(G, 0, 0, 2), v: .035, z: 1.0, w: 1.6, h: 1.12, bg: '#f6d04d', fg: '#222', edge: '#b3201a', t: monkeyT }])] });

  // ---------------------------------------------------------------- เชิงบันไดพญานาค
  const zr = Z(R), RG = [-4.35, 4.35].map(u => K.at(...R.o(u, -3.1), 124.3, zr(u, -3.1)));
  out.push({ x: R.o(0, 0)[0], y: R.o(0, 0)[1], mid: B => { for (const G of RG) board(B, G, 2.0, 1.4, 1.0, hex(0x6f4a30)); const G = K.at(...R.o(-6.6, -1.2), 124.3, zr(-6.6, -1.2)); G.box(B, 0, 0, .40, 1.7, .08, .46, wood, hex(0x9b6b43), 1, 63); for (const e of [-.62, .62]) G.box(B, e, 0, -.2, .14, .60, .38, P, WHITE, 2, 15); K.globe(B, K.at(...R.o(-3.4, .2), 0, zr(-3.4, .2)), 0, 0, 0, 3.0, .18); },
    plates: [{ F: RG[0], v: .035, z: 1.0, w: 2.0, h: 1.4, bg: '#17543a', fg: '#ffffff', edge: '#e0b64a', t: [['ทางขึ้นเขาตังกวน', .18, .20, '#ffe28a', 700, , .84], ['KHAO TANG KUAN', .11, .33], ['บันไดพญานาค', .11, .51], ['ศาลาพระวิหารแดง', .11, .65], ['พระเจดีย์หลวง ประภาคาร', .11, .79]] }, { F: RG[1], v: .035, z: 1.0, w: 2.0, h: 1.4, bg: '#f6d04d', fg: '#222', edge: '#b3201a', t: monkeyT }] });

  // ---------------------------------------------------------------- บนยอด: จุดชมวิว และศาลาหลวงปู่ทวด
  const view = B => {
    VIEW.box(B, 0, 0, -.12, VW * 2, .12, VD * 2, L('k_pave'), hex(0xb9b2a4), 1.2, 16); VIEW.box(B, 0, 0, -4.6, VW * 2, 4.6, VD * 2, cem, hex(0xcfc7b4), 2, 15); K.rail(B, VIEW, [[-VW, -VD], [-VW, VD], [VW, VD], [VW, -VD]], 0, .92, WHITE, .42, .13);
    for (const [u, v] of BENCH) { VIEW.box(B, u, v, .40, 1.7, .08, .46, wood, hex(0x9b6b43), 1, 63); for (const e of [-.62, .62]) VIEW.box(B, u + e, v, 0, .14, .40, .38, P, WHITE, 2, 15); }
    for (const u of [-5.2, 5.2]) { K.turnup(B, VIEW, u, 2.7, 0, [[.16, 0], [.16, .06], [.05, .10], [.05, 1.12]], 10, P, hex(0x3f5a6a)); const a = VIEW.P(u, 2.45, 1.26), b = VIEW.P(u, 3.05, 1.20); K.tube(B, [a, b], [.075, .10], 10, P, hex(0x3f5a6a)); } };
  const san = B => {                                         // ศาลาโถงสี่เสา รูปหลวงปู่ทวดบนแท่นสูง หันหน้าเข้าลาน
    SAN.box(B, 0, 0, -1.2, 5.2, 1.56, 5.2, L('k_tile'), hex(0xe3d9c6), 1.2, 31); SAN.box(B, 0, 2.8, -.3, 3.2, .48, .5, P, WHITE, 2, 31); for (const i of [-1, 1]) for (const j of [-1, 1]) K.column(B, SAN, i * 2.2, j * 2.2, .36, 2.75, .13, WHITE, 12);
    for (const j of [-1, 1]) { SAN.box(B, 0, j * 2.2, 3.0, 4.9, .26, .22, P, WHITE, 2, 63); SAN.box(B, j * 2.2, 0, 3.0, .22, .26, 4.9, P, WHITE, 2, 63); } K.thai(B, SAN, { len: 5.6, half: 2.3, z: 3.26, tan: .92, over: .8, tiers: 1, step: .9, drop: .42, col: hex(0x9c4a30) });
    SAN.box(B, 0, -.8, .36, 1.9, .55, 1.4, P, WHITE, 2, 31); SAN.box(B, 0, -.8, .91, 1.6, .22, 1.15, P, hex(0x9c3a2c), 2, 31); SAN.box(B, 0, -.8, 1.13, 1.4, .10, 1.0, [251, 1, 251, 1], hex(0xe0a93e, 1), 2, 31); const [x, y] = SAN.o(0, -.86); K.place(B, 'tuad', x, y, S0 + 1.23, 186, 1.15);
    SAN.box(B, 0, .55, .36, 1.5, .62, .42, P, hex(0x8e3428), 2, 31); K.turnup(B, SAN, 0, .55, .98, [[.10, 0], [.14, .10], [.12, .16]], 12, P, hex(0xc79a3a)); for (const i of [-1, 1]) { K.turnup(B, SAN, i * .5, .55, .98, [[.05, 0], [.07, .13], [.05, .2]], 9, P, hex(0x3f6f9a)); K.bloom(B, SAN, i * .5, .55, 1.14, .13, .22, i > 0 ? 0xf0b429 : 0xf2efe6); }
  };
  out.push({ x: -395.4, y: 207.5, mid: view }, { x: -396.6, y: 219.2, mid: san, plates: [{ F: SAN, v: 2.33, z: 3.0, w: 2.6, h: .3, bg: '#7d1f18', fg: '#f3cf6e', t: [['หลวงปู่ทวด', .7, .5, , 700]] }] });
  return out;
}
