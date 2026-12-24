// หน้าอ่านตำรามวยไทยในแท็บท่ามวย: สารบัญ เนื้อหา และแถบดูท่าทีละขั้นบนเวทีสาธิต
import { $, el, chips } from './hud.js';
import { icon } from './icons.js';
import { SKILLS, SCHOOL, TRIG } from './moves.js';
import { READ, BASE, MOVE, HARD } from './tamra.js';
const SEC = [['read', 'เริ่มอ่าน'], ['base', 'พื้นฐาน'], ['แม่ไม้', 'แม่ไม้'], ['ลูกไม้', 'ลูกไม้'], ['ท่าเสริม', 'ท่าเสริม']];
/** ทุกหน้าเรียงตามสารบัญ */
export const PAGES = [...READ.map(p => ({ ...p, sec: 'read' })), ...BASE.map(p => ({ ...p, sec: 'base' })), ...SEC.slice(2).flatMap(([k]) => SKILLS.filter(s => s.kind === k).map(s => ({ ...MOVE[s.id], id: s.id, th: s.th, clip: s.id, sec: k, sk: s })))];
export const PAGE = Object.fromEntries(PAGES.map(p => [p.id, p]));
const btn = (cls, text, on, ic) => { const b = el('button', cls); if (ic) b.innerHTML = icon(ic); b.append(text); b.onclick = on; return b; }, ul = L => { const u = el('ul', 'tips'); for (const t of L) u.append(el('li', '', t)); return u; };

export class Tamra {
  constructor(ui) { this.ui = ui; this.on = false; this.id = 'safe'; this.sec = 'all'; this.toc = true; this.step = -1; }
  /** หน้าที่เปิดอ่านได้: บทอ่านกับพื้นฐานเปิดตั้งแต่แรก แม่ไม้เปิดเมื่อได้ท่านั้นแล้ว */
  can(p) { return !p.sk || this.ui.grow.own(p.id); }
  get seen() { return this.ui.save.s.seen; }
  /** เปิดหน้า id */
  go(id) { if (PAGE[id]) this.id = id; this.toc = false; this.on = true; this.ui.page_book(); }
  draw() {
    const P = $('pBook'), p = PAGE[this.id], open = this.can(p); if (open && !this.toc) this.seen['t:' + p.id] = true; P.classList.toggle('toc', this.toc); P.classList.toggle('bare', !open || !p.s); this.list(); this.page(p, open);
    if (open && p.s) { this.step = -1; this.ui.onDemo?.('study', { clip: p.clip, cues: p.s.map(q => q[0]) }); if (matchMedia('(prefers-reduced-motion: reduce)').matches) this.seek(0); }
  }
  list() {
    const C = $('chips'), e = $('moves'), top = e.parentElement.scrollTop, g = this.ui.grow; C.innerHTML = e.innerHTML = ''; for (const [k, th] of [['all', 'ทั้งหมด'], ...SEC]) { const b = el('button', '', th); b.setAttribute('aria-pressed', String(this.sec === k)); b.onclick = () => { this.sec = k; this.list(); }; C.append(b); }
    for (const [k, th] of SEC) {
      if (this.sec !== 'all' && this.sec !== k) continue; const L = PAGES.filter(p => p.sec === k), n = L.filter(p => this.can(p)).length, h = el('h3', '', k === 'read' ? 'อ่านก่อนฝึก' : k === 'base' ? 'พื้นฐานที่ทุกท่าต้องใช้' : th); if (L[0].sk) h.append(el('small', '', `เปิดแล้ว ${n} จาก ${L.length} ท่า ได้ท่าไหนในเกม หน้านั้นจะเปิดให้อ่าน`)); e.append(h); let grp = null;
      for (const p of L) {
        if (p.grp && p.grp !== grp) e.append(el('h4', '', grp = p.grp)); const open = this.can(p), c = p.sk && !open ? g.can(p.id) : 'own', b = el('button', 'mv ' + (open ? 'own' : c)); b.dataset.id = p.id; b.setAttribute('aria-pressed', String(p.id === this.id)); const l = el('span', 'nm'); l.append(el('b', '', p.th)); if (open && p.hard) l.append(el('span', 'sub', HARD[p.hard])); const r = el('span', 'st');
        if (!open) { r.innerHTML = icon('lock'); r.append(c === 'ok' ? 'ปลดได้' : c === 'kp' ? 'ขาดแต้มวิชา' : `เลเวล ${p.sk.lv}`); } else r.textContent = this.seen['t:' + p.id] ? 'อ่านแล้ว' : p.sk ? 'ใหม่' : ''; if (open && !this.seen['t:' + p.id] && p.sk) r.className = 'st new'; b.append(l, r); b.onclick = () => this.go(p.id); e.append(b);
      }
    } e.parentElement.scrollTop = top;
  }
  page(p, open) {
    const e = $('read'); e.innerHTML = ''; e.scrollTop = 0; $('beats').innerHTML = ''; const h = el('header'); h.append(el('h2', '', p.th)); if (p.sk) h.append(el('span', 'sub', `${p.sk.kind} · ในเกมอยู่${/^มวย/.test(SCHOOL[p.sk.school]) ? 'สาย' : 'กลุ่ม'}${SCHOOL[p.sk.school]}`)); if (open && p.hard) h.append(el('span', 'hard h' + p.hard, HARD[p.hard])); e.append(h);
    if (!open) { const c = this.ui.grow.can(p.id); e.append(el('p', 'lead', p.n), el('p', '', c === 'ok' ? 'หน้านี้ยังไม่เปิด ท่านี้ปลดได้แล้ว ใช้ 1 แต้มวิชา แล้วกลับมาอ่านวิธีฝึกทีละขั้น' : c === 'kp' ? 'หน้านี้ยังไม่เปิด เลเวลถึงแล้วแต่ยังขาดแต้มวิชา ขึ้นเลเวลอีกหนึ่งขั้นจะได้เพิ่ม' : `หน้านี้ยังไม่เปิด ต้องถึงเลเวล ${p.sk.lv} แล้วปลดท่านี้ก่อน`), btn('btn main', 'ไปที่ท่านี้ในสมุดเกม', () => this.game(p.id))); this.nav(e, p); return; }
    if (p.body) { e.append(el('p', 'lead', p.lead)); for (const [k, v] of p.body) { if (k === 'h') e.append(el('h3', '', v)); else if (k === 'p') e.append(el('p', '', v)); else if (k === 'l') e.append(ul(v)); else { const d = el('dl'); for (const [a, b] of v) d.append(el('dt', '', a), el('dd', '', b)); e.append(d); } } this.nav(e, p); return; }
    this.bar(p); if (p.n) e.append(el('p', 'lead', p.n)); e.append(el('p', p.n ? '' : 'lead', p.u), el('h3', '', 'ทำทีละขั้น')); const o = el('ol', 'do'); p.s.forEach(([, t], i) => { const l = el('li'), b = el('button'); b.append(el('i', '', String(i + 1)), el('span', '', t)); b.onclick = () => this.seek(i); l.append(b); o.append(l); }); e.append(o);
    e.append(el('h3', '', 'จุดสำคัญ'), ul(p.k), el('h3', '', 'ที่มักทำผิด'), ul(p.x), el('h3', '', 'ฝึกคนเดียว'), el('p', '', p.a), el('h3', '', 'ฝึกกับคู่'), el('p', '', p.b)); if (p.f) e.append(el('h3', '', 'ถ้าเขาใช้ท่านี้กับเรา'), el('p', '', p.f));
    if (p.w || p.hard > 1) { const w = el('div', 'care'); w.append(el('b', '', 'ระวัง'), el('p', '', [p.w, p.hard === 3 ? 'ท่านี้เสี่ยงบาดเจ็บทั้งสองฝ่าย อ่านเพื่อความรู้ก่อน แล้วไปฝึกกับครูที่ค่าย' : p.hard === 2 ? 'ฝึกพื้นฐานให้มั่นก่อน และเริ่มที่ความเร็วช้าเสมอ' : ''].filter(Boolean).join(' '))); e.append(w); }
    if (p.o) e.append(el('p', 'sub', p.o)); if (p.sk) { const s = el('p', 'seq'); s.innerHTML = `<span class="trig">${TRIG[p.sk.trig].th}</span>${chips(p.sk.seq)}`; e.append(el('h3', '', 'กดในเกม'), s, btn('btn', 'ดูในสมุดเกม', () => this.game(p.id))); } this.nav(e, p);
  }
  /** แถบใต้เวที: เล่นทั้งท่า หรือหยุดดูทีละขั้น */
  bar(p) { const B = $('beats'); B.append(btn('all', 'ทั้งท่า', () => this.seek(null), 'play')); p.s.forEach((q, i) => { const b = btn('', String(i + 1), () => this.seek(i)); b.setAttribute('aria-label', `ขั้นที่ ${i + 1}`); B.append(b); }); this.hold = null; this.press(); }
  press() { [...$('beats').children].forEach((b, i) => { b.setAttribute('aria-pressed', String(this.hold === null ? i === 0 : i === this.hold + 1)); }); }
  seek(k) { this.hold = k; this.press(); this.ui.demo?.seek(k); if (k !== null) $('read').querySelectorAll('.do li')[k]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  /** เวทีบอกว่าถึงขั้นไหนแล้ว */
  tell(k) { this.step = k; if (!this.on) return; $('read').querySelectorAll('.do button').forEach((b, i) => { if (i === k) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); [...$('beats').children].forEach((b, i) => b.classList.toggle('now', i === k + 1)); }
  nav(e, p) { const L = PAGES.filter(q => this.can(q) || q === p), i = L.indexOf(p), r = el('nav'); r.setAttribute('aria-label', 'หน้าก่อนหน้าและถัดไป'); for (const [q, t] of [[L[i - 1], 'ก่อนหน้า'], [L[i + 1], 'ถัดไป']]) if (q) { const b = el('button', t === 'ถัดไป' ? 'next' : ''); b.append(el('small', '', t), el('b', '', q.th)); b.onclick = () => this.go(q.id); r.append(b); } e.append(r); }
  game(id) { this.on = false; this.ui.pick = id; this.ui.school = null; this.ui.kind = 'all'; this.ui.page_book(); $('pBook').scrollTop = 0; $('moves').querySelector(`[data-id=${id}]`)?.scrollIntoView({ block: 'nearest' }); if (innerWidth < 760) $('pBook').scrollTop = 0; }
}
