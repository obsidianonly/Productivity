// ชาวบ้านที่ตัวเอกไปหาเรื่อง: ตกใจ วิ่งหนี หรือสู้กลับ แล้วมีคนแจ้งตำรวจ (พระและเด็กแตะต้องไม่ได้)
import { wrap } from './anim.js';
const { hypot, atan2, abs, sin, cos, random } = Math, rand = (a, b) => a + random() * (b - a), pick = a => a[Math.floor(random() * a.length)];
export class Civil {
  constructor(S, nav, brain, say) { Object.assign(this, { S, nav, brain, say }); this.list = []; }
  /** คนเดินถนนที่อยู่ตรงหน้าในระยะประชิด */
  front(yaw, r = 1.75) { const S = this.S, h = S.F.hero; let best = null, bs = 1e9; for (const p of S.life.near(h, r)) { const d = hypot(p.x - h.x, p.z - h.z), a = abs(wrap(atan2(p.x - h.x, p.z - h.z) - yaw)); if (a < .95 && d + a < bs) { bs = d + a; best = p; } } return best; }
  /** เปลี่ยนคนเดินให้เป็นคู่กรณี */
  turn(p) { const S = this.S, a = S.folk.actor(p), old = p.m === 'manC' || p.m === 'womC'; S.life.take(p); const f = S.F.add({ team: 'folk', actor: a, model: a.model, size: p.size, x: a.x, z: a.z, yaw: a.yaw, hp: old ? 24 : 38, brk: 14, pow: .55, stance: 'brawl' }); f.civ = { t: 0, brave: !old && /^man/.test(p.m) && random() < .45, hit: 0 }; this.list.push(f); return f; }
  onHit(f) { const c = f.civ; if (!c) return; c.hit++; if (c.run || c.fight) return; if (c.brave) { c.fight = true; f.mad = 1; this.S.brain.join(f, 'brawler', { t: rand(.3, .8) }); this.say(f, pick(['มาหาเรื่องกันเหรอ', 'ทำแบบนี้ได้ยังไง', 'เอาไงว่ามา']), 2); } else { c.run = true; this.say(f, pick(['โอ๊ย ทำไมทำแบบนี้', 'ช่วยด้วย', 'เรียกตำรวจที']), 2.2); } }
  update(dt) {
    const S = this.S, F = S.F, h = F.hero; for (const f of [...this.list]) {
      const c = f.civ, d = f.dist(h); c.t += dt; if (f.out) { this.list.splice(this.list.indexOf(f), 1); continue; } if (d > 60 || d > 22 && !S.sees(f.x, f.z)) { F.remove(f); this.list.splice(this.list.indexOf(f), 1); continue; }
      if (f.s === 'ko') { c.lay = (c.lay || 0) + dt; if (c.lay > 6) { f.rise(); f.hp = 12; f.mad = 0; c.fight = false; c.run = true; c.slow = true; if (f.ai) f.ai.off = true; f.onUp = q => q.settle(.2); c.lay = -99; } continue; }
      if (c.fight && (f.hp < f.hpMax * .4 || d > 14)) { c.fight = false; c.run = true; f.mad = 0; if (f.ai) f.ai.off = true; f.aware = false; f.arm(false); } if (c.fight) continue; if (c.t > .8) c.run = true;
      if (c.run && f.s === 'free') { f.lookAt(null); if (!c.to || c.left < 2) { const a = atan2(f.x - h.x, f.z - h.z) + rand(-.6, .6); c.to = this.nav.spot(f.x + sin(a) * 34, f.z + cos(a) * 34, 0, 22, { r: .5, tries: 50 }) || [f.x + sin(a) * 30, f.z + cos(a) * 30]; } c.left = this.nav.go(f, c.to[0], c.to[1], c.slow ? 1.2 : 3.5, dt, 1.4); }
    }
  }
  clear() { for (const f of this.list) this.S.F.remove(f); this.list.length = 0; }
}
