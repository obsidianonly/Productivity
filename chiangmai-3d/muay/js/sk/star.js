// ตึกเด่นในเมืองเก่าสงขลา ปั้นทีละหลังโดยดูสัดส่วน สี และลวดลายจากภาพถ่ายจริง (สร้างใหม่ทั้งหมด ไม่ได้นำภาพถ่ายมาใช้ในเกม)
// 0 บ้านอ้ายเหลียน 1 บ้านนครใน (ตึกขาว) 2 บ้านนครใน ฝั่งนครนอก 3 เลขที่ 130 4 เลขที่ 132 P ร้านหนังสือดอท.บี H เรือนเก่าบ้านนครใน G เลขที่ 119 (ตึกหัวมุมอยู่ใน corner.js)
import { hex } from '../../../game/js/buf.js';
import { ASIS, INK, STEEL } from './house.js';
import { Mason, mul, SNOW, BLUE, CHINA, DUSK, GLASS, SKY } from './mason.js';
import { at, line, slab, GOLD, G as GL } from './kit.js';
import { pot, bicycle, lantern } from './front.js';
import { lion } from './shrine.js';
import { CORNER } from './corner.js';

const { max, min, hypot, round, PI, sin, cos } = Math;
export class Star extends Mason { kind() { return SET[this.st]; } }
/** หุ่นลองเสื้อหน้าร้าน (ไม่มีศีรษะ) */
const form = (h, B, u, v, z, top, skirt) => { const { K, F, P } = h; K.turnup(B, F, u, v, z, [[.16, 0], [.16, .02], [.02, .03], [.02, .5]], 8, P, INK); K.turnup(B, F, u, v, z, [[.21, .42], [.16, .92], [.13, 1.03]], 10, P, skirt); K.turnup(B, F, u, v, z, [[.13, 1.02], [.17, 1.20], [.185, 1.34], [.10, 1.46], [.045, 1.49], [.045, 1.57], [0, 1.58]], 10, P, top); };
/** เก้าอี้ไม้พนักโค้ง */
const chair = (h, B, u, v, z, ang, c = hex(0x4a2a1c)) => { const F = h.K.turn(h.F, u, v, ang), b = (x, y, q, w, t, d, k = 63) => F.box(B, x, y, z + q, w, t, d, h.P, c, 2, k); b(0, 0, .42, .52, .06, .50); for (const x of [-.22, .22]) for (const y of [-.20, .20]) b(x, y, 0, .05, .42, .05, 15); for (const x of [-.23, .23]) b(x, -.22, .48, .05, .56, .05); b(0, -.22, 1.0, .52, .09, .05); b(0, -.22, .62, .18, .38, .03); for (const x of [-.25, .25]) b(x, 0, .70, .05, .04, .46); };
/** ประตูโถงมืดหลังช่อง */
const lamps = (h, B, us, v, z) => { for (const u of us) { h.box(B, u, v, z - .05, .05, .05, .05, INK, 63); h.K.turnup(B, h.F, u, v + .02, z - .19, [[.055, 0], [.045, .14], [0, .14]], 6, h.P, INK); } };

const SET = {
  // ---------- 125 นครใน บ้านอ้ายเหลียน: ผนังข้างขาวยื่น ชั้นบนไม้สักเข้ม บานฉลุ ----------
  0: {
    design(h) { h.hd = 3.35; h.rec = 1.35; h.up1 = 'bare'; h.uc = hex(0x573a2e); h.fire = false; h.roof = { k: 'tile', tan: .50, ov: 1.0, c: hex(0x8a8078) }; },
    big(h, B) {
      const { a, b, h1, H, hd, z0, rec } = h, wall = mul(h.uc, 1); h.q(B, [a, 0], [b, 0], -.05, z0, [0, 0, 1.5, .12], 'f_stone', hex(0xb7aea0)); h.flat(B, a, 0, z0, b, -rec, z0, 'f_stone', hex(0xb7aea0), [0, 1, 0], 2); h.flat(B, a, 0, hd, b, -rec, hd, 'k_wood', hex(0x4a3226), [0, -1, 0], 4);
      h.plas(B, [a, 0], [a, -rec], z0, hd, h.wc); h.plas(B, [b, -rec], [b, 0], z0, hd, h.wc); h.q(B, [a, -rec], [b, -rec], z0, hd, [0, .503, 1.2, .997], 'o_fold', hex(0x9a8272)); h.lap(B, [a, 0], [b, 0], hd, H, wall, true); h.sides(B); h.back(B); h.top(B);
    },
    far(h, B) {
      const { a, b, w, h1, H, hd, z0, K, F } = h, dk = hex(0x4b2e20), wd = hex(0x8f6248);
      for (const s of [-1, 1]) { const u = s * (w / 2 - .24); h.box(B, u, .16, 0, .48, H + .35, .44, h.wc, 63, h.L('w_plain_a'), 4); h.box(B, u, .20, H + .35, .60, .10, .62, h.tc, 63); h.box(B, u, .20, h1 - .10, .56, .12, .56, h.tc, 63); h.box(B, u, .40, 1.05, .30, 1.45, .035, h.tc, 27); h.cut(B, u - .13, u + .13, 1.12, 2.42, [.05, .05, .45, .46], h.tc, .43); h.cut(B, u - .16, u + .16, h1 + 1.3, h1 + 2.2, [.05, .05, .45, .46], h.tc, .395); for (const e of [-.09, .09]) K.turnup(B, F, u + e, .40, hd - .55, [[.07, 0], [.085, .05], [.07, .10], [0, .11]], 8, h.P, SNOW); K.turnup(B, F, s * (w / 2 - .62), -.35, z0, [[.15, 0], [.15, .08], [.115, .12], [.105, hd - z0]], 10, h.L('k_wood'), dk); }
      h.box(B, 0, .05, hd - .04, w - .96, .30, .20, dk, 49, h.L('k_wood')); h.box(B, 0, .06, h1 + .30, w - .96, .10, .16, dk, 49);
      for (const u of [-1.55, 0, 1.55]) { const z = h1 + .42, W = 1.02; h.win(B, u, z, W, 2.15, 6, wd, .05); for (const s of [-1, 1]) h.cut(B, u + s * .25 - .19, u + s * .25 + .19, z + 1.12, z + 1.98, [.05, .02, .45, .47], hex(0x8a5a3a), .065, 'x_bal'); h.fan(B, u, z + 2.22, .48, hex(0x5b7f8c), dk, .05, 6); h.box(B, u, .05, z - .06, W + .2, .07, .14, dk, 59); }
      h.cut(B, a + .5, b - .5, H - .44, H - .04, [0, .03, 3, .47], hex(0x8a5a3a), .06, 'x_bal'); h.eaves(B); for (const s of [-1, 1]) K.tube(B, [F.P(s * (w / 2 - .5), .95, H - .55), F.P(s * (w / 2 - .5), .92, H - 1.6), F.P(s * (w / 2 - .5), .42, H - 1.9)], .02, 4, h.P, INK);
    },
    boards: h => [h.num('125', h.a + .24, .43, 2.62), { F: h.F, u: 0, v: .17, z: h.hd - .02, w: 2.6, h: .30, bg: '#3a1c14', fg: '#ecc665', edge: '#8a5a2c', t: [['บ้านอ้ายเหลียน  AI LIAN CHINA HOUSE', .56, .5, , 600]] }],
    close(h, B) { const { K, F } = h; lion(K, B, F, -1.95, .30, .14, .55); lion(K, B, F, 1.95, .30, .14, .55); pot(K, B, h, -2.55, .62, .14, 1.35, 21); pot(K, B, h, 2.6, .6, .14, 1.1, 8); h.box(B, 0, .22, .14, 2.6, .10, .34, hex(0xb7aea0), 27, h.L('f_stone')); }
  },
  // ---------- บ้านนครใน ตึกขาวสามชั้น เสาร่อง หัวเสาลายใบไม้ แจกันลายคราม ----------
  1: {
    design(h) { h.hd = 3.72; h.rec = 2.3; h.Z = [h.h1, (h.h1 + h.H) / 2]; h.U = [-1, 0, 1].map(i => i * h.w * .312); h.side0 = !h.nb[0]; },
    big(h, B) {
      const { a, b, d, h1, H, hd, z0, rec, Z, U, wc } = h, s = H - Z[1], up = [0, 1, 0]; h.q(B, [a, 0], [b, 0], -.05, z0, [0, 0, 2, .12], 'f_stone', hex(0xb9ad9a)); h.flat(B, a, 0, z0, b, -rec, z0, 'k_tile', hex(0xb9c2c6), up, 1.6); h.flat(B, a, 0, hd, b, -rec, hd, 'k_wood', hex(0x2b2320), [0, -1, 0], 4); h.plas(B, [a, 0], [b, 0], hd, h1); h.plas(B, [a, -rec], [b, -rec], z0, hd);
      h.plas(B, [b, -rec], [b, 0], z0, hd); for (const z of Z) h.pierce(B, z, z + s, U.map(u => [u, z + .55, 1.36, 2.72, 1]), wc, .14); h.q(B, [a, -.14], [b, -.14], h1, H, [0, 0, 1, 1], h.P, hex(0xe6e6e2));
      if (h.open(0)) { const G = h.side([a, -d], [a, 0]); G.pierce(B, 0, hd, [[G.b - 1.3, z0, 1.35, 2.75, 1]], wc, .3); G.plas(B, [G.a, 0], [G.b, 0], hd, h1, wc); G.plas(B, [G.a, 0], [G.b, 0], h1, Z[1], wc); G.plas(B, [G.a, 0], [G.b, 0], Z[1], H, wc); h.q(B, [a + .3, 0], [a + .3, -.62], z0, hd, [0, 0, .2, .9], 'w_plain_a', wc); h.q(B, [a + .3, -1.98], [a + .3, -rec], z0, hd, [0, 0, .1, .9], 'w_plain_a', wc); h.skip = 0; } else h.plas(B, [a, 0], [a, -rec], z0, hd);
      h.sides(B); h.back(B); h.terrace(B, h.plan, H, .2);
    },
    far(h, B) {
      const { a, b, d, w, h1, H, hd, z0, rec, Z, U, K, F, wc } = h, s = H - Z[1], dk = hex(0x2f211a), g = w * .156;
      for (const e of [-1, 1]) h.box(B, e * (w / 2 - .22), -.2, 0, .44, hd, .44, wc, 15, h.L('w_plain_a'), 4); lamps(h, B, [-3, -1.5, 0, 1.5, 3], -.25, hd);
      for (const u of U) { h.doorway(B, u, -rec, z0, 1.42, 2.72, dk); h.leaf(B, u - .68, -rec + .06, z0, .66, 2.7, 1.05, hex(0x7a5a48), 6, 0); for (const z of Z) { const y = z + .55, zc = y + 2.04; h.win(B, u, y, 1.36, 2.04, 0, SNOW, -.12); h.fan(B, u, zc, .66, SKY, SNOW, -.12, 7); h.moul(B, u, zc, .72, .90, .09, SNOW); h.moul(B, u, zc, .96, 1.03, .05, SNOW); h.box(B, u, .10, y - .12, 1.66, .12, .22, SNOW, 59); h.cut(B, u - .62, u + .62, y - .50, y - .16, [.505, .012, .995, .245], SNOW, .02, 'x_orn'); h.box(B, u + .72, .13, y - .30, .08, .10, .10, INK, 63); } }
      for (const z of Z) { for (const u of [-3 * g + 0, -g, g, 3 * g]) { const x = max(a + .20, min(b - .20, u)); h.round(B, x, .04, z + .10, s - .32, .15, SNOW, false); } h.band(B, z - .10, .16, .16, SNOW); h.band(B, z + .06, .07, .09, SNOW); for (let i = 0, n = round(w / .3); i < n; i++) h.box(B, a + (i + .5) * w / n, .08, z - .20, .12, .10, .14, SNOW, 59); for (const u of [-2 * g, 0, 2 * g]) h.cut(B, u - .60, u + .60, z + s - .54, z + s - .16, [.505, .255, .995, .495], SNOW, .03); for (const e of [-1, 1]) { h.box(B, e * (w / 2 - .20), .22, z + 1.62, .34, .07, .36, SNOW, 63); h.vase(B, e * (w / 2 - .20), .24, z + 1.69, .52); } }
      h.band(B, H - .12, .14, .20, SNOW); h.band(B, H + .02, .10, .30, SNOW); h.ph = .2; h.pediment(B, H + .95); h.bal(B, a + .4, b - .4, H + .2, .72, -.08, SNOW); for (const u of [a + .22, -1.6, 1.6, b - .22]) { h.box(B, u, -.08, H + .2, .36, .86, .32, SNOW, 31); h.box(B, u, -.08, H + 1.06, .46, .09, .42, SNOW, 63); } for (const e of [-1, 1]) h.vase(B, e * (w / 2 - .22), -.08, H + 1.15, .55, SNOW, null);
      for (const i of [0, 1]) { const n = h.nb[i], G = i ? h.side([b, 0], [b, -d]) : h.side([a, -d], [a, 0]), lo = n ? n.H : 0; for (const z of Z) if (z + .9 > lo) for (const u of [-3.6, 0, 3.6]) { G.win(B, u, z + .95, .82, 1.45, 0, SNOW); G.box(B, u, .10, z + 2.44, 1.05, .09, .22, SNOW, 59); G.box(B, u, .06, z + .87, .98, .07, .14, SNOW, 59); } for (const z of [...Z, H - .1]) if (z > lo) G.box(B, 0, .04, z - .06, d, .13, .08, SNOW, 49); }
      h.step(B, U[0] * .5, 1.5, 1, .2, 'f_stone', hex(0xb09a86)); h.step(B, U[2] * .5, 1.5, 1, .2, 'f_stone', hex(0xb09a86));
    },
    boards: h => h.s ? [h.num(h.s[0], h.b - .2, .05, 2.2), h.script(h.F, 0, -h.rec + .06, h.hd - .72, 2.2, .56, 'บ้านนครใน', '#8a6a2c')] : [],
    close(h, B) { const { a, b, z0, rec, K, F } = h; h.turn = 0; K.turnup(B, F, a + .55, .42, .14, [[.17, 0], [.27, .16], [.29, .40], [.33, .44], [.33, .50], [.27, .50], [.27, .44], [0, .44]], 8, h.P, hex(0x1f5a48)); h.bamboo(B, a + .55, .42, .56, 2.9, 6); for (const s of [-1, 1]) { K.turnup(B, F, s * 1.27, -rec + .4, z0, [[.12, 0], [.20, .10], [.24, .42], [.20, .62], [.13, .70], [.16, .76]], 9, h.P, CHINA); K.turnup(B, F, s * 1.27, -rec + .4, z0 + .22, [[.224, 0], [.246, .12], [.238, .26]], 9, h.P, BLUE); } for (const u of h.U) h.box(B, u, -rec + .72, z0, 1.1, .015, .7, hex(0x3a5a94), 17); }
  },
  // ---------- บ้านนครใน ฝั่งนครนอก: เรือนเก่าไม้บนปูนล่าง ผนังอิฐ จานกระเบื้อง ลานหน้าบ้าน ----------
  2: {
    design(h) { h.hd = 2.55; h.up1 = 'bare'; h.uc = hex(0x5c4a3e); h.clean = false; h.fire = true; h.roof = { k: 'tile', l: 'r_lanna', tan: .52, ov: .62, c: hex(0x76614f) }; h.tc = hex(0xb7aa98); h.W = [-4.85, -1.55, 1.6, 4.65]; },
    big(h, B) {
      const { a, b, h1, H, wc } = h, z0 = .34, br = hex(0xe2ac5e), gr = hex(0x9c958a); h.pierce(B, 0, h1, [-1, 1].map(s => [s * 2.9, z0, 1.26, 2.15]), br, .24, 'f_paver', 1.7); for (const s of [-1, 1]) h.q(B, [s * 2.9 - .63, -.9], [s * 2.9 + .63, -.9], 0, 2.5, [0, 0, 1, 1], h.P, DUSK); for (const s of [-1, 1]) { h.q(B, [s * 2.9 - .63, -.24], [s * 2.9 - .63, -.9], 0, 2.5, [0, 0, 1, 1], h.P, hex(0x2a211b)); h.q(B, [s * 2.9 + .63, -.9], [s * 2.9 + .63, -.24], 0, 2.5, [0, 0, 1, 1], h.P, hex(0x2a211b)); h.flat(B, s * 2.9 - .63, -.24, z0, s * 2.9 + .63, -.9, z0, 'k_wood', hex(0x4a382c), [0, 1, 0], 3); }
      const patch = p => { const m = p.reduce((q, t) => [q[0] + t[0] / p.length, q[1] + t[1] / p.length], [0, 0]); for (let i = 0; i < p.length; i++) { const e = p[(i + 1) % p.length]; B.quad(h.F.P(m[0], .014, m[1]), h.F.P(p[i][0], .014, p[i][1]), h.F.P(e[0], .014, e[1]), h.F.P(m[0], .014, m[1]), [.3, .55, .5, .8], h.L('o_plas'), gr, 1, h.dir(0, 1)); } };
      patch([[a, 1.3], [-5.2, 1.05], [-4.4, 1.55], [-3.62, 1.9], [-3.62, 2.98], [a, 2.98]]); patch([[-3.62, 2.50], [-2.26, 2.49], [-1.9, 1.86], [-1.2, 1.72], [-.14, 1.84], [-.14, 2.98], [-3.62, 2.98]]); patch([[.14, 1.84], [.95, 1.70], [1.7, 1.90], [2.26, 2.49], [3.6, 2.49], [3.6, 2.98], [.14, 2.98]]); patch([[3.56, 1.8], [4.5, 1.35], [5.3, 1.65], [b, 1.1], [b, 2.98], [3.56, 2.98]]); patch([[a, 0], [-5.4, 0], [-5.7, .5], [a, .75]]); patch([[4.9, 0], [b, 0], [b, .8], [5.5, .45]]);
      h.lap(B, [a, 0], [b, 0], h1, H, h.uc, true); h.sides(B); h.back(B); h.top(B); h.poly(B, [[a, 4.55], [b, 4.55], [b, 0], [a, 0]], .03, 'o_terra', hex(0xe7a35c), 1, 4, 8);
    },
    far(h, B) {
      const { a, b, w, h1, H, K, F, W } = h, wd = hex(0x7a5a46), ir = hex(0x25272a); h.box(B, 0, .05, 0, .30, h1, .12, hex(0xd9bf86), 11, h.L('o_plas'), 4); h.box(B, 0, .05, h1 - .04, w, .12, .12, hex(0x4a382c), 49, h.L('k_wood'));
      for (const u of W) { h.q(B, [u - .42, .012], [u + .42, .012], h1 + .95, h1 + 2.12, [0, 0, 1, 1], h.P, DUSK, 1); for (const s of [-1, 1]) { h.box(B, u + s * .45, .03, h1 + .90, .07, 1.27, .07, wd, 11); h.leaf(B, u + s * .47, .05, h1 + .95, .42, 1.17, s > 0 ? .34 : PI - .34, hex(0xa07a5e), 3, s > 0); } h.box(B, u, .04, h1 + .86, 1.06, .08, .12, wd, 59); h.box(B, u, .04, h1 + 2.12, 1.0, .08, .10, wd, 59); }
      h.eaves(B); for (const s of [-1, 1]) { h.leaf(B, s * 2.9 - .62, -.05, .34, .60, 2.13, -PI / 2 + .5, hex(0x9a8069), 3, 0); h.step(B, s * 2.9, 1.7, 2, .34, 'f_stone', hex(0xa9a094)); h.box(B, s * 2.9, .02, 2.49, 1.5, .10, .10, hex(0x5a4636), 59); }
      const fence = (p, q) => { const G = h.side(p, q), n = round(G.w / .155); for (const z of [.22, 1.18, 1.72]) G.box(B, 0, 0, z, G.w, .05, .045, ir, 63); for (let i = 0; i <= n; i++) { const u = G.a + G.w * i / n, t = i % 4 ? .0 : .16; G.box(B, u, 0, .08, .03, 1.92 + t, .03, ir, 15); K.turnup(B, G.F, u, 0, 2.0 + t, [[.028, 0], [.05, .06], [0, .22]], 4, GL, GOLD, 0, false); } for (const u of [G.a, G.b]) G.box(B, u, 0, 0, .10, 2.05, .10, ir, 31); };
      fence([a + .06, 4.4], [-2.9, 4.4]); fence([2.9, 4.4], [b - .06, 4.4]); fence([-2.9, 4.4], [-2.75, 2.2]); fence([2.9, 4.4], [2.75, 2.2]);
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) h.plant(B, s * (3.35 + i * .66), 3.85, .03, .95, .95 + .1 * (i % 2), 3, 'x_flow', 2, i); h.bamboo(B, 5.3, 1.5, .03, 4.6, 14); h.bamboo(B, 4.7, 1.9, .03, 3.8, 9);
    },
    boards: h => [h.script(h.F, -.25, .13, 1.98, 1.95, .52, 'บ้านนครใน', '#e8b53c'), h.china([-3.1, 0, 3.1].map(u => [h.F, u, .06, h.h1 + 1.0]), .24), h.china([[-3.39, 3], [-2.81, 3], [2.81, 3], [3.39, 3], [-5.8, 3]].map(([u]) => [h.F, u, .06, h.h1 + .54]), .23, '#3f7f6c', 128, '#b5455a'), h.china([-.29, .29].map(u => [h.F, u, .06, h.h1 + .54]), .23, '#b5552e', 128, '#d98a3a'), h.china([-2.9, 2.9].map(u => [h.F, u, .06, 2.80]), .20), { F: h.F, u: 4.6, v: 4.47, z: 1.05, w: 1.15, h: .70, bg: '#f3f1ea', fg: '#24324a', edge: '#8a8f96', t: [['บ้านนครใน', .28, .27, , 700], ['เปิดให้เข้าชม', .20, .56], ['BAN NAKHON NAI', .15, .81]] }],
    close(h, B) {
      const { K, F } = h; for (const s of [-1, 1]) { for (const e of [-1, 1]) h.vase(B, s * 2.9 + e * .52, .10, 2.56, .36, CHINA, BLUE, 8); h.vase(B, s * 1.62, .16, 1.28, .62); h.box(B, s * 1.62, .10, 1.22, .20, .05, .22, INK, 63); }
      K.turnup(B, F, 0, 1.25, .03, [[.26, 0], [.36, .12], [.43, .42], [.46, .50], [.46, .56], [.38, .56], [.38, .48], [0, .48]], 12, h.P, hex(0x6b4326)); K.turnup(B, F, 0, 1.25, .16, [[.375, 0], [.425, .20]], 12, h.P, hex(0xcaa45a)); for (let i = 0; i < 9; i++) { const t = i * 2.4, r = .10 + .04 * i, z = .85 + .09 * (i % 4), x = cos(t) * r, y = 1.25 + sin(t) * r; K.tube(B, [F.P(x * .3, 1.25 + (y - 1.25) * .3, .5), F.P(x, y, z)], .008, 3, h.P, hex(0x5d8a3f)); K.turnup(B, F, x, y, z, [[0, -.04], [.17, .0], [.19, .02]], 7, h.P, hex(0x6f9c48)); K.turnup(B, F, x, y, z + .02, [[.19, 0], [0, -.035]], 7, h.P, hex(0x7fae52)); }
      for (const u of [-1.4, 1.35]) { K.turnup(B, F, u, 1.1, .03, [[.13, 0], [.05, .10], [.05, .18], [.12, .24], [.14, .32], [0, .33]], 6, h.P, INK); }
    }
  },
  // ---------- 130 นครใน: ตึกปูนเก่าสามชั้น บานเกล็ดขาว เสากลมเทา ลูกกรงดาดฟ้า ----------
  3: {
    design(h) { h.clean = false; h.sc = hex(0x94796a, 40); h.hd = 3.3; h.Z = [h.h1, (h.h1 + h.H) / 2]; },
    big(h, B) {
      const { a, b, h1, H, Z, wc } = h, s = H - Z[1]; h.q(B, [a, 0], [b, 0], -.05, .2, [0, 0, 1.4, .12], 'f_conc', hex(0xb5ada0)); h.pierce(B, .2, h1, [-1, 1].map(e => [e * 1.2, .2, 1.42, 3.05, 1]), wc, .22, 'o_plas'); for (const z of Z) h.pierce(B, z, z + s, [-1, 1].map(e => [e * 1.12, z + .62, 1.18, 2.55, 1]), wc, .15, 'o_plas');
      h.q(B, [a, -.22], [b, -.22], .2, h1, [0, .3, 1.4, .95], 'o_plas', mul(wc, .95)); h.q(B, [a, -.15], [b, -.15], h1, H, [0, 0, 1, 1], h.P, mul(wc, .8)); h.sides(B); h.back(B); h.terrace(B, h.plan, H, .18, .2, hex(0xaaa294));
    },
    far(h, B) {
      const { a, b, d, w, h1, H, Z, K, F } = h, s = H - Z[1], wh = hex(0xeceae2), gy = hex(0x9ea09c), co = hex(0xb1aba0), pl = hex(0xe2ddcf);
      for (const e of [-1, 1]) { const u = e * 1.2; h.win(B, u, .2, 1.42, 2.36, 0, wh, -.20); h.box(B, u, -.14, 2.52, 1.42, .08, .12, pl, 59); h.cut(B, u - .50, u + .50, 2.58, 3.24, [.02, .03, .48, .40], pl, -.19); h.moul(B, u, 2.54, .73, .90, .08, pl); h.box(B, u, .05, 3.36, .16, .26, .13, pl, 27); for (const q of [-1, 1]) h.pil(B, u + q * .82, .2, 2.56, .17, .08, .5, pl); }
      for (const z of [...Z, H]) { const v = z === H ? .62 : .92; h.box(B, 0, v / 2, z - .11, w + .1, .15, v, co, 63, h.L('f_conc')); h.box(B, 0, .08, z - .30, w, .19, .16, pl, 49); for (const u of [a + .20, b - .20]) h.scroll(B, u, z - .11, v - .2, .60, pl); }
      for (const z of Z) { for (const e of [-1, 1]) { const u = e * 1.12, y = z + .62, zc = y + 1.96; h.win(B, u, y, 1.18, 1.96, 0, wh, -.13); h.fan(B, u, zc, .57, GLASS, wh, -.13, 6); h.moul(B, u, zc, .62, .78, .08, wh); h.moul(B, u, zc, .84, .90, .05, wh); h.box(B, u, .05, zc + .74, .15, .26, .12, wh, 27); h.box(B, u, .08, y - .10, 1.40, .10, .18, wh, 59); h.cut(B, u - .5, u + .5, y - .50, y - .14, [.505, .012, .995, .245], wh, .02); } for (const u of [-2.02, 0, 2.02]) h.round(B, u, .06, z + .05, s - .42, .125, gy, true, wh); for (const e of [-1, 1]) h.quoin(B, e * (w / 2 - .19), z + .06, z + s - .34, .36, pl); h.cut(B, -.42, .42, z + s - .82, z + s - .34, [.02, .03, .48, .49], wh, .03); }
      for (const e of [-1, 1]) h.quoin(B, e * (w / 2 - .19), .2, h1 - .34, .36, pl); const gb = hex(0xb9b2a4); h.tc = gb; h.pediment(B, H + .92); for (const e of [-1, 1]) h.bal(B, e > 0 ? 1.55 : a + .2, e > 0 ? b - .2 : -1.55, H + .18, .72, .02, gb); for (const u of [a + .16, -1.5, 1.5, b - .16]) { h.box(B, u, .02, H + .18, .30, .90, .28, gb, 31); h.box(B, u, .02, H + 1.08, .40, .09, .38, gb, 63); h.box(B, u, .02, H + 1.17, .18, .16, .18, gb, 31); } h.tc = hex(h.trim);
      for (const i of [0, 1]) { const n = h.nb[i], G = i ? h.side([b, 0], [b, -d]) : h.side([a, -d], [a, 0]), lo = n ? n.H + .2 : 0; for (const z of Z) if (z + .6 > lo) for (const u of [-4.4, -.6, 3.2]) { G.box(B, u, .012, z + .86, .98, 1.36, .02, hex(0xc9a98a), 27); G.win(B, u, z + .92, .82, 1.22, 0, wh, .03); G.box(B, u, .16, z + 2.26, 1.22, .10, .34, co, 63, h.L('f_conc')); G.box(B, u, .10, z + 2.16, 1.05, .10, .20, pl, 59); } for (const z of [...Z, H - .06]) if (z > lo) G.box(B, 0, .05, z - .06, d, .12, .10, co, 49, h.L('f_conc')); G.bal(B, G.a + .1, G.b - .1, H + .18, .72, -.10, gb); for (let k = 0; k < 5; k++) { const u = G.a + .16 + k * (d - .32) / 4; G.box(B, u, -.1, H + .18, .28, .92, .26, gb, 31); G.box(B, u, -.1, H + 1.10, .38, .08, .36, gb, 63); } }
      void K; void F;
    },
    boards: h => [h.num('130', -.02, .06, 1.75)],
    close(h, B) { pot(h.K, B, h, -.02, .30, .14, .9, 9); h.step(B, -1.2, 1.5, 1, .2, 'f_conc', hex(0xb5ada0)); h.step(B, 1.2, 1.5, 1, .2, 'f_conc', hex(0xb5ada0)); }
  },
  // ---------- 132 นครใน: ตึกเหลืองสองชั้น ไหกระเบื้องเรียงแถว ศาลาจีนบนดาดฟ้า ----------
  4: {
    design(h) { h.hd = 3.40; h.rec = 1.5; },
    big(h, B) {
      const { a, b, h1, H, hd, z0, rec, wc } = h, up = [0, 1, 0]; h.q(B, [a, 0], [b, 0], -.05, z0, [0, 0, 1.4, .12], 'f_stone', hex(0xe0b98a)); h.flat(B, a, 0, z0, b, -rec, z0, 'o_terra', ASIS, up, 4); h.flat(B, a, 0, hd, b, -rec, hd, h.P, mul(wc, .96), [0, -1, 0], 4); h.plas(B, [a, 0], [a, -rec], z0, hd, wc); h.plas(B, [b, -rec], [b, 0], z0, hd, wc); h.plas(B, [a, 0], [b, 0], hd, h1); h.plas(B, [a, -rec], [b, -rec], z0, hd, wc);
      h.pierce(B, h1, H, [-1, 1].map(e => [e * 1.24, h1 + .72, 1.18, 2.78, 1]), wc, .18); h.q(B, [a, -.18], [b, -.18], h1, H, [0, 0, 1, 1], h.P, DUSK); h.sides(B); h.back(B); h.terrace(B, h.plan, H, .18);
    },
    far(h, B) {
      const { a, b, w, h1, H, hd, z0, rec, K, F, wc } = h, wh = SNOW, wd = hex(0x5b2216), gr = hex(0x1f5f4c), bl = hex(0x1f2f72), co = hex(0xc9b98e);
      h.q(B, [-2.2, -rec + .02], [2.2, -rec + .02], z0, 3.2, [0, 0, 1, 1], h.P, DUSK, 1); for (const u of [-2.22, 2.22]) h.box(B, u, -rec + .08, z0, .16, 3.06, .18, wd, 11); h.box(B, 0, -rec + .08, 3.20, 4.6, .12, .18, wd, 59); h.box(B, 0, -rec + .08, 2.42, 4.4, .12, .16, wd, 59);
      for (const u of [-1.42, 0, 1.42]) { h.q(B, [u - .64, -rec + .05], [u + .64, -rec + .05], 2.58, 3.16, [.415, .225, .6425, .3425], 'o_roomb', ASIS, 2); for (const e of [-.68, .68]) h.box(B, u + e, -rec + .07, 2.52, .07, .70, .12, wd, 11); } for (const u of [-.72, .72]) h.box(B, u, -rec + .06, z0, .08, 2.24, .12, wd, 11);
      for (const s of [-1, 1]) for (const [x, an] of [[2.12, 1.15], [1.75, .95]]) { const G = K.turn(F, s * x, -rec + .12, s > 0 ? PI - an : an); G.box(B, .20, 0, z0 + .03, .40, 2.16, .045, h.P, hex(0x8a2f1d), 2, 63); for (const [z, t] of [[.18, .55], [.85, .20], [1.18, .82]]) for (const e of [1, -1]) G.box(B, .20, e * .026, z0 + z, .28, t, .008, GL, GOLD, 2, 63); }
      h.box(B, 0, .62, h1 - .12, w + .1, .16, 1.24, wc, 63, h.L('f_conc')); h.box(B, 0, 1.18, h1 + .02, w + .1, .07, .18, co, 59); for (const u of [a + .18, b - .18]) h.scroll(B, u, h1 - .12, .86, .74, hex(0xd9cfa8)); for (const e of [-1, 1]) { h.quoin(B, e * (w / 2 - .18), .2, hd, .36, mul(wc, 1.02)); h.quoin(B, e * (w / 2 - .17), h1 + .10, H - .75, .34, mul(wc, 1.03)); h.box(B, e * (w / 2 - .18), .06, H - .74, .40, .34, .14, wh, 63); }
      for (const e of [-1, 1]) { const u = e * 1.24, y = h1 + .72, zc = y + 2.19; for (let i = 0; i <= 7; i++) h.box(B, u - .52 + i * .149, -.12, y + .5, .022, 1.72, .022, wh, 11); h.box(B, u, -.10, y + 1.42, 1.18, .07, .06, hex(0xb98a6a), 59); h.box(B, u, -.08, y, 1.18, .56, .05, wh, 59, h.L('w_plain_a')); h.box(B, u, -.12, zc - .04, 1.18, .08, .08, wh, 59); h.fan(B, u, zc + .02, .57, GLASS, wh, -.14, 7); h.moul(B, u, zc, .62, .80, .10, wh); h.moul(B, u, zc, .86, .93, .06, wh); h.box(B, u, .07, zc + .74, .16, .28, .16, wh, 27); for (const s of [-1, 1]) { h.pil(B, u + s * .70, y - .02, zc + .02, .17, .09, .45, wh); h.leaf(B, u + s * .60, .02, y + .52, .52, 1.66, s > 0 ? .95 : PI - .95, wh, 0, s > 0); } h.box(B, u, .10, y - .12, 1.62, .11, .22, wh, 59); }
      for (const [u, c] of [[-2.21, bl], [-.36, gr], [.36, gr], [2.21, bl]]) for (let i = 0; i < 4; i++) { const z = h1 + .95 + .46 * i; h.box(B, u, .07, z - .04, .20, .035, .16, wh, 59); K.turnup(B, F, u, .09, z, [[.06, 0], [.105, .12], [.11, .20], [.07, .28], [.05, .30], [.065, .34], [0, .34]], 8, h.P, c); }
      h.band(B, H - .52, .10, .08, wc); h.box(B, 0, .30, H - .10, w + .1, .16, .62, co, 63, h.L('f_conc')); const pc = hex(0xb9b19c); h.bal(B, a + .3, b - .3, H + .18, .66, .10, pc); for (const i of [0, 1]) { const G = i ? h.side([b, 0], [b, -9]) : h.side([a, -9], [a, 0]); if (!h.nb[i] || h.nb[i].H < H + 1) G.bal(B, G.a, G.b - (i ? 0 : .2), H + .18, .66, -.1, pc); } for (const u of [a + .16, 0, b - .16]) { h.box(B, u, .10, H + .18, .30, .80, .28, pc, 31); K.turnup(B, F, u, .10, H + .98, [[.09, 0], [.17, .16], [.18, .28], [.10, .42], [.08, .46], [.11, .52], [0, .52]], 9, h.P, gr); }
      const c0 = -3.6, R = 2.15, D = 1.75, zp = H + 2.55, rd = hex(0x54201a), tl = hex(0x7c4030); for (const u of [-1, 1]) for (const v of [-1, 1]) h.box(B, u * 1.65, c0 + v * 1.25, H, .15, 2.55, .15, rd, 15); for (const v of [1.25, -1.25]) { h.box(B, 0, c0 + v, zp - .26, 3.4, .26, .12, rd, 63); h.cut(B, -1.55, 1.55, zp - .62, zp - .28, [0, .03, 2, .47], hex(0x8a3a28), c0 + v + .05, 'x_bal'); } for (const u of [-1.65, 1.65]) h.box(B, u, c0, zp - .26, .12, .26, 2.6, rd, 63);
      const e4 = [[-R, c0 + D, 0], [R, c0 + D, 1], [R, c0 - D, 1], [-R, c0 - D, 0]]; h.tent(B, e4, [[-1.0, c0], [1.0, c0]], zp - .04, zp + 1.0, 'r_china', tl); h.poly(B, e4.map(q => [q[0], q[1]]), zp - .07, 'k_wood', hex(0x6a3a2a), -1, 3); h.box(B, 0, c0, zp + .94, 2.3, .16, .18, tl, 63); for (const [u, v] of e4) { const l = hypot(u, v - c0); K.blade(B, F, u * .80, c0 + (v - c0) * .80, zp + .16, u / l, (v - c0) / l, [[0, 0], [.40, -.20], [.66, -.02], [.70, .26], [.52, .10], [.10, .16]], .09, h.P, tl); }
    },
    boards: h => [h.num('132', h.a + .18, .07, 1.85)],
    close(h, B) { const { K, F, z0 } = h; form(h, B, -1.25, -.95, z0, SNOW, hex(0x5a7aa0)); form(h, B, 1.25, -.95, z0, SNOW, hex(0x3a3f8a)); h.step(B, 0, 3.6, 2, .2, 'f_stone', hex(0xe0b98a)); for (const s of [-1, 1]) pot(K, B, h, s * 2.35, .42, .14, 1.35, 16); lantern(K, B, F, 0, -.7, 2.95, .16, hex(0x8a2f1d)); }
  },
  // ---------- 115 นครใน ร้านหนังสือ ดอท.บี: เรือนสีชมพูอ่อน ช่องแสงพัดสีน้ำตาล ----------
  P: {
    design(h) { h.hd = 3.25; h.uc = hex(0xe8d6d0); h.roof = { k: 'zinc', tan: .16, ov: 1.15, c: hex(0x9a8a80) }; },
    big(h, B) {
      const { a, b, h1, H, wc } = h, pk = hex(0xdcbfb4); h.pierce(B, 0, h1, [[-1.92, .34, 1.36, 2.72], [1.12, .78, 3.05, 2.32]], pk, .55); h.q(B, [a, -.55], [b, -.55], 0, h1, [0, 0, 1, 1], h.P, DUSK); h.pierce(B, h1, H - .55, [-1, 1].map(e => [e * 1.88, h1 + .42, 1.02, 1.95]), h.uc, .12, 'k_wood'); h.q(B, [a, -.12], [b, -.12], h1, H - .55, [0, 0, 1, 1], h.P, hex(0x2a1f1c)); h.q(B, [a, -.02], [b, -.02], H - .55, H, [0, 0, 1, 1], h.P, hex(0x2b2624)); void wc; h.sides(B); h.back(B); h.top(B);
    },
    far(h, B) {
      const { a, b, w, h1, H, K, F } = h, br = hex(0x6d3b30), wh = hex(0xf0ebe4), gn = hex(0xd3ddd2), pk = hex(0xe2c8be);
      h.box(B, 0, .22, h1 - .16, w + .1, .34, .44, hex(0xc3b4aa), 63, h.L('f_conc')); for (let i = 0; i < 9; i++) h.box(B, a + .1 + i * (w - .2) / 8, .0, H - .54, .05, .44, .04, hex(0x4a3a34), 11); h.box(B, 0, .02, H - .60, w, .10, .10, br, 59);
      for (const u of [a + .06, -2.42, -1.34, -.52, .52, 1.34, 2.42, b - .06]) h.box(B, u, .03, h1 + .18, .085, H - h1 - .76, .07, br, 11); h.box(B, 0, .04, h1 + .18, w, .09, .10, br, 59);
      for (const u of [-1.88, 0, 1.88]) { const y = h1 + .42, zc = y + 2.02; h.fan(B, u, zc, .52, hex(0x3a2622), br, .03, 7); h.moul(B, u, zc, .54, .62, .06, br); if (u) { h.bal(B, u - .5, u + .5, y, .78, -.04, wh); for (const s of [-1, 1]) h.leaf(B, u + s * .52, .03, y, .46, 1.93, s > 0 ? .5 : PI - .5, gn, 0, s > 0); } else { h.win(B, 0, y, .98, 1.95, 0, gn); h.box(B, 0, .045, y + .72, .80, .42, .03, wh, 27); } }
      for (const u of [-2.72, -.94, .94, 2.72]) h.cut(B, u - .13, u + .13, H - 1.12, H - .72, [.04, .04, .24, .44], hex(0x3a2a28), .05, 'x_bal'); for (const u of [-.94, .94]) h.win(B, u, h1 + .42, .60, 1.93, 0, gn, .03);
      const zz = H - .18; h.box(B, 0, 1.12, zz - .13, w + .36, .15, .11, hex(0x7a4a34), 63); h.cut(B, a, b, H - .52, H - .08, [0, .53, 1, .97], hex(0x4a403c), .0, 'x_win', 1);
      { const u0 = -.40, u1 = 2.64; for (let i = 0; i <= 23; i++) h.box(B, u0 + i * (u1 - u0) / 23, .0, .78, .022, 2.32, .022, wh, 11); for (const z of [.78, 1.55, 2.36, 3.06]) h.box(B, (u0 + u1) / 2, .0, z, u1 - u0, .035, .03, wh, 59); h.box(B, 1.12, .04, .68, 3.2, .10, .16, pk, 59); h.q(B, [u0, -.30], [u1, -.30], .78, 3.1, [0, .003, .9, .497], 'o_roomb', ASIS, 1); }
      h.box(B, -1.92, -.28, .34, 1.30, 2.66, .05, hex(0x3a2c28), 11); h.q(B, [-2.36, -.24], [-1.48, -.24], .36, 2.52, [0, 0, 1, 1], h.P, hex(0x1a1a1c), 1); for (const s of [-1, 1]) h.box(B, -1.92 + s * .50, -.23, .34, .09, 2.24, .07, hex(0x8a6a5c), 11); h.box(B, -1.92, -.23, 2.52, 1.1, .10, .08, hex(0x8a6a5c), 59);
      h.step(B, -1.92, 1.42, 2, .34, 'f_conc', hex(0xcbb5aa)); h.plant(B, 2.85, .55, .14, 1.7, 1.9, 0, 'x_bush', 4); h.plant(B, 3.0, .45, 1.35, 1.9, 2.0, 2, 'x_bush', 4, .4); h.plant(B, 2.8, .4, 2.9, 1.7, 1.9, 0, 'x_bush', 4, .8); K.tube(B, [F.P(2.95, .4, .14), F.P(3.0, .4, 1.9), F.P(2.85, .38, 3.6)], [.06, .05, .03], 5, h.P, hex(0x6b5442));
    },
    boards: h => [h.num('115', h.a + .22, .03, 1.95), { F: h.F, u: h.a + .34, v: .06, z: 2.62, w: .52, h: .52, px: 220, bg: '#f7f5ef', fg: '#2b2b2b', edge: '#c9b7ad', t: [['dot.b', .34, .42, , 700], ['ดอท.บี ร้านหนังสือ', .13, .74]] }, { F: h.F, u: .35, v: -.02, z: 2.05, w: .72, h: .92, px: 260, bg: '#f0e6c8', fg: '#2f5a4a', t: [['อ่าน', .24, .28, , 700], ['หนังสือ', .24, .54, '#b5462f', 700], ['ที่เมืองเก่า', .15, .80]] }, { F: h.F, u: 1.45, v: -.02, z: 2.12, w: 1.05, h: .80, px: 320, bg: '#2f6f8f', fg: '#fff3d6', t: [['BOOKS', .34, .36, , 700], ['สงขลา', .28, .72, '#ffd36a', 700]] }],
    close(h, B) {
      const { K, F } = h; bicycle(K, B, K.turn(F, .55, .42, .05), 0x3f7fb5); const c = [0xe9b84a, 0xf4f1ea, 0x7fb0c9, 0xd9775a, 0xc9d9a0]; for (let i = 0; i < 17; i++) { const u = -2.75 + i * .335, z = 3.02 - .10 * sin(PI * ((i % 8.5) / 8.5)); for (const s of [1, -1]) h.quad(B, [[u - .09, .30, z], [u + .09, .30, z], [u + .09, .31, z - .24], [u - .09, .31, z - .24]], h.P, hex(c[i % 5]), [0, s, 0]); } K.tube(B, [F.P(-2.9, .30, 3.03), F.P(0, .30, 2.98), F.P(2.9, .30, 3.03)], .006, 3, h.P, INK);
    }
  },
  // ---------- เรือนเก่าบ้านนครใน: ชั้นเดียว หลังคากระเบื้องยาว ระเบียงเสาดำ ซุ้มโค้งประดับจาน ----------
  H: {
    design(h) { h.hd = 2.72; h.rec = 2.3; h.clean = false; h.fire = true; h.wc = hex(0x4a4541, 60); h.tc = hex(0xb1aba1); h.roof = { k: 'tile', l: 'r_lanna', tan: .54, ov: .78, c: hex(0x66503f) }; h.U = [h.a + .13, -2.2, .85, h.b - 1.15]; h.D.rear = []; },
    big(h, B) {
      const { a, b, d, h1, H, hd, rec, wc } = h, z0 = .22, up = [0, 1, 0], gy = hex(0xa39d93), dk = hex(0x35302d); h.q(B, [a, 0], [b, 0], -.05, z0, [0, 0, 2.4, .12], 'f_stone', hex(0xa49a8c)); h.flat(B, a, 0, z0, b, -rec, z0, 'f_brick', hex(0xb79a86), up, 2.4); h.flat(B, a, 0, h1, b, -rec, h1, 'k_wood', hex(0x3a2f29), [0, -1, 0], 4); h.q(B, [a, -rec], [b, -rec], z0, h1, [0, .3, 2.4, .95], 'o_plas', dk); h.plas(B, [a, 0], [a, -rec], z0, h1, dk);
      const G = h.side([b, 0], [b, -d]); G.pierce(B, 0, H, [[G.a + 1.28, z0, 1.42, 2.36, 1]], gy, .32, 'o_plas'); h.q(B, [b - .32, -.57], [b - .32, 0], z0, h1, [0, .3, .15, .95], 'o_plas', gy); h.q(B, [b - .32, -rec], [b - .32, -1.99], z0, h1, [0, .3, .1, .95], 'o_plas', gy); h.skip = 1; h.plas(B, [b - .62, 0], [b, 0], 0, H, gy, true); h.q(B, [b - .62, -.02], [b - .62, -.45], z0, h1, [0, .3, .1, .95], 'o_plas', gy); h.q(B, [a, 0], [b - .62, 0], h1 - .02, H, [0, 0, 2.2, .14], 'k_wood', hex(0x3a2f29)); h.wc = gy; h.sides(B); h.back(B); h.top(B); h.wc = wc;
    },
    far(h, B) {
      const { a, b, d, h1, H, hd, rec, U, K, F } = h, z0 = .22, dk = hex(0x37322f), wd = hex(0x45362d); for (const u of U) { h.box(B, u, -.14, z0, .24, h1 - z0, .24, dk, 15, h.L('k_wood')); h.box(B, u, -.14, z0, .32, .22, .32, hex(0x5a534d), 31); } h.box(B, (a + b - .62) / 2, -.12, hd, b - a - .62, h1 - hd + .05, .16, wd, 63, h.L('k_wood')); h.box(B, (a + b - .62) / 2, .02, hd - .06, b - a - .62, .08, .12, dk, 63);
      for (const [u, w] of [[-3.45, 1.35], [-.70, 1.5], [2.2, 1.35]]) { h.doorway(B, u, -rec, z0, w, 2.15, hex(0x241c18)); h.leaf(B, u - w / 2 + .03, -rec + .08, z0, w / 2, 2.12, .9, hex(0x6a5042), 6, 0); h.leaf(B, u + w / 2 - .03, -rec + .08, z0, w / 2, 2.12, PI - .9, hex(0x6a5042), 6, 1); }
      h.eaves(B); const G = h.side([b, 0], [b, -d]), x = G.a + 1.28; G.box(B, x, -.16, z0 + 1.72, 1.42, .035, .05, STEEL, 63);
    },
    boards(h) { const G = h.side([h.b, 0], [h.b, -h.d]), x = G.a + 1.28, zc = .22 + 1.65, D = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) D.push([G.F, x + s * .87, .02, .38 + i * .235]); for (let i = 0; i <= 10; i++) D.push([G.F, x + cos(PI * i / 10) * .87, .02, zc + sin(PI * i / 10) * .87]); return [h.china(D, .098, '#4a6a84', 72), h.china([[-1.62, 1.95], [.22, 1.95], [-4.3, 1.9], [3.05, 1.95]].map(([u, z]) => [h.F, u, .03 - h.rec, z]), .19),h.script(h.F, (h.U[1] + h.U[2]) / 2, -.02, h.hd - .06, 2.0, .46, 'บ้านนครใน', '#e2b13c'), h.script(G.F, G.a + 1.28, -.13, .22 + 1.73, 1.12, .36, 'บ้านนครใน', '#e9b843'), { F: h.F, u: h.b - .98, v: .02, z: 1.55, w: .62, h: .48, bg: '#f3f1ea', fg: '#24324a', edge: '#8a8f96', t: [['บ้านนครใน', .28, .27, , 700], ['เปิดให้เข้าชม', .20, .56], ['OPEN', .17, .81]] }]; },
    close(h, B) {
      const { a, hd, h1, rec, U, K, F } = h, z0 = .22; for (const [u, v, t] of [[-3.6, -1.5, .2], [-2.75, -1.55, -.25], [-1.25, -1.5, .2], [.1, -1.5, -.2], [1.75, -1.5, .15], [2.9, -1.55, -.3]]) chair(h, B, u, v, z0, t); for (const u of [-1.75, .4, 3.0]) { K.turnup(B, F, u, -.62, z0, [[.12, 0], [.19, .10], [.21, .30], [.24, .34], [.20, .34], [0, .30]], 9, h.P, hex(0xc9cdc8)); h.plant(B, u, -.62, z0 + .28, .72, .72, 2, 'x_bush', 3); }
      const rope = SNOW, S = [U[0], U[1], U[2], h.b - .75]; for (let k = 0; k < 3; k++) { const p = S[k], q = S[k + 1], c = []; for (let i = 0; i <= 8; i++) { const t = i / 8; c.push(F.P(p + (q - p) * t, .06, h1 - .05 - .30 * sin(PI * t))); } K.tube(B, c, .035, 5, h.P, rope); } for (const u of S) { K.turnup(B, F, u, .07, h1 - .18, [[0, 0], [.08, .04], [.10, .12], [.07, .20], [0, .22]], 7, h.P, rope); for (const s of [-.05, .05]) K.tube(B, [F.P(u + s, .07, h1 - .14), F.P(u + s * 1.7, .07, h1 - .52)], [.03, .045], 5, h.P, rope); }
      void a; void hd; void rec; const E = h.side([h.b, 0], [h.b, -h.d]); for (const u of [E.a + .28, E.a + 2.3]) K.turnup(B, E.F, u, .22, .02, [[.10, 0], [.10, .05], [.03, .07], [.03, .22], [.10, .26], [.11, .42], [0, .5]], 6, h.P, INK);
    }
  },
  // ---------- 119 นครใน: ตึกเก่าหน้าจั่ว ผนังข้างคราบดำ ระเบียงลูกกรงเขียวน้ำทะเล ----------
  G: {
    design(h) { h.clean = false; h.hd = 3.0; h.sc = hex(0x57504a, 30); h.fire = false; h.roof = { k: 'tile', tan: .50, ov: 1.45, c: hex(0x8a5a48) }; h.Z = [h.h1, (h.h1 + h.H) / 2]; },
    big(h, B) { const { a, b, h1, H, Z, wc } = h; h.plas(B, [a, 0], [b, 0], h.hd, h1, wc); h.q(B, [a, 0], [b, 0], -.05, .2, [0, 0, 1.3, .12], 'f_conc', hex(0xa9a094)); h.q(B, [a, 0], [b, 0], .2, h.hd, [0, .503, 1, .997], 'o_front', hex(0x9fa8a4)); for (const z of Z) h.plas(B, [a, 0], [b, 0], z, z + H - Z[1], wc); h.wc = h.sc; h.sides(B); h.back(B); h.top(B); h.wc = wc; },
    far(h, B) {
      const { a, b, w, h1, H, Z, K, F } = h, tq = hex(0x5f9f98), wh = hex(0xeceae2), s = H - Z[1]; for (const z of Z) for (const u of [-1.5, 0, 1.5]) z === Z[1] && !u ? h.win(B, u, z + .08, 1.0, 2.1, 0, hex(0x7f9f98)) : h.win(B, u, z + .85, .98, 1.32, 5, hex(0xb9c0ba));
      h.box(B, 0, .58, Z[1] - .12, w, .14, 1.16, mul(h.wc, .95), 63, h.L('f_conc')); h.bal(B, a + .1, b - .1, Z[1] + .02, .78, 1.02, tq); for (const u of [a + .08, 0, b - .08]) { h.box(B, u, 1.02, Z[1] + .02, .15, s - .60, .15, wh, 15); } for (const i of [0, 1]) { const G = i ? h.side([b, 1.0], [b, 0]) : h.side([a, 0], [a, 1.0]); G.bal(B, G.a, G.b, Z[1] + .02, .78, -.06, tq); }
      h.eaves(B); const z = H - .5 * 1.45; for (const v of [1.38]) h.cut(B, a - .02, b + .02, z - .34, z + .02, [0, .03, 3, .47], wh, v, 'x_bal'); h.box(B, 0, 1.40, z - .03, w + .1, .09, .06, wh, 63); h.awn(B, [[a + .05, 0], [b - .05, 0]], 1.35, h1 - .15, h1 - .62, hex(0x7f6a58), .10, h.L('r_metal')); void K; void F;
    },
    boards: h => [h.num('119', h.b - .2, .03, 2.1)],
    close(h, B) { pot(h.K, B, h, h.a + .35, .32, .14, 1.1, 4); pot(h.K, B, h, h.b - .35, .32, .14, .95, 19); }
  },
  ...CORNER
};
/** แนวกันชนของรั้วลานหน้าบ้านนครใน (ฝั่งนครนอก) และกระถางบัว: เดินเข้าลานทางประตูรั้วได้ */
export const fences = rows => rows.filter(r => r[6] === '2').flatMap(r => { const F = at(r[1], r[2], r[3]), w = r[4] / 2; return [...line(F, [[-w, 4.4], [-2.9, 4.4], [-2.75, 2.2]], 2.2), ...line(F, [[w, 4.4], [2.9, 4.4], [2.75, 2.2]], 2.2), ...slab(F, -.42, .85, .42, 1.65, .6)]; });
