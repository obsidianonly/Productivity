// การเดินทางของตัวละครที่คิดเอง: เดินตรงถ้าโล่ง ถ้าติดกำแพงใช้เส้นทางถนนจริง
import { Guide, Path } from '../../game/js/roads.js';
const { hypot, atan2, min, max, random, PI, sin, cos } = Math;
/** เดินเองตามเส้นทาง: ถ้าเริ่มในซอกแคบที่ตัววางแผนหลัก (ช่องละ .7 ม.) มองไม่เห็นทาง ค้นช่องละ .25 แล้ว .12 ม. ออกไปหาทางหลักก่อน */
export class Way extends Guide {
  constructor(S, path) { super(S.world, path); this.S = S; }
  replan(x, y) { return super.replan(x, y) || this.exit(x, y, .25, .31) || this.exit(x, y, .12, .30); }
  exit(x0, y0, c, r) {
    const { S, w } = this, from = new Map([['0,0', null]]), Q = [[0, 0]], at = (i, j) => [x0 + i * c, y0 + j * c]; let tries = 0, lx = 1e9, ly = 0;
    for (let n = 0; n < Q.length && n < 30000; n++) {
      const [i, j] = Q[n], [x, y] = at(i, j);
      if (S.reach(x, -y) && hypot(x - lx, y - ly) > 2 && !w.blocked(x, y, .34)) {                                      // ถึงพื้นที่หลักแล้ว: วางแผนต่อจากตรงนี้
        if (super.replan(x, y)) { const L = [], P = new Path(); for (let k = i + ',' + j; k; k = from.get(k)) L.push(at(...k.split(',').map(Number))); L.reverse(); for (let a = 0; a < L.length;) { P.push(...L[a]); let b = min(L.length - 1, a + (6 / c | 0)); while (b > a + 1 && !w.open(L[a], L[b], r)) b--; a = b > a ? b : L.length; } for (const q of this.L.p) P.push(...q); this.L = P; return true; }
        lx = x; ly = y; if (++tries > 3) return false;
      }
      for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = i + u, b = j + v, k = a + ',' + b; if (from.has(k) || hypot(a, b) * c > 45) continue; const [X, Y] = at(a, b); if (w.blocked(X, Y, r) || w.crosses(x, y, X, Y) || !w.inPlay(X, Y)) continue; from.set(k, i + ',' + j); Q.push([a, b]); }
    }
    return false;
  }
}
export class Nav {
  constructor(S) { this.S = S; this.budget = 0; }
  /** ให้ f เดินไป (tx,tz) ด้วยความเร็ว v; คืนระยะที่เหลือ */
  go(f, tx, tz, v, dt, stop = .5) {
    const W = this.S.world, n = f.nav ||= { t: 0, g: null, open: false }, d = hypot(tx - f.x, tz - f.z), w = f.want; w.x = w.z = 0; w.face = null; if (d < stop) return d; n.t -= dt;
    if (n.t <= 0 && this.budget <= 0) { n.t = .5 + random() * .3; this.budget = .05; n.open = d < 30 && W.open([f.x, -f.z], [tx, -tz], .27); if (!n.open && (!n.g || n.g.fail || hypot(n.tx - tx, n.tz - tz) > 6 || n.age > 5)) { const r = this.S.roads.route([f.x, -f.z], [tx, -tz]); n.g = r ? new Guide(W, this.S.roads.walkway(r, [f.x, -f.z], [tx, -tz])) : null; n.tx = tx; n.tz = tz; n.age = 0; this.budget = .12; } } n.age = (n.age || 0) + dt;
    let dx = (tx - f.x) / d, dz = (tz - f.z) / d; if (!n.open && n.g && !n.g.fail) { const q = n.g.step(f.x, -f.z, dt, v); if (q) { dx = q[0]; dz = -q[1];  this.S.life.ease?.(n.g, dt); } } const m = hypot(dx, dz) || 1; w.x = dx / m * v; w.z = dz / m * v; return d;
  }
  tick(dt) { this.budget -= dt; }
  /** จุดบนถนนหรือทางเท้าในระยะ a-b เมตรจาก (x,z) ที่โล่งพอ */
  spot(x, z, a, b, { r = 1.7, inZone = () => true, tries = 160, quiet = false } = {}) {
    const S = this.S, W = S.world; let best = null, bs = 1e9; for (let i = 0; i < tries; i++) { const t = random() * 2 * PI, d = a + random() * (b - a), px = x + sin(t) * d, pz = z + cos(t) * d, k = W.kind(px, -pz); if (k === 4 || !S.reach(px, pz) || !W.inPlay(px, -pz) || W.blocked(px, -pz, r) || S.holy(px, pz) || !inZone(px, pz)) continue; let road = false; for (const e of S.roads.around(px, -pz, 0)) for (const q of e.p) if (hypot(q[0] - px, q[1] + pz) < 14) { road = true; break; } if (!road) continue; const s = (k === 1 ? 14 : k === 0 ? 5 : 0) + random() * 16 + (quiet ? 0 : d * .1); if (s < bs) { bs = s; best = [px, pz]; } } return best;
  }
}
