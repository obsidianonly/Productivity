// สถานที่ ตราประทับ และภารกิจ
export const CAT = { gate: 'ประตู', corner: 'แจ่ง', wat: 'วัด', city: 'จุดสำคัญ' };
export const MISSIONS = [
  { id: 'heart', name: 'ใจกลางเวียง', note: 'เก้าจุดรอบสี่แยกกลางเวียง เดินถึงกันได้หมด', keys: ['phantao', 'chediluang', 'inthakhin', 'mangrai', 'burirat', 'folklife', 'threekings', 'artcentre', 'sadue'] },
  { id: 'gates', name: 'ห้าประตูเวียง', note: 'ประตูเมืองทั้งห้าที่เปิดออกข้ามคูน้ำ', keys: ['thaphae', 'chiangmaigate', 'saenpung', 'suandok', 'changphueak'] },
  { id: 'corners', name: 'สี่แจ่งเวียง', note: 'ป้อมอิฐสี่มุมเมือง คำว่าแจ่งแปลว่ามุม', keys: ['siphum', 'katam', 'kuhueang', 'hualin'] },
  { id: 'lucky', name: 'วัดนามมงคล', note: 'แปดวัดชื่อเป็นมงคลที่อยู่ในคูเมือง อีกหนึ่งวัดในชุดเก้าวัดคือวัดลอยเคราะห์ อยู่นอกคูเมือง', keys: ['chiangman', 'dapphai', 'duangdi', 'sikoet', 'chaiphrakiat', 'prasat', 'muenlan', 'muenngoen'] },
  { id: 'wats', name: 'ไหว้ครบทุกวัด', note: 'ทุกวัดในคูเมืองที่มีในแผนที่', keys: null },
];
const KEY = 'wiang-1';
const inside = (p, x, y) => { let c = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; };

export class Quest {
  constructor(rows, wats, undelta) {
    this.P = rows.map(([key, cat, name, en, text, x, y, az, lx, ly, ring, street, src]) => ({ key, cat, name, en, text, x, y, az, lx, ly, street, src, ring: ring >= 0 ? undelta(wats[ring].ring) : null }));
    this.by = new Map(this.P.map(p => [p.key, p])); this.M = MISSIONS.map(m => ({ ...m, keys: m.keys || this.P.filter(p => p.cat === 'wat').map(p => p.key) }));
    this.s = { stamps: {}, mission: 'heart', target: null, at: null, set: {} }; this.here = null; this.goal = null;
  }
  /** รวมข้อมูลที่บันทึกไว้ (ตราประทับไม่หาย แม้มาจากหลายแหล่ง) */
  merge(o) {
    if (!o || typeof o !== 'object') return;
    for (const [k, t] of Object.entries(o.stamps || {})) if (this.by.has(k) && Number.isFinite(t)) this.s.stamps[k] = Math.min(t, this.s.stamps[k] ?? Infinity);
    if (this.M.some(m => m.id === o.mission)) this.s.mission = o.mission; if (o.target === null || this.by.has(o.target)) this.s.target = o.target;
    if (Array.isArray(o.at) && o.at.length === 3 && o.at.every(Number.isFinite)) this.s.at = o.at; if (o.set && typeof o.set === 'object') Object.assign(this.s.set, o.set);
  }
  load() { try { this.merge(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch { /* เบราว์เซอร์ไม่ให้เก็บข้อมูล: เล่นได้ตามปกติ */ } }
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.s)); } catch { /* เช่นเดียวกัน */ } }
  has(k) { return this.s.stamps[k] !== undefined; }
  count(m) { return m.keys.filter(k => this.has(k)).length; }
  get total() { return Object.keys(this.s.stamps).length; }
  get mission() { return this.M.find(m => m.id === this.s.mission) || this.M[0]; }
  /** สถานที่ที่ยืนอยู่ตอนนี้ */
  find(x, y) { let best = null, bd = 1e9; for (const p of this.P) { const d = Math.min(Math.hypot(p.lx - x, p.ly - y), Math.hypot(p.x - x, p.y - y)), r = p.cat === 'gate' ? 34 : p.cat === 'corner' ? 40 : p.cat === 'city' ? 26 : 22; if ((d < r || (p.ring && inside(p.ring, x, y))) && d < bd) { bd = d; best = p; } } return best; }
  /** จุดหมายถัดไป: ที่ผู้เล่นเลือกเอง หรือที่ใกล้ที่สุดในภารกิจที่ยังไม่ได้ตรา */
  next(x, y) {
    if (this.s.target && !this.has(this.s.target)) return this.goal = this.by.get(this.s.target);
    let best = null, bd = 1e9; for (const k of this.mission.keys) if (!this.has(k)) { const p = this.by.get(k), d = Math.hypot(p.x - x, p.y - y) - (p === this.goal ? 30 : 0); if (d < bd) { bd = d; best = p; } }
    return this.goal = best;
  }
  /** ประทับตรา: คืนภารกิจที่เพิ่งครบ */
  stamp(p) { if (this.has(p.key)) return null; this.s.stamps[p.key] = Date.now(); if (this.s.target === p.key) this.s.target = null; this.save(); return this.M.filter(m => m.keys.includes(p.key) && this.count(m) === m.keys.length); }
  /** ภารกิจถัดไปที่ยังไม่ครบ */
  advance() { const m = this.M.find(q => this.count(q) < q.keys.length); if (m) this.s.mission = m.id; this.save(); return m; }
}
