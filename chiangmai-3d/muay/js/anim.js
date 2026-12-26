// ตัวเล่นท่า: ต่อท่าให้ลื่น (เก็บแรงเหวี่ยงเดิม) ล็อกเท้าที่ยืน เล็งอาวุธให้ถึงเป้า หันมอง หายใจ สะดุ้ง ผ้าพลิ้ว
import { Body, B, NB, mul, rot, unrot, norm, exp, log, turn, SPRING } from './pose.js';
import { Fit } from './toon.js';

const { sin, cos, min, max, hypot, atan2, sqrt, PI, abs } = Math, clamp = (v, a, b) => max(a, min(b, v)), ease = u => u * u * (3 - 2 * u), RAD = PI / 180;
export const wrap = a => atan2(sin(a), cos(a));
const Q = new Float64Array(64), N = NB * 4, qa = new Float64Array(N), qb = new Float64Array(N), ra = [0, 0, 0], rb = [0, 0, 0], A3 = [0, 0, 0], V = [0, 0, 0], V2 = [0, 0, 0], V3 = [0, 0, 0];
const TMP = new Map(), LEGS = [[B.thighL, B.shinL, B.footL, B.toeL], [B.thighR, B.shinR, B.footR, B.toeR]], PAR = [-1, 0, 1, 2, 3, 4, 3, 6, 7, 8, 3, 10, 11, 12, 0, 14, 15, 16, 0, 18, 19, 20];

export class Actor {
  /** x, z = จุดยืนบนพื้น (หน่วยเมตร แกน three.js), yaw = ทิศที่หัน, size = ความสูงจริง (เมตร) */
  constructor(lib, model, { x = 0, z = 0, yaw = 0, size = 1.72, tint, stance = 'st.guard' } = {}) {
    const rig = model.rig; this.lib = lib; this.model = model; this.body = new Body(rig); this.body.k = size / rig.height; this.size = size; this.sc = size / 1.72; this.up = rig.stand * this.body.k / lib.stand; this.fit = rig.toon ? model.fit ||= new Fit(lib, rig) : null; this.low = this.fit ? rig.ball * this.body.k : lib.ball * this.up; this.sole = this.fit ? rig.sole * this.body.k : lib.sole * this.up; this.pace = this.fit ? this.fit.k * this.body.k : this.sc;
    this.x = x; this.z = z; this.yaw = yaw; this.g = 0; this.floor = 0; this.tint = tint; this.face = [0, 0, 0, 0]; this.faceTo = [0, 0, 0, 0]; this.sweat = .25; this.hurt = 0; this.flash = 0; this.alpha = 1; this.shadow = 1;
    this.off = new Float64Array(NB * 3); this.vel = new Float64Array(NB * 3); this.ro = [0, 0, 0]; this.rv = [0, 0, 0]; this.lam = 24; this.shown = new Float64Array(N); this.last = new Float64Array(N); this.rs = [0, 0, 0]; this.rl = [0, 0, 0]; this.fresh = 0;
    this.clip = null; this.t = 0; this.b = 0; this.rate = 1; this.base = [x, z, yaw]; this.idle = lib.get(stance); this.time = Math.random() * 9; this.feet = [0, 1].map(() => ({ on: 0, x: 0, z: 0, ox: 0, oz: 0, px: x, pz: z, lift: 0, step: null })); this.foot = true;
    this.look = null; this.lk = [0, 0]; this.aim = null; this.jolt = [0, 0, 0, 0, 0, 0]; this.jv = [0, 0, 0, 0, 0, 0]; this.gripTo = 1; this.breath = .5; this.air0 = Math.random() * 6; this.sw = 0; this.lean = [0, 0]; this.twist = 0; this.tw = 0; this.dt = 1 / 60; this.lod = 0; this.speed = 0; this.hold = 0; this.warp = null; this.sx = x; this.sz = z;
    this.spr = new Float64Array(33); this.sv = new Float64Array(33); this.wait = 0; this.seen = true; this.blink = 1 + Math.random() * 3; this.ends = null; this.aims = this.hop = null; this.air = 0; this.play(this.idle, { blend: 0 });
  }
  /** เริ่มท่าใหม่จากเวลา at; blend = เวลาผสม (วินาที), b = คนที่เท่าไรในท่าคู่, base = จุดอ้างอิงของท่าคู่ */
  play(c, { at = 0, blend = .18, rate = 1, b = 0, base = null, keep = false } = {}) {
    if (typeof c === 'string') c = this.lib.get(c); this.clip = c; this.b = b; this.rate = rate; this.t = at; this.done = false; this.aims = this.hop = null; this.warp = keep ? this.warp : null;
    if (base) this.base = [...base]; else this.rebase();
    if (blend > 0 && this.fresh > 1) { this.shift(blend); if (this.lod < 2) this.paces(blend); } else { this.off.fill(0); this.vel.fill(0); this.ro.fill(0); this.rv.fill(0); this.lam = 24; }
    return this;
  }
  /** จุดยืนของท่า ณ เวลา t ในกรอบของท่า -> A3 */
  stand(t) { const c = this.clip; c.anchor(t, this.b, A3); if (this.fit && c.bodies > 1) this.fit.shift(c, t, this.b, A3, this.body.k); }
  /** ตั้งจุดอ้างอิงใหม่ให้จุดยืนของท่า ณ เวลานี้ตรงกับจุดยืนจริง */
  rebase() { const c = this.clip; if (c.loop) { this.base = [this.x, this.z, this.yaw]; return; } this.stand(this.t); const y = this.yaw - A3[2], C = cos(y), S = sin(y); this.base = [this.x - (C * A3[0] + S * A3[1]), this.z - (-S * A3[0] + C * A3[1]), y]; }
  /** จำแรงเหวี่ยงเดิมไว้ แล้วค่อย ๆ คลายเข้าท่าใหม่ */
  shift(T) {
    const dt = this.dt || 1 / 60; this.target(this.t, qa, ra); this.target(this.t + dt * this.rate, qb, rb); this.lam = 5.2 / T;
    for (let i = 0; i < NB; i++) {
      const j = i * 4, k = i * 3; inv(Q, 0, qa, j); mul(Q, 4, this.shown, j, Q, 0); log(this.off, k, Q, 4); mul(Q, 8, qb, j, Q, 0); log(V, 0, Q, 8); inv(Q, 12, this.last, j); mul(Q, 16, this.shown, j, Q, 12); log(V2, 0, Q, 16);
      for (let a = 0; a < 3; a++) this.vel[k + a] = clamp((V2[a] - V[a]) / dt, -14, 14);
    }
    for (let a = 0; a < 3; a++) { this.ro[a] = this.rs[a] - ra[a]; this.rv[a] = clamp((this.rs[a] - this.rl[a] - rb[a] + ra[a]) / dt, -4, 4); }
  }
  /** เท้าที่อยู่ไกลจากตำแหน่งของท่าใหม่: ก้าวสั้น ๆ ไปวาง (ไม่ลากพื้น) */
  paces(T) {
    const c = this.clip, t1 = min(c.T, this.t + .12), w = TMP.get(this.model) || new Body(this.model.rig); TMP.set(this.model, w); w.k = this.body.k; this.target(c.loop ? this.t : t1, w.q, w.root); w.fk(); const bits = c.plant(t1, this.b), L = [];
    for (let s = 0; s < 2; s++) { const f = this.feet[s], i = LEGS[s][3] * 3, x = this.body.p[i], z = this.body.p[i + 2], d = hypot(w.p[i] - x, w.p[i + 2] - z); f.step = null; if (!(bits >> s & 1) || c.loop && c.n > 1) { f.on = 0; f.ox = x - f.px; f.oz = z - f.pz; continue; } if (d < .06) { f.on = 1; f.x = x; f.z = z; continue; } f.on = 0; const T0 = clamp(.11 + d * .16, .12, .24); f.step = { x, z, t: 0, T: T0, h: clamp(d * .16, .018, .07) }; L.push([d, f]); }
    if (L.length > 1) { L.sort((a, b) => b[0] - a[0]); L[1][1].step.t = -min(.07, T * .4); }
  }
  /** ท่าดิบของเวลา t ในพิกัดโลก */
  target(t, q, r) {
    const c = this.clip, toon = this.fit; if (toon) toon.sample(c, t, this.b, q, r); else c.sample(t, this.b, q, r); const [bx, bz, by] = this.base, s = toon ? this.body.k : this.sc; let x = r[0], z = r[2], y = by;
    if (c.loop) { x *= s; z *= s; const C = cos(this.yaw), S = sin(this.yaw); r[0] = this.x + C * x + S * z; r[2] = this.z - S * x + C * z; y = this.yaw; }
    else { this.stand(t); if (toon) { x = A3[0] + x * s; z = A3[1] + z * s; } else { x = A3[0] + (x - A3[0]) * s; z = A3[1] + (z - A3[1]) * s; } const C = cos(by), S = sin(by); r[0] = bx + C * x + S * z; r[2] = bz - S * x + C * z; }
    r[1] = this.g + r[1] * (toon ? s : this.up); const h = sin(y / 2), w = cos(y / 2), a = q[0], b = q[1], e = q[2], d = q[3]; q[0] = w * a + h * e; q[1] = w * b + h * d; q[2] = w * e - h * a; q[3] = w * d - h * b;
  }
  /** จุดยืนของท่า ณ เวลา t (พิกัดโลก) */
  spot(t) { const c = this.clip; if (c.loop) return [this.x, this.z, this.yaw]; this.stand(t); const [bx, bz, by] = this.base, C = cos(by), S = sin(by); return [bx + C * A3[0] + S * A3[1], bz - S * A3[0] + C * A3[1], by + A3[2]]; }
  /** ขยับตัวระหว่างท่า (เข้าหาเป้า) dx,dz และหมุน dy ภายในเวลา T วินาที; ท่ายืนขาเดียว: ขายืนก้าวตามไปวางทีเดียว ไม่ไถลพื้น */
  slide(dx, dz, dy, T) {
    this.warp = { dx, dz, dy, T, t: 0 }; const m = hypot(dx, dz), c = this.clip; if (m < .06 || c.loop || this.lod > 1 || this.fresh < 2) return; const bits = c.plant(min(c.T, this.t + T * this.rate), this.b); if (bits !== 1 && bits !== 2) return;
    const s = bits - 1, f = this.feet[s], i = LEGS[s][3] * 3; f.on = 0; f.step = { x: this.body.p[i], z: this.body.p[i + 2], t: 0, T: T * .96, h: clamp(m * .13, .02, .075) };
  }
  /** เดินเวลาของท่า; คืนจุดยืนที่ท่าต้องการ (ให้เกมตรวจกำแพงแล้วเรียก put); ท่าวนคืนเฉพาะตอนมีคำสั่ง slide */
  step(dt) {
    this.dt = dt; const c = this.clip, d = dt * this.rate * (this.hold > 0 ? 0 : 1); this.hold = max(0, this.hold - dt); this.time += dt; this.t += d; let go = null; if (this.warp) { const w = this.warp, a = ease(min(1, w.t / w.T)); w.t += dt; const b = ease(min(1, w.t / w.T)) - a; this.base[0] += w.dx * b; this.base[1] += w.dz * b; if (w.dy) this.spin(w.dy * b); if (w.dx || w.dz) go = [this.x + w.dx * b, this.z + w.dz * b, this.yaw]; if (w.t >= w.T) this.warp = null; }
    if (c.loop) return go; if (this.t >= c.T) { this.done = true; } return this.spot(min(this.t, c.T));
  }
  /** หมุนทั้งท่ารอบจุดยืนปัจจุบัน */
  spin(a) { const C = cos(a), S = sin(a), dx = this.base[0] - this.x, dz = this.base[1] - this.z; this.base[0] = this.x + C * dx + S * dz; this.base[1] = this.z - S * dx + C * dz; this.base[2] += a; if (this.clip.loop) this.yaw += a; }
  /** จุดยืนจริงหลังตรวจกำแพง (เลื่อนท่าตามถ้าติด) */
  put(x, z, yaw, want) { if (want) { this.base[0] += x - want[0]; this.base[1] += z - want[1]; } this.x = x; this.z = z; if (yaw !== undefined) this.yaw = yaw; }
  /** ย้ายไปที่ใหม่ทันที ไม่ผสมท่า */
  warpTo(x, z, yaw) { this.x = x; this.z = z; this.yaw = yaw; this.rebase(); this.fresh = 0; this.off.fill(0); this.vel.fill(0); this.ro.fill(0); this.rv.fill(0); for (const f of this.feet) { f.on = 0; f.ox = f.oz = 0; f.step = null; } this.sv.fill(0); }
  /** แรงกระแทก: ทิศโลก (x,z) แรง k กระจายที่หัว/อก */
  hit(x, z, k, up = 0, twist = 0) { const C = cos(this.yaw), S = sin(this.yaw), f = S * x + C * z, l = C * x - S * z, j = this.jv; j[0] += f * k * 7; j[1] += twist * k * 6; j[2] -= l * k * 7; j[3] += f * k * 11 - up * k * 12; j[4] += twist * k * 12; j[5] -= l * k * 10; }

  // ---------------------------------------------------------------- คำนวณท่าของเฟรมนี้
  pose(dt) {
    const b = this.body, q = b.q, L = this.lam, off = this.off, vel = this.vel; if (dt > 0) { this.last.set(this.shown); this.rl[0] = this.rs[0]; this.rl[1] = this.rs[1]; this.rl[2] = this.rs[2]; } this.target(this.clip.loop ? this.t : min(this.t, this.clip.T), q, this.rs);
    const e = Math.exp(-L * dt), damp = (x, v) => { const n = v + L * x; V[0] = (x + n * dt) * e; V[1] = (v - L * n * dt) * e; };
    for (let i = 0; i < NB; i++) { const k = i * 3; for (let a = k; a < k + 3; a++) { damp(off[a], vel[a]); off[a] = V[0]; vel[a] = V[1]; } const m = abs(off[k]) + abs(off[k + 1]) + abs(off[k + 2]); if (m > 1e-4) { exp(Q, 0, off[k], off[k + 1], off[k + 2]); mul(Q, 4, Q, 0, q, i * 4); q[i * 4] = Q[4]; q[i * 4 + 1] = Q[5]; q[i * 4 + 2] = Q[6]; q[i * 4 + 3] = Q[7]; } }
    for (let a = 0; a < 3; a++) { damp(this.ro[a], this.rv[a]); this.ro[a] = V[0]; this.rv[a] = V[1]; this.rs[a] += this.ro[a]; } this.shown.set(q); if (this.fresh < 9) this.fresh++; if (this.fresh === 1) { this.last.set(q); this.rl = [...this.rs]; }
    this.layers(dt); this.air = this.hop ? this.leap() : 0; b.root[0] = this.rs[0]; b.root[1] = this.rs[1] + this.air; b.root[2] = this.rs[2]; b.grip[0] += (this.gripTo - b.grip[0]) * min(1, dt * 14); b.grip[1] += ((this.gripR ?? this.gripTo) - b.grip[1]) * min(1, dt * 14); b.fk();
    if (this.lod < 2) { if (this.lod < 1 || this.near) this.strike(); this.legs(dt); } if (this.lod < 1) this.cloth(dt); this.mood(dt);
  }
  /** กระโดดเสริมให้ถึงเป้า (ตัวการ์ตูน): ลอยตามแรงโน้มถ่วง สูงสุดตอนปะทะ ย่อเข่าสั้น ๆ ก่อนและหลัง */
  leap() { const { t, h } = this.hop, u = abs((this.t - t) / this.rate), y = h - 4.9 * u * u; if (y >= 0) return y; const v = (u - sqrt(h / 4.9)) / .13; return v < 1 ? -min(.055, h * .3) * sin(PI * v) : 0; }
  /** ชั้นเสริม: หายใจ (นับจังหวะสะสมทีละเฟรม: ลมหายใจเปลี่ยนเร็วช้าแล้วตัวไม่สั่น) โยกตัว สะดุ้ง หันมอง เอียงตามแรงวิ่ง บิดลำตัว */
  layers(dt) {
    const q = this.body.q, t = this.time, add = (i, x, y, z) => { exp(Q, 0, x, y, z); mul(Q, 4, q, i * 4, Q, 0); q[i * 4] = Q[4]; q[i * 4 + 1] = Q[5]; q[i * 4 + 2] = Q[6]; q[i * 4 + 3] = Q[7]; };
    const br = this.breath, s = sin(this.air0 = (this.air0 + dt * (1.7 + br * 3.2)) % (2 * PI)) * (.010 + .022 * br), still = this.clip.loop && this.clip.n < 2 ? 1 : .35;
    add(B.spine2, -s, 0, 0); add(B.chest, -s * .8, 0, 0); add(B.claL, 0, 0, s * 1.3); add(B.claR, 0, 0, -s * 1.3); add(B.head, s * 1.2, 0, 0); this.sw += ((still === 1 && this.sway || 0) - this.sw) * min(1, dt * 5); if (this.sw > .01) { const k = this.sw; this.rs[1] -= (.5 - .5 * cos(t * 5.2)) * .012 * k; const c = sin(t * 2.6) * .010 * k, C = cos(this.yaw), S = sin(this.yaw); this.rs[0] += C * c; this.rs[2] -= S * c; add(B.spine1, .012 * k * sin(t * 5.2), .035 * k * sin(t * 2.6 + .5), 0); add(B.armL, .05 * k * sin(t * 5.2 + 1), 0, .025 * k * sin(t * 2.6)); add(B.armR, .05 * k * sin(t * 5.2 + 1.9), 0, .025 * k * sin(t * 2.6 + 1)); }
    // แรงสะดุ้งแบบสปริง
    const j = this.jolt, v = this.jv; let live = 0; for (let a = 0; a < 6; a++) { const K = 260, D = 21; v[a] += (-K * j[a] - D * v[a]) * dt; j[a] = clamp(j[a] + v[a] * dt, -.75, .75); live += abs(j[a]); }
    if (live > .002) { add(B.spine1, j[0] * .35, j[1] * .3, j[2] * .35); add(B.chest, j[0] * .5, j[1] * .5, j[2] * .5); add(B.neck, j[3] * .4, j[4] * .4, j[5] * .4); add(B.head, j[3] * .5, j[4] * .6, j[5] * .5); }
    this.tw += (this.twist - this.tw) * min(1, dt * 9); if (abs(this.tw) > .003) { const k = this.tw; exp(Q, 0, 0, k, 0); mul(Q, 4, Q, 0, q, 0); q[0] = Q[4]; q[1] = Q[5]; q[2] = Q[6]; q[3] = Q[7]; add(B.spine1, 0, -k * .34, 0); add(B.spine2, 0, -k * .33, 0); add(B.chest, 0, -k * .33, 0); }
    // ย่อและก้มหาคู่ต่อสู้ตัวเตี้ย (เท้ายังติดพื้น เข่างอตาม)
    this.dip = (this.dip || 0) + ((this.bow || 0) - (this.dip || 0)) * min(1, dt * 11); if (this.dip > .01 && !this.fit) { const k = this.dip; this.rs[1] -= .19 * k * this.sc; add(B.spine1, .15 * k, 0, 0); add(B.spine2, .13 * k, 0, 0); add(B.chest, .08 * k, 0, 0); add(B.neck, -.10 * k, 0, 0); }
    const [lf, ls] = this.lean; if (abs(lf) + abs(ls) > .003) { exp(Q, 0, lf * cos(this.yaw) + ls * sin(this.yaw), 0, -lf * sin(this.yaw) + ls * cos(this.yaw)); mul(Q, 4, Q, 0, q, 0); q[0] = Q[4]; q[1] = Q[5]; q[2] = Q[6]; q[3] = Q[7]; }
    this.gaze(dt, add);
  }
  gaze(dt, add) {
    let y = 0, p = 0; const L = this.look; if (L && this.lod < 2) { const q = this.body.q; mul(Q, 0, q, 0, q, 4); mul(Q, 4, Q, 0, q, 8); mul(Q, 8, Q, 4, q, 12); const hx = L.x - this.rs[0], hy = L.y - (this.g + this.size * (this.fit ? this.model.rig.toon.eye : .9)), hz = L.z - this.rs[2]; unrot(V, 0, Q, 8, hx, hy, hz); const m = hypot(V[0], V[2]); if (m > .15 && V[2] > -m * .5) { y = clamp(atan2(V[0], V[2]), -1.15, 1.15); p = clamp(-atan2(V[1], m), -.6, .6); } mul(Q, 0, q, B.neck * 4, q, B.head * 4); log(V2, 0, Q, 0); const k = L.k ?? .8; y = clamp((y - V2[1]) * k, -1, 1); p = clamp((p - V2[0]) * k, -.55, .55); }
    const s = min(1, dt * 8); this.lk[0] += (y - this.lk[0]) * s; this.lk[1] += (p - this.lk[1]) * s; if (abs(this.lk[0]) + abs(this.lk[1]) < .004) return; add(B.neck, this.lk[1] * .45, this.lk[0] * .45, 0); add(B.head, this.lk[1] * .55, this.lk[0] * .55, 0);
  }

  // ---------------------------------------------------------------- เท้า
  /** ล็อกเท้าที่ยืนไว้กับพื้น และไม่ให้เท้าจมพื้น */
  legs(dt) {
    const b = this.body, bits = this.foot ? this.clip.plant(min(this.t, this.clip.T), this.b) : 0, { low, sole: drop } = this;
    for (let s = 0; s < 2; s++) {
      const f = this.feet[s], toe = LEGS[s][3] * 3, x = b.p[toe], z = b.p[toe + 2], y = b.p[toe + 1] - this.g, on = bits >> s & 1 && y < low + .09 && this.air < .012, sp = dt > 0 ? hypot(x - f.px, z - f.pz) / dt : 0; f.px = x; f.pz = z; let up = 0;
      if (f.step) { const q = f.step; q.t += dt; const u = clamp(q.t / q.T, 0, 1), k = 1 - ease(u); f.ox = (q.x - x) * k; f.oz = (q.z - z) * k; up = q.h * sin(PI * u); if (u >= 1) f.step = null; }
      else if (on) {
        if (!f.on && (sp < .5 || hypot(f.ox, f.oz) < .02)) { f.on = 1; f.x = x + f.ox; f.z = z + f.oz; }
        if (f.on) { const dx = f.x - x, dz = f.z - z, m = hypot(dx, dz), lim = this.slack || .16; if (m > lim) { f.step = { x: f.x, z: f.z, t: 0, T: .15, h: .03 }; f.on = 0; } f.ox = dx; f.oz = dz; } else { const k = Math.exp(-dt * 13); f.ox *= k; f.oz *= k; }
      }
      else { f.on = 0; const k = Math.exp(-dt * 13); f.ox *= k; f.oz *= k; }
      const ay = b.p[LEGS[s][2] * 3 + 1] - this.g; f.lift = max(0, low - y, ay < drop * .92 ? drop * .92 - ay : 0) + up;
    }
    const e = this.lod ? 1 : .02;                                              // ตัวใกล้กล้องจัดเท้าทุกเฟรม ไม่ให้ปลายเท้าขยับเป็นจังหวะตามลมหายใจ
    for (let s = 0; s < 2; s++) { const f = this.feet[s], an = LEGS[s][2] * 3; if (abs(f.ox) + abs(f.oz) > .0015 * e || f.lift > .002 * e) limb(b, LEGS[s][0], LEGS[s][1], LEGS[s][2], b.p[an] + f.ox, b.p[an + 1] + f.lift, b.p[an + 2] + f.oz, LEGS[s][3]); }
  }

  // ---------------------------------------------------------------- เล็งอาวุธ
  /** ให้จุดบนตัว (เช่น หมัดขวา) ไปแตะเป้าในช่วงเวลาปะทะ */
  strike() { if (this.aims) for (const a of this.aims) this.point(a); if (this.aim && this.point(this.aim)) this.aim = null; }
  /** เล็งหนึ่งจุด; a.t = เวลาปะทะ (ไม่มี = จับค้างไว้), คืน true เมื่อพ้นเวลาแล้ว */
  point(a) {
    const u = this.t - a.t, w = a.t === undefined ? (a.w = min(1, (a.w || 0) + this.dt * 6)) : u < 0 ? clamp(1 + u / (a.in || .11), 0, 1) : clamp(1 - u / (a.out || .10), 0, 1); if (u > .3) return true; if (w <= 0) return; const P = this.pt(a.p, V), T = a.to(); if (!P || !T) return;
    let dx = T[0] - P[0], dy = T[1] - P[1], dz = T[2] - P[2]; const m = hypot(dx, dy, dz), L = a.max || .16, k = ease(w) * min(1, L / max(m, 1e-4)); dx *= k; dy *= k; dz *= k; this.miss = m;
    const n = a.p, R = n.endsWith('R') ? 4 : 0, arm = [B.armL + R, B.foreL + R, B.handL + R]; if (/^(fist|palm|fore|wri)/.test(n)) limb(this.body, ...arm, this.body.p[arm[2] * 3] + dx, this.body.p[arm[2] * 3 + 1] + dy, this.body.p[arm[2] * 3 + 2] + dz, -1);
    else if (/^elb/.test(n)) swing(this.body, arm[0], P, dx, dy, dz, [arm[1], arm[2]]);
    else if (/^(shin|inst|heel|sol|ank|ball)/.test(n)) swing(this.body, B.thighL + R, P, dx, dy, dz, [B.shinL + R, B.footL + R, B.toeL + R]);
    else if (/^knee/.test(n)) swing(this.body, B.thighL + R, P, dx, dy, dz, [B.shinL + R, B.footL + R, B.toeL + R]);
  }
  /** จุดบนผิวหัวโตที่หันไปทาง (x,z) สูง y เมตร เยื้องข้าง side */
  cheek(x, z, y, side = 0) {
    const { c, r } = this.model.rig.toon.head, b = this.body, k = b.k, C = b.at(B.head, ...c), t = atan2(x - C[0], z - C[2]) + side * .45, v = clamp((y - C[1]) / (r[1] * k), -.62, .55), h = sqrt(1 - v * v), dx = sin(t) * h, dz = cos(t) * h; unrot(V2, 0, b.w, B.head * 4, dx, v, dz); const s = k / hypot(V2[0] / r[0], V2[1] / r[1], V2[2] / r[2]); return [C[0] + dx * s, C[1] + v * s, C[2] + dz * s];
  }
  /** จุดบนผิวตัวการ์ตูน (หัว อก สะโพก) ที่ใกล้จุด p ที่สุด */
  skin(p) {
    const b = this.body, k = b.k, f = this.fit; let best = 9, o = p; for (const [i, [c, r]] of [[B.head, f.head], [B.chest, f.trunk], [B.hips, f.hips]]) { const C = b.at(i, ...c); unrot(V2, 0, b.w, i * 4, p[0] - C[0], p[1] - C[1], p[2] - C[2]); const m = hypot(V2[0] / r[0], V2[1] / r[1], V2[2] / r[2]) / k || 1e-3, d = hypot(V2[0], V2[1], V2[2]) * (1 - 1 / m); if (d < best) { best = d; rot(V2, 0, b.w, i * 4, V2[0] / m, V2[1] / m, V2[2] / m); o = [C[0] + V2[0], C[1] + V2[1], C[2] + V2[2]]; } } return o;
  }
  /** ตำแหน่งโลกของจุดบนตัวตามชื่อ เช่น 'chin', 'fistR' */
  pt(n, r = [0, 0, 0]) { const p = (this.fit ? this.model.rig.pts : this.lib.pts)[n]; if (!p) return null; const s = this.fit ? this.body.k : this.sc, b = this.body; rot(r, 0, b.w, p[0] * 4, p[1] * s, p[2] * s, p[3] * s); const i = p[0] * 3; r[0] += b.p[i]; r[1] += b.p[i + 1]; r[2] += b.p[i + 2]; return r; }

  // ---------------------------------------------------------------- ผ้า ผม สีหน้า
  /** ชายกางเกง หางมงคล ผม และผ้าประเจียด: ลูกตุ้มเล็ก ๆ แขวนกับกระดูก */
  cloth(dt) {
    const b = this.body, S = b.spring, s = this.spr, v = this.sv, h = min(dt, 1 / 30); if (h <= 0) return; if (b.chains) for (const c of b.chains) c.step(b, h, this.clip.loop ? 1 : .4, this.keep);
    for (let i = 0, n = b.chains ? 6 : 11; i < n; i++) {
      const side = i < 3 ? 0 : i < 6 ? 1 : 0, bone = i < 6 ? B.thighL + side * 4 : i < 9 ? B.head : i === 9 ? B.armL : B.armR, k = i * 3, len = i < 6 ? .16 : i < 9 ? .10 : .14, o = i < 6 ? [[0, 0, 1], [side ? -1 : 1, 0, 0], [0, 0, -1]][i % 3] : [0, 0, i < 9 ? -1 : 0];
      const px = b.p[bone * 3] * 1, py = b.p[bone * 3 + 1], pz = b.p[bone * 3 + 2]; rot(V, 0, b.w, bone * 4, o[0] * .08, i < 6 ? -.26 * this.sc : i < 9 ? .02 : -.16, o[2] * .08); const ax = px + V[0], ay = py + V[1], az = pz + V[2];
      // ปลายผ้าเป็นจุดมวล ถูกดึงลงและลากตาม
      const c = this.tips || (this.tips = new Float64Array(33).fill(NaN)); if (!(abs(c[k] - ax) + abs(c[k + 1] - ay) + abs(c[k + 2] - az) < 1.2)) { c[k] = ax; c[k + 1] = ay - len; c[k + 2] = az; v[k] = v[k + 1] = v[k + 2] = 0; }
      const D = i < 6 ? 7 : 3.2, f = Math.exp(-D * h); v[k] *= f; v[k + 1] = v[k + 1] * f - 9.8 * h; v[k + 2] *= f; let x = c[k] + v[k] * h, y = c[k + 1] + v[k + 1] * h, z = c[k + 2] + v[k + 2] * h, dx = x - ax, dy = y - ay, dz = z - az, m = len / max(1e-4, hypot(dx, dy, dz)); dx *= m; dy *= m; dz *= m;
      // กรอบกระดูก: ทิศที่ผ้าควรชี้ = ผสมระหว่างแนวกระดูกกับทิศห้อย
      unrot(V, 0, b.w, bone * 4, dx / len, dy / len, dz / len); const stiff = i < 6 ? .45 : i < 9 ? .15 : .25; let lx = V[0] * (1 - stiff), ly = V[1] * (1 - stiff) - stiff, lz = V[2] * (1 - stiff);
      if (i < 6) { const out = lx * o[0] + lz * o[2]; if (out < -.02) { lx -= (out + .02) * o[0]; lz -= (out + .02) * o[2]; } const cap = .62; const e = hypot(lx, lz); if (e > cap) { lx *= cap / e; lz *= cap / e; } ly = -sqrt(max(.05, 1 - lx * lx - lz * lz)); } else if (i < 9 && lz > -.12) lz = -.12;
      const r = 1 / hypot(lx, ly, lz); lx *= r; ly *= r; lz *= r; rot(V, 0, b.w, bone * 4, lx, ly, lz); x = ax + V[0] * len; y = ay + V[1] * len; z = az + V[2] * len; v[k] = clamp((x - c[k]) / h, -9, 9); v[k + 1] = clamp((y - c[k + 1]) / h, -9, 9); v[k + 2] = clamp((z - c[k + 2]) / h, -9, 9); c[k] = x; c[k + 1] = y; c[k + 2] = z; turn(S, i * 4, 0, -1, 0, lx, ly, lz);
    }
  }
  mood(dt) {
    const f = this.face, g = this.faceTo; this.blink -= dt; const bl = this.blink < 0 ? 1 : 0; if (this.blink < -.11) this.blink = 1.4 + Math.random() * 3.6; for (let i = 0; i < 4; i++) { const w = i === 2 ? max(g[2], bl) : g[i]; f[i] += (w - f[i]) * min(1, dt * (i === 2 ? 34 : 16)); } this.flash = max(0, this.flash - dt * 5);
  }
  /** สีหน้า: shout ออกแรง, pain เจ็บ, close หลับตา, smile ยิ้ม */
  feel(shout = 0, pain = 0, close = 0, smile = 0) { const g = this.faceTo; g[0] = shout; g[1] = pain; g[2] = close; g[3] = smile; }
}
export const POINTS = SPRING;

function inv(r, o, q, i) { r[o] = -q[i]; r[o + 1] = -q[i + 1]; r[o + 2] = -q[i + 2]; r[o + 3] = q[i + 3]; }
/** มุมเทียบข้อแม่ใหม่จากมุมโลก */
function local(b, i) { const a = PAR[i]; inv(Q, 56, b.w, a * 4); mul(Q, 60, Q, 56, b.w, i * 4); b.q.set(Q.subarray(60, 64), i * 4); }
function apply(b, i, R, o) { mul(Q, 52, R, o, b.w, i * 4); b.w[i * 4] = Q[52]; b.w[i * 4 + 1] = Q[53]; b.w[i * 4 + 2] = Q[54]; b.w[i * 4 + 3] = Q[55]; }
function place(b, i) { const a = PAR[i], o = b.rig.o, k = b.k; rot(b.p, i * 3, b.w, a * 4, o[i * 3] * k, o[i * 3 + 1] * k, o[i * 3 + 2] * k); b.p[i * 3] += b.p[a * 3]; b.p[i * 3 + 1] += b.p[a * 3 + 1]; b.p[i * 3 + 2] += b.p[a * 3 + 2]; }
/** ขา/แขนสองท่อน: ย้ายปลาย c ไปจุดเป้า โดยรักษาทิศเข่า/ศอก และทิศของฝ่าเท้า/มือเดิม */
export function limb(b, a, m, c, tx, ty, tz, tail = -1) {
  const p = b.p, A = a * 3, M = m * 3, C = c * 3, ax = p[A], ay = p[A + 1], az = p[A + 2]; let ux = p[M] - ax, uy = p[M + 1] - ay, uz = p[M + 2] - az, vx = p[C] - p[M], vy = p[C + 1] - p[M + 1], vz = p[C + 2] - p[M + 2]; const l1 = hypot(ux, uy, uz), l2 = hypot(vx, vy, vz);
  let ex = p[C] - ax, ey = p[C + 1] - ay, ez = p[C + 2] - az, d0 = hypot(ex, ey, ez) || 1e-4, gx = tx - ax, gy = ty - ay, gz = tz - az, d = hypot(gx, gy, gz) || 1e-4; const D = clamp(d, abs(l1 - l2) + .01, (l1 + l2) * .9985);
  // ปรับมุมข้อกลาง
  const ang = r => Math.acos(clamp((l1 * l1 + l2 * l2 - r * r) / (2 * l1 * l2), -1, 1)), de = ang(D) - ang(d0); let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const nl = hypot(nx, ny, nz);
  if (nl < 1e-5) { rot(V3, 0, b.w, a * 4, 1, 0, 0); nx = V3[0]; ny = V3[1]; nz = V3[2]; } else { nx /= nl; ny /= nl; nz /= nl; }
  if (abs(de) > 1e-5) { exp(Q, 20, -nx * de, -ny * de, -nz * de); rot(V3, 0, Q, 20, vx, vy, vz); vx = V3[0]; vy = V3[1]; vz = V3[2]; const s = b.w.slice(c * 4, c * 4 + 4); apply(b, m, Q, 20); b.w.set(s, c * 4); }
  ex = ux + vx; ey = uy + vy; ez = uz + vz; d0 = hypot(ex, ey, ez); turn(Q, 24, ex / d0, ey / d0, ez / d0, gx / d, gy / d, gz / d); apply(b, a, Q, 24); apply(b, m, Q, 24); place(b, m); place(b, c); if (tail >= 0) place(b, tail); local(b, a); local(b, m); local(b, c);
}
/** หมุนทั้งท่อนรอบข้อต้น a ให้จุด P เลื่อนไป (dx,dy,dz) */
function swing(b, a, P, dx, dy, dz, kids) { const i = a * 3, x = P[0] - b.p[i], y = P[1] - b.p[i + 1], z = P[2] - b.p[i + 2], l = hypot(x, y, z), X = x + dx, Y = y + dy, Z = z + dz, L = hypot(X, Y, Z); if (l < .02 || L < .02) return; turn(Q, 24, x / l, y / l, z / l, X / L, Y / L, Z / L); apply(b, a, Q, 24); for (const k of kids) { apply(b, k, Q, 24); place(b, k); } local(b, a); for (const k of kids) local(b, k); }
