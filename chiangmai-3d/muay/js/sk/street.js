// ถนนย่านเมืองเก่าสงขลา: ขอบทางทาสีแดงขาว ทางเท้ากระเบื้องอิฐ เสาโคมเหล็กหล่อ ป้ายชื่อถนน โคมแดงข้ามถนน ซอยเล็ก และผนังภาพวาด
// รูปแบบเสาโคม ขอบทาง ผนัง และปากซอยดูจากภาพถ่ายใน Wikimedia Commons (ใช้ดูเป็นแบบเท่านั้น) ภาพวาดและข้อความบนป้ายออกแบบเอง
import { hex, rnd, undelta } from '../../../game/js/buf.js';
import { X0, Y0, TILE } from '../../../game/js/city.js';
import { ROWS, LANE } from './rows.js';
import { NANG, NAI, NOK, CROSS } from './lane.js';
import { at, local, ORB, WHITE } from './kit.js';
import { lantern, pot, bicycle } from './front.js';

const { abs, min, max, round, floor, hypot, sin, cos, atan2, PI } = Math, IRON = hex(0x24262a), RED = hex(0xb5251c), GOLD = hex(0xe0a93e, 1), GL = [251, 1, 251, 1], ASIS = hex(0xcccccc);
/** จุดบนแนวกลางถนนที่ใกล้ (x, y): d ระยะ, s ตำแหน่งตามแนว, e ฝั่ง (+1 = ซ้ายมือเมื่อเดินตามแนว = ตะวันออก), [px, py] จุดบนแนว, [nx, ny] ทิศไปทางซ้าย */
export function foot(L, x, y) {
  let b = { d: 1e9 }, S = 0; for (let i = 0; i + 3 < L.length; i += 2) { const dx = L[i + 2] - L[i], dy = L[i + 3] - L[i + 1], n = hypot(dx, dy), t = max(0, min(1, ((x - L[i]) * dx + (y - L[i + 1]) * dy) / (n * n))), px = L[i] + dx * t, py = L[i + 1] + dy * t, d = hypot(x - px, y - py); if (d < b.d) b = { d, s: S + t * n, e: dx * (y - py) - dy * (x - px) > 0 ? 1 : -1, px, py, nx: -dy / n, ny: dx / n }; S += n; } return b;
}
const size = L => { let s = 0; for (let i = 0; i + 3 < L.length; i += 2) s += hypot(L[i + 2] - L[i], L[i + 3] - L[i + 1]); return s; };
/** จุดที่ระยะ s ตามแนว */
export function along(L, s) { for (let i = 0; i + 3 < L.length; i += 2) { const dx = L[i + 2] - L[i], dy = L[i + 3] - L[i + 1], n = hypot(dx, dy); if (s <= n || i + 5 >= L.length) return { px: L[i] + dx * s / n, py: L[i + 1] + dy * s / n, nx: -dy / n, ny: dx / n, deg: atan2(dy, dx) * 180 / PI }; s -= n; } }
const ALL = [NANG, NAI, NOK, ...Object.values(CROSS)], IN = (x, y) => x > -520 && x < -150 && y > -1780 && y < -1050;
const LOTS = ROWS.map(r => ({ k: r[0], F: at(r[1], r[2], r[3]), w: r[4] / 2, d: r[5] })), inLot = (x, y, g = 0) => LOTS.some(l => { if (abs(x - l.F.o(0, 0)[0]) > 40) return false; const [u, v] = local(l.F, x, y); return abs(u) < l.w + g && v < g && v > -l.d - g; });
/** มุมหน้าบ้านทุกมุม พร้อมถนนที่หันหาและตำแหน่งตามถนน */
const EDGES = L => LOTS.flatMap(l => { const c = foot(L, ...l.F.o(0, 0)), [vx, vy] = [l.F.o(0, 1)[0] - l.F.o(0, 0)[0], l.F.o(0, 1)[1] - l.F.o(0, 0)[1]]; if (c.d > 7.5 || -(vx * c.nx + vy * c.ny) * c.e < .8) return []; return [-1, 1].map(e => { const [x, y] = l.F.o(e * l.w, 0), f = foot(L, x, y); return { x, y, vx, vy, s: f.s, e: f.e, d: f.d }; }); });
/** ระยะยืนหน้าบ้านของเสาริมทาง: ชิดขอบทางแต่ยังอยู่บนทางเท้า */
const out1 = (L, c) => { const q = foot(L, c.x, c.y).d; return q > 5.6 ? q - 3.75 : max(.6, min(1.15, q - 3.5)); };
/** ทางแยก: ระยะตามถนน L ที่ถนนขวางตัดผ่าน */
const JOIN = L => Object.entries(CROSS).flatMap(([n, C]) => { let b = [1e9]; for (let s = 0, m = size(C); s <= m; s += .5) { const p = along(C, s), f = foot(L, p.px, p.py); if (f.d < b[0]) b = [f.d, f.s, n, p, f]; } return b[0] < 4 ? [b] : []; });

// ---------------------------------------------------------------- ขอบทางและทางเท้า
const NG = new Set(['3,-2', '3,-3', '3,-4', '3,-5', '3,-6', '3,-7', '4,-2', '4,-3', '4,-4', '4,-5', '4,-6', '4,-7', '5,-2', '5,-3', '5,-4', '5,-5', '5,-6', '5,-7']);
export const paved = t => NG.has(t.i + ',' + t.j) && !!t.g?.walk;
/** ช่วงขอบทางที่ทาสีแดงขาว: ตลอดถนนนางงาม และหัวมุมถนนที่ตัดผ่าน */
const J = JOIN(NANG).map(([, , , p]) => [p.px, p.py]), painted = (x, y) => foot(NANG, x, y).d < 5.6 || J.some(([a, b]) => hypot(x - a, y - b) < 24);
export function pave(C, t, B, L) {
  const ox = X0 + t.i * TILE, oy = Y0 + t.j * TILE, edge = v => { const a = (v % TILE + TILE) % TILE; return min(a, TILE - a) < .015; }, top = L('f_conc'), kr = L('k_red'), kc = L('f_conc'), tc = hex(0xd6d1c6), gc = hex(0xc9c4b9);
  for (const p of t.g.walk) {
    const rings = p.map(d => undelta(d, .01, ox, oy)); C.poly(B, rings, .14, top, tc, 0, 2.6);
    for (const r of rings) {
      let u = 0; for (let a = 0, m = r.length; a < m; a += 2) {
        const x = r[a], y = r[a + 1], p1 = r[(a + 2) % m], q1 = r[(a + 3) % m], d = hypot(p1 - x, q1 - y); if (d < .004) continue; if (edge(x - X0) && abs(p1 - x) < .02 || edge(y - Y0) && abs(q1 - y) < .02) { u += d; continue; }
        const n = max(1, round(d / 5)), dx = (p1 - x) / d, dy = (q1 - y) / d, w = .17, I = (s, e) => [x + dx * s - dy * e, y + dy * s + dx * e];
        for (let k = 0; k < n; k++) {
          const s0 = d * k / n, s1 = d * (k + 1) / n, A = I(s0, 0), D = I(s1, 0), M = I((s0 + s1) / 2, 0), red = painted(...M), l = red ? kr : kc, f = red ? 1.3 : 2, c = red ? WHITE : gc, z = .143; B.quad([A[0], -.02, -A[1]], [D[0], -.02, -D[1]], [D[0], z, -D[1]], [A[0], z, -A[1]], [(u + s0) / f, .02, (u + s1) / f, .14], l, c);
          const E = I(s1, w), G = I(s0, w), i0 = B.n; B.need(4, 6); for (const [q, uu, vv] of [[A, u + s0, .14], [D, u + s1, .14], [E, u + s1, .27], [G, u + s0, .27]]) B.v(q[0], z, -q[1], 0, 1, 0, uu / f, vv, l, c, 3); B.tri(i0, i0 + 1, i0 + 2); B.tri(i0, i0 + 2, i0 + 3);
        }
        u += d;
      }
    }
  }
}

// ---------------------------------------------------------------- ตำแหน่งของริมทาง
/** เสาโคมถนนนางงาม: สลับสองฝั่ง ยืนตรงรอยต่อระหว่างบ้าน ไม่บังประตู */
export const LAMPS = (() => {
  const E = EDGES(NANG), X = JOIN(NANG).map(q => q[1]), out = [], n = size(NANG); let k = 0;
  for (let s = 16; s < n - 12; s += 17, k++) { const e = k % 2 ? 1 : -1, c = E.filter(q => q.e === e && abs(q.s - s) < 8 && !X.some(a => abs(a - q.s) < 6.5) && !out.some(o => hypot(o.x - q.x, o.y - q.y) < 12)).sort((a, b) => abs(a.s - s) - abs(b.s - s))[0]; if (!c) continue; const v = out1(NANG, c); out.push({ x: c.x + c.vx * v, y: c.y + c.vy * v, s: c.s, e, deg: along(NANG, c.s).deg }); }
  return out;
})();
const ROADNAME = { nang: ['ถนนนางงาม', 'NANG NGAM RD.'], nai: ['ถนนนครใน', 'NAKHON NAI RD.'], nok: ['ถนนนครนอก', 'NAKHON NOK RD.'], yaring: ['ถนนยะหริ่ง', 'YARING RD.'], nongchik: ['ถนนหนองจิก', 'NONG CHIK RD.'], raman: ['ถนนรามัญ', 'RAMAN RD.'], pattani: ['ถนนปัตตานี', 'PATTANI RD.'], yala: ['ถนนยะลา', 'YALA RD.'], phatthalung: ['ถนนพัทลุง', 'PHATTHALUNG RD.'], songkhlaburi: ['ถนนสงขลาบุรี', 'SONGKHLA BURI RD.'] };
/** เสาป้ายชื่อถนนที่หัวมุมทุกแยก (SPIN = แยกที่ต้องเริ่มจากมุมอื่น เพราะมุมแรกไม่มีทางเท้า) */
const SPIN = { 'nang/songkhlaburi': 2, 'nok/yala': 2 };
export const NAMESIGNS = Object.entries({ nang: NANG, nai: NAI, nok: NOK }).flatMap(([m, L]) => JOIN(L).flatMap(([, , n, p, f], k) => {
  const c = [[1, 1], [-1, -1], [1, -1], [-1, 1]], o = 4.42; for (let i = 0; i < 4; i++) { const [a, b] = c[(i + k + (SPIN[m + '/' + n] || 0)) % 4], x = f.px + f.nx * o * a + p.nx * o * b, y = f.py + f.ny * o * a + p.ny * o * b; if (inLot(x, y, .22) || ALL.some(q => foot(q, x, y).d < 3.45) || LAMPS.some(q => hypot(q.x - x, q.y - y) < 1.4)) continue; return [{ x, y, a: [m, atan2(-f.nx, f.ny)], b: [n, atan2(-p.nx, p.ny)], s: [a, b], f, p }]; } return [];
}));
/** ป้ายห้ามจอดวันคี่ วันคู่ */
const PARK = (() => { const E = EDGES(NANG), out = []; for (const s of [60, 190, 330, 470, 560]) for (const e of [-1, 1]) { const c = E.filter(q => q.e === e && abs(q.s - s - e * 6) < 7 && !LAMPS.some(l => abs(l.s - q.s) < 3 && l.e === e)).sort((a, b) => abs(a.s - s - e * 6) - abs(b.s - s - e * 6))[0]; if (c) { const v = out1(NANG, c); out.push({ x: c.x + c.vx * v, y: c.y + c.vy * v, e, deg: along(NANG, c.s).deg }); } } return out; })();

/** จัดเสาไฟฟ้าและป้ายเดิมในข้อมูลแผนที่: ถนนนางงามไม่มีเสาไฟฟ้า (สายลงดิน) นครในเสาอยู่ฝั่งตะวันตก ทุกต้นยืนตรงรอยต่อระหว่างบ้าน */
export function tidy(d) {
  const poles = d.props.filter(r => r[0] === 'pole'), gone = new Set(), E = new Map(ALL.map(L => [L, EDGES(L)]));
  poles.forEach((r, k) => {
    let [, x, y] = r; if (!IN(x, y)) return; if (foot(NANG, x, y).d < 6.4) { gone.add(k); r[1] = r[2] = 1e7; return; }
    let L = null, b = null; for (const q of ALL) { const f = foot(q, x, y); if (!b || f.d < b.d) { b = f; L = q; } } if (b.d > 10) return;
    if (L === NAI && b.e > 0) { x = b.px - b.nx * b.d; y = b.py - b.ny * b.d; r[3] += PI; b = foot(L, x, y); }
    const c = E.get(L).filter(q => q.e === b.e && abs(q.s - b.s) < 3).sort((p, q) => abs(p.s - b.s) - abs(q.s - b.s))[0];
    if (c) { const v = out1(L, c); x = c.x + c.vx * v; y = c.y + c.vy * v; } else if (inLot(x, y, .25)) { x = b.px + b.nx * b.e * 3.62; y = b.py + b.ny * b.e * 3.62; }
    if (inLot(x, y, .1) || ALL.some(q => q !== L && foot(q, x, y).d < 3.3)) { gone.add(k); r[1] = r[2] = 1e7; return; } r[1] = x; r[2] = y;
  });
  d.props = d.props.filter(r => !(r[0] === 'wire' && (gone.has(r[1]) || gone.has(r[2]))) && !(r[0] === 'plate' && IN(r[1], r[2])));
}

// ---------------------------------------------------------------- ซอยเล็กข้างบ้านนครใน
const ALLEY = (() => { const [a, b, c, d] = LANE[0], g = atan2(d - b, c - a); return { F: at(a, b, g * 180 / PI - 90), n: hypot(c - a, d - b) }; })();   // u = ลึกเข้าไปจากถนนนครใน, v = ขวามือเมื่อเดินเข้า (บ้านนครในสีขาว)
/** บ้านหัวมุมนางงามตัดรามัญที่มีภาพวาดบนผนังข้าง */
export const MURAL = 6906;
const post = (x, y, r, h) => [x, y, x + .01, y, r, h];
/** พื้นหินในซอยเล็ก (นอกแนวทางเท้าของแผนที่) */
export const decks = (() => { const { F, n } = ALLEY, c = [[0, -1.32], [n, -1.32], [n, 1.32], [0, 1.32]].map(p => F.o(...p)), X = c.map(p => p[0]), Y = c.map(p => p[1]); return [{ x0: min(...X), y0: min(...Y), x1: max(...X), y1: max(...Y), at(x, y) { const [u, v] = local(F, x, y); return u > 0 && u < n && abs(v) < 1.32 ? .035 : null; } }]; })();
export const solid = [...LAMPS.map(p => post(p.x, p.y, .17, 3)), ...NAMESIGNS.map(p => post(p.x, p.y, .06, 3)), ...PARK.map(p => post(p.x, p.y, .05, 3)), ...LAMPS.filter((_, i) => i % 5 === 2).map(p => { const F = at(p.x, p.y, p.deg); return post(...F.o(0, .75), .14, .8); })];
export const keep = { prop: (x, y) => !LAMPS.some(p => hypot(p.x - x, p.y - y) < 1.3) && !NAMESIGNS.some(p => hypot(p.x - x, p.y - y) < 1.2) };

// ---------------------------------------------------------------- ภาพบนป้าย
const F0 = '"Prompt", "Noto Sans Thai", "Leelawadee UI", "Thonburi", sans-serif';
/** ธงผ้าบนเสาโคม: ไล่สีเหลืองไปเขียวน้ำทะเล มีหน้าตึกเก่าและชื่อย่าน */
const banner = (g, w, h) => {
  const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#5cc3cc'); q.addColorStop(.52, '#f3ecc0'); q.addColorStop(1, '#f6d23c'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.arc(w * .5, h * .17, w * .27, 0, 7); g.fill();
  g.fillStyle = '#c8452f'; g.beginPath(); g.moveTo(w * .28, h * .165); g.lineTo(w * .5, h * .105); g.lineTo(w * .72, h * .165); g.fill(); g.fillStyle = '#23506a'; g.fillRect(w * .33, h * .167, w * .34, h * .055); g.fillStyle = '#f6e7b4'; for (const u of [.38, .48, .58]) g.fillRect(w * u, h * .18, w * .055, h * .042);
  g.fillStyle = '#1c4b5e'; for (let i = 0; i < 5; i++) { const x = w * (.02 + i * .195), t = h * (.60 + .035 * (i % 3)); g.fillStyle = ['#d9764a', '#3f8f94', '#c94f43', '#e6a93a', '#2f6a86'][i]; g.fillRect(x, t, w * .18, h * .94 - t); g.fillStyle = 'rgba(255,255,255,.8)'; for (const k of [0, 1]) g.fillRect(x + w * (.03 + .075 * k), t + h * .03, w * .045, h * .055); g.fillRect(x + w * .045, h * .86, w * .09, h * .08); }
  g.fillStyle = '#163f52'; g.fillRect(0, h * .94, w, h * .06);
};
/** ป้ายชื่อถนนเหล็กหล่อสีขาว ขอบหยักโค้ง */
const cast = (g, w, h) => {
  const y0 = h * .17, y1 = h * .97, x0 = w * .03, x1 = w * .97, r = h * .15; g.beginPath(); g.moveTo(x0 + r, y0); g.lineTo(w * .36, y0); g.quadraticCurveTo(w * .40, h * .02, w * .5, h * .02); g.quadraticCurveTo(w * .60, h * .02, w * .64, y0); g.lineTo(x1 - r, y0); g.quadraticCurveTo(x1 - r, y0 + r, x1, y0 + r); g.lineTo(x1, y1 - r); g.quadraticCurveTo(x1 - r, y1 - r, x1 - r, y1); g.lineTo(x0 + r, y1); g.quadraticCurveTo(x0 + r, y1 - r, x0, y1 - r); g.lineTo(x0, y0 + r); g.quadraticCurveTo(x0 + r, y0 + r, x0 + r, y0); g.closePath();
  g.fillStyle = '#f6f4ec'; g.fill(); g.lineWidth = h * .028; g.strokeStyle = '#2c3a46'; g.stroke(); g.fillStyle = '#b98a2c'; g.beginPath(); g.arc(w * .5, h * .155, h * .072, 0, 7); g.fill();
};
/** ป้ายห้ามจอดวันคี่ วันคู่ */
const nopark = odd => (g, w, h) => { const r = w * .47, cx = w / 2, cy = r + w * .02; g.fillStyle = '#c8201c'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.fillStyle = '#1f4fa3'; g.beginPath(); g.arc(cx, cy, r * .80, 0, 7); g.fill(); g.strokeStyle = '#c8201c'; g.lineWidth = r * .20; g.beginPath(); g.moveTo(cx - r * .60, cy - r * .60); g.lineTo(cx + r * .60, cy + r * .60); g.stroke(); g.fillStyle = '#f7f6f0'; g.fillRect(w * .06, h * .735, w * .88, h * .255); g.strokeStyle = '#222'; g.lineWidth = 2; g.strokeRect(w * .08, h * .745, w * .84, h * .235); g.fillStyle = '#1d1d1f'; g.font = `700 ${h * .17}px ${F0}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(odd ? 'วันคี่' : 'วันคู่', cx, h * .872); };

/** กล่องไฟกลม: แกนตามทิศหน้าของกรอบ G */
function disc(K, B, G, u, v, z, r, t, n = 22) {
  const c = hex(0xe9e6dc), o = G.P(0, 0, 0), dir = (a, b, h) => { const p = G.P(a, b, h); return [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; }, q = (s, d) => G.P(u + cos(s) * r, v + d, z + sin(s) * r);
  for (let i = 0; i < n; i++) { const a = i / n * 2 * PI, b = (i + 1) / n * 2 * PI, m = (a + b) / 2; K.face(B, q(a, -t / 2), q(b, -t / 2), q(b, t / 2), q(a, t / 2), [0, 0, .1, .1], K.P, c, dir(cos(m), 0, sin(m))); for (const s of [1, -1]) K.face(B, G.P(u, v + s * t / 2, z), q(a, s * t / 2), q(b, s * t / 2), q(b, s * t / 2), [0, 0, .1, .1], K.P, c, dir(0, s, 0)); }
}

/** เสาโคมเหล็กหล่อสีดำ: โคนกว้าง คาดทอง หัวโคมหกเหลี่ยม (flag = มีกรอบธงผ้า) */
export function lamppost(K, B, F, flag = true, P = K.P) {
  const rot = atan2(F.uy, F.ux), T = (z, pts, m, c = IRON, l = P) => K.turnup(B, F, 0, 0, z, pts, m, l, c, rot); T(.13, [[.205, 0], [.205, .10], [.165, .15], [.150, .52], [.172, .57], [.125, .64], [.098, .86], [.118, .90]], 10); T(1.03, [[.122, 0], [.122, .05], [.07, .06]], 10, GOLD, GL); T(1.08, [[.066, 0], [.046, .12], [.040, 1.72], [.066, 1.76], [.05, 1.82], [.12, 1.90], [.14, 1.93]], 8);
  T(3.01, [[.115, 0], [.178, .34]], 6, hex(0xf6eed6)); for (let k = 0; k < 6; k++) { const a = rot + k * PI / 3, c = (r, z) => { const o = F.P(0, 0, z); return [o[0] + cos(a) * r, o[1], o[2] - sin(a) * r]; }; K.tube(B, [c(.122, 3.01), c(.186, 3.35)], .010, 4, P, IRON); } T(3.35, [[0, 0], [.235, 0], [.225, .03], [.10, .17], [.045, .22], [.045, .27], [.022, .31], [0, .38]], 6);
  if (flag) { F.box(B, 0, 0, 1.24, .50, 1.18, .05, P, hex(0xf2efe6), 2, 63); for (const z of [1.20, 2.42]) F.box(B, 0, 0, z, .54, .035, .035, P, IRON, 2, 63); }
}

export function street(K) {
  const P = K.P, L = K.L.bind(K), out = [], put = (x, y, o) => out.push({ x, y, ...o }), UP = [0, 1, 0], flat = (B, F, u0, v0, u1, v1, z, l, c, k, bias) => { const i = B.n; K.face(B, F.P(u0, v0, z), F.P(u1, v0, z), F.P(u1, v1, z), F.P(u0, v1, z), [u0 / k, v0 / k, u1 / k, v1 / k], l, c, UP); for (let n = i; n < B.n; n++) B.a[n * 4 + 3] = bias; };
  const wire = (B, a, b, sag, n = 8, r = .008) => { const q = []; for (let i = 0; i <= n; i++) { const t = i / n; q.push(a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0))); } K.tube(B, q, r, 3, P, hex(0x2a2a2c)); return t => a.map((v, k) => v + (b[k] - v) * t - (k === 1 ? sag * 4 * t * (1 - t) : 0)); };

  // แถบกระเบื้องอิฐหน้าบ้านตลอดถนนนางงาม
  for (const l of LOTS) { const [x, y] = l.F.o(0, 0), f = foot(NANG, x, y), v = l.F.o(0, 1); if (f.d > 7 || -((v[0] - x) * f.nx + (v[1] - y) * f.ny) * f.e < .8) continue; const w = min(1.06, f.d - 3.9); if (w > .3) put(x, y, { big: B => flat(B, l.F, -l.w - .01, .0, l.w + .01, w, .146, L('o_terra'), hex(0xb9a79c), 3, 5) }); }
  // ฝาท่อกลางเลน
  const n = size(NANG), X = JOIN(NANG).map(q => q[1]); for (let s = 21; s < n - 8; s += 37) { if (X.some(a => abs(a - s) < 8)) continue; const p = along(NANG, s), F = at(p.px, p.py, p.deg); put(p.px, p.py, { big: B => { flat(B, F, 1.0, 1.6, 1.96, 2.36, .010, L('f_conc'), hex(0x7d7a74), 1, 6); flat(B, F, 1.08, 1.68, 1.88, 2.28, .013, L('k_pave'), hex(0xb9b5ab), 1.2, 8); } }); }

  // เสาโคมเหล็กหล่อ หัวดับเพลิง
  LAMPS.forEach((q, i) => {
    const F = K.at(q.x, q.y, q.deg); put(q.x, q.y, {
      far: B => {
        lamppost(K, B, F); if (i % 5 !== 2) return; const c = hex(0xb5251c), G = K.turn(F, 0, .75, .4); K.turnup(B, G, 0, 0, .13, [[.14, 0], [.14, .05], [.092, .06], [.092, .42], [.125, .44], [.125, .49], [.092, .52], [.055, .60], [.03, .67], [0, .67]], 9, P, c); K.tube(B, [G.P(-.17, 0, .46), G.P(.17, 0, .46)], .045, 7, P, c); for (const s of [-1, 1]) K.tube(B, [G.P(s * .15, 0, .46), G.P(s * .19, 0, .46)], .056, 7, P, hex(0xd9b23c));
      },
      plates: [{ F, u: 0, v: .028, z: 1.24, w: .50, h: 1.18, px: 112, bg: '#f3ecc0', fg: '#163f52', draw: banner, t: [['ย่านเมืองเก่า', .085, .335, , 700], ['สงขลา', .10, .43, , 700], ['SONGKHLA OLD TOWN', .05, .515, , 700]], more: [[K.sub(F, 0, 0, 2), 0, .028]] }]
    });
  });

  // ป้ายชื่อถนน: เสาเทา โคนดำ แผ่นขาวสองใบตั้งฉากกัน
  for (const q of NAMESIGNS) {
    const mk = ([n, a], z, s) => { const F = K.at(q.x, q.y, a * 180 / PI + 90); return { F, u: 0, z, w: 1.16, h: .46, px: 300, bg: 'none', fg: '#20303c', draw: cast, t: [[ROADNAME[n][0], .40, .47, , 700], [ROADNAME[n][1], .19, .79, , 700]], v: .035, more: [[K.sub(F, 0, 0, 2), 0, .035]] }; };
    const F = K.at(q.x, q.y, 0), A = mk(q.a, 2.30), C = mk(q.b, 2.80); put(q.x, q.y, { far: B => { K.turnup(B, F, 0, 0, .13, [[.075, 0], [.075, .45], [.045, .50]], 8, P, IRON); K.turnup(B, F, 0, 0, .60, [[.036, 0], [.036, 2.66], [.05, 2.68], [.05, 2.72], [0, 2.78]], 8, P, hex(0x9a9fa0)); for (const c of [A, C]) c.F.box(B, 0, 0, c.z + .10, 1.02, .30, .035, P, hex(0xe9e6dc), 2, 63); }, plates: [A, C] });
  }
  for (const q of PARK) { const F = K.at(q.x, q.y, q.deg + (q.e > 0 ? 180 : 0)); put(q.x, q.y, { far: B => { K.turnup(B, F, 0, -.03, .13, [[.026, 0], [.026, 2.45], [0, 2.46]], 6, P, hex(0xa9aeb0)); F.box(B, 0, .0, 1.93, .36, .10, .015, P, hex(0x8d9294), 2, 63); }, plates: [{ F, u: 0, v: .012, z: 1.86, w: .46, h: .64, px: 110, bg: 'none', draw: nopark(q.e > 0), t: [] }] }); }

  // โคมแดงข้ามถนนใกล้ศาลหลักเมือง และธงราวช่วงใต้ของถนนนางงาม
  const E = EDGES(NANG), pair = s => [-1, 1].map(e => E.filter(c => c.e === e && abs(c.s - s) < 5).sort((a, b) => abs(a.s - s) - abs(b.s - s))[0]);
  const cross = (s, z, fn) => { const [a, b] = pair(s); if (!a || !b) return; const A = [a.x + a.vx * .1, z, -(a.y + a.vy * .1)], D = [b.x + b.vx * .1, z + .1, -(b.y + b.vy * .1)], p = along(NANG, s); put(p.px, p.py, { far: B => fn(B, wire(B, A, D, .55)) }); };
  for (const s of [118, 132, 146, 226, 240, 254]) cross(s, 5.6, (B, w) => { const F = K.at(0, 0, 90); for (let i = 1; i < 8; i++) { const q = w(i / 8); lantern(K, B, { ...F, P: (u, v, h) => [q[0] + u, h, q[2] + v], box: (B2, u, v, h, ww, t, d, l, c, k, f) => B2.box(q[0] + u, h, q[2] + v, ww, t, d, 1, 0, l, c, k, f) }, 0, 0, q[1] - .34, i % 2 ? .20 : .17); } });
  const FLAG = [0xd9402f, 0xf0b93a, 0x3f8f94, 0xf2efe6, 0x3b6fb5]; for (const s of [392, 404, 416, 428, 440]) cross(s, 5.5, (B, w) => { for (let i = 1; i < 20; i++) { const a = w(i / 20 - .016), b = w(i / 20 + .016), t = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - .34, (a[2] + b[2]) / 2], h = [a[2] - b[2], 0, b[0] - a[0]], c = hex(FLAG[i % 5]); K.face(B, a, b, t, t, [0, 0, .2, .2], P, c, h); K.face(B, a, b, t, t, [0, 0, .2, .2], P, c, h.map(q => -q)); } });

  // ซอยเล็กทะลุถนนนครนอก: กรวด หินก้าว หลังคาสังกะสีเก่าที่ปากซอย หลอดไฟ กระถาง กระดานดำ
  { const { F, n: m } = ALLEY, hw = 1.27, W = L('k_wood'), old = hex(0x8a7664), rust = hex(0x9a6248), LS = K.turn(F, .72, hw - .42, PI / 2), BD = K.turn(F, -.62, hw - .42, PI / 2 + .22);
    put(...F.o(m / 2, 0), { big: B => { flat(B, F, .1, -hw, m - 5.2, hw, .02, L('k_slate'), hex(0xb3ab9d), .55, 9); flat(B, F, m - 5.2, -hw, m - .2, hw, .02, L('f_paver'), hex(0xcbbfae), 2, 9); } });
    put(...F.o(6, 0), { fine: B => { for (let i = 0; i < 16; i++) { const u = 1.2 + i * 1.12, v = (rnd(i, 5) - .5) * .5, w = .52 + .16 * rnd(i, 6), G = K.turn(F, u, v, (rnd(i, 7) - .5) * .5); G.box(B, 0, 0, 0, w, .055, .46, L('k_slate'), hex(0xb7b0a4), 1.4, 31); } } });
    put(...F.o(.8, 0), {
      far: B => {
        for (const v of [-hw + .07, hw - .07]) { F.box(B, .30, v, 0, .16, 2.75, .14, W, old, 2, 31); F.box(B, 1.75, v, 0, .13, 3.0, .12, W, old, 2, 31); } F.box(B, .30, 0, 2.42, .15, .17, hw * 2, W, old, 2, 63); F.box(B, 1.75, 0, 2.86, .12, .13, hw * 2, W, old, 2, 63); for (const v of [-hw + .10, 0, hw - .10]) K.tube(B, [F.P(-.45, v, 2.50), F.P(2.1, v, 3.06)], .045, 4, W, old);
        const a = [F.P(-.62, -hw - .06, 2.52), F.P(-.62, hw + .06, 2.52), F.P(2.2, hw + .06, 3.14), F.P(2.2, -hw - .06, 3.14)], z = L('r_wave'); K.face(B, ...a, [0, 0, 1.3, 1.4], z, rust, [0, 1, 0]); K.face(B, ...a.map(p => [p[0], p[1] - .03, p[2]]), [0, 0, 1.3, 1.4], z, hex(0x6d4a3a), [0, -1, 0]);
        for (let i = 0; i < 5; i++) F.box(B, .62 + i * .24, -hw + .05, 0, .225, 2.55, .035, W, hex([0x7d8f78, 0x889a83, 0x74866f, 0x8b9c88, 0x7b8d77][i]), 2, 31);                     // แผ่นไม้เก่าทาเขียวซีดข้างซ้าย
        disc(K, B, LS, 0, .0, 2.02, .33, .15); LS.box(B, .36, 0, 1.98, .10, .05, .05, P, IRON, 2, 63);
      },
      fine: B => {
        const pt = wire(B, F.P(.4, 0, 2.38), F.P(9.6, .2, 2.9), .16, 10, .007), q2 = wire(B, F.P(9.6, .2, 2.9), F.P(m - 5.4, -.2, 2.8), .2, 10, .007); for (const w of [pt, q2]) for (let i = 1; i <= 5; i++) { const q = w((i - .5) / 5); B.box(q[0], q[1] - .10, q[2], .03, .09, .03, 1, 0, P, IRON, 2, 63); K.S.lathe(B, q[0], q[1] - .21, q[2], ORB(.055), 8, P, hex(0xffe9b0)); }
        for (const [u, v, s, k] of [[-.22, -hw + .1, 1.15, 31], [.98, -hw + .32, .85, 40], [2.5, -hw + .24, .9, 13], [4.2, hw - .24, 1.0, 22], [6.6, -hw + .24, .8, 37], [8.8, hw - .24, .95, 52], [11.4, -hw + .24, .9, 64], [15.2, hw - .24, 1.0, 71]]) pot(K, B, { F }, u, v, u < 0 ? .14 : .02, s, k);
        for (const s of [-1, 1]) { BD.box(B, s * .27, -.02, .14, .045, 1.18, .05, P, hex(0x7a5638), 2, 31); BD.box(B, s * .24, -.30, .14, .04, 1.05, .04, P, hex(0x7a5638), 2, 31); } BD.box(B, 0, -.01, .34, .56, .94, .035, P, IRON, 2, 63);
      },
      plates: [{ F: LS, u: 0, v: .082, z: 1.70, w: .62, h: .62, px: 150, bg: 'none', draw: (g, w, h) => { g.fillStyle = '#fbf8ee'; g.beginPath(); g.arc(w / 2, h / 2, w * .49, 0, 7); g.fill(); g.strokeStyle = '#3a332c'; g.lineWidth = w * .02; g.beginPath(); g.arc(w / 2, h / 2, w * .42, 0, 7); g.stroke(); }, fg: '#3a332c', t: [['ซอยเล็ก', .20, .40, , 700, .5, .7], ['ทะลุ ถ.นครนอก', .11, .61, , 600, .5, .7]] },
        { F: BD, u: 0, v: .014, z: .36, w: .53, h: .90, px: 170, bg: '#23282a', fg: '#f3efe2', t: [['เดินเล่น', .13, .15, '#f2d27a', 700], ['เมืองเก่า', .13, .29, '#f2d27a', 700], ['นางงาม', .085, .47], ['นครใน', .085, .59], ['นครนอก', .085, .71], ['ค่อย ๆ เดินนะ', .085, .87, '#9fd3c4']] }]
    });
  }

  // ผนังภาพวาดหัวมุมนางงามตัดรามัญ: ผนังปูนขาวเก่า เสาอิง บัวปูน ปูนกะเทาะเห็นอิฐ และภาพโต๊ะน้ำชา (วาดเอง)
  { const l = LOTS.find(q => q.k === MURAL), G = K.turn(l.F, l.w, 0, -PI / 2), wh = hex(0xf7f4ea), pl = L('o_plas'), z = 3.70, br = [[7.5, 3.58], [7.35, 2.95], [8.1, 2.70], [8.9, 2.78], [9.7, 2.52], [10.6, 2.40], [11.5, 2.62], [12.5, 2.50], [12.75, 3.2], [12.3, 3.58]];
    put(...G.o(6.6, 0), {
      far: B => {
        for (const u of [.17, 6.75, 13.12]) { G.box(B, u, .03, .14, .34, z - .14, .09, pl, wh, 4, 27); G.box(B, u, .05, z - .20, .42, .12, .13, P, wh, 2, 63); G.box(B, u, .04, .14, .40, .34, .12, P, hex(0xe9e4d6), 2, 27); } G.box(B, 6.65, .05, z, 13.3, .10, .16, P, wh, 2, 59); G.box(B, 6.65, .07, z + .10, 13.3, .06, .22, L('f_conc'), hex(0xcfcabd), 2, 59);
        const c = [10.1, 3.05], o = G.P(0, 1, 0), e = G.P(0, 0, 0), h = [o[0] - e[0], 0, o[2] - e[2]], T = (a, b, v, k, lay, col) => { const q = p => G.P(c[0] + (p[0] - c[0]) * k, v, c[1] + (p[1] - c[1]) * k), i = B.n; K.face(B, q(c), q(a), q(b), q(b), [0, 0, 1, 1], lay, col, h); for (let n = i; n < B.n; n++) { const w = (n - i) % 4, s = w === 0 ? c : w === 1 ? a : b; B.t[n * 2] = s[0] / 1.6; B.t[n * 2 + 1] = s[1] / 1.6; } };
        br.forEach((a, i) => { const b = br[(i + 1) % br.length]; T(a, b, .012, 1.05, P, hex(0xb9b1a0)); T(a, b, .020, 1, L('t_brick'), hex(0xcfc6bc)); });
        G.wall(B, [1.3, .016], [5.9, .016], .22, 2.52, L('o_mural'), ASIS, .985, .497);
      },
      fine: B => bicycle(K, B, K.turn(G, 10.6, .42, .06), 0x3d7f8c)
    }); }
  return out;
}
