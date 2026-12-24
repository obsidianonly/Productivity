// หน้าจอระหว่างเล่น: หลอดพลัง ป้ายเป้าหมาย แถบหัวหน้าแก๊ง ป้ายใบ้ลำดับปุ่ม คำพูดเหนือหัว และหน้าจอฝึก
import { icon } from './icons.js';
import { BTN, TRIG, SKILL } from './moves.js';
import { need } from './grow.js';
import { B } from './pose.js';
import { wrap } from './anim.js';
const { min, max, round, hypot, atan2, ceil, abs, PI, floor } = Math;
export const $ = id => document.getElementById(id);
export const el = (tag, cls = '', text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export const KEY = { p: 'J', k: 'K', n: 'L', e: ';', b: 'Shift', d: 'Space' }, COL = { p: '#d3202b', k: '#2358b8', n: '#f2b01e', e: '#12806f', b: '#f3ece0', d: '#33262e', '*': '#ffffff' };
/** ป้ายปุ่มสี (ข้อความคงที่ทั้งหมด) */
export const chip = (b, cls = '') => `<kbd class="c ${b}${cls ? ' ' + cls : ''}">${BTN[b]}<small>${KEY[b]}</small></kbd>`;
export const chips = (seq, i = -1) => seq.map((b, k) => chip(b, k < i ? 'ok' : k === i ? 'now' : '')).join('');
const put = (e, k, v) => { const c = '_' + k; if (e[c] === v) return; e[c] = v; if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k === 'hidden') e.hidden = v; else if (k === 'cls') e.className = v; else e.style[k] = v; };

export class Hud {
  constructor({ S, save, grow, snd }) {
    Object.assign(this, { S, save, grow, snd }); this.bub = []; this.tags = []; this.ghost = 1; this.bghost = 1; this.notes = []; this.noteT = 0; this.payT = 0; this.bigT = 0; this.callT = 0; this.comboN = 0; this.comboT = 0; this.boss = null; this.goal = null; this.pts = null; this.ptAt = 0; this.mapT = 0; this.slowT = 0; this.d = null; this.hurtT = 0; this.touch = false;
    const F = $('float'); for (let i = 0; i < 7; i++) { const t = el('div', 'tag'); t.innerHTML = '<i></i><i></i>'; t.hidden = true; F.append(t); this.tags.push(t); } this.pads = {}; const P = $('pad'); for (const b of ['e', 'n', 'k', 'b', 'd', 'p']) { const q = el('button', b, BTN[b]); q.setAttribute('aria-label', BTN[b]); P.append(q); this.pads[b] = q; }
    $('menuBtn').innerHTML = icon('menu'); $('needle').innerHTML = icon('arrow'); $('stars').firstElementChild.innerHTML = [0, 1, 2].map(() => icon('badge')).join(''); $('keys').innerHTML = ['p', 'k', 'n', 'e', 'b', 'd'].map(b => chip(b)).join('') + '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน</span><span><kbd>E</kbd> วิ่ง</span><span><kbd>Q</kbd> เปลี่ยนเป้า</span><span><kbd>M</kbd> แผนที่</span><span><kbd>B</kbd> ท่ามวย</span>';
  }
  // ---------------------------------------------------------------- ข้อความและป้าย
  /** คำพูดเหนือหัว */
  say(f, text, sec = 2.4) { if (!f || !text) return; let q = this.bub.find(q => q.f === f); if (!q) { if (this.bub.length > 3) this.drop(this.bub[0]); q = { f, e: el('p', 'bub') }; $('float').append(q.e); this.bub.push(q); } q.e.textContent = text; q.e.classList.toggle('sub', !!this.staged); q.sub = !!this.staged; q.t = sec + .4; q.w = 0; q.e.classList.remove('in'); void q.e.offsetWidth; q.e.classList.add('in'); }
  drop(q) { q.e.remove(); this.bub.splice(this.bub.indexOf(q), 1); }
  note(text, sec = 3) { if (this.d) { this.tipE.textContent = text; this.tipT = sec; return; } if (this.notes.at(-1)?.[0] === text || this.noteT > 0 && $('note').textContent === text) return; this.notes.push([text, sec]); if (this.notes.length > 3) this.notes.shift(); if (this.noteT > 1.2) this.noteT = 1.2; }
  big(text, sub = '', cls = '') { const b = $('big'); b.className = cls; b.innerHTML = ''; b.append(el('b', '', text)); if (sub) b.append(el('span', '', sub)); void b.offsetWidth; b.classList.add('in'); this.bigT = cls ? 2.8 : 1; if (cls && this.noteT > 0) { this.notes.unshift([$('note').textContent, max(1.6, this.noteT)]); this.noteT = .01; } }
  /** ชื่อท่าตัวใหญ่ตอนออกท่าพิเศษ */
  call(s) { const c = $('call'); c.innerHTML = ''; c.append(el('b', '', s.th), el('span', '', s.kind)); c.classList.remove('in'); void c.offsetWidth; c.classList.add('in'); this.callT = 2.1; }
  zone(z, st, shut) { if (this.quiet) return; this.big(z.th, st.done ? 'ย่านนี้สงบแล้ว' : shut ? 'ลานของเจ้าเวียง ปราบให้ครบแปดย่านก่อน' : st.p <= 0 ? `หัวหน้า${z.gang}รออยู่` : `${z.gang}คุมอยู่ ${round(st.p)}%`, 'zone'); }
  reward({ title, xp, money, zone, p, small }) { const e = $('pay'); e.innerHTML = ''; e.append(el('b', '', title)); const l = el('p'); l.append(el('span', '', `ประสบการณ์ +${xp}`), el('span', '', `เงิน +${money} บาท`)); e.append(l); if (zone && !small) { const w = el('div', 'inf'), i = el('i'); i.style.width = `${min(100, p + 34)}%`; w.append(i); e.append(el('p', 'sub', p > 0 ? `${zone.gang}เหลืออิทธิพล ${round(p)}%` : `หัวหน้า${zone.gang}โผล่มาแล้ว`), w); setTimeout(() => { i.style.width = p + '%'; }, 500); } e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); this.payT = 5; }
  plate(b) { const e = $('plate'); this.staged = !!b; if (!b) { e.hidden = true; return; } e.innerHTML = ''; e.append(el('span', '', `หัวหน้า${b.z.gang}`), el('b', '', b.B.name), el('i', '', b.B.nick)); e.hidden = false; }
  bossBar(b) { this.boss = b; this.bghost = 1; $('boss').hidden = !b; if (b) { $('bossName').textContent = b.B.name; $('bossSub').textContent = b.z.gang || b.z.th || ''; } }

  // ---------------------------------------------------------------- หน้าจอฝึก
  /** แถบบางด้านบนจอ: ชื่อบทฝึก ปุ่มที่ต้องกด และปุ่มเลิก คำแนะนำโผล่ใต้แถบเฉพาะช่วงแรก ไม่ทับตัวนักมวย */
  drill(d) {
    this.d = d; const e = $('drill'), B = document.body.classList; B.toggle('drill', !!d); B.toggle('drill-run', d?.r?.id === 'run'); this.exi = -1; this.exk = null; if (!d) { e.hidden = true; return; } this.notes.length = 0; this.noteT = min(this.noteT, .1); this.dh = 0; while (this.bub.length) this.drop(this.bub[0]);
    e.innerHTML = ''; e.className = `k-${d.kind}${d.r?.id === 'spar' ? ' spar' : ''}`; const h = el('header'); this.cntE = el('span', 'cnt'); h.append(el('b', '', d.th), this.cntE); this.v = el('div', 'view'); this.j = el('p', 'judge'); this.tipE = el('p', 'tip', d.tip); e.append(h, this.v); if (!d.lesson) { const q = el('button', 'pill', 'เลิก'); q.onclick = () => this.onQuit?.(); e.append(q); } e.append(this.j, this.tipE); this.tipT = d.lesson ? 10 : 5.4;
    this.cv = null; if (d.kind === 'beat' || d.kind === 'gauge') { this.cv = el('canvas'); this.v.append(this.cv); } e.hidden = false; this.jt = 0; this.sig = ''; this.room();
  }
  /** ช่องว่างบนจอระหว่างแผงฝึกกับปุ่มด้านล่าง (สัดส่วนความสูงจอ) ให้กล้องจัดตัวละครลงกลางช่อง */
  room() { const h = innerHeight || 1, a = $('drill').getBoundingClientRect().bottom, L = ['keys', 'pad'].map(i => $(i).getBoundingClientRect()).filter(r => r.width && (r.width > innerWidth * .3 || innerWidth < innerHeight)); this.S.cam.room = [min(.6, (a + 14) / h), max(.62, (Math.min(h - 6, ...L.map(r => r.top)) - 4) / h)]; }
  judge(text, g) { if (!this.d) return; this.j.textContent = text; this.j.className = `judge g${g}`; void this.j.offsetWidth; this.j.classList.add('in'); this.jt = .8; }
  ctx(h) { const c = this.cv, w = c.clientWidth, d = min(2, devicePixelRatio || 1); if (!w) return null; if (c.width !== round(w * d) || c.height !== round(h * d)) { c.width = round(w * d); c.height = round(h * d); } const g = c.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h); return [g, w]; }
  /** ป้ายวิ่งเข้าหาวงแหวน */
  beat(r) {
    const q = this.cv && this.ctx(60); if (!q) return; const [g, w] = q, y = 30, X = 40, v = min(250, w * .56), R = 21; g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(0, y - 3, w, 6); g.textAlign = 'center'; g.textBaseline = 'middle'; for (let i = r.notes.length - 1; i >= 0; i--) { const n = r.notes[i], dt = n.t - r.t, x = X + dt * v; if (x > w + R || dt < -.6 || n.s > 0 && dt < -.12) continue; const u = n.s > 0 ? max(0, 1 + dt * 5) : 1; g.globalAlpha = n.s < 0 ? .25 : u; g.beginPath(); g.arc(x, y, n.s > 0 ? R * (1.5 - u * .5) : R, 0, 6.3); g.fillStyle = COL[n.b]; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#fff'; g.stroke(); if (n.b !== '*') { g.fillStyle = n.b === 'n' || n.b === 'b' ? '#2a1408' : '#fff'; g.font = '700 15px Kanit, sans-serif'; g.fillText(BTN[n.b], x, y + 1); } } g.globalAlpha = 1;
    g.beginPath(); g.arc(X, y, R + 5, 0, 6.3); g.lineWidth = 3.5; g.strokeStyle = '#ffc62b'; g.stroke();
  }
  gauge(v, [c, w], n, m) { const q = this.cv && this.ctx(52); if (!q) return; const [g, W] = q, p = 12, L = W - p * 2, X = u => p + u * L; g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(p, 18, L, 22); g.fillStyle = '#c98a10'; g.fillRect(X(c - w / 2), 18, L * w, 22); g.fillStyle = '#ffc62b'; g.fillRect(X(c - w * .225), 18, L * w * .45, 22); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(X(v) - 8, 6); g.lineTo(X(v) + 8, 6); g.lineTo(X(v) + 2, 20); g.lineTo(X(v) + 2, 46); g.lineTo(X(v) - 2, 46); g.lineTo(X(v) - 2, 20); g.fill(); put(this.cntE, 'text', `${n}/${m}`); }
  line(html, k = null) { if (this.sig === html) { if (k !== null && this.bar) this.bar.style.width = max(0, k) * 100 + '%'; return; } this.sig = html; this.v.innerHTML = html + (k !== null ? '<div class="time"><i></i></div>' : ''); const H = $('drill').offsetHeight; if (H !== this.dh) { this.dh = H; this.room(); } this.bar = this.v.querySelector('.time i'); if (this.bar) this.bar.style.width = max(0, k) * 100 + '%'; }
  callout(keys, i, k, n, m) { if (!this.d) return; put(this.cntE, 'text', m < 99 ? `${min(n + (keys ? 1 : 0), m)}/${m}` : ''); this.line(keys ? `<p class="seq">${chips(keys, i)}</p>` : `<p class="seq rest">${n >= m ? 'ครบแล้ว' : 'เตรียมตัว'}</p>`, m < 99 ? k : null); }
  time(left, all, n, m) { if (!this.d) return; put(this.cntE, 'text', m ? `ธง ${min(n + 1, m)}/${m}` : ''); this.line(`<p class="seq rest">${m ? '' : 'เหลือ '}${ceil(max(0, left))} วินาที</p>`, left / all); }
  count(ok, n, m) { if (!this.d) return; put(this.cntE, 'text', `${max(1, n)}/${m}`); this.line(`<p class="seq rest">รอด ${ok} ครั้ง</p>`, null); }
  /** สอบท่า: ไฟไล่บอกทีละขั้น ทำจังหวะเปิดก่อน แล้วกดตามป้าย (exi = กดถูกไปแล้วกี่ปุ่ม, -1 = จังหวะยังไม่เปิด) */
  exam(s, ok, m) { if (!this.d) return; put(this.cntE, 'text', `${ok}/${m}`); const i = ok >= m ? s.seq.length : this.exi; this.line(`<p class="seq"><span class="trig ${i < 0 ? 'now' : 'ok'}">${TRIG[s.trig].th}</span>${chips(s.seq, i)}</p>`, i >= 0 && this.exk ? this.exk : null); }
  /** กล่องสอนเล่น */
  tutor(o) { const e = $('tutor'); if (!o) { e.hidden = true; this.tu = ''; return; } const sig = o.text + (o.n ?? ''); if (this.tu === sig) return; this.tu = sig; e.innerHTML = ''; const p = el('p'); p.innerHTML = o.text; e.append(p); if (o.m) e.append(el('span', 'cnt', `${o.n} จาก ${o.m}`)); const b = el('button', 'pill', 'ข้ามการสอน'); b.onclick = () => this.onSkip?.(); e.append(b); e.hidden = false; }

  // ---------------------------------------------------------------- ป้ายใบ้ท่าพิเศษ
  hints() {
    const { F, H } = this.S, e = $('hints'), g = F.gap; let L = [], k = 0, head = '', next = new Set(); if (this.lesson) L = []; if (F.hero.s === 'pair' || F.peace) { L = []; } else if (g) { head = TRIG[g.kind].th; k = g.t / g.T; for (const s of H.list(g.kind)) { const ok = g.keys.every((b, i) => s.seq[i] === b); if (ok || !g.keys.length) L.push([s, g.keys.length]); } if (!L.length && !g.keys.length) head += ' สวนกลับเลย'; }
    else if (H.cl && !H.cl.p) { head = 'กอดคอ'; k = H.cl.t / 2.8; const K = H.cl.keys; for (const s of H.list('clinch')) { let i = 0; if (s.id === 'plam') i = 0; else for (let n = min(s.seq.length - 1, K.length); n > 0; n--) if (K.slice(-n).every((b, j) => s.seq[j] === b)) { i = n; break; } L.push([s, i]); } if (!L.length) L.push([{ id: 'c', th: 'ตีเข่า', seq: ['n', 'n'] }, 0]); }
    else { const h = H.hint(); if (h.length) { head = h[0].s.trig === 'stagger' ? TRIG.stagger.th : ''; L = h.map(q => [q.s, q.i]); } }
    const ex = this.d?.r?.id === 'exam' && this.d.r.skill; if (ex) { const q = L.find(q => q[0] === ex), c = /combo|will/.test(ex.trig) || ex.trig === 'stagger' && H.lock?.s === 'stag'; this.exi = q ? q[1] : c ? 0 : -1; this.exk = q && k ? k : null; L = []; head = ''; if (this.exi >= 0 && this.exi < ex.seq.length && F.hero.s !== 'pair') next.add(ex.seq[this.exi]); k = 0; }
    L.sort((a, b) => b[1] - a[1] || b[0].lv - a[0].lv); L = L.slice(0, this.S.w < 620 ? 3 : this.S.h < 385 ? 4 : 5); for (const [s, i] of L) if (i < s.seq.length) next.add(s.seq[i]); const html = head || L.length ? (head ? `<p class="h">${head}</p>` : '') + (g || H.cl && !H.cl.p ? '<div class="time"><i></i></div>' : '') + `<div class="l">${L.map(([s, i]) => `<p><b>${s.th}</b>${chips(s.seq, i)}</p>`).join('')}</div>` : '';
    this.S.cam.leanTo = !html ? [0, 0] : this.S.h <= 520 && this.S.w >= 560 ? [.1, this.S.h < 385 ? -.08 : 0] : this.S.w < this.S.h ? [0, -.19] : [0, 0];       // มือถือ: เลื่อนภาพให้นักมวยพ้นแผงเลือกท่า
    put(e, 'html', html); if (k && html) { const b = e.querySelector('.time i'); if (b) b.style.width = max(0, k) * 100 + '%'; } for (const b in this.pads) { const on = next.has(b); if (this.pads[b]._n !== on) { this.pads[b]._n = on; this.pads[b].classList.toggle('next', on); } }
  }

  // ---------------------------------------------------------------- ทุกเฟรม
  /** px ของจุดเหนือหัว */
  over(f, up) { const p = f.a.body.p, i = B.head * 3; return this.S.project(p[i], p[i + 1] + (up + (f.a.fit ? .42 : 0)) * f.a.sc, p[i + 2]); }
  frame(dt) {
    if (this.d) put(this.tipE, 'cls', (this.tipT -= dt) > 0 ? 'tip in' : 'tip');
    const { S, save: { s }, grow } = this, F = S.F, h = F.hero, W = S.w, HH = S.h, k = max(0, h.hp / h.hpMax);
    this.ghost += (k - this.ghost) * (k > this.ghost ? 1 : min(1, dt * 2.6)); put($('hpBar'), 'transform', `scaleX(${k.toFixed(3)})`); put($('hpGhost'), 'transform', `scaleX(${this.ghost.toFixed(3)})`); put($('hpText'), 'text', `${ceil(h.hp)}`); put($('staBar'), 'transform', `scaleX(${(h.sta / h.staMax).toFixed(3)})`); put($('willBar'), 'transform', `scaleX(${(h.will / 100).toFixed(3)})`); $('vital').classList.toggle('low', k < .28 && h.alive); $('willBar').parentElement.classList.toggle('full', h.will >= 99.5);
    put($('lv'), 'text', String(s.lv)); put($('xpRing'), 'strokeDashoffset', String(round(100 - 100 * (s.lv >= 40 ? 1 : s.xp / need(s.lv))))); put($('money'), 'text', `${s.money.toLocaleString('th-TH')} บาท`); const up = s.sp + s.kp; put($('points'), 'hidden', !up); if (up) put($('points'), 'text', s.sp ? `อัปค่าพลัง ${s.sp}${this.S.w < 385 ? '' : ' แต้ม'}` : `ปลดท่าได้ ${s.kp}${this.S.w < 385 ? '' : ' ท่า'}`); this.hurtT = max(0, this.hurtT - dt * 1.8); put($('hurt'), 'opacity', (min(1, this.hurtT + (k < .28 && h.alive ? .30 + .12 * Math.sin(performance.now() / 260) : 0))).toFixed(2));
    // หัวหน้าแก๊ง
    if (this.boss) { const f = this.boss.f, q = max(0, f.hp / f.hpMax); this.bghost += (q - this.bghost) * min(1, dt * 2.2); put($('bossBar'), 'transform', `scaleX(${q.toFixed(3)})`); put($('bossGhost'), 'transform', `scaleX(${this.bghost.toFixed(3)})`); }
    // ป้ายศัตรู
    let n = 0; for (const f of F.list) { if (f === h || !f.alive || f === this.boss?.f || n >= this.tags.length) continue; const foe = f.team === 'gang' && f.aware || f.mad > 0 && f.team !== 'folk' || f.mad > 0 && f.civ; if (!foe || f.keep || f.dist(h) > 13) continue; const [x, y, on] = this.over(f, .30); if (!on || x < 0 || x > 1) continue; const t = this.tags[n++], q = max(0, f.hp / f.hpMax); put(t, 'hidden', false); put(t, 'transform', `translate(${round(x * W)}px, ${round(max(.02, y) * HH)}px)`); put(t.firstChild, 'transform', `scaleX(${q.toFixed(2)})`); put(t.lastChild, 'transform', `scaleX(${max(0, f.brk / f.brkMax).toFixed(2)})`); t.classList.toggle('lock', S.H.lock === f); } for (; n < this.tags.length; n++) put(this.tags[n], 'hidden', true);
    // คำพูด
    for (const q of [...this.bub]) { q.t -= dt; const f = q.f; if (q.t <= 0 || f.out || q.sub && !this.staged) { this.drop(q); continue; } if (q.sub) { q.e.style.transform = q.e.style.visibility = ''; q.e.style.opacity = min(1, q.t * 3); continue; } const [x, y, on] = this.over(f, .42), d = f.dist ? f.dist(h) : 0, ok = on && d < 45 && x > -.1 && x < 1.1; q.e.style.visibility = ok ? '' : 'hidden'; if (!ok) continue; q.w ||= q.e.offsetWidth; const cx = min(W - q.w / 2 - 10, max(q.w / 2 + 10, x * W)); q.e.style.transform = `translate(${round(cx)}px, ${round(max(70, y * HH))}px)`; q.e.style.opacity = min(1, q.t * 3); }
    // ป้ายข้อความ
    this.noteT -= dt; if (this.noteT <= 0) { if (this.notes.length && !(this.bigT > .25)) { const [t, sec] = this.notes.shift(); $('note').textContent = t; $('note').classList.add('in'); this.noteT = sec; } else if (this.noteT > -1) { $('note').classList.remove('in'); this.noteT = -9; } } if (this.payT > 0 && (this.payT -= dt) <= 0) $('pay').classList.remove('in'); if (this.bigT > 0 && (this.bigT -= dt) <= 0) $('big').classList.remove('in'); if (this.callT > 0 && (this.callT -= dt) <= 0) $('call').classList.remove('in'); if (this.jt > 0 && (this.jt -= dt) <= 0) this.j.classList.remove('in');
    if (this.comboT > 0 && (this.comboT -= dt) <= 0) this.comboN = 0; put($('combo').firstElementChild, 'text', String(this.comboN)); $('combo').classList.toggle('in', this.comboN > 2); document.body.classList.toggle('cine', this.staged || !!S.cam.cine && !S.cam.cine.out); this.hints(); this.lead(dt);
  }
  lead(dt) {
    const S = this.S, P = S.P, g = this.goal, e = $('goal'); put(e, 'hidden', !g); if (g) { const has = g.x !== undefined; if (this.flat !== !has) { this.flat = !has; e.classList.toggle('flat', !has); } put($('goalName'), 'text', g.th); const d = has ? hypot(g.x - P.x, g.y - P.y) : 0; put($('goalSub'), 'text', [g.left ? `เหลือ ${g.left} คน` : g.sub || '', has && d > 8 ? d > 950 ? `${(d / 1000).toFixed(1)} กม.` : `${round(d / 5) * 5} ม.` : ''].filter(Boolean).join(' · ')); if (has) put($('needle'), 'transform', `rotate(${round(-wrap(atan2(g.x - P.x, -(g.y - P.y)) - S.cam.dir) * 180 / PI)}deg)`); }
    const A = $('auto'), can = !!g && g.x !== undefined && !this.d && hypot(g.x - P.x, g.y - P.y) > 14; put(A, 'hidden', !can && !S.guide); put(A, 'text', S.guide ? 'หยุดเดินเอง' : 'เดินไปให้');
    if ((this.mapT -= dt) < 0) { this.mapT = .12; const now = performance.now(); if (g?.x === undefined) this.pts = null; else if (now > this.ptAt) { this.ptAt = now + 2500; const r = hypot(g.x - P.x, g.y - P.y) > 12 ? S.roads.route([P.x, P.y], [g.x, g.y]) : null; this.pts = r?.pts || null; } this.map.mini($('miniMap'), P, P.yaw, this.pts, this.map.mark(g), 190); put($('where'), 'text', this.story?.zone?.th || ''); }
  }
  stars(n, max_ = 3) { const e = $('stars'); e.hidden = !n; if (!n) return; [...e.firstElementChild.children].forEach((q, i) => q.classList.toggle('on', i < n)); }
  prompt(p) { const e = $('use'); put(e, 'hidden', !p); if (p) put(e, 'html', `<kbd>F</kbd>${p.th}${p.sub ? `<small>${p.sub}</small>` : ''}`); this.act = p; }
}
