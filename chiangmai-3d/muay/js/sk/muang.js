// เมืองสงขลา: ใช้ตัวก่อเมืองเดียวกับเชียงใหม่ แล้วปูพื้น ถนน บ้าน รั้ว และป้ายลงบนเนินเขากับชายหาดตามระดับดินจริง
import * as T from '../../../game/lib/three.min.js';
import { X0, Y0, TILE } from '../../../game/js/city.js';
import { Buf, undelta, hex } from '../../../game/js/buf.js';
import { Wiang } from '../wiang.js';
import { Street } from '../signs.js';
import { land } from '../land.js';
import { sites, MARKS } from './marks.js';
import { heritage } from './old.js';
import { LOT } from './town.js';
import { putFine } from './flow.js';
import { Plates } from './plates.js';
import { paved, pave } from './street.js';

const { floor, ceil, min, max, hypot, round, abs } = Math, WHITE = [204, 204, 204, 0];
/** ตัดรูป (จุด = [แกนตัด, ...ค่าอื่น]) ด้วย f(จุด) >= 0 */
function clip(P, f) { const o = []; for (let i = 0, n = P.length; i < n; i++) { const p = P[i], q = P[(i + 1) % n], u = f(p), v = f(q); if (u >= -1e-7) o.push(p); if (u < -1e-7 !== v < -1e-7 && abs(u - v) > 1e-9) { const t = u / (u - v); o.push(p.map((a, k) => a + (q[k] - a) * t)); } } return o; }

/** ปูผิวราบลงบนพื้นสูงต่ำ: สามเหลี่ยมที่พาดช่องดินไม่เรียบถูกตัดตามตารางดิน จึงแนบพื้นพอดีทุกจุด */
export function drape(B) {
  const o = new Buf(max(1024, B.n)), map = new Int32Array(B.n).fill(-1), S = land.step, sink = land.sea - 1.7; let last = '', seen = new Map();
  const vert = (k, x, y, z, u, w) => { const a = k * 4, up = B.a[a + 1] === 127, h = land.at(x, -z), n = up ? land.up(x, -z) : [B.a[a] / 127, B.a[a + 1] / 127, B.a[a + 2] / 127]; o.need(1, 0); return o.v(x, y + h, z, ...n, u, w, B.l.subarray(a, a + 4), B.c.subarray(a, a + 4), B.a[a + 3]); };
  const keep = k => { if (map[k] < 0) map[k] = vert(k, B.p[k * 3], B.p[k * 3 + 1], B.p[k * 3 + 2], B.t[k * 2], B.t[k * 2 + 1]); return map[k]; };
  for (let t = 0; t < B.m; t += 3) {
    const I = [B.i[t], B.i[t + 1], B.i[t + 2]], X = I.map(k => B.p[k * 3]), Z = I.map(k => B.p[k * 3 + 2]), x0 = min(...X), x1 = max(...X), y0 = -max(...Z), y1 = -min(...Z), [lo, hi] = land.span(x0, y0, x1, y1); if (hi < sink) continue;
    if (hi - lo < .004) { const q = I.map(keep); o.need(0, 3); o.tri(...q); continue; }
    const k = I[0], flat = B.a[k * 4 + 1] === 127, id = flat ? `${B.l[k * 4]},${B.a[k * 4 + 3]},${B.c[k * 4]},${B.c[k * 4 + 1]},${B.p[k * 3 + 1].toFixed(3)}` : ''; if (id !== last || !flat) { last = id; seen = new Map(); }
    const P = I.map(q => [(B.p[q * 3] - land.x0) / S, (-B.p[q * 3 + 2] - land.y0) / S, B.p[q * 3 + 1], B.t[q * 2], B.t[q * 2 + 1]]), g = (v, c) => floor(min(...P.map(p => p[c])) + 1e-6);
    for (let i = g(0, 0); i < max(...P.map(p => p[0])) - 1e-6; i++) {
      const A = clip(clip(P, p => p[0] - i), p => i + 1 - p[0]); if (A.length < 3) continue; const j1 = max(...A.map(p => p[1])) - 1e-6;
      for (let j = floor(min(...A.map(p => p[1])) + 1e-6); j < j1; j++) {
        const C = clip(clip(A, p => p[1] - j), p => j + 1 - p[1]); if (C.length < 3) continue; const n00 = land.node(i, j), n10 = land.node(i + 1, j), n01 = land.node(i, j + 1), n11 = land.node(i + 1, j + 1); if (max(n00, n10, n01, n11) < sink) continue;
        const even = abs(n00 + n11 - n10 - n01) < .004;                       // ช่องที่เป็นระนาบเดียว ไม่ต้องผ่าทแยง
        for (const D of even ? [C] : [clip(C, p => p[0] - i - p[1] + j), clip(C, p => p[1] - j - p[0] + i)]) {
          if (D.length < 3) continue; const q = D.map(p => { const x = p[0] * S + land.x0, z = -(p[1] * S + land.y0), e = flat ? round((x - x0 + 300) * 200) * 4194304 + round((z + 9000) * 200) : 0; let v = flat ? seen.get(e) : undefined; if (v === undefined) { v = vert(k, x, p[2], z, p[3], p[4]); if (flat) seen.set(e, v); } return v; });
          o.need(0, (q.length - 2) * 3); for (let m = 1; m + 1 < q.length; m++) o.tri(q[0], q[m], q[m + 1]);
        }
      }
    }
  }
  return o;
}

export class Muang extends Wiang {
  prepare() {
    super.prepare(); for (const b of this.info) if (b && !MARKS[b.k] && !LOT.has(b.k)) heritage(b, this.L); for (let i = -6; i < 19; i++) for (let j = -13; j < 19; j++) this.tile(i, j);
    for (const [k, t] of this.tiles) { const x = X0 + t.i * TILE, y = Y0 + t.j * TILE; if (!t.b.length && land.span(x + .1, y + .1, x + TILE - .1, y + TILE - .1)[1] < land.sea - 1.7) this.tiles.delete(k); }                          // ช่องที่อยู่ใต้ทะเลลึกทั้งช่อง
  }
  build(t) {
    const G = new Buf(6000); this.ground(t, G, this.L); const B = drape(G); for (const b of t.b) this.building(B, b); for (const fn of t.big || []) fn(B); t.buf = null; if (!B.m) return 0;
    const m = t.mesh = new T.Mesh(B.geometry(), this.mat); m.matrixAutoUpdate = false; this.group.add(m); return B.m / 3;
  }
  /** ผิวพื้นของเมืองชายทะเล วาดต่ำกว่าถนนเล็กน้อย */
  ground(t, B, L) {
    const own = paved(t), g = t.g || {}, ox = X0 + t.i * TILE, oy = Y0 + t.j * TILE; if (own) t.g = { ...g, walk: [] }; super.ground(t, B, L); t.g = g; if (own) pave(this, t, B, L);   // เมืองเก่า: ขอบทางและทางเท้าของย่าน
    const each = (k, lay, col, dy = -.042, bias = -6, u = 2) => { for (const p of g[k] || []) this.poly(B, p.map(d => undelta(d, .01, ox, oy)), dy, lay, col, bias, u); };
    each('wood', L('f_dirt'), hex(0x9a9468)); each('grass', L('f_grass'), WHITE); each('sand', L('f_sand'), hex(0xe6dcc4), -.050, -7, 3); each('bed', L('k_flow'), WHITE, -.030, -5);
    each('pitch', L('f_grass'), hex(0xa9c46a), -.030, -5, 3); each('track', L('plain'), hex(0xa8493a), -.030, -5); each('court', L('plain'), hex(0x4f7d6b), -.030, -5);
    each('shrub', L('f_grass'), hex(0x7d9a4c), -.030, -5); each('lane', L('k_rub'), hex(0xd9a531), .012, 5); each('bike', L('k_rub'), hex(0x2f74b5), .012, 5); each('edge', L('plain'), hex(0xf2f0e8), .018, 6);
  }
  /** ระดับพื้นชั้นล่างของอาคารบนทางลาด: กึ่งกลางระหว่างดินต่ำสุดกับสูงสุดใต้ผนัง */
  base(b) { let lo = 1e9, hi = -1e9; const r = b.rings[0], m = r.length; for (let a = 0; a < m; a += 2) { const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], n = max(1, ceil(hypot(p - x, q - y) / 4)); for (let k = 0; k < n; k++) { const h = land.at(x + (p - x) * k / n, y + (q - y) * k / n); lo = min(lo, h); hi = max(hi, h); } } b.lo = lo; b.slope = hi - lo > .05; return b.slope ? (lo + hi) / 2 : hi; }
  /** ตึกเก่ามุงกระเบื้องจีน */
  pitched(B, b, ...a) { if (!b.old || b.rc > 2) return super.pitched(B, b, ...a); const L = this.L; this.L = (l, ...q) => l === 'r_lanna' || l === 'r_tile' ? L('r_china') : L(l, ...q); super.pitched(B, b, ...a); this.L = L; }
  building(B, b) {
    if (LOT.has(b.k)) return;                                 // ตึกแถวเมืองเก่าปั้นเองใน town.js
    const n = B.n; super.building(B, b); const h = b.up ??= this.base(b); if (h) for (let i = n; i < B.n; i++) B.p[i * 3 + 1] += h; if (!b.slope) return;
    const l = this.L('f_conc'), z0 = b.lo - .4, z1 = h - .1, r = b.rings[0], m = r.length; for (let a = 0; a < m; a += 2) { const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], d = hypot(p - x, q - y); if (d > .02) B.quad([x, z0, -y], [p, z0, -q], [p, z1, -q], [x, z1, -y], [0, 0, d / 2, (z1 - z0) / 2], l, hex(0xc9c2b4)); }
  }
  /** ผิวน้ำของสระและบึง (ทะเลสาบใช้ผิวน้ำเดียวกับทะเล) */
  waterMesh() { this.wbuf[0] = []; for (const t of this.tiles.values()) for (const k of t.g?.pond || []) this.wbuf[0].push(t.g.water[k].map(d => undelta(d, .01, X0 + t.i * TILE, Y0 + t.j * TILE))); return super.waterMesh(); }
}

/** ของริมทางที่วางตามระดับดิน */
export class Walk extends Street {
  constructor(city, data) {
    super(city, { ...data, props: [...['city', 'wall', 'gate', 'fence', 'pole', 'wire', 'plate'].filter(k => !data.props.some(r => r[0] === k)).map(k => [k, 0, k === 'gate' || k === 'pole' ? 1e7 : [[1e9, 1e9, 1, 1]], 1e7, 0]), ...data.props] });   // ชนิดที่เมืองนี้ไม่มี: ใส่แถวว่างนอกแผนที่แทน
    for (const t of this.byTile.values()) { t.far = t.far.map(f => this.lay(f)); t.near = t.near.map(f => this.lay(f)); t.temple = t.temple.map(f => f.base === undefined ? this.lay(f) : this.stand(f, f.base)); }
    this.fine = new Map(); for (const o of sites(this)) {                          // สถานที่สำคัญ: ตัวใหญ่ก่อไปกับเมือง (เห็นไกล) รายละเอียดขึ้นเมื่อเข้าใกล้ ป้ายเป็นแผ่นแยก
      const k = city.key(o.x, o.y), c = city.tiles.get(k); if (o.big && c) (c.big ||= []).push(o.big); if (o.mid) this.add(o.x, o.y, o.mid, 'temple'); if (o.far) this.add(o.x, o.y, o.far); if (o.near) this.add(o.x, o.y, o.near, false); if (o.fine) putFine(this.fine, o.x, o.y, o.fine); if (o.plates) (this.add(o.x, o.y, () => {}, 'temple').plates ||= []).push(...o.plates);
    }
    const add = this.add; this.add = (x, y, fn, lod = 'far') => add(x, y, lod === 'temple' ? this.stand(fn, fn.base ?? land.at(x, y)) : this.lay(fn), lod);
  }
  mesh(k, lod) { const m = super.mesh(k, lod), p = lod === 'temple' && this.byTile.get(k)?.plates; if (!p) return m; const g = new T.Group(); g.matrixAutoUpdate = false; if (m) g.add(m); g.add(new Plates(p).mesh()); return g; }
  /** ทุกจุดขึ้นลงตามดินใต้จุดนั้น */
  lay(fn) { return (B, S) => { const n = B.n, m = S ? S.p.length : 0; fn(B, S); for (let i = n; i < B.n; i++) B.p[i * 3 + 1] += land.at(B.p[i * 3], -B.p[i * 3 + 2]); if (S) for (let i = m; i < S.p.length; i += 3) S.p[i + 1] += land.at(S.p[i], -S.p[i + 2]); }; }
  /** ทั้งชิ้นยกขึ้นเท่ากัน (อาคาร วิหาร เจดีย์) */
  stand(fn, h) { return h ? (B, S) => { const n = B.n, m = S ? S.p.length : 0; fn(B, S); for (let i = n; i < B.n; i++) B.p[i * 3 + 1] += h; if (S) for (let i = m; i < S.p.length; i += 3) S.p[i + 1] += h; } : fn; }
  /** ป้ายและกันสาดที่ติดผนังอาคารบนทางลาด: อยู่ระดับเดียวกับอาคาร */
  onto(b, B, S, draw) { if (!b.slope) return draw(); const h = b.up ?? (b.up = this.city.base(b)), n = B.n, m = S ? S.p.length : 0; draw(); for (let i = n; i < B.n; i++) B.p[i * 3 + 1] += h - land.at(B.p[i * 3], -B.p[i * 3 + 2]); if (S) for (let i = m; i < S.p.length; i += 3) S.p[i + 1] += h - land.at(S.p[i], -S.p[i + 2]); }
  shop(B, S, s, k, b, ...o) { b.up ??= this.city.base(b); this.onto(b, B, S, () => super.shop(B, S, s, k, b, ...o)); }
  awnings(B, b, ...o) { if (LOT.has(b.k)) return; b.up ??= this.city.base(b); this.onto(b, B, null, () => super.awnings(B, b, ...o)); }
  thaphaeDoors() {} kingsBase() {} shrine() {}
}
