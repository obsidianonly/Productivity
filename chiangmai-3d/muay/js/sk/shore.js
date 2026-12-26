// กติกาการเดินของเมืองที่มีเขา หาด และทะเล: ตารางชนของกรอบเมืองสงขลา ความสูงพื้นจากแผนที่ความสูง หน้าผาเป็นเขตห้ามผ่าน
import { World, HEIGHT } from '../../../game/js/world.js';
import { undelta } from '../../../game/js/buf.js';
import { land } from '../land.js';

const X0 = -1280, Y0 = -2176, X1 = 1152, Y1 = 1152, CELL = 8, NX = (X1 - X0) / CELL, NY = (Y1 - Y0) / CELL;
export class Shore extends World {
  constructor(o) { Shore.holes = (o.area[0].holes || []).map(d => undelta(d)); Shore.piers = (o.area[0].piers || []).map(d => undelta(d)); super(o); this.holes = Shore.holes; this.decks = o.decks || []; }
  ring(p, r, h) { super.ring(p, r, h); if (p === this.play) for (const q of Shore.holes) super.ring(q, .1, 0); }
  /** ความสูงกำแพงเก็บเป็นระดับจริง (รวมพื้นดิน) ลำต้นไม้เตี้ย ๆ ไม่บังกล้อง */
  seg(a, b, c, d, r, h) {
    if (r === .3 && !h) for (const p of Shore.piers) {                                                                    // ใต้ท่าเรือไม่มีขอบตลิ่งกั้น: ตัดเส้นตลิ่งช่วงที่ท่าเรือพาดผ่าน
      let t0 = 0, t1 = 1; for (let i = 0; i < p.length; i += 2) { const x = p[i], y = p[i + 1], u = p[(i + 2) % p.length] - x, v = p[(i + 3) % p.length] - y, A = u * (b - y) - v * (a - x), B = u * (d - y) - v * (c - x); if (A < 0 && B < 0) { t1 = -1; break; } if (A < 0) t0 = Math.max(t0, A / (A - B)); else if (B < 0) t1 = Math.min(t1, A / (A - B)); }
      if (t1 > t0) { const P = t => [a + (c - a) * t, b + (d - b) * t]; if (t0 > .001) this.put(a, b, ...P(t0), r, h); if (t1 < .999) this.put(...P(t1), c, d, r, h); return; }
    }
    this.put(a, b, c, d, r, h);
  }
  put(a, b, c, d, r, h) {
    const G = this.net8 ||= new Array(NX * NY), k = this.s.length / 6, dot = a === c && b === d; this.s.push(a, b, c, d, r, dot && h < 2.5 ? -99 : h + Math.max(land.at(a, b), land.at(c, d)));
    const len = Math.hypot(c - a, d - b), n = Math.max(1, Math.ceil(len / 3)), p = r + 2.2, seen = new Set();
    for (let i = 0; i <= n; i++) { const x = a + (c - a) * i / n, y = b + (d - b) * i / n; for (const [u, v] of [[-p, -p], [p, -p], [p, p], [-p, p]]) { const i2 = Math.floor((x + u - X0) / CELL), j2 = Math.floor((y + v - Y0) / CELL); if (i2 < 0 || j2 < 0 || i2 >= NX || j2 >= NY) continue; const q = j2 * NX + i2; if (!seen.has(q)) { seen.add(q); (G[q] ||= []).push(k); } } }
  }
  at(x, y) { const i = Math.floor((x - X0) / CELL), j = Math.floor((y - Y0) / CELL); return i < 0 || j < 0 || i >= NX || j >= NY ? null : this.net8[j * NX + i]; }
  /** บนท่าเรือถือเป็นทางเดิน ไม่ใช่น้ำ */
  kind(x, y) { const k = super.kind(x, y); return k === 4 && Shore.piers.some(p => { for (let i = 0; i < p.length; i += 2) { const q = p[i], w = p[i + 1]; if ((p[(i + 2) % p.length] - q) * (y - w) - (p[(i + 3) % p.length] - w) * (x - q) < 0) return false; } return true; }) ? 2 : k; }
  inPlay(x, y) { if (!super.inPlay(x, y)) return false; for (const p of this.holes) { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; if (c) return false; } return true; }
  height(x, y) { let h = land.at(x, y) + HEIGHT[this.kind(x, y)]; for (const d of this.decks) if (x > d.x0 && x < d.x1 && y > d.y0 && y < d.y1) { const v = d.at(x, y); if (v !== null && v > h) h = v; } return h; }
  /** ระดับต่ำสุดที่กล้องลงไปได้ ไม่จมน้ำ */
  low(g) { return Math.max(g, land.sea + .22); }
  sight(x0, y0, h0, x1, y1, h1) {
    let t = super.sight(x0, y0, h0, x1, y1, h1); const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / .8);                   // เนินดินบังกล้องได้
    for (let k = 1; k <= n; k++) { const u = k / n; if (u >= t) break; if (land.at(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u) + .22 > h0 + (h1 - h0) * u) return Math.max(.02, u - 1 / n); }
    return t;
  }
}
