// ตัวเล่นท่าของลิง: เดินสี่ขาแนบพื้นลาดและขั้นบันได หางแกว่งตามแรง อ้าปาก กำ/แบมือตามท่า หันมองจากหัวจริง
import { Actor, limb } from '../anim.js';
import { B, Body, mul, rot, unrot, exp } from '../pose.js';

const { sin, cos, min, max, hypot, atan2, acos, asin, tan, PI, abs } = Math, clamp = (v, a, b) => max(a, min(b, v)), RAD = PI / 180, ease = u => u * u * (3 - 2 * u), Q = new Float64Array(24), V = [0, 0, 0];
const LIMB = [[B.thighL, B.shinL, B.footL, B.toeL], [B.thighR, B.shinR, B.footR, B.toeR], [B.armL, B.foreL, B.handL, -1], [B.armR, B.foreR, B.handR, -1]], KNUCK = .020, PALM = -.10;

export class ApeActor extends Actor {
  /** land(x, z) = ความสูงพื้นจริงตรงจุดนั้น */
  constructor(lib, model, o = {}) { super(lib, model, { stance: 'st.stand', ...o }); this.land = o.land || null; this.tilt = 0; this.bank = 0; this.quad = 0; this.yell = 0; this.held = [2, 3].map(() => ({ on: 0, x: 0, z: 0, ox: 0, oz: 0 })); this.dy = [0, 0, 0, 0]; this.sway = 0; this.beast = true; this.tail = [12, -55, 0]; }
  /** ระยะเอื้อมของอาวุธ ปรับเป็นตัวสูง 1.72 แบบเดียวกับของคน */
  reach(n) {
    const M = this.model, R = M.reached ||= new Map(); let r = R.get(n); if (r) return r; const L = this.lib, c = L.get(n), ev = c.main || c.ev[0], b = M.probe ||= new Body(M.rig), root = [0, 0, 0]; b.k = 1.72 / M.rig.height; c.sample(ev.t, 0, b.q, root); root[1] *= M.rig.stand * b.k / L.stand; b.root = root; b.fk(); const p = M.rig.pts[ev.b], q = b.at(p[0], p[1], p[2], p[3]);
    r = { z: q[2], y: q[1], x: q[0], t: ev.t, ev }; R.set(n, r); return r;
  }
  /** ช่องเสริมของท่า (เก็บ 20 จุดต่อวินาที) */
  chan(k, r) { const v = this.clip.ch?.[k]; if (!v) return null; if (typeof v[0] === 'number') return v; const c = this.clip, t = c.loop ? ((this.t / c.T) % 1 + 1) % 1 * c.T : min(this.t, c.T), f = min(t * 20, v.length - 1), i = min(Math.floor(f), v.length - 2), g = f - i, a = v[i], b = v[i + 1]; for (let j = 0; j < a.length; j++) r[j] = a[j] * (1 - g) + b[j] * g; return r; }
  pose(dt) {
    const g = this.chan('gr', G2), b = this.body; if (g) { this.gripTo = g[0]; this.gripR = g[1]; } const j = this.chan('j', G1), open = max(j ? j[0] : 0, this.yell); b.jaw += (open * .60 - b.jaw) * min(1, dt * 22); if (open > .35) this.faceTo[0] = max(this.faceTo[0], .7);
    const t = this.chan('tl', G3); if (t) for (let i = 0; i < 3; i++) this.tail[i] += (t[i] - this.tail[i]) * min(1, dt * 9); super.pose(dt); if (this.lod) this.cloth(dt);
  }
  /** เอียงทั้งตัวตามความลาดของพื้น (สี่ขาเอียงเต็ม สองขาเอียงนิดเดียว) */
  layers(dt) {
    super.layers(dt); const q = this.body.q, up = 1 - 2 * (q[0] * q[0] + q[2] * q[2]); this.quad = clamp((acos(clamp(up, -1, 1)) - .55) / .55, 0, 1); let p = 0, r = 0; const s = sin(this.yaw), c = cos(this.yaw), d = .34 * this.sc;
    if (this.land && this.lod < 2) { const h = (u, v) => this.land(this.x + s * u + c * v, this.z + c * u - s * v), k = .18 + .82 * this.quad; p = clamp(atan2(h(d, 0) - h(-d, 0), 2 * d), -.75, .75) * k; r = clamp(atan2(h(0, d * .7) - h(0, -d * .7), 1.4 * d), -.5, .5) * k * .8; }
    const e = min(1, dt * 10); this.tilt += (p - this.tilt) * e; this.bank += (r - this.bank) * e; if (abs(this.tilt) + abs(this.bank) < .004) return;
    exp(Q, 0, -this.tilt * c + this.bank * s, 0, this.tilt * s + this.bank * c); mul(Q, 4, Q, 0, q, 0); q[0] = Q[4]; q[1] = Q[5]; q[2] = Q[6]; q[3] = Q[7]; rot(V, 0, Q, 0, this.rs[0] - this.x, this.rs[1] - this.g, this.rs[2] - this.z); this.rs[0] = this.x + V[0]; this.rs[1] = this.g + V[1]; this.rs[2] = this.z + V[2];
  }
  gaze(dt, add) {
    let y = 0, p = 0; const L = this.look, b = this.body, q = b.q; if (L && this.lod < 2) { let i = 0; mul(Q, 0, q, 0, q, 4); for (const k of [2, 3, 4, 5]) { mul(Q, 4 - i, Q, i, q, k * 4); i = 4 - i; } const hx = L.x - b.p[B.head * 3], hy = L.y - b.p[B.head * 3 + 1] - .05 * this.sc, hz = L.z - b.p[B.head * 3 + 2]; unrot(V, 0, Q, i, hx, hy, hz); const m = hypot(V[0], V[2]), k = L.k ?? .8; if (m > .12 && V[2] > -m * .6) { y = clamp(atan2(V[0], V[2]) * k, -1.15, 1.15); p = clamp(-atan2(V[1], m) * k, -.75, .6); } }
    const s = min(1, dt * 8); this.lk[0] += (y - this.lk[0]) * s; this.lk[1] += (p - this.lk[1]) * s; if (abs(this.lk[0]) + abs(this.lk[1]) < .004) return; add(B.neck, this.lk[1] * .4, this.lk[0] * .4, 0); add(B.head, this.lk[1] * .6, this.lk[0] * .6, 0);
  }
  /** ความสูงพื้นตามระนาบที่ตัวเอียงอยู่ */
  plane(x, z) { const s = sin(this.yaw), c = cos(this.yaw), dx = x - this.x, dz = z - this.z; return this.g + (dx * s + dz * c) * tan(this.tilt) + (dx * c - dz * s) * tan(this.bank); }
  /** มือเท้าสี่ข้าง: ที่ยันพื้นอยู่ไม่ไถล และสูงต่ำตามพื้นจริงใต้มือเท้าข้างนั้น */
  legs(dt) {
    const b = this.body, bits = this.foot ? this.clip.plant(min(this.t, this.clip.T), this.b) : 0, k = b.k, lift = this.air < .012;
    for (let s = 0; s < 4; s++) {
      const L = LIMB[s], f = s < 2 ? this.feet[s] : this.held[s - 2], hand = s > 1, rest = (hand ? KNUCK : this.lib.ball) * k; let x, y, z; if (hand) { b.at(L[2], 0, PALM, 0, V); [x, y, z] = V; } else { const i = L[3] * 3; x = b.p[i]; y = b.p[i + 1]; z = b.p[i + 2]; }
      const base = this.plane(x, z), over = y - base - rest, on = lift && bits >> s & 1 && over < .10 * k; let up = 0; if (f.step) { const q = f.step; q.t += dt; const u = clamp(q.t / q.T, 0, 1), w = 1 - ease(u); f.ox = (q.x - x) * w; f.oz = (q.z - z) * w; up = q.h * sin(PI * u); if (u >= 1) f.step = null; }
      else if (on) { if (!f.on) { f.on = 1; f.x = x + f.ox; f.z = z + f.oz; } const dx = f.x - x, dz = f.z - z, m = hypot(dx, dz); if (m > .15 * k) { f.on = 0; f.ox *= .7; f.oz *= .7; } else { f.ox = dx; f.oz = dz; } } else { f.on = 0; const e = Math.exp(-dt * 14); f.ox *= e; f.oz *= e; }
      if (this.fresh < 3) { f.ox = f.oz = 0; f.on = 0; f.step = null; } const near = clamp(1 - over / (.40 * k), 0, 1); let d = this.land && this.lod < 1 ? clamp(this.land(x + f.ox, z + f.oz) - base, -.30 * k, .30 * k) * near : 0; this.dy[s] += (d - this.dy[s]) * min(1, dt * 16); d = this.dy[s] + max(0, -over) + up;
      if (abs(f.ox) + abs(f.oz) + abs(d) > .0015) { const i = L[2] * 3; limb(b, L[0], L[1], L[2], b.p[i] + f.ox, b.p[i + 1] + d, b.p[i + 2] + f.oz, L[3]); }
    }
  }
  /** หาง: ชี้ตามองศาที่ท่ากำหนดเทียบกับพื้นโลก แล้วแกว่งเองตามแรง ไม่จมพื้น */
  cloth(dt) {
    const b = this.body, h = min(dt, 1 / 30); if (h <= 0) return; rot(V, 0, b.w, 0, 0, 0, -1); const e = asin(clamp(V[1], -1, 1)) / RAD, T = this.tail, keep = (x, y, z, r) => { const g = this.plane(x, z) + r; return y < g ? [x, g, z] : null; };
    for (const c of b.chains) { const v = c.v[0], long = c.v.length > 5 && b.rig.ape.long !== 0; c.bend = [clamp((long ? T[0] : T[0] * .6 + 16) - e, -115, 115) * RAD, (long ? T[1] : 20) * RAD, T[2] * RAD]; c.step(b, h, this.clip.loop ? 1 : .4, this.lod < 2 ? keep : null); }
  }
  pt(n, r = [0, 0, 0]) { const p = this.body.rig.pts[n]; if (!p) return null; const k = this.body.k, b = this.body; rot(r, 0, b.w, p[0] * 4, p[1] * k, p[2] * k, p[3] * k); const i = p[0] * 3; r[0] += b.p[i]; r[1] += b.p[i + 1]; r[2] += b.p[i + 2]; return r; }
}
const G1 = [0], G2 = [0, 0], G3 = [0, 0, 0];
