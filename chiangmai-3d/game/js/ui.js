// ทุกอย่างบนจอที่ไม่ใช่ฉากสามมิติ: หน้าแรก แถบภารกิจ แผนที่ การ์ดสถานที่ สมุดตราประทับ ตั้งค่า
import { icon, stamp, art } from './icons.js';
import { CAT } from './quest.js';
import { LOOKS, LEVEL } from './game.js';
import { Path } from './roads.js';

const $ = id => document.getElementById(id), { hypot, min, max, atan2, sin, cos, round, PI } = Math;
/** สร้างองค์ประกอบ: ข้อความจากข้อมูลใส่เป็นตัวอักษรเสมอ ไม่ใช่ HTML */
const h = (tag, o = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(o)) if (k === 'on') e.addEventListener('click', v); else if (k === 'svg') e.innerHTML = v; else if (k === 'cls') e.className = v; else if (k.startsWith('aria-')) e.setAttribute(k, v); else if (v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat().filter(v => v || v === 0)); return e; };
/** ชื่อสถานที่ที่ตัดบรรทัดสวย: วงเล็บไม่ขาดกลาง และคำว่ามังรายไม่แยกกัน */
const nice = t => { const [a, b] = t.replace('มังราย', 'มัง\u2060ราย').split(/ (?=\()/); return b ? [a + ' ', h('span', { cls: 'n' }, b)] : [a]; };
const metres = d => d < 1000 ? `${max(0, round(d / 5) * 5)} ม.` : `${(d / 1000).toFixed(1)} กม.`;
const TABS = [['pMap', 'map', 'แผนที่'], ['pBook', 'book', 'สมุดตรา'], ['pSet', 'gear', 'ตั้งค่า'], ['pHelp', 'help', 'วิธีเล่น'], ['pData', 'data', 'ที่มา']];
const wrap = a => atan2(sin(a), cos(a));

export class UI {
  constructor({ game, quest, map, sound }) {
    Object.assign(this, { game, quest, map, sound }); this.paused = false; this.t = 0; this.near = null; this.card = null; this.route = null; this.view = null; this.cat = ''; this.picked = null; this.hits = []; this.noteT = 0; this.keysT = 22; this.wall = 0;
    for (const [id, n] of [['menuBtn', 'menu'], ['needle', 'arrow'], ['run', 'run'], ['jump', 'jump'], ['wai', 'wai'], ['close', 'close'], ['toMe', 'arrow']]) $(id).innerHTML = icon(n);
    $('run').ariaLabel = 'วิ่ง'; $('jump').ariaLabel = 'โดด'; $('wai').ariaLabel = 'ไหว้ หรือประทับตรา';
    for (const [id, f] of [['menuBtn', () => this.open('pMap')], ['quest', () => this.open('pBook')], ['mini', () => this.open('pMap')], ['auto', () => this.auto()], ['close', () => this.shut()], ['jump', () => this.action('jump')], ['wai', () => this.action('act')], ['run', () => { this.input.run = !this.input.run; $('run').setAttribute('aria-pressed', this.input.run); }], ['start', () => this.play(!!this.quest.s.at)], ['fresh', () => this.play(false)]]) $(id).addEventListener('click', f);
    $('tabs').append(...TABS.map(([id, i, name]) => { const b = h('button', { role: 'tab', id: 't-' + id, 'aria-controls': id, 'aria-selected': 'false', on: () => this.tab(id), svg: icon(i) }); b.append(h('span', {}, name)); return b; }));
    $('whoList').append(...this.who('a')); game.events = { auto: (on, ok) => { this.autoOff(); const q = this.quest.goal; if (ok && q && hypot(q.x - game.P.x, q.y - game.P.y) < 8) game.face(q.lx, q.ly); if (ok === false) this.note('ทางนี้เดินให้เองไม่ได้ ลองเดินเองหรือวาร์ป'); }, border: () => { if (this.wall <= 0) { this.wall = 7; this.note('สุดเขตเวียงแล้ว เดินได้เฉพาะในคูเมือง'); } } };
    this.mapEvents(); this.data(); this.autoOff(); this.pinIcon = null;
    $('panel').addEventListener('keydown', e => { if (e.key !== 'Tab') return; const L = [...$('panel').querySelectorAll('button,input,a[href]')].filter(x => x.offsetParent); const a = L[0], z = L.at(-1); if (e.shiftKey && document.activeElement === a) { z.focus(); e.preventDefault(); } else if (!e.shiftKey && document.activeElement === z) { a.focus(); e.preventDefault(); } });
  }
  // ---------------------------------------------------------------- หน้าแรก
  who(n) { return Object.entries(LOOKS).map(([k, v]) => { const r = h('input', { type: 'radio', name: 'who-' + n, id: `who-${n}-${k}`, value: k }); r.checked = k === this.game.look; r.addEventListener('change', () => { this.game.dress(k); this.quest.s.set.who = k; this.quest.save(); for (const o of document.querySelectorAll('input[name^="who-"]')) o.checked = o.value === k; }); return h('label', { for: r.id }, r, h('img', { src: `img/who-${k}.webp`, alt: '', width: 120, height: 160 }), h('span', {}, v.name)); }); }
  ready() { const at = this.quest.s.at, s = $('start'); s.disabled = false; $('load').textContent = at ? 'เดินต่อจากที่ค้างไว้' : 'เริ่มเดิน'; $('fresh').hidden = !at; $('poster').classList.add('off'); setTimeout(() => $('poster').remove(), 1000); this.layout(); }
  layout() { const g = this.game; if (g.mode === 'title') { const r = $('board').getBoundingClientRect(), W = innerWidth, H = innerHeight; g.shift = r.width > W * .8 ? [0, -r.height / H / 2, 1, 1 - r.height / H] : [r.width / W / 2, 0, 1 - r.width / W, 1]; g.cam.sh = -1; } if (!$('panel').hidden) this.drawMap(); }
  play(saved) {
    const g = this.game, q = this.quest, at = q.s.at; if (g.mode === 'play') return; this.sound.start(); this.sound.set(this.sound.on);
    if (saved && at) { const W = g.world; out: for (const r of [0, .5, 1, 1.5, 2.2, 3]) for (let k = 0; k < (r ? 8 : 1); k++) { const x = at[0] + r * cos(k * PI / 4), y = at[1] + r * sin(k * PI / 4); if (W.inPlay(x, y) && !W.blocked(x, y, .28)) { g.warp(x, y, at[2]); break out; } } } g.enter(g.still || (saved && at)); this.input.on = true; this.input.take(); $('title').classList.add('off'); setTimeout(() => { $('title').hidden = true; }, 700); $('hud').hidden = false; $('view').focus?.({ preventScroll: true });
    this.sync(); this.t = 0; if (this.input.touch && !q.total) setTimeout(() => { if (!q.total && !this.paused && g.P.far < 6) this.note('ลากวงกลมซ้ายล่างเพื่อเดิน ลากที่อื่นบนจอเพื่อหันมอง', 7); }, g.fly ? 2600 : 600);
  }
  // ---------------------------------------------------------------- ทุกเฟรม
  frame(dt) {
    const { game: g, quest: q } = this, P = g.P; if (g.mode !== 'play') return; this.t -= dt; this.wall -= dt; if (this.noteT > 0 && (this.noteT -= dt) <= 0) $('note').classList.remove('on');
    if (this.keysT > 0 && (this.keysT -= dt * (P.far > 25 ? 3 : 1)) <= 0) $('keys').classList.add('off');
    if (this.t <= 0) { this.t = .12; this.look(); }
    const goal = q.goal, R = this.route, yaw = g.C.yaw;
    if (goal) { let tx = goal.lx, ty = goal.ly; if (R && hypot(goal.lx - P.x, goal.ly - P.y) > 34) [tx, ty] = R.P.at(R.s + 15); $('needle').style.transform = `rotate(${((atan2(tx - P.x, ty - P.y) - yaw) * 180 / PI).toFixed(1)}deg)`; }
    this.mt = (this.mt || 0) - dt; if (this.mt <= 0) { this.mt = .05; this.map.mini($('miniMap'), P, yaw, R?.pts, goal); }
    this.pin(goal, yaw);
  }
  /** งานที่ทำราว 8 ครั้งต่อวินาที: อยู่ที่ไหน จุดหมายอะไร เส้นทางยังถูกไหม */
  look() {
    const { game: g, quest: q } = this, P = g.P, p = q.find(P.x, P.y), goal = q.next(P.x, P.y); q.s.at = [+P.x.toFixed(1), +P.y.toFixed(1), round(P.az * 180 / PI)]; this.saveT = (this.saveT || 0) + 1; if (this.saveT > 60) { this.saveT = 0; q.save(); }
    if (p !== this.near) { this.near = p; this.lost = 0; if (p) this.showCard(p); } const k = this.card; if (k && (k.open ? hypot(P.x - k.x, P.y - k.y) > 14 : !p && ++this.lost > 5)) this.hideCard();
    const w = p && (p.cat === 'wat' || p.cat === 'city') ? p.name : g.roads.street(P.x, P.y); if ($('where').textContent !== w) $('where').textContent = w;
    this.track(goal); const M = q.mission, n = `${M.name} ${q.count(M)}/${M.keys.length}`; if ($('questName').textContent !== n) $('questName').textContent = n; const put = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; }; if (this.shown !== (goal || 0)) { this.shown = goal || 0; $('questGoal').replaceChildren(...(goal ? nice(goal.name) : ['ครบทุกแห่งแล้ว'])); } put('questFar', !goal ? '' : p === goal ? 'ถึงแล้ว' : metres(this.far(goal))); $('needle').style.visibility = goal ? '' : 'hidden'; $('auto').hidden = !goal; const L = $('lead').getBoundingClientRect(), m = $('mapBox').getBoundingClientRect(); this.box = [L.right, L.bottom, m.left, m.bottom];
  }
  far(p) { const P = this.game.P; return this.route?.goal === p ? max(0, this.route.P.len - this.route.s) + this.route.off : hypot(p.x - P.x, p.y - P.y); }
  track(goal) {
    const { game: g } = this, P = g.P; if (!goal) { this.route = null; return; } let R = this.route;
    if (R && R.goal === goal) { const o = nearest(R.P, P.x, P.y); R.off = o[1]; R.s = o[0]; }
    if (!R || R.goal !== goal || (R.off > 26 && performance.now() - R.at > 1500) || performance.now() - R.at > 8000) { const r = g.roads.route([P.x, P.y], [goal.x, goal.y]); if (!r) { this.route = null; return; } const Q = new Path(); for (const v of r.pts) Q.push(...v); R = this.route = { goal, P: Q, s: 0, off: hypot(r.pts[0][0] - P.x, r.pts[0][1] - P.y), at: performance.now() }; }
    R.pts = [[P.x, P.y], ...R.P.p.filter((_, i) => R.P.s[i] > R.s + 1)];
  }
  pin(goal, yaw) {
    const e = $('pin'), g = this.game, P = g.P, d = goal ? hypot(goal.lx - P.x, goal.ly - P.y) : 0; if (!goal || d < 16 || this.near === goal || this.card?.open || g.fly) { e.style.visibility = 'hidden'; return; } e.style.visibility = '';
    if (this.pinIcon !== goal) { this.pinIcon = goal; e.firstElementChild.innerHTML = `<svg viewBox="0 0 48 48" fill="currentColor">${art(goal)}</svg>`; }
    const t = metres(this.far(goal)), s = e.lastElementChild; if (s.textContent !== t) s.textContent = t; const W = g.w, H = g.h, [u, v, front] = g.project(goal.lx, goal.ly, goal.cat === 'wat' ? 9 : 6); const top = W < 760 ? 196 : 120, ok = front && u > .07 && u < .93 && v * H > top - 40 && v < .8; let x = u * W, y = max(top, v * H);
    if (!ok) { const a = wrap(atan2(goal.lx - P.x, goal.ly - P.y) - yaw); x = W / 2 + sin(a) * (W / 2 - 34); y = H * .46 - cos(a) * H * .2; y = min(H - 240, max(top, y)); }
    const B = this.box, clear = (gap, low) => { y = max(y, (low + 74) * min(1, max(0, (100 - gap) / 60))); }; x = min(W - 34, max(34, x)); if (B) { clear(x - B[0], B[1]); if (H < 480) x = min(x, B[2] - 40); else clear(B[2] - x, B[3]); }        // ไม่ทับแถบภารกิจ (ซ้าย) และแผนที่เล็ก (ขวา) จอเตี้ยไม่มีที่ใต้แผนที่จึงหลบไปข้าง ๆ
    if (this.card?.top) y = min(y, this.card.top - 8);
    e.classList.toggle('edge', !ok); e.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
  }
  note(t, s = 4.5) { const n = $('note'); if (this.card?.open) return; n.textContent = t; n.classList.add('on'); this.noteT = s; }

  // ---------------------------------------------------------------- ปุ่มและคีย์
  action(a, e) {
    const g = this.game, on = g.mode === 'play'; if (a === 'menu') { if (!$('panel').hidden) this.shut(); else if (this.card?.open) this.hideCard(); else if (on) this.open('pMap'); return; } if (!on) return; const T = { map: 'pMap', book: 'pBook', help: 'pHelp' }[a];
    if (T) { if (!$('panel').hidden && !$(T).hidden) this.shut(); else this.open(T); return; } if (this.paused || g.fly) return;
    if (a === 'jump') g.P.leap(); else if (a === 'auto') this.auto(); else if (a === 'eye') { g.P.dist = g.P.dist < .95 ? 3.7 : .6; }
    else if (a === 'act') { const p = this.near; if (p && !this.quest.has(p.key)) this.take(p); else { g.P.greet(); this.sound.wai(); g.life.greet(g.P); } }
  }
  auto() { const g = this.game, goal = this.quest.goal; if (g.guide) { g.stopAuto(); this.autoOff(); return; } if (!goal) return; if (g.autoTo(goal.x, goal.y)) { this.hideCard(); const b = $('auto'); b.classList.add('on'); b.innerHTML = icon('stop'); b.append('หยุดเดิน'); this.note(`กำลังเดินไป${goal.name} ลากจอเพื่อหันมองได้`, 3.5); } else this.note('หาทางเดินไปที่นี่ไม่พบ ลองวาร์ปจากแผนที่'); }
  autoOff() { const b = $('auto'); b.classList.remove('on'); b.innerHTML = icon('walk'); b.append('เดินให้เอง'); }

  // ---------------------------------------------------------------- การ์ดสถานที่
  bar(p, ...more) { return h('header', {}, h('div', {}, h('h2', {}, nice(p.name)), h('p', {}, p.en)), more, h('button', { cls: 'x', 'aria-label': 'ปิดป้าย', on: () => this.hideCard(), svg: icon('close') })); }
  /** ป้ายเล็กตอนเดินมาถึง */
  showCard(p) {
    const done = this.quest.has(p.key), c = $('card'), touch = document.documentElement.classList.contains('touch'); this.card = { p, open: false };
    c.className = 'on'; c.replaceChildren(this.bar(p, done ? h('button', { cls: 'btn', on: () => this.tell(p) }, 'อ่านเรื่อง') : h('button', { cls: 'btn main', on: () => this.take(p) }, h('span', { svg: icon('wai') }), p.cat === 'wat' ? 'ไหว้พระ' : 'ประทับตรา', !touch && h('kbd', {}, 'E')))); this.card.top = c.offsetTop;
  }
  hideCard() { this.card = null; $('card').className = ''; }
  take(p) {
    const g = this.game, q = this.quest; if (q.has(p.key)) return; g.stopAuto(); this.autoOff(); if (p.cat === 'wat' || p.key === 'inthakhin' || p.key === 'mangrai') { g.P.greet(); g.life.greet(g.P); }
    const M = q.mission, full = q.stamp(p) || [], all = q.total === q.P.length; this.sound.stamp(full.length > 0); $('note').classList.remove('on'); let more = '';
    if (all) more = `ครบทั้งเวียงแล้ว ${q.P.length} ตรา ขอบคุณที่เดินด้วยกัน`; else if (full.length) { const n = q.count(M) === M.keys.length ? q.advance() : null; more = `ครบภารกิจ${full.map(m => m.name).join(' และ ')}แล้ว${n ? ` ภารกิจต่อไป ${n.name}` : ''}`; }
    this.tell(p, true, more); navigator.vibrate?.(30);
    this.t = 0;
  }
  /** เปิดเรื่องของสถานที่ */
  tell(p, fresh = false, more = '') {
    const q = this.quest, c = $('card'), P = this.game.P; $('note').classList.remove('on'); this.card = { p, open: true }; const next = q.next(P.x, P.y); this.track(next);
    this.card.x = P.x; this.card.y = P.y; c.className = 'on open' + (fresh ? ' new' : ''); c.replaceChildren(this.bar(p),
      h('div', { cls: 'in' }, h('div', { cls: 'story' }, h('div', { svg: stamp(p, q.has(p.key)) }), h('p', {}, p.text)), more && h('p', { cls: 'full' }, more), next && h('p', { cls: 'next' }, 'ต่อไป ', h('b', {}, next.name), ' ' + metres(this.far(next))),
        h('div', { cls: 'btns' }, next && h('button', { cls: 'btn main', on: () => { this.hideCard(); this.auto(); } }, h('span', { svg: icon('walk') }), 'เดินไปให้เอง'), h('button', { cls: 'btn', on: () => this.hideCard() }, 'เดินต่อเอง'))));
  }

  // ---------------------------------------------------------------- เมนู
  open(id) { const p = $('panel'); if (this.game.mode !== 'play' || this.game.fly) return; this.sound.tick(); this.back = document.activeElement; this.paused = true; this.input.clear(); this.input.on = false; p.hidden = false; this.tab(id); $('close').focus({ preventScroll: true }); this.sound.set(this.sound.on); }
  shut() { if ($('panel').hidden) return; $('panel').hidden = true; this.paused = false; this.input.on = true; this.input.take(); this.t = 0; this.quest.save(); (this.back?.isConnected ? this.back : $('view')).focus?.({ preventScroll: true }); }
  tab(id) {
    for (const [k] of TABS) { $(k).hidden = k !== id; $('t-' + k).setAttribute('aria-selected', k === id); } if (id === 'pMap') { this.fit(); this.list(); this.spot(); requestAnimationFrame(() => this.drawMap()); } if (id === 'pBook') this.book(); if (id === 'pSet') this.settings(); $(id).scrollTop = 0;
  }
  // แผนที่
  fit() { const c = $('bigMap'), P = this.game.P, w = c.clientWidth || 600; if (!this.view) this.view = { x: P.x, y: P.y, s: 1 }; if (!this.picked) { this.view.x = P.x; this.view.y = P.y; this.view.s = max(this.low(), w / (w < 500 ? 460 : 760)); } this.keep(); }
  low() { const c = $('bigMap'); return min((c.clientWidth || 600), (c.clientHeight || 500)) / 1900; }
  keep() { const v = this.view; v.s = min(5, max(this.low(), v.s)); v.x = min(860, max(-860, v.x)); v.y = min(860, max(-860, v.y)); }
  drawMap() { if ($('pMap').hidden || $('panel').hidden || !this.view) return; const g = this.game; this.hits = this.map.full($('bigMap'), this.view, g.P, g.C.yaw, this.route?.pts, this.quest.goal, this.picked, 'Anuphan, "Noto Sans Thai", Thonburi, sans-serif'); }
  mapEvents() {
    const c = $('bigMap'), T = new Map(); let moved = 0, pinch = 0; const zoom = (k, x, y) => { const v = this.view, w = c.clientWidth, H = c.clientHeight, s0 = v.s; v.s *= k; this.keep(); const q = 1 / s0 - 1 / v.s; v.x += (x - w / 2) * q; v.y -= (y - H / 2) * q; this.keep(); this.drawMap(); };
    c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch { /* ยกนิ้วแล้ว */ } T.set(e.pointerId, [e.clientX, e.clientY]); if (T.size === 1) moved = 0; pinch = 0; });
    c.addEventListener('pointermove', e => { const q = T.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; moved += Math.abs(dx) + Math.abs(dy); q[0] = e.clientX; q[1] = e.clientY; const v = this.view, n = T.size; if (moved > 7) { v.x -= dx / v.s / n; v.y += dy / v.s / n; this.keep(); } if (n === 2) { const [a, b] = [...T.values()], d = hypot(a[0] - b[0], a[1] - b[1]), r = c.getBoundingClientRect(); if (pinch) zoom(d / pinch, (a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top); pinch = d; } if (moved > 7) this.drawMap(); });
    const up = e => { const had = T.delete(e.pointerId); pinch = 0; if (!had || e.type !== 'pointerup' || moved > 7 || T.size) return; const r = c.getBoundingClientRect(); this.tap(e.clientX - r.left, e.clientY - r.top); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    c.addEventListener('wheel', e => { e.preventDefault(); const r = c.getBoundingClientRect(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .0016)), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    const mid = k => zoom(k, c.clientWidth / 2, c.clientHeight / 2); $('zoomIn').addEventListener('click', () => mid(1.6)); $('zoomOut').addEventListener('click', () => mid(1 / 1.6)); $('toMe').addEventListener('click', () => { const P = this.game.P; this.view.x = P.x; this.view.y = P.y; this.drawMap(); });
    $('find').addEventListener('input', () => this.list()); $('find').addEventListener('keydown', e => { if (e.key === 'Escape') this.shut(); else if (e.key === 'Enter') $('list').querySelector('button')?.click(); });
  }
  tap(x, y) {
    let best = null, bd = 1e9; for (const [a, b, r, p] of this.hits) { const d = hypot(a - x, b - y); if (d < r && d < bd) { bd = d; best = p; } } if (best) { this.pick(best, false); return; }
    const c = $('bigMap'), v = this.view, mx = v.x + (x - c.clientWidth / 2) / v.s, my = v.y - (y - c.clientHeight / 2) / v.s, g = this.game, s = g.roads.snap(mx, my); if (!s || s.d > max(14, 22 / v.s)) { this.pick(null); return; }
    for (const k of [0, 1, -1, 2, -2, 3, -3]) { const q = s.e.p[s.i - 1], w = s.e.p[s.i], m = hypot(w[0] - q[0], w[1] - q[1]) || 1, X = s.q[0] + (w[0] - q[0]) / m * k * 2, Y = s.q[1] + (w[1] - q[1]) / m * k * 2; if (g.world.inPlay(X, Y) && !g.world.blocked(X, Y, .4)) { this.pick({ key: '', spot: true, name: g.roads.names[s.e.name] || 'ทางเดินในเวียง', x: X, y: Y, lx: X, ly: Y, az: null }, false); return; } } this.pick(null);
  }
  pick(p, centre = true) { this.picked = p; if (p && centre) { this.view.x = p.lx; this.view.s = max(this.view.s, 1.1); this.view.y = p.ly - (innerWidth > 760 ? 70 : 0) / this.view.s; this.keep(); } this.spot(); for (const b of $('list').querySelectorAll('button')) b.setAttribute('aria-current', p?.key ? b.dataset.k === p.key : false); this.drawMap(); }
  spot() {
    const p = this.picked, e = $('spot'), q = this.quest; if (!p) { e.replaceChildren(); return; } const P = this.game.P, d = hypot(p.x - P.x, p.y - P.y);
    e.replaceChildren(...[h('h2', {}, nice(p.name)), h('p', { cls: 'en' }, [p.en, metres(d) + ' จากที่ยืนอยู่', p.key && (q.has(p.key) ? 'ประทับตราแล้ว' : 'ยังไม่ได้ประทับตรา')].filter(Boolean).join(' · ')), p.text && h('p', { cls: 'story' }, p.text),
      h('div', { cls: 'btns' }, h('button', { cls: 'btn main', on: () => this.warp(p) }, 'วาร์ปไปที่นี่'), p.key && !q.has(p.key) && h('button', { cls: 'btn', on: () => { q.s.target = p.key; this.route = null; this.t = 0; this.shut(); this.look(); this.note(`นำทางไป${p.name}`); } }, 'นำทาง'), p.spot && h('button', { cls: 'btn', on: () => { this.shut(); if (this.game.autoTo(p.x, p.y)) { const b = $('auto'); b.classList.add('on'); b.innerHTML = icon('stop'); b.append('หยุดเดิน'); } } }, 'เดินไปให้เอง')),
      p.src && h('p', { cls: 'src' }, 'อ่านเพิ่ม: ', ...p.src.flatMap((u, i) => [i ? ', ' : '', h('a', { href: u, target: '_blank', rel: 'noopener' }, host(u))])), h('button', { cls: 'x', 'aria-label': 'ปิด', on: () => this.pick(null), svg: icon('close') })].filter(Boolean));
  }
  warp(p) { this.picked = null; this.hideCard(); this.shut(); const v = $('veil'), g = this.game; v.classList.add('on'); this.input.on = false; setTimeout(() => { g.warp(p.x, p.y, p.az ?? g.C.yaw * 180 / PI); this.autoOff(); this.near = null; this.route = null; this.look(); setTimeout(() => { v.classList.remove('on'); this.input.on = $('panel').hidden; }, 120); }, g.still ? 30 : 300); }
  list() {
    const q = this.quest, P = this.game.P, t = $('find').value.trim().toLowerCase(), C = $('cats'); if (!C.childElementCount) C.append(...[['', 'ทั้งหมด'], ...Object.entries(CAT)].map(([k, n]) => h('button', { 'data-c': k, on: () => { this.cat = k; this.list(); } }, n))); for (const b of C.children) b.setAttribute('aria-pressed', b.dataset.c === this.cat);
    const L = q.P.filter(p => (!this.cat || p.cat === this.cat) && (!t || (p.name + ' ' + p.en + ' ' + p.street).toLowerCase().includes(t))).map(p => [hypot(p.x - P.x, p.y - P.y), p]).sort((a, b) => a[0] - b[0]);
    $('list').replaceChildren(...(L.length ? L.map(([d, p]) => h('li', {}, h('button', { 'data-k': p.key, 'aria-current': this.picked === p, on: () => this.pick(p) }, h('span', { svg: stamp(p, q.has(p.key)) }), h('span', {}, h('b', {}, nice(p.name)), h('small', {}, p.street || p.en)), h('span', { cls: 'd' }, metres(d))))) : [h('li', { style: 'padding:14px' }, 'ไม่พบชื่อนี้ในคูเมือง')]));
  }
  // สมุดตราประทับ
  book() {
    const q = this.quest; $('pBook').replaceChildren(h('div', { id: 'sum' }, h('b', {}, `${q.total}/${q.P.length}`), h('span', {}, q.total ? 'ตราที่เก็บได้แล้ว แตะตราเพื่ออ่านเรื่องหรือวาร์ปไป' : 'ยังไม่มีตรา เดินไปถึงที่ไหนก็กดประทับตราที่นั่นได้เลย')),
      ...q.M.map(m => { const n = q.count(m), on = q.mission === m; return h('section', { cls: 'mission' }, h('div', {}, h('h3', {}, `${m.name} ${n}/${m.keys.length}`), n < m.keys.length && h('button', { cls: 'btn' + (on ? '' : ' main'), disabled: on, on: () => { q.s.mission = m.id; q.s.target = null; q.save(); this.sound.tick(); this.book(); } }, on ? 'กำลังทำอยู่' : 'ทำภารกิจนี้'), h('p', {}, m.note)), h('div', { cls: 'bar' }, h('i', { style: `width:${n / m.keys.length * 100}%` })),
        h('div', { cls: 'stamps' }, m.keys.map(k => { const p = q.by.get(k); return h('button', { on: () => { this.picked = p; this.tab('pMap'); this.pick(p); } }, h('span', { svg: stamp(p, q.has(k)) }), h('span', {}, nice(p.name))); }))); }));
  }
  // ตั้งค่า
  settings() {
    const s = this.quest.s.set, save = () => { this.quest.save(); this.settings(); }, seg = (L, v, f) => h('div', { cls: 'seg' }, L.map(([k, n]) => h('button', { 'aria-pressed': k === v, on: () => { f(k); save(); } }, n))), row = (n, t, c) => h('div', { cls: 'row' }, h('b', {}, n, t && h('small', {}, t)), c), range = (id, a, b, st, v, f) => { const r = h('input', { type: 'range', id, min: a, max: b, step: st, value: v, 'aria-label': id === 'vol' ? 'ความดัง' : 'ความไวในการหันกล้อง' }); r.addEventListener('input', () => f(+r.value)); r.addEventListener('change', () => this.quest.save()); return r; };
    const who = h('div', { id: 'whoList' }, this.who('b')), auto = !LEVEL[s.q], now = { high: 'สูง', mid: 'กลาง', low: 'ประหยัด' }[this.game.level];
    $('pSet').replaceChildren(h('h2', {}, 'ตั้งค่า'), row('เสียง', 'นก รถ ฝีเท้า กระดิ่งวัด', seg([[true, 'เปิด'], [false, 'ปิด']], this.sound.on, v => { s.sound = v; this.sound.start(); this.sound.set(v); })), row('ความดัง', '', range('vol', 0, 1, .05, this.sound.vol, v => { s.vol = this.sound.vol = v; this.sound.set(this.sound.on); })),
      row('ความละเอียดภาพ', auto ? `อัตโนมัติ ตอนนี้ใช้ระดับ${now}` : 'ถ้าภาพกระตุก เลือกกลางหรือประหยัด', seg([['', 'อัตโนมัติ'], ['high', 'สูง'], ['mid', 'กลาง'], ['low', 'ประหยัด']], auto ? '' : s.q, v => { s.q = v; if (v) this.game.quality(v); })),
      row('ความไวในการหันกล้อง', '', range('speed', .4, 2, .1, this.input.speed, v => { s.speed = this.input.speed = v; })), row('กล้องหันตามเวลาเดิน', 'ปิดไว้ถ้าเวียนหัว', seg([[true, 'เปิด'], [false, 'ปิด']], this.game.follow, v => { s.follow = this.game.follow = v; })), row('คนเดิน', '', who),
      row('เต็มจอ', '', h('button', { cls: 'btn', on: async () => { try { document.fullscreenElement ? await document.exitFullscreen() : await document.documentElement.requestFullscreen(); } catch { this.note('เบราว์เซอร์นี้ไม่ให้เปิดเต็มจอ'); } } }, h('span', { svg: icon('full') }), 'เปิดหรือปิดเต็มจอ')), row('เริ่มเก็บตราใหม่', 'ลบตราทั้งหมดในเครื่องนี้', this.reset()));
  }
  reset() { const b = h('button', { cls: 'btn' }, 'ลบตราทั้งหมด'); let sure = false; b.addEventListener('click', () => { if (!sure) { sure = true; b.textContent = 'กดอีกครั้งเพื่อยืนยัน'; b.classList.add('main'); setTimeout(() => { if (sure) { sure = false; b.textContent = 'ลบตราทั้งหมด'; b.classList.remove('main'); } }, 4000); return; } sure = false; const s = this.quest.s; s.stamps = {}; s.target = null; s.mission = 'heart'; this.quest.save(); this.near = null; b.textContent = 'ลบแล้ว'; b.disabled = true; }); return b; }
  /** ปรับหน้าจอให้ตรงกับสถานะ */
  sync() { $('run').setAttribute('aria-pressed', this.input.run); }
  // ที่มาข้อมูล
  data() {
    const L = (n, u, t) => h('li', {}, h('b', {}, h('a', { href: u, target: '_blank', rel: 'noopener' }, n)), t);
    $('pData').append(h('h2', {}, 'ที่มาของเมืองนี้'), h('p', {}, 'ตำแหน่งและขนาดของถนน ตึก วัด คูน้ำ กำแพง และความสูงของดอยมาจากข้อมูลจริง ส่วนหน้าตาอาคาร สีผนัง ป้ายร้าน คน รถ และเสียง จำลองขึ้นให้ใกล้เคียง ใช้เดินเล่น ไม่ใช่แผนที่สำหรับนำทางจริง'),
      h('ul', { cls: 'src-list' }, L('แผนที่ถนน อาคาร วัด คูเมือง', 'https://www.openstreetmap.org/copyright', '© OpenStreetMap contributors ใช้สัญญาอนุญาต Open Database License (ODbL)'), L('อาคารที่แผนที่ยังไม่มี', 'https://sites.research.google/open-buildings/', 'Google Open Buildings v3 (ODbL) และความสูงอาคารจาก Open Buildings 2.5D Temporal (CC BY 4.0)'), L('ดอยสุเทพและความสูงพื้นดิน', 'https://dataspace.copernicus.eu/explore-data/data-collections/copernicus-contributing-missions/collections-description/COP-DEM', 'Produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved. The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.'), L('ต้นไม้', 'https://registry.opendata.aws/dataforgood-fb-forests/', 'High Resolution Canopy Height Maps, Meta and World Resources Institute (CC BY 4.0) ภาพต้นทาง © 2016 Maxar'), L('ความเขียวและสีพื้น', 'https://dataspace.copernicus.eu/', 'Contains modified Copernicus Sentinel data 2026'), L('ระบบวาดภาพสามมิติ', 'https://threejs.org/', 'three.js (MIT)')),
      h('p', {}, 'ข้อมูลเมืองที่รวมไว้ในเกมนี้ดัดแปลงจาก OpenStreetMap และ Google Open Buildings จึงแจกต่อด้วยสัญญา ODbL เช่นกัน เจ้าของข้อมูลเหล่านี้ไม่ได้รับรองหรือสนับสนุนเกมนี้'), h('p', {}, 'เรื่องย่อของแต่ละสถานที่เรียบเรียงจากแหล่งอ้างอิงที่อยู่ในหน้าแผนที่ของสถานที่นั้น'));
  }
}
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
/** จุดบนเส้นทางที่ใกล้ (x,y) ที่สุด: [ระยะตามเส้น, ระยะห่าง] */
const nearest = (P, x, y) => { let b = 1e9, o = 0; for (let i = 1; i < P.p.length; i++) { const [a, c] = P.p[i - 1], dx = P.p[i][0] - a, dy = P.p[i][1] - c, m = dx * dx + dy * dy || 1, t = min(1, max(0, ((x - a) * dx + (y - c) * dy) / m)), d = hypot(a + dx * t - x, c + dy * t - y); if (d < b) { b = d; o = P.s[i - 1] + Math.sqrt(m) * t; } } return [o, b]; };
