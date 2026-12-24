// ตำรวจ: ทำร้ายชาวบ้าน = ดาวหมายจับ 1-3 ดาว ตำรวจวิ่งไล่ เป่านกหวีด จับได้เสียค่าปรับ หนีพ้นสายตาแล้วเรื่องจบ
import { lookOf } from './looks.js';
const { hypot, min, max, atan2, random, PI, floor } = Math, rand = (a, b) => a + random() * (b - a), pick = a => a[Math.floor(random() * a.length)];
export const FINE = [0, 60, 140, 300];
export class Police {
  constructor(S, nav, say) { Object.assign(this, { S, nav, say }); this.heat = 0; this.cops = []; this.hide = 0; this.t = 0; this.wh = 0; this.seen = false; this.on = () => {}; this.grace = 0; }
  get stars() { return this.heat > 0 ? max(1, floor(this.heat + .001)) : 0; }
  /** มีคนเห็นเหตุ: w = ความร้ายแรง */
  crime(w) { if (this.grace > 0) return; const was = this.stars; this.heat = was ? min(3, this.heat + w) : 1; this.hide = 0; if (this.stars !== was) this.on('stars', this.stars, was); if (!was) this.t = 1.6; }
  clear(gone = true) { const n = this.stars; this.heat = 0; this.hide = 0; for (const c of this.cops) { c.off = gone; c.mad = 0; c.aware = false; } if (!gone) { for (const c of this.cops) this.S.F.remove(c); this.cops = []; } if (n) this.on('clear'); }
  spawn() { const { S } = this, h = S.F.hero, p = this.nav.spot(h.x, h.z, 30, 48, { r: .6 }) || S.free(h.x + rand(-30, 30), h.z + rand(-30, 30), .5, 20); if (!p) return; const lv = this.lv || 1, c = S.F.add({ team: 'cop', name: 'ตำรวจ', model: S.cast.models.cop, size: rand(1.70, 1.80), tint: lookOf('cop'), x: p[0], z: p[1], yaw: atan2(h.x - p[0], h.z - p[1]), hp: 70 + 7 * lv, brk: 34 + lv, pow: .7, stance: 'brawl', tough: 1 }); c.mad = 1; c.reach = rand(.9, 1.2); c.pace = rand(4.35, 4.85); this.cops.push(c); }
  update(dt) {
    const { S, nav } = this, F = S.F, h = F.hero; this.grace = max(0, this.grace - dt); this.wh -= dt; const n = this.stars; if (n && !F.peace) { const live = this.cops.filter(c => !c.off && c.alive).length; if (live < min(4, n + (n > 2 ? 1 : 0)) && (this.t -= dt) <= 0) { this.spawn(); this.t = rand(1.5, 4); } }
    let see = false, near = 99; for (const c of [...this.cops]) {
      const d = c.dist(h); if (c.off || !n) { if (d > 26 && !S.sees(c.x, c.z) || d > 60 || !c.alive && c.s === 'ko' && d > 16) { F.remove(c); this.cops.splice(this.cops.indexOf(c), 1); continue; } if (c.s === 'free') { c.arm(false); c.lookAt(null); if (!c.home) c.home = nav.spot(h.x, h.z, 60, 85, { r: .5, tries: 60 }) || [c.x + 60, c.z]; nav.go(c, c.home[0], c.home[1], 1.15, dt); } continue; }
      if (!c.alive) { c.dead = (c.dead || 0) + dt; if (c.dead > 7 && d > 9) { F.remove(c); this.cops.splice(this.cops.indexOf(c), 1); } continue; } near = min(near, d); if (d < 42 && (d < 9 || (c.eye0 = (c.eye0 || 0) - dt) <= 0)) { c.eye0 = .3; c.sees = d < 9 || S.world.sight(c.x, -c.z, 1.6, h.x, -h.z, 1.5) >= .99; } else if (d >= 42) c.sees = false; if (c.sees) { see = true; this.last = [h.x, h.z]; }
      if (c.s !== 'free') continue; c.arm(d < 5); c.lookAt(d < 20 ? h : null); if (F.peace || F.gap || F.pairs.length || h.s === 'pair') { c.want.x = c.want.z = 0; if (F.peace) c.want.face = atan2(h.x - c.x, h.z - c.z); continue; } const T = c.sees ? [h.x, h.z] : this.last || [h.x, h.z];
      const hv = hypot(h.vx, h.vz), away = hv > 1.6; c.dash = away && d < 2.8 && c.dash > 0 ? c.dash - dt : min(1.4, (c.dash ?? 1.4) + dt * .22); if (d > c.reach + .25 + (away ? .75 : 0)) { const v = away && d < 2.8 && c.dash > .05 ? min(hv + 1.2, 6.3) : d > 3.5 || away ? c.pace : 2.6; const left = nav.go(c, T[0], T[1], v, dt, .4); if (!c.sees && left < 2) { c.want.x = c.want.z = 0; c.want.face = c.yaw + dt * 2; } if (d < 4) c.want.face = atan2(h.x - c.x, h.z - c.z); } else { c.want.x = c.want.z = 0; c.want.face = atan2(h.x - c.x, h.z - c.z); if (Math.abs(c.angle(h)) < .5 && (c.cool = (c.cool ?? .25) - dt) <= 0 && !['pair', 'down', 'rise', 'ko'].includes(h.s)) { c.cool = rand(.9, 1.6); c.attack('grab', h, { lunge: away ? .8 + hv * .5 : .8, lead: away ? .9 : 0 }); c.mv.out = c.a.clip.T * .92; F.emit('tell', c, 'x', 'grab', c.mv.c.main?.t || .4); } }
      if (d < 26 && this.wh <= 0) { this.wh = rand(4, 7); const dx = c.x - h.x; this.on('whistle', d, dx); if (random() < .8) this.say(c, pick(['หยุดนะ นี่ตำรวจ', 'หยุดเดี๋ยวนี้', 'อย่าหนี', 'ไปคุยกันที่โรงพัก', 'ทำร้ายชาวบ้านทำไม']), 2.2); }
    }
    this.near = near; if (n) { if (see) this.hide = max(0, this.hide - dt * 3); else if (this.t <= 0 || this.cops.length) this.hide += dt; this.need = 9 + 4 * n; if (this.hide >= this.need) { this.hide = 0; if (n <= 1) { this.clear(true); this.on('escape'); } else { this.heat = n - 1; this.on('stars', n - 1, n); } } }
  }
}
