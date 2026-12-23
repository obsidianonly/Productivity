// ชาวบ้าน: รับคำสั่งเดินจากระบบเมืองเดิม แล้วแสดงด้วยตัวละครใหม่ มุงดู หนี หมอบ เชียร์ และกลายเป็นคู่กรณีได้
import * as T from '../../game/lib/three.min.js';
import { Life, face } from '../../game/js/life.js';
import { Actor, wrap } from './anim.js';

const { min, max, hypot, atan2, random, abs, floor } = Math, pick = a => a[floor(random() * a.length)], rand = (a, b) => a + random() * (b - a);
const C = new T.Color(), rgb = h => { C.set(h); return [C.r, C.g, C.b]; };
/** สี 12 ช่อง: ผิว บน ล่าง พันมือ ผม รองเท้า หมวก ตรา ข้อเท้า กางเกงใน */
export const tint = a => { const o = new Float32Array(36); for (let i = 0; i < 12; i++) o.set(rgb(a[i] ?? '#ffffff'), i * 3); return o; };
export const SKINS = ['#dcb797', '#cfa27f', '#e2c0a2', '#c1916d', '#d6ac8b'], FAIR = ['#efd0b8', '#f1d8c6', '#e3bd9f'];
const TOPS = ['#e8e4da', '#2f5f8a', '#7a2e2e', '#3d6b4f', '#c99a3a', '#2a2e34', '#8fb0c4', '#b9553e', '#efe3c8', '#5b4a7a', '#d9b9a2', '#4a7a78'], LEGS = ['#2b3442', '#4a4238', '#56748f', '#23262a', '#7d705a', '#3d4a5e'], HAIR = ['#1d1613', '#231a16', '#2a211c', '#3a2d25'];
export const dress = (o = {}) => tint([o.skin || pick(SKINS), o.top || pick(TOPS), o.bot || pick(LEGS), o.wrap || '#d8cbb0', o.hair || pick(HAIR), o.shoe || pick(['#2a2320', '#3a3a40', '#c9c4ba', '#5a4634']), o.hat || '#22242a', o.band || '#c9a24a', '#c9a24a', '#101014']);
const KIND = { man: ['manA', 'manB', 'manA', 'manC'], woman: ['womA', 'womA', 'womB', 'womC'], guest: ['manA', 'womA', 'womB'], vendor: ['womC', 'manB', 'womA'] }, OLD = new Set(['monk', 'king', 'player']);
const TALL = { manA: 1.70, manB: 1.66, manC: 1.62, womA: 1.60, womB: 1.61, womC: 1.53 };

export class Folk {
  constructor({ lib, models, people, max = 46 }) { Object.assign(this, { lib, models, people, max }); this.set = new Set(); this.frame = 0; }
  add(o) {
    if (o.sit || OLD.has(o.model)) return this.people.add(o); if (this.set.size >= this.max) return null; let L = KIND[o.model] || KIND.man; L = L.filter(n => this.models[n]); if (!L.length) return null; const m = pick(L), old = m === 'manC' || m === 'womC';
    const p = { model: o.model, folk: true, m, x: o.x, z: o.z, y: o.y, g: o.g, a: o.a, v: 0, turn: 0, wai: 0, hold: 0, nod: 0, phase: 0, s: 1, mood: null, tint: dress({ skin: o.model === 'guest' ? pick(FAIR) : null, hair: old ? pick(['#8d8984', '#a9a49c', '#5d5751']) : o.model === 'guest' ? pick(['#5a3a22', '#33261e', '#7d5a30', '#231a16']) : null, top: m === 'womB' ? pick(['#2f5a44', '#7a2440', '#2f4a6b', '#8a5a2b']) : null }), size: TALL[m] * rand(.965, 1.04) }; this.set.add(p); return p;
  }
  remove(p) { if (p.folk) this.set.delete(p); else this.people.remove(p); }
  actor(p) { if (!p.actor) { p.actor = new Actor(this.lib, this.models[p.m], { x: p.x, z: p.z, yaw: p.a, size: p.size, tint: p.tint, stance: 'st.stand' }); p.actor.gripTo = .2; p.actor.g = p.y; p.gc = 'st.stand'; } return p.actor; }
  /** อารมณ์ชั่วคราว: cheer clap scared cower point talk */
  feel(p, clip, t) { p.mood = { clip, t, on: false }; }
  /** คนที่มองเห็นในเฟรมนี้ */
  update(L, dt, eye, H, q) {
    this.frame++; const out = []; let k = 0; for (const p of L) {
      if (!p.folk) continue; const a = this.actor(p), d = hypot(p.x - eye.x, p.z - eye.z); k++; const far = d > 40; if (far && (this.frame + k) % 2) { out.push([p, a.lod]); continue; } const s = far ? dt * 2 : dt; a.x = p.x; a.z = p.z; a.g = a.floor = p.y; a.yaw = p.a; a.lod = d < q.near ? 0 : d < q.mid ? 1 : 2; a.near = d < 16; this.play(p, a, s); const w = a.step(s); if (w && p.mood?.go) { a.put(w[0], w[1], w[2], w); p.x = a.x; p.z = a.z; p.a = wrap(a.yaw); }
      if (H && hypot(H.x - p.x, H.z - p.z) < 5 || p.mood?.see) { a.look = a.look || {}; const E = p.mood?.see || H; a.look.x = E.x; a.look.z = E.z; a.look.y = E.a.g + 1.45; a.look.k = .7; } else a.look = null; a.pose(s); out.push([p, a.lod]);
    } return out;
  }
  play(p, a, dt) {
    const m = p.mood; if (m && (m.t -= dt) <= 0) { p.mood = null; p.gc = ''; } if (p.mood) { if (!m.on) { m.on = true; p.gc = ''; a.play(m.clip, { blend: .22 }); } else if (a.done) a.play(m.next || m.clip, { blend: .25 }); a.rate = 1; a.feel(m.clip === 'cheer' ? .4 : 0, m.clip === 'cower' || m.clip === 'scared' ? .7 : 0, 0, m.clip === 'cheer' || m.clip === 'clap' ? .9 : 0); return; }
    const v = p.v / a.sc; let c, r = 1; if (p.wai > .4) c = 'wai'; else if (v < .15) c = 'st.stand'; else { c = v < .98 ? 'stroll' : v < 1.24 ? 'walk' : v < 1.8 ? 'brisk' : v < 2.9 ? 'jog' : 'run'; if (p.gc !== c && ['stroll', 'walk', 'brisk', 'jog', 'run'].includes(p.gc) && abs(v - (p.gv || 0)) < .14) c = p.gc; else p.gv = v; r = v / this.lib.get(c).v; }
    if (c !== p.gc) { const o = this.lib.get(c), ph = a.clip.loop && a.clip.n > 1 ? a.t / a.clip.T % 1 : random(); a.play(o, { at: o.loop && o.n > 1 ? ph * o.T : 0, blend: .28 }); p.gc = c; } a.rate = c === 'wai' ? (a.t > a.clip.T * .45 && p.wai > .5 ? 0 : 1) : min(1.7, max(.5, r)); a.feel(0, 0, 0, p.wai > .4 ? .5 : 0);
  }
}

/** ระบบเมืองเดิม + รถหยุดให้ทุกคนที่กำลังสู้กัน + คนมุงและคนหนี */
export class Town extends Life {
  constructor(o) { super(o); this.folk = o.people; this.men = () => []; }
  drive(c, dt, P) { let best = P, bd = 1e9; const f = [Math.cos(c.th || 0), Math.sin(c.th || 0)]; for (const o of this.men()) { const dx = o.x - c.x, dy = -o.z - c.y, l = dx * f[0] + dy * f[1], s = abs(dx * f[1] - dy * f[0]); if (l > 0 && l < 22 && s < 2 && l < bd) { bd = l; best = { x: o.x, y: -o.z }; } } if (best === P) { const dx = P.x - c.x, dy = P.y - c.y; bd = dx * f[0] + dy * f[1]; } super.drive(c, dt, best); }
  walk(w, dt, P) {
    const p = w.p, m = p.mood; if (w.flee > 0) { w.flee -= dt; const D = w.from, dx = w.x - D.x, dy = w.y - D.y, d = hypot(dx, dy) || 1, v = 3.1, [nx, ny] = this.world.move(w.x, w.y, (dx / d + (w.bx || 0)) * v * dt, (dy / d + (w.by || 0)) * v * dt, .2), mv = hypot(nx - w.x, ny - w.y); if (mv < v * dt * .4) { w.bx = rand(-1.4, 1.4); w.by = rand(-1.4, 1.4); } p.v += (mv / max(dt, .001) - p.v) * min(1, dt * 7); if (mv > .002) { const a = face(nx - w.x, ny - w.y); p.a += wrap(a - p.a) * min(1, dt * 7); } w.x = nx; w.y = ny; p.x = nx; p.z = -ny; const g = this.world.height(nx, ny); w.h += (g - w.h) * min(1, dt * 9); p.y = w.h; p.g = g; return; }
    if (m) { p.v += -p.v * min(1, dt * 8); const E = m.see; if (E && !m.go) p.a += wrap(atan2(E.x - p.x, E.z - p.z) - p.a) * min(1, dt * 5); return; } super.walk(w, dt, P);
  }
  greet() { return 0; }
  /** คนรอบจุดเกิดเหตุ: ใกล้มากหมอบหรือหนี ไกลหน่อยหยุดมุงดู */
  alarm(E, r = 15) { for (const w of this.walkers) { const p = w.p; if (!p.folk || w.gone || p.mood || w.flee > 0) continue; const d = hypot(p.x - E.x, p.z - E.z); if (d > r) continue; if (d < 4.5 || random() < .28) { if (random() < .22 && d < 4.5) { this.folk.feel(p, 'scared', rand(4, 7)); p.mood.next = 'cower'; p.mood.see = E; } else { w.flee = rand(2.6, 5); w.from = { x: E.x, y: -E.z }; w.bx = w.by = 0; } } else if (d < 11 || random() < .4) { this.folk.feel(p, pick(['point', 'talk1', 'talk2']), rand(4, 9)); p.mood.see = E; p.mood.next = 'st.stand'; } } }
  /** ปรบมือเชียร์เมื่อปราบได้ */
  cheer(E, r = 16) { let n = 0; for (const p of this.near(E, r)) { if (p.mood?.clip === 'cower') continue; this.folk.feel(p, random() < .5 ? 'cheer' : 'clap', rand(2.6, 4.2)); p.mood.see = E; n++; } for (const w of this.walkers) if (w.flee > 0) w.flee = 0; return n; }
  *near(E, r) { for (const w of this.walkers) if (w.p.folk && !w.gone && hypot(w.p.x - E.x, w.p.z - E.z) < r) yield w.p; for (const o of [...this.temples, ...this.carts]) for (const v of o.on || []) if (v.p.folk && hypot(v.p.x - E.x, v.p.z - E.z) < r) yield v.p; }
  /** เอาคนออกจากระบบเดิน (กลายเป็นคู่กรณี) */
  take(p) { const w = this.walkers.find(w => w.p === p); if (w) { w.gone = true; this.walkers = this.walkers.filter(q => q !== w); } for (const o of [...this.temples, ...this.carts]) if (o.on) { const i = o.on.findIndex(v => v.p === p); if (i >= 0) o.on.splice(i, 1); } this.folk.remove(p); }
}
