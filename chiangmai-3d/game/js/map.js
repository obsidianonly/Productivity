// แผนที่เวียง: แผนที่ย่อมุมจอ และแผนที่เต็มที่ลาก ซูม และแตะเพื่อวาร์ปได้
import { undelta } from './buf.js';

const X0 = -896, Y0 = -896, T = 128, A = -3, N = 17, PX = 3, OV = .75;           // ช่องละ 128 ม. (ช่อง A ถึง N-1), รายละเอียดสูงสุด 3 พิกเซล/ม., ภาพรวม 0.75 พิกเซล/ม.
const INK = { land: '#ece6d8', yard: '#e3dfcb', road: '#ffffff', major: '#ffe9b0', foot: '#fbf4e2', plaza: '#f3dcc0', water: '#86c3d9', moat: '#5fa9c6', tree: '#b9cf9a', house: '#d3c7b6', edge: '#b9aa96', wall: '#b5533a', hall: '#b23a2a', chedi: '#d69a1f', wat: '#f4dfae', text: '#3b2a22' };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

export class CityMap {
  constructor({ ground, info, temples, trees, wats, props, roads, quest, css }) {
    Object.assign(this, { roads, quest, css }); this.temples = temples; this.tiles = new Map(); this.cell = new Map(); this.big = null; this.ground = new Map(ground.map(g => [g.i + ',' + g.j, g]));
    const put = (k, x, y, v, r = 0) => { for (let i = Math.floor((x - r - X0) / T); i <= Math.floor((x + r - X0) / T); i++) for (let j = Math.floor((y - r - Y0) / T); j <= Math.floor((y + r - Y0) / T); j++) { const q = i + ',' + j; let c = this.cell.get(q); if (!c) this.cell.set(q, c = { b: [], h: [], t: [], w: [], c: [] }); c[k].push(v); } };
    const box = p => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (let i = 0; i < p.length; i += 2) { a = Math.min(a, p[i]); c = Math.max(c, p[i]); b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]); } return [(a + c) / 2, (b + d) / 2, Math.max(c - a, d - b) / 2]; };
    for (const o of info) if (o) { const b = box(o.rings[0]); put('b', b[0], b[1], o.rings, b[2]); }
    for (const t of temples) put('h', t.x, t.y, t, Math.max(t.l, t.w) * .75);
    for (const t of trees) if (t[2] > 40) put('t', t[0] / 10, t[1] / 10, t, t[3] / 10);
    for (const w of wats) { const p = undelta(w.ring), b = box(p); put('w', b[0], b[1], p, b[2]); }
    for (const r of props) if (r[0] === 'city') for (const d of r[2]) { const p = undelta(d), b = box(p); put('c', b[0], b[1], p, b[2]); }
    // ป้ายชื่อถนน: ช่วงที่ยาวและตรงที่สุดของแต่ละชื่อ เว้นระยะกันอย่างน้อย 260 ม.
    this.labels = []; const by = new Map(); for (const e of roads.E) if (e.name >= 0) { if (!by.has(e.name)) by.set(e.name, []); by.get(e.name).push(e); }
    for (const [n, E] of by) { const S = []; for (const e of E) for (let i = 1; i < e.p.length; i++) { const [a, b] = [e.p[i - 1], e.p[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 14) S.push([l + (e.main ? 30 : 0), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]), e.main, l]); } S.sort((a, b) => b[0] - a[0]); const at = []; for (const s of S) if (!at.some(q => Math.hypot(q[1] - s[1], q[2] - s[2]) < 260)) { at.push(s); this.labels.push({ name: roads.names[n], x: s[1], y: s[2], a: s[3], main: s[4], len: s[5], total: E.reduce((q, e) => q + e.len, 0) }); if (at.length > 6) break; } }
    this.labels.sort((a, b) => b.main - a.main || b.total - a.total);
  }
  /** วาดช่อง (i,j) ลงบนผืน g ที่ตั้งพิกัดเป็นเมตรแล้ว */
  paint(g, i, j, s) {
    const c = this.cell.get(i + ',' + j), G = this.ground.get(i + ',' + j), ox = X0 + i * T, oy = Y0 + j * T, ring = p => { g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); };
    const fill = (names, color) => { if (!G) return; g.beginPath(); for (const n of names) for (const poly of G[n] || []) for (const d of poly) ring(undelta(d, .01, ox, oy)); g.fillStyle = color; g.fill('evenodd'); };
    g.fillStyle = INK.land; g.fillRect(ox, oy, T, T);
    if (c) { g.fillStyle = INK.wat; for (const p of c.w) { g.beginPath(); ring(p); g.fill(); } g.fillStyle = INK.tree; g.globalAlpha = .75; g.beginPath(); for (const t of c.t) { const r = Math.min(5.5, t[3] / 10); g.moveTo(t[0] / 10 + r, t[1] / 10); g.arc(t[0] / 10, t[1] / 10, r, 0, 6.3); } g.fill(); g.globalAlpha = 1; }
    fill(['water'], INK.water); fill(['plaza'], INK.plaza); fill(['walk'], INK.foot); fill(['foot'], INK.foot); fill(['asph', 'conc', 'pave', 'dirt'], INK.road); fill(['major'], INK.major);
    if (!c) return;
    g.fillStyle = INK.house; g.strokeStyle = INK.edge; g.lineWidth = s > 1.5 ? .35 : .5; g.beginPath(); for (const R of c.b) for (const r of R) ring(r); g.fill('evenodd'); g.stroke();
    g.fillStyle = INK.wall; g.beginPath(); for (const p of c.c) ring(p); g.fill();
    for (const t of c.h) { g.save(); g.translate(t.x, t.y); g.rotate(t.a); if (t.k === 'chedi') { g.fillStyle = INK.chedi; g.beginPath(); g.arc(0, 0, Math.min(t.l, t.w) / 2, 0, 6.3); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(0, 0, Math.min(t.l, t.w) / 6, 0, 6.3); g.fill(); } else { g.fillStyle = INK.hall; g.fillRect(-t.l / 2, -t.w / 2, t.l, t.w); g.strokeStyle = '#f4c65a'; g.lineWidth = .7; g.beginPath(); g.moveTo(-t.l / 2, 0); g.lineTo(t.l / 2, 0); g.stroke(); } g.restore(); }
  }
  tile(i, j) { const k = i + ',' + j; let c = this.tiles.get(k); if (c) { this.tiles.delete(k); this.tiles.set(k, c); return c; } c = canvas(T * PX, T * PX); const g = c.getContext('2d'); g.setTransform(PX, 0, 0, -PX, -(X0 + i * T) * PX, (Y0 + (j + 1) * T) * PX); this.paint(g, i, j, PX); this.tiles.set(k, c); if (this.tiles.size > 60) this.tiles.delete(this.tiles.keys().next().value); return c; }
  /** ภาพรวมทั้งเมือง (ทำครั้งเดียวตอนเปิดแผนที่ครั้งแรก) */
  overview() { if (this.big) return this.big; const W = (N - A) * T, c = this.big = canvas(W * OV, W * OV), g = c.getContext('2d'); for (let i = A; i < N; i++) for (let j = A; j < N; j++) { g.setTransform(OV, 0, 0, -OV, -(X0 + A * T) * OV, (Y0 + N * T) * OV); g.save(); g.beginPath(); g.rect(X0 + i * T, Y0 + j * T, T, T); g.clip(); this.paint(g, i, j, OV); g.restore(); } return c; }
  /** พื้นแผนที่: กลางจอ = (cx,cy), s = พิกเซลต่อเมตร */
  base(g, w, h, cx, cy, s, dpr) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = INK.land; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    const X = x => w / 2 + (x - cx) * s, Y = y => h / 2 - (y - cy) * s, W = (N - A) * T;
    if (s * dpr < 1.1) { const c = this.overview(); g.drawImage(c, X(X0 + A * T), Y(Y0 + N * T), W * s, W * s); return [X, Y]; }
    for (let i = Math.max(A, Math.floor((cx - w / 2 / s - X0) / T)); i <= Math.min(N - 1, Math.floor((cx + w / 2 / s - X0) / T)); i++) for (let j = Math.max(A, Math.floor((cy - h / 2 / s - Y0) / T)); j <= Math.min(N - 1, Math.floor((cy + h / 2 / s - Y0) / T)); j++) g.drawImage(this.tile(i, j), X(X0 + i * T), Y(Y0 + (j + 1) * T), T * s + .6, T * s + .6);
    return [X, Y];
  }
  route(g, X, Y, pts, wide) { if (!pts || pts.length < 2) return; g.lineCap = g.lineJoin = 'round'; for (const [c, w] of [['#fff', wide + 3], [this.css.red, wide]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1]))); g.stroke(); } }
  me(g, x, y, az, cone, r = 9) {
    if (cone !== null) { const q = g.createRadialGradient(x, y, 2, x, y, r * 4.6); q.addColorStop(0, 'rgba(194,40,28,.42)'); q.addColorStop(1, 'rgba(194,40,28,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 4.6, cone - Math.PI / 2 - .55, cone - Math.PI / 2 + .55); g.fill(); }
    g.save(); g.translate(x, y); g.rotate(az); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .78, r * .82); g.lineTo(0, r * .42); g.lineTo(-r * .78, r * .82); g.closePath(); g.lineJoin = 'round'; g.lineWidth = 3.5; g.strokeStyle = '#fff'; g.stroke(); g.fillStyle = this.css.red; g.fill(); g.restore();
  }
  /** หมุดสถานที่ */
  pin(g, x, y, p, r, state) {
    const done = this.quest.has(p.key); g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fillStyle = done ? this.css.red : '#fff'; g.fill(); g.lineWidth = state === 'goal' ? 3.5 : 2; g.strokeStyle = state === 'goal' ? this.css.gold : done ? '#fff' : this.css.red; g.stroke();
    const c = done ? '#fff' : this.css.red, k = r / 9; g.fillStyle = g.strokeStyle = c; g.lineWidth = 1.7 * k; g.beginPath();
    if (p.cat === 'wat') { g.moveTo(x, y - 6 * k); g.lineTo(x + 1.3 * k, y - 1.4 * k); g.quadraticCurveTo(x + 4.4 * k, y + .6 * k, x + 4.6 * k, y + 4.6 * k); g.lineTo(x - 4.6 * k, y + 4.6 * k); g.quadraticCurveTo(x - 4.4 * k, y + .6 * k, x - 1.3 * k, y - 1.4 * k); g.fill(); }
    else if (p.cat === 'gate') { g.rect(x - 5 * k, y - 3.6 * k, 3 * k, 8 * k); g.rect(x + 2 * k, y - 3.6 * k, 3 * k, 8 * k); g.rect(x - 5 * k, y - 3.6 * k, 10 * k, 2.2 * k); g.fill(); }
    else if (p.cat === 'corner') { g.moveTo(x - 4 * k, y + 4 * k); g.lineTo(x - 4 * k, y - 3.4 * k); g.lineTo(x + 4 * k, y - 3.4 * k); g.lineWidth = 3 * k; g.stroke(); }
    else { for (let i = 0; i < 5; i++) { const a = i * 1.2566 - 1.5708; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 5.4 * k, y + Math.sin(a) * 5.4 * k); g.lineTo(x + Math.cos(a + .628) * 2.4 * k, y + Math.sin(a + .628) * 2.4 * k); } g.fill(); }
  }
  /** แผนที่ย่อ วงกลม ทิศเหนืออยู่บนเสมอ */
  mini(c, P, yaw, pts, goal, span = 150) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, g = c.getContext('2d'); if (!w) return; if (c.width !== Math.round(w * dpr)) c.width = c.height = Math.round(w * dpr);
    const s = w / span, [X, Y] = this.base(g, w, w, P.x, P.y, s, dpr); this.route(g, X, Y, pts, 3);
    for (const p of this.quest.P) if (p !== goal) { const x = X(p.lx), y = Y(p.ly); if (Math.hypot(x - w / 2, y - w / 2) < w / 2 + 6) this.pin(g, x, y, p, 7.5); }
    if (goal) { let x = X(goal.lx) - w / 2, y = Y(goal.ly) - w / 2; const m = Math.hypot(x, y), R = w / 2 - 12; if (m > R) { x *= R / m; y *= R / m; } this.pin(g, x + w / 2, y + w / 2, goal, 9, 'goal'); }
    this.me(g, w / 2, w / 2, P.az, yaw, 8);
  }
  /** แผนที่เต็ม: view = {x,y,s} */
  full(c, view, P, yaw, pts, goal, picked, font) {
    const dpr = Math.min(2, devicePixelRatio || 1), w = c.clientWidth, h = c.clientHeight, g = c.getContext('2d'); if (!w || !h) return []; if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const s = view.s, [X, Y] = this.base(g, w, h, view.x, view.y, s, dpr); this.route(g, X, Y, pts, 4);
    // ชื่อถนน
    const used = [], free = (x0, y0, x1, y1) => { for (const b of used) if (x0 < b[2] && x1 > b[0] && y0 < b[3] && y1 > b[1]) return false; used.push([x0, y0, x1, y1]); return true; }, r = Math.max(9, Math.min(14, 8 + s * 3));
    for (const p of this.quest.P) used.push([X(p.lx) - r, Y(p.ly) - r, X(p.lx) + r, Y(p.ly) + r]);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    for (const l of this.labels) { if (!l.main && s < 1.5) continue; const x = X(l.x), y = Y(l.y); if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue; g.font = `${l.main ? 600 : 500} 13px ${font}`; const tw = g.measureText(l.name).width; if (tw > Math.max(l.len * s * 1.35, l.main ? 90 : 0)) continue; let a = -l.a; if (Math.cos(a) < 0) a += Math.PI; const bw = Math.abs(Math.cos(a)) * tw / 2 + 8, bh = Math.abs(Math.sin(a)) * tw / 2 + 8; if (!free(x - bw, y - bh, x + bw, y + bh)) continue; g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 3.5; g.strokeStyle = 'rgba(255,255,255,.92)'; g.strokeText(l.name, 0, 0); g.fillStyle = l.main ? '#6b4a1c' : '#6d6258'; g.fillText(l.name, 0, 0); g.restore(); }
    // หมุดและชื่อสถานที่
    const hit = [], list = [...this.quest.P].sort((a, b) => (a === picked) - (b === picked) || (a === goal) - (b === goal));
    for (const p of list) { const x = X(p.lx), y = Y(p.ly), k = p === picked ? r * 1.35 : r; if (x < -40 || y < -40 || x > w + 40 || y > h + 40) continue; this.pin(g, x, y, p, k, p === goal || p === picked ? 'goal' : ''); hit.push([x, y, Math.max(20, k + 6), p]); }
    g.textAlign = 'center'; g.textBaseline = 'top';
    for (const p of [...list].reverse()) { if (s < .85 && p !== picked && p !== goal && p.cat !== 'gate') continue; const x = X(p.lx), y = Y(p.ly) + r + (p === picked ? 7 : 3); g.font = `600 13px ${font}`; const tw = g.measureText(p.name).width / 2 + 3; if (x < -60 || x > w + 60 || y < -20 || y > h + 20 || !(free(x - tw, y - 1, x + tw, y + 16) || p === picked)) continue; g.lineWidth = 4; g.strokeStyle = 'rgba(255,255,255,.95)'; g.strokeText(p.name, x, y); g.fillStyle = INK.text; g.fillText(p.name, x, y); }
    this.me(g, X(P.x), Y(P.y), P.az, yaw, 11); return hit;
  }
}
