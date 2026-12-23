// ชีวิตในเมือง: คนเดินทางเท้า พระและคนไหว้พระในวัด คนขายของ รถแดงและรถอื่นที่วิ่งชิดซ้ายและหยุดให้ผู้เล่น
import { Path } from './roads.js';
import { paint, RED, CARC, BIKEC } from './vehicles.js';

const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], hyp = Math.hypot;
const turn = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
/** ทิศบนแผนที่ (dx ตะวันออก, dy เหนือ) -> มุมหันของตัวละคร */
export const face = (dx, dy) => Math.atan2(dx, -dy);

const TOP = [0xe8e4da, 0x2f5f8a, 0x7a2e2e, 0x3d6b4f, 0xd8b04a, 0x24282c, 0x8fb0c4, 0xc7563c, 0xf0e2c0, 0x5b4a7a, 0xe7c9b0, 0x4a7a78], LEG = [0x2b3442, 0x4a4238, 0x6b8fb0, 0x23262a, 0x8a7a60, 0x3d4a5e], HAIR = [0x1d1613, 0x231a16, 0x2a211c, 0x4a3a30];
const SKIN = [0xd9a680, 0xc98f68, 0xe0b18c, 0xb77f5a], SIN = [0x7a2440, 0x2f4a6b, 0x5a2f6b, 0x8a3a1f, 0x2f5a44], FAIR = [0xeac0a0, 0xf0ceb4, 0xd9a680], BLOND = [0x7a4a2a, 0xb08a50, 0x33261e, 0x8a8078];
const LOOK = {
  man: () => ({ 0: [pick(SKIN), -1], 1: pick2(HAIR), 2: [pick(TOP), Math.random() < .25 ? .1 : 0], 3: pick2(LEG) }),
  woman: () => Math.random() < .45 ? { 0: [pick(SKIN), -1], 1: pick2(HAIR), 2: pick2([0xf0e6d8, 0xe8d8c0, 0xf4efe6, 0xd9c2c8]), 3: [pick(SIN), .5], 9: pick2([0xc9962f, 0x8a5a2b]) } : { 0: [pick(SKIN), -1], 1: pick2(HAIR), 2: [pick(TOP), Math.random() < .3 ? .3 : 0], 3: pick2(LEG) },
  guest: () => ({ 0: [pick(FAIR), -1], 1: pick2(BLOND), 2: [pick([0xe7c9b0, 0xf0ebe0, 0x8fb0c4, 0xd9a02b, 0x7fae8a]), pick([0, .1, .3])], 3: pick2([0x6b8fb0, 0x8a7a60, 0xb0a288, 0x4a5a6a]) }),
  monk: () => ({ 0: [pick(SKIN), -1], 1: [0x3a3230, 0], 2: [0xd9771e, 0], 3: [0xd9771e, 0], 8: [0xb85f16, 0] }),
  vendor: () => ({ 0: [pick(SKIN), -1], 2: [pick([0xc7563c, 0x3d6b8a, 0xd8b04a, 0x7a9a5a]), .3], 8: pick2([0x2f6b4a, 0x8a2f2a, 0x2f4a6b]) }),
  rider: () => ({ 0: [pick(SKIN), -1], 1: pick2(HAIR), 2: pick2(TOP), 3: pick2(LEG) }),
};
const pick2 = a => [pick(a), 0];

// ขนาดรถ (ครึ่งยาว, ครึ่งกว้าง) และความเร็ว
const CAR = { songthaew: [2.5, .92, 6.6], sedan: [2.2, .86, 7.8], pickup: [2.5, .90, 7.4], bike: [1.0, .34, 7.6], tuktuk: [1.45, .66, 5.8] };

export class Life {
  constructor({ world, roads, people, temples, carts, count }) {
    Object.assign(this, { world, roads, people, count });
    this.walkers = []; this.cars = []; this.halls = []; this.stalls = []; this.lanes = new Map(); this.clock = 0; this.first = true;
    this.temples = temples.filter(t => t.t !== 'hotrai').map(t => ({ t, on: null }));
    this.carts = carts.map(([x, y, a], i) => ({ x, y, a, on: null, car: { kind: 'cart', x, y, a: a + Math.PI / 2, rgb: paint([0xc7563c, 0x2f7f86, 0xd9a02b, 0x3d6b4f, 0x2f4a8a][i % 5]), acc: 0 } }));
    this.kings = [-1.55, 0, 1.55].map((d, i) => people.add({ model: 'king', x: KINGS.x, z: -(KINGS.y + d), y: KINGS.h, g: KINGS.h, a: face(1, 0), s: 1.5 + (i === 1 ? .04 : 0), look: { 0: BRONZE, 1: BRONZE, 2: BRONZE, 3: BRONZE, 4: BRONZE, 5: BRONZE, 6: BRONZE, 7: BRONZE, 8: BRONZE, 9: BRONZE, 10: BRONZE }, noShadow: true, phase: .3 * i }));
    this.list = []; this.carList = []; this.honk = () => {}; this.wind = 0;
  }
  person(model, x, y, a, o = {}) { const h = this.world.height(x, y); return this.people.add({ model, x, z: -y, y: h, g: h, a, s: model === 'monk' ? 1 : rand(.93, 1.04), look: (LOOK[model === 'player' ? 'man' : model] || LOOK.man)(), ...o }); }

  // ---------------------------------------------------------------- คนเดินถนน
  side(e, dir, s) { return s * dir > 0 ? e.r : e.l; }                             // ระยะทางเดินด้านขวา (s=1) หรือซ้าย (s=-1) ของทิศเดิน
  spawnWalker(P, C) {
    const L = [...this.roads.around(P.x, P.y, 3)];
    for (let k = 0; k < 14; k++) {
      const e = pick(L); if (!e || e.len < 6 || !(e.l || e.r)) continue;
      const dir = Math.random() < .5 ? 1 : -1, s = this.side(e, dir, 1) ? (this.side(e, dir, -1) && Math.random() < .5 ? -1 : 1) : -1, off = this.side(e, dir, s); if (!off) continue;
      const path = new Path(); for (const q of this.roads.offset(e, dir, s * off)) path.push(q[0], q[1]);
      const at = rand(0, path.len * .8), [x, y] = path.at(at), d = hyp(x - P.x, y - P.y);
      if (d < (this.first ? 9 : 38) || d > this.count.reach || !this.world.inPlay(x, y) || this.world.blocked(x, y, .24)) continue;
      if (!this.first && d < 85 && (x - C.x) * C.fx + (y - C.y) * C.fy > d * .35) continue;             // อย่าโผล่ต่อหน้า
      const r = Math.random(), model = r < .03 ? 'monk' : r < .38 ? 'man' : r < .72 ? 'woman' : 'guest', p = this.person(model, x, y, 0); if (!p) return;
      const w = { p, x, y, h: p.y, path, s: at, v: rand(.95, 1.45), e, dir, node: dir > 0 ? e.b : e.a, stuck: 0, pause: 0, greet: 0 };
      const q = path.at(at + 1); p.a = face(q[0] - x, q[1] - y); p.v = w.v; this.walkers.push(w); return;
    }
  }
  onward(w) {
    if (w.loop) { for (const q of w.loop) w.path.push(q[0], q[1]); return; }
    const end = w.path.p.at(-1), all = this.roads.at[w.node]; let best = null, bs = 1e9;
    for (const e of all) {
      if (e === w.e && all.length > 1) continue;
      const dir = e.a === w.node ? 1 : -1, to = this.roads.P[dir > 0 ? e.b : e.a]; if (!this.world.inPlay(to[0], to[1])) continue;
      for (const s of [1, -1]) { const off = this.side(e, dir, s); if (!off) continue; const q = this.roads.offset(e, dir, s * off), sc = hyp(q[0][0] - end[0], q[0][1] - end[1]) + Math.random() * 11 + (e.main || e.foot ? 0 : 2.5); if (sc < bs) { bs = sc; best = [e, dir, q]; } }
    }
    if (!best) { const dir = -w.dir, s = this.side(w.e, dir, 1) ? 1 : -1; best = [w.e, dir, this.roads.offset(w.e, dir, s * this.side(w.e, dir, s))]; }
    [w.e, w.dir] = best; w.node = w.dir > 0 ? w.e.b : w.e.a;
    for (const q of best[2]) w.path.push(q[0], q[1]);
  }
  walk(w, dt, P) {
    const p = w.p, ax = P.x - w.x, ay = P.y - w.y, ad = hyp(ax, ay) || 1;
    if (w.greet > 0) {                                                            // รับไหว้
      w.greet -= dt; p.v += (0 - p.v) * Math.min(1, dt * 9); p.a += turn(p.a, face(ax, ay)) * Math.min(1, dt * 7); p.wai += ((w.greet > .5 && w.greet < 2.1 ? 1 : 0) - p.wai) * Math.min(1, dt * 8); p.turn *= 1 - Math.min(1, dt * 5); return;
    }
    p.wai *= 1 - Math.min(1, dt * 8);
    if (w.path.len - w.s < 6) this.onward(w);
    const q = w.path.at(w.s + 1), dx = q[0] - w.x, dy = q[1] - w.y, d = hyp(dx, dy) || 1; let ux = dx / d, uy = dy / d, v = w.v;
    if (ad < 1.5 && (ax * ux + ay * uy) / ad > .1) { const sd = ux * ay - uy * ax > 0 ? 1 : -1, k = (1.5 - ad) * 1.6; ux += uy * sd * k; uy -= dx / d * sd * k; const m = hyp(ux, uy); ux /= m; uy /= m; if (ad < .7) v *= .4; }     // หลบผู้เล่น
    const st = v * dt, [nx, ny] = this.world.move(w.x, w.y, ux * st, uy * st, .2), mv = hyp(nx - w.x, ny - w.y);
    if (d < 2.2) w.s += st;
    if (mv < st * .35) { w.stuck += dt; if (w.stuck > .7) w.s += st * 2.2; } else w.stuck = Math.max(0, w.stuck - dt * .5);
    w.x = nx; w.y = ny; p.x = nx; p.z = -ny; p.v += (mv / Math.max(dt, .001) - p.v) * Math.min(1, dt * 6);
    if (mv > st * .2) p.a += turn(p.a, face(ux, uy)) * Math.min(1, dt * 5);
    const g = this.world.height(nx, ny); w.h += (g - w.h) * Math.min(1, dt * 9); p.y = w.h; p.g = g;
    const look = ad < 4 && P.v < 1 ? Math.max(-55, Math.min(55, turn(p.a, face(ax, ay)) * -57.3)) : 0; p.turn += (look - p.turn) * Math.min(1, dt * 3);
    if (w.path.p.length > 60) w.path.trim(w.s - 4);
  }

  // ---------------------------------------------------------------- ในวัด
  openHall(o) {
    const { t } = o, c = Math.cos(t.a), s = Math.sin(t.a), F = (u, v) => [t.x + c * u - s * v, t.y + s * u + c * v], ok = (x, y) => this.world.inPlay(x, y) && !this.world.blocked(x, y, .35) && this.world.kind(x, y) !== 1, L = o.on = [];
    const put = (model, u, v, au, av, ex) => { const [x, y] = F(u, v); if (!ok(x, y)) return; const p = this.person(model, x, y, face(c * au - s * av, s * au + c * av)); if (p) L.push({ p, t: rand(0, 9), ...ex }); };
    const n = this.count.hall;
    if (t.k === 'viharn') {
      const f = t.l / 2 + 2.6;
      if (n > 0) put(pick(['woman', 'man']), f + 1.6, rand(-.9, -.4), -1, 0, { wai: 1 });
      if (n > 1) put(pick(['woman', 'guest']), f + 1.7, rand(.5, 1.1), -1, 0, { wai: 1 });
      if (n > 2) put('guest', f + rand(7, 11), rand(-4, 4), -1, rand(-.1, .1), { see: 1, hold: 1 });
      if (n > 3) put(pick(['guest', 'man']), f + rand(5, 9), rand(-6, 6), -1, rand(-.4, .4), { see: 1 });
    }
    if (n > 1 && (t.k === 'chedi' || Math.random() < .5)) {                       // เดินเวียนขวารอบเจดีย์/วิหาร
      const m = t.k === 'chedi' ? 3 : 4.2, l = t.l / 2 + m, w = t.w / 2 + m, R = [[-l, w], [l + (t.k === 'viharn' ? 2 : 0), w], [l + (t.k === 'viharn' ? 2 : 0), -w], [-l, -w]].map(q => F(...q)), pts = [];
      let bad = 0; for (let i = 0; i < 4; i++) { const a = R[i], b = R[(i + 1) % 4], k = Math.ceil(hyp(b[0] - a[0], b[1] - a[1]) / 2.5); for (let j = 0; j < k; j++) { const x = a[0] + (b[0] - a[0]) * j / k, y = a[1] + (b[1] - a[1]) * j / k; pts.push([x, y]); if (!ok(x, y)) bad++; } }
      if (bad < pts.length * .12) {
        const go = ['monk', ...(t.k === 'chedi' ? ['woman', 'man'] : [])].slice(0, n), from = Math.floor(rand(0, pts.length)), loop = [...pts.slice(from), ...pts.slice(0, from)];
        go.forEach((model, i) => { const path = new Path(); for (const q of loop) path.push(q[0], q[1]); const s0 = 8 - i * 1.7, [x, y] = path.at(s0); if (this.world.blocked(x, y, .24)) return; const p = this.person(model, x, y, 0); if (p) { const w = { p, x, y, h: p.y, path, s: s0, v: .92, loop, stuck: 0, greet: 0, hall: o }; if (i) p.wai = .6; this.walkers.push(w); } });
      }
    }
  }
  closeHall(o) { for (const v of o.on) this.people.remove(v.p); o.on = null; for (const w of this.walkers) if (w.hall === o) w.gone = true; }
  openCart(o) {
    const s = Math.sin(o.a), c = Math.cos(o.a), L = o.on = [], v = this.person('vendor', o.x + s * .98, o.y - c * .98, face(-s, c)); if (v) L.push({ p: v, t: rand(0, 9), sell: 1 });
    if (this.count.hall > 1 && Math.random() < .7) { const x = o.x - s * 1.15 + c * rand(-.4, .4), y = o.y + c * 1.15 + s * rand(-.4, .4); if (!this.world.blocked(x, y, .24)) { const p = this.person(pick(['guest', 'woman', 'man']), x, y, face(s, -c)); if (p) L.push({ p, t: rand(0, 9), see: 1 }); } }
  }
  idle(v, dt, P) {
    const p = v.p; v.t += dt; p.v = 0;
    const ax = P.x - p.x, ay = P.y + p.z, ad = hyp(ax, ay) || 1;
    if (v.greet > 0) { v.home ??= p.a; v.greet -= dt; p.a += turn(p.a, face(ax, ay)) * Math.min(1, dt * 7); p.hold = 0; p.wai += ((v.greet > .5 && v.greet < 2.1 ? 1 : 0) - p.wai) * Math.min(1, dt * 8); return; }
    if (v.home !== undefined) { p.a += turn(p.a, v.home) * Math.min(1, dt * 3); if (Math.abs(turn(p.a, v.home)) < .02) v.home = undefined; }
    const c = v.t % 14; p.wai += ((v.wai && c < 7 ? 1 : 0) - p.wai) * Math.min(1, dt * 5);
    p.hold = v.hold ? (c > 3 && c < 11 ? .8 : 0) * .3 + (p.hold || 0) * .7 : v.sell ? (Math.sin(v.t * 1.3) > .2 ? .45 : .2) * .1 + (p.hold || 0) * .9 : 0;
    const look = ad < 3.5 ? Math.max(-60, Math.min(60, turn(p.a, face(ax, ay)) * -57.3)) : v.see ? Math.sin(v.t * .4) * 22 : 0; p.turn += (look - p.turn) * Math.min(1, dt * 3); p.nod = v.see && ad > 3.5 ? -7 : 0;
  }

  // ---------------------------------------------------------------- รถวิ่ง
  /** แนวเลนที่รถผ่านได้จริง (ไม่เบียดรถจอด เสา รั้ว) ของถนนหนึ่งเส้นตามทิศ dir */
  lane(e, dir, bike) {
    const k = e.id * 4 + (dir > 0 ? 2 : 0) + (bike ? 1 : 0); let L = this.lanes.get(k); if (L) return L;
    const w = e.w, R = bike ? .5 : 1.0, o = e.one ? (w >= 9 ? [-w / 4, w / 5, 0] : w > 6 ? [-.6, 0, .6] : [0, -.4, .4]) : [-w / 4, -w / 4 + .35, -w / 4 + .7, -w / 8, 0]; L = [];
    for (const off of bike ? [Math.min(-.7, -w / 2 + 1.3), ...o] : o) {
      const q = this.roads.offset(e, dir, off), P = new Path(); for (const p of q) P.push(p[0], p[1]); if (P.p.length < 2) continue;
      let bad = 0; for (let s = Math.min(1.5, P.len / 2); s < P.len - 1; s += 1.8) { const [x, y] = P.at(s); if (this.world.blocked(x, y, R)) bad++; }
      if (!bad) { L.push(P.p); if (!e.one || w < 9) break; }
    }
    this.lanes.set(k, L); return L;
  }
  choices(node, from, dir, bike, prev) {
    const o = [];
    for (const e of this.roads.at[node]) {
      if (!e.veh || e === prev || e.a === e.b) continue; const d = e.a === node ? 1 : -1; if (e.one && e.one !== d) continue;
      const L = this.lane(e, d, bike); if (!L.length) continue; const q = pick(L), m = hyp(q[1][0] - q[0][0], q[1][1] - q[0][1]) || 1, dot = dir ? (dir[0] * (q[1][0] - q[0][0]) + dir[1] * (q[1][1] - q[0][1])) / m : 1;
      if (dot < -.55) continue;
      o.push([(e.main ? 3 : .6) * (dot > .8 ? 2.4 : 1), e, d, q]);
    }
    return o;
  }
  spawnCar(P, C) {
    const L = [...this.roads.around(P.x, P.y, 4)].filter(e => e.veh && e.len > 12);
    for (let k = 0; k < 10; k++) {
      const e = pick(L); if (!e || (!e.main && Math.random() < .75)) continue; const dir = e.one || (Math.random() < .5 ? 1 : -1), r = Math.random();
      const kind = r < .2 ? 'songthaew' : r < .42 ? 'sedan' : r < .6 ? 'pickup' : r < .95 ? 'bike' : 'tuktuk', bike = kind === 'bike', Q = this.lane(e, dir, bike); if (!Q.length) continue;
      const q = pick(Q), mid = q[q.length >> 1], d = hyp(mid[0] - P.x, mid[1] - P.y); if (d < (this.first ? 25 : 70) || d > this.count.far - 20) continue;
      if (!this.first && d < 170 && (mid[0] - C.x) * C.fx + (mid[1] - C.y) * C.fy > d * .4) continue;
      if (this.cars.some(o => hyp(o.x - mid[0], o.y - mid[1]) < 16)) continue;
      const path = new Path(), c = { kind, path, s: 0, v: 5, e, dir, node: dir > 0 ? e.b : e.a, tail: q, bike, id: Math.random(), wait: 0, go: 0, x: mid[0], y: mid[1], h: 0, a: 0, acc: 0, folk: null, vmax: CAR[kind][2] * rand(.88, 1.12), rgb: paint(kind === 'songthaew' ? RED : kind === 'tuktuk' ? pick([0x1f5fa8, 0x2f8a4a, 0xd9a02b]) : pick(bike ? BIKEC : CARC)) };
      this.extend(c); if (path.len < 8) continue; c.s = Math.min(path.len * .5, 12 + Math.random() * 20); this.pose(c); this.cars.push(c); return;
    }
  }
  /** ต่อเส้นทางรถไปถนนถัดไป โค้งมุมให้ลื่น */
  extend(c) {
    for (let n = 0; n < 8 && !c.end && c.path.len - c.s < 55; n++) {
      const A = c.tail, z = A.length - 1, m = hyp(A[z][0] - A[z - 1][0], A[z][1] - A[z - 1][1]) || 1, u = [(A[z][0] - A[z - 1][0]) / m, (A[z][1] - A[z - 1][1]) / m];
      let o = this.choices(c.node, null, u, c.bike, c.e); const good = o.filter(q => this.choices(q[2] > 0 ? q[1].b : q[1].a, null, null, c.bike, q[1]).length); if (good.length) o = good;
      if (!o.length) { for (const q of A) c.path.push(q[0], q[1]); c.end = true; return; }
      let r = Math.random() * o.reduce((s, q) => s + q[0], 0), k = 0; while (k < o.length - 1 && (r -= o[k][0]) > 0) k++;
      const [, e, d, B] = o[k], cut = (L, len) => { const P = new Path(); for (const q of L) P.push(q[0], q[1]); const s = Math.max(.01, P.len - len), out = P.p.filter((_, i) => P.s[i] < s - .05); out.push(P.at(s)); return [out, P.len]; };
      const lA = A.reduce((s, q, i) => i ? s + hyp(q[0] - A[i - 1][0], q[1] - A[i - 1][1]) : 0, 0), lB = B.reduce((s, q, i) => i ? s + hyp(q[0] - B[i - 1][0], q[1] - B[i - 1][1]) : 0, 0), mB = hyp(B[1][0] - B[0][0], B[1][1] - B[0][1]) || 1, w = [(B[1][0] - B[0][0]) / mB, (B[1][1] - B[0][1]) / mB];
      const dot = u[0] * w[0] + u[1] * w[1], R = 1.5 + 4 * (1 - Math.max(0, dot)) + (c.e.w + e.w) * .12, [head] = cut(A, Math.min(R, lA * .45)), rev = cut([...B].reverse(), Math.min(R, lB * .45))[0].reverse(), a = head.at(-1), b = rev[0];
      for (const q of head) c.path.push(q[0], q[1]);
      const cr = u[0] * w[1] - u[1] * w[0]; let ctl = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      if (Math.abs(cr) > .12) { const t = ((b[0] - a[0]) * w[1] - (b[1] - a[1]) * w[0]) / cr; if (t > 0 && t < 16) ctl = [a[0] + u[0] * t, a[1] + u[1] * t]; }
      for (let i = 1; i < 8; i++) { const t = i / 8, s = 1 - t; c.path.push(s * s * a[0] + 2 * s * t * ctl[0] + t * t * b[0], s * s * a[1] + 2 * s * t * ctl[1] + t * t * b[1]); }
      c.tail = rev; c.e = e; c.dir = d; c.node = d > 0 ? e.b : e.a;
    }
  }
  pose(c) { const k = CAR[c.kind][0] * .6, f = c.path.at(c.s + k), b = c.path.at(Math.max(0, c.s - k)); c.x = (f[0] + b[0]) / 2; c.y = (f[1] + b[1]) / 2; const dx = f[0] - b[0], dy = f[1] - b[1]; if (hyp(dx, dy) > .05) c.th = Math.atan2(dy, dx); c.a = (c.th || 0) + Math.PI / 2; }
  drive(c, dt, P) {
    this.extend(c);
    const f = [Math.cos(c.th), Math.sin(c.th)], [hl, hw] = CAR[c.kind], A = c.path.at(c.s + hl + 1), B = c.path.at(c.s + hl + 3), D = c.path.at(c.s + hl + 9), E = c.path.at(c.s + hl + 11);
    const m1 = hyp(B[0] - A[0], B[1] - A[1]) || 1, m2 = hyp(E[0] - D[0], E[1] - D[1]) || 1, bend = Math.min(((B[0] - A[0]) * (E[0] - D[0]) + (B[1] - A[1]) * (E[1] - D[1])) / m1 / m2, (f[0] * (B[0] - A[0]) + f[1] * (B[1] - A[1])) / m1);
    let v = Math.min(c.vmax * (c.e.main ? 1 : .66), 2.5 + 7 * Math.max(0, bend) ** 5), stop = false;
    const ahead = (x, y, r) => { const dx = x - c.x, dy = y - c.y, l = dx * f[0] + dy * f[1], s = Math.abs(dx * f[1] - dy * f[0]); return l > 0 && s < hw + r && l; };
    const pa = ahead(P.x, P.y, .75); if (pa && pa < hl + 2.2 + c.v * 1.15) { v = Math.min(v, Math.max(0, (pa - hl - 1.4) * .8)); stop = pa < hl + 2.6; }
    if (c.go > 0) c.go -= dt; else for (const o of this.cars) {
      if (o === c) continue; const oh = CAR[o.kind][0], q = ahead(o.x, o.y, CAR[o.kind][1] + .15); if (!q || q > hl + oh + 2 + c.v * 1.3) continue;
      const same = Math.cos(o.th - c.th); if (same < -.5 || (same < .5 && o.id < c.id && q > hl + oh * .5)) continue;                              // สวนเลน หรือทางแยกที่เรามีสิทธิ์ไปก่อน
      v = Math.min(v, Math.max(0, (q - hl - oh - .8) * .9));
    }
    if (c.end) v = Math.min(v, Math.max(0, (c.path.len - c.s - hl) * .8));
    if (v < .3 && c.v < .5) { c.wait += dt; if (stop) { if (c.wait > 2.2 && !c.beep) { c.beep = 1; this.honk(c); } } else if (c.wait > 3.5 + c.id * 3) { c.go = 3; c.wait = 0; } } else { c.wait = 0; if (c.v > 2) c.beep = 0; }
    c.v += Math.max(-7.5 * dt, Math.min(2.4 * dt, v - c.v)); c.s += c.v * dt; this.pose(c);
    if (c.path.p.length > 90) c.path.trim(c.s - 8);
  }
  /** คนขี่มอเตอร์ไซค์ คนขับตุ๊กตุ๊ก และผู้โดยสารรถแดง */
  board(c) {
    const sit = (model, lx, ly, y, da, o = {}) => { const p = this.people.add({ model, x: c.x, z: -c.y, y: 0, a: 0, sit: 1, s: .96, look: LOOK.rider(), noShadow: c.kind !== 'bike', ...o }); return p && { p, lx, ly, y, da }; }, L = [], who = () => pick(['man', 'woman', 'guest']);
    if (c.kind === 'bike') { L.push(sit(pick(['man', 'man', 'woman']), 0, -.30, -.12, 0)); if (Math.random() < .28) L.push(sit(pick(['woman', 'man']), 0, -.72, -.09, 0)); }
    if (c.kind === 'tuktuk') { L.push(sit('man', 0, .30, -.22, 0)); if (Math.random() < .6) L.push(sit('guest', -.28, -.72, -.22, 0), sit('guest', .28, -.72, -.22, 0)); }
    if (c.kind === 'songthaew') for (const [x, y] of [[.60, -.95], [-.60, -1.30], [.60, -1.75], [-.60, -2.0]]) if (Math.random() < .55) L.push(sit(who(), x, y, .10, x > 0 ? 1 : -1));
    c.folk = L.filter(Boolean);
  }
  seat(c) {
    const f = Math.cos(c.th), g = Math.sin(c.th);
    for (const r of c.folk) { r.p.x = c.x + f * r.ly + g * r.lx; r.p.z = -(c.y + g * r.ly - f * r.lx); r.p.y = r.y; r.p.g = 0; const dx = r.da ? -r.da * g : f, dy = r.da ? r.da * f : g; r.p.a = face(dx, dy); r.p.v = 0; }
  }
  /** กันผู้เล่นทะลุตัวรถที่กำลังวิ่ง: คืนตำแหน่งใหม่ */
  push(x, y, R = .3) {
    for (const c of this.cars) {
      const dx = x - c.x, dy = y - c.y; if (Math.abs(dx) > 4 || Math.abs(dy) > 4) continue;
      const f = Math.cos(c.th), g = Math.sin(c.th), l = dx * f + dy * g, s = -dx * g + dy * f, [hl, hw] = CAR[c.kind], ex = hl + R - Math.abs(l), ey = hw + R - Math.abs(s);
      if (ex > 0 && ey > 0) { if (ey < ex) { const k = ey * (s < 0 ? -1 : 1); x -= g * k; y += f * k; } else { const k = ex * (l < 0 ? -1 : 1); x += f * k; y += g * k; } }
    }
    return [x, y];
  }
  /** ผู้เล่นไหว้: คนใกล้ ๆ รับไหว้ */
  greet(P) { let n = 0; const near = (x, y) => hyp(x - P.x, y - P.y) < 4.6; for (const w of this.walkers) if (near(w.x, w.y) && !(w.greet > 0) && w.p.model !== 'monk') { w.greet = 2.6; n++; } for (const o of [...this.temples, ...this.carts]) for (const v of o.on || []) if (near(v.p.x, -v.p.z) && !(v.greet > 0)) { v.greet = 2.6; n++; } return n; }

  update(dt, P, C) {
    const { count: N, people } = this; this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = .3;
      for (const o of this.temples) { const d = hyp(o.t.x - P.x, o.t.y - P.y) - Math.max(o.t.l, o.t.w) / 2; if (!o.on && d < N.reach * .8) this.openHall(o); else if (o.on && d > N.reach * 1.1) this.closeHall(o); }
      for (const o of this.carts) { const d = hyp(o.x - P.x, o.y - P.y); if (!o.on && d < N.reach * .8) this.openCart(o); else if (o.on && d > N.reach * 1.1) { for (const v of o.on) people.remove(v.p); o.on = null; } }
      const free = this.walkers.filter(w => !w.hall).length; for (let k = free; k < N.walk && k < free + (this.first ? 99 : 2); k++) this.spawnWalker(P, C);
      for (let k = this.cars.length, z = k + (this.first ? 99 : 2); k < N.car && k < z; k++) this.spawnCar(P, C);
      this.walkers = this.walkers.filter(w => { if (w.gone || hyp(w.x - P.x, w.y - P.y) > N.reach * 1.35) { people.remove(w.p); return false; } return true; });
      this.cars = this.cars.filter(c => { const d = hyp(c.x - P.x, c.y - P.y), out = d > N.far || (c.end && c.v < .2 && (d > 90 || (c.x - C.x) * C.fx + (c.y - C.y) * C.fy < 0)); if (!out && !c.folk && d < 85) this.board(c); if (c.folk && (out || d > 110)) { for (const r of c.folk) people.remove(r.p); c.folk = null; } return !out; });
      this.first = false;
    }
    const L = this.list; L.length = 0; const see = (p, far) => { const dx = p.x - C.x, dy = -p.z - C.y; if (dx * C.fx + dy * C.fy > -3 && dx * dx + dy * dy < far * far) L.push(p); };
    for (const w of this.walkers) { this.walk(w, dt, P); see(w.p, 130); }
    for (const c of this.cars) { this.drive(c, dt, P); if (c.folk) { this.seat(c); for (const r of c.folk) see(r.p, 110); } }
    for (const o of this.temples) if (o.on) for (const v of o.on) { this.idle(v, dt, P); see(v.p, 120); }
    for (const o of this.carts) if (o.on) for (const v of o.on) { this.idle(v, dt, P); see(v.p, 120); }
    for (const k of this.kings) if (k) see(k, 260);
    const Q = this.carList; Q.length = 0; for (const c of this.cars) Q.push(c); for (const o of this.carts) if (hyp(o.x - P.x, o.y - P.y) < 190) Q.push(o.car);
  }
  clear() { for (const w of this.walkers) this.people.remove(w.p); for (const c of this.cars) for (const r of c.folk || []) this.people.remove(r.p); for (const o of [...this.temples, ...this.carts]) if (o.on) { for (const v of o.on) this.people.remove(v.p); o.on = null; } this.walkers = []; this.cars = []; this.first = true; this.clock = 0; }
}
const BRONZE = [0x5a4630, .85];
/** แท่นอนุสาวรีย์สามกษัตริย์ หันหน้าไปทางตะวันออก */
export const KINGS = { x: 167, y: 197, h: 2.05 };
/** ศาลพญามังราย มุมสี่แยกกลางเวียง (หันหน้าลงใต้หาถนน) */
export const SHRINE = { x: 221.3, y: -16.8 };
