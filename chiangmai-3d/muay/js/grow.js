// เลเวล ค่าพลัง 7 อย่าง แต้มวิชา ความชำนาญของท่า และการนำค่าทั้งหมดไปใส่ตัวละคร
import { SKILLS, SKILL } from './moves.js';
import { STATS } from './save.js';
const { min, max, round, floor } = Math;
export const STAT = {
  punch: { th: 'หมัด', tip: 'หมัดและท่าหมัดแรงขึ้น 4%' }, kick: { th: 'เตะ', tip: 'ลูกเตะ ถีบ และท่าเตะแรงขึ้น 4%' }, close: { th: 'เข่าศอก', tip: 'เข่า ศอก และท่าประชิดแรงขึ้น 4%' }, body: { th: 'กำลังกาย', tip: 'พลังชีวิต +6 ทนแรงกระแทกมากขึ้น' },
  breath: { th: 'ลมหายใจ', tip: 'ลมหายใจ +4 ฟื้นเร็วขึ้น' }, wit: { th: 'ไหวพริบ', tip: 'จังหวะปัดและหลบกว้างขึ้น โอกาสโดนจุดสำคัญเพิ่ม' }, will: { th: 'ใจสู้', tip: 'ใจสู้เพิ่มเร็วขึ้น ฟื้นแรงไวขึ้น' },
};
export const MAX = 40, RANK = ['ฝึกหัด', 'ชำนาญ', 'แตกฉาน'], POWER = [.8, 1, 1.25], USES = [10, 30];
export const need = lv => 60 + 34 * (lv - 1);
/** ท่าพิเศษนี้ใช้ค่าพลังไหน ดูจากอาวุธที่ปะทะหลัก */
export const kindOf = (lib, id) => { const k = lib.get(id).main?.k; return k === 'punch' ? 'punch' : k === 'kick' || k === 'push' && /^(sol|ank|toe|heel|shin)/.test(lib.get(id).main.b) ? 'kick' : 'close'; };
export class Grow {
  constructor(save, lib) { this.save = save; this.lib = lib; this.type = Object.fromEntries(SKILLS.map(s => [s.id, lib.has(s.id) ? kindOf(lib, s.id) : 'close'])); this.on = () => {}; }
  get s() { return this.save.s; }
  name(k) { return STAT[k].th; }
  /** ค่าพลังรวม = แต้มที่อัป + ที่ได้จากการฝึก */
  val(k) { return this.s.stats[k] + floor(this.s.drill[k] + 1e-6); }
  own(id) { return id in this.s.skills; } rank(id) { return POWER[this.s.skills[id]?.r ?? 0]; }
  gain(n) { const s = this.s; if (s.lv >= MAX) { s.xp = 0; return 0; } s.xp += round(n); let up = 0; while (s.lv < MAX && s.xp >= need(s.lv)) { s.xp -= need(s.lv); s.lv++; s.sp += 2; s.kp++; up++; } if (s.lv >= MAX) s.xp = 0; if (up) { this.on('level', s.lv, up); this.apply(); if (this.f) this.f.hp = this.f.hpMax; } return up; }
  put(k) { const s = this.s; if (s.sp < 1 || s.stats[k] >= 30) return false; s.sp--; s.stats[k]++; this.apply(); this.save.put(); return true; }
  /** ปลดล็อกได้ไหม: เลเวลถึงและมีแต้มวิชา */
  can(id) { const s = this.s, k = SKILL[id]; return this.own(id) ? 'own' : s.lv < k.lv ? 'lv' : s.kp < 1 ? 'kp' : 'ok'; }
  learn(id, free = false) { if (this.own(id) || !free && this.can(id) !== 'ok') return false; if (!free) this.s.kp--; this.s.skills[id] = { n: 0, r: 0 }; this.on('learn', id); this.save.put(); return true; }
  /** ใช้ท่าสำเร็จหนึ่งครั้ง */
  used(id) { const q = this.s.skills[id]; if (!q) return; q.n++; this.s.won.skill++; if (q.r < 2 && q.n >= USES[q.r]) this.up(id); }
  up(id) { const q = this.s.skills[id]; if (!q || q.r >= 2) return false; q.r++; q.n = max(q.n, q.r === 1 ? USES[0] : USES[1]); this.on('rank', id, q.r); this.save.put(); return true; }
  drill(k, n) { const d = this.s.drill, was = floor(d[k] + 1e-6); d[k] = min(10, d[k] + n); const now = floor(d[k] + 1e-6); this.apply(); this.save.put(); return now - was; }
  /** ใส่ค่าทั้งหมดลงนักสู้ */
  apply(f = this.f, H = this.H) {
    if (!f) return; this.f = f; if (H) this.H = H; const v = k => this.val(k), r = f.hpMax ? f.hp / f.hpMax : 1, hard = this.s.set.hard; f.hpMax = round(100 + 6 * v('body') + 2 * (this.s.lv - 1)); f.hp = max(1, r * f.hpMax); f.brkMax = 46 + 1.6 * v('body'); f.brk = min(f.brkMax, max(f.brk, 1)); f.staMax = 100 + 4 * v('breath'); f.regen = 1 + .035 * v('breath'); f.sta = min(f.staMax, f.sta); f.wit = .22 + .0045 * v('wit') + (hard === 'easy' ? .08 : hard === 'hard' ? -.04 : 0); f.wide = .02 * v('wit') + (hard === 'easy' ? .35 : hard === 'hard' ? -.15 : 0); f.crit = .03 + .008 * v('wit'); f.wgain = 1 + .05 * v('will'); f.tough = (hard === 'easy' ? .62 : hard === 'hard' ? 1.25 : 1) / (1 + .012 * v('body')); f.pow = 1;
    f.mul = m => 1 + .04 * v(m.s || 'punch'); f.mulFor = s => 1 + .04 * v(this.type[s.id] || 'close'); f.skill = 1; f.bpow = 1 + .012 * v('close'); if (this.H) this.H.speed = 1 + .003 * (v('punch') + v('kick')) / 2; this.extra?.(f);
  }
}
