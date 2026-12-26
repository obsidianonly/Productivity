// ริมทะเล: นางเงือกทองบนโขดหิน แมวกับหนู ป้ายหาดสมิหลา พญานาคพ่นน้ำ ป้อมปืนใหญ่ ร่มชายหาด
// ตำแหน่งจากแผนที่ รูปทรงปั้นใหม่ตามลักษณะที่เห็นในภาพถ่ายสาธารณะ ขนาดเป็นค่าประมาณ
import { hex } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { at, line, slab, sculpt, WHITE, ORB } from './kit.js';
import { lattice } from './sala.js';

const { hypot, PI, sin, cos, max } = Math, Z = (x, y) => land.at(x, y);
export const HEAD = [-1382, 1112], MAID = [299, 779], CATS = [107, 670], SIGN = [187, 595], WAKE = [695, 115], COIL = [-510, 448], FORT = [-1031, 473], LOP = [-43, 253];
const ROCK = hex(0xb9ab96), SILVER = hex(0xb9bec2), FORTF = at(...FORT, 60), SF = at(...SIGN, 118), SEAT = 1.72, BASE = -1.03;                  // SEAT = ที่นั่งบนเนินปูนสูงจากทราย, BASE = ระดับทรายใต้รูปปั้น
const sea = (x, y) => max(-1.6, Z(x, y));

export function beach(K) {
  const P = K.P, L = K.L, r2 = (x, y, R, n, s, k = 1) => Array.from({ length: n }, (_, i) => { const a = (i + s) / n * 2 * PI; return [x + cos(a) * R, y + sin(a) * R * k]; });
  const stone = (B, x, y, z, r, h, s, c = 0xb9ab96) => { const g = at(x, y, s * 57), n = 7 + (s % 3), pts = [[r * .86, -.35], [r, h * .35], [r * .82, h * .8], [r * .45, h], [0, h * .97]]; K.turnup(B, g, 0, 0, z, pts, n, L('f_stone'), hex(c, s & 63), s, false); };
  const maid = B => { K.place(B, 'crag', ...MAID, BASE, 90); K.place(B, 'maid', ...MAID, BASE + SEAT, 90); };
  /** กอหญ้าริมโขดหินด้านหน้า (ตามภาพถ่าย) */
  const TUFT = [[-3.35, -2.35, .62, 0], [-3.0, -2.75, .55, 1], [-2.45, -3.05, .66, 2], [-3.75, -1.95, .5, 3], [-1.95, -3.25, .5, 1], [-2.75, -2.15, .42, 2], [-6.9, 2.3, .4, 0], [-1.35, -2.55, .34, 3], [-4.1, -.9, .32, 1], [2.9, -2.5, .36, 2]];
  const tufts = B => { const l = L('x_tuft'); for (const [u, v, s, k] of TUFT) for (let i = 0; i < 5; i++) { const a = i * 1.26 + k, x = MAID[0] + u + cos(a) * s * .35, y = MAID[1] + v + sin(a) * s * .35, z = max(Z(x, y), stone0(x, y) ?? -9) - .05, w = s * .62, dx = cos(a * 1.7 + i), dy = sin(a * 1.7 + i), h = s * (.75 + .3 * ((i * 7 + k * 3) % 5) / 5); lattice(B, [x - dx * w, z, -(y - dy * w)], [x + dx * w, z, -(y + dy * w)], [x + dx * w, z + h, -(y + dy * w)], [x - dx * w, z + h, -(y - dy * w)], [0, 0, 1, .9995], l, hex([0x8a9a48, 0x7c9440, 0x9ba050, 0x6f8a3c][(i + k) % 4])); } };
  const plinth = (B, x, y, z, s) => { const g = at(x, y, s); K.turnup(B, g, 0, 0, z, [[.95, -.2], [.95, .16], [.70, .22], [.62, 1.0], [.80, 1.10], [.80, 1.26], [0, 1.26]], 18, L('f_conc'), hex(0xd8d0c0)); };
  const cats = B => {
    const [x, y] = CATS, z = Z(x, y); K.turnup(B, at(x, y, 0), 0, 0, z, [[6.2, 0], [6.2, .14], [0, .14]], 28, L('f_brick'), hex(0xc9b79a)); K.turnup(B, at(x, y, 0), 0, 0, z, [[6.5, 0], [6.5, .20], [6.2, .20], [6.2, .1]], 28, P, WHITE);
    const a = [x - 1.9, y + .6], b = [x + 2.0, y - .5]; for (const [i, q] of r2(...a, 1.7, 7, .2, .8).entries()) stone(B, ...q, z + .1, .62 + (i % 3) * .14, .42, i + 1); plinth(B, ...a, z + .1, 0); K.place(B, 'cat', ...a, z + 1.34, 300, 2.3, 1); for (const [i, q] of r2(...b, 1.5, 6, .6, .8).entries()) stone(B, ...q, z + .1, .55 + (i % 2) * .16, .38, i + 9); plinth(B, ...b, z + .1, 0); K.place(B, 'mouse', ...b, z + 1.34, 300, 1.5, 1);
  };
  /** ป้ายโค้งขาวกลางวงเวียน ขอบทางขาวดำ สวนดอกไม้ */
  const samila = B => {
    const F = SF, R = 11, n = 14, z = .15, a0 = -.42; const p = (i, r) => { const a = PI / 2 + a0 - 2 * a0 * i / n; return [cos(a) * r, sin(a) * r - R + 1.5]; };
    for (let i = 0; i < n; i++) { const q0 = p(i + 1, R), q1 = p(i, R), k0 = p(i + 1, R - .34), k1 = p(i, R - .34); const out = [F.P(...q0, 0)[0] - F.P(...k0, 0)[0], 0, F.P(...q0, 0)[2] - F.P(...k0, 0)[2]], wall = (a, b, h) => K.face(B, F.P(...a, z), F.P(...b, z), F.P(...b, 1.75), F.P(...a, 1.75), [0, 0, 1, .9], P, WHITE, h); wall(q1, q0, out); wall(k1, k0, out.map(v => -v)); if (!i || i === n - 1) { const [q, k, s] = i ? [q0, k0, 1] : [q1, k1, -1], a = F.P(...q0, 0), b = F.P(...q1, 0); wall(q, k, [(a[0] - b[0]) * s, 0, (a[2] - b[2]) * s]); } K.face(B, F.P(...q0, 1.75), F.P(...q1, 1.75), F.P(...k1, 1.75), F.P(...k0, 1.75), [0, 0, .3, .1], P, WHITE, [0, 1, 0]); }
    for (let i = 0; i < 9; i++) { const a = PI / 2 + (i - 4) * .20; K.bloom(B, F, cos(a) * 5.2, sin(a) * 5.2 - 3.2, .1, .55, .75, i % 2 ? 0xd9689a : 0xe9b83c); } K.hedge(B, F, -4.6, -.6, 4.6, -.6, .05, .65, .7);
    K.turnup(B, F, 0, -3, 0, [[.34, 0], [.34, .5], [.16, .6], [.10, 15]], 10, P, hex(0xc9ccce)); for (let i = 0; i < 6; i++) { const a = i * PI / 3, c = F.P(cos(a) * .9, -3 + sin(a) * .9, 14.8), o = F.P(0, -3, 14.6); K.tube(B, [o, c], .04, 5, P, SILVER); K.turnup(B, F, cos(a) * .95, -3 + sin(a) * .95, 14.55, [[0, 0], [.26, 0], [.22, .22], [0, .3]], 8, P, hex(0xf3efdf)); }
  };
  const naga = B => { const [x, y] = WAKE, z = Z(x, y); K.turnup(B, at(x, y, 0), 0, 0, z, [[4.6, 0], [4.6, .5], [4.3, .55], [4.3, .3], [0, .3]], 28, P, hex(0xe6e0d4)); K.turnup(B, at(x, y, 0), 0, 0, z + .34, [[4.25, 0], [0, .01]], 24, P, hex(0x6fa9b4)); K.place(B, 'wake', x, y, z + .2, 20, 1.35, 1.12); };
  const coil = B => { const [x, y] = COIL, z = Z(x, y); K.turnup(B, at(x, y, 0), 0, 0, z, [[6.4, 0], [6.4, .35], [6.1, .4], [6.1, .2], [0, .2]], 30, L('f_brick'), hex(0xc7b79f)); K.place(B, 'coil', x, y, z + .2, 95, 1.3, 1.12); };
  /** พญานาคพ่นน้ำที่ปลายสวนสองทะเล: ลำตัวขดบนฐาน ชูเศียร พ่นน้ำลงทะเลสาบ */
  const spout = B => {
    const [x, y] = HEAD, z = max(0, Z(x, y)), F = K.at(x, y, 55, z), pts = [], rad = []; K.turnup(B, F, 0, 0, 0, [[5.4, -.4], [5.4, .4], [5.0, .5], [5.0, .4], [0, .4]], 32, P, hex(0xe6e0d4));
    for (let i = 0; i <= 44; i++) { const a = i / 44 * 4.4 * PI + 1.2, r = 3.9 - i * .055; pts.push(F.P(cos(a) * r, sin(a) * r, 1.0 + i * .045)); rad.push(.28 + .55 * Math.min(1, i / 14)); }
    const e = pts.at(-1), o = F.P(0, 0, 0), c = [e[0] - o[0], -(e[2] - o[2])]; void c; for (const [u, v, h, r] of [[-.3, .8, 4.1, .82], [-.1, .4, 5.4, .80], [0, -.05, 6.6, .74], [0, .1, 7.7, .70], [0, .8, 8.5, .74], [0, 1.7, 8.6, .55], [0, 2.4, 8.35, .22]]) { pts.push(F.P(u, v, h)); rad.push(r); }
    K.tube(B, pts, rad, 12, P, SILVER); for (let i = 6; i < pts.length - 4; i += 2) { const p = pts[i], q = pts[i + 1], d = hypot(q[0] - p[0], q[2] - p[2]) || 1; K.T.blade(B, [p[0], p[1] + rad[i] * .9, p[2]], [(q[0] - p[0]) / d, 0, (q[2] - p[2]) / d], [[-.35, 0], [.35, 0], [.25, .28], [-.25, .62]], .08, P, hex(0x8f979c)); }
    K.blade(B, F, 0, .75, 9.0, 0, 1, [[-.8, -.3], [.6, -.1], [.3, .5], [.0, 1.4], [-.35, 2.6], [-.7, 1.5], [-1.0, .6]], .16, P, hex(0xa9b0b5)); for (const s of [1, -1]) { K.turnup(B, F, s * .42, 1.35, 8.72, ORB(.13), 8, P, hex(0x9c2f2a)); K.blade(B, F, s * .5, .5, 8.6, 0, 1, [[-.6, -.2], [.2, -.1], [0, .5], [-.5, 1.2]], .08, P, hex(0x9aa2a8)); }
    const w = []; for (let i = 0; i <= 12; i++) w.push(F.P(0, 2.5 + i * .85, 8.35 + i * .10 - i * i * .066)); K.tube(B, w, w.map((_, i) => .10 + i * .03), 7, P, hex(0xdfeef2));
  };
  /** ป้อมปืนใหญ่: กำแพงขาวมีใบเสมา เรือนมุมหลังคาปั้นหยา ปืนใหญ่ดำหันออกทะเลสาบ */
  const fort = B => {
    const F = K.at(...FORT, 60, Z(...FORT)), w = 13, c = WHITE, seg = (u0, u1, v) => { F.box(B, (u0 + u1) / 2, v, 0, u1 - u0, 1.35, .7, P, c, 2, 31); for (let u = u0 + .45; u < u1 - .3; u += 1.25) F.box(B, u, v, 1.35, .72, .62, .7, P, c, 2, 31); };
    seg(-w + 1.6, w - 1.6, 5); for (const s of [1, -1]) { F.box(B, s * w, 0, 0, .7, 1.35, 7.4, P, c, 2, 31); for (let v = -3.2; v < 3.6; v += 1.25) F.box(B, s * w, v, 1.35, .7, .62, .72, P, c, 2, 31); F.box(B, s * w, 5, 0, 3.4, 3.1, 3.4, P, c, 2, 31); F.box(B, s * w, 5, 3.1, 3.7, .18, 3.7, P, c, 2, 63); for (const [u, v, a, b] of [[0, 1.71, .7, .04], [0, -1.71, .7, .04], [1.71, 0, .04, .7], [-1.71, 0, .04, .7]]) F.box(B, s * w + u, 5 + v, 1.3, a, 1.0, b, P, hex(0x2c3136), 2, 31); { const o = F.P(s * w, 5, 3.28); K.S.lathe(B, o[0], o[1], o[2], [[2.75, 0], [0, 1.9]], 4, L('r_china'), hex(0xb0654a), (105 - 60) * PI / 180, 2, false); } }
    F.box(B, 0, 0, 0, w * 2, .06, 9.6, L('f_brick'), hex(0xc4a98c), 1.6, 16);
    for (const u of [-7.2, -2.4, 2.4, 7.2]) { F.box(B, u, 2.4, .05, 1.5, .5, 2.6, P, hex(0xcfc8ba), 2, 31); const k = hex(0x1f2327); for (const s of [1, -1]) { F.box(B, u + s * .42, 2.2, .55, .16, .55, 1.8, P, k); for (const v of [1.7, 2.9]) { const a = F.P(u + s * .55, v, .72), b = F.P(u + s * .68, v, .72); K.tube(B, [a, b], [.24, .24], 10, P, k); } } const t = v => F.P(u, v, 1.15 + (v - 1.2) * .10); K.tube(B, [t(.75), t(.85), t(1.0), t(1.05), t(2.2), t(2.25), t(3.9), t(3.95), t(4.15)], [.05, .10, .14, .31, .27, .29, .19, .24, .22], 14, P, k); }
    for (const s of [1, -1]) K.flag(B, F, s * 10.4, -3.4, 0, 7); };
  const lop = B => {
    const [x, y] = LOP, z = Z(x, y), F = K.at(x, y, 100, z), mb = hex(0xe9dfd0), low = Math.min(...[-1, 1].flatMap(a => [-1, 1].map(b => Z(...F.o(a * 4.2, b * 3.6))))) - z - .3; if (low < -.6) F.box(B, 0, 0, low, 8.4, -.6 - low, 7.2, L('f_conc'), hex(0xb9b0a0), 2, 15); for (let i = 0; i < 4; i++) F.box(B, 0, 0, i * .16 - .6, 8.4 - i * 1.1, .76, 7.2 - i * 1.1, L('f_conc'), hex(0xcfc6b6), 2, 31); F.box(B, 0, -.4, .6, 2.6, .3, 2.4, P, mb); F.box(B, 0, -.4, .9, 2.0, 1.9, 1.8, P, mb); F.box(B, 0, -.4, 2.8, 2.3, .2, 2.1, P, mb); F.box(B, 0, .53, 1.4, 1.3, .8, .06, P, hex(0x2a2c30)); K.place(B, 'prince', ...F.o(0, -.4), z + 3.0, 100, 1.3); for (const s of [1, -1]) K.bloom(B, F, s * 3.1, 2.4, 0, .6, .8, 0xe0a23a);
  };
  /** ร่ม เสื่อ และเก้าอี้ผ้าใบบนหาด: วางเป็นแถวตามแนวหาด */
  const shade = [], COL = [0xc23b33, 0x2f6fae, 0xe0b13c, 0x3b8f63, 0xd06a9a, 0xe8e2d4];
  for (let i = 0; i < 46; i++) { const t = i / 46, x = 60 + t * 400, y0 = 700 - (x > 320 ? (x - 320) * .55 : 0); let y = y0 + 120; while (y > y0 - 60 && Z(x, y) < -.75) y -= 1.5; const j = (i * 7919) % 97 / 97; if (y < y0 - 58 || hypot(x - MAID[0], y - MAID[1]) < 16 || j > .72) continue; shade.push([x + j * 3, y - 3 - j * 7, i]); }
  const umb = rows => B => { for (const [x, y, i] of rows) { const z = Z(x, y), g = K.at(x, y, i * 47, z), c = COL[i % 6], n = 8; K.turnup(B, g, 0, 0, 0, [[.03, 0], [.03, 2.2]], 5, P, WHITE); for (let k = 0; k < n; k++) { const a = k / n * 2 * PI, b = (k + 1) / n * 2 * PI, R = 1.35, q = [g.P(cos(a) * R, sin(a) * R, 1.85), g.P(cos(b) * R, sin(b) * R, 1.85), g.P(0, 0, 2.35)], col = hex(k % 2 ? c : 0xf3efe6); const nx = cos((a + b) / 2), ny = sin((a + b) / 2); void nx; void ny; B.quad(q[1], q[0], q[2], q[2], [0, 0, .3, .3], P, col, 0, [0, 1, 0]); B.quad(q[0], q[1], q[2], q[2], [0, 0, .3, .3], P, col, 0, [0, -1, 0]); }
    g.box(B, 0, .9, .01, 2.6, .03, 1.7, P, hex([0x9a4a3a, 0x3e6b7f, 0x8a7a3c][i % 3]), 2, 31); for (const s of [1, -1]) { const u = s * .75; for (const [v0, z0, v1, z1] of [[.35, .34, 1.15, .30], [.35, .34, -.05, .95]]) { const a = g.P(u - .27, v0, z0), b = g.P(u + .27, v0, z0), d = g.P(u + .27, v1, z1), e = g.P(u - .27, v1, z1); B.quad(a, b, d, e, [0, 0, .3, .3], P, hex(c)); B.quad(b, a, e, d, [0, 0, .3, .3], P, hex(c)); } for (const v of [.3, 1.1]) for (const w of [-.27, .27]) g.box(B, u + w, v, 0, .04, .33, .04, P, WHITE); } } };
  const lots = []; for (let i = 0; i < shade.length; i += 6) { const r = shade.slice(i, i + 6); lots.push({ x: r[0][0], y: r[0][1], mid: umb(r) }); }
  const T = (F, v, z, w, h, t, o = {}) => ({ F, v, z, w, h, bg: '#22303a', fg: '#f4efe2', edge: '#cdbf95', ...o, t });
  const MF = K.at(307.5, 758.6, 262, Z(307.5, 758.6)), CF = K.at(CATS[0] - 5.4, CATS[1] - 5.2, 270, 0), LF = K.at(...LOP, 100, Z(...LOP)), post = (F, w) => B => { for (const s of [1, -1]) F.box(B, s * w / 2, -.05, -.2, .1, 1.35, .1, P, hex(0x5b4a3a)); F.box(B, 0, -.02, .61, 1.94, .79, .06, P, hex(0x5b4a3a)); };
  const SM = [['หาดสมิหลา', .52, .32, , 800], ['SAMILA BEACH', .28, .78, '#c8453a', 700]];
  return [{ x: MAID[0], y: MAID[1], big: maid, mid: B => { post(MF, 1.7)(B); tufts(B); }, plates: [T(MF, .02, 1.0, 1.9, .75, [['นางเงือกทอง', .38, .3, , 700], ['The Golden Mermaid', .2, .62], ['พ.ศ. ๒๕๐๙', .15, .85]])] },
    { x: CATS[0], y: CATS[1], big: cats, mid: post(CF, 1.7), plates: [T(CF, .02, 1.0, 1.9, .7, [['แมวกับหนู', .4, .34, , 700], ['ตำนานเกาะหนู เกาะแมว', .22, .74]])] },
    { x: SIGN[0], y: SIGN[1], big: samila, plates: [{ F: SF, v: 1.56, z: 1.0, w: 6.6, h: 1.05, bg: '#f4f1ea', fg: '#1f5fa8', t: SM }, { F: K.sub(SF, 0, .84, 2), v: 0, z: 1.0, w: 6.2, h: 1.05, bg: '#f4f1ea', fg: '#1f5fa8', t: SM }] },
    { x: WAKE[0], y: WAKE[1], big: naga }, { x: COIL[0], y: COIL[1], big: coil }, { x: -1270, y: HEAD[1], big: spout }, { x: FORT[0], y: FORT[1], big: fort }, { x: LOP[0], y: LOP[1], big: lop, plates: [T(LF, .57, 1.8, 1.25, .75, [['กรมหลวงลพบุรีราเมศวร์', .26, .35, , 700], ['สมุหเทศาภิบาลมณฑลนครศรีธรรมราช', .15, .7]])] }, ...lots];
}
const ring = (x, y, r, h, n = 10) => line(at(x, y, 90), Array.from({ length: n }, (_, i) => [cos(i / n * 2 * PI) * r, sin(i / n * 2 * PI) * r]), h, .1, true), ff = FORTF;
// โขดหินส่วนที่สูงเกิน 78 ซม. เดินผ่านไม่ได้ ส่วนเตี้ยเดินขึ้นได้ (ระดับอ่านจากรูปปั้นใน sculpt.bin)
const CRAG = [[-2.38, 2.24], [-2.9, 1.68], [-3.01, 1.18], [-2.12, .68], [-2.29, .18], [-1.59, -1.07], [-1.62, -1.26], [-2.13, -1.32], [-1.62, -1.58], [-.96, -1.32], [-.76, -1.57], [-.86, -2.32], [-.12, -2.85], [.62, -2.95], [1.08, -2.57], [1.21, -1.82], [1.01, -1.32], [.65, -1.07], [.83, .43], [.12, 1.26], [-1.38, 1.3], [-1.52, 1.68]];
function stone0(x, y) { const m = sculpt.art?.models.crag; if (!m) return null; const [x0, y0, st, nx, ny] = m.at, h = sculpt.art.a['crag.h'], a = (x - MAID[0] - x0) / st - .5, b = (y - MAID[1] - y0) / st - .5, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i + 1 >= nx || j + 1 >= ny) return null; const u = a - i, v = b - j, k = j * nx + i, z = ((h[k] * (1 - u) + h[k + 1] * u) * (1 - v) + (h[k + nx] * (1 - u) + h[k + nx + 1] * u) * v) / 100; return z < -.55 ? null : BASE + z; }
export const decks = [{ x0: MAID[0] - 8, y0: MAID[1] - 7.2, x1: MAID[0] + 5.2, y1: MAID[1] + 5.4, at: stone0 }];
export const solid = [...line(at(...MAID, 90), CRAG.map(([x, y]) => [-x, y]), 2.6, .1, true), ...ring(CATS[0] - 1.9, CATS[1] + .6, 1.7, 2, 8), ...ring(CATS[0] + 2, CATS[1] - .5, 1.5, 2, 8), ...line(SF, [[4.6, .6], [0, 1.35], [-4.6, .6]], 1.8, .25), ...ring(...WAKE, 4.5, .9), ...ring(...COIL, 3.6, 4), ...line(ff, [[-13, -3.7], [-13, 5], [13, 5], [13, -3.7]], 2, .4), ...[-13, 13].flatMap(u => slab(ff, u - 1.7, 3.3, u + 1.7, 6.7, 4)), ...[-7.2, -2.4, 2.4, 7.2].flatMap(u => slab(ff, u - .6, 1.1, u + .6, 4.0, 1.2)), ...slab(at(...LOP, 100), -1.4, -1.7, 1.4, .9, 4)];
const spots = [[...MAID, 9], [...CATS, 8], [...SIGN, 8], [...WAKE, 7], [...COIL, 8], [...FORT, 16], [...LOP, 7]], free = (x, y) => spots.some(s => hypot(x - s[0], y - s[1]) < s[2]);
export const keep = { prop: (x, y) => !free(x, y), tree: (x, y) => !free(x, y) };
void ROCK; void sea;
