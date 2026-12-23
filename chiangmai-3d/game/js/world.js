// กติกาการเดิน: กำแพง ตึก รั้ว น้ำ ต้นไม้ รถจอด = ทะลุไม่ได้ และความสูงพื้น (ทางเท้าสูงกว่าถนน 14 ซม.)
import { undelta } from './buf.js';

const X0 = -896, Y0 = -896, SIZE = 1792, CELL = 8, N = SIZE / CELL, TILE = 128, RES = 512;

export class World {
  constructor({ info, props, ground, temples, trees, area, solids = [] }) {
    this.s = []; this.grid = new Array(N * N); this.ground = new Map(); this.raster = new Map();
    for (const g of ground) this.ground.set(g.i + ',' + g.j, g);
    // ตึก (ศาลาโล่ง = เดินลอดได้)
    for (const b of info) if (b && b.st !== 7) for (const r of b.rings) this.ring(r, 0, b.wall);
    // วิหารและเจดีย์: ใช้ผังสี่เหลี่ยมจริงของแต่ละหลัง
    for (const t of temples) {
      const c = Math.cos(t.a), s = Math.sin(t.a), l = t.l / 2, w = t.w / 2, P = (u, v) => [t.x + c * u - s * v, t.y + s * u + c * v];
      this.ring([...P(-l, -w), ...P(l, -w), ...P(l, w), ...P(-l, w)], .1, t.h || 6);
      if (t.k === 'viharn' && t.t !== 'hotrai') { const v = Math.min(1.7, t.w * .17) + .5; this.ring([...P(l - .1, -v), ...P(l + 2.4, -v), ...P(l + 2.4, v), ...P(l - .1, v)], .1, 1.2); }      // บันไดนาค
    }
    for (const r of props) switch (r[0]) {
      case 'city': for (const d of r[2]) this.ring(undelta(d), .05, 5); break;
      case 'wall': this.line(undelta(r[2]), .14, 1.7); break;
      case 'fence': this.line(undelta(r[2]), .10, 1.7); break;
      case 'gate': { const [, , x, y, a, w, foot] = r, s = foot || w <= 2.8 ? .44 : .62; for (const e of [-1, 1]) this.seg(x + Math.cos(a) * e * (w / 2 + s / 2), y + Math.sin(a) * e * (w / 2 + s / 2), x + Math.cos(a) * e * (w / 2 + s / 2), y + Math.sin(a) * e * (w / 2 + s / 2), s * .6, 3); break; }
      case 'car': { const c = Math.cos(r[3]) * 1.45, s = Math.sin(r[3]) * 1.45; this.seg(r[1] - c, r[2] - s, r[1] + c, r[2] + s, .82, 1.5); break; }
      case 'bike': { const c = Math.cos(r[3]) * .55, s = Math.sin(r[3]) * .55; this.seg(r[1] - c, r[2] - s, r[1] + c, r[2] + s, .18, 1); break; }
      case 'pole': this.seg(r[1], r[2], r[1], r[2], .10, 8); break;
    }
    for (const t of trees) if (t[4] !== 2 && t[2] > 40) this.seg(t[0] / 10, t[1] / 10, t[0] / 10, t[1] / 10, t[4] === 0 ? .26 : .14, 2);
    for (const [x0, y0, x1, y1, r, h] of solids) this.seg(x0, y0, x1, y1, r, h);               // แท่นอนุสาวรีย์ รถเข็น ฯลฯ
    // ตลิ่งคูน้ำ/สระ (เส้นตามขอบช่องข้อมูลไม่นับ)
    const edge = v => { const a = (v % TILE + TILE) % TILE; return Math.min(a, TILE - a) < .015; };
    for (const g of ground) for (const p of g.water || []) for (const d of p) {
      const r = undelta(d, .01, X0 + g.i * TILE, Y0 + g.j * TILE), m = r.length;
      for (let a = 0; a < m; a += 2) { const x = r[a], y = r[a + 1], q = r[(a + 2) % m], z = r[(a + 3) % m]; if (!((edge(x - X0) && Math.abs(q - x) < .02) || (edge(y - Y0) && Math.abs(z - y) < .02))) this.seg(x, y, q, z, .30, 0); }
    }
    // ขอบเขตเกม
    const play = undelta(area[0].play); this.play = play; this.border = this.s.length / 6;
    this.ring(play, .1, 0);
    this.S = Float32Array.from(this.s); this.s = null;
    this.hit = -1;
  }
  seg(a, b, c, d, r, h) {
    const k = this.s.length / 6; this.s.push(a, b, c, d, r, h);
    const len = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(len / 3)), pad = r + .6, seen = new Set();
    for (let i = 0; i <= n; i++) {
      const x = a + (c - a) * i / n, y = b + (d - b) * i / n, p = pad + 1.6;
      for (const [u, v] of [[-p, -p], [p, -p], [p, p], [-p, p]]) { const i2 = Math.floor((x + u - X0) / CELL), j2 = Math.floor((y + v - Y0) / CELL); if (i2 < 0 || j2 < 0 || i2 >= N || j2 >= N) continue; const q = j2 * N + i2; if (!seen.has(q)) { seen.add(q); (this.grid[q] ||= []).push(k); } }
    }
  }
  line(p, r, h) { for (let i = 0; i + 3 < p.length; i += 2) this.seg(p[i], p[i + 1], p[i + 2], p[i + 3], r, h); }
  ring(p, r, h) { const m = p.length; for (let i = 0; i < m; i += 2) this.seg(p[i], p[i + 1], p[(i + 2) % m], p[(i + 3) % m], r, h); }
  at(x, y) { const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL); return i < 0 || j < 0 || i >= N || j >= N ? null : this.grid[j * N + i]; }

  /** เส้นจาก a ไป b ตัดผ่านของแข็งไหม */
  crosses(x0, y0, x1, y1) {
    const S = this.S;
    for (const L of [this.at(x0, y0), this.at(x1, y1)]) if (L) for (const k of L) {
      const i = k * 6, a = S[i], b = S[i + 1], c = S[i + 2], d = S[i + 3], rx = x1 - x0, ry = y1 - y0, sx = c - a, sy = d - b, q = rx * sy - ry * sx;
      if (Math.abs(q) < 1e-9) continue;
      const t = ((a - x0) * sy - (b - y0) * sx) / q, u = ((a - x0) * ry - (b - y0) * rx) / q;
      if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return true;
    }
    return false;
  }
  /** เดินจาก (x,y) ไปอีก (dx,dy) รัศมีตัว R: ไถลตามกำแพง ไม่ทะลุ */
  move(x, y, dx, dy, R = .28) {
    const S = this.S, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / .14)); this.hit = -1;
    for (let k = 0; k < n; k++) {
      let px = x + dx / n, py = y + dy / n;
      for (let it = 0; it < 4; it++) {
        const L = this.at(px, py); let moved = false;
        if (L) for (const k2 of L) {
          const i = k2 * 6, a = S[i], b = S[i + 1], c = S[i + 2] - a, d = S[i + 3] - b, m = c * c + d * d, t = m > 0 ? Math.min(1, Math.max(0, ((px - a) * c + (py - b) * d) / m)) : 0;
          const ex = px - a - c * t, ey = py - b - d * t, w = Math.hypot(ex, ey), r = R + S[i + 4];
          if (w < r - 1e-4 && w > 1e-6) { px += ex / w * (r - w); py += ey / w * (r - w); moved = true; this.hit = k2; }
        }
        if (!moved) break;
      }
      if (this.crosses(x, y, px, py)) break;
      x = px; y = py;
    }
    return [x, y];
  }
  blocked(x, y, R = .28) {
    const S = this.S, L = this.at(x, y); if (!L) return false;
    for (const k of L) { const i = k * 6, a = S[i], b = S[i + 1], c = S[i + 2] - a, d = S[i + 3] - b, m = c * c + d * d, t = m > 0 ? Math.min(1, Math.max(0, ((x - a) * c + (y - b) * d) / m)) : 0; if (Math.hypot(x - a - c * t, y - b - d * t) < R + S[i + 4] - .01) return true; }
    return false;
  }
  /** กล้อง: จากหัวผู้เล่นไปหากล้อง เจอกำแพงที่สูงกว่าแนวสายตาตรงไหนก่อน (คืนสัดส่วน 0-1) */
  sight(x0, y0, h0, x1, y1, h1) {
    const S = this.S, len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.ceil(len / 4)), rx = x1 - x0, ry = y1 - y0; let best = 1;
    const seen = new Set();
    for (let k = 0; k <= n; k++) {
      const L = this.at(x0 + rx * k / n, y0 + ry * k / n); if (!L || seen.has(L)) continue; seen.add(L);
      for (const q of L) {
        const i = q * 6, h = S[i + 5]; if (h <= Math.min(h0, h1)) continue;
        const a = S[i], b = S[i + 1], sx = S[i + 2] - a, sy = S[i + 3] - b, w = rx * sy - ry * sx; if (Math.abs(w) < 1e-9) continue;
        const t = ((a - x0) * sy - (b - y0) * sx) / w, u = ((a - x0) * ry - (b - y0) * rx) / w;
        if (t > 0 && t < best && u >= -.02 && u <= 1.02 && h > h0 + (h1 - h0) * t) best = t;
      }
    }
    return best;
  }
  inPlay(x, y) { const p = this.play; let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }

  /** ชนิดพื้นตรงจุดนี้: 0 ที่ว่าง 1 ถนน 2 ลาน/ทางเดิน 3 ทางเท้า 4 น้ำ */
  kind(x, y) {
    const i = Math.floor((x - X0) / TILE), j = Math.floor((y - Y0) / TILE), k = i + ',' + j; let r = this.raster.get(k);
    if (!r) { r = this.paint(k); if (this.raster.size > 14) this.raster.delete(this.raster.keys().next().value); this.raster.set(k, r); }
    const u = Math.min(RES - 1, Math.floor((x - X0 - i * TILE) / TILE * RES)), v = Math.min(RES - 1, Math.floor((y - Y0 - j * TILE) / TILE * RES));
    return r[v * RES + u];
  }
  height(x, y) { return HEIGHT[this.kind(x, y)]; }
  paint(k) {
    const o = new Uint8Array(RES * RES), g = this.ground.get(k); if (!g) return o;
    const q = RES / TILE / 100, fill = (rings, v) => {                          // เติมรูปหลายเหลี่ยมทีละแถว (กฎคู่-คี่)
      const E = []; let lo = RES, hi = 0;
      for (const d of rings) { const p = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; p.push(x * q, y * q); } for (let i = 0, m = p.length; i < m; i += 2) { const a = p[i], b = p[i + 1], c = p[(i + 2) % m], e = p[(i + 3) % m]; if (b !== e) { E.push([Math.min(b, e), Math.max(b, e), a, b, (c - a) / (e - b)]); lo = Math.min(lo, b, e); hi = Math.max(hi, b, e); } } }
      for (let r = Math.max(0, Math.floor(lo)); r < Math.min(RES, Math.ceil(hi)); r++) {
        const c = r + .5, X = []; for (const e of E) if (c >= e[0] && c < e[1]) X.push(e[2] + (c - e[3]) * e[4]);
        X.sort((a, b) => a - b);
        for (let i = 0; i + 1 < X.length; i += 2) { const a = Math.max(0, Math.round(X[i])), b = Math.min(RES, Math.round(X[i + 1])); if (b > a) o.fill(v, r * RES + a, r * RES + b); }
      }
    };
    for (const [n, v] of [['major', 1], ['asph', 1], ['conc', 1], ['pave', 1], ['dirt', 1], ['plaza', 2], ['foot', 2], ['walk', 3], ['water', 4]]) for (const p of g[n] || []) fill(p, v);
    return o;
  }
}
export const HEIGHT = [-.04, 0, .02, .14, -1];
