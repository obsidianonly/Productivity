// ลิงเจ้าถิ่นเขาตังกวน: ฝูงที่นั่งเล่นตามทาง ฝูงที่ลงมาขวางบันได (เดินขึ้นเขาต้องฝ่าไปให้ได้) และจ่ากัง หัวโจกเฝ้าบันไดสุดท้าย
// ไม่มีเลือด แพ้แล้วลุกวิ่งกลับเข้าป่า เขตศาลาพระวิหารแดงและลานพระเจดีย์ไม่สู้กันเหมือนเขตสงบอื่น
import { ApeActor } from './ape.js';
import { STEPS } from './keys.js';
import { YARD, perches } from './climb.js';
import { seats } from './foot.js';
import { tint } from '../folk.js';
import { wrap } from '../anim.js';

const { sin, cos, min, max, hypot, atan2, abs, PI, random, round, floor } = Math, rand = (a, b) => a + random() * (b - a), pick = a => a[floor(random() * a.length)], clamp = (v, a, b) => max(a, min(b, v));
const CAP = { high: 15, mid: 10, low: 6 }, FAR = { high: 64, mid: 50, low: 36 }, HARD = { easy: .72, mid: 1, hard: 1.3 };
/** สีขนแต่ละตัว: [ขน, มือเท้า] คูณกับลายเดิม */
const COAT = [['#ffffff', '#ffffff'], ['#e8d8c0', '#eadccf'], ['#cfc5b6', '#cfc4bd'], ['#fff0d4', '#ffffff'], ['#d9c8ab', '#c6b7ad'], ['#f3e6da', '#dccfc8']], coat = i => { const [f, s] = COAT[i % COAT.length]; return tint([s, f]); };
const pairs = p => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
/** ทางขึ้นสองช่วง: ถนนราชดำเนินใน -> ศาลาพระวิหารแดง -> ประภาคาร และบันไดนาคจากศาลาขึ้นลานพระเจดีย์ (เรียงจากล่างขึ้นบน) */
const WAY = [pairs(STEPS[2].p), pairs(STEPS[0].p).reverse()].map((p, i) => { const s = [0]; for (let k = 1; k < p.length; k++) s.push(s[k - 1] + hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1])); return { p, s, L: s.at(-1), w: STEPS[i ? 0 : 2].w }; });
/** จุดที่ระยะ s บนทาง r เยื้องข้าง v เมตร (ขวาของคนเดินขึ้น = +) คืน [x, y, ทิศขึ้น x, ทิศขึ้น y] */
export function onWay(r, s, v = 0) { const W = WAY[r]; s = clamp(s, 0, W.L); let k = 1; while (k < W.s.length - 1 && W.s[k] < s) k++; const a = W.p[k - 1], b = W.p[k], d = W.s[k] - W.s[k - 1], t = (s - W.s[k - 1]) / d, ux = (b[0] - a[0]) / d, uy = (b[1] - a[1]) / d; return [a[0] + (b[0] - a[0]) * t + uy * v, a[1] + (b[1] - a[1]) * t - ux * v, ux, uy]; }
/** จุดบนทางที่ใกล้ (x, y) ที่สุด */
export function nearWay(x, y) { let o = { d: 1e9 }; WAY.forEach((W, r) => { for (let k = 1; k < W.p.length; k++) { const a = W.p[k - 1], b = W.p[k], L = W.s[k] - W.s[k - 1], ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, t = clamp((x - a[0]) * ux + (y - a[1]) * uy, 0, L), px = a[0] + ux * t, py = a[1] + uy * t, d = hypot(x - px, y - py); if (d < o.d) o = { r, s: W.s[k - 1] + t, d, v: (x - px) * uy - (y - py) * ux, ux, uy, w: W.w }; } }); return o; }
/** ฝูงที่ขวางทาง: r, s = จุดบนทาง  n = จำนวน */
const GANGS = [
  { id: 'a', n: 2, th: 'ลิงสองตัวยึดลานพักแรก' },
  { id: 'b', n: 3, th: 'ลิงอีกฝูงลงมาจากต้นไม้ข้างสระบัว' },
  { id: 'c', n: 3, more: 1, th: 'ฝูงใหญ่ขวางลานพักที่สาม' },
  { id: 'boss', n: 2, boss: true, th: 'จ่ากังนั่งขวางลานก่อนถึงยอดเขา' },
].map((g, i) => ({ ...g, r: 1 - YARD[i].k, s: YARD[i].s }));                       // แต่ละฝูงคุมลานพักหนึ่งแห่ง
const inHill = (x, y) => x > -772 && x < -236 && y > -36 && y < 330;
const CRY = ['เจี๊ยก!', 'เจี๊ยก ๆ', 'ก๊าก!', 'แจ๊ก ๆ ๆ'], AWAY = ['เจี๊ยก... (ยอมแล้ว)', 'เจี๊ยก ๆ (ไปก่อนนะ)', 'อู๊...'];
const DROP = ['หมวกที่ลิงฉกมาจากนักท่องเที่ยว', 'แว่นกันแดดที่ลิงขโมยไป', 'ถุงขนมที่ลิงแย่งมา', 'กุญแจรถที่หายบนเขา', 'พวงกุญแจนางเงือกของใครสักคน'];

/** ที่ประจำของลิงที่นั่งเล่น: h = สูงจากพื้น (นั่งบนราว กำแพง สายไฟ)  acts = ท่าที่ทำ  roam = เดินเล่นในรัศมีนี้ */
function posts() {
  const L = [], put = (x, y, yaw, acts, o = {}) => L.push({ x, y, yaw, acts, size: 1.16, c: L.length, ...o });
  const pair = (x, y, yaw) => { put(x, y, yaw, ['groomed']); put(x + sin(yaw + PI) * .40, y - cos(yaw + PI) * .40, yaw, ['groom'], { size: 1.1 }); };
  // ริมบันได: นั่งชิดขอบ หันเข้าทางเดิน
  for (const [r, s, side, acts, o] of [[0, 16, 1, ['sit', 'scratch']], [0, 33, -1, ['sitEat', 'sit']], [0, 44, 1, ['sit'], { size: .86 }], [0, 118, -1, ['sit', 'sitEat', 'scratch']], [0, 176, -1, ['sit', 'scratch']], [0, 178, -1, ['sitEat'], { size: .84 }], [0, 236, 1, ['sit', 'beg']], [0, 268, -1, 0], [0, 356, 1, ['sit', 'sitEat']], [0, 380, 1, ['sit', 'scratch']], [0, 428, 1, ['sitEat', 'sit']], [1, 14, -1, ['sit', 'scratch']], [1, 52, 1, ['sit', 'scratch']]]) {
    const [x, y, ux, uy] = onWay(r, s, side * (WAY[r].w / 2 - .42)), yaw = atan2(-uy * side, -ux * side) + rand(-.5, .5); if (acts) put(x, y, yaw, acts, o); else pair(x, y, yaw);
  }
  // บนกำแพงลานพัก ขอบสระ และราวบันไดช่วงเก่า
  { let n = 3, i = 0; for (const q of perches()) { n = (n * 7 + 5) % 23; if (n > (q.pool ? 15 : q.yard ? 9 : 5)) continue; i++; put(q.x, q.y, q.yaw + ((n * 5 + i) % 9 - 4) * .14, [['sit', 'scratch'], ['sitEat', 'sit'], ['perch', 'sit'], ['sit']][i % 4], { h: .5, z: q.z, size: i % 5 === 4 ? .85 : 1.12 + (i % 3) * .05 }); } }
  for (const g of GANGS) if (!g.boss) for (let i = 0; i < 2; i++) { const [x, y, ux, uy] = onWay(g.r, g.s + i * .9, i ? .85 : -.75); put(x, y, atan2(-ux, uy), i ? ['sit', 'scratch'] : ['sitEat', 'sit'], { gang: g.id, size: 1.22 + i * .05 }); }
  { const g = GANGS[3], [x, y, ux, uy] = onWay(g.r, g.s, 0); put(x, y, atan2(-ux, uy), ['sitEat', 'sit'], { gang: 'boss', big: true, size: 1.46, c: 0 }); for (const v of [-1.25, 1.25]) { const q = onWay(g.r, g.s + 1.3, v); put(q[0], q[1], atan2(-ux, uy), ['sit', 'scratch'], { gang: 'boss', size: 1.2 }); } }
  for (const q of seats()) q.pair ? pair(q.x, q.y, q.yaw) : put(q.x, q.y, q.yaw, q.acts, q);
  return L;
}

export class Apes {
  constructor(S) { Object.assign(this, { S, F: S.F, lib: S.apeLib, show: [], posts: posts(), group: null, gone: [], goal: null, done: new Set(), base: null, idle: 0, carry: 0, scan: 0, t: 0, cry: 6 }); }
  join(o) { Object.assign(this, { save: o.save, ui: o.ui, snd: o.snd, grow: o.grow, story: o.story, camp: o.camp, tutor: o.tutor, police: o.police }); }
  get busy() { const g = this.group; return !!g && g.s !== 'won'; } get staged() { return this.group?.s === 'intro'; }
  /** กดปุ่มระหว่างเปิดตัวจ่ากัง = ข้าม */
  skip() { if (!this.staged) return false; if (this.group.t > .8) this.group.skip = true; return true; }
  /** ระยะและทิศเสียงเทียบกับตัวเอก */
  ear(a) { const h = this.F.hero, C = this.S.C, dx = a.x - h.x, dy = h.z - a.z, d = hypot(dx, dy); return [d, (dx * C.fy - dy * C.fx) / (d + 3)]; }
  sound(kind, a, big) { if (this.snd) this.snd.ape(kind, ...this.ear(a), big); }

  // ---------------------------------------------------------------- ลิงที่นั่งเล่น
  ape(p) {
    const S = this.S, a = new ApeActor(this.lib, S.cast.models[p.big ? 'apeB' : 'apeM'], { x: p.x, z: -p.y, yaw: p.yaw, size: p.size, tint: coat(p.c), land: p.h ? null : (x, z) => S.ground.height(x, z) }); a.beast = true; a.sweat = 0; a.g = a.floor = p.z ?? S.ground.height(p.x, -p.y) + (p.h || 0); return a;
  }
  wake(p) { const o = { p, a: this.ape(p), sit: true, t: 0, q: [], to: null, v: 1 }; this.play(o, pick(p.acts), 0); o.t = rand(1, 7); o.a.t = random() * o.a.clip.T; return o; }
  play(o, c, blend = .28) { o.a.play(c, { blend }); o.a.rate = rand(.9, 1.1); o.t = o.a.clip.loop ? rand(5, 13) : 99; }
  /** จบท่าหนึ่งแล้วทำอะไรต่อ */
  next(o) {
    const p = o.p; if (o.q.length) { const c = o.q.shift(); if (typeof c === 'function') c(o); else this.play(o, c, .2); return; }
    if (o.sit) { if (p.roam && random() < .4) { const a = random() * 6.28, r = rand(1.5, p.roam), q = this.S.free(p.x + sin(a) * r, -p.y + cos(a) * r, .22, 2); if (q) { this.go(o, q[0], q[1], rand(.8, 1.1)); return; } } this.play(o, pick(p.acts)); } else this.down(o);
  }
  /** ลุกแล้วเดินหรือวิ่งไป (x, z) ด้วยความเร็ว v เท่าของตัว */
  go(o, x, z, v) { const run = () => { o.to = [x, z]; o.v = v; }; o.home = false; if (o.sit) { o.sit = false; if (o.p.h) { o.a.land = (x, z) => this.S.ground.height(x, z); o.fall = true; } o.a.play('situp', { blend: .14 }); o.a.rate = v > 2 ? 1.7 : 1; o.t = 99; o.q = [run]; } else { o.q = []; run(); } }
  down(o, face) { o.sit = true; o.q = []; o.a.play('sitdown', { blend: .2 }); o.a.rate = 1; o.t = 99; if (face !== undefined) o.a.slide(0, 0, wrap(face - o.a.yaw), .5); }
  mind(o, dt) {
    const a = o.a, p = o.p, h = this.F.hero, dx = a.x - h.x, dz = a.z - h.z, d = hypot(dx, dz), rush = hypot(h.vx, h.vz); o.t -= dt;
    // คนเข้าใกล้: หันมอง ถ้าชิดหรือวิ่งใส่ให้กระโจนหนีไปตั้งหลัก
    if (d < 7 && a.lod < 2) { a.look ||= { x: 0, y: 0, z: 0 }; a.look.x = h.x; a.look.z = h.z; a.look.y = h.a.g + 1.45 * h.a.sc; a.look.k = d < 5 ? .85 : .5; } else a.look = null;
    if (!p.gang && !o.to && !o.q.length && (o.shy = (o.shy || 0) - dt) < 0 && abs(h.a.g - a.g) < 3 && d < (h.s === 'atk' ? 4.5 : rush > 2.6 ? 2.6 : 1.35)) { o.shy = 3; const away = atan2(dx, dz) + rand(-.7, .7); let q = null; for (const r of [5, 3.5, 7]) { q = this.S.free(a.x + sin(away) * r, a.z + cos(away) * r, .2, 2.5); if (q && hypot(q[0] - h.x, q[1] - h.z) > d + 1.5) break; q = null; } if (q) { this.sound('bark', a); this.go(o, q[0], q[1], 4.4); } else if (o.sit && !p.h) this.play(o, 'beg'); }
    if (o.to) this.walk(o, dt); else if (a.clip.loop ? o.t <= 0 : a.done) this.next(o);
    const w = a.step(dt); if (w) a.put(w[0], w[1], w[2], w);
    if (!p.h || o.fall) { const g = this.S.ground.height(a.x, a.z); a.g += (g - a.g) * min(1, dt * (o.fall ? 9 : 14)); a.floor = g; }
  }
  walk(o, dt) {
    const a = o.a, dx = o.to[0] - a.x, dz = o.to[1] - a.z, d = hypot(dx, dz), t = wrap(atan2(dx, dz) - a.yaw); a.yaw = wrap(a.yaw + clamp(t * min(1, dt * 9), -dt * 8, dt * 8)); const v = min(o.v, .7 + d * 2) * a.sc * max(.3, cos(t)), k = v / a.sc, s = v * dt;
    a.put(a.x + sin(a.yaw) * s, a.z + cos(a.yaw) * s); const c = k < .95 ? 'stroll' : k < 1.4 ? 'walk' : k < 2.1 ? 'brisk' : k < 3.5 ? 'jog' : 'run'; if (a.clip.name !== c && (o.gt = (o.gt ?? 1) + dt) > .14) { const at = a.clip.loop && a.clip.n > 1 ? (a.t / a.clip.T) % 1 : 0, n = this.lib.get(c); a.play(n, { at: at * n.T, blend: .18 }); o.gt = 0; } if (a.clip.v) a.rate = clamp(v / a.clip.v / a.pace, .5, 1.9);
    if (d < .22 || (o.long = (o.long || 0) + dt) > 9) { o.to = null; o.long = 0; o.fall = false; const h = this.F.hero; this.down(o, hypot(h.x - a.x, h.z - a.z) < 14 ? atan2(h.x - a.x, h.z - a.z) : undefined); }
  }
  /** เรียกจากเวทีทุกเฟรม: เปิดปิดตามระยะ ขยับ และคำนวณท่า */
  live(dt, eye) {
    const S = this.S, h = this.F.hero, q = S.q; this.show.length = 0; if (h.x < -860 || h.x > -130 || -h.z < -130 || -h.z > 420) { if (this.awake) { for (const p of this.posts) p.o = null; this.awake = 0; } return; }
    if ((this.scan -= dt) < 0) { this.scan = .3; const R = FAR[S.level], L = []; for (const p of this.posts) { const x = p.o ? p.o.a.x : p.x, z = p.o ? p.o.a.z : -p.y, d = hypot(x - h.x, z - h.z); p.d = p.gang ? d - 25 : d; if (d < R * (p.o ? 1.15 : 1) && !(p.gang && (this.done.has(p.gang) || this.group?.g.id === p.gang)) && !p.off) L.push(p); else p.o = null; } L.sort((a, b) => a.d - b.d); L.forEach((p, i) => { if (i >= CAP[S.level] - (this.group ? 4 : 0)) p.o = null; else p.o ||= this.wake(p); }); this.awake = L.length; }
    for (const p of this.posts) { const o = p.o; if (!o) continue; this.mind(o, dt); const a = o.a, d = hypot(a.x - eye.x, a.z - eye.z); a.lod = d < q.near * 1.5 ? 0 : d < q.mid * 1.3 ? 1 : 2; a.near = d < 16; if (a.fresh < 3 || S.sees(a.x, a.z, a.g)) { a.pose(dt); this.show.push(o); } }
  }

  // ---------------------------------------------------------------- ฝูงที่ขวางทาง
  /** ลิงสู้หนึ่งตัว (รับตัวที่นั่งเล่นอยู่มาเป็นคู่ต่อสู้ได้) */
  fighter(a, lv, boss) {
    const k = HARD[this.save.s.set.hard], g = a.g, f = this.F.add({ team: 'gang', name: boss ? 'จ่ากัง' : 'ลิงแสม', model: a.model, actor: a, size: a.size, x: a.x, z: a.z, yaw: a.yaw, beast: true, nogap: true, stance: 'brawl', hp: boss ? 115 + 12.2 * lv : 16 + 3.3 * lv, brk: boss ? (18 + 1.3 * lv) * 1.7 : 11 + .8 * lv, pow: (boss ? .70 + .041 * lv : .56 + .034 * lv) * k, guard: 0, agile: boss ? .22 : min(.34, .16 + lv * .006), quick: boss ? 2.9 : 3.1, combo2: boss ? .32 : .12, boss: !!boss, poise: !!boss, sweat: 0 }); a.land = (x, z) => this.S.ground.height(x, z); a.g = g; f.lv = lv; f.xp = round(4 + 2.1 * lv); f.style = boss ? 'apeB' : 'ape'; return f;
  }
  level() { const s = this.save.s, z = this.story.level({ last: false }); return clamp(min(z, s.lv + 1), 1, 34); }
  /** ลิงกระโจนออกมาจากพุ่มไม้ข้างทาง วิ่งไปยืนที่ (x, y) */
  leap(x, y, side, lv) {
    const n = nearWay(x, y), [bx, by] = onWay(n.r, n.s + rand(1, 5), side * rand(9.5, 12)), p = { x: bx, y: by, yaw: atan2(x - bx, by - y), size: rand(1.12, 1.27), c: floor(random() * 6), acts: ['sit'] }, a = this.ape(p); a.alpha = 0; a.play('run', { blend: 0 }); const f = this.fighter(a, lv); f.enter = { x, z: -y, t: 0 }; f.wild = true; f.settle(0); return f;
  }
  begin(g, forced) {
    const S = this.S, h = this.F.hero, s = this.save.s, lv = this.level(), L = [], n0 = nearWay(h.x, -h.z), at = forced ? [n0.r, n0.s + 7] : [g.r, g.s], hard = s.set.hard; let own = this.posts.filter(p => p.gang === g.id && p.o && hypot(p.o.a.x - h.x, p.o.a.z - h.z) < 24); if (forced) own = [];
    let n = g.n + (g.more && lv > 7 ? 1 : 0) + min(2, this.carry) + (hard === 'hard' && !g.boss ? 1 : 0) - (hard === 'easy' && g.n > 2 ? 1 : 0); this.carry = 0; const G = this.group = { g, lv, list: L, s: 'fight', t: 0, away: 0, boss: null }; S.guide = null;
    for (const p of own) { const o = p.o, a = o.a; if (!g.boss && L.length >= n) break; p.o = null; const f = this.fighter(a, p.big ? lv + 1 : lv, p.big); if (p.big) { G.boss = f; } L.push(f); f.act('situp', 'show', { blend: .12, rate: p.big ? .8 : 1.35 }); f.onEnd = q => { q.a.slide(0, 0, wrap(atan2(h.x - q.x, h.z - q.z) - q.yaw), .3); q.act('taunt', 'show', { blend: .16 }); q.onEnd = r => { r.settle(.2); this.fight(r, G); }; }; }
    if (g.boss && !G.boss) { const [x, y, ux, uy] = onWay(at[0], at[1], 0), a = this.ape({ x, y, yaw: atan2(-ux, uy), size: 1.46, c: 0, big: true }), f = this.fighter(a, lv + 1, true); G.boss = f; L.unshift(f); }
    let side = random() < .5 ? 1 : -1; for (let i = L.length - (g.boss ? 1 : 0); i < n; i++) { side = -side; const [x, y] = onWay(at[0], at[1] + rand(-.5, 1.6), side * rand(.6, 1.3)), f = this.leap(x, y, side, lv); f.enter.wait = i * rand(.12, .4); L.push(f); }
    if (!s.seen.ape) { s.seen.ape = true; this.ui.note('ลิงเจ้าถิ่นขวางทาง ไล่ให้กลับเข้าป่า (เล่นในเกมเท่านั้น ของจริงห้ามทำร้ายหรือแหย่ลิง)', 6); } else this.ui.note(forced ? 'ฝูงลิงตามมาขวางทาง' : g.th, 3.4); this.sound('scream', L[0].a, !!g.boss); this.ui.say(L[0], pick(CRY), 1.6); S.brain.turns = hard === 'hard' && n > 3 ? 2 : 1; S.brain.hard = HARD[hard]; if (g.boss) this.intro(G); return G;
  }
  /** ลิงตัวนี้เริ่มคิดเอง */
  fight(f, G) { if (!f.alive || f.out || f.ai) return; if (G.s === 'intro') { f.later = true; f.aware = true; return; } this.S.brain.join(f, f.style, { t: f.boss ? 1 : rand(.3, 1.2), r: f.boss ? 2.4 : rand(1.8, 2.5) }); }
  intro(G) {
    const { F, S, ui } = this, h = F.hero, f = G.boss, cam = S.cam; G.s = 'intro'; F.peace = true; S.H.free = false; S.H.held.clear(); S.H.dir.m = 0; h.want.x = h.want.z = 0; h.arm(false); h.lookAt(f); f.lookAt(h); const y = atan2(h.x - f.x, h.z - f.z), k = f.a.sc, g = S.ground.height(f.x, f.z); let best = null, bs = -1; for (const s of [.55, -.55, .95, -.95, .2]) { const e = S.world.sight(f.x, -f.z, g + 1, f.x + sin(y + s) * 3, -(f.z + cos(y + s) * 3), g + 1.1) - abs(s) * .05; if (e > bs + .05) { bs = e; best = y + s; } }
    cam.shot = { x: f.x + sin(best) * 2.7, y: g + .95 * k + .10, z: f.z + cos(best) * 2.7, tx: f.x, ty: g + .92 * k, tz: f.z, fov: 36, in: .7 }; ui.plate({ z: { gang: 'ฝูงลิงเขาตังกวน' }, B: { name: 'จ่ากัง', nick: 'ลิงเก็บมะพร้าวหนีงาน' } }); this.snd.gong(.8); this.snd.play(92);
  }
  duel(G) { const { F, S, ui } = this, f = G.boss; G.s = 'fight'; G.t = 0; S.cam.shot = null; F.peace = null; S.H.free = true; ui.plate(null); ui.bossBar({ f, B: { name: 'จ่ากัง' }, z: { gang: 'หัวโจกฝูงลิงเขาตังกวน' } }); this.snd.gong(1); this.snd.play(112); if (f.s === 'show') { f.onEnd = null; f.settle(.2); } this.fight(f, G); for (const q of G.list) if (q !== f && (q.later || !q.enter && q.s === 'free')) this.fight(q, G); S.H.lock = f; F.hero.arm(true); }
  /** ทุกเฟรมของตัวที่กำลังวิ่งเข้ามา ล้มอยู่ หรือกำลังหนี */
  tend(f, G, dt) {
    const h = this.F.hero, a = f.a;
    if (f.enter && f.s === 'free') { const e = f.enter; if (e.wait > 0) { e.wait -= dt; f.want.x = f.want.z = 0; a.alpha = 0; return; } e.t += dt; a.alpha = min(1, (a.alpha ?? 1) + dt * 3); const dx = e.x - f.x, dz = e.z - f.z, d = hypot(dx, dz); if (d < .8 || e.t > 4) { f.enter = null; f.wild = false; a.alpha = 1; f.want.x = f.want.z = 0; f.act('taunt', 'show', { blend: .2, rate: 1.3 }); f.onEnd = q => { q.settle(.2); this.fight(q, G); }; } else { f.want.x = dx / d * 4.3; f.want.z = dz / d * 4.3; f.want.face = null; this.leapOver(f, dx / d, dz / d, dt); } }
    else if (f.enter && f.s !== 'show') { f.enter = null; f.wild = false; a.alpha = 1; }
    if (f.alive && !f.ai && !f.enter && f.hp < f.hpMax && f.s === 'free') this.fight(f, G);
    if (f.s === 'ko' && !f.up && (f.lay = (f.lay || 0) + dt) > (f.layT ||= rand(1.7, 2.5)) && !f.boss) { f.up = true; f.rise(); f.onUp = q => { q.settle(.15); if (random() < .5) this.ui.say(q, pick(AWAY), 1.4); this.leave(q); }; } void h;
  }
  /** ข้างหน้ามีกำแพงหรือขอบสระ: กระโจนข้าม */
  leapOver(f, dx, dz, dt) { if ((f.hopT = (f.hopT || 0) - dt) > 0 || !this.S.world.blocked(f.x + dx * 1.15, -(f.z + dz * 1.15), .12) && !this.S.world.blocked(f.x + dx * .6, -(f.z + dz * .6), .12)) return; f.hopT = .55; f.a.hop = { t: f.a.t + .30 * f.a.rate, h: .74 }; }
  /** วิ่งหนีกลับเข้าป่า */
  leave(f) { if (f.out || f.run) return; if (f.ai) f.ai.off = true; const n = nearWay(f.x, -f.z), side = abs(n.v) > .5 ? Math.sign(n.v) : random() < .5 ? 1 : -1, q = onWay(n.r, n.s + rand(-7, 7), side * 17); f.enter = null; f.aware = false; f.run = 4.6; f.mode = 'calm'; f.wild = true; f.a.look = null; f.eye = null; f.gt = 9; f.dest = [q[0], -q[1]]; f.runT = 0; this.gone.push(f); }
  flee(dt) {
    for (const f of [...this.gone]) { if (f.out) { this.gone.splice(this.gone.indexOf(f), 1); continue; } f.runT += dt; if (f.s !== 'free') { if (f.runT > 8) this.F.remove(f); continue; } const a = f.a, dx = f.dest[0] - f.x, dz = f.dest[1] - f.z, d = hypot(dx, dz) || 1; f.want.x = dx / d * f.run; f.want.z = dz / d * f.run; f.want.face = null; const n = nearWay(f.x, -f.z); this.leapOver(f, dx / d, dz / d, dt); if (n.d > 11 || d < 1.5 || f.runT > 5) { a.alpha = (a.alpha ?? 1) - dt * 2.4; if (a.alpha <= 0) this.F.remove(f); } }
  }
  run(G, dt) {
    const { F, S, ui } = this, h = F.hero, L = G.list; G.t += dt; for (const f of L) if (!f.run) { if (f.out) { this.reset(); return; } this.tend(f, G, dt); }
    const live = L.filter(f => f.alive && !f.run), near = min(99, ...live.map(f => f.dist(h))); this.story.wait = max(this.story.wait, 4); this.goal = G.s === 'won' ? null : { kind: 'event', th: G.boss ? 'สู้กับจ่ากัง' : 'ไล่ฝูงลิงที่ขวางทาง', left: live.length, unit: 'ตัว', foe: true };
    if (G.s === 'intro') { const f = G.boss; if (f.s === 'free' && !G.roar) { G.roar = true; f.act('taunt', 'show', { blend: .2 }); f.onEnd = q => q.settle(.2); this.sound('grunt', f.a, true); } if (G.t > 1.1 && !G.said) { G.said = true; ui.say(f, 'ก๊าก! (จะขึ้นเขา ต้องผ่านข้าก่อน)', 2.6); this.sound('bark', f.a, true); } if (G.t > 4.4 || G.skip && G.t > .5) this.duel(G); return; }
    if (G.s === 'won') { if (G.t > 6 || !G.boss && G.t > 1.5) this.group = null; return; }
    if (G.boss) this.phase(G); if (G.boss ? !G.boss.alive : !live.length) { this.won(G); return; }
    if ((this.cry -= dt) < 0 && live.length) { this.cry = rand(1.6, 3.6); const f = pick(live); this.sound(random() < .6 ? 'bark' : 'scream', f.a, f.boss); if (random() < .3) ui.say(f, pick(CRY), 1.2); }
    // หนีไปไกล: ฝูงเลิกตาม ถ้าหนีขึ้นข้างบน ตัวที่เหลือจะไปสมทบฝูงหน้า
    if (h.alive && near > 17) { if ((G.away += dt) > 3.2) { const n = nearWay(h.x, -h.z), past = !G.boss && h.a.g > S.ground.height(...this.spot(G.g)) + 3 && n.d < 14; if (past) { this.done.add(G.g.id); this.carry = min(2, live.length); ui.note('หนีฝูงนี้พ้นแล้ว แต่ตัวที่เหลือไปสมทบฝูงข้างหน้า', 4); } else ui.note('ฝูงลิงเลิกตาม แต่ยังเฝ้าบันไดอยู่', 3.4); for (const f of live) this.leave(f); if (G.boss) { ui.bossBar(null); this.snd.play(0); } this.group = null; this.goal = null; } } else G.away = 0;
  }
  spot(g) { const [x, y] = onWay(g.r, g.s); return [x, -y]; }
  /** จ่ากังเริ่มเอาจริง: เรียกลูกน้องลงมาช่วย */
  phase(G) { const f = G.boss, k = f.hp / f.hpMax; if (G.ph || k > .55 || !f.alive) return; G.ph = 1; f.brk = f.brkMax; f.speed = 1.08; this.ui.say(f, 'ก๊าก ๆ ๆ! (พวกเรา มาช่วยกัน)', 2.2); this.sound('scream', f.a, true); this.snd.play(128); const n = this.save.s.set.hard === 'easy' ? 1 : 2, w = nearWay(f.x, -f.z); for (let i = 0; i < n; i++) { const s = i ? 1 : -1, [x, y] = onWay(w.r, w.s + rand(0, 2), s * 1.3), q = this.leap(x, y, s, max(1, G.lv - 1)); q.enter.wait = i * .5; G.list.push(q); } }
  won(G) {
    const { F, S, ui, grow } = this, h = F.hero, s = this.save.s, lv = G.lv, B = G.boss; G.s = 'won'; G.t = 0; this.goal = null; this.done.add(G.g.id); h.smile(3.5); const heal = B ? .35 : .12; h.hp = min(h.hpMax, h.hp + h.hpMax * heal); let xp, money;
    if (B) {
      const first = !s.seen.apeB; s.seen.apeB = true; xp = round((first ? 110 : 45) * (1 + lv * .16)); money = round((first ? 120 : 30) + lv * 10); if (first) s.kp += 1; for (const f of G.list) if (f !== B && f.alive) this.leave(f); ui.bossBar(null); this.snd.play(0); this.snd.gong(1); const n = nearWay(B.x, -B.z); setTimeout(() => { if (B.out || B.up) return; B.up = true; B.rise(); B.onUp = q => { q.a.slide(0, 0, wrap(atan2(h.x - q.x, h.z - q.z) - q.yaw), .3); q.act('beg', 'show', { blend: .3 }); ui.say(q, 'อู๊ ๆ (ยอมแล้ว เชิญขึ้นเขาได้เลย)', 3.4); q.onEnd = r => { this.friend(r, n); }; }; }, 2300);
      ui.reward({ title: 'ชนะจ่ากังแล้ว', xp, money, small: true }); ui.big('จ่ากังยอมเปิดทาง', first ? 'ได้แต้มวิชา +1 ขึ้นยอดเขาตังกวนได้แล้ว' : 'ขึ้นยอดเขาตังกวนได้แล้ว', 'level');
    } else { xp = round((14 + 6 * lv) * G.list.length / 2.4); money = round(8 + lv * 1.5 + random() * 8); ui.reward({ title: 'ไล่ฝูงลิงกลับเข้าป่าแล้ว', xp, money, small: true }); ui.note(random() < .5 ? 'เก็บกล้วยที่ลิงทิ้งไว้ กินแล้วพลังฟื้นขึ้น' : `ได้${pick(DROP)}คืน เจ้าของฝากค่าขอบคุณ`, 4); this.snd.gong(.6); }
    s.money += money; grow.gain(xp); this.save.put(); S.life.cheer?.(h, 16); this.story.wait = max(this.story.wait, 8);
  }
  /** จ่ากังหลังแพ้: ไปนั่งข้างบันได ไม่หาเรื่องอีกในรอบนี้ */
  friend(f, n) { const F = this.F, a = f.a; if (f.out) return; F.remove(f); f.out = true; const [x, y] = onWay(n.r, n.s + 1.5, (n.v >= 0 ? 1 : -1) * (n.w / 2 - .5)), p = { x, y, yaw: a.yaw, acts: ['sitEat', 'sit', 'scratch'], size: a.size, big: true, c: 0, friend: true }; this.posts = this.posts.filter(q => !q.friend); const o = p.o = { p, a, sit: false, t: 0, q: [], to: null, v: 1 }; a.gripTo = .2; a.sway = 0; a.look = null; this.posts.push(p); this.go(o, x, -y, 1.1); }
  /** ล้างฝูงที่กำลังสู้ (แพ้ นั่งรถ หรือเริ่มใหม่) */
  reset() { const G = this.group; if (G) { if (G.s === 'intro') { this.F.peace = null; this.S.cam.shot = null; this.S.H.free = true; this.ui.plate(null); } if (G.boss) { this.ui.bossBar(null); this.snd.play(0); } for (const f of G.list) if (!f.out) this.F.remove(f); } for (const f of this.gone) if (!f.out) this.F.remove(f); this.gone.length = 0; this.group = null; this.goal = null; this.base = null; this.carry = 0; }
  update(dt, rdt) {
    const { F, S, ui, story, camp, tutor, police } = this, h = F.hero, x = h.x, y = -h.z, g = h.a.g, on = inHill(x, y); this.t += dt; this.flee(dt); if (this.group) { this.run(this.group, this.staged ? rdt : dt); if (this.group) return; } if (!on || g < 4) { this.idle += dt; if (this.idle > 25 && this.done.size) { this.done.clear(); this.carry = 0; this.posts = this.posts.filter(p => !p.friend); } if (!on) { this.base = null; return; } } else this.idle = 0;
    if (this.base === null) this.base = g; this.base = min(this.base, g); const s = this.save.s; if (!h.alive || camp.run || tutor.on || police.stars || S.H.near < 9 || story.boss && story.boss.s !== 'stand' || story.ev && story.ev.s !== 'wait' && story.ev.s !== 'won' || ui.busy) return;
    if (!s.seen.apeGate && hypot(x + 735, y - 97) < 16) { s.seen.apeGate = true; ui.note('ทางขึ้นเขาตังกวน มีฝูงลิงเฝ้าสามช่วง และจ่ากังเฝ้าบันไดสุดท้าย', 6); }
    if (this.done.has('boss') && !s.seen.apeTop && g > 81 && hypot(x + 413, y - 196) < 24) { s.seen.apeTop = true; const xp = 60 + 8 * s.lv; ui.big('พิชิตยอดเขาตังกวน', 'เดินขึ้นมาเอง ฝ่าฝูงลิงมาถึงพระเจดีย์หลวง', 'level'); this.grow.gain(xp); this.snd.gong(1); this.save.put(); }
    if (S.holy(h.x, h.z)) return; for (const q of GANGS) { if (this.done.has(q.id)) continue; const [px, pz] = this.spot(q), lv = S.ground.height(px, pz); if (this.base > lv - 3) continue; const d = hypot(px - x, pz - h.z); if (d < (q.boss ? 7.5 : 8.5)) { this.begin(q); return; } if (g > lv + (q.boss ? 1.5 : 2) && d > 9) { if (q.boss || GANGS.some(r => !this.done.has(r.id) && r !== q)) { this.begin(q, true); return; } } }
  }
}
