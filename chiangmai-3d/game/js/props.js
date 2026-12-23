// ของริมทาง: กำแพงเมือง แจ่ง ประตู กำแพงวัด รั้วบ้าน เสาไฟ สายไฟ เส้นจราจร ป้ายร้าน และกันสาด
import * as T from '../lib/three.min.js';
import { Buf, undelta, rnd, hex, cross } from './buf.js';
import { material } from './light.js';
import { TILE, X0, Y0 } from './city.js';
import { KINGS, SHRINE } from './life.js';

const WHITE = [204, 204, 204, 0];
const FENCE = [0xe9e2d2, 0xded4c0, 0xf0ebe0, 0xd3c3a4, 0xc9d0c8, 0xe3cdb0];

export class Props {
  constructor(city, data) {
    this.city = city; this.L = city.L; this.d = {};
    for (const r of data.props) (this.d[r[0]] ||= []).push(r);
    this.net = data.net; this.signs = data.signs; this.wats = data.wats;
    this.byTile = new Map();
    // far = เห็นได้ถึงระยะกลาง (กำแพง รั้ว เสา), temple = วิหาร/เจดีย์ เห็นได้ไกล, near = ของละเอียดใกล้ตัว
    const add = (x, y, fn, lod = 'far') => { const k = city.key(x, y); let t = this.byTile.get(k); if (!t) this.byTile.set(k, t = { far: [], near: [], temple: [], text: [] }); t[lod || 'near'].push(fn); return t; };
    this.add = add;
    for (const r of this.d.city) { const g = r[2].map(d => undelta(d)); add(g[0][0], g[0][1], B => this.cityWall(B, r[1], g)); }
    for (const r of this.d.wall) { const p = undelta(r[2]); add(p[0], p[1], B => this.watWall(B, p, r[1])); }
    for (const r of this.d.gate) add(r[2], r[3], B => this.watGate(B, r));
    this.d.fence.forEach((r, k) => { const p = undelta(r[2]); add(p[0], p[1], B => this.fence(B, p, r[1], r[3], k)); if (r[1] === 1) add(p[0], p[1], B => this.rails(B, p), false); });
    this.d.pole.forEach((r, k) => add(r[1], r[2], B => r[4] ? this.lamp(B, r) : this.pole(B, r, k)));
    for (const [, a, b] of this.d.wire) { const p = this.d.pole[a], q = this.d.pole[b]; add((p[1] + q[1]) / 2, (p[2] + q[2]) / 2, B => this.wire(B, p, q), false); }
    for (const r of this.d.plate) add(r[1], r[2], (B, S) => this.plate(B, S, r), false).text.push(r[4]);
    add(784, -76, B => this.thaphaeDoors(B));
    add(KINGS.x, KINGS.y, B => this.kingsBase(B)); add(SHRINE.x, SHRINE.y, B => this.shrine(B));
    this.markings();
    this.shops();
    this.signMat = null;
  }

  /** แท่นและขั้นบันไดของอนุสาวรีย์สามกษัตริย์ */
  kingsBase(B) {
    const { x, y, h } = KINGS, st = this.L('f_stone'), g = hex(0xcfc6b6), d = hex(0x8c7f70), P = this.L('plain');
    for (const [w, l, z, t, c] of [[7.6, 10.4, 0, .16, g], [6.4, 9.2, .16, .16, g], [5.2, 8.0, .32, .16, g]]) B.box(x, z, -y, w, t, l, 1, 0, st, c, 2, 31);
    B.box(x, .48, -y, 2.7, .22, 6.1, 1, 0, P, d, 2, 31); B.box(x, .70, -y, 2.3, h - .92, 5.7, 1, 0, st, hex(0xa89a86), 2, 15); B.box(x, h - .22, -y, 2.6, .22, 6.0, 1, 0, P, d, 2, 63);
    B.box(x + 1.17, 1.0, -y, .04, .62, 3.4, 1, 0, P, hex(0x3b2f26), 2, 63);                                                    // แผ่นจารึก
    for (const s of [-1, 1]) { B.box(x + 1.5, .48, -(y + s * 3.5), .8, .5, .8, 1, 0, st, g, 2, 31); this.lathe(B, x + 1.5, .98, -(y + s * 3.5), [[.18, 0], [.30, .16], [.34, .34], [.30, .36], [0, .30]], 10, P, hex(0x7d5a3a)); }
  }

  /** ศาลพญามังราย: ตำแหน่งตามแผนที่ รูปทรงจำลองเป็นศาลเล็กหลังคาซ้อนสามชั้น */
  shrine(B) {
    const { x, y } = SHRINE, z = -y, L = this.L, P = L('plain'), st = L('f_stone'), w = hex(0xf4efe4), g = hex(0xcfc6b6), gold = hex(0xd9a441, 1), G = [251, 1, 251, 1], S = Math.SQRT2;
    for (const [s, h, t] of [[3.5, 0, .16], [3.0, .16, .16]]) B.box(x, h, z, s, t, s, 1, 0, st, g, 2, 31);
    B.box(x, .32, z, 2.5, .44, 2.5, 1, 0, P, w, 4, 31); B.box(x, .74, z, 2.6, .07, 2.6, 1, 0, G, gold, 4, 63);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { B.box(x + a * .98, .80, z + b * .98, .25, 2.0, .25, 1, 0, P, w, 4, 15); for (const h of [.86, 2.62]) B.box(x + a * .98, h, z + b * .98, .34, .10, .34, 1, 0, G, gold, 4, 63); }
    B.box(x, 2.78, z, 2.5, .22, 2.5, 1, 0, P, w, 4, 63); B.box(x, 3.0, z, 2.95, .07, 2.95, 1, 0, G, gold, 4, 63);
    let h = 3.07; for (const [r, q, t] of [[1.72, .95, .60], [1.22, .55, .62], [.74, .10, .82]]) { this.lathe(B, x, h, z, [[r * S, 0], [q * S, t]], 4, L('r_lanna'), hex(0xa8562f), Math.PI / 4, 2, false); for (const a of [-1, 1]) for (const b of [-1, 1]) this.bud(B, x + a * r * .96, h, z + b * r * .96, .07, .38, G, gold); h += t * .82; }
    this.bud(B, x, h + .05, z, .11, 1.0, G, gold);
    B.box(x, .81, z - .25, 1.1, .34, .5, 1, 0, P, hex(0x8c2f22), 4, 31); B.box(x, 1.15, z - .25, .74, .98, .14, 1, 0, G, gold, 4, 63); this.lathe(B, x, 2.13, z - .25, [[.37 * S, 0], [.05, .34]], 4, G, gold, Math.PI / 4, 2, false);
    for (const a of [-.62, .62]) this.lathe(B, x + a, .81, z + .62, [[.10, 0], [.15, .10], [.16, .26], [.13, .30], [.17, .36], [.12, .50], [0, .56]], 9, P, hex(0xf0a21c)); this.lathe(B, x, .81, z + .60, [[.13, 0], [.20, .10], [.22, .22], [0, .20]], 10, P, hex(0x7d5a3a));
  }

  // ---------------------------------------------------------------- กำแพงเมืองอิฐ
  cityWall(B, kind, rings) {
    const L = this.L, br = L('t_brick'), H = kind === 'thaphae' ? 4.5 : kind === 'gate' ? 3.7 : 3.3, r = rings[0], c = kind === 'thaphae' ? hex(0xe0c8b8) : hex(0xcdbcae);
    for (const q of rings) for (let a = 0, m = q.length; a < m; a += 2) {
      const x = q[a], y = q[a + 1], p = q[(a + 2) % m], z = q[(a + 3) % m], d = Math.hypot(p - x, z - y);
      if (d < .05) continue;
      const ux = (p - x) / d, uy = (z - y) / d;
      B.quad([x, -.1, -y], [p, -.1, -z], [p, H, -z], [x, H, -y], [0, 0, d / 4, H / 3.3], br, c);
      if (d > 1.6) {                                       // ใบเสมาบนกำแพง (ของเก่าบางช่วงหายไป)
        const n = Math.max(1, Math.round(d / 1.55));
        for (let k = 0; k < n; k++) {
          if (kind === 'bastion' && rnd(k + a * 7, x * 3) < .45) continue;
          const t = (k + .5) * d / n, w = Math.min(.95, d / n * .62), px = x + ux * t - uy * -.26, py = y + uy * t - ux * .26;
          const h = kind === 'bastion' ? .35 + .5 * rnd(k, y) : .82, ix = -uy, iy = ux;
          B.box(x + ux * t + ix * .27, H, -(y + uy * t + iy * .27), w, h, .5, ux, -uy, br, c, 4, 31);
        }
      }
    }
    this.city.poly(B, rings, H, L('f_brick'), hex(0xb9a595), 0);
    if (kind === 'thaphae') return;
  }
  /** บานประตูไม้ใหญ่ของประตูท่าแพ (เปิดอยู่) */
  thaphaeDoors(B) {
    const l = this.L('w_wood'), c = hex(0xa88468);
    for (const [y, s] of [[-73.4, 1], [-78.2, -1]]) {
      B.box(784.1, 0, -y, .16, 4.1, 2.5, 1, 0, l, c, 3);
      for (const h of [.5, 2, 3.5]) B.box(784.1, h, -y, .24, .16, 2.5, 1, 0, this.L('plain'), hex(0x3a3632), 3);
    }
  }

  // ---------------------------------------------------------------- กำแพงวัดและซุ้มประตู
  run(p, fn) { for (let i = 0; i + 3 < p.length; i += 2) { const d = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (d > .02) fn(p[i], p[i + 1], p[i + 2], p[i + 3], d, (p[i + 2] - p[i]) / d, (p[i + 3] - p[i + 1]) / d); } }
  bar(B, x, y, p, q, d, ux, uy, h0, h1, t, l, c, k = 4, top = true) {
    const nx = uy * t / 2, ny = -ux * t / 2, e = Math.min(t / 2, .2);
    x -= ux * e; y -= uy * e; p += ux * e; q += uy * e; d += 2 * e;
    B.quad([x + nx, h0, -y - ny], [p + nx, h0, -q - ny], [p + nx, h1, -q - ny], [x + nx, h1, -y - ny], [0, 0, d / k, (h1 - h0) / k], l, c);
    B.quad([p - nx, h0, -q + ny], [x - nx, h0, -y + ny], [x - nx, h1, -y + ny], [p - nx, h1, -q + ny], [0, 0, d / k, (h1 - h0) / k], l, c);
    if (top) B.quad([x + nx, h1, -y - ny], [p + nx, h1, -q - ny], [p - nx, h1, -q + ny], [x - nx, h1, -y + ny], [0, 0, d / k, t / k], l, c);
    B.quad([p + nx, h0, -q - ny], [p - nx, h0, -q + ny], [p - nx, h1, -q + ny], [p + nx, h1, -q - ny], [0, 0, t / k, (h1 - h0) / k], l, c);
    B.quad([x - nx, h0, -y + ny], [x + nx, h0, -y - ny], [x + nx, h1, -y - ny], [x - nx, h1, -y + ny], [0, 0, t / k, (h1 - h0) / k], l, c);
  }
  watWall(B, p, w) {
    const L = this.L, brick = rnd(w, 9) < .22, l = L(brick ? 't_brick' : 'w_plain_b'), lp = L('plain'), c = brick ? hex(0xd9c6b8) : hex([0xf4efe4, 0xf4efe4, 0xeee2c8, 0xf1e6d0][w % 4], w), cap = hex(brick ? 0xb98f78 : [0xc98a63, 0xf2ece0, 0xb9785a][w % 3]);
    this.run(p, (x, y, a, b, d, ux, uy) => {
      this.bar(B, x, y, a, b, d, ux, uy, -.1, 1.42, .24, brick ? l : lp, c, 4, false);
      this.bar(B, x, y, a, b, d, ux, uy, 1.42, 1.54, .42, lp, cap);
      if (!brick) this.bar(B, x, y, a, b, d, ux, uy, -.1, .22, .34, lp, hex(0xb8b0a2), 4);
      const n = Math.max(1, Math.round(d / 4.2));
      for (let k = 0; k < n; k++) { const t = d * k / n; const px = x + ux * t, py = y + uy * t; B.box(px, -.1, -py, .36, 1.82, .36, ux, -uy, brick ? l : lp, c, 4, 15); B.box(px, 1.72, -py, .46, .10, .46, ux, -uy, lp, cap, 4, 63); }
    });
  }
  watGate(B, [, w, x, y, ang, wd, foot]) {
    const L = this.L, lp = L('plain'), ca = Math.cos(ang), sa = Math.sin(ang), white = hex([0xf4efe4, 0xeee2c8][w % 2]), gold = hex(0xd9a441, 1), G = [251, 1, 251, 1], big = !foot && wd > 2.8, h = big ? 3.5 : 2.6, s = big ? .62 : .44;
    for (const e of [-1, 1]) {
      const px = x + ca * e * (wd / 2 + s / 2), py = y + sa * e * (wd / 2 + s / 2);
      B.box(px, -.1, -py, s * 1.45, .55, s * 1.45, ca, -sa, lp, white, 4, 31);
      B.box(px, .45, -py, s, h - .45, s, ca, -sa, lp, white, 4, 15);
      for (const [o, g, t] of [[.70, 1.18, .10], [h - .30, 1.22, .12], [h - .06, 1.5, .12]]) B.box(px, o, -py, s * g, t, s * g, ca, -sa, G, gold, 4, 63);
      if (!big) this.bud(B, px, h + .06, -py, .17, .55, G, gold);
    }
    if (!big) return;
    const span = wd + s * 2 + .5, red = hex(0x9c2f22), P = (u, v, z) => [x + ca * u - sa * v, z, -(y + sa * u + ca * v)];
    B.box(x, h + .06, -y, span, .34, s * .9, ca, -sa, lp, white, 4, 63);
    B.box(x, h + .40, -y, span, .08, s * 1.1, ca, -sa, G, gold, 4, 63);
    let z = h + .48;
    for (const [k, tall] of [[1, .62], [.70, .58], [.42, .62]]) {          // หลังคาซ้อนสามชั้นแบบซุ้มโขง
      const hw = span / 2 * k + .16, d = s * .5 + .34 * k, r = L('r_lanna'), rc = hex(0xa8562f), a = P(-hw, 0, z + .0), b2 = P(hw, 0, z);
      const apex = P(0, 0, z + tall + .35 * k), f = v => [P(-hw, v, z), P(hw, v, z), P(0, v * .55, z + tall + .3 * k)];
      const A = f(-d), C = f(d);
      B.quad(A[0], C[0], C[2], A[2], [0, 0, d, hw / 2], r, rc); B.quad(C[1], A[1], A[2], C[2], [0, 0, d, hw / 2], r, rc);
      this.tri(B, A[1], A[0], A[2], L('t_gable'), WHITE, 1 / 3); this.tri(B, C[0], C[1], C[2], L('t_gable'), WHITE, 1 / 3);
      for (const e of [-1, 1]) this.bud(B, ...P(e * hw, 0, z), .09, .5, G, gold);
      z += tall * .72;
    }
    this.bud(B, ...P(0, 0, z + .38), .10, .85, G, gold);
  }
  tri(B, a, b, c, l, col, k) {
    const n = cross(a, b, c), w = Math.hypot(b[0] - a[0], b[2] - a[2]), i = B.n; B.need(3, 3);
    B.v(a[0], a[1], a[2], ...n, 0, 0, l, col); B.v(b[0], b[1], b[2], ...n, w * k, 0, l, col); B.v(c[0], c[1], c[2], ...n, w * k / 2, (c[1] - a[1]) * k, l, col); B.tri(i, i + 1, i + 2);
  }
  /** ยอดบัวตูม/ปลียอด: รูปหมุน 6 เหลี่ยมปลายแหลม */
  bud(B, x, y, z, r, h, l, c, n = 6) { this.lathe(B, x, y, z, [[r * .55, 0], [r, h * .22], [r * .72, h * .45], [r * .22, h * .72], [0, h]], n, l, c); }
  /** รูปหมุนรอบแกนตั้ง: pts = [[รัศมี, สูง], ...] จากล่างขึ้นบน */
  lathe(B, x, y, z, pts, n, l, c, rot = 0, k = 2, sm = true) {
    const m = pts.length; let v = 0;
    for (let j = 0; j + 1 < m; j++) {
      const [r0, h0] = pts[j], [r1, h1] = pts[j + 1], d = Math.hypot(r1 - r0, h1 - h0) || 1e-6, ny = (r0 - r1) / d, nr = (h1 - h0) / d, i0 = B.n;
      if (d < 1e-4) continue;
      B.need((n + 1) * 2 + n * 2, n * 6);
      const per = 2 * Math.PI * Math.max(r0, r1) / k;
      if (sm) {
        for (let i = 0; i <= n; i++) { const a = rot + i / n * 2 * Math.PI, ca = Math.cos(a), sa = Math.sin(a); B.v(x + ca * r0, y + h0, z - sa * r0, ca * nr, ny, -sa * nr, i / n * per, v / k, l, c); B.v(x + ca * r1, y + h1, z - sa * r1, ca * nr, ny, -sa * nr, i / n * per, (v + d) / k, l, c); }
        for (let i = 0; i < n; i++) { const a = i0 + i * 2; if (r0 > 1e-4) B.tri(a, a + 2, a + 1); if (r1 > 1e-4) B.tri(a + 1, a + 2, a + 3); }
      } else for (let i = 0; i < n; i++) {
        const a = rot + i / n * 2 * Math.PI, b = rot + (i + 1) / n * 2 * Math.PI, w = 2 * Math.sin(Math.PI / n) * Math.max(r0, r1) / k;
        B.quad([x + Math.cos(a) * r0, y + h0, z - Math.sin(a) * r0], [x + Math.cos(b) * r0, y + h0, z - Math.sin(b) * r0], [x + Math.cos(b) * r1, y + h1, z - Math.sin(b) * r1], [x + Math.cos(a) * r1, y + h1, z - Math.sin(a) * r1], [i * w, v / k, (i + 1) * w, (v + d) / k], l, c, 0,
          (q => [Math.cos(q) * nr, ny, -Math.sin(q) * nr])((a + b) / 2));
      }
      v += d;
    }
  }

  // ---------------------------------------------------------------- รั้วบ้าน
  fence(B, p, st, bid, id) {
    const L = this.L, lp = L('plain'), c = hex(FENCE[Math.floor(rnd(bid, 4) * FENCE.length)], bid & 255), H = 1.35 + .5 * rnd(bid, 5);
    const post = (x, y, ux, uy, h, col = c) => { B.box(x, -.1, -y, .26, h + .2, .26, ux, -uy, lp, col, 4, 15); B.box(x, h + .1, -y, .34, .07, .34, ux, -uy, lp, col, 4, 31); };
    this.run(p, (x, y, a, b, d, ux, uy) => {
      if (st === 0) { this.bar(B, x, y, a, b, d, ux, uy, -.1, H, .13, L('w_plain_a', 2), c, 4); this.bar(B, x, y, a, b, d, ux, uy, H, H + .07, .2, lp, c); }
      else if (st === 1) { this.bar(B, x, y, a, b, d, ux, uy, -.1, .62, .16, lp, c); this.bar(B, x, y, a, b, d, ux, uy, 1.46, 1.50, .03, lp, hex(0x4a4d4e)); for (let t = 0; t <= d + .1; t += Math.max(1.4, d / Math.max(1, Math.round(d / 2.6)))) post(x + ux * t, y + uy * t, ux, uy, 1.55); }
      else if (st === 2) this.bar(B, x, y, a, b, d, ux, uy, -.1, H, .16, L(rnd(bid, 6) < .5 ? 't_brick' : 'w_block'), hex(0xe2d6cc), 4);
      else if (st === 3) { this.bar(B, x, y, a, b, d, ux, uy, -.1, H * .92, .62, L('f_grass'), WHITE, 3.1); }
      else if (st === 4) { this.bar(B, x, y, a, b, d, ux, uy, .05, H, .05, L('w_wood'), hex(0xc9b8a4), 4); for (let t = 0; t <= d + .1; t += 2.2) B.box(x + ux * t, -.1, -(y + uy * t), .12, H + .22, .12, ux, -uy, L('w_wood'), hex(0x9a8674), 4, 31); }
      else {                                                 // ประตูรั้ว (ปิดไว้: เป็นบ้านส่วนตัว)
        const g = L(st === 8 ? 'r_metal' : st === 9 ? 'g_garage' : 'w_wood'), gc = hex([0x8f9698, 0x6f7a70, 0xa89080, 0x59646c][bid % 4]);
        if (st === 9) this.bar(B, x, y, a, b, d, ux, uy, .06, 1.62, .05, L('w_wood'), hex(0xb59c86), 4);
        else this.bar(B, x, y, a, b, d, ux, uy, .06, 1.62, .05, g, gc, 2);
        post(x, y, ux, uy, 1.75); post(a, b, ux, uy, 1.75);
      }
    });
  }
  rails(B, p) {
    const l = this.L('plain'), c = hex(0x4a4d4e);
    this.run(p, (x, y, a, b, d, ux, uy) => { const n = Math.floor(d / .16); for (let k = 0; k < n; k++) { const t = (k + .5) * d / n, X = x + ux * t, Y = y + uy * t, w = .011; for (const s of [1, -1]) B.quad([X - ux * w * s, .6, -(Y - uy * w * s)], [X + ux * w * s, .6, -(Y + uy * w * s)], [X + ux * w * s, 1.47, -(Y + uy * w * s)], [X - ux * w * s, 1.47, -(Y - uy * w * s)], [0, 0, .1, .4], l, c); } });
  }

  // ---------------------------------------------------------------- เสาไฟ สายไฟ โคม
  pole(B, [, x, y, ang], k) {
    const L = this.L, c = hex(0xb9b4ab, k & 255), l = L('f_conc'), ca = Math.cos(ang), sa = Math.sin(ang), z = -y, st = hex(0x8d9294), lp = L('plain');
    const a = .125, b = .085, H = 8.8, q = (r, h) => [[-r, r], [r, r], [r, -r], [-r, -r]].map(([u, v]) => [x + ca * u - sa * v, h, z - sa * u - ca * v]);
    const lo = q(a, -.1), hi = q(b, H);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; B.quad(lo[j], lo[i], hi[i], hi[j], [0, 0, .1, 2.2], l, c); }
    B.box(x, 8.05, z, .10, .10, 1.7, ca, -sa, lp, st, 2, 63); B.box(x, 6.55, z, .08, .08, .9, ca, -sa, lp, st, 2, 63);
    if (k % 2 === 0) { B.box(x + ca * .85, 7.25, z - sa * .85, 1.6, .06, .06, ca, -sa, lp, st, 2, 63); B.box(x + ca * 1.75, 7.18, z - sa * 1.75, .55, .10, .20, ca, -sa, lp, hex(0xd9dbda), 2, 63); }
    if (rnd(k, 3) < .14) for (const s of [-.42, .42]) this.lathe(B, x - ca * .32 + sa * s, 6.75, z + sa * .32 + ca * s, [[.24, 0], [.27, .05], [.27, .85], [.18, .95], [0, .97]], 8, lp, hex(0x9aa0a0));
  }
  lamp(B, [, x, y, ang]) {
    const l = this.L('plain'), c = hex(0x3b3a36), z = -y, ca = Math.cos(ang), sa = Math.sin(ang);
    this.lathe(B, x, -.05, z, [[.19, 0], [.19, .35], [.10, .55], [.055, .8], [.045, 3.7], [.09, 3.78], [.03, 3.95], [0, 4.6]], 8, l, c);
    for (const s of [1, -1]) {
      const X = x + ca * .55 * s, Z = z - sa * .55 * s;
      B.box(x + ca * .3 * s, 3.72, z - sa * .3 * s, .55, .045, .045, ca, -sa, l, c, 2, 63);
      this.lathe(B, X, 3.05, Z, [[.04, 0], [.13, .10], [.17, .42], [.20, .46], [.05, .66], [0, .72]], 6, l, hex(0xf3e6c4));
    }
  }
  wire(B, p, q) {
    const l = this.L('plain'), c = hex(0x1d1d1f), n = 7, ca = Math.cos(p[3]), sa = Math.sin(p[3]);
    for (const [h, o, r, sag] of [[8.2, .75, .013, .35], [8.2, 0, .013, .38], [8.2, -.75, .013, .33], [6.7, .3, .022, .5], [6.55, .1, .035, .55], [6.45, -.15, .03, .6], [6.2, 0, .045, .7]]) {
      const ax = p[1] - sa * o, ay = p[2] + ca * o, bx = q[1] - sa * o, by = q[2] + ca * o;
      const at = t => [ax + (bx - ax) * t, h - sag * 4 * t * (1 - t), -(ay + (by - ay) * t)];
      const d = Math.hypot(bx - ax, by - ay) || 1, ux = (bx - ax) / d, uz = -(by - ay) / d;
      for (let k = 0; k < n; k++) {
        const a = at(k / n), b = at((k + 1) / n), v = (P, s) => [P[0], P[1] + s * r, P[2]], w = (P, s) => [P[0] - uz * r * s, P[1], P[2] + ux * r * s];
        B.quad(v(a, -1), v(b, -1), v(b, 1), v(a, 1), [0, 0, .1, .1], l, c); B.quad(v(b, -1), v(a, -1), v(a, 1), v(b, 1), [0, 0, .1, .1], l, c);
        B.quad(w(b, -1), w(a, -1), w(a, 1), w(b, 1), [0, 0, .1, .1], l, c); B.quad(w(a, -1), w(b, -1), w(b, 1), w(a, 1), [0, 0, .1, .1], l, c);
      }
    }
  }

  // ---------------------------------------------------------------- เส้นจราจร
  markings() {
    const N = [], E = [];
    for (const r of this.net) if (r[0] === 'n') N.push([r[1] / 10, r[2] / 10]); else E.push(r);
    const deg = new Uint8Array(N.length);
    for (const e of E) if (!(e[4] & 4)) { deg[e[1]]++; deg[e[2]]++; }
    this.nodes = N; this.edges = E; this.deg = deg;
    const paint = this.L('plain');
    E.forEach((e, k) => {
      const [, a, b, w, fl, one] = e;
      if (!(fl & 2) || w < 55) return;
      const p = [...N[a], ...e[8].map(v => v / 10), ...N[b]];
      let len = 0; this.run(p, (x, y, q, r, d) => { len += d; });
      const s0 = deg[a] > 2 ? 6 + w / 25 : 0, s1 = len - (deg[b] > 2 ? 6 + w / 25 : 0), c = hex(one ? 0xe8e6de : 0xd9b23c);
      const at = s => { let o = null; this.run(p, (x, y, q, r, d, ux, uy) => { if (!o && s <= d + 1e-6) o = [x + ux * s, y + uy * s, ux, uy]; s -= d; }); return o; };
      const strip = (s, l, off, wd, col) => { const m = at(s + l / 2); if (!m) return; const [x, y, ux, uy] = m, X = x - uy * off, Y = y + ux * off, hx = ux * l / 2, hy = uy * l / 2, nx = -uy * wd / 2, ny = ux * wd / 2;
        this.add(X, Y, B => B.quad([X - hx - nx, .008, -(Y - hy - ny)], [X + hx - nx, .008, -(Y + hy - ny)], [X + hx + nx, .008, -(Y + hy + ny)], [X - hx + nx, .008, -(Y - hy + ny)], [0, 0, l / 2, wd / 2], paint, col, 8, [0, 1, 0])); };
      for (let s = s0 + 1; s + 3 < s1; s += 7.5) strip(s, 3, 0, .13, c);
      const W = w / 10;
      for (const [end, node, sg] of [[s0, a, 1], [s1, b, -1]]) if (deg[node] > 2 && rnd(k, node) < (fl & 8 ? .5 : .28) && len > 30) {      // ทางม้าลาย
        for (let o = -W / 2 + .5; o < W / 2 - .3; o += .95) strip(end + (sg > 0 ? -3.4 : .4), 3, o, .48, hex(0xe8e6de));
      }
    });
  }

  // ---------------------------------------------------------------- ป้ายร้านจริง + กันสาด (วาดเฉพาะช่องใกล้ตัว)
  shops() {
    const C = this.city;
    this.signs.forEach((s, k) => {
      const b = C.info[s[1]]; if (!b) return;
      const w = this.edgeOf(b, s[2]); if (!w) return;
      const nb = Math.max(1, Math.round(w.d / 4)), t = (s[3] + .5) / nb, x = w.x + (w.p - w.x) * t, y = w.y + (w.q - w.y) * t;
      this.add(x, y, (B, S) => this.shop(B, S, s, k, b, x, y, w.d / nb, (w.p - w.x) / w.d, (w.q - w.y) / w.d), false).text.push(s[0]);
    });
    for (const b of C.info) {                              // กันสาดผ้าใบ/ชายคาหน้าตึกแถวทั่วไป
      if (!b || b.st !== 0 || !b.edge) continue;
      b.edge.forEach((code, e) => {
        if ((code & 3) !== 2 || code >> 2) return;
        const w = this.edgeOf(b, e); if (!w || w.d < 3) return;
        this.add((w.x + w.p) / 2, (w.y + w.q) / 2, B => this.awnings(B, b, e, w), false);
      });
    }
  }
  edgeOf(b, e) { for (const r of b.rings) { const n = r.length / 2; if (e < n) { const a = e * 2, m = r.length, x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m]; return { x, y, p, q, d: Math.hypot(p - x, q - y) }; } e -= n; } return null; }

  awnings(B, b, e, w) {
    const L = this.L, nb = Math.max(1, Math.round(w.d / 4)), ux = (w.p - w.x) / w.d, uy = (w.q - w.y) / w.d, bw = w.d / nb, fh = Math.min(b.wall, b.wall / b.fl), named = this.city.named.get(b.k * 64 + e), h = Math.min(2.95, fh - .25);
    for (let k = 0; k < nb; k++) {
      const r = rnd(b.seed, k * 3 + e * 17), isShop = named?.some(s => s[0] === k);
      if (r > (isShop ? .5 : .34)) continue;
      const t = (k + .5) * bw, x = w.x + ux * t, y = w.y + uy * t, out = 1.0 + .5 * rnd(b.seed, k + 40);
      const c = hex([0x3f6f57, 0x9c3b30, 0x36597f, 0xd8d2c4, 0xc78a34, 0x6c7f86, 0xb9b2a4, 0x7a3a34][Math.floor(rnd(b.seed, k + 9) * 8)]);
      const P = (u, v, z) => [x + ux * u + uy * v, z, -(y + uy * u - ux * v)], hw = bw / 2 - .12, dr = .42;
      const l = L(r < .12 ? 'r_metal' : 'plain');
      const a = P(-hw, out, h - dr), c2 = P(hw, out, h - dr), d = P(hw, .02, h), f = P(-hw, .02, h);
      B.quad(a, c2, d, f, [0, 0, bw / 2, out / 2], l, c); B.quad(c2, a, f, d, [0, 0, bw / 2, out / 2], l, c.map((v, i) => i < 3 ? v * .82 : v));
      const g = P(-hw, out, h - dr - .22), j = P(hw, out, h - dr - .22);
      B.quad(g, j, c2, a, [0, 0, bw / 2, .1], L('plain'), c); B.quad(j, g, a, c2, [0, 0, bw / 2, .1], L('plain'), c);
      if (r < .12) for (const u of [-hw + .05, hw - .05]) { const q = P(u, out - .06, 0); B.box(q[0], 0, q[2], .06, h - dr, .06, ux, -uy, L('plain'), hex(0x8d9294), 2, 15); }
    }
  }
  /** ป้ายหน้าร้าน + ป้ายยื่น; S = ตัวต่อผิวของป้ายตัวหนังสือ */
  shop(B, S, s, k, b, x, y, bw, ux, uy) {
    const L = this.L, uv = S.slot(s[0], s[4], k), fh = b.wall / b.fl, one = b.fl === 1, h = Math.min(one ? b.wall - .1 : fh + .15, 3.9), hh = .62, w = Math.min(bw * .86, 3.6);
    const P = (u, v, z) => [x + ux * u + uy * v, z, -(y + uy * u - ux * v)], col = hex(0x55524c);
    const board = (o, f, z0, ww, hhh) => S.quad(P(-ww / 2, o, z0), P(ww / 2, o, z0), P(ww / 2, f, z0 + hhh), P(-ww / 2, f, z0 + hhh), uv);
    const z0 = h - hh - .02;
    B.box(...((q) => [q[0], z0 - .03, q[2]])(P(0, .09, 0)), w + .06, hh + .06, .14, ux, -uy, L('plain'), col, 2, 63);
    board(.175, .175, z0, w, hh);
    if (rnd(k, 5) < .62) {                                  // ป้ายยื่นออกถนน อ่านได้ตอนเดินตามทางเท้า
      const u = (rnd(k, 6) < .5 ? -1 : 1) * (bw / 2 - .25), z = one ? 2.25 : 2.55 + .5 * rnd(k, 7), ww = 1.5, hh2 = .30, q = P(u, .28 + ww / 2, 0);
      B.box(q[0], z - .02, q[2], ww + .04, hh2 + .04, .07, uy, ux, L('plain'), col, 2, 63);
      for (const f of [1, -1]) { const E = (v, zz) => P(u + f * .042, .28 + (f > 0 ? ww - v : v), zz); S.quad(E(0, z), E(ww, z), E(ww, z + hh2), E(0, z + hh2), uv); }
      const m = P(u, .16, 0); B.box(m[0], z + hh2 * .5, m[2], .3, .03, .03, uy, ux, L('plain'), col, 2, 15);
    }
  }
  plate(B, S, [, x, y, ang, name]) {
    const L = this.L, c = hex(0x9aa0a2), uv = S.slot(name, 'soi', 0), ca = Math.cos(ang), sa = Math.sin(ang), w = 1.5, h = .34, z = 2.35;
    this.lathe(B, x, -.05, -y, [[.035, 0], [.035, z + h + .1], [0, z + h + .12]], 6, L('plain'), c);
    const cx = x + ca * (w / 2 + .03), cy = y + sa * (w / 2 + .03);
    B.box(cx, z - .015, -cy, w + .03, h + .03, .03, ca, -sa, L('plain'), hex(0x27466f), 2, 63);
    for (const f of [1, -1]) { const E = (u, zz) => [cx + ca * u * f + sa * .02 * f, zz, -(cy + sa * u * f - ca * .02 * f)]; S.quad(E(-w / 2, z), E(w / 2, z), E(w / 2, z + h), E(-w / 2, z + h), uv); }
  }

  /** ผิวรวมของชั้น far หรือ temple ในช่องหนึ่ง (null = ไม่มีอะไร) */
  mesh(k, lod) {
    const t = this.byTile.get(k); if (!t || !t[lod].length) return null;
    const B = new Buf(4096); for (const fn of t[lod]) fn(B);
    if (!B.m) return null;
    const m = new T.Mesh(B.geometry(), this.city.mat); m.matrixAutoUpdate = false; return m;
  }
  /** สร้างของละเอียดของช่องหนึ่ง (เรียกเมื่อผู้เล่นเข้าใกล้) */
  detail(k, extra) {
    const t = this.byTile.get(k), B = new Buf(2048), S = new Signs(t ? t.text.length : 0);
    if (t) for (const fn of t.near) fn(B, S);
    extra?.(B);
    const g = new T.Group();
    if (B.m) { const m = new T.Mesh(B.geometry(), this.city.mat); m.matrixAutoUpdate = false; g.add(m); }
    const m = S.mesh(); if (m) g.add(m);
    g.matrixAutoUpdate = false;
    return g;
  }
}

// ---------------------------------------------------------------- ตัวหนังสือบนป้าย: วาดด้วยฟอนต์ของหน้าเว็บลงแผ่นเดียวต่อช่อง
const CW = 336, CH = 72;
const LOOK = { food: [['#9c1f17', '#fff3d6'], ['#f3e3b5', '#8a1c14'], ['#1f4a34', '#f6e7b8'], ['#e7b024', '#3a1a0c']], cafe: [['#2d2a26', '#f2e6d2'], ['#e9dfcc', '#3a2d22'], ['#4b5d4f', '#f5efe2'], ['#f4f1ea', '#1f2a2e']],
  stay: [['#3b2a1e', '#e9c987'], ['#f2ede1', '#5a3a22'], ['#22343f', '#f0dfb8']], spa: [['#3d5a3a', '#f3e8c6'], ['#efe2c4', '#4a5f2f'], ['#6d3f2e', '#f6e4c0']], mart: [['#1d6b4a', '#ffffff'], ['#c8321f', '#ffffff'], ['#f0f0ea', '#c33a1e']],
  shop: [['#f4f0e6', '#2b3a55'], ['#24426b', '#ffffff'], ['#b5532c', '#fff4de'], ['#efe6d0', '#8b2f1c'], ['#335c55', '#f7efda']], soi: [['#1f4e8c', '#ffffff']] };
const SV = /* glsl */`uniform mat4 viewMatrix, projectionMatrix; in vec3 position; in vec3 normal; in vec2 uv; out vec3 vP; out vec3 vN; out vec2 vT;
void main() { vP = position; vN = normal; vT = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }`;
const SF = /* glsl */`uniform sampler2D uTex; in vec3 vP; in vec3 vN; in vec2 vT; out vec4 o;
void main() { vec3 n = normalize(vN), a = pow(texture(uTex, vT).rgb, vec3(2.2)); o = vec4(tone(haze(lit(a, n, vP, 1., sunlight(vP, n)), vP)), 1.); }`;
let signMat = null;

class Signs {
  constructor(n) { this.n = n; this.k = 0; this.map = new Map(); this.p = []; this.u = []; this.nn = []; this.i = []; if (n) { this.cols = Math.max(1, Math.min(6, Math.ceil(Math.sqrt(n * CH / CW)))); this.rows = Math.ceil(n / this.cols); const c = this.c = document.createElement('canvas'); c.width = this.cols * CW; c.height = this.rows * CH; this.g = c.getContext('2d'); } }
  slot(text, cat, seed) {
    const id = cat + text; let r = this.map.get(id);
    if (r) return r;
    const k = this.k++, x = (k % this.cols) * CW, y = Math.floor(k / this.cols) * CH, g = this.g, set = LOOK[cat] || LOOK.shop, [bg, fg] = set[Math.floor(rnd(seed, 2) * set.length)];
    g.fillStyle = bg; g.fillRect(x, y, CW, CH);
    if (cat !== 'soi' && rnd(seed, 3) < .4) { g.strokeStyle = fg; g.globalAlpha = .55; g.lineWidth = 2; g.strokeRect(x + 6, y + 6, CW - 12, CH - 12); g.globalAlpha = 1; }
    const fam = cat === 'soi' ? '600 ' : ['600 ', '700 ', '500 '][seed % 3], face = cat === 'soi' ? 'Prompt' : ['Prompt', 'Kanit', 'Mitr'][seed % 3];
    let px = 40; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = fg;
    const font = () => { g.font = `${fam}${px}px "${face}", "Prompt", "Noto Sans Thai", "Leelawadee UI", "Thonburi", sans-serif`; };
    font(); const w = g.measureText(text).width; if (w > CW - 32) { px = Math.max(15, px * (CW - 32) / w); font(); }
    g.fillText(text, x + CW / 2, y + CH / 2 + px * .06, CW - 22);
    r = [x / this.c.width, 1 - (y + CH) / this.c.height, (x + CW) / this.c.width, 1 - y / this.c.height]; this.map.set(id, r);
    return r;
  }
  quad(a, b, c, d, [u0, v0, u1, v1]) {
    const n = cross(a, b, d), k = this.p.length / 3;
    this.p.push(...a, ...b, ...c, ...d); this.nn.push(...n, ...n, ...n, ...n); this.u.push(u0, v0, u1, v0, u1, v1, u0, v1); this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  mesh() {
    if (!this.i.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(this.p), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(this.nn), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(this.u), 2)); g.setIndex(this.i); g.computeBoundingSphere();
    const t = new T.CanvasTexture(this.c); t.anisotropy = 4; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    signMat ||= material({ vert: SV, frag: SF, own: { uTex: { value: null } } });
    const m = new T.Mesh(g, signMat); m.matrixAutoUpdate = false; m.userData.tex = t;
    m.onBeforeRender = () => { signMat.uniforms.uTex.value = t; signMat.uniformsNeedUpdate = true; };
    return m;
  }
}
export function dropDetail(g) { for (const m of g.children) { m.geometry.dispose(); m.userData.tex?.dispose(); } g.removeFromParent(); }
