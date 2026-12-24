// จังหวะแม่ไม้: วงแหวนหุบเข้าหาจุดปะทะ กดอาวุธให้ตรงจังหวะท่าจึงแรงเต็มที่ และจังหวะแก้ไม้ตอนคู่ต่อสู้ใช้ท่าใส่เรา
const { min, max, abs } = Math, clamp = (v, a, b) => max(a, min(b, v));
const SKIP = new Set(['parry', 'block', 'grab', 'step']), OWN = { punch: 'p', kick: 'k', push: 'k', knee: 'n', elbow: 'e' };
/** อาวุธของคู่ต่อสู้ (p หมัด k เตะถีบ n เข่า e ศอก g จับทุ่ม) -> ปุ่มแก้ ท่าง้าง และเหตุผล */
export const FIX = {
  p: { th: 'หมัด', b: 'd', how: 'หลบ', wind: 'windP', why: 'หมัดพุ่งมาตรง หลบให้พ้นแล้วสวนตอนแขนยังเก็บไม่ทัน' },
  k: { th: 'เตะ', b: 'b', how: 'ป้องกัน', wind: 'windK', why: 'ยกแข้งยกการ์ดรับลูกเตะลูกถีบ แล้วสวนตอนเขายืนขาเดียว' },
  n: { th: 'เข่า', b: 'k', how: 'เตะ', wind: 'windN', why: 'ถีบยันลำตัวไว้ก่อน เข่าเป็นอาวุธสั้น เข้ามาไม่ถึงตัว' },
  e: { th: 'ศอก', b: 'p', how: 'ชก', wind: 'windE', why: 'หมัดตรงยาวกว่าศอก ชกสวนให้ถึงก่อน' },
  g: { th: 'จับทุ่ม', b: 'n', how: 'เข่า', wind: 'windG', why: 'เขาก้มอ้าแขนเข้ามา ลำตัวเปิดโล่ง แทงเข่าสวน' },
};
/** ความยาก: lead = วงแหวนใช้เวลาหุบกี่วินาทีจริง foe = ตอนโดนท่า fine/ok = เป๊ะ/ดี คลาดได้กี่วินาที miss = แรงที่เหลือเมื่อพลาด wind = ง้างนานเท่าไร */
export const LEVEL = {
  easy: { lead: .82, foe: 1.10, fine: .105, ok: .23, miss: .80, wind: .95 },
  mid: { lead: .66, foe: .84, fine: .080, ok: .175, miss: .65, wind: .80 },
  hard: { lead: .54, foe: .66, fine: .064, ok: .145, miss: .55, wind: .66 },
};
/** ปุ่มที่ต้องกดตามวงแหวนของท่า c (keys = ลำดับปุ่มที่ใช้ออกท่า) */
export const beatKeys = (c, keys) => c.ev.filter(e => !SKIP.has(e.k)).map(e => OWN[e.k] || keys?.at(-1) || 'n');
const POWER = [0, 0, 1, 1.3];                                                   // แรงของ [พลาด, -, ดี, เป๊ะ]

export class Beats {
  constructor(F) { this.F = F; this.cur = null; this.now = 0; this.on = true; this.auto = false; this.soft = false; this.lv = LEVEL.mid; F.on((k, p) => { if (k === 'pair') this.start(p); }); }
  /** ปุ่มของอาวุธชิ้นหนึ่งในท่าของเราเอง */
  key(p, e) { return OWN[e.k] || p.keys?.at(-1) || 'n'; }
  /** อาวุธชิ้นแรกของท่า ไว้บอกว่าแก้ด้วยปุ่มไหน */
  weapon(c) { const e = c.ev.find(e => e.k === 'grab' || !SKIP.has(e.k)); return e.k === 'grab' && c.main?.k === 'fall' ? 'g' : OWN[(e.k === 'grab' ? c.ev.find(e => !SKIP.has(e.k)) : e).k] || 'g'; }
  start(p) {
    const H = this.F.hero; if (!H || p.A !== H && p.V !== H) return; this.cur = null; const E = p.c.ev, own = p.A === H; if (own ? !this.on && !this.auto : !p.foe) return; let L;
    if (own) L = E.map((e, i) => ({ e, i, t: e.t, b: this.key(p, e) })).filter(q => !SKIP.has(q.e.k)); else { const w = this.weapon(p.c), i = E.findIndex(e => w === 'g' ? e.k === 'grab' || e.k === 'fall' : !SKIP.has(e.k)), e = E[i]; p.w = w; L = [{ e, i, t: e.t - .045, b: FIX[w].b, w }]; }
    L.forEach((q, i) => { q.from = i ? L[i - 1].t : 0; q.last = i === L.length - 1; }); if (L.length) this.cur = { p, own, L, t: 0 };
  }
  clear() { this.cur = null; }
  /** ท่าเข่าในวงกอด: เข่าลูกถัดไปยังไม่มาจนกว่าจะกดต่อ */
  hid(q) { const s = this.cur.p.stop; return s && q.t > s; }
  /** จังหวะถัดไปที่ยังไม่ปะทะ */
  get next() { return this.cur?.L.find(q => !q.hit && !this.hid(q)); }
  get lead() { return (this.cur.own ? this.lv.lead : this.lv.foe) * (this.soft ? 1.5 : 1); }
  /** ความเร็วของเวลา: ช้าลงให้วงแหวนหุบทันสายตา */
  tempo() { const q = this.cur && !this.auto && this.next; if (!q) return 1; return clamp((q.t - q.from) / this.lead, this.F.noslow ? .6 : .28, 1); }
  /** เหลืออีกกี่วินาทีจริงจะปะทะ */
  rem(q) { const a = this.cur.p.A.a; return (q.t - a.t + max(0, a.hold || 0)) / clamp(this.F.scale, .25, 1); }
  /** ไว้วาดบนจอ: { q, own, u = 1 ห่าง ถึง 0 ทับกัน, at = จุดปะทะ } */
  view() { const c = this.cur, q = c && this.next; if (!q || q.s !== undefined || c.p.over || c.p.freed) return null; const r = this.rem(q), l = min(this.lead, max(.3, (q.t - q.from) / (this.F.noslow ? .6 : .28))); if (r > l * 1.25) return null; const e = q.e; return { q, own: c.own, u: clamp(r / l, 0, 1.25), rem: r, at: c.p.V.a.pt(e.k === 'grab' || e.k === 'fall' ? 'solar' : e.v) || c.p.V.a.pt('solar') }; }
  /** กดปุ่มระหว่างท่าคู่: คืน true ถ้าปุ่มนี้เป็นของจังหวะ ไม่ต้องส่งต่อ */
  press(b) {
    const c = this.cur; if (!c || c.p.over || c.p.freed) return false; let q = null, d = 9; for (const x of c.L) { if (x.s !== undefined || this.hid(x)) continue; const o = x.hit ? x.hit - this.now : this.rem(x); if (abs(o) < abs(d)) { d = o; q = x; } }
    if (!q) return c.L.some(x => !x.hit && !this.hid(x)); if (c.t < .13 || d > min(.38, this.lead * .62) || c.own && (b === 'b' || b === 'd')) return true;
    const w = this.F.hero.wide || 0, k = this.soft ? 1.4 : 1, o = abs(d), esc = !c.own && b === 'd' && q.b !== 'd', g = b !== q.b && !esc ? 0 : o <= (this.lv.fine + .03 * w) * k ? 3 : o <= (this.lv.ok + .05 * w) * k ? 2 : 0; this.judge(q, g, g ? '' : b !== q.b && !esc ? 'ผิดปุ่ม' : d > 0 ? 'เร็วไป' : 'ช้าไป', esc); return true;
  }
  judge(q, g, why = '', esc = false) {
    const c = this.cur, { p } = c, F = this.F; q.s = g; if (c.own && q.last && !g && this.lv === LEVEL.hard) p.weak = true; if (c.own && q.hit) this.top(p, q, g); F.emit('beat', p, q, g, why, esc); if (!c.own && g) { this.cur = null; F.answer(p, q, esc ? 1 : g); }
  }
  /** กดช้ากว่าภาพนิดเดียว: เติมแรงส่วนที่หายไปให้ */
  top(p, q, g) { const V = p.V, x = q.full * (POWER[g] - this.lv.miss); if (g < 2 || x <= 0 || V.hp <= 0) return; V.hp -= x * V.tough; if (V.hp <= 0) this.F.fell(V, p.A, q.e, true); }
  /** อาวุธปะทะแล้ว: คืนตัวคูณแรง */
  strike(p, i, dmg) { const c = this.cur, q = c && c.p === p && c.L.find(q => q.i === i); if (!q) return 1; q.hit = this.now; q.full = dmg; if (!c.own) return 1; if (this.auto) this.judge(q, 3); return q.s === undefined || !q.s ? this.lv.miss : POWER[q.s]; }
  step(rdt) {
    this.now += rdt; const c = this.cur; if (!c) return; c.t += rdt; const p = c.p; if (!c.own) { const q = c.L[0]; if (q.s === undefined && p.A.a.t >= q.t + .045) this.judge(q, 0, 'ช้าไป'); if (this.cur === c && (p.over || p.freed)) this.cur = null; return; } const late = min(.16, this.lv.ok * (this.soft ? 1.4 : 1)); for (const q of c.L) if (q.s === undefined && q.hit && this.now - q.hit > late) this.judge(q, 0, 'ไม่ได้กด'); if (this.cur === c && (p.over || p.freed) && c.L.every(q => q.s !== undefined || !q.hit)) this.cur = null;
  }
}
