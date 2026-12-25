// แผนที่ของเมืองสงขลา: ทะเล ทะเลสาบ หาดทราย ป่าบนเขา และเงาเนินจากความสูงจริง
import { CityMap } from '../../../game/js/map.js';
import { undelta } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { COAST } from './keys.js';

const T = 128, O = -896, PX = 3, OV = .625, A0 = -6, B0 = -13, A1 = 18, B1 = 18, FAR = 6000;      // ช่องละ 128 ม. ตั้งแต่ (A0,B0) ถึงก่อน (A1,B1)
const INK = { land: '#ece6d8', road: '#ffffff', major: '#ffe9b0', foot: '#fbf4e2', plaza: '#f3dcc0', sea: '#84c2da', water: '#84c2da', tree: '#a9c587', wood: '#c3d5a4', grass: '#d8e2b8', sand: '#f6e7bd', bed: '#e2dba9', pitch: '#bfd894', track: '#dba488', court: '#a9c7b6', house: '#d3c7b6', edge: '#b9aa96', hall: '#b23a2a', chedi: '#d69a1f', wat: '#f4dfae' };
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }, X = i => O + i * T;

export class SeaMap extends CityMap {
  constructor(o) { super(o); this.shore = undelta(COAST[0]); }
  /** กรอบที่เลื่อนดูได้ (เมตร) และมุมมองแรก */
  get box() { return [-1250, -2100, 1130, 1130]; }
  /** สีพื้นจากความสูง: น้ำใต้ระดับทะเล เนินเขาสว่างมืดตามแดด จุดละ 4 ม. */
  relief() {
    if (this.hills) return this.hills; const w = land.nx, h = land.ny, c = this.hills = canvas(w, h), g = c.getContext('2d'), I = g.createImageData(w, h), d = I.data, C = n => [1, 3, 5].map(k => parseInt(INK[n].slice(k, k + 2), 16)), L = C('land'), W = C('water');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const z = land.node(i, j), q = ((h - 1 - j) * w + i) * 4, wet = z < land.sea + .25, s = wet ? 0 : ((land.node(i - 1, j) - land.node(i + 1, j)) * .7 + (land.node(i, j + 1) - land.node(i, j - 1)) * -.7) / 8, k = 1 + Math.max(-.26, Math.min(.10, -s * .42)), p = wet ? W : L; for (let n = 0; n < 3; n++) d[q + n] = Math.min(255, p[n] * k); d[q + 3] = 255;
    } g.putImageData(I, 0, 0); return c;
  }
  /** เงาเนินอย่างเดียว ไว้ทับบนสีป่า */
  shade() {
    if (this.dim) return this.dim; const w = land.nx, h = land.ny, c = this.dim = canvas(w, h), g = c.getContext('2d'), I = g.createImageData(w, h), d = I.data;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const z = land.node(i, j); if (z < 3) continue; const q = ((h - 1 - j) * w + i) * 4, s = ((land.node(i - 1, j) - land.node(i + 1, j)) * .7 - (land.node(i, j + 1) - land.node(i, j - 1)) * .7) / 8, k = Math.max(-1, Math.min(1, -s * 1.5)), v = k > 0 ? 255 : 40; d[q] = d[q + 1] = v; d[q + 2] = k > 0 ? 235 : 20; d[q + 3] = Math.min(1, (z - 3) / 6) * Math.abs(k) * (k > 0 ? 70 : 105); } g.putImageData(I, 0, 0); return c;
  }
  /** รูปตารางความสูงเป็นภาพหัวตั้ง (เหนืออยู่บน) บนผืนที่แกน y ชี้ขึ้น */
  lay(g, im) { const s = land.step; g.save(); g.scale(1, -1); g.drawImage(im, land.x0 - s / 2, -land.y1 - s / 2, land.nx * s, land.ny * s); g.restore(); }
  paint(g, i, j, s) {
    const c = this.cell.get(i + ',' + j), G = this.ground.get(i + ',' + j), ox = X(i), oy = X(j), ring = p => { g.moveTo(p[0], p[1]); for (let k = 2; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.closePath(); };
    const fill = (names, color) => { if (!G) return; g.beginPath(); for (const n of names) for (const poly of G[n] || []) if (Array.isArray(poly)) for (const d of poly) ring(undelta(d, .01, ox, oy)); g.fillStyle = color; g.fill('evenodd'); };
    if (!G) return;                                                                                // ไม่มีข้อมูลในช่องนี้: เห็นแผ่นดินรอบเมืองแบบหยาบ
    g.fillStyle = INK.water; g.fillRect(ox - 1, oy - 1, T + 2, T + 2); g.imageSmoothingEnabled = true; this.lay(g, this.relief());
    fill(['water'], INK.water); fill(['grass'], INK.grass); fill(['wood'], INK.wood); fill(['sand'], INK.sand); fill(['bed'], INK.bed); fill(['pitch'], INK.pitch); fill(['track'], INK.track); fill(['court'], INK.court); fill(['pond'], INK.water);
    const p = this.shore; g.beginPath(); ring([...p, p.at(-2), FAR, FAR, FAR, FAR, p[1]]); g.fillStyle = INK.sea; g.fill();
    if (c) { g.fillStyle = INK.wat; for (const p of c.w) { g.beginPath(); ring(p); g.fill(); } g.fillStyle = INK.tree; g.globalAlpha = .75; g.beginPath(); for (const t of c.t) { const r = Math.min(5.5, t[3] / 10); g.moveTo(t[0] / 10 + r, t[1] / 10); g.arc(t[0] / 10, t[1] / 10, r, 0, 6.3); } g.fill(); g.globalAlpha = 1; }
    this.lay(g, this.shade());
    fill(['plaza'], INK.plaza); fill(['walk', 'foot'], INK.foot); fill(['asph', 'conc', 'pave', 'dirt'], INK.road); fill(['major'], INK.major); if (!c) return;
    g.fillStyle = INK.house; g.strokeStyle = INK.edge; g.lineWidth = s > 1.5 ? .35 : .5; g.beginPath(); for (const R of c.b) for (const r of R) ring(r); g.fill('evenodd'); g.stroke();
    for (const t of c.h) { g.save(); g.translate(t.x, t.y); g.rotate(t.a); if (t.k === 'chedi') { g.fillStyle = INK.chedi; g.beginPath(); g.arc(0, 0, Math.min(t.l, t.w) / 2, 0, 6.3); g.fill(); g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(0, 0, Math.min(t.l, t.w) / 6, 0, 6.3); g.fill(); } else { g.fillStyle = INK.hall; g.fillRect(-t.l / 2, -t.w / 2, t.l, t.w); g.strokeStyle = '#f4c65a'; g.lineWidth = .7; g.beginPath(); g.moveTo(-t.l / 2, 0); g.lineTo(t.l / 2, 0); g.stroke(); } g.restore(); }
  }
  tile(i, j) { const k = i + ',' + j; let c = this.tiles.get(k); if (c) { this.tiles.delete(k); this.tiles.set(k, c); return c; } c = canvas(T * PX, T * PX); const g = c.getContext('2d'); g.setTransform(PX, 0, 0, -PX, -X(i) * PX, X(j + 1) * PX); this.paint(g, i, j, PX); this.tiles.set(k, c); if (this.tiles.size > 60) this.tiles.delete(this.tiles.keys().next().value); return c; }
  overview() { if (this.big) return this.big; const c = this.big = canvas((A1 - A0) * T * OV, (B1 - B0) * T * OV), g = c.getContext('2d'); for (let i = A0; i < A1; i++) for (let j = B0; j < B1; j++) { g.setTransform(OV, 0, 0, -OV, -X(A0) * OV, X(B1) * OV); g.save(); g.beginPath(); g.rect(X(i), X(j), T, T); g.clip(); this.paint(g, i, j, OV); g.restore(); } return c; }
  /** แผ่นดินรอบเมืองจากความสูงจริงหยาบ ๆ (ทะเลสาบ หัวเขาแดง เกาะหนู เกาะแมว): [ภาพ, กรอบ] */
  around() {
    if (this.wide) return this.wide; const C = k => [1, 3, 5].map(i => parseInt(INK[k].slice(i, i + 2), 16)), L = C('land'), G = C('wood');
    return this.wide = land.wide.filter(q => q[0] && q[1]).map(([[x0, y0, x1, y1, s], a]) => {
      const nx = Math.round((x1 - x0) / s) + 1, ny = a.length / nx | 0, k = s > 60 ? 6 : 3, w = (nx - 1) * k, h = (ny - 1) * k, c = canvas(w, h), g = c.getContext('2d'), I = g.createImageData(w, h), d = I.data, v = (i, j) => Math.max(-25, Math.min(1500, a[Math.min(ny - 1, j) * nx + Math.min(nx - 1, i)]));
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const u = (i + .5) / k, t = (j + .5) / k, p = u | 0, q = t | 0, e = u - p, f = t - q, at = (v(p, q) * (1 - e) + v(p + 1, q) * e) * (1 - f) + (v(p, q + 1) * (1 - e) + v(p + 1, q + 1) * e) * f; if (at < 0) continue; const o = ((h - 1 - j) * w + i) * 4, m = Math.min(1, Math.max(0, (at - 90) / 250)), sh = 1 + Math.max(-.2, Math.min(.06, (v(p + 1, q) - v(p, q) - v(p, q + 1) + v(p, q)) / s * .06)); for (let n = 0; n < 3; n++) d[o + n] = Math.min(255, (L[n] + (G[n] - L[n]) * m) * sh); d[o + 3] = 255; }
      g.putImageData(I, 0, 0); return [c, [x0, y0, x0 + (nx - 1) * s, y0 + (ny - 1) * s]];
    });
  }
  /** ภาพทั้งเมืองหนึ่งแผ่น บนแผ่นดินรอบเมืองแบบหยาบ */
  back(g, U, V) {
    const put = (c, [a, b, p, q]) => g.drawImage(c, U(a), V(q), U(p) - U(a), V(b) - V(q)); for (const [c, r] of this.around()) put(c, r); put(this.overview(), [X(A0), X(B0), X(A1), X(B1)]);
  }
  base(g, w, h, cx, cy, s, dpr) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = INK.sea; g.fillRect(0, 0, w, h); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; const U = x => w / 2 + (x - cx) * s, V = y => h / 2 - (y - cy) * s;
    if (s * dpr < 1.1) { this.back(g, U, V); return [U, V]; }
    const L = []; for (let i = Math.floor((cx - w / 2 / s - O) / T); X(i) < cx + w / 2 / s; i++) for (let j = Math.floor((cy - h / 2 / s - O) / T); X(j) < cy + h / 2 / s; j++) L.push([i, j]);
    const full = L.filter(q => this.ground.has(q[0] + ',' + q[1])); if (full.length < L.length) this.back(g, U, V); for (const [i, j] of full) g.drawImage(this.tile(i, j), U(X(i)), V(X(j + 1)), T * s + .6, T * s + .6);
    return [U, V];
  }
}
