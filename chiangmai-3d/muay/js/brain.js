// ความคิดของศัตรู: ล้อมวง ผลัดกันเข้าตี ง้างให้เห็นก่อน ถอยตั้งหลัก และหนีเมื่อหมดใจ
import { wrap } from './anim.js';
import { FOE } from './moves.js';

const { sin, cos, min, max, hypot, atan2, PI, abs, random } = Math, rand = (a, b) => a + random() * (b - a), pick = a => a[Math.floor(random() * a.length)];
/** ชุดอาวุธของแต่ละแบบ: [ท่า, น้ำหนัก] */
export const KIT = {
  brawler: [['ejab', 3], ['hay', 3], ['hookW', 2], ['shove', 1.4], ['fkick', 1.2]], runner: [['ejab', 3], ['shove', 2], ['hookW', 1]], stick: [['stickO', 3], ['stickS', 2.4], ['fkick', .8]], knife: [['knifeT', 3], ['knifeS', 2.4], ['shove', .6]],
  boxer: [['jab', 2], ['cross', 2], ['onetwo', 2], ['kickLow', 2], ['rkick', 2.4], ['teep', 1.2], ['elbR', 1]], giant: [['grab', 2.4], ['hay', 3], ['shove', 1.6], ['fkick', 1.6]],
  nakmuay: [['jab', 1.6], ['cross', 1.6], ['hook', 1.4], ['kickMid', 2.2], ['kickHigh', 1.6], ['kickLow', 1.4], ['elbR', 1.5], ['elbSpin', .9], ['kneeR', 1.2], ['teep', 1], ['runKick', .8]], cop: [['grab', 1]],
  ape: [['aslap', 3], ['aslap2', 2.4], ['abite', 1.5], ['aleap', 1.7]], apeB: [['aslap2', 2.4], ['akick', 1.5], ['asweep', 1.7], ['aslam', 1.9], ['aleap', 1.6], ['abite', 1]],
};

export class Brain {
  constructor(F) { this.F = F; this.cool = 1.2; this.turns = 1; this.hard = 1; }
  /** ให้ f เริ่มคิดเอง: style = ชุดอาวุธ */
  join(f, style = 'brawler', o = {}) { f.ai = { style, kit: KIT[style], st: 'ring', t: rand(.2, 1), side: random() < .5 ? 1 : -1, r: rand(2.3, 3.1), slot: random() * 6.28, last: '', combo: 0, brave: 1, ...o }; f.aware = true; return f; }
  weigh(f, d) { const M = f.ai.moves; if (M && !(f.ai.wait > 0)) { const m = pick(M.length > 1 ? M.filter(id => id !== f.ai.big) : M); return '@' + m; } const L = f.ai.kit.filter(q => q[0] !== f.ai.last || f.ai.kit.length < 3); let s = L.reduce((a, q) => a + q[1], 0) * random(); for (const q of L) if ((s -= q[1]) <= 0) return q[0]; return L[0][0]; }
  update(dt) {
    const F = this.F, H = F.hero; if (!H) return; const gang = F.list.filter(f => f.ai && f.aware && f.alive && !f.ai.off); this.cool -= dt; let busy = 0; for (const f of gang) if (f.ai.st === 'go' || f.s === 'atk' || f.s === 'wind') busy++; const down = !H.alive || F.peace || this.quiet;
    // หัวหน้าแก๊งที่เพิ่งหลุดจากชุดหมัด สวนกลับทันที
    const eg = gang.find(f => f.ai.eager && f.s === 'free'); if (eg && !busy && !down && !F.gap && !F.pairs.length) { eg.ai.eager = false; eg.ai.st = 'go'; eg.ai.t = 3; eg.ai.mv = this.weigh(eg); busy++; }
    // แจกตาเข้าตี
    if (this.cool <= 0 && busy < this.turns && !down && !F.gap && !F.pairs.length && H.s !== 'down' && H.s !== 'rise') { const L = gang.filter(f => f.ai.st === 'ring' && f.s === 'free' && f.ai.t <= 0 && f.dist(H) < 7 && !(f.ai.fear > 0)); if (L.length) { L.sort((a, b) => a.dist(H) + a.ai.wait0 * -.2 - b.dist(H) + b.ai.wait0 * .2); const f = L[0]; f.ai.st = 'go'; f.ai.t = 3; f.ai.mv = this.weigh(f); this.cool = rand(.55, 1.25) / this.hard / (gang.length > 3 ? 1.15 : 1); } }
    const p = F.pairs.find(p => !p.freed && (p.A === H || p.V === H)); for (const f of gang) if (p && f !== p.A && f !== p.V && f.s === 'free') this.clear(f, p, H, dt, gang); else this.think(f, H, dt, gang, down);
  }
  think(f, H, dt, gang, down) {
    const F = this.F, A = f.ai, d = f.dist(H), w = f.want; A.t -= dt; if (A.wait > 0) A.wait -= dt; A.fear = max(0, (A.fear || 0) - dt); A.wait0 = (A.wait0 || 0) + dt; f.arm(d < 9 && !A.fear); f.lookAt(H); w.x = w.z = 0; w.face = atan2(H.x - f.x, H.z - f.z);
    if (f.s === 'block') { A.guard -= dt; if (A.guard <= 0) { if (f.riposte) { f.riposte = 0; this.hitBack(f, H); } else f.settle(.18); } return; } if (f.s !== 'free') { if (f.s === 'hurt' || f.s === 'down' || f.s === 'stag') { A.st = 'ring'; A.t = rand(.3, .8) / this.hard; A.combo = 0; } return; }
    // มีกำแพงกั้น: เดินอ้อมตามทางจริงมาหา (ถ้าตัวเอกหลบในวัด ยืนรอข้างนอก)
    if ((A.look = (A.look ?? random() * .5) - dt) <= 0) { A.look = rand(.45, .75); A.shut = d > 2.2 && d < 60 && !!this.nav && !this.nav.S.world.open([f.x, -f.z], [H.x, -H.z], .15); }
    if (A.shut && d > 2.2 && !f.beast) { if (!down) this.nav.go(f, H.x, H.z, d > 5 ? 3.9 : 2.4, dt, 1.2); return; }
    if (down) { this.ring(f, H, dt, gang, 1.4); return; } if (A.fear > 0) { this.step(f, -1, 0, 2.1, H); return; }
    // กันเมื่อเห็นตัวเอกออกอาวุธใส่
    if (H.s === 'atk' && H.mv?.T === f && H.st < .10 && d < 2 && !A.seen) { A.seen = true; if (random() < (f.guard || 0) * (f.brk / f.brkMax * .5 + .5)) { f.act('st.block', 'block', { blend: .10 }); A.guard = rand(.45, .9); return; } if (random() < (f.agile || 0) && d > .9) { const s = random() < .5; f.act(s ? 'dodgeL' : 'dodgeB', 'dodge', { blend: .08 }); f.dodging = true; f.onEnd = q => { q.dodging = false; q.settle(.2); }; return; } } if (H.s !== 'atk') A.seen = false; else if (H.st < .03) A.seen = false;
    if (A.st === 'go') {
      if (A.mv[0] === '@') { const id = A.mv.slice(1), D = F.gapOf(id, f, H); if (A.t <= 0) { A.st = 'ring'; A.t = rand(.4, 1); return; } if (H.s === 'pair' || H.s === 'clinch' || H.safe > 0 || H.s === 'down') { this.ring(f, H, dt, gang, 1); return; } if (d > D + .55) { this.step(f, 1, 0, d > 4 ? 4.2 : f.quick || 2.3, H); return; } if (abs(f.angle(H)) > .6) return; A.big = id; A.last = A.mv; A.wait = A.rest * rand(.85, 1.2); A.st = 'ring'; A.t = rand(.9, 1.8) / this.hard; F.wind(f, H, id, F.beat.lv.wind); return; }
      const R = F.reach(A.mv, f.beast ? f.a : null), far = R.z * f.a.sc + .16; if (A.t <= 0) { A.st = 'ring'; A.t = rand(.4, 1); return; } if (H.s === 'pair' || H.s === 'clinch') { this.ring(f, H, dt, gang, 1); return; }
      if (d > far + .28) { this.step(f, 1, 0, d > 4 ? 4.2 : f.quick || 2.3, H); return; } if (abs(f.angle(H)) > .5) return; this.swing(f, H, A.mv); return;
    }
    this.ring(f, H, dt, gang, 1);
  }
  /** มีคนกำลังออกท่าแม่ไม้: ถอยออกจากวงและไม่ยืนบังกล้อง */
  clear(f, p, H, dt, gang) {
    const mx = (p.A.x + p.V.x) / 2, mz = (p.A.z + p.V.z) / 2, w = f.want; let x = f.x - mx, z = f.z - mz, d = hypot(x, z) || 1, vx = 0, vz = 0; f.ai.st = 'ring'; f.ai.t = max(f.ai.t - dt, .5); f.lookAt(H); if (d < 2.7) { const k = (2.7 - d) * 2.6; vx += x / d * k; vz += z / d * k; }
    if (this.eye) { const s = sin(this.eye), c = cos(this.eye), t = -(x * s + z * c), l = x * c - z * s; if (t > 0 && t < 4.2 && abs(l) < 1.25) { const k = (1.4 - abs(l)) * 2.4 * (l < 0 ? -1 : 1); vx += c * k; vz -= s * k; } } const v = hypot(vx, vz); w.x = vx; w.z = vz; if (v > 3.2) { w.x *= 3.2 / v; w.z *= 3.2 / v; } if (v < .3) w.x = w.z = 0; w.face = atan2(mx - f.x, mz - f.z);
  }
  swing(f, H, mv) { const A = f.ai, m = FOE[mv] || FOE.hay; f.attack(mv, H, { lunge: f.boss ? .7 : .45, rate: (f.speed || 1) * (this.hard > 1 ? 1.06 : 1) }); f.mv.out = f.a.clip.T * .92; f.a.feel(.7); A.last = mv; A.wait0 = 0; f.tell = m.tell; this.F.emit('tell', f, m.tell, mv, f.mv.c.main?.t || .4); f.onEnd = null; A.st = 'after'; A.t = 9; A.combo = random() < (f.combo2 || 0) ? A.combo + 1 : 0; const back = () => { A.st = A.combo > 0 && A.combo < 4 ? 'go' : 'ring'; A.mv = this.weigh(f); A.t = A.st === 'go' ? 1.2 : rand(.7, 1.7) / this.hard; }; const old = f.settle; f.settle = b => { f.settle = old; back(); f.settle(b); }; const act = f.act; f.act = (...a) => { f.act = act; f.settle = old; if (A.st === 'after') { A.st = 'ring'; A.t = rand(.5, 1.2); } return f.act(...a); }; }
  hitBack(f, H) { f.settle(.08); this.swing(f, H, pick(['elbR', 'cross', 'kneeR'])); }
  /** เดินเทียบกับเป้า: a = เข้าหา(+)/ถอย(-), b = วนข้าง */
  step(f, a, b, v, H) { const y = atan2(H.x - f.x, H.z - f.z), s = sin(y), c = cos(y), m = hypot(a, b) || 1; f.want.x = (s * a + c * b) / m * v; f.want.z = (c * a - s * b) / m * v; f.want.face = y; }
  ring(f, H, dt, gang, k) {
    const A = f.ai, d = f.dist(H); if ((A.turn = (A.turn || 0) - dt) <= 0) { A.turn = rand(1.4, 3.4); A.go = random() < .62 ? (random() < .5 ? 1 : -1) : 0; if (random() < .1 && d > 2.2 && !f.boss && f.s === 'free' && f.stance === 'brawl') { f.act('taunt', 'taunt', { blend: .25 }); this.F.emit('taunt', f); return; } }
    // เว้นระยะจากพวกเดียวกัน
    let px = 0, pz = 0; for (const o of gang) if (o !== f) { const e = f.dist(o); if (e < 1.7 && e > .01) { const q = (1.7 - e) / e; px += (f.x - o.x) * q; pz += (f.z - o.z) * q; } } const r = A.r * k * (gang.length > 3 ? 1.2 : 1), e = d - r, a = abs(e) > .28 ? Math.sign(e) * min(1, abs(e)) : 0, v = d > 6 ? 4 : d > 4 ? 2.6 : abs(a) > .05 ? 1.5 : A.go ? 1.0 : 0; if (v || hypot(px, pz) > .3) { this.step(f, a || .0001, A.go * (abs(a) > .6 ? .25 : .8), max(v, .9), H); f.want.x += px * 1.3; f.want.z += pz * 1.3; } if (f.stuck > .5) { A.go = -(A.go || 1); f.stuck = 0; }
  }
  /** ข่มขวัญ: ตัวเล็กผงะถอย */
  scare(x, z, r, t) { for (const f of this.F.list) if (f.ai && f.alive && !f.boss && hypot(f.x - x, f.z - z) < r) { f.ai.fear = t * rand(.7, 1.2); f.ai.st = 'ring'; } }
}
