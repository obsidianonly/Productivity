// เครื่องมือปั้นตึกเก่าทีละหลัง: ผนังเจาะช่องจริง มุมตัดและมุมโค้ง ช่องแสงพัด บัวปูน กันสาด ไห จาน แจกัน ไผ่ (ใช้กับ star.js และ corner.js)
import { hex, cross } from '../../../game/js/buf.js';
import { House, INK, CELL, mul } from './house.js';
export { mul };

const { min, max, hypot, round, PI, sin, cos, atan2 } = Math;
export const SNOW = hex(0xf6f4ee), BLUE = hex(0x3a5488), CHINA = hex(0xeef2f3), DUSK = hex(0x17120f), GLASS = [hex(0xc0452f), hex(0xd9a23a), hex(0x3f7f5c), hex(0x2f5f94)], SKY = hex(0x23406e);
/** แนวขนานผนังออกไป d เมตร มุมต่อกันสนิท */
export const off = (p, d) => p.map((q, i) => { const n = k => { const a = p[k], b = p[k + 1], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, A = n(max(0, i - 1)), C = n(min(p.length - 2, i)), k = d / (1 + A[0] * C[0] + A[1] * C[1]); return [q[0] + (A[0] + C[0]) * k, q[1] + (A[1] + C[1]) * k]; });
const ring = (p, d) => off([p[p.length - 1], ...p, p[0]], d).slice(1, -1), lay = (h, l) => typeof l === 'string' ? h.L(l) : l;

export class Mason extends House {
  /** set = ชุดคำสั่งของตึกหลังนั้น { design, big, far, boards, close } */
  design() {
    Object.assign(this, { D: { win: [], rear: [] }, hd: min(3.05, this.h1 - .42), up1: 'plas', uc: this.wc, rec: 0, par: 0, cv: 'none', roof: { k: 'deck' }, clean: true }); this.set = this.kind(); const { a, b, d, w, fl, h1, H } = this; this.plan = [[a, 0], [b, 0], [b, -d], [a, -d]]; this.set.design?.(this);
    const n = w > 4.2 ? 2 : 1; for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) if (this.r(40 + f * 5 + i) < .8) this.D.rear.push([(i - (n - 1) / 2) * w * .45, (f ? h1 + (f - 1) * (H - h1) / max(1, fl - 1) : .2) + .95, .92, 1.25, this.r(50 + f * 3 + i) < .5 ? 5 : 7]);
  }
  big(B) { this.set.big(this, B); }
  far(B) { this.set.far(this, B); }
  boards() { return this.set.boards?.(this) || []; }
  close(B) { this.set.close?.(this, B); }

  // ---------- เครื่องมือ ----------
  dir(u, v, z = 0) { const o = this.F.P(0, 0, 0), e = this.F.P(u, v, z); return [e[0] - o[0], e[1] - o[1], e[2] - o[2]]; }
  /** มองผนังด้านอื่นเป็นหน้าบ้าน: เห็นจุด p อยู่ซ้าย q อยู่ขวาเมื่อยืนข้างนอก */
  side(p, q) { const G = Object.create(this), du = q[0] - p[0], dv = q[1] - p[1]; G.F = this.K.turn(this.F, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, atan2(dv, du)); G.w = hypot(du, dv); G.a = -G.w / 2; G.b = G.w / 2; G.nb = [null, null]; return G; }
  /** แผ่นสี่จุดใด ๆ [u, v, z] หันตามทิศ d */
  quad(B, p, l, c, d, k = 4) { const F = this.F, g = (i, j) => hypot(p[i][0] - p[j][0], p[i][1] - p[j][1], p[i][2] - p[j][2]) / k, q = p.map(t => F.P(...t)); this.K.face(B, q[0], q[1], q[2], q[3], [0, 0, g(0, 1), g(0, 3)], lay(this, l), c, this.dir(...d)); }
  /** แผ่นราบหลายเหลี่ยม (นูน) */
  poly(B, p, z, l, c, up = 1, k = 3, bias = 0) { const F = this.F, n = B.n, q = p.map(([u, v, h = z]) => F.P(u, v, h)), s = cross(q[0], q[1], q[2])[1] * up > 0; l = lay(this, l); B.need(q.length, q.length * 3); q.forEach((t, i) => B.v(t[0], t[1], t[2], 0, up, 0, p[i][0] / k, p[i][1] / k, l, c, bias)); for (let i = 1; i + 1 < q.length; i++) s ? B.tri(n, n + i, n + i + 1) : B.tri(n, n + i + 1, n + i); }
  /** แผ่นลาดรอบแนวผนัง: ติดผนังที่สูง z0 ขอบนอกสูง z1 */
  skirt(B, p, d, z0, z1, l, c, up = 1, k = 3) { const q = off(p, d); for (let i = 0; i + 1 < p.length; i++) this.quad(B, [[...q[i], z1], [...q[i + 1], z1], [...p[i + 1], z0], [...p[i], z0]], l, c, [0, 0, up], k); }
  /** แถบบัวยื่นรอบแนวผนัง ปิดหัวท้าย */
  cornice(B, p, d, z0, z1, c, l = this.P) { const q = off(p, d), n = p.length - 1, e = (i, j, s) => this.quad(B, [[...p[i], z0], [...q[i], z0], [...q[i], z1], [...p[i], z1]], l, c, [(p[j][0] - p[i][0]) * s, (p[j][1] - p[i][1]) * s, 0]); for (let i = 0; i < n; i++) this.q(B, q[i], q[i + 1], z0, z1, [0, 0, hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / 4, (z1 - z0) / 4], l, c); this.skirt(B, p, d, z1, z1, l, c, 1); this.skirt(B, p, d, z0, z0, l, mul(c, .9), -1); e(0, 1, -1); e(n, n - 1, -1); }
  walls(B, p, z0, z1, k, c, base) { for (let i = 0; i + 1 < p.length; i++) k === 'plas' ? this.plas(B, p[i], p[i + 1], z0, z1, c, base) : this.lap(B, p[i], p[i + 1], z0, z1, c, k === 'bare'); }
  /** กำแพงกันตกหนา t: ด้านนอก ด้านใน สันบน */
  parapet(B, p, z0, z1, t, c, cap = c) { const q = off(p, -t); for (let i = 0; i + 1 < p.length; i++) { this.plas(B, p[i], p[i + 1], z0, z1, c); this.plas(B, q[i + 1], q[i], z0, z1, mul(c, .94)); this.quad(B, [[...p[i], z1], [...p[i + 1], z1], [...q[i + 1], z1], [...q[i], z1]], this.P, cap, [0, 0, 1]); } const n = p.length - 1; for (const [i, j] of [[0, 1], [n, n - 1]]) this.quad(B, [[...p[i], z0], [...q[i], z0], [...q[i], z1], [...p[i], z1]], this.P, c, [p[i][0] - p[j][0], p[i][1] - p[j][1], 0]); }
  /** ดาดฟ้ามีขอบเตี้ยรอบ */
  terrace(B, p, z, h = .16, t = .2, c = mul(this.wc, .94)) { this.poly(B, p, z + .02, 'r_deck', hex(0xc9c6bd), 1, 4); const q = ring(p, -t), n = p.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n; this.plas(B, p[i], p[j], z - .02, z + h, c); this.plas(B, q[j], q[i], z, z + h, c); this.quad(B, [[...p[i], z + h], [...p[j], z + h], [...q[j], z + h], [...q[i], z + h]], 'f_conc', this.tc, [0, 0, 1]); } }
  rails(B, p, z, h, c = this.tc, fret = false) { for (let i = 0; i + 1 < p.length; i++) { const G = this.side(p[i], p[i + 1]); G.bal(B, G.a, G.b, z, h, 0, c, fret); } }
  /** ผนังเจาะช่องจริงพร้อมความหนาขอบช่อง: ช่อง = [กึ่งกลาง, ฐาน, กว้าง, สูงรวม, โค้งไหม] */
  pierce(B, z0, z1, list, c, t = .2, l = 'w_plain_a', k = 4, v = 0, inner = 0) {
    const pl = l === 'o_plas'; l = lay(this, l); const o = this.o, up = [0, 1, 0], dk = mul(c, .88), P = (u, z, e = v) => this.F.P(u, e, z), V = pl ? z => .52 + (z - z0) / (z1 - z0) * .47 : z => z / k, put = (u0, u1, a0, a1, b0, b1) => { const uv = [o + u0 / k, V(a0), o + u1 / k, V(b0)]; B.quad(P(u0, a0), P(u1, a1), P(u1, b1), P(u0, b0), uv, l, c); if (inner) B.quad(P(u1, a1, v - t), P(u0, a0, v - t), P(u0, b0, v - t), P(u1, b1, v - t), uv, l, dk); }; let x = this.a;
    for (const [u, z, w, h, arch] of [...list].sort((p, q) => p[0] - q[0])) {
      const p = u - w / 2, q = u + w / 2, R = w / 2, top = z + h, s = arch ? top - R : top; if (p > x + .01) put(x, p, z0, z0, z1, z1); if (z > z0 + .01) { put(p, q, z0, z0, z, z); this.flat(B, p, v, z, q, v - t, z, l, c, up, 4); }
      if (arch) { const n = 8, e = i => [u - cos(PI * i / n) * R, s + sin(PI * i / n) * R]; for (let i = 0; i < n; i++) { const [a0, b0] = e(i), [a1, b1] = e(i + 1); put(a0, a1, b0, b1, z1, z1); this.quad(B, [[a0, v, b0], [a1, v, b1], [a1, v - t, b1], [a0, v - t, b0]], l, dk, [u - (a0 + a1) / 2, 0, s - (b0 + b1) / 2]); } } else { if (z1 > top + .01) put(p, q, top, top, z1, z1); this.flat(B, p, v, top, q, v - t, top, l, dk, [0, -1, 0], 4); }
      this.q(B, [p, v], [p, v - t], z, s, [0, 0, t / 4, (s - z) / 4], l, dk); this.q(B, [q, v - t], [q, v], z, s, [0, 0, t / 4, (s - z) / 4], l, dk); x = q;
    }
    if (this.b > x + .01) put(x, this.b, z0, z0, z1, z1);
  }
  /** ช่องแสงครึ่งวงกลม: กระจก (สีเดียวหรือสลับสี) ซี่รัศมี และกรอบ */
  fan(B, u, z, R, glass, frame, v = .03, n = 6) { const P = (t, r, e = 0) => [u + cos(t) * r, v + e, z + sin(t) * r], o = [0, 1, 0], many = Array.isArray(glass[0]); for (let i = 0; i < n; i++) { const p = PI * i / n, q = PI * (i + 1) / n, m = (p + q) / 2, c = many ? glass[i % glass.length] : glass; for (const [s, e] of [[p, m], [m, q]]) this.quad(B, [P(0, 0), P(s, R), P(e, R), P(0, 0)], this.P, c, o); if (i) this.bar(B, u + cos(p) * R * .2, z + sin(p) * R * .2, u + cos(p) * R, z + sin(p) * R, R * .075, v + .012, frame); } this.moul(B, u, z, R * .90, R * 1.02, v + .015, frame, 0); this.moul(B, u, z, 0, R * .24, v + .015, frame, 0, 4); }
  /** บัวโค้งครึ่งวง หนา t */
  moul(B, u, z, r0, r1, v, c, t = v, n = 10) { for (let i = 0; i < n; i++) { const p = PI * i / n, q = PI * (i + 1) / n, P = (a, r, e) => [u + cos(a) * r, e, z + sin(a) * r], m = (p + q) / 2; this.quad(B, [P(p, r0, v), P(p, r1, v), P(q, r1, v), P(q, r0, v)], this.P, c, [0, 1, 0]); if (t) this.quad(B, [P(p, r1, v), P(q, r1, v), P(q, r1, v - t), P(p, r1, v - t)], this.P, mul(c, .94), [cos(m), 0, sin(m)]); } }
  /** ซี่แบนบนผนังจากจุดหนึ่งไปอีกจุด */
  bar(B, u0, z0, u1, z1, t, v, c) { const L = hypot(u1 - u0, z1 - z0) || 1, x = -(z1 - z0) / L * t / 2, y = (u1 - u0) / L * t / 2; this.quad(B, [[u0 + x, v, z0 + y], [u1 + x, v, z1 + y], [u1 - x, v, z1 - y], [u0 - x, v, z0 - y]], this.P, c, [0, 1, 0]); }
  /** บานเปิดค้าง: บานพับที่ (u, v) กางไปทิศ ang (0 = ขนานผนังไปทางขวา) */
  leaf(B, u, v, z, w, h, ang, c, cell = 0, half = 0, l = 'x_win') { const F = this.K.turn(this.F, u, v, ang), [x0, y0, x1, y1] = CELL(cell), m = (x0 + x1) / 2, uv = half ? [m, y0, x1, y1] : [x0, y0, m, y1], L = this.L(l); B.quad(F.P(0, .012, z), F.P(w, .012, z), F.P(w, .012, z + h), F.P(0, .012, z + h), uv, L, c); B.quad(F.P(w, -.012, z), F.P(0, -.012, z), F.P(0, -.012, z + h), F.P(w, -.012, z + h), uv, L, c); }
  /** เสากลมติดผนัง (sm = false เห็นเป็นร่อง) มีฐานและบัวหัวเสา */
  round(B, u, v, z, h, r, c, sm = true, cap = c, n = 12) { const { K, F } = this; K.turnup(B, F, u, v, z + .16, [[r * 1.12, 0], [r, .06], [r * .88, h - .62], [r * .98, h - .60]], n, this.P, c, 0, sm); K.turnup(B, F, u, v, z, [[r * 1.45, 0], [r * 1.45, .09], [r * 1.15, .16]], n, this.P, cap); K.turnup(B, F, u, v, z + h - .46, [[r, 0], [r * 1.18, .05], [r * 1.05, .10], [r * 1.65, .30], [r * 1.65, .34]], n, this.P, cap); this.box(B, u, v, z + h - .13, r * 3.7, .13, r * 3.5, cap, 63); }
  vase(B, u, v, z, h, c = CHINA, band = BLUE, n = 9) { const { K, F } = this, p = [[.13, 0], [.19, .07], [.30, .34], [.31, .50], [.23, .69], [.11, .80], [.10, .90], [.16, 1]].map(([r, y]) => [r * h, y * h]); K.turnup(B, F, u, v, z, p, n, this.P, c); if (band) { for (const [y, r, t] of [[.12, .235, .05], [.33, .318, .13], [.64, .272, .05]]) K.turnup(B, F, u, v, z + y * h, [[r * h, 0], [r * h, t * h]], n, this.P, band); K.turnup(B, F, u, v, z + .84 * h, [[.115 * h, 0], [.115 * h, .05 * h]], n, this.P, band); } }
  /** ช่องประตูมืดมีกรอบไม้ */
  doorway(B, u, v, z, w, h, wood, inner = DUSK) { this.q(B, [u - w / 2, v + .012], [u + w / 2, v + .012], z, z + h, [0, 0, 1, 1], this.P, inner, 1); for (const s of [-1, 1]) this.box(B, u + s * w / 2, v + .05, z, .11, h + .1, .13, wood, 11); this.box(B, u, v + .05, z + h, w + .11, .13, .15, wood, 59); }
  /** กันสาดผ้าใบหรือสังกะสีตามแนวผนัง มีชายห้อย */
  awn(B, p, d, z0, z1, c, drop = .2, l = this.P, under = mul(c, .82), k = 3) { this.skirt(B, p, d, z0, z1, l, c, 1, k); this.skirt(B, p, d - .01, z0 - .03, z1 - .03, l, under, -1, k); const q = off(p, d), n = p.length - 1; for (let i = 0; i < n; i++) { const U = [0, 0, hypot(q[i + 1][0] - q[i][0], q[i + 1][1] - q[i][1]) / 4, .05]; this.q(B, q[i], q[i + 1], z1 - drop, z1 + .01, U, this.P, mul(c, .94)); this.q(B, q[i + 1], q[i], z1 - drop, z1 - .02, U, this.P, under); } for (const [i, j] of [[0, 1], [n, n - 1]]) for (const s of [1, -1]) this.quad(B, [[...p[i], z0], [...q[i], z1], [...q[i], z1 - drop], [...p[i], z1 - drop]], this.P, mul(c, .88), [(p[i][0] - p[j][0]) * s, (p[i][1] - p[j][1]) * s, 0]); }
  /** หลังคาปั้นหยา: จุดชายคา [u, v, สันปลายไหน] วนรอบ และปลายสันสองจุด */
  tent(B, e, R, z, zr, l, c, k = 3) { const n = e.length; for (let i = 0; i < n; i++) { const p = e[i], q = e[(i + 1) % n], r = R[p[2]], s = R[q[2]], L = hypot(q[0] - p[0], q[1] - p[1]) || 1; this.quad(B, [[p[0], p[1], z], [q[0], q[1], z], [s[0], s[1], zr], [r[0], r[1], zr]], l, mul(c, .93 + .07 * ((i * 7) % 3)), [-(q[1] - p[1]) / L, (q[0] - p[0]) / L, 1.2], k); } }
  /** ขั้นบันไดหน้าประตู */
  step(B, u, w, n, z = .2, l = 'f_stone', c = hex(0xc9bfae)) { for (let i = 0; i < n; i++) this.box(B, u, .15 + .26 * i, 0, w + .12 * i, z * (n - i) / (n + .4) + .03, .30, c, 27, this.L(l)); }
  /** ก้อนปูนสลับแนวมุมตึก */
  quoin(B, u, z0, z1, w, c, v = .06) { const n = round((z1 - z0) / .36), h = (z1 - z0) / n; for (let i = 0; i < n; i++) this.box(B, u, v / 2, z0 + i * h, w, h - .045, v, c, 27); }
  /** ไผ่: ลำและพุ่มใบ */
  bamboo(B, u, v, z, h, n = 7) { const { K, F } = this, s = hex(0x8d9a45), l = this.L('x_bush'), g = hex(0xd8e09a); for (let i = 0; i < n; i++) { const a = i * 2.4, r = .06 + .05 * (i % 3), x = u + cos(a) * r, y = v + sin(a) * r, H = h * (.72 + .28 * ((i * .37) % 1)), e = .22 * H; K.tube(B, [F.P(x, y, z), F.P(x + cos(a) * e * .3, y + sin(a) * e * .3, z + H * .6), F.P(x + cos(a) * e, y + sin(a) * e, z + H)], [.022, .017, .006], 4, this.P, s); for (let j = 0; j < 3; j++) { const t = .45 + .22 * j, b = a + j * 2, W = .55 + .1 * j, p = [x + cos(a) * e * t * .7, y + sin(a) * e * t * .7, z + H * t]; for (const q of [1, -1]) B.quad(F.P(p[0] - cos(b) * W / 2 * q, p[1] - sin(b) * W / 2 * q, p[2] - .2), F.P(p[0] + cos(b) * W / 2 * q, p[1] + sin(b) * W / 2 * q, p[2] - .2), F.P(p[0] + cos(b) * W / 2 * q, p[1] + sin(b) * W / 2 * q, p[2] + W * .75), F.P(p[0] - cos(b) * W / 2 * q, p[1] - sin(b) * W / 2 * q, p[2] + W * .75), [.515, .515, .985, .985], l, g, 0, [0, .8, .6]); } } }
  /** พุ่มไม้: เลือกช่องของแผ่นลาย x_bush / x_flow (0-3) */
  plant(B, u, v, z, w, h, q = 0, l = 'x_bush', n = 3, turn = 0) { const F = this.F, L = this.L(l), x = (q & 1) * .5, y = q > 1 ? 0 : .5, uv = [x + .015, y + .015, x + .485, y + .485], g = hex(0xc6cbb0); for (let i = 0; i < n; i++) { const a = turn + i * PI / n, c = cos(a) * w / 2, s = sin(a) * w / 2; for (const e of [1, -1]) B.quad(F.P(u - c * e, v - s * e, z), F.P(u + c * e, v + s * e, z), F.P(u + c * e, v + s * e, z + h), F.P(u - c * e, v - s * e, z + h), uv, L, g, 0, [0, .8, .6]); } }
  num(t, u, v, z) { return { F: this.F, u, v, z, w: .30, h: .17, px: 88, bg: '#1f4f9a', fg: '#ffffff', edge: '#dfe8f2', t: [[t, .58, .5, , 700, .5, .84]] }; }
  /** ตัวอักษรลอยบนผนัง ไม่มีพื้นป้าย */
  script(F, u, v, z, w, h, t, fg = '#e2b13c', o = {}) { return { F, u, v, z, w, h, px: 512, bg: 'none', draw(g, W, H) { const f = s => { g.font = `600 ${s}px "Prompt", "Noto Sans Thai", sans-serif`; }; let s = H * .76; f(s); s *= min(1, W * .94 / g.measureText(t).width); f(s); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * .13; g.strokeStyle = 'rgba(34,22,12,.92)'; g.strokeText(t, W / 2, H * .54); g.fillStyle = fg; g.fillText(t, W / 2, H * .54); }, ...o }; }
  /** จานกระเบื้องลายคราม/เบญจรงค์แขวนผนัง: ภาพเดียวใช้ซ้ำหลายตำแหน่ง at = [[กรอบ, u, v, z กึ่งกลาง]…] */
  china(at, r, c = '#2f4f96', px = 128, c2 = c) { const [[F, u, v, z], ...m] = at; return { F, u, v, z: z - r, w: r * 2, h: r * 2, px, bg: 'none', more: m.map(([G, x, y, k]) => [G, x, y, k - r]), draw(g, W) { const R = W / 2, disc = (k, f) => { g.fillStyle = f; g.beginPath(); g.arc(R, R, R * k, 0, 7); g.fill(); }, petal = (n, k, a, b, f, t0 = 0) => { g.fillStyle = f; for (let i = 0; i < n; i++) { const t = t0 + i * 2 * PI / n; g.beginPath(); g.ellipse(R + cos(t) * R * k, R + sin(t) * R * k, R * a, R * b, t, 0, 7); g.fill(); } }; disc(.99, '#8c9499'); disc(.95, '#f4f7f8'); g.lineWidth = max(1, R * .05); g.strokeStyle = c; for (const k of [.88, .58]) { g.beginPath(); g.arc(R, R, R * k, 0, 7); g.stroke(); } petal(14, .73, .11, .05, c); petal(14, .73, .035, .035, c2, PI / 14); petal(6, .24, .16, .085, c2); petal(6, .40, .07, .04, c, PI / 6); disc(.09, '#e9b84a'); } }; }
}
