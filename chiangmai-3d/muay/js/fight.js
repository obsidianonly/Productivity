// กติกาการต่อสู้: ตัวนักสู้ ระยะ จังหวะปะทะ กัน ปัด หลบ เสียหลัก ล้ม ลุก และท่าคู่ (ไม่รู้จักหน้าจอหรือเสียง ส่งเหตุการณ์ออกไปแทน)
import { Actor, wrap } from './anim.js';
import { Body } from './pose.js';
import { dodge } from './toon.js';
import { BASIC, FOE, SKILL, baseOf } from './moves.js';
import { Beats, FIX } from './beat.js';

const { sin, cos, min, max, hypot, atan2, PI, abs, random } = Math, clamp = (v, a, b) => max(a, min(b, v));
/** ตัวการ์ตูนกระโดดเสริมได้กี่เมตรเมื่อเป้าอยู่สูงเกินแขนขา (ท่าอื่น .10) */
const HOP = { jab: .10, cross: .14, hook: .14, upper: .28, elbR: .28, elbL: .28, elbSpin: .34, kneeR: .18, kneeL: .20, teep: .06, kickLow: 0, kickHigh: .38, runPunch: .30, runKick: .22 };
const STEP = { F: [0, 1], B: [0, -1], L: [1, 0], R: [-1, 0] };
const GAIT = [['stroll', .2, 1.02], ['walk', 1.02, 1.24], ['brisk', 1.24, 1.75], ['jog', 1.75, 2.9], ['run', 2.9, 9]];
export const ARMED = { stickO: 1, stickS: 1, knifeT: 1, knifeS: 1 };
let ID = 1;
/** อาวุธธรรมดาที่เห็นเมื่อแม่ไม้ถูกแก้หรือไม่ถึงตัว */
const FAKE = { p: 'cross', k: 'kickMid', n: 'kneeR', e: 'elbR', g: 'hay' };
/** ตัวเอกยืนพักหลังสู้จบ: ใครเดินมาซ้อนต้องเป็นฝ่ายหลบ */
const still = f => f.team === 'hero' && f.mode === 'calm' && f.s !== 'atk' && f.vx * f.vx + f.vz * f.vz < .1;

/** สีหน้าตามสถานะและตามท่า [ร้องออกแรง, เจ็บ, หลับตา, ยิ้ม] */
const MIEN = { atk: [.7, 0, 0, 0], pair: [.7, 0, 0, 0], clinch: [.55, 0, 0, 0], wind: [.45, 0, 0, 0], hurt: [0, .85, 0, 0], stag: [0, .6, 0, 0], held: [0, .7, 0, 0], down: [0, .8, 0, 0], rise: [0, .5, 0, 0], ko: [0, .5, 1, 0] };
const SHOW = { tobmaphab: [.8, 0, 0, 0], cheer: [.3, 0, 0, .9], clap: [0, 0, 0, .8], thank: [0, 0, 0, .8], wai: [0, 0, 0, .7], yield: [0, .6, 0, 0], scared: [0, .7, 0, 0], cower: [0, .7, 0, 0] }, CALM = [0, 0, 0, 0], GLAD = [0, 0, 0, .9];
export class Fighter {
  /** o = { name, team: hero|gang|folk|cop, model, size, tint, x, z, yaw, hp, brk, pow, stance, skilled, giant, weapon, rate } */
  constructor(F, { x, z, yaw = 0, ...o }) {
    Object.assign(this, { F, id: ID++, name: '', team: 'gang', hp: 45, brk: 30, pow: 1, stance: 'brawl', skilled: false, giant: false, weapon: null, rate: 1, tough: 1 }, o); this.hpMax = this.hp; this.brkMax = this.brk;
    this.a = o.actor || new Actor(F.lib, o.model, { x, z, yaw, size: o.size || 1.72, tint: o.tint, stance: 'st.stand' }); this.a.gripTo = .2; this.a.sweat = o.sweat ?? .15;
    this.s = 'free'; this.st = 0; this.mode = 'calm'; this.want = { x: 0, z: 0, face: null }; this.vx = this.vz = 0; this.gc = 'st.stand'; this.gt = 9; this.mv = null; this.fired = 0; this.target = null; this.foe = null; this.sta = this.staMax = 100; this.rest = 0; this.will = 0; this.safe = 0; this.since = 9; this.out = false; this.vis = true; this.buff = 0; this.g0 = F.world.height(x, z); this.a.g = this.a.floor = this.g0; this.onEnd = null; this.lie = 0; this.combo = 0; this.mad = 0; this.glad = 0;
  }
  get x() { return this.a.x; } get z() { return this.a.z; } get yaw() { return this.a.yaw; }
  get alive() { return this.hp > 0 && !this.out; }
  get busy() { return this.s !== 'free' && this.s !== 'block'; }
  /** ล้มอยู่หรือถูกจับอยู่ = ตีซ้ำไม่ได้ */
  get open() { return this.alive && !['down', 'rise', 'pair', 'ko'].includes(this.s) && this.safe <= 0; }
  dist(o) { return hypot(o.x - this.x, o.z - this.z); }
  angle(o) { return wrap(atan2(o.x - this.x, o.z - this.z) - this.yaw); }
  /** เปลี่ยนสถานะ พร้อมสีหน้าของสถานะนั้น */
  set(s, clip) { this.s = s; this.st = 0; this.a.feel(...(s === 'free' && this.glad > 0 ? GLAD : SHOW[clip] || MIEN[s] || CALM)); }
  /** ยิ้มดีใจ t วินาที */
  smile(t) { this.glad = t; if (this.s === 'free') this.a.feel(...GLAD); }
  /** เล่นท่าเดี่ยวแล้วค้างอยู่ในสถานะ s */
  act(clip, s, o = {}) { this.mv = null; this.fired = 0; this.set(s, clip); this.a.aim = null; this.a.twist = 0; this.gc = ''; this.a.play(clip, { blend: .16, rate: this.rate, ...o }); return this; }
  /** กลับท่ายืน: ถ้าเลิกสู้แล้วแต่การ์ดยังยกอยู่ ค่อย ๆ ลดมือลง ไม่ให้แขนตกวูบ */
  settle(blend = .22) { if (blend && this.guarding() && this.rest0() === 'st.stand' && hypot(this.vx, this.vz) < .3) { this.act('relax', 'shift', { blend: max(.2, blend) }); return; } this.set('free'); this.mv = null; this.a.aim = null; this.gc = this.rest0(); this.gt = 9; this.a.play(this.gc, { blend }); this.a.rate = 1; }
  /** ท่าที่เล่นอยู่จบด้วยการ์ดยกไหม */
  guarding() { const a = this.a; return a.clip?.st?.[a.b]?.[1] === 'guard'; }
  rest0() { return this.mode === 'fight' ? 'st.' + (this.stance === 'guard' ? 'guard' : 'brawl') : this.calm || 'st.stand'; }
  arm(on) { const m = on ? 'fight' : 'calm'; if (m === this.mode) return; this.mode = m; const a = this.a; a.gripTo = on ? 1 : .2; a.sway = on ? 1 : 0; if (this.s === 'free' && hypot(this.vx, this.vz) < .3) { if (this.stance === 'guard') { this.act(on ? 'ready' : 'relax', 'shift', { blend: .2 }); } else this.settle(.3); } }

  // ---------------------------------------------------------------- เดินเท้า
  gait(dt) {
    const a = this.a, v = hypot(this.vx, this.vz), fight = this.mode === 'fight'; this.gt += dt; let c, rate = 1, tw = 0;
    if (v < .14) { c = this.rest0(); if (c === 'st.stand' && this.guarding()) { this.settle(.25); return; } }
    else if (fight && v < (this.beast ? 1.8 : 2.7)) {
      const f = sin(a.yaw) * this.vx + cos(a.yaw) * this.vz, l = cos(a.yaw) * this.vx - sin(a.yaw) * this.vz, th = atan2(l, f); let k = 'F', best = 9; for (const n in STEP) { const d = abs(wrap(th - atan2(STEP[n][0], STEP[n][1]))) - (this.gc.endsWith('step' + n) ? .25 : 0); if (d < best) { best = d; k = n; } }
      c = (this.stance === 'guard' ? 'step' : 'estep') + k; tw = clamp(wrap(th - atan2(STEP[k][0], STEP[k][1])), -.8, .8); const q = a.lib.get(c); rate = v / (hypot(q.end[0][0], q.end[0][1]) / q.T) / a.pace;
    } else { const s = a.fit ? (a.sc + a.pace) / 2 : a.sc; let i = GAIT.findIndex(g => v < g[2] * 1.02 * s); if (i < 0) i = 4; const j = GAIT.findIndex(g => g[0] === this.gc); if (j >= 0 && v > (GAIT[j][1] - .12) * s && v < (GAIT[j][2] + .12) * s) i = j; c = GAIT[i][0]; rate = v / a.lib.get(c).v / a.pace; }
    if (c !== this.gc && (this.gt > .12 || v < .14)) { const o = a.lib.get(c), ph = a.clip.loop && a.clip.n > 1 ? (a.t / a.clip.T) % 1 : 0; a.play(o, { at: o.n > 1 ? ph * o.T : 0, blend: v < .14 ? .26 : .2 }); this.gc = c; this.gt = 0; }
    a.rate = clamp(rate, .5, a.fit ? 2.3 : 1.9); a.twist = tw; a.slack = v > .14 ? .10 : .16;
  }
  move(dt) {
    const w = this.want, a = this.a, F = this.F, k = min(1, dt * (hypot(w.x, w.z) > hypot(this.vx, this.vz) ? 7 : 10)); this.vx += (w.x - this.vx) * k; this.vz += (w.z - this.vz) * k; const v = hypot(this.vx, this.vz); if (v < .05 && !w.x && !w.z) this.vx = this.vz = 0;
    let face = w.face; if (face == null && v > .25) face = atan2(this.vx, this.vz); if (face != null) { const d = wrap(face - a.yaw); a.yaw = wrap(a.yaw + clamp(d * min(1, dt * (this.mode === 'fight' ? 11 : 9)), -dt * 9, dt * 9)); const ls = this.mode === 'calm' && v > 2 ? clamp(d, -1, 1) * -.05 * v / 3 : 0; a.lean[1] += (ls - a.lean[1]) * min(1, dt * 6); }
    if (v > .01) { const [x, z] = this.beast && this.vault(dt, v) ? [a.x + this.vx * dt, a.z + this.vz * dt] : F.world.move(a.x, a.z, this.vx * dt, this.vz * dt, .28 * a.sc); const real = hypot(x - a.x, z - a.z) / max(dt, 1e-3); if (real < v * .55) { const q = max(.25, real / v); this.vx *= q; this.vz *= q; this.stuck = (this.stuck || 0) + dt; } else this.stuck = 0; a.put(x, z); } this.gait(dt);
  }

  /** ลิงกระโดดข้ามราวบันได ม้านั่ง หรือพุ่มไม้ที่ขวาง (ไม่ข้ามเข้าตัวตึก) คืน true = กำลังลอยข้าม */
  vault(dt, v) {
    const a = this.a, W = this.F.world; if (this.wild) return true; if (this.over > 0) { this.over -= dt; if (this.over > 0 || W.blocked(a.x, a.z, .16)) return true; } if (!(this.stuck > .10) || v < .3 || !W.reach) return false; const w = this.want, m = hypot(w.x, w.z); if (m < .3) return false;
    for (const d of [1.1, 1.6, 2.2]) { const x = a.x + w.x / m * d, z = a.z + w.z / m * d; if (!W.reach(x, z) || W.blocked(x, z, .24) || abs(W.height(x, z) - a.g) > 1.5) continue; const T = clamp(d / max(m, 2.4), .34, .75); this.vx = w.x / m * d / T; this.vz = w.z / m * d / T; this.over = T; this.stuck = 0; a.hop = { t: a.t + T / 2 * a.rate, h: .45 + .15 * d }; return true; } this.stuck = -.4; return false;
  }

  // ---------------------------------------------------------------- ออกอาวุธ
  /** เริ่มออกอาวุธใส่เป้า T; lunge = ระยะที่ยอมพุ่งเข้าหาเพิ่ม */
  attack(clip, T, { lunge = .35, data, rate = 1, late = 0, lead = 0 } = {}) {
    const F = this.F, a = this.a, c = a.lib.get(clip), R = F.reach(clip, a), m = data || (this.team === 'hero' ? BASIC[clip] : FOE[clip]) || FOE.hay; this.act(clip, 'atk', { blend: this.team === 'hero' ? .11 : .16, rate: this.rate * rate, at: late }); this.mv = { ...m, clip, c, T: T || null, hits: 0 }; this.target = T || null;
    if (T) { const lt = lead * R.t, lx = (T.vx || 0) * lt, lz = (T.vz || 0) * lt, yaw = atan2(T.x + lx - a.x, T.z + lz - a.z), d = hypot(T.x + lx - a.x, T.z + lz - a.z), q0 = F.spotOn(T, R.ev, this), pt = q0 && [q0[0] + lx, q0[1], q0[2] + lz], dx = sin(yaw), dz = cos(yaw), far = pt ? (pt[0] - a.x) * dx + (pt[2] - a.z) * dz : d - .12, q = a.fit ? F.stretch(a, R, pt ? pt[1] - a.g : 1.4, clip, late) : null, near = q ? q.z : R.z * a.sc, w = clamp(far - near, -.30 - max(0, (c.end?.[0]?.[1] || 0) - .3) * .8, q ? lunge + .25 : lunge), t = max(.08, min(.13 + abs(w) * .22, (R.t - late) * .92)); a.slide(dx * w, dz * w, wrap(yaw - a.yaw), t); if (q?.h) a.hop = { t: R.t, h: q.h }; if (d < near + .7 + lunge) this.sight(R.ev, T, q); a.look = null; this.lookAt(T); }
    return this;
  }
  /** เล็งอาวุธชิ้นถัดไปเข้าจุดบนตัวเป้า */
  sight(ev, T, q) {
    if (!ev || ev.b === '' || ARMED[this.mv?.clip]) return; const F = this.F, a = this.a; if (a.fit) { const top = q ? q.y : 9; a.aim = { t: ev.t, p: ev.b, in: .17, out: .13, max: /^(fist|palm)/.test(ev.b) ? .34 : .28, to: () => { const p = T.out || !T.a ? null : F.spotOn(T, ev, this); if (p) p[1] = min(p[1], a.g + top); return p; } }; return; } const low = T.beast && !this.beast; this.a.aim = { t: ev.t, p: ev.b, in: low ? .15 : 0, max: /^(fist|palm)/.test(ev.b) ? (low ? .44 : .19) : low ? .40 : .13, to: () => (T.out || !T.a ? null : F.spotOn(T, ev, this)) };
  }
  lookAt(T) { const a = this.a; if (!T) { a.look = null; return; } a.look = a.look || { x: 0, y: 0, z: 0 }; this.eye = T; }
  tick(dt) {
    const a = this.a, F = this.F, W = F.world; if (this.team === 'hero') a.bow = this.stoop(); this.st += dt; this.since += dt; this.safe = max(0, this.safe - dt); this.buff = max(0, this.buff - dt); if (this.glad > 0 && (this.glad -= dt) <= 0 && this.s === 'free') a.feel(); this.rest += dt; if (this.rest > .55 && this.sta < this.staMax) this.sta = min(this.staMax, this.sta + dt * (this.s === 'block' ? 9 : 24) * (this.regen || 1)); if (this.since > 2.6 && this.brk < this.brkMax && this.s !== 'stag') this.brk = min(this.brkMax, this.brk + dt * this.brkMax * .22); a.breath += ((this.mode === 'fight' ? .55 : .25) + (1 - this.sta / this.staMax) * .8 - a.breath) * min(1, dt * 1.5);
    if (this.eye && a.look) { const E = this.eye; if (E.out) { a.look = null; this.eye = null; } else { const p = E.a ? E.a.body.p : null; a.look.x = E.x; a.look.z = E.z; a.look.y = p ? p[16] + (E.a.fit ? .28 : .06) : a.g + 1.5; a.look.k = this.s === 'atk' ? .55 : .75; } }
    if (this.s === 'free') this.move(dt);
    const w = a.step(dt);
    if (w && this.s !== 'pair') { const [x, z] = W.move(a.x, a.z, w[0] - a.x, w[1] - a.z, .26 * a.sc); a.put(x, z, w[2], w); }
    if (this.s === 'pair') return;                                                 // ท่าคู่: Fight เป็นคนจัดการ
    if (this.s === 'wind') { F.brew(this, dt); return; }
    if (this.mv) { const E = this.mv.c.ev; while (this.fired < E.length && a.t >= E[this.fired].t) { const e = E[this.fired++]; F.strike(this, e); if (this.mv && E[this.fired]) this.sight(E[this.fired], this.mv.T || this); if (!this.mv) break; } }
    if (this.s === 'atk' && this.mv && a.t >= (this.mv.out ?? a.clip.T * .86) && !this.hold) { this.settle(.24); return; }
    if (this.s === 'block') { if (a.done || a.clip.name === 'st.block') { if (a.clip.name !== 'st.block') a.play('st.block', { blend: .15 }); } }
    else if (this.s === 'stag') { if (a.done && a.clip.name === 'stagger') a.play('dizzy', { blend: .2 }); if (this.st > (this.dizzy || 3)) { this.brk = this.brkMax; this.settle(.35); F.emit('recover', this); } }
    else if (this.s === 'down') { if (this.st > this.lie && a.done !== false) this.rise(); }
    else if (this.s === 'show' && a.clip.loop && this.onEnd && this.st > 3.4) { const f = this.onEnd; this.onEnd = null; f(this); }     // ท่าวน เช่น ยืนคุย: จบเองตามเวลา
    else if (a.done && this.s !== 'free' && this.s !== 'ko' && this.s !== 'clinch' && this.s !== 'held') { const f = this.onEnd; this.onEnd = null; if (f) f(this); else this.settle(.2); }
  }
  /** คู่ต่อสู้ตัวเตี้ย (ลิง): ย่อและก้มลงหา 0-1 */
  stoop() { const T = this.s === 'atk' ? this.mv?.T : this.s === 'free' || this.s === 'block' ? this.eye : null; return !T?.beast || T.out || !T.a || this.mode !== 'fight' || this.dist(T) > 3.4 ? 0 : clamp((1.62 * this.a.sc - T.a.size * .86) / .62, 0, 1) * (this.s === 'atk' ? 1 : .42); }
  /** ลุกจากพื้น (ถอยออกจากตัวเอกถ้าล้มอยู่ชิดกัน) */
  rise() { const p = this.a.clip.st[this.a.b]?.[1] || 'supine', c = p === 'prone' || this.a.clip.name === 'st.prone' ? 'upFront' : 'upBack'; this.act(c, 'rise', { blend: .3, rate: this.team === 'hero' ? 1.35 : 1.1 }); const h = this.F.hero; if (h && h !== this) { const [x, z] = this.a.spot(this.a.clip.T), dx = x - h.x, dz = z - h.z, d = hypot(dx, dz), far = .85 - d; if (far > 0) this.a.slide(d > .05 ? dx / d * far : sin(h.yaw) * far, d > .05 ? dz / d * far : cos(h.yaw) * far, 0, this.a.clip.T / this.a.rate * .8); } this.safe = 1.0; this.onEnd = f => { f.brk = f.brkMax; if (f.onUp) f.onUp(f); else f.settle(.2); }; }
}

/** สนามต่อสู้: ตัวละครทุกตัวที่ต่อยได้ เวลา และผลปะทะ */
export class Fight {
  constructor({ lib, world }) { Object.assign(this, { lib, world }); this.list = []; this.scale = 1; this.slowT = 0; this.slowK = 1; this.hero = null; this.pairs = []; this.fns = []; this.R = new Map(); this.time = 0; this.hard = 1; this.peace = null; this.later = []; this.beat = new Beats(this); }
  on(f) { this.fns.push(f); } emit(k, ...a) { for (const f of this.fns) f(k, ...a); }
  add(o) { const f = new Fighter(this, o); this.list.push(f); if (o.team === 'hero') this.hero = f; return f; }
  remove(f) { f.out = true; const i = this.list.indexOf(f); if (i >= 0) this.list.splice(i, 1); for (const p of this.pairs) if (p.A === f || p.V === f) { p.over = p.freed = true; const o = p.A === f ? p.V : p.A; if (!o.out && o.s === 'pair' && o.a.clip === p.c) { if (o.hp <= 0) { o.set('ko'); o.a.done = true; } else o.settle(.3); } } this.pairs = this.pairs.filter(p => p.A !== f && p.V !== f); }
  /** ช้าลงเหลือ k เท่า นาน t วินาทีจริง */
  slow(k, t) { if (t > this.slowT || k < this.slowK) { this.slowK = k; this.slowT = t; } }
  /** ระยะเอื้อมของอาวุธ: จุดปะทะอยู่ห่างจากจุดเริ่มเท่าไร (คนสูง 1.72) */
  reach(n, a) {
    if (a?.fit) return a.fit.reach(this.lib.get(n)); if (a?.reach) return a.reach(n); let r = this.R.get(n); if (r) return r; const c = this.lib.get(n), ev = c.main || { t: c.T * .4, b: 'fistR', h: 'head' }, b = this.probe || (this.probe = new Body((this.hero && !this.hero.a.fit ? this.hero : this.list.find(f => !f.a.fit && !f.beast) || this.list[0]).model.rig)), k = 1.72 / b.rig.height; b.k = k; const root = [0, 0, 0]; c.sample(ev.t, 0, b.q, root); b.root = root; b.fk(); const p = this.lib.pts[ev.b] || this.lib.pts.fistR, q = b.at(p[0], p[1] / k, p[2] / k, p[3] / k); r = { z: q[2] + (ARMED[n] ? (n[0] === 's' ? .52 : .16) : 0), y: q[1], x: q[0], t: ev.t, ev }; this.R.set(n, r); return r;
  }
  /** ตัวการ์ตูนแขนขาสั้น: เป้าสูง y เมตรจากพื้น ต้องกระโดดเท่าไร (h) ตีได้สูงแค่ไหน (y) และจุดปะทะอยู่หน้าตัวเท่าไร (z) */
  stretch(a, R, y, n, late = 0) { const k = a.body.k, lift = .20, cap = min(HOP[n] ?? .10, 4.4 * max(0, R.t - late) ** 2), h = clamp(y - R.y * k - lift, 0, cap), Y = min(y, R.y * k + h + lift + .03), dy = Y - h - R.s[1] * k; return { h: h > .03 ? h : 0, y: Y, z: R.a + R.s[2] * k + Math.sqrt(max(.02, (R.L * k) ** 2 - dy * dy - (R.s[0] * k * .7) ** 2)) }; }
  /** จุดบนตัว T ที่อาวุธ e ควรไปถึง */
  spotOn(T, e, A) {
    const s = e.side || 0; let n = 'solar'; if (e.h === 'head') n = e.swing ? (s > 0 ? 'jawR' : 'jawL') : 'face'; else if (e.h === 'chin') n = 'chin'; else if (e.h === 'leg') n = 'thiOL'; else if (e.h === 'body') n = e.k === 'kick' && e.swing ? (s > 0 ? 'ribR' : 'ribL') : e.k === 'push' ? 'solar' : e.k === 'knee' && e.swing ? (s > 0 ? 'flankR' : 'flankL') : 'solar'; else if (e.v) n = e.v;
    if (T.s === 'free' && T.mode === 'calm' && A && abs(T.angle(A)) > 1.7) n = e.h === 'head' || e.h === 'chin' ? 'nape' : e.h === 'leg' ? 'thiBL' : 'backU'; if (T.a.fit && A?.a && !A.a.fit && /^(face|chin|jaw|tem|nape)/.test(n)) return T.a.cheek(A.x, A.z, A.a.g + (A.mv ? this.reach(A.mv.clip, A.a).y : 1.45) * A.a.sc, e.swing ? -s : 0); return T.a.pt(n);
  }
  hostile(A, B) { if (A === B || !B.alive) return false; if (A.team === B.team) return false; if (A.team === 'hero') return true; if (B.team === 'hero') return A.team === 'gang' || A.team === 'cop' || A.mad > 0; return A.team === 'gang' && B.team === 'folk' && A.foe === B; }

  // ---------------------------------------------------------------- จังหวะปะทะ
  strike(A, e) {
    const m = A.mv, a = A.a; if (!m) return; if (e.k === 'slap') { this.emit('slap', A, e); return; } if (e.k === 'parry' || e.k === 'block') return; const P = a.pt(e.b) || [a.x, a.g + 1.2, a.z], fx = sin(a.yaw), fz = cos(a.yaw), bx = sin(a.base[2]), bz = cos(a.base[2]), arm = ARMED[m.clip] ? (m.clip[0] === 's' ? .55 : .14) : 0, px = P[0] + fx * arm, pz = P[2] + fz * arm, wide = e.swing && (e.k === 'kick' || e.k === 'stick'); let n = 0;
    const L = this.list.filter(V => V.open && this.hostile(A, V) && (V === m.T || this.also(A, V))).map(V => [hypot(V.x - px, V.z - pz) / (V.beast ? .95 : V.a.sc), V]).filter(([d, V]) => d < (V === m.T ? .50 : .42) + (wide ? .10 : 0) && (V.x - a.x) * bx + (V.z - a.z) * bz > -.05).sort((p, q) => (q[1] === m.T) - (p[1] === m.T) || p[0] - q[0]);
    for (const [, V] of L) { if (n && !wide) break; n++; this.meet(A, V, e, m, P); } if (!n) { const T = m.T; if (T && T.s === 'dodge' && T.dodging && hypot(T.x - px, T.z - pz) < 1.35) this.evade(A, T, e, m); else this.emit('whiff', A, e, P); }
  }
  also(A, V) { return A.team === 'hero' ? V.team === 'gang' || V.team === 'cop' : true; }
  kindOf(e) { return e.k === 'kick' || e.k === 'knee' || (e.k === 'push' && /^(sol|ank)/.test(e.b)) ? 'k' : 'p'; }
  evade(A, V, e, m) { if (V.team !== 'hero') { this.emit('miss', A, V); return; } const fine = V.st < .30; V.dodging = false; this.emit('dodged', V, A, e, fine); if (A.alive && !A.nogap) this.window(this.kindOf(e) === 'k' ? 'dodgeK' : 'dodgeP', A, e, fine); }
  meet(A, V, e, m, P) {
    if (V.s === 'dodge' && V.dodging) { this.evade(A, V, e, m); return; }
    const front = abs(V.angle(A)) < 1.75, kick = this.kindOf(e) === 'k', grab = e.k === 'grab', back = !front;
    if (A.team === 'hero' && front && this.reply(V, A, e)) return;
    if (V.s === 'block' && front && !grab) {
      const quick = V.team === 'hero' ? V.st <= V.wit : random() < (V.parry || 0);
      if (quick && V.team === 'hero') { V.a.play(kick ? 'catch' : 'parry', { blend: .06, at: kick ? .10 : .07 }); V.will = min(100, V.will + 12 * (V.wgain || 1)); A.a.hold = .05; this.emit('parry', V, A, e, P); if (!A.nogap) this.window(kick ? 'catchK' : 'parryP', A, e, true); return; }
      if (quick) { V.a.play(kick ? 'checkL' : 'parry', { blend: .07, at: .06 }); V.onEnd = null; V.riposte = 1; this.emit('parry', V, A, e, P); if (A.team === 'hero' && A.mv) { A.a.hold = .08; } return; }
      const d = m.dmg * A.pow * .16, c = m.dmg * 1.1; V.rest = 0; V.sta -= c; V.since = 0; if (V.sta <= 0) { V.sta = 0; V.brk = 0; this.emit('guardbreak', V, A, P); this.stagger(V, A); return; }
      V.hp = max(1, V.hp - d); V.a.play(kick && e.h === 'leg' ? 'checkL' : 'blockHit', { blend: .05 }); const q = hypot(V.x - A.x, V.z - A.z) || 1; V.a.hit((V.x - A.x) / q, (V.z - A.z) / q, .35); A.a.hold = .04; V.a.hold = .02; this.emit('block', V, A, e, P); return;
    }
    if (grab) { this.seize(A, V, m); return; }
    const crit = A.team === 'hero' ? (A.counter > 0 ? 1.6 : 1) * (random() < (A.crit || 0) ? 1.5 : 1) * (back ? 1.25 : 1) : 1, tired = A.team === 'hero' && A.tired ? .7 : 1; this.hurt(V, A, e, { dmg: m.dmg * A.pow * (A.mul?.(m) || 1) * crit * tired * (A.buff > 0 ? 1.35 : 1) * (.94 + random() * .12), brk: m.brk * (A.bpow || 1) * tired, crit: crit > 1.4, P, back });
  }
  /** โดนเต็ม ๆ */
  hurt(V, A, e, { dmg, brk, crit, P, back, pair, fall }) {
    dmg *= V.tough; const a = V.a, dx = V.x - A.x, dz = V.z - A.z, q = hypot(dx, dz) || 1, ux = dx / q, uz = dz / q, big = e.heavy || dmg > 13 || crit, pow = clamp(dmg / 16, .3, 1.3); V.hp -= dmg; V.brk -= brk; V.since = 0; V.rest = min(V.rest, .2); if (V.team === 'hero') V.will = max(0, V.will - 2); a.hurt = clamp(1 - V.hp / V.hpMax, 0, 1) * .8; a.sweat = min(1, a.sweat + .04); a.flash = .16;
    const left = e.side ? e.side < 0 : random() < .5, tw = e.swing ? (left ? -1 : 1) : 0; a.hit(ux, uz, pow * (e.h === 'body' ? .7 : 1), e.up ? .8 : 0, tw * pow * 1.4); if (A.mv) A.mv.hits++; A.a.hold = max(A.a.hold, big ? .075 : .045); a.hold = max(a.hold, big ? .065 : .04);
    if (A.team === 'hero') { A.combo++; A.lastHit = this.time; A.will = min(100, A.will + (big ? 5 : 3.2) * (A.wgain || 1)); } this.emit('hit', V, A, e, { P, dmg, big, crit, pow, x: ux, z: uz });
    if (pair) a.feel(0, .9); if (V.hp <= 0) { this.fell(V, A, e, pair); return; } if (pair) return;
    if (V.brk <= 0 && (e.heavy || e.push || e.up && big)) { this.knock(V, A, e); return; } if (V.s === 'stag') return; if (V.brk <= 0) { this.stagger(V, A); return; }
    if (V.s === 'wind' || V.giant && V.s === 'atk' && !big) return; if (V.s === 'clinch' || V.s === 'held') return;
    if (V.boss || V.poise) { V.fl = this.time - (V.flT ?? -9) < 1.2 ? (V.fl || 0) + 1 : 1; V.flT = this.time; if (!big && V.s === 'atk' && random() < .5) return; if (V.fl > (V.hp < V.hpMax * .4 ? 2 : 3)) { V.fl = 0; V.act(random() < .6 ? 'dodgeB' : random() < .5 ? 'dodgeL' : 'dodgeR', 'dodge', { blend: .08 }); V.dodging = true; V.onEnd = f => { f.dodging = false; f.settle(.15); if (f.ai) f.ai.eager = true; }; return; } }
    const c = e.push ? 'pushed' : e.h === 'body' ? 'hitBody' : e.h === 'leg' ? 'hitLeg' : e.up ? 'hitUp' : left ? 'hitL' : 'hitR'; V.act(V.giant && c === 'pushed' ? 'hitBody' : c, 'hurt', { blend: .06, rate: V.team === 'hero' ? 1.25 : 1 }); a.gripTo = 1; const yaw = atan2(-ux, -uz), d = wrap(yaw - a.yaw); if (abs(d) > .1) a.slide(0, 0, abs(d) > 2.2 ? d * .5 : d, .16); V.onEnd = f => { a.gripTo = f.mode === 'fight' ? 1 : .2; f.settle(.2); };
  }
  stagger(V, A) { V.act('stagger', 'stag', { blend: .08, rate: 1 }); V.brk = 0; V.dizzy = V.team === 'hero' ? 1.5 : (V.boss ? 3.1 : 3.4); const d = A ? wrap(atan2(A.x - V.x, A.z - V.z) - V.yaw) : 0; if (abs(d) > .1) V.a.slide(0, 0, d, .2); this.emit('stagger', V, A); }
  /** ล้มแต่ยังไม่แพ้ */
  /** โดนตอนกำลังวิ่งหนี: เสียหลักล้มไปข้างหน้าตามแรงวิ่ง */
  trip(V, A, vx, vz) { V.act('koFold', 'down', { blend: .1 }); V.a.slide(vx * .3, vz * .3, 0, .45); V.lie = V.a.lib.get('koFold').T + .5; V.brk = V.brkMax; this.emit('knock', V, A); }
  knock(V, A, e) { const c = e.push || e.up || !e.swing ? 'koBack' : e.h === 'body' ? 'koFold' : 'koSpin', d = wrap(atan2(A.x - V.x, A.z - V.z) - V.yaw); V.act(c, 'down', { blend: .08 }); if (abs(d) > .1) V.a.slide(0, 0, d, .16); V.lie = V.a.lib.get(c).T + (V.team === 'hero' ? .15 : (V.beast ? .1 : .6) + random() * .8); V.brk = V.brkMax; this.emit('knock', V, A); }
  /** หมดแรง */
  fell(V, A, e, pair) {
    V.hp = 0; if (V.s === 'pair') { V.koLater = true; this.emit('ko', V, A); return; } const c = e.push ? 'koBack' : e.h === 'body' ? 'koFold' : e.up ? 'koBack' : e.swing ? 'koSpin' : 'koBack', d = wrap(atan2(A.x - V.x, A.z - V.z) - V.yaw); V.act(c, 'ko', { blend: .08 }); if (abs(d) > .1) V.a.slide(0, 0, d, .16); this.emit('ko', V, A);
  }
  /** ตัวใหญ่จับเหวี่ยง */
  seize(A, V, m) { if (A.team === 'cop') { this.emit('caught', V, A); return; } this.emit('grabbed', V, A); this.pair('khunyak', A, V, { dmg: m.dmg * A.pow * 1.6, foe: true }); }

  // ---------------------------------------------------------------- แม่ไม้ของคู่ต่อสู้ และการแก้ไม้
  /** ระยะที่คู่ต่อสู้ยืนตอนเริ่มท่าคู่ */
  gapOf(id, A, V) { const c = this.lib.get(id); return hypot(c.at[1][0], c.at[1][1]) * (A.a.sc + V.a.sc) / 2; }
  /** ง้างให้เห็นก่อน t วินาที แล้วจึงออกแม่ไม้ id ใส่ V */
  wind(f, V, id, t) { const w = this.beat.weapon(this.lib.get(id)); f.act(FIX[w].wind, 'wind', { blend: .20 }); f.cast = { id, V, w, t, T: t }; f.vx = f.vz = 0; f.a.gripTo = w === 'n' || w === 'g' ? .1 : 1; this.emit('wind', f, V, id, w, t); }
  /** ระหว่างง้าง: หันตามเป้า ครบเวลาแล้วปล่อยท่า */
  brew(f, dt) {
    const q = f.cast; if (!q) { f.settle(.2); return; } const { V, id, w } = q, d = f.dist(V), y = wrap(atan2(V.x - f.x, V.z - f.z) - f.yaw); if (abs(y) > .2 && !f.a.warp) f.a.slide(0, 0, y, .18); if ((q.t -= dt) > 0) return; f.cast = null; f.a.gripTo = 1;
    const raw = FAKE[w], m = this.lib.get(raw).main.t, D = this.gapOf(id, f, V); if (!V.open || this.peace || V.s === 'clinch') { f.settle(.3); return; }
    if (V.s === 'dodge' && V.dodging && d < D + 1.4) { f.act(raw, 'hurt', { blend: .12, at: max(0, m - .12) }); this.evade(f, V, this.lib.get(raw).main, {}); return; }
    if (d > D + 1.05) { f.attack(raw, V, { lunge: .5 }); return; }                 // ถอยพ้นระยะท่าใหญ่: เหลือแค่อาวุธธรรมดา
    this.pair(id, f, V, { dmg: SKILL[baseOf(id)].dmg * .48 * f.pow, foe: true });
  }
  /** หัวหน้าแก๊งรับหมัดหรือเตะของเราแล้วสวนด้วยแม่ไม้ */
  reply(V, A, e) {
    const B = V.ai?.back, k = e.k === 'punch' ? 'p' : e.k === 'kick' ? 'k' : ''; if (!B || !k || V.s !== 'free' && V.s !== 'block' || V.ai.wait > 0 || this.pairs.length || this.gap || random() > (V.ai.odds || 0)) return false; const L = (B[k] || []).filter(id => this.gapOf(id, V, A) + 1 > V.dist(A)); if (!L.length) return false;
    const id = L[random() * L.length | 0]; V.ai.wait = V.ai.rest; this.pair(id, V, A, { dmg: SKILL[baseOf(id)].dmg * .48 * V.pow, foe: true, at: k === 'p' ? .13 : .22 }); return true;
  }
  /** หยุดท่าคู่กลางคัน ทั้งสองคนยืนอยู่ตรงที่เป็น */
  snap(p) { p.over = p.freed = true; this.pairs = this.pairs.filter(q => q !== p); for (const f of [p.A, p.V]) { f.a.yaw = wrap(f.a.yaw); f.a.hold = 0; f.koLater = false; } }
  /** ตัวเอกแก้ไม้ทัน: g = 1 หลบพ้นเฉย ๆ 2 แก้ได้ 3 แก้ได้พอดีจังหวะ */
  answer(p, q, g) {
    const { A, V: H } = p, w = q.w, raw = FAKE[w], f0 = this.lib.get(raw).main, turn = (f, o) => { const d = wrap(atan2(o.x - f.x, o.z - f.z) - f.yaw); if (abs(d) > .05) f.a.slide(0, 0, d, .14); }; this.snap(p); A.safe = 0; H.safe = .2; A.a.gripTo = H.a.gripTo = 1; H.will = min(100, H.will + (g === 3 ? 16 : g === 2 ? 9 : 2) * (H.wgain || 1));
    A.act(raw, 'hurt', { blend: .14, at: max(0, f0.t - (w === 'p' || w === 'k' || g === 1 ? .14 : .26)) }); turn(A, H); this.emit('answer', H, A, w, g, p);
    if (g === 1 || w === 'p') { H.act(g === 1 ? 'dodgeB' : 'slip', 'dodge', { blend: .07, at: .05 }); turn(H, A); H.lookAt(A); if (g > 1) { this.emit('dodged', H, A, f0, g === 3); if (!A.nogap) this.window('dodgeP', A, f0, g === 3); } return; }
    if (w === 'k') { H.act('st.block', 'block', { blend: .1 }); H.a.play('catch', { blend: .08, at: .10 }); turn(H, A); H.lookAt(A); this.emit('parry', H, A, f0, H.a.pt('fistR') || [H.x, H.a.g + 1.1, H.z]); if (!A.nogap) this.window('catchK', A, f0, g === 3); return; }
    const c = { n: 'teep', e: 'cross', g: 'kneeR' }[w], R = this.lib.get(c).main; H.attack(c, A, { lunge: .6, late: max(0, R.t - .16) }); H.mv.c = { ...H.mv.c, ev: [] }; H.mv.cut = R.t + .12;
    this.later.push({ t: .16, f: () => { if (!A.alive || A.out || H.s !== 'atk') return; const P = H.a.pt(R.b) || [A.x, A.a.g + 1.2, A.z]; A.fl = 0; this.hurt(A, H, { ...R, heavy: true, push: w === 'n' }, { dmg: (g === 3 ? 15 : 10) * H.pow * (H.mul?.(BASIC[c]) || 1), brk: 0, P, crit: g === 3 }); if (!A.alive || A.nogap) return; if (g === 3) this.stagger(A, H); else A.brk = max(1, A.brk - A.brkMax * .5); } });
  }

  // ---------------------------------------------------------------- จังหวะเปิด (เฉพาะตัวเอก)
  window(kind, V, e, fine) { const H = this.hero; if (!H || !V.alive) return; const T = (fine ? 1.35 : 1.0) + (H.wide || 0); this.gap = { kind, V, t: T, T, keys: [], fine }; H.counter = fine ? 1.6 : 1; H.target = V; H.will = min(100, H.will + (fine ? 9 : 4) * (H.wgain || 1)); this.slow(fine ? .16 : .26, T); V.a.look = null; this.emit('window', this.gap); }
  shut(ok) { if (!this.gap) return; const g = this.gap; this.gap = null; this.slowT = 0; this.emit('shut', g, ok); }

  // ---------------------------------------------------------------- ท่าคู่
  /** เริ่มท่าคู่: A ทำใส่ V ทั้งสองคนใช้จุดอ้างอิงเดียวกัน */
  pair(id, A, V, { dmg = 30, mul = 1, foe = false, stop = 0, keys = null, at = 0 } = {}) {
    const c = this.lib.get(id), D = hypot(c.at[1][0], c.at[1][1]) * (A.a.sc + V.a.sc) / 2, d = A.dist(V), yaw = d > .05 ? atan2(V.x - A.x, V.z - A.z) : A.yaw, o = A.a.fit ? A.a.fit.get(c, 0).d0 * A.a.body.k : 0, gap = clamp(d - D - o, -.7, 1.1), sx = sin(yaw), sz = cos(yaw), base = [A.x + sx * (gap * .5 + o), A.z + sz * (gap * .5 + o), yaw], bv = [base[0] + sx * (D - hypot(c.at[1][0], c.at[1][1])), base[1] + sz * (D - hypot(c.at[1][0], c.at[1][1])), yaw];
    for (const f of [A, V]) { f.mv = null; f.a.aim = null; f.a.twist = 0; f.set('pair'); f.gc = ''; f.vx = f.vz = 0; f.a.look = null; f.a.gripTo = f === A && !foe ? 1 : .8; f.a.rate = 1; } A.safe = c.T + .3; V.koLater = false; V.a.feel(0, .5); const bl = d > D + .5 ? .26 : .18;
    A.a.play(c, { b: 0, base, blend: bl, at }); V.a.play(c, { b: 1, base: bv, blend: bl, at }); for (const f of [A, V]) { f.a.gripR = undefined; f.a.yaw = f.a.spot(0)[2]; } if (A.a.fit || V.a.fit) this.mesh(A, V, c); const heavy = c.ev.filter(e => !['parry', 'block', 'grab', 'step'].includes(e.k)); const p = { id, A, V, c, dmg, mul, i: c.ev.filter(e => e.t < at).length, foe, stop, keys, share: 1 / (heavy.length + 1.2), n: heavy.length }; this.pairs.push(p); this.emit('pair', p); return p;
  }
  /** ท่าคู่ที่มีตัวการ์ตูน: เล็งอาวุธเข้าจุดปะทะจริงของคู่นี้ และกระโดดเพิ่มถ้าคู่ต่อสู้ตัวสูงกว่าที่ปั้นท่าไว้ */
  mesh(A, V, c) {
    const a = A.a, v = V.a, S = [], t = a.fit?.get(c, 0).y; c.ev.forEach((e, i) => { if (!e.b || !e.v || e.k === 'grab' && a.fit || !this.lib.pts[e.v] || !this.lib.pts[e.b]) return; S.push({ t: e.t, p: e.b, in: .14, out: .11, max: a.fit ? .20 : .30, to: () => { if (a.fit) return v.pt(e.v); const T = /^(face|chin|jaw|tem|crown|nape|neck)/.test(e.v) ? v.cheek(a.x, a.z, a.body.p[25] * .4 + (a.g + 1.42 * a.sc) * .6, 0) : v.pt(e.v), W = a.pt(e.b); return hypot(T[0] - W[0], T[1] - W[1], T[2] - W[2]) > .16 ? v.skin(W) : T; } }); if (t && t[i] && e === c.main) { const x = t[i] * (v.sc / 1.012 - 1) - .12; if (x > .03) a.hop = { t: e.t, h: min(.32, x) }; } }); a.aims = S;
  }
  runPair(p, dt) {
    const { A, V, c } = p, W = this.world; let cx = 0, cz = 0; for (const f of [A, V]) { const w = f.a.spot(min(f.a.t, c.T)), [x, z] = W.move(f.a.x, f.a.z, w[0] - f.a.x, w[1] - f.a.z, .22); cx += x - w[0]; cz += z - w[1]; }
    const k = hypot(cx, cz) > .002; for (const f of [A, V]) { if (k) { f.a.base[0] += cx; f.a.base[1] += cz; } const w = f.a.spot(min(f.a.t, c.T)); f.a.put(w[0], w[1], w[2]); }
    while (p.i < c.ev.length && A.a.t >= c.ev[p.i].t) {
      const i = p.i++, e = c.ev[i], P = A.a.pt(e.b) || V.a.pt(e.v) || [V.x, V.a.g + 1, V.z]; if (['parry', 'block', 'grab', 'step'].includes(e.k)) { this.emit('touch', p, e, P); if (e.k === 'step') V.a.hit(sin(A.yaw), cos(A.yaw), .25); continue; }
      const main = e.heavy, full = p.dmg * (main ? (p.n > 1 ? .66 : 1) : .34 / Math.max(1, p.n - 1)) * p.mul, dmg = full * this.beat.strike(p, i, full); A.a.hold = main ? .11 : .05; V.a.hold = main ? .11 : .05; if (main && !p.foe) this.slow(.30, .42); this.hurt(V, A, { ...e, h: 'head', heavy: true }, { dmg, brk: 0, P, pair: true }); this.emit('skillhit', p, e, P, main);
    }
    const end = p.stop && A.a.t >= p.stop, up = A.a.t > c.T - .02; if (end) { p.over = true; p.onStop?.(p); return; }
    const out = c.main ? max(c.main.t + .42, c.T * .72) : c.T; if (A.s === 'pair' && A.a.t >= out && !p.freed) { p.freed = true; A.a.yaw = wrap(A.a.yaw); A.mode === 'fight' ? A.settle(.3) : A.settle(.35); this.emit('pairfree', p); }
    if (up) { p.over = true; if (A.s === 'pair') A.settle(.25); if (V.s === 'pair') this.lay(p); this.emit('pairend', p); }
  }
  /** คนโดนท่าลงไปนอน: พลาดจังหวะในระดับยาก เขาลุกไวและสวนทันที */
  lay(p) { const V = p.V; V.a.yaw = wrap(V.a.yaw); V.set(V.koLater || V.hp <= 0 ? 'ko' : 'down'); V.a.done = true; V.lie = p.weak ? .1 : .5 + random() * .9; V.brk = V.brkMax; if (p.weak && V.ai) V.ai.eager = true; }

  /** คนทำท่าออกจากท่าแล้ว (อาจต่อท่าใหม่กับคนอื่นไปแล้ว) เหลือแค่คนโดนล้มลงให้จบ */
  landPair(p) {
    const V = p.V; if (V.s !== 'pair' || V.a.clip !== p.c) { p.over = true; this.emit('pairend', p); return; } const w = V.a.spot(min(V.a.t, p.c.T)), [x, z] = this.world.move(V.a.x, V.a.z, w[0] - V.a.x, w[1] - V.a.z, .22); V.a.put(x, z, w[2], w);
    if (V.a.done || V.a.t > p.c.T - .02) { p.over = true; this.lay(p); this.emit('pairend', p); }
  }

  // ---------------------------------------------------------------- เดินเวลา
  update(rdt) {
    this.beat.step(rdt); this.slowT -= rdt; const to = min(this.beat.tempo(), this.slowT > 0 ? (this.noslow && !this.gap ? 1 : this.slowK) : 1); if (this.slowT <= 0) this.slowK = 1; this.scale += (to - this.scale) * min(1, rdt * (to < this.scale ? 22 : 9)); const dt = rdt * this.scale; this.time += dt; this.dt = dt;
    if (this.gap) { this.gap.t -= rdt; if (this.gap.t <= 0 || !this.gap.V.alive) this.shut(false); } if (this.later.length) { const L = this.later; this.later = []; for (const q of L) if ((q.t -= dt) <= 0) q.f(); else this.later.push(q); }
    for (const f of [...this.list]) f.tick(dt); for (const p of this.pairs) { if (!p.freed && (p.A.s !== 'pair' || p.A.a.clip !== p.c)) p.freed = true; if (p.freed) this.landPair(p); else this.runPair(p, dt); } this.pairs = this.pairs.filter(p => !p.over);
    // ไม่ให้ยืนซ้อนกัน
    const L = this.list; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const A = L[i], B = L[j]; if (A.s === 'pair' && B.s === 'pair' || A.s === 'ko' || B.s === 'ko' || A.s === 'down' || B.s === 'down' || A.s === 'clinch' && B.s === 'held' || B.s === 'clinch' && A.s === 'held') continue; const dx = B.x - A.x, dz = B.z - A.z, d = hypot(dx, dz), one = A.s === 'pair' || B.s === 'pair', r = (A.a.sc + B.a.sc) * .27 + (one ? .34 : (A.a.fit || B.a.fit) && !(A.s === 'atk' && !A.fired || B.s === 'atk' && !B.fired) ? .12 : 0); if (d > r || d < 1e-4) continue; const calm = still(A) || still(B), k = min((r - d) * min(1, dt * 12), dt * (calm ? 1.1 : one || A.s === 'atk' || B.s === 'atk' ? 9 : 2.6)) / d, wa = one ? (A.s === 'pair' ? 0 : 1) : still(A) || B.s === 'rise' ? 0 : still(B) || A.s === 'rise' ? 1 : A.s === 'atk' ? .15 : .5, wb = 1 - wa; for (const [f, s] of [[A, -wa], [B, wb]]) { const [x, z] = this.world.move(f.x, f.z, dx * k * s, dz * k * s, .2), ox = x - f.x, oz = z - f.z; f.a.base[0] += ox; f.a.base[1] += oz; f.a.x = x; f.a.z = z; } }
    for (const f of L) { const g = this.world.height(f.x, f.z); f.a.g += (g - f.a.g) * min(1, dt * 11); f.a.floor = f.a.g; }
  }
  /** คำนวณท่าทุกตัวที่กล้องเห็น */
  pose(eye) { const late = []; for (const f of this.list) { const d = hypot(f.x - eye.x, f.z - eye.z); f.a.lod = d < 14 ? 0 : d < 34 ? 1 : 2; f.a.near = d < 22; if (f.a.fit) { const p = f.s === 'pair' && this.pairs.find(p => p.A === f || p.V === f), o = p ? (p.A === f ? p.V : p.A) : f.mv?.T || f.eye; f.a.keep = o?.a?.body.at && !o.a.fit && !o.out && f.dist(o) < 1.4 ? o.a.dodge ||= dodge(o.a.body) : null; } if (f.vis || f.a.fresh < 3) { if (f.a.aims || f.a.fit && f.a.aim) late.push(f); else f.a.pose(this.dt); } } for (const f of late) f.a.pose(this.dt); }
}
