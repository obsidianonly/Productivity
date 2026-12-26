// ชาวบ้าน: รับคำสั่งเดินจากระบบเมืองเดิม แล้วแสดงด้วยตัวละครใหม่ มุงดู หนี หมอบ เชียร์ และกลายเป็นคู่กรณีได้
import { paint } from '../../game/js/vehicles.js';
import { SK } from './where.js';
import * as T from '../../game/lib/three.min.js';
import { Life, face } from '../../game/js/life.js';
import { Actor, wrap } from './anim.js';
import { land } from './land.js';

const { sin, cos, min, max, hypot, atan2, random, abs, floor } = Math, pick = a => a[floor(random() * a.length)], rand = (a, b) => a + random() * (b - a);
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
const SIZE = { songthaew: [2.5, .92], sedan: [2.2, .86], pickup: [2.5, .90], bike: [1.0, .34], tuktuk: [1.45, .66] };       // ครึ่งความยาวและครึ่งความกว้างของรถ
/** สีรถสองแถวของสงขลา (เชียงใหม่ใช้รถแดงตามเดิม) */
export const SONG = SK ? paint(0x1c6f8c) : null;
export class Town extends Life {
  constructor(o) { super(o); this.folk = o.people; this.men = () => []; o.carts.forEach((c, i) => { if (c[3]) this.carts[i].car.x = 1e6; }); }      // c[3] = มีแผงที่ปั้นเองแล้ว ไม่วาดรถเข็น
  spawnCar(P, C) { const n = this.cars.length; super.spawnCar(P, C); const c = this.cars[n]; if (SONG && c?.kind === 'songthaew') c.rgb = SONG; }
  /** รถและคนในรถขึ้นลงตามเนินดิน */
  pose(c) { super.pose(c); if (land.on) c.h = land.at(c.x, c.y); }
  seat(c) { super.seat(c); if (land.on) for (const r of c.folk) { r.p.y += c.h; r.p.g = c.h; } }
  /** รถหนึ่งคัน: หยุดให้คน หยุดก่อนถึงวงสู้ ถอยออกถ้าวงสู้มาถึงตัว และไม่ไหลทับรถคันหน้า */
  drive(c, dt, P) {
    const f = [cos(c.th || 0), sin(c.th || 0)], [hl, hw] = SIZE[c.kind], Z = this.scene, men = this.men(); let best = P, bd = 1e9, room = 99, lead = null, gap = 99;
    for (const o of men) { const dx = o.x - c.x, dy = -o.z - c.y, l = dx * f[0] + dy * f[1], s = abs(dx * f[1] - dy * f[0]); if (l > 0 && l < 22 && s < 2 && l < bd) { bd = l; best = { x: o.x, y: -o.z }; } }
    if (Z) { const dx = Z.x - c.x, dy = Z.y - c.y, d = hypot(dx, dy); if (d < Z.r + hl) { if (dx * f[0] + dy * f[1] > -1) room = d - Z.r - hl; } else if (d < 44) for (let k = 0; k < 24; k += 1.5) { const q = c.path.at(c.s + hl + k); if (hypot(q[0] - Z.x, q[1] - Z.y) < Z.r) { room = k - .5; break; } } }
    for (const o of this.cars) {
      if (o === c || abs(o.x - c.x) > 15 || abs(o.y - c.y) > 15) continue; const dx = o.x - c.x, dy = o.y - c.y, l = dx * f[0] + dy * f[1], s = abs(dx * f[1] - dy * f[0]), [ol, ow] = SIZE[o.kind], same = cos((o.th || 0) - (c.th || 0));
      if (same > .5 && l > 0 && s < hw + ow + .15 && l - hl - ol < gap) { gap = l - hl - ol; lead = o; }
      else if (o.still > 1 && l > -1) for (let k = .4; k < 7; k += 1.1) { const q = c.path.at(c.s + hl + k); if (this.inside(o, q[0], q[1], hw + .15)) { room = min(room, k - 1); break; } }     // รถที่จอดติดอยู่บนทางที่เราจะเลี้ยวไป
    }
    if (lead && gap < 6) { c.go = 0; c.wait = min(c.wait, 3); }
    c.still = abs(c.v) < .3 ? (c.still || 0) + dt : 0; if (c.still > 9 && !c.end) c.end = c.out = true; else if (c.out && c.v > 1) c.end = c.out = false;       // ติดนาน: หายไปเองเมื่อพ้นสายตา
    if (Z && room < -.3 || lead && lead.v < -.2 && gap < 1.8) {
      let free = c.s - (c.path.s[0] || 0) - hl - .3; for (const o of this.cars) { if (o === c) continue; const dx = o.x - c.x, dy = o.y - c.y, l = -(dx * f[0] + dy * f[1]), s = abs(dx * f[1] - dy * f[0]), [ol, ow] = SIZE[o.kind]; if (l > 0 && s < hw + ow && l < hl + ol + 5) free = min(free, l - hl - ol - .5); }
      for (const o of men) { const dx = o.x - c.x, dy = -o.z - c.y, l = -(dx * f[0] + dy * f[1]), s = abs(dx * f[1] - dy * f[0]); if (l > 0 && s < hw + .5 && l < hl + 5) free = min(free, l - hl - .9); }
      const v = free > .1 ? -min(3.2, free * 1.4) : 0; c.v += max(-5 * dt, min(6 * dt, v - c.v)); c.s += c.v * dt; c.wait = 0; this.pose(c); return;
    }
    if (room < 90) { const l = max(.1, room + hl + 1.4); if (l < bd) best = { x: c.x + f[0] * l, y: c.y + f[1] * l }; } super.drive(c, dt, best);
  }
  /** จุด (x,y) บนแผนที่อยู่ในตัวรถ c (เผื่อขอบ r) หรือไม่; hit = มีรถคันใดทับจุดนี้ */
  inside(c, x, y, r) { const dx = x - c.x, dy = y - c.y, f = cos(c.th || 0), g = sin(c.th || 0), [hl, hw] = SIZE[c.kind]; return abs(dx * f + dy * g) < hl + r && abs(dy * f - dx * g) < hw + r; }
  hit(x, y, r = .35) { for (const c of this.cars) if (abs(c.x - x) < 5 && abs(c.y - y) < 5 && this.inside(c, x, y, r)) return true; return false; }
  /** เส้นทางเดินเองที่ลอดตัวรถ: เลื่อนจุดหมายถัดไปให้พ้นรถ */
  ease(G, dt) { if (!G?.L || !this.cars.length) return; const q = G.L.at(G.i + 1); if (this.hit(q[0], q[1])) G.i = min(G.L.len, G.i + 3 * dt); }
  /** เดินอ้อมรถ: คนอยู่ที่ (x,z) จะไปทิศ (dx,dz) อีก len เมตร คืนทิศใหม่ หรือ null ถ้าทางโล่ง; m จำฝั่งที่เลือกไว้ */
  skirt(x, z, dx, dz, len, m, dt) {
    const y = -z, ey = -dz, B = []; for (const c of this.cars) { const u = c.x - x, v = c.y - y; if (abs(u) > 8 || abs(v) > 8) continue; const [hl, hw] = SIZE[c.kind], f = cos(c.th || 0), g = sin(c.th || 0), e = max(abs(u * f + v * g) - hl, abs(v * f - u * g) - hw); if (e < 0) continue; const k = min(.42, max(0, e - .03)); B.push([c.x, c.y, f, g, hl + k, hw + k]); }
    if (!B.length) { m.side = 0; return null; }
    const ray = (px, py, ax, ay, far) => { let t = far; for (const [cx, cy, f, g, L, W] of B) { const u = px - cx, v = py - cy, l = u * f + v * g, s = v * f - u * g, al = ax * f + ay * g, as = ay * f - ax * g; let a = -1e9, b = 1e9; for (const [p, d, h] of [[l, al, L], [s, as, W]]) if (abs(d) < 1e-6) { if (abs(p) >= h) { a = 1e9; break; } } else { const q = (-h - p) / d, w = (h - p) / d; a = max(a, min(q, w)); b = min(b, max(q, w)); } if (a < b && b > 0) t = min(t, max(0, a)); } return t; };
    const far = min(3.4, len); if (ray(x, y, dx, ey, far) > far - .02) { if (m.side && (m.t = (m.t || 0) + dt) > .3) m.side = 0; if (!m.side) return null; } else m.t = 0;
    const turn = (s, a) => { const c = cos(a * s), n = sin(a * s); return [dx * c - ey * n, dx * n + ey * c]; }, find = s => { for (let a = .2; a < 2.9; a += .2) { const q = turn(s, a); if (ray(x, y, q[0], q[1], 1.7) > 1.6) return [a, q]; } return null; };
    if (!m.side) { let bs = 1e9; const tx = x + dx * len, ty = y + ey * len; for (const s of [1, -1]) { const q = find(s); if (!q) continue; let k = .5; for (; k < 9; k += .5) { const px = x + q[1][0] * k, py = y + q[1][1] * k, u = tx - px, v = ty - py, d = hypot(u, v) || 1; if (ray(px, py, u / d, v / d, min(3.4, d)) > min(3.4, d) - .05) break; } const sc = k + q[0]; if (sc < bs) { bs = sc; m.side = s; } } if (!m.side) return null; }
    const q = find(m.side) || find(-m.side); return q && [q[1][0], -q[1][1]];
  }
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
