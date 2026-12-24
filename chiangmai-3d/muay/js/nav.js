// การเดินทางของตัวละครที่คิดเอง: เดินตรงถ้าโล่ง ถ้าติดกำแพงใช้เส้นทางถนนจริง
import { Guide } from '../../game/js/roads.js';
const { hypot, atan2, min, max, random, PI, sin, cos } = Math;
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
