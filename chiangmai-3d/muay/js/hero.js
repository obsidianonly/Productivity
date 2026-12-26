// ตัวเอก: แปลงการกดปุ่ม 6 ปุ่มเป็นท่า ต่อท่าให้ไหล และจับลำดับปุ่มของท่าพิเศษที่ปลดล็อกแล้ว
import { wrap } from './anim.js';
import { BASIC, CHAIN, AFTER, SKILLS, SKILL, HEAVY_NO } from './moves.js';

const { sin, cos, min, max, hypot, atan2, abs } = Math;
const HIT = new Set(['p', 'k', 'n', 'e']), WAIT = .55;                        // ปุ่มที่กดไว้ก่อนรอได้นานเท่านี้ (วินาที)

export class Hero {
  /** own(id) = ปลดล็อกแล้วไหม, rank(id) = ตัวคูณความชำนาญ */
  constructor(F, f, { own = () => true, rank = () => 1 } = {}) {
    Object.assign(this, { F, f, own, rank }); this.held = new Set(); this.q = []; this.cur = null; this.hist = []; this.dir = { x: 0, z: 0, m: 0 }; this.run = false; this.lock = null; this.lockT = 0; this.calm = 0; this.wait = null; this.view = 0; this.cl = null; this.free = true; this.taps = []; this.raw = []; this.speed = 1; f.wit = .24; f.wgain = 1; f.stance = 'guard';
    F.on((k, g, ok) => { if (k === 'shut' && !ok && g.keys.length && HIT.has(g.keys.at(-1)) && !this.quiet) this.q = [{ b: g.keys.at(-1), t: .2 }]; });
  }
  /** ท่าที่ปลดแล้วของจังหวะนี้ */
  list(trig) { return SKILLS.filter(s => s.trig === trig && this.own(s.id)); }

  // ---------------------------------------------------------------- ปุ่ม
  press(b) {
    const F = this.F, f = this.f; if (!f.alive || this.tap?.(b) || !this.free) return; if (HIT.has(b) && this.ban?.(b)) return; if (f.s === 'pair' && F.beat.cur) { if (b === 'n' && this.cl?.p) { this.hug(b); F.beat.press(b); return; } if (F.beat.press(b)) { if (b === 'b') this.held.add(b); return; } } this.held.add(b); if (F.gap) { this.key(b); return; } const r = [b, F.time]; this.raw.push(r); if (this.raw.length > 8) this.raw.shift(); if (this.wait && b === 'n') { const w = this.wait; this.wait = null; if (!this.leap(SKILL.hakdan, w.T, f.dist(w.T)) && !(this.own('khaoloi') && this.leap(SKILL.khaoloi, w.T, f.dist(w.T)))) this.fire('kneeR', w.T, 'n', 1.2); return; }
    if (b === 'b' || b === 'd') { const now = F.time; this.taps = this.taps.filter(q => now - q[1] < .9); this.taps.push([b, now]); if (this.taps.map(q => q[0]).join('').endsWith('bbd') && f.will >= 100 && this.own('tobmaphab') && !f.busy) { this.taps = []; this.cast(SKILL.tobmaphab, null); return; } }
    // กดล่วงหน้าได้สองปุ่ม ปุ่มป้องกันกับหลบแซงคิวเสมอ
    if (b === 'b' || b === 'd') this.q = []; else if (this.q.length > 1) this.q.pop(); this.q.push({ b, t: WAIT, r }); this.flush();
  }
  release(b) { this.held.delete(b); if (b === 'b' && this.f.s === 'block' && !this.F.gap && this.f.st > .30) this.f.settle(.18); }
  /** ปุ่มระหว่างจังหวะเปิด */
  key(b) {
    const F = this.F, g = F.gap; g.keys.push(b); const L = this.list(g.kind).filter(s => s.seq.length >= g.keys.length && g.keys.every((k, i) => s.seq[i] === k)), full = L.find(s => s.seq.length === g.keys.length);
    if (full) { this.quiet = true; F.shut(true); this.quiet = false; if (!this.cast(full, g.V)) { this.q = [{ b, t: .3 }]; this.flush(); } return; }
    F.emit('key', g, L.length > 0); if (L.length) { g.t = max(g.t, .55); return; }
    this.quiet = true; F.shut(false); this.quiet = false; this.f.counter = max(this.f.counter || 0, 1); this.counterT = .9; this.q = [{ b, t: .3 }]; this.flush(true);
  }

  // ---------------------------------------------------------------- ออกท่า
  ready(b) {
    const f = this.f, a = f.a; switch (f.s) {
      case 'free': case 'shift': return true; case 'block': return b !== 'b';
      case 'atk': return b === 'b' || b === 'd' ? a.t >= min(f.mv?.cut ?? .3, (f.mv?.c.main?.t ?? .2) + .06) || a.t < .07 : a.t >= (f.mv?.cut ?? .3);
      case 'dodge': return b === 'd' ? f.st > .30 : f.st > .17; case 'hurt': return f.st > .30; case 'clinch': return true; case 'stag': return false; default: return false;
    }
  }
  flush(force) {
    const q = this.q[0]; if (!q) return; const f = this.f; if (f.s === 'clinch' || f.s === 'pair' && this.cl?.p) { this.q.shift(); this.hug(q.b); return; } if (!force && !this.ready(q.b) || f.s === 'pair' || f.s === 'ko' || f.s === 'down' || f.s === 'rise') return; this.q.shift(); if (this.q[0]) this.q[0].t = WAIT; this.cur = q.r; this.go(q.b);
  }
  go(b) {
    const F = this.F, f = this.f, T = this.pick(b), d = T ? f.dist(T) : 99, v = hypot(f.vx, f.vz);
    if (b === 'b') { { f.act('st.block', 'block', { blend: .09 }); f.vx = f.vz = 0; if (T) f.lookAt(T); this.arm(); } return; }
    if (b === 'd') { this.note('d', null); this.dodge(T); return; }
    this.arm();
    // ท่าพิเศษแบบต่อคอมโบ และตอนคู่ต่อสู้เซ
    if (T && d < 2.7 && T.open !== false && !T.beast) { for (const s of ['stagger', 'combo'].flatMap(k => this.list(k).sort((x, y) => y.seq.length - x.seq.length))) if (this.match(s, b, T)) { if (this.cast(s, T)) return; break; } }
    if (v > 3 && f.s === 'free' && T && d < 5.2) { if (this.dash(b, T, d)) return; }
    const block = this.held.has('b'), t = this.lungeFor(b, d); f.a.slack = .16;
    if (block && b === 'n' && T && d < 1.6 && !T.giant && !T.beast && T.open && T.s !== 'down') { this.grab(T); return; }
    let c; if (block && b === 'k') c = 'teep'; else { const now = F.time, last = this.hist.at(-1), fresh = last && now - last.t < 1.05, L = CHAIN[b]; if (fresh && last.b === b) { const i = L.indexOf(last.c); c = L[(i + 1) % L.length] || L[0]; } else c = fresh && AFTER[b]?.[last.c] || L[0]; }
    if (c === 'elbSpin' && T && d > 1.5) c = 'elbR'; this.fire(c, T, b, t);
  }
  lungeFor(b, d) { return b === 'k' ? .75 : b === 'p' ? .85 : 1.0; }
  fire(c, T, b, lunge) { const f = this.f, m = BASIC[c], tired = f.sta < m.cost; f.tired = tired; f.sta = max(0, f.sta - m.cost); f.rest = 0; if (!T) { const y = this.dir.m > .2 ? atan2(this.dir.x, this.dir.z) : f.yaw; f.a.slide(0, 0, 0, .01); f.attack(c, null, {}); const d = wrap(y - f.yaw); if (abs(d) > .05) f.a.slide(0, 0, d, .12); } else { const v = hypot(T.vx || 0, T.vz || 0), flee = v > 2.2 && (T.vx * (T.x - f.x) + T.vz * (T.z - f.z)) > 0; f.attack(c, T, { lunge: lunge + (flee ? v * .4 : 0), lead: flee ? 1 : 0, rate: (tired ? .82 : 1) * this.speed }); } f.mv.cut = m.cut; f.mv.btn = b; f.a.feel(.75, 0, 0, 0); this.note(b, f.mv, c, T); this.F.emit('swing', f, c, b); }
  note(b, mv, c, T) { this.hist.push({ b, mv, c, T, t: this.F.time }); if (this.hist.length > 6) this.hist.shift(); }
  /** ลำดับปุ่มก่อนหน้า + ปุ่มนี้ ตรงกับท่าไหม */
  match(s, b, T) {
    const q = s.seq, n = q.length, now = this.F.time; if (q[n - 1] !== b) return false; if (s.trig === 'stagger') { if (T.s !== 'stag') return false; const e = this.cur ? this.raw.lastIndexOf(this.cur) + 1 : this.raw.length, R = this.raw.slice(max(0, e - n), e); return R.length === n && R.every((k, i) => k[0] === q[i] && now - k[1] < 1.6); } const H = this.hist.slice(-(n - 1)); if (H.length < n - 1) return false; let t = now;
    for (let i = n - 2; i >= 0; i--) { const h = H[i]; if (h.b !== q[i] || t - h.t > 1.25) return false; if (h.b !== 'd' && !(h.mv?.hits > 0 && h.T === T)) return false; t = h.t; } return true;
  }
  dash(b, T, d) {
    const f = this.f, L = T.beast ? [] : this.list('run'), own = id => L.some(s => s.id === id);
    if (b === 'n' && (own('khaoloi') || own('hakdan'))) { if (own('hakdan')) { this.wait = { b, t: .20, T }; return true; } return this.leap(SKILL.khaoloi, T, d); }
    if (b === 'k') { if (own('thayan') && this.leap(SKILL.thayan, T, d)) return true; this.fire('runKick', T, b, 1.6); return true; }
    if (b === 'p') { this.fire('runPunch', T, b, 1.6); return true; } return false;
  }
  /** ท่าวิ่งพุ่ง: ถ้ายังไกล วิ่งต่ออีกนิดแล้วค่อยกระโดด */
  leap(s, T, d) { if (this.can(s, T) !== true) return false; if (d < 3.0) return this.cast(s, T); this.soon = { s, T, t: .8 }; return true; }
  can(s, V) { const f = this.f; if (V?.beast) return 'beast'; if (f.will < s.will) return 'will'; if (V && V.giant && HEAVY_NO.has(s.id)) return 'heavy'; if (V && (!V.alive || ['down', 'rise', 'ko', 'pair'].includes(V.s))) return 'gone'; return true; }
  /** ออกท่าพิเศษ */
  cast(s, V) {
    const F = this.F, f = this.f, why = this.can(s, V); if (why !== true) { F.emit('cant', s, why, V); return false; } f.will = max(0, f.will - s.will); f.rest = 0; f.sta = max(0, f.sta - 6); this.hist = []; this.q = []; this.wait = this.soon = null; this.cl = null; f.arm(true); f.a.feel(.55, 0, 0, 0);
    if (s.solo) { f.act(s.id, 'show', { blend: .2 }); f.safe = 3.2; f.onEnd = q => { q.buff = 14; q.settle(.3); F.emit('buff', q); }; F.emit('skill', s, null); return true; }
    const p = F.pair(s.id, f, V, { dmg: s.dmg * f.pow, mul: this.rank(s.id) * (f.skill || 1) * (f.buff > 0 ? 1.35 : 1) * (f.mulFor?.(s) || 1), keys: s.seq }); p.skill = s; f.counter = 0; F.emit('skill', s, V, p); return true;
  }
  dodge(T) {
    const f = this.f, a = f.a, D = this.dir; if (f.sta < 5) { this.F.emit('tired', f); } f.sta = max(0, f.sta - 7); f.rest = 0; let c = T && f.dist(T) < 2.2 ? 'slip' : 'dodgeB'; let yaw = a.yaw; if (T && f.dist(T) < 6) yaw = atan2(T.x - f.x, T.z - f.z);
    if (D.m > .25) { if (!T || f.dist(T) > 5) { yaw = atan2(D.x, D.z); c = 'dodgeF'; } else { const l = cos(yaw) * D.x - sin(yaw) * D.z, w = sin(yaw) * D.x + cos(yaw) * D.z; c = abs(l) > abs(w) ? (l > 0 ? 'dodgeL' : 'dodgeR') : w > 0 ? 'dodgeF' : 'dodgeB'; } }
    f.act(c, 'dodge', { blend: .07, rate: 1.05 }); const d = wrap(yaw - a.yaw); if (abs(d) > .05) a.slide(0, 0, d, .12); f.dodging = true; f.vx = f.vz = 0; if (T) f.lookAt(T); this.arm(); this.F.emit('dodge', f, c);
  }

  // ---------------------------------------------------------------- กอดคอ
  grab(T) {
    const f = this.f, F = this.F, d = f.dist(T), yaw = atan2(T.x - f.x, T.z - f.z), toon = f.a.fit, g = d - .66 * (f.a.sc + T.a.sc) / 2 - (toon ? toon.get(F.lib.get('plam'), 0).d0 : 0), sx = sin(yaw), sz = cos(yaw); f.sta = max(0, f.sta - 8); f.rest = 0; for (const q of [f, T]) { q.vx = q.vz = 0; q.a.look = null; }
    f.act('st.clinch', 'clinch', { blend: .16 }); T.act('st.bent', 'held', { blend: .2 }); f.a.slide(sx * g * .5, sz * g * .5, wrap(yaw - f.yaw), .16); T.a.slide(-sx * g * .5, -sz * g * .5, wrap(yaw + Math.PI - T.yaw), .16); if (toon) this.hook(T); this.cl = { V: T, t: 2.8, keys: [], n: 0, p: null, w: 0 }; T.safe = 0; F.emit('clinch', f, T);
  }
  /** ตัวการ์ตูน: สองมือโน้มคอคู่ต่อสู้ไว้ */
  hook(V) { const a = this.f.a, v = V.a; a.aims = ['L', 'R'].map((s, i) => ({ p: 'wri' + s, max: .5, to: () => { const n = v.pt('nape'), k = v.pt(i ? 'neckL' : 'neckR'); return n && k ? [k[0] * 1.35 - n[0] * .35 , k[1] + .02, k[2] * 1.35 - n[2] * .35] : null; } })); }
  hug(b) {
    const c = this.cl, f = this.f, F = this.F; if (!c) { f.settle(); return; } if (c.p) { if (b === 'n' && c.p.id === 'plam') { c.n++; if (c.n === 2) c.p.stop = .86; else if (c.n >= 3 && this.own('plam') && f.will >= SKILL.plam.will && !c.p.skill) { f.will -= SKILL.plam.will; c.p.stop = 0; c.p.skill = SKILL.plam; F.emit('skill', SKILL.plam, c.V, c.p); } } return; }
    c.keys.push(b); const k = c.keys.join('');
    if (k.endsWith('dn') && this.own('wiang')) { this.cl = null; if (this.cast(SKILL.wiang, c.V)) return; this.cl = c; } if (k.endsWith('ee') && this.own('phasutha')) { this.cl = null; if (this.cast(SKILL.phasutha, c.V)) return; this.cl = c; }
    if (b === 'n') { c.n = 1; c.p = F.pair('plam', f, c.V, { dmg: SKILL.plam.dmg * f.pow, mul: (f.mulFor?.(SKILL.plam) || 1) * this.rank('plam'), stop: .50, keys: ['n'] }); c.p.onStop = () => this.unhug(c); f.safe = .3; return; }
    if (b === 'e') { if (this.own('phasutha') && c.keys.at(-2) !== 'e') { c.w = .32; return; } this.part(c); f.settle(.05); c.V.settle(.1); this.fire('elbL', c.V, 'e', .5); return; }
    if (b === 'd') { if (this.own('wiang')) { c.w = .40; return; } this.part(c); f.act('dodgeB', 'dodge', { blend: .1 }); c.V.settle(.2); return; }
    if (b === 'k' || b === 'p') { this.part(c); f.settle(.05); c.V.settle(.1); this.fire(b === 'k' ? 'teep' : 'upper', c.V, b, .4); }
  }
  part() { this.cl = null; }
  /** จบชุดเข่าในวงกอด */
  unhug(c) { const f = this.f, V = c.V; f.a.yaw = wrap(f.a.yaw); V.a.yaw = wrap(V.a.yaw); if (V.hp <= 0) { this.cl = null; f.settle(.25); V.act('koFold', 'ko', { blend: .2 }); return; } c.p = null; c.t -= .4; if (c.n >= 2 || c.t < .5) { this.cl = null; f.settle(.25); V.act('pushed', 'hurt', { blend: .15 }); return; } f.act('st.clinch', 'clinch', { blend: .15 }); V.act('st.bent', 'held', { blend: .15 }); if (f.a.fit) this.hook(V); }

  // ---------------------------------------------------------------- เลือกเป้า
  pick(b) {
    if (this.force) return this.force;
    const F = this.F, f = this.f, D = this.dir, ax = D.m > .25 ? atan2(D.x, D.z) : f.mode === 'fight' && this.lock ? null : this.view, L = this.lock; let best = null, bs = 1e9, near = 99;
    for (const o of F.list) { if (o === f || !o.alive || o.s === 'ko') continue; const foe = o.team === 'gang' && !o.calmed || o.team === 'cop' && o.mad > 0 || o.mad > 0; if (!foe) continue; const d = f.dist(o); if (d > 7) continue; near = min(near, d); const a = ax == null ? 0 : abs(wrap(atan2(o.x - f.x, o.z - f.z) - ax)); const s = d + a * (D.m > .25 ? 1.5 : .7) - (o === L ? .9 : 0) + (o.s === 'down' ? 3 : 0) + (o.s === 'stag' ? -.5 : 0); if (s < bs) { bs = s; best = o; } }
    if (best) { if (D.m <= .25 || best === L || !L?.alive || L.s === 'down') { this.lock = best; } this.lockT = 2.5; return best; }
    this.lock = null; bs = 1e9; if (near > 3.5 && HIT.has(b)) this.civil?.(D.m > .25 ? atan2(D.x, D.z) : f.yaw); if (near > 3.5) for (const o of F.list) { if (o === f || o.keep || !o.alive || o.team === 'gang') continue; const d = f.dist(o); if (d > 1.75) continue; const a = abs(wrap(atan2(o.x - f.x, o.z - f.z) - (D.m > .25 ? atan2(D.x, D.z) : f.yaw))); if (a > .95) continue; if (d + a < bs) { bs = d + a; best = o; } } return best;
  }
  /** ท่าที่กำลังต่ออยู่: [{ s, i }] = กดถูกไปแล้ว i ปุ่ม (ไว้บอกใบ้ปุ่มถัดไป) */
  hint() {
    const now = this.F.time, V = this.lock, out = []; if (!V?.alive || V.beast || this.F.gap) return out; if (V.s === 'stag') { for (const s of this.list('stagger')) { let i = 0; for (let n = min(s.seq.length - 1, this.raw.length); n > 0; n--) if (this.raw.slice(-n).every((k, j) => k[0] === s.seq[j] && now - k[1] < 1.6)) { i = n; break; } out.push({ s, i }); } return out; }
    for (const s of this.list('combo')) for (let n = s.seq.length - 1; n > 0; n--) { const H = this.hist.slice(-n); if (H.length < n || now - H.at(-1).t > 1.25) continue; if (H.every((h, j) => h.b === s.seq[j] && (h.b === 'd' || h.mv?.hits > 0 && h.T === V) && (!j || h.t - H[j - 1].t < 1.25))) { out.push({ s, i: n }); break; } } return out;
  }
  /** เปลี่ยนเป้าไปคนถัดไป */
  swap() { const f = this.f, L = this.F.list.filter(o => (o.team === 'gang' || o.mad > 0) && o.alive && f.dist(o) < 9).sort((a, b) => a.id - b.id); if (!L.length) return; this.lock = L[(L.indexOf(this.lock) + 1) % L.length]; this.lockT = 4; }
  arm() { this.calm = 3.2; if (this.f.mode !== 'fight') { this.f.mode = 'fight'; this.f.a.gripTo = 1; this.f.a.sway = 1; } }

  // ---------------------------------------------------------------- ทุกเฟรม
  update(dt, rdt) {
    const F = this.F, f = this.f, D = this.dir; if (this.q[0] && (this.q[0].t -= rdt) < 0) this.q.shift(); if (this.counterT > 0 && (this.counterT -= rdt) <= 0 && !F.gap) f.counter = 0; if (f.s === 'dodge' && f.st > .37) f.dodging = false; if (f.s !== 'dodge') f.dodging = false;
    if (this.wait) { const w = this.wait; if ((w.t -= rdt) <= 0) { this.wait = null; const L = this.own('khaoloi'); if (!L || !this.leap(SKILL.khaoloi, w.T, f.dist(w.T))) this.fire('kneeR', w.T, 'n', 1.2); } }
    if (this.soon) { const q = this.soon; q.t -= rdt; if (q.t < 0 || !q.T.alive || f.s !== 'free') this.soon = null; else if (f.dist(q.T) < 2.9) { this.soon = null; this.cast(q.s, q.T); } }
    if (this.cl?.p && f.s !== 'pair') this.cl = null;      // ชุดเข่าในวงกอดกลายเป็นท่าเต็มและจบไปแล้ว
    if (this.cl && !this.cl.p) { const c = this.cl; c.t -= dt; if (c.w > 0 && (c.w -= rdt) <= 0) { const k = c.keys.at(-1); this.part(c); f.settle(.05); c.V.settle(.1); if (k === 'e') this.fire('elbL', c.V, 'e', .5); else f.act('dodgeB', 'dodge', { blend: .1 }); } else if (c.t <= 0 || !c.V.alive || c.V.s !== 'held') { this.cl = null; f.settle(.2); if (c.V.s === 'held') c.V.act('pushed', 'hurt', { blend: .12 }); } }
    if (this.q.length) this.flush(); if (this.held.has('b') && (f.s === 'free' || f.s === 'shift') && !this.q.length && this.free && !this.cl) this.go('b'); if (f.s === 'block' && !this.held.has('b') && !F.gap && f.st > .30) f.settle(.18);
    // ท่าทีพร้อมสู้เมื่อมีศัตรูใกล้
    let near = 99, foe = null; for (const o of F.list) if (o !== f && o.alive && (o.team === 'gang' && o.aware || o.mad > 0)) { const d = f.dist(o); if (d < near) { near = d; foe = o; } } this.near = near; if (near < 6.5 || this.post) this.calm = 3.2; this.calm -= dt; f.arm(this.calm > 0); if (this.lock && (!this.lock.alive || f.dist(this.lock) > 9 || this.lock.s === 'ko')) this.lock = null; if (!this.lock && near < 6) this.lock = foe;
    // เดิน
    const w = f.want; w.x = w.z = 0; w.face = null; if (!this.free) { const p = this.post; if (p && f.s === 'free') { const x = p[0] - f.x, z = p[1] - f.z, l = hypot(x, z), v = l > .10 ? min(1.7, l * 3.2) / l : 0; w.x = x * v; w.z = z * v; w.face = p[2]; } return; } const T = this.lock, fight = f.mode === 'fight' && T && f.dist(T) < 6 && !this.run; if (D.m > .1) { let v = this.run ? 5.5 : fight ? 2.15 : D.m > .8 ? 3.25 : 1.35; if (this.run && f.sta < 4) v = 3.4; if (fight) { const y = atan2(T.x - f.x, T.z - f.z), k = sin(y) * D.x + cos(y) * D.z; v *= k < -.3 ? .8 : abs(k) < .5 ? .88 : 1; } v *= this.speed; w.x = D.x * v; w.z = D.z * v; } if (fight) w.face = atan2(T.x - f.x, T.z - f.z); if (this.run && D.m > .1 && hypot(f.vx, f.vz) > 3.5) { f.sta = max(0, f.sta - dt * 5); f.rest = min(f.rest, .3); } f.lookAt(T && f.dist(T) < 9 ? T : null);
    if (f.s === 'shift' && D.m > .2) f.settle(.2);
  }
}
