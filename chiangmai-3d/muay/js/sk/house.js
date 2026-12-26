// ตึกแถวเมืองเก่าสงขลาหนึ่งคูหา: ผนังครบสี่ด้าน หลังคา ชั้นล่างลึกเข้าไปจริง หน้าต่าง กันสาด และลวดลายตามยุคของตึก
// แบบ A จีนดั้งเดิม, B จีนผสมฝรั่ง, W เรือนไม้, D ตึกปูนยุคแรก, E ตึกปูนรุ่นหลัง ลักษณะเขียนตามเอกสารและภาพถ่าย ขนาดเป็นค่าประมาณ
import { hex, rnd } from '../../../game/js/buf.js';
import { at } from './kit.js';

const { min, max, hypot, round, floor, ceil, abs, PI, sin, cos } = Math;
export const ASIS = hex(0xcccccc), TRIM = hex(0xf0ede4), TEAK = hex(0x7a4c30), INK = hex(0x33302c), STEEL = hex(0x8c908e);
export const mul = (c, k) => [min(255, c[0] * k), min(255, c[1] * k), min(255, c[2] * k), c[3]];
/** ช่องของแผ่นลายหน้าต่าง x_win: 0 บานเกล็ด 1 บานเกล็ดช่องแสงโค้ง 2 เปิดอยู่ 3 บานไม้จีน 4 กระจกตาราง 5 เหล็กดัด 6 ไม้สัก 7 เกล็ดกระจก */
export const CELL = c => { const i = c & 3, v = c > 3 ? 0 : .5; return [(i + .056) / 4, v + .014, (i + .944) / 4, v + .486]; };
const pick = (a, r) => a[floor(r * a.length) % a.length];
const RUST = [0x9b7a66, 0xa9a8a2, 0x8f6a55, 0xb3b6b4, 0x7d8b86, 0x94695a, 0xa59c8c], CLAY = [0xa9684a, 0x9c5f45, 0x8d6a55, 0xb0714f, 0x94755f, 0x7f6a5c], CLOTH = [0x4a6685, 0x55745f, 0x8e443b, 0xa8754c, 0x7f8486, 0xcfcabd, 0x6b4a46, 0x6f8a9a, 0x8f3f38, 0xbdb7a8], GATES = [0x9fa8a4, 0xb7b1a2, 0x8a9a94, 0xa87e63, 0xc4c8c4, 0x7d8f98], ROLL = [0xb9bcba, 0x9fb0b4, 0xcfcabc, 0x8fa39a, 0xa9a49a];

export class House {
  constructor(K, r, shop) {
    [this.k, this.x, this.y, this.deg, this.w, this.d, this.st, this.fl, this.h1, this.H, this.wall, this.trim, this.door, this.front, this.up, this.seed, this.first] = r;
    this.K = K; this.s = shop; this.F = at(this.x, this.y, this.deg); this.nb = [null, null]; this.wc = hex(this.wall, this.seed & 255); this.tc = hex(this.trim, this.seed & 255); this.dc = hex(this.door, this.seed & 255);
    this.P = K.P; this.o = (this.seed % 89) / 89; this.clean = this.r(30) < (shop ? .72 : .38); this.fit(); this.design();
  }
  r(i) { return rnd(this.seed, i); }
  L(n, c, u, k) { return this.K.L(n, c, u, k); }
  /** ความกว้างจริงระหว่างผนังสองข้าง และระดับพื้น */
  fit() { this.a = -this.w / 2; this.b = this.w / 2; this.z0 = .20; }

  // ---------- แผ่นผิวพื้นฐาน ----------
  /** แผ่นตั้งจาก a ไป b (u, v): หันหน้าออกถนนเมื่อ u เพิ่ม */
  q(B, a, b, z0, z1, uv, l, c, bias = 0) { const F = this.F; B.quad(F.P(a[0], a[1], z0), F.P(b[0], b[1], z0), F.P(b[0], b[1], z1), F.P(a[0], a[1], z1), uv, typeof l === 'string' ? this.L(l) : l, c, bias); }
  /** ผนังปูนเก่า: base = ชั้นที่ติดดิน (คราบชื้นที่โคน) */
  plas(B, a, b, z0, z1, c = this.wc, base = false, raw = false) { const n = hypot(b[0] - a[0], b[1] - a[1]) / 4, h = (z1 - z0) / 4; this.q(B, a, b, z0, z1, [this.o, base ? 0 : max(.24, .999 - h), this.o + n, base ? min(.999, h) : .999], this.clean && !raw ? 'w_plain_a' : 'o_plas', c); }
  /** ผนังไม้ตีซ้อนเกล็ด: bare = ไม้เปลือย */
  lap(B, a, b, z0, z1, c, bare = false) { const n = hypot(b[0] - a[0], b[1] - a[1]) / 4, v = bare ? 0 : .5; for (let z = z0, k = 0; z < z1 - .01; z += 1.98, k++) { const t = min(z1, z + 1.98), o = this.o + k * .37; this.q(B, a, b, z, t, [o, v + .003, o + n, v + .003 + (t - z) / 4 * .985], 'o_lap', c); } }
  skin(B, a, b, z0, z1, k = this.up1, c = this.uc) { if (k === 'plas') this.plas(B, a, b, z0, z1, c); else this.lap(B, a, b, z0, z1, c, k === 'bare'); }
  /** แผ่นราบ/เอียง หันตามทิศ h */
  flat(B, u0, v0, z0, u1, v1, z1, l, c, h, k = 2) { const F = this.F, n = hypot(v1 - v0, z1 - z0) / k; this.K.face(B, F.P(u0, v0, z0), F.P(u1, v0, z0), F.P(u1, v1, z1), F.P(u0, v1, z1), [0, 0, (u1 - u0) / k, n], typeof l === 'string' ? this.L(l) : l, c, h); }
  /** หน้าต่างหนึ่งบาน กึ่งกลาง u ฐาน z บนผนังหน้า (v) */
  win(B, u, z, w, h, cell, c, v = .035) { this.q(B, [u - w / 2, v], [u + w / 2, v], z, z + h, CELL(cell), 'x_win', c, 2); }
  /** แผ่นลายฉลุ: uv ตรง */
  cut(B, u0, u1, z0, z1, uv, c, v, l = 'x_orn', bias = 3) { this.q(B, [u0, v], [u1, v], z0, z1, uv, l, c, bias); }
  /** กล่อง (ชิ้นที่อยู่เหนือระดับตาปิดใต้ท้องให้เสมอ) */
  box(B, u, v, z, w, h, d, c, f = 31, l = this.P, k = 2) { if (z > 1.9 && d > .07) f |= 32; this.F.box(B, u, v, z, w, h, d, l, c, k, f); }

  // ---------- แบบของแต่ละคูหา ----------
  design() {
    const r = i => this.r(i), { st, w, h1, H, up, fl } = this, one = fl === 1, z = h1, hh = H - h1, D = this.D = { win: [], rear: [] }; this.hd = min(3.05, h1 - .42); this.up1 = 'plas'; this.uc = this.wc; this.rec = 0; this.par = 0; this.cv = 'none';
    const row = (n, ww, z0, h, cell, c, m = .30) => { const g = (w - m * 2) / n; for (let i = 0; i < n; i++) D.win.push([-w / 2 + m + (i + .5) * g, z0, min(ww, g - .08), h, cell, c]); };
    const shut = pick([0xe9e8e0, 0x9db8bd, 0x7f9f8d, 0x8a6a4c, 0xb9c7c4, 0x6f8f97, 0xd8cfb4, this.door], r(2)), sc = hex(shut);
    if (st === 'A') {
      const kind = r(3); this.up1 = kind < .60 ? 'plas' : kind < .84 ? 'lap' : 'bare'; if (this.up1 !== 'plas') this.uc = hex(this.up1 === 'bare' ? pick([0x9c8770, 0x8a7a68, 0xa3917a], r(4)) : pick([this.wall, 0xe6e0d0, 0xb9c4bd, 0xa68a68], r(4)), this.seed & 255);
      this.rec = r(5) < .55 ? 1.05 : 0; this.roof = { k: 'tile', tan: .56 + .08 * r(6), ov: .95, c: hex(pick(CLAY, r(7)), this.seed & 255) }; this.fire = r(8) < .72; this.cv = one ? 'none' : r(9) < .48 ? 'pent' : r(9) < .80 ? 'cloth' : 'zinc';
      if (!one) { if (up === 1 && this.up1 === 'plas') { const n = w > 4.3 ? 3 : 2, g = w / n; for (let i = 0; i < n; i++) for (const e of [-1, 1]) D.win.push([-w / 2 + (i + .5) * g + e * .36, z + .42, .60, hh - .92, 6, ASIS]); D.bay = n; } else if (up === 3) { D.win.push(this.s ? [0, z + .74, 1.02, hh - 1.14, 2, sc] : [0, z + .30, 1.02, hh - .72, 2, sc]); for (const e of [-1, 1]) D.win.push([e * w * .33, z + .62, .78, hh - 1.15, 0, sc]); } else row(w > 4.4 ? 3 : 2, .92, z + .72, hh - 1.22, up === 0 ? 3 : 0, sc, .25); }
    } else if (st === 'W') {
      this.up1 = r(3) < .56 ? 'bare' : 'lap'; this.uc = hex(this.up1 === 'bare' ? this.wall : pick([this.wall, 0xe4decb, 0xc3cfca, 0xb7a88c, 0xd9d5c6], r(4)), this.seed & 255); this.rec = 1.25; const clay = r(6) < .4; this.roof = { k: clay ? 'tile' : 'zinc', tan: clay ? .52 : .40, ov: 1.15, c: hex(pick(clay ? CLAY : RUST, r(7)), this.seed & 255) }; this.cv = one ? 'none' : r(9) < .38 ? 'pent' : r(9) < .66 ? 'cloth' : 'none';
      if (!one) { if (up === 0) row(3, .92, z + .66, hh - 1.12, 0, sc); else if (up === 1) row(w > 4.2 ? 4 : 3, .90, z + .66, hh - 1.12, 3, sc, .2); else if (up === 2) row(w > 4.2 ? 4 : 3, 1.05, z + .78, hh - 1.22, 4, hex(0xe6e4dc)); else row(3, 1.0, z + .78, hh - 1.25, 7, hex(0xb9c4c2)); D.vent = r(10) < .6; }
    } else if (st === 'B') {
      this.par = r(6) < .55 ? 'bal' : 'ped'; this.roof = r(7) < .62 ? { k: 'low', tan: .24, c: hex(pick(r(8) < .4 ? CLAY : RUST, r(9)), this.seed & 255), t: r(8) < .4 } : { k: 'deck' }; this.cv = r(11) < .62 ? 'slab' : r(11) < .82 ? 'cloth' : 'pent'; D.pil = up === 1 ? 4 : 3;
      if (up === 0) row(2, 1.02, z + .46, min(2.2, hh - .95), 1, sc, .42); else if (up === 1) row(3, .92, z + .46, min(2.1, hh - .95), 1, sc, .34); else if (up === 2) { row(3, .92, z + .46, min(2.05, hh - 1.0), 0, sc, .34); D.hood = 1; } else { D.win.push([0, z + .40, 1.12, min(2.35, hh - .85), 1, sc]); for (const e of [-1, 1]) D.win.push([e * w * .31, z + .62, .80, min(1.9, hh - 1.15), 1, sc]); }
    } else if (st === 'D') {
      this.par = pick(['step', 'line', 'plain', 'ped'], r(6)); this.roof = r(7) < .60 ? { k: 'low', tan: .20, c: hex(pick(RUST, r(9)), this.seed & 255) } : { k: 'deck' }; this.cv = r(11) < .70 ? 'eyebrow' : 'cloth'; const g = hex(pick([0xdfe0da, 0xb8c6c4, 0x9fb4b8, 0xc9bfa8, 0x8d9c98], r(2)));
      if (up === 0) row(w > 4.2 ? 4 : 3, .98, z + .92, min(1.55, hh - 1.4), 5, g); else if (up === 1) { for (const e of [-1, 1]) for (const s of [-.5, .5]) D.win.push([e * w * .235 + s * .98, z + .90, .98, min(1.6, hh - 1.4), 4, g]); } else if (up === 2) row(max(3, round((w - .5) / 1.0)), 1.05, z + .95, min(1.5, hh - 1.45), 7, g, .22); else row(3, .95, z + .72, min(1.9, hh - 1.15), 0, sc); D.brow = up !== 3 || r(12) < .5; D.fin = up === 1 && r(13) < .6;
    } else {
      this.par = 'plain'; this.roof = r(7) < .35 ? { k: 'low', tan: .20, c: hex(pick(RUST, r(9)), this.seed & 255) } : { k: 'deck' }; this.cv = r(11) < .55 ? 'eyebrow' : 'cloth'; const g = hex(pick([0xd9dad4, 0xb0bcb8, 0xa7b7bd, 0x8e8a80], r(2))), fh = (H - h1) / max(1, fl - 1); D.balc = r(12) < .72 ? [] : 0;
      for (let f = 1; f < fl; f++) { const zz = h1 + (f - 1) * fh; if (D.balc) { D.balc.push(zz); D.win.push([-w * .22, zz + .12, 1.0, 2.15, 4, g]); for (const e of [.06, .29]) D.win.push([w * e, zz + .86, 1.02, 1.42, up < 2 ? 7 : 5, g]); } else for (let i = 0, n = w > 4.4 ? 4 : 3; i < n; i++) D.win.push([-w / 2 + .3 + (i + .5) * (w - .6) / n, zz + .88, min(1.05, (w - .6) / n), 1.45, up < 2 ? 7 : 5, g]); }
    }
    if (['tea', 'sho', 'med', 'book'].includes(this.front)) { this.rec = 2.3; if (st === 'B' || st === 'D') this.cv = this.cv === 'pent' ? 'cloth' : this.cv; } if (this.front === 'caf') this.rec = max(this.rec, .45);
    if (this.s && this.cv === 'none' && !one && st !== 'W') this.cv = 'cloth'; const n = w > 4.2 ? 2 : 1; for (let f = 0; f < fl; f++) for (let i = 0; i < n; i++) if (r(40 + f * 5 + i) < .8) D.rear.push([(i - (n - 1) / 2) * w * .45, (f ? h1 + (f - 1) * (H - h1) / max(1, fl - 1) : .2) + .95, .92, 1.25, r(50 + f * 3 + i) < .5 ? 5 : 7]);
  }

  // ---------- ตัวตึก (เห็นไกล) ----------
  /** ประตูชั้นล่าง: [ลาย, v ล่าง, v บน, สี, กว้างกี่เมตรต่อแผ่น] */
  gate() {
    const r = this.r(20), g = c => hex(pick(c, this.r(21)), this.seed & 255);
    switch (this.front) {
      case 'fold': return ['o_fold', .503, .997, ASIS, 4]; case 'plank': return ['o_fold', .003, .497, this.dc, 4]; case 'gate': return ['o_front', .503, .997, g(GATES), 4]; case 'house': return ['o_front', .003, .497, this.wc, 4.4];
      case 'glass': return [r < .5 ? 'g_glass_a' : 'g_glass_b', 0, .999, ASIS, 4]; case 'caf': return [r < .4 ? 'q_cafe' : r < .7 ? 'g_cafe_a' : 'g_cafe_b', 0, .999, ASIS, 4]; case 'tea': return ['o_rooma', .503, .997, ASIS, 4]; case 'sho': return ['o_rooma', .003, .497, ASIS, 4]; case 'med': return ['o_roomb', .503, .997, ASIS, 4]; case 'book': return ['o_roomb', .003, .497, ASIS, 4];
      default: return ['g_shut_b', 0, .999, g(ROLL), 4];
    }
  }
  /** สองข้างที่ไม่ติดบ้านอื่น */
  open(i) { return !this.nb[i]; }
  big(B) { this.ground(B); this.upper(B); this.sides(B); this.back(B); this.top(B); }
  ground(B) {
    const { a, b, z0, h1, rec, hd, F } = this, [l, v0, v1, c, m] = this.gate(), n = max(1, round((b - a) / m)), up = [0, 1, 0], dn = [0, -1, 0], base = hex(0xb9ae9e); this.plas(B, [a, 0], [b, 0], hd, h1);
    if (!rec) { this.q(B, [a, 0], [b, 0], .02, z0, [0, 0, (b - a) / 2, .1], 'f_conc', base); this.q(B, [a, 0], [b, 0], z0, hd, [0, v0, n, v1], l, c); return; }
    const shop = rec > 2, room = shop ? hex(this.front === 'sho' ? 0xe6e2d6 : 0xd5dcd2) : this.wc; this.q(B, [a, 0], [b, 0], -.05, z0, [0, 0, (b - a) / 2, .12], 'f_conc', base); this.flat(B, a, 0, z0, b, -rec, z0, shop ? 'k_tile' : 'o_terra', shop ? hex(0xcfc6b4) : ASIS, up, shop ? 2 : 4); this.flat(B, a, 0, hd, b, -rec, hd, 'k_wood', hex(shop ? 0xb9b2a4 : 0xa58d74), dn, 4);
    this.plas(B, [a, 0], [a, -rec], z0, hd, room, true); this.plas(B, [b, -rec], [b, 0], z0, hd, room, true); this.q(B, [a, -rec], [b, -rec], z0, hd, [0, v0, n, v1], l, c); void F;
  }
  upper(B) { const { a, b, h1, H, D } = this; if (this.fl > 1) { if (this.up1 === 'plas' && H - h1 > 3.95) { const n = this.fl - 1, f = (H - h1) / n; for (let i = 0; i < n; i++) this.plas(B, [a, 0], [b, 0], h1 + i * f, h1 + (i + 1) * f, this.uc); } else this.skin(B, [a, 0], [b, 0], h1, H); } else if (H > h1 + .02) this.plas(B, [a, 0], [b, 0], h1, H); for (const [u, z, w, h, cell, c] of D.win) this.win(B, u, z, w, h, cell, c); }
  /** ผนังข้าง: ข้างที่ติดบ้านสูงและลึกกว่าถูกบังหมด ไม่ต้องสร้าง */
  sides(B) {
    const { a, b, d, h1, H, w } = this, wd = this.st === 'W' || this.up1 !== 'plas';
    for (const i of [0, 1]) {
      const n = this.nb[i], hid = n && n.H + (n.par ? .4 : 0) >= H - .05 && n.d >= d - .3; if (hid || this.skip === i) continue; const u = i ? b : a, p = v => [u, v], run = (v0, v1, z0, z1, k, c, base) => { const s = i ? [p(v0), p(v1)] : [p(v1), p(v0)]; if (k === 'plas') this.plas(B, ...s, z0, z1, c, base); else this.lap(B, ...s, z0, z1, c, k === 'bare'); };
      const c = this.sc || mul(this.wc, .96); if (n) { if (n.H < H) run(0, -d, max(h1, n.H - .3), H, wd ? this.up1 : 'plas', wd ? this.uc : c); if (n.d < d - .3) { run(-n.d, -d, 0, h1, 'plas', c, true); if (n.H >= H) run(-n.d, -d, h1, H, wd ? this.up1 : 'plas', wd ? this.uc : c); } continue; }
      run(0, -d, 0, h1, 'plas', c, true); run(0, -d, h1, H, wd ? this.up1 : 'plas', wd ? this.uc : c);                        // หัวมุมถนน: มีหน้าต่างด้านข้าง
      const m = max(2, round(d / 3.4)), cell = this.D.win[0]?.[4] ?? 3, cc = this.D.win[0]?.[5] || this.dc; for (let k = 0; k < m; k++) { const v = -d * (k + .5) / m, s = i ? -1 : 1, W = min(.98, d / m - .5), put = (z, h, q, col) => this.q(B, [u - s * .035, v - s * W / 2], [u - s * .035, v + s * W / 2], z, z + h, CELL(q), 'x_win', col, 2); if (this.fl > 1) put(h1 + .75, min(1.55, H - h1 - 1.1), cell === 1 || cell === 2 ? 0 : cell, cc); if (this.r(60 + k) < .55) put(1.05, 1.35, this.r(63) < .5 ? 5 : 3, k ? hex(0xb9bdb6) : cc); }
    } void w;
  }
  back(B) { const { a, b, d, h1, H } = this, c = mul(this.wc, .92); this.plas(B, [b, -d], [a, -d], 0, h1, c, true); if (H > h1 + .1) this.plas(B, [b, -d], [a, -d], h1, H, c); for (const [u, z, w, h, cell] of this.D.rear) if (z + h < H) this.q(B, [u + w / 2, -d - .035], [u - w / 2, -d - .035], z, z + h, CELL(cell), 'x_win', hex(0xa9ada6), 2); }
  /** หน้าจั่วด้านข้างระหว่าง v0..v1 */
  gable(B, v0, v1, z, zr) { const { a, b, F, K } = this, vm = (v0 + v1) / 2, l = this.L('o_plas'), c = mul(this.wc, .96); for (const [u, s] of [[a, -1], [b, 1]]) { const o = F.P(s, 0, 0), e = F.P(0, 0, 0); K.face(B, F.P(u, v0, z), F.P(u, v1, z), F.P(u, vm, zr), F.P(u, vm, zr), [0, .3, (v0 - v1) / 4, .3 + (zr - z) / 4], l, c, [o[0] - e[0], 0, o[2] - e[2]]); } }
  /** หลังคาจั่วสันขนานถนน ระหว่าง v0 (หน้า) ถึง v1 (หลัง) */
  pitch(B, v0, v1, z, tan, o0, o1, l, c, soffit) {
    const { a, b } = this, vm = (v0 + v1) / 2, zr = z + tan * (v0 - v1) / 2, e = i => this.open(i) ? .28 : 0, u0 = a - e(0), u1 = b + e(1), up = [0, 1, 0]; this.flat(B, u0, v0 + o0, z - tan * o0, u1, vm, zr, l, c, up); this.flat(B, u0, v1 - o1, z - tan * o1, u1, vm, zr, l, mul(c, .95), up); this.gable(B, v0, v1, z, zr - .008);
    const br = mul(soffit, .86), end = (u, s, va, za, vb, zb, t) => { const { F, K } = this, o = F.P(s, 0, 0), e = F.P(0, 0, 0); K.face(B, F.P(u, va, za - t), F.P(u, vb, zb - t), F.P(u, vb, zb), F.P(u, va, za), [0, 0, 1, .04], this.P, br, [o[0] - e[0], 0, o[2] - e[2]]); };
    for (const [i, u, s] of [[0, u0, -1], [1, u1, 1]]) { const w = i ? b : a, t = .11; if (this.open(i)) for (const [va, za] of [[v0 + o0, z - tan * o0], [v1 - o1, z - tan * o1]]) { end(u, s, va, za, vm, zr, t); this.flat(B, u, va, za - t, w, vm, zr - t, 'k_wood', soffit, [0, -1, 0], 4); } else { if (o0 > .1) end(u, s, v0 + o0, z - tan * o0, v0, z, .10); if (o1 > .1) end(u, s, v1 - o1, z - tan * o1, v1, z, .08); } }
    if (o0 > .1) { const t = .09; this.flat(B, u0, v0 + o0, z - tan * o0 - t, u1, v0, z - t, 'k_wood', soffit, [0, -1, 0], 4); this.q(B, [u0, v0 + o0], [u1, v0 + o0], z - tan * o0 - t - .03, z - tan * o0, [0, 0, (u1 - u0) / 4, .04], this.P, mul(soffit, .9)); } if (o1 > .1) { this.flat(B, u0, v1 - o1, z - tan * o1 - .06, u1, v1, z - .06, 'k_wood', soffit, [0, -1, 0], 4); this.q(B, [u1, v1 - o1], [u0, v1 - o1], z - tan * o1 - .08, z - tan * o1, [0, 0, (u1 - u0) / 4, .04], this.P, br); } return zr;
  }
  top(B) {
    const { a, b, d, H, w, roof: R } = this, up = [0, 1, 0]; if (R.k === 'tile' || R.k === 'zinc') {
      const l = R.l || (R.k === 'tile' ? 'r_china' : this.seed % 3 ? 'r_metal' : 'r_wave'), s = hex(this.st === 'W' ? 0x8a735c : 0xa08a72), deep = d > 10.5, D1 = deep ? min(8.4, d * .60) : d; this.zr = this.pitch(B, 0, -D1, H, R.tan, R.ov, deep ? 0 : .5, l, R.c, s); this.D1 = D1; if (deep) this.pitch(B, -D1, -d, H - .02, R.tan * .92, 0, .55, this.seed % 5 < 3 ? l : 'r_wave', mul(R.c, .9), s); return;
    }
    const ph = this.ph = this.par === 'bal' ? .98 : this.par === 'plain' ? .72 : .86, t = .16, low = R.k === 'low', q = low ? .02 : .48; this.plas(B, [a, 0], [b, 0], H, H + (this.par === 'bal' ? .16 : ph)); if (this.par !== 'bal') { this.q(B, [b, -t], [a, -t], H - .1, H + ph, [0, .5, w / 4, .75], 'o_plas', mul(this.wc, .92)); this.flat(B, a, 0, H + ph, b, -t, H + ph, 'f_conc', mul(this.tc, .9), up); this.q(B, [a, -t], [a, 0], H, H + ph, [0, .5, t / 4, .75], 'o_plas', mul(this.wc, .92)); this.q(B, [b, 0], [b, -t], H, H + ph, [0, .5, t / 4, .75], 'o_plas', mul(this.wc, .92)); }
    if (low) { this.pitch(B, -t, -d, H - .02, R.tan, 0, .45, R.t ? 'r_china' : this.seed % 2 ? 'r_metal' : 'r_wave', R.c, hex(0xa9a294)); return; }
    this.flat(B, a, -t, H + .02, b, -d, H + .02, 'r_deck', hex(0xc9c6bd), up, 4); const c = mul(this.wc, .92), P = 'o_plas', uv = n => [0, .55, n / 4, .67]; this.q(B, [b, -d], [a, -d], H, H + q, uv(w), P, c); this.q(B, [a, -d + t], [b, -d + t], H, H + q, uv(w), P, c); this.flat(B, a, -d + t, H + q, b, -d, H + q, 'f_conc', this.tc, up);
    this.q(B, [a, -d], [a, 0], H, H + q, uv(d), P, c); this.q(B, [a + t, 0], [a + t, -d], H, H + q, uv(d), P, c); this.flat(B, a, 0, H + q, a + t, -d, H + q, 'f_conc', this.tc, up); this.q(B, [b, 0], [b, -d], H, H + q, uv(d), P, c); this.q(B, [b - t, -d], [b - t, 0], H, H + q, uv(d), P, c); this.flat(B, b - t, 0, H + q, b, -d, H + q, 'f_conc', this.tc, up);
  }

  // ---------- ลวดลายและส่วนยื่น (เห็นในระยะ 300 ม.) ----------
  far(B) {
    const { st, D, h1, H, w } = this, P = this.P; void P; this.posts(B); this.cover(B); if (this.fl > 1) for (const [u, z, ww, h, cell] of D.win) { if (st === 'E' && cell === 4) continue; this.box(B, u, .06, z - .08, ww + .14, .07, .16, this.tc, 59); if (D.hood) { this.box(B, u, .08, z + h + .02, ww + .22, .09, .20, this.tc, 59); this.box(B, u, .05, z + h + .11, ww + .06, .07, .12, this.tc, 25); } }
    if (D.bay) for (let i = 0; i <= D.bay; i++) this.pil(B, -w / 2 + i * w / D.bay, h1 + .15, H - .1, .24, .09, .5); if (D.pil && st === 'B') this.sino(B); if (st === 'D') this.deco(B); if (st === 'E') this.flatE(B); if (this.roof.k === 'tile' || this.roof.k === 'zinc') this.eaves(B); this.roofThings(B);
  }
  /** เสาอิงมีฐานและบัวหัวเสา */
  pil(B, u, z0, z1, w, d, k = 1, c = this.tc) { const a = this.a, b = this.b; u = min(b - w / 2, max(a + w / 2, u)); this.box(B, u, d / 2, z0, w, z1 - z0, d, c, 11); this.box(B, u, d / 2 + .02, z1 - .30 * k, w + .08, .10, d + .04, c, 59); this.box(B, u, d / 2 + .03, z1 - .12 * k, w + .13, .12 * k, d + .06, c, 59); this.box(B, u, d / 2 + .02, z0, w + .06, .16 * k, d + .04, c, 27); }
  band(B, z, h, d, c = this.tc) { this.box(B, 0, d / 2, z, this.w, h, d, c, 59); }
  /** เสาหน้าชั้นล่าง */
  posts(B) {
    const { a, b, rec, hd, z0, st, w } = this, c = this.tc, q = st === 'E' || st === 'D' ? .24 : .34; if (rec) { for (const u of w > 6.4 ? [a + q / 2, 0, b - q / 2] : [a + q / 2, b - q / 2]) { this.box(B, u, -q / 2 + .02, z0, q, hd - z0, q, c, 15); this.box(B, u, -q / 2 + .03, hd - .34, q + .10, .10, q + .08, c, 63); this.box(B, u, -q / 2 + .03, hd - .13, q + .16, .13, q + .12, c, 63); this.box(B, u, -q / 2 + .03, z0, q + .08, .24, q + .06, c, 31); } this.band(B, hd - .02, .10, .05); }
    else { for (const u of [a + q / 2, b - q / 2]) this.box(B, u, .05, z0 - .18, q, hd - z0 + .18, .14, mul(this.wc, 1.02), 11, this.L('o_plas'), 4); this.box(B, 0, .05, hd - .04, w, .12, .12, st === 'A' || st === 'W' ? TEAK : c, 49); }
  }
  /** ชายคาคลุมหน้าร้าน: pent หลังคากระเบื้องต่อจากผนัง, cloth ผ้าใบ, zinc สังกะสี, slab แผ่นปูนมีค้ำยัน, eyebrow แผ่นปูนบาง */
  cover(B) {
    const { a, b, h1, w } = this, z = h1 - .05, up = [0, 1, 0], dn = [0, -1, 0]; if (this.cv === 'none') return; const slope = (u0, u1, zt, zb, v, l, c, under, edge, eh) => { this.flat(B, u0, v, zb, u1, .02, zt, l, c, up); this.flat(B, u0, v, zb - .05, u1, .02, zt - .05, 'k_wood', under, dn, 4); this.q(B, [u0, v], [u1, v], zb - eh, zb + .01, [0, 0, (u1 - u0) / 4, .05], this.P, edge); this.q(B, [u1, v - .01], [u0, v - .01], zb - eh, zb - .04, [0, 0, (u1 - u0) / 4, .05], this.P, mul(edge, .82)); if (this.cv !== 'cloth') for (const [u, s] of [[u0, -1], [u1, 1]]) { const { F, K } = this, o = F.P(s, 0, 0), e = F.P(0, 0, 0); K.face(B, F.P(u, .02, zt - .06), F.P(u, v, zb - .06), F.P(u, v, zb), F.P(u, .02, zt), [0, 0, .4, .04], this.P, mul(edge, .9), [o[0] - e[0], 0, o[2] - e[2]]); } };
    if (this.cv === 'pent') { const tl = this.roof.k === 'tile' ? this.roof.c : hex(pick(CLAY, this.r(7)), this.seed & 255), v = 1.15; slope(a, b, z + .28, z - .30, v, 'r_china', tl, hex(0x9a8068), mul(tl, .7), .10); this.box(B, 0, .07, z + .24, w, .12, .14, tl, 17); this.struts(B, w > 5.2 ? 3 : 2, z - .34, v - .12, .62); if (this.fire) for (const i of [0, 1]) if (this.open(i) || i === 0) this.box(B, i ? b - .12 : a + .12, v / 2, z - .30, .22, .62, v + .12, this.tc, 27); }
    else if (this.cv === 'cloth' || this.cv === 'zinc') {
      const cl = this.cv === 'cloth', c = hex(cl ? pick(CLOTH, this.r(14)) : pick(RUST, this.r(14)), this.seed & 255), v = 1.25 + .35 * this.r(15), zt = min(3.35, z - .06), zb = zt - (cl ? .52 : .30); slope(a + .06, b - .06, zt, zb, v, cl ? this.P : 'r_metal', c, mul(c, .8), mul(c, .92), cl ? .24 : .06); const F = this.F, K = this.K;
      if (cl) for (const [u, s] of [[a + .06, -1], [b - .06, 1]]) for (const f of [1, -1]) { const o = F.P(s * f, 0, 0), e = F.P(0, 0, 0); K.face(B, F.P(u, .02, zt), F.P(u, v, zb), F.P(u, v, zb - .22), F.P(u, .02, zb - .22), [0, 0, .5, .2], this.P, mul(c, .86), [o[0] - e[0], 0, o[2] - e[2]]); }
      for (const u of [a + .22, b - .22]) this.K.tube(B, [F.P(u, .03, zb - .55), F.P(u, v - .05, zb - .04)], .018, 4, this.P, STEEL);
    } else { const slab = this.cv === 'slab', v = slab ? 1.10 : 1.25, t = slab ? .16 : .11; this.box(B, 0, v / 2, z - .02, w, t, v, slab ? this.tc : mul(this.wc, .98), 59, this.L('f_conc')); if (slab) { this.box(B, 0, v - .05, z + t - .02, w, .07, .14, this.tc, 59); for (const u of w > 5 ? [a + .3, 0, b - .3] : [a + .3, b - .3]) this.scroll(B, u, z - .02, .78, .62); } }
  }
  /** ค้ำยันไม้เฉียงใต้ชายคา */
  struts(B, n, z, v, h, c = TEAK) { const F = this.F; for (let i = 0; i < n; i++) { const u = this.a + .2 + (this.w - .4) * i / (n - 1); this.K.tube(B, [F.P(u, .02, z - h), F.P(u, .02 + (v - .02) * .52, z - h * .40), F.P(u, v, z)], .026, 4, this.P, c); } }
  /** ค้ำยันปูนม้วนลาย */
  scroll(B, u, z, d, h, c = this.tc) { const F = this.F, K = this.K, q = [[0, 0], [d, 0], [d, -.14], [d * .72, -.20], [d * .46, -h * .52], [d * .22, -h * .70], [.12, -h], [0, -h]]; K.blade(B, F, u, .01, z, 0, 1, q, .16, this.P, c); }
  /** ตึกจีนผสมฝรั่ง: เสาอิง บัว ลายปูนปั้น ลูกกรงหรือจั่วตรา */
  sino(B) {
    const { a, b, w, h1, H, D, ph, tc: c } = this, n = D.pil - 1, z1 = H - .06; for (let i = 0; i <= n; i++) if (i === 0 || i === n || D.win.length === 3 && this.up !== 3) this.pil(B, a + w * i / n, h1 + .12, z1, i === 0 || i === n ? .34 : .20, .12);
    this.band(B, h1 + .02, .12, .10); this.band(B, h1 + .14, .06, .06); this.band(B, H - .06, .12, .14); this.band(B, H + .06, .10, .26); const s = this.r(16);
    for (const [u, z, ww, h, cell] of D.win) { if (cell === 1) this.hoodArch(B, u, z, ww, h); if (s < .42 && this.up !== 1) this.cut(B, u - .19, u + .19, z - .44, z - .10, [.01, .02, .49, .49], c, .05); }
    if (this.par === 'bal') { this.bal(B, a + .15, b - .15, H + .16, .74, -.05); for (const u of w > 4.4 ? [a + .17, 0, b - .17] : [a + .17, b - .17]) { this.box(B, u, -.05, H + .16, .30, .84, .26, c, 31); this.box(B, u, -.05, H + 1.0, .40, .08, .34, c, 63); if (s > .55) this.K.turnup(B, this.F, u, -.05, H + 1.08, [[.07, 0], [.13, .10], [.15, .22], [.08, .34], [.03, .44]], 8, this.P, s > .8 ? hex(0x4f8f8a) : c); } } else this.pediment(B, H + ph);
  }
  hoodArch(B, u, z, w, h) { const F = this.F, K = this.K, zc = z + h * .775, R = w * .5 + .07, n = 7, c = this.tc; for (let i = 0; i < n; i++) { const p = i / n * PI, q = (i + 1) / n * PI, P = (t, r, v) => F.P(u + cos(t) * r, v, zc + sin(t) * r * 1.04), o = F.P(0, 1, 0), e = F.P(0, 0, 0); K.face(B, P(p, R, .07), P(q, R, .07), P(q, R + .10, .07), P(p, R + .10, .07), [0, 0, .1, .05], this.P, c, [o[0] - e[0], 0, o[2] - e[2]]); const m = (p + q) / 2, d = F.P(cos(m), 0, sin(m)); K.face(B, P(p, R + .10, .07), P(q, R + .10, .07), P(q, R + .10, 0), P(p, R + .10, 0), [0, 0, .1, .05], this.P, mul(c, .94), [d[0] - e[0], d[1], d[2] - e[2]]); } this.box(B, u, .06, zc + R * 1.04 - .02, .13, .24, .16, c, 27); }
  /** ลูกกรงปูนฉลุ */
  bal(B, u0, u1, z, h, v, c = this.tc, fret = false) { const n = max(1, round((u1 - u0) / (h * 2))), y = fret ? .015 : .515, uv = [0, y, n, y + .465]; this.q(B, [u0, v + .06], [u1, v + .06], z, z + h, uv, 'x_bal', c, 2); this.q(B, [u1, v - .06], [u0, v - .06], z, z + h, uv, 'x_bal', c, 2); this.box(B, (u0 + u1) / 2, v, z + h - .02, u1 - u0, .09, .24, c, 63); this.box(B, (u0 + u1) / 2, v, z - .02, u1 - u0, .08, .20, c, 27); }
  /** จั่วปูนกลางดาดฟ้า มีกรอบรูปไข่ */
  pediment(B, z) { const { w, tc: c, F, K } = this, W = min(2.7, w * .56), h = .62; this.band(B, z - .02, .08, .12); this.box(B, 0, -.06, z + .06, W, h, .22, mul(this.wc, 1.0), 31, this.L('o_plas'), 4); this.box(B, 0, -.06, z + .06 + h, W + .16, .09, .34, c, 63); for (const s of [1, -1]) { this.pil(B, s * (W / 2 - .10), z + .06, z + h + .06, .18, .10, .4); const o = F.P(0, 1, 0), e = F.P(0, 0, 0); for (const f of [1, -1]) K.face(B, F.P(s * W / 2, f > 0 ? .05 : -.17, z + .06), F.P(s * (W / 2 + .8), f > 0 ? .05 : -.17, z + .06), F.P(s * (W / 2 + .30), f > 0 ? .05 : -.17, z + .24), F.P(s * W / 2, f > 0 ? .05 : -.17, z + h), [0, 0, .3, .2], this.P, c, [(o[0] - e[0]) * f, 0, (o[2] - e[2]) * f]); const X = [[.8, .06], [.30, .24], [0, h]], g = F.P(s, 0, 0); for (const i of [0, 1]) { const [p0, q0] = X[i], [p1, q1] = X[i + 1], A = (p, q, v) => F.P(s * (W / 2 + p), v, z + q); K.face(B, A(p0, q0, .05), A(p0, q0, -.17), A(p1, q1, -.17), A(p1, q1, .05), [0, 0, .1, .2], this.P, mul(c, .97), [g[0] - e[0], .8, g[2] - e[2]]); } } const t = this.seed % 2 ? this.up : 0; if (t !== 3) { const r = .34, n = 9; const q = []; for (let i = 0; i <= n; i++) { const g = i / n * PI; q.push([cos(g) * W * .5, sin(g) * r]); } K.blade(B, F, 0, -.06, z + h + .14, 1, 0, q, .20, this.P, c); } this.cut(B, -.52, .52, z + .13, z + .13 + .50, [.505, .255, .995, .495], c, .07); }
  /** ตึกปูนยุคแรก: เส้นบัวนอน แผงบังแดด ดาดฟ้าขั้นบันได */
  deco(B) {
    const { a, b, w, h1, H, ph, D, tc: c } = this, z = D.win[0][1], h = D.win[0][3]; if (D.brow) { this.box(B, 0, .26, z + h + .10, w - .24, .09, .52, c, 63, this.L('f_conc')); this.box(B, 0, .07, z - .17, w - .24, .10, .20, c, 59); } if (D.fin) for (const u of [a + .16, 0, b - .16]) this.box(B, u, .20, z - .3, .10, h + .5, .40, c, 11);
    if (this.par === 'line') { for (const k of [.18, .40, .62]) this.band(B, H + k, .07, .06); this.band(B, H - .05, .12, .16); } else if (this.par === 'step') { const W = w * .46; this.band(B, H - .05, .10, .12); this.band(B, H + ph - .02, .08, .10); this.box(B, 0, -.06, H + ph + .06, W, .42, .22, this.wc, 31, this.L('o_plas'), 4); this.box(B, 0, -.06, H + ph + .48, W + .10, .07, .30, c, 63); for (const k of [-.18, 0, .18]) this.box(B, k * W, .07, H + .10, .09, ph + .30, .08, c, 27); } else if (this.par === 'ped') { this.band(B, H - .05, .10, .14); this.pediment(B, H + ph); } else { this.band(B, H - .05, .12, .18); this.band(B, H + ph - .10, .10, .08); }
    for (const u of [a + .13, b - .13]) this.box(B, u, .04, h1 + .1, .26, H - h1 - .15, .10, mul(this.wc, .98), 11, this.L('o_plas'), 4);
  }
  /** ตึกปูนรุ่นหลัง: ระเบียง แผงอิฐช่องลม */
  flatE(B) {
    const { a, b, w, h1, H, D, fl, tc: c } = this, fh = (H - h1) / max(1, fl - 1), wc = this.wc; if (D.balc) for (const z of D.balc) { const v = 1.05; this.box(B, 0, v / 2, z - .06, w, .14, v, wc, 1 | 16 | 32 | 2 | 8, this.L('f_conc')); const k = this.r(17); if (k < .45) { this.box(B, 0, v - .06, z + .08, w, .82, .11, wc, 31, this.L('o_plas'), 4); this.box(B, 0, v - .06, z + .90, w, .07, .18, c, 63); } else if (k < .75) { this.bal(B, a + .1, b - .1, z + .08, .82, v - .08, c); } else { for (const zz of [.36, .64, .92]) this.box(B, 0, v - .05, z + zz, w, .045, .045, STEEL, 59); for (let i = 0; i <= 6; i++) this.box(B, a + .05 + (w - .1) * i / 6, v - .05, z + .08, .045, .86, .045, STEEL, 15); } for (const u of [a + .07, b - .07]) this.box(B, u, v / 2, z + .08, .14, fh - .2, v, wc, 11, this.L('o_plas'), 4); }
    else for (let f = 1; f < fl; f++) this.box(B, 0, .22, h1 + f * fh - .42, w, .10, .44, c, 59, this.L('f_conc')); this.band(B, H - .06, .12, .14); this.band(B, H + this.ph - .06, .10, .08);
  }
  /** ชายคาหลังคาจั่ว: ค้ำยัน สันหลังคา ผนังกันไฟ ช่องลมไม้ระแนง */
  eaves(B) {
    const { a, b, w, H, roof: R, D1, zr, K, F } = this, tan = R.tan, c = this.tc, tile = R.k === 'tile'; if (this.up1 !== 'plas' || !this.clean && this.r(18) < .5) this.struts(B, w > 5.2 ? 3 : 2, H - tan * (R.ov - .12) - .10, R.ov - .12, this.fl > 1 ? .62 : .42, this.st === 'W' ? hex(0xcfc9ba) : mul(TEAK, 1.15));
    if (this.D.vent) this.cut(B, a + .1, b - .1, H - .46, H - .12, [0, .05, round(w * 1.4), .45], c, .04, 'x_bal', 2); const rc = tile ? this.fire ? c : mul(R.c, .82) : mul(R.c, .85); this.box(B, 0, -D1 / 2, zr - .05, w, tile ? .24 : .08, tile ? .24 : .34, rc, 21);
    if (this.fire && tile) for (const i of [0, 1]) {                                     // กำแพงกันไฟระหว่างคูหา สูงพ้นหลังคา
      const n = this.nb[i]; if (n && (i || n.H > H + .2)) continue; const u = i ? b : a, g = .13, up = [0, 1, 0], top = .30, o = F.P(1, 0, 0), e = F.P(0, 0, 0), sd = s => [(o[0] - e[0]) * s, 0, (o[2] - e[2]) * s], pt = (v, z) => s => F.P(u + s * g, v, z), run = (v0, z0, v1, z1) => { const A = pt(v0, z0), C = pt(v1, z1); K.face(B, A(-1), A(1), C(1), C(-1), [0, 0, .1, 1], this.P, c, up); for (const s of [1, -1]) { const dn = p => [p[0], p[1] - top - .06, p[2]]; K.face(B, dn(A(s)), dn(C(s)), C(s), A(s), [0, 0, 1, .1], this.P, mul(c, .96), sd(s)); } };
      const v0 = R.ov * .55, z0 = H - tan * v0 + top; run(v0, z0, -D1 / 2, zr + top); run(-D1 / 2, zr + top, -D1, H + top); this.box(B, u, v0 - .02, z0 - .52, g * 2 + .06, .60, .30, c, 63); this.box(B, u, -D1 / 2, zr + top - .04, g * 2 + .10, .22, .50, c, 63);
    }
  }
  /** ถังน้ำ ห้องบันได จานดาวเทียม บนดาดฟ้า */
  roofThings(B) {
    const { H, d, w, F, K, roof: R } = this; if (R.k !== 'deck') return; const r = this.r(70), v = -d * .62; if (r < .55) { this.box(B, w * .12, v, H, min(2.6, w * .55), 2.2, 2.6, mul(this.wc, .97), 31, this.L('o_plas'), 4); this.box(B, w * .12, v, H + 2.2, min(2.9, w * .62), .10, 2.9, this.tc, 63); } if (r > .35) { const u = -w * .26, z = H + (r < .7 ? 1.3 : .5); for (const [p, q] of [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]]) this.box(B, u + p, -d * .8 + q, H, .07, z - H, .07, STEEL, 15); K.turnup(B, F, u, -d * .8, z, [[0, 0], [.52, 0], [.56, .08], [.56, 1.15], [.46, 1.35], [.16, 1.42], [0, 1.44]], 10, this.P, hex(r < .6 ? 0x4f86b5 : 0xc9cdcf)); }
  }
}
