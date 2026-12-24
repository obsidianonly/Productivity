// บทเรียนแรกที่ค่าย: เดินไปหาครู ออกอาวุธ กัน หลบ แล้วทำหนุมานถวายแหวนให้ได้หนึ่งครั้ง (ข้ามได้ทุกเมื่อ)
import { CAMP } from './zones.js';
import { SKILL } from './moves.js';
const { hypot } = Math, K = t => `<kbd>${t}</kbd>`;
export class Tutor {
  constructor({ S, camp, ui, story, grow, save, input }) { Object.assign(this, { S, camp, ui, story, grow, save, input }); this.i = -1; this.on = false; }
  start() { this.on = true; this.i = 0; this.story.stop = true; this.t = 0; this.ui.quiet = true; this.ui.onSkip = () => this.end(true); }
  /** ข้อความปุ่มตามเครื่องที่ใช้ */
  how(pc, touch) { return this.input.touch ? touch : pc; }
  kru() { return this.camp.kru.find(q => q.k.camp); }
  lesson() {
    const L = [
      { id: 'pads', th: 'ออกอาวุธ', tip: 'กดปุ่มตามป้ายจากซ้ายไปขวา ไม่ต้องรีบ', list: ['pp', 'ppp', 'k', 'n', 'e', 'ppk'] },
      { id: 'dodge', th: 'ป้องกัน', tip: 'กดป้องกันค้างไว้ก่อนวงแหวนหดถึงตัว', guard: true, n: 2, say: 'กันหมัดครูให้ได้' },
      { id: 'dodge', th: 'หลบ', tip: 'กดหลบตอนวงแหวนหดเกือบสุด', n: 2, say: 'หลบหมัดครูให้พ้น' },
      { id: 'exam', th: 'หนุมานถวายแหวน', tip: 'หลบหมัดให้ได้ก่อน พอภาพช้าลงกดชกสองครั้ง แล้วกดชกอีกทีตอนวงแหวนทับกัน', skill: SKILL.hanuman, n: 1 },
    ]; return L[this.i - 1];
  }
  next() { this.i++; const l = this.lesson(), q = this.kru(); if (!l || !q) { this.end(false); return; } this.ui.tutor(null); l.done = () => { this.story.stop = true; this.wait = 1.1; }; this.camp.start(l.id, q, l.skill, l); }
  update(dt) {
    if (!this.on) return; const h = this.S.F.hero, q = this.kru(); this.t += dt; if (this.wait > 0) { if ((this.wait -= dt) <= 0) this.next(); return; } if (this.i > 0) return;
    this.goal = { kind: 'go', th: 'ไปหาครูที่ค่าย', sub: CAMP.th, x: CAMP.at[0], y: CAMP.at[1] }; const d = hypot(h.x - CAMP.at[0], h.z + CAMP.at[1]); this.ui.tutor({ text: d > 12 ? `เดินตามลูกศรไปหาครู ${this.how(`${K('W')} ${K('A')} ${K('S')} ${K('D')} เดิน ลากเมาส์หันกล้อง`, 'ลากนิ้วซ้ายล่างเพื่อเดิน ลากด้านขวาเพื่อหันกล้อง')}` : `เดินเข้าไปใกล้ครู ${this.how(`กด ${K('E')} ค้างเพื่อวิ่ง`, 'ดันวงกลมให้สุดเพื่อวิ่ง')}` });
    if (d < 3 && q && h.s === 'free') { this.goal = null; this.save.s.met.camp = true; q.f.act('wai', 'show', { blend: .25 }); h.act('wai', 'show', { blend: .25 }); h.onEnd = f => f.settle(.3); q.f.onEnd = f => f.settle(.3); this.ui.say(q.f, 'มาแล้วเหรอ มาอุ่นเครื่องกันก่อน', 2.4); this.i = 0; this.wait = 2.3; }
  }
  end(skip) {
    if (!this.on) return; this.on = false; this.goal = null; this.ui.tutor(null); this.ui.quiet = false; if (this.camp.run) { this.camp.run.les = null; this.camp.stop(false); } const s = this.save.s; this.story.stop = false; this.story.wait = 5; this.story.force = 'tourist'; if (!s.seen.tutor) { s.seen.tutor = true; if (!skip) this.grow.gain(60); this.save.put(); } const q = this.kru(); if (q) this.ui.say(q.f, skip ? 'ถ้าอยากฝึก มาหาครูได้ทุกเมื่อ' : 'ใช้ได้ ไปดูแลเวียงกัน มีคนเดือดร้อนแถวประตูท่าแพ', 4.5); this.onEnd?.(skip);
  }
}
