// ทางเดินขึ้นเขาตังกวน: บันไดเป็นขั้นจริงวางบนพื้นยกระดับ ชานพักทุกหัวเลี้ยว ลานพักสี่แห่ง สระน้ำข้างทาง ศาลาพัก และราวบันไดกันตก
// แนวทาง ความยาว และความสูงมาจากแผนที่ ลานพัก สระ และลวดลายปั้นตามคำบรรยายของคนที่เดินขึ้นจริง ไม่ได้วัดจากของจริง
import { hex } from '../../../game/js/buf.js';
import { land } from '../land.js';
import { STEPS, REST } from './keys.js';
import { at, WHITE, ORB } from './kit.js';

const { hypot, max, min, round, ceil, floor, PI, sin, cos, tan, acos, atan2, abs } = Math, HW = 2.1, clamp = (v, a, b) => max(a, min(b, v));
const pairs = p => Array.from({ length: p.length / 2 }, (_, i) => [p[i * 2], p[i * 2 + 1]]);
/** แนวบันไดเรียงจากล่างขึ้นบน: 0 = ช่วงท้าย (ศาลาพระวิหารแดง -> ลานพระเจดีย์) 1 = ช่วงยาว (ถนนราชดำเนินใน -> ศาลา -> ประภาคาร) */
const PTS = [pairs(STEPS[0].p).reverse(), pairs(STEPS[2].p)];
const SEG = PTS.map((p, r) => { let s = 0; const L = p.slice(1).map((b, i) => { const a = p[i], d = hypot(b[0] - a[0], b[1] - a[1]), o = { r, i, x: a[0], y: a[1], ux: (b[0] - a[0]) / d, uy: (b[1] - a[1]) / d, L: d, s, e0: 0, e1: 0 }; s += d; return o; }); for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i]; a.e1 = b.e0 = min(3.2, HW * tan(acos(clamp(a.ux * b.ux + a.uy * b.uy, -1, 1)) / 2)); } return L; });
const LEN = SEG.map(L => L.at(-1).s + L.at(-1).L), ALL = SEG.flat();
/** จุดบนช่วง g: t ตามทาง v เยื้องข้าง (ขวาของคนเดินขึ้น = +) */
const P2 = (g, t, v) => [g.x + g.ux * t + g.uy * v, g.y + g.uy * t - g.ux * v], loc = (g, x, y) => [(x - g.x) * g.ux + (y - g.y) * g.uy, (x - g.x) * g.uy - (y - g.y) * g.ux];
const segAt = (r, s) => { const L = SEG[r]; let k = 0; while (k < L.length - 1 && L[k + 1].s <= s) k++; return L[k]; };
const inSeg = (g, x, y, m = 0) => { const [t, v] = loc(g, x, y); return t >= -g.e0 - m && t <= g.L + g.e1 + m && abs(v) <= HW + m; };
/** ลานพัก: กรอบที่จุดบนทาง u ตามทาง v ขวามือ (ตัวสุดท้ายเป็นแค่จุดต่อบันไดหน้าศาลา ไม่มีกำแพง) */
export const YARD = REST.map((q, i) => ({ ...q, i, bare: i === 4, ux: cos(q.deg * PI / 180), uy: sin(q.deg * PI / 180), L: 0, e0: 0, e1: 0 }));
const inYard = (q, x, y, m = 0) => { const [u, v] = loc(q, x, y); return u >= q.u[0] - m && u <= q.u[1] + m && v >= q.v[0] - m && v <= q.v[1] + m; };
/** ช่วงที่ไม่ต้องมีราวและพื้นทาง: ลานศาลาพระวิหารแดง (ทางอิฐอยู่ใน red.js) */
const OPEN = [[1, 298.4, 341.5]];

// ---------------------------------------------------------------- ขอบทาง: ราวบันไดและกำแพงรอบลาน (รวมพื้นที่ที่ซ้อนกันให้เป็นผืนเดียว)
const RUNS = [];
{
  const N = .15, D = .25, other = (x, y, me) => ALL.some(g => g !== me && inSeg(g, x, y, -.02)) || YARD.some(q => q !== me && inYard(q, x, y, -.02));
  const scan = (me, n, f, tag) => { let run = null; for (let i = 0; i <= n; i++) { const [x, y, ox, oy, s] = f(i / n), ok = !other(ox, oy, me) && !(me.L && OPEN.some(o => o[0] === me.r && s > o[1] && s < o[2])); if (ok) { (run ||= []).push([x, y, s]); } if ((!ok || i === n) && run) { if (run.length > 3) RUNS.push({ ...tag, me, a: run[0], b: run.at(-1), out: [ox0(f, 1), ox0(f, 0)] }); run = null; } } }, ox0 = (f, k) => { const q = f(.5); return k ? q[2] - q[0] : q[3] - q[1]; };
  for (const g of ALL) for (const v of [1, -1]) { const T = g.L + g.e0 + g.e1; scan(g, ceil(T / D), k => { const t = -g.e0 + k * T; return [...P2(g, t, v * HW), ...P2(g, t, v * (HW + N)), g.s + clamp(t, 0, g.L)]; }, { k: 'way', side: v }); }
  for (const q of YARD) if (!q.bare) for (const [a, b, nu, nv] of [[[0, 0], [1, 0], 0, -1], [[1, 0], [1, 1], 1, 0], [[1, 1], [0, 1], 0, 1], [[0, 1], [0, 0], -1, 0]]) { const A = [q.u[a[0]], q.v[a[1]]], B = [q.u[b[0]], q.v[b[1]]], T = hypot(B[0] - A[0], B[1] - A[1]); scan(q, ceil(T / D), k => { const u = A[0] + (B[0] - A[0]) * k, v = A[1] + (B[1] - A[1]) * k; return [...P2(q, u, v), ...P2(q, u + nu * N, v + nv * N), 0]; }, { k: 'yard' }); }
}

// ปลายราวที่มาชนกัน ใช้เสาหัวกลมต้นเดียว (กำแพงรอบลานมาก่อนราวบันได)
{ const E = []; for (const k of ['yard', 'way']) for (const r of RUNS) if (r.k === k) r.ends = [r.a, r.b].map(e => { const dup = E.some(q => hypot(q[0] - e[0], q[1] - e[1]) < .62); if (!dup) E.push(e); return !dup; }); }

// ---------------------------------------------------------------- ระดับของบันได: ชานพักแบน ช่วงบันไดลาดเสมอ ไม่ให้ดินโผล่ทะลุ
const PROF = [];
function prof(r) {
  if (PROF[r]) return PROF[r]; const S = LEN[r], T = s => { const g = segAt(r, s); let h = -99; for (const v of [-HW, -1, 0, 1, HW]) h = max(h, land.at(...P2(g, clamp(s, 0, S) - g.s, v))); return h + .05; };
  const Z = [{ a: 0, b: .8, y: -1 }, { a: S - .8, b: S, y: -1 }]; for (const g of SEG[r]) if (g.i) Z.push({ a: g.s - g.e0 - .3, b: g.s + g.e0 + .3, y: -1 });
  for (const q of YARD) { let a = 1e9, b = -1; for (let s = 0; s <= S; s += .1) { const g = segAt(r, s); if ([-HW, 0, HW].some(v => inYard(q, ...P2(g, s - g.s, v)))) { a = min(a, s); b = max(b, s); } } if (b > a) Z.push({ a, b, y: q.i }); }
  Z.sort((p, q) => p.a - q.a); const M = []; for (const z of Z) { const o = M.at(-1); if (o && z.a < o.b + .9) { o.b = max(o.b, z.b); if (z.y >= 0) o.y = z.y; } else M.push({ ...z }); }
  for (const z of M) { z.a = max(0, z.a); z.b = min(S, z.b); if (z.y >= 0) z.h = land.at(YARD[z.y].x, YARD[z.y].y) + .06; else { z.h = -99; for (let s = z.a; s <= z.b; s += .3) z.h = max(z.h, T(s)); } } M[0].h = T(0); M.at(-1).h = min(M.at(-1).h, T(S) + .04); for (let i = 1; i < M.length; i++) if (M[i].y < 0) M[i].h = max(M[i].h, M[i - 1].h);
  const K = [], fit = (a, za, b, zb, d) => { let w = 0, k = 0, u = 0, j = 0; for (let s = a + .5; s < b - .4; s += .5) { const l = za + (zb - za) * (s - a) / (b - a), e = T(s) - l; if (e > w) { w = e; k = s; } if (-e > u && s > a + 3 && s < b - 3) { u = -e; j = s; } } if (d && w > .06) { const z = clamp(T(k) + .02, za, zb); fit(a, za, k, z, d - 1); fit(k, z, b, zb, d - 1); } else if (d && u > .5) { const z = clamp(T(j) + .12, za, zb); fit(a, za, j, z, d - 1); fit(j, z, b, zb, d - 1); } else K.push({ a, b, za, zb }); };
  M.forEach((z, i) => { K.push({ a: z.a, b: z.b, za: z.h, zb: z.h, y: z.y, flat: 1 }); const n = M[i + 1]; if (n) fit(z.b, z.h, n.a, n.h, 7); });
  const o = PROF[r] = { K, at: s => { let i = 0, j = K.length - 1; while (i < j) { const m = i + j + 1 >> 1; if (K[m].a <= s) i = m; else j = m - 1; } const q = K[i]; return q.b - q.a < 1e-6 ? q.zb : q.za + (q.zb - q.za) * clamp((s - q.a) / (q.b - q.a), 0, 1); } }; return o;
}
const yardZ = q => (q.z ??= land.at(q.x, q.y) + .06);
/** ระดับพื้นเดินที่จุดบนทาง r ระยะ s */
export const climbZ = (r, s) => prof(r).at(clamp(s, 0, LEN[r]));
const boxOf = P => { const X = P.map(p => p[0]), Y = P.map(p => p[1]); return { x0: min(...X), x1: max(...X), y0: min(...Y), y1: max(...Y) }; };
export const decks = [...ALL.map(g => ({ ...boxOf([-1, 1].flatMap(v => [P2(g, -g.e0, v * HW), P2(g, g.L + g.e1, v * HW)])), at: (x, y) => { const [t, v] = loc(g, x, y); return t < -g.e0 || t > g.L + g.e1 || abs(v) > HW ? null : prof(g.r).at(g.s + clamp(t, 0, g.L)); } })),
  ...YARD.map(q => ({ ...boxOf([0, 1].flatMap(i => [P2(q, q.u[i], q.v[0]), P2(q, q.u[i], q.v[1])])), at: (x, y) => inYard(q, x, y) ? yardZ(q) : null }))];

// ---------------------------------------------------------------- ของบนลานพัก (พิกัด u ตามทาง v ขวามือ ของแต่ละลาน)
const POOL = [{ q: 0, u: [-6.6, 4.2], v: [4.5, 6.9], w: .55 }, { q: 1, u: [-5.4, 5.4], v: [4.4, 6.5], w: .35 }, { q: 1, u: [-5.4, 5.4], v: [-6.5, -4.4], w: .18 }, { q: 2, u: [-3.6, 2.8], v: [-6.3, -4.2], w: .45 }];
const HUT = [{ q: 0, u: 3.9, v: 1.2, w: 3.2, d: 2.6, turn: 1 }, { q: 2, u: -6.4, v: 4.6, w: 3.4, d: 2.6, turn: 0 }];
const BENCH = [[1, -5.6, 3.4, 0], [1, 5.6, -3.4, 0], [2, 1.6, 5.4, 1], [3, -3.0, 5.2, 1], [3, 3.0, 5.2, 1], [3, 0, -5.2, 1]], BIN = [[0, -7.3, -3.2], [1, 5.9, 3.2], [2, 3.2, 3.3], [3, -5.3, -3.0]];
/** กรอบของชุดเครื่องมือปั้นที่จุด (u, v) ของลาน q หันหน้าไปทาง +v (turn = 0) หรือถอยกลับลงทาง (turn = 1) */
const spot = (q, u, v, turn = 0, z = yardZ(q)) => at(...P2(q, u, v), q.deg + (turn === 0 ? -90 : turn === 1 ? 180 : turn === 2 ? 90 : 0), z);
const box2 = (q, u0, u1, v0, v1, h, r = .06) => { const c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => P2(q, u, v)); return c.map((a, i) => [...a, ...c[(i + 1) % 4], r, h]); };
export const solid = [...RUNS.map(r => [r.a[0], r.a[1], r.b[0], r.b[1], .10, 1.3]), ...POOL.flatMap(p => box2(YARD[p.q], p.u[0], p.u[1], p.v[0], p.v[1], .5)),
  ...HUT.flatMap(h => { const [a, b] = h.turn ? [h.d / 2, h.w / 2] : [h.w / 2, h.d / 2]; return [-1, 1].flatMap(i => [-1, 1].map(j => { const p = P2(YARD[h.q], h.u + i * (a - .16), h.v + j * (b - .16)); return [...p, ...p, .14, 2.4]; })); }), ...BENCH.map(([q, u, v, t]) => { const a = P2(YARD[q], u - (t ? .75 : 0), v - (t ? 0 : .75)), b = P2(YARD[q], u + (t ? .75 : 0), v + (t ? 0 : .75)); return [...a, ...b, .22, .5]; }), ...BIN.map(([q, u, v]) => { const p = P2(YARD[q], u, v); return [...p, ...p, .24, .9]; })];

/** ต้นไม้และรั้วที่ระบบวางเอง ไม่ให้ทับทาง */
export const keep = { tree: (x, y) => !(ALL.some(g => inSeg(g, x, y, 1.0)) || YARD.some(q => inYard(q, x, y, 1.4))), prop: (x, y) => !(ALL.some(g => inSeg(g, x, y, .5)) || YARD.some(q => inYard(q, x, y, .5))) };

// ---------------------------------------------------------------- ปั้น
const PLASTER = hex(0xe9e3d3), OLD = hex(0xcdc6b2), CAP = hex(0xdfd8c6), SKIRT = hex(0xb1a78f), STEPC = hex(0xb9a58a), NOSE = hex(0x8c6f55), WATER = hex(0x4d6a55), LEAF = [0x8a5a2b, 0xa9742f, 0x6e4a26, 0xb58a3c, 0x7a6a33];
/** รูปแบบของแต่ละช่วง: naga = ราวพญานาค  old = บันไดอิฐเก่าขึ้นตะไคร่ริมสระ  plain = ราวปูนขาวเสาหัวกลม */
const styleOf = (r, s) => r === 0 ? 'naga' : s < 79 ? 'naga' : s < 300 ? 'old' : 'plain';
export function climb(K) {
  const L = K.L, P = K.P, stepL = L('k_step'), cem = L('k_cem'), stone = L('f_stone'), pave = L('k_pave'), V = (x, y, z) => [x, z, -y], out = [], nrm = (a, b) => { const d = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
  const flat = (B, q, u0, u1, v0, v1, z, l, c, k = 1) => { const p = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => V(...P2(q, u, v), z)); K.face(B, ...p, [0, 0, (u1 - u0) / k, (v1 - v0) / k], l, c, [0, 1, 0]); };
  /** ขอบตั้งรอบพื้นราบ ไม่ให้มองลอดใต้พื้นตรงมุมเลี้ยว */
  const edge = (B, q, u0, u1, v0, v1, z, h = .42) => { const p = [[u0, v0, 0, -1], [u1, v0, 1, 0], [u1, v1, 0, 1], [u0, v1, -1, 0]]; p.forEach(([u, v, a, b], i) => { const [s, t] = p[(i + 1) % 4], A = P2(q, u, v), D = P2(q, s, t), O = P2(q, 0, 0), N = P2(q, a, b); K.face(B, V(...A, z - h), V(...D, z - h), V(...D, z), V(...A, z), [0, 0, hypot(s - u, t - v) / 2, h / 2], cem, hex(0x9b866c), [N[0] - O[0], 0, O[1] - N[1]]); }); };
  const floorOf = q => q.i === 3 ? [cem, hex(0xc9b698)] : q.bare ? [pave, hex(0xa9604b)] : [pave, hex(0xb98f78)];
  // ลูกขั้นและชานพักของแต่ละท่อน
  const treads = (B, r, piece, lo0 = -1, hi0 = 1e9) => {
    const { a, b, za, zb } = piece, st = styleOf(r, (a + b) / 2), old = st === 'old', q0 = piece.y >= 0 && YARD[piece.y], l = q0 ? floorOf(q0)[0] : old ? stepL : cem, c = q0 ? floorOf(q0)[1] : old ? WHITE : STEPC;
    for (const g of SEG[r]) {
      let t0 = max(a, g.s, lo0) - g.s, t1 = min(b, g.s + g.L, hi0) - g.s; if (t1 - t0 < .02) continue; const d = zb - za;
      if (piece.flat || abs(d) < .05) { if (piece.flat) { if (t0 < .05) t0 = -g.e0; if (g.L - t1 < .05) t1 = g.L + g.e1; } const z = (za + zb) / 2 - (g.i & 1 ? .012 : 0) - (q0 ? .02 : 0); flat(B, g, t0, t1, -HW, HW, z, l, c, q0 ? 1.2 : 1); edge(B, g, t0, t1, -HW, HW, z); continue; }
      const n = max(1, round(abs(d) / .168)), w = (b - a) / n, h = d / n;
      for (let j = 0; j < n; j++) { const s = a + j * w - g.s, z = za + (j + .5) * h; if (s + w < t0 - .001 || s > t1 + .001) continue; const x0 = max(s, t0), x1 = min(s + w, t1); flat(B, g, x0, x1, -HW, HW, z, l, c); if (x0 < 5.5 || x1 > g.L - 5.5) for (const m of [1, -1]) { const G = P2(g, x0, m * HW), H = P2(g, x1, m * HW), zl = min(land.at(...G), land.at(...H), z) - .4; K.face(B, V(...G, zl), V(...H, zl), V(...H, z), V(...G, z), [0, 0, (x1 - x0) / 2, (z - zl) / 2], cem, SKIRT, [-g.uy * m, 0, -g.ux * m]); } const e = d > 0 ? s : s + w, lo = z - abs(h) * (j === 0 || j === n - 1 ? 1 : 1) - .02; if (e < t0 - .01 || e > t1 + .01) continue; const A = P2(g, e, -HW), D = P2(g, e, HW), k = d > 0 ? -1 : 1; K.face(B, V(...A, lo), V(...D, lo), V(...D, z), V(...A, z), [0, 0, HW * 2, .17], l, old ? hex(0xd0d0d0) : hex(0x9b866c), [g.ux * k, 0, -g.uy * k]); if (!old) { const A2 = P2(g, e - k * .05, -HW), D2 = P2(g, e - k * .05, HW); K.face(B, V(...A, z + .004), V(...D, z + .004), V(...D2, z + .004), V(...A2, z + .004), [0, 0, 1, .1], P, NOSE, [0, 1, 0]); } }
      const eT = (d > 0 ? b : a) - g.s, zT = max(za, zb); if (eT > t0 - .01 && eT < t1 + .01) { const A = P2(g, eT, -HW), D = P2(g, eT, HW), k = d > 0 ? -1 : 1; K.face(B, V(...A, zT - abs(h) * .5 - .03), V(...D, zT - abs(h) * .5 - .03), V(...D, zT - .004), V(...A, zT - .004), [0, 0, HW * 2, .1], l, old ? hex(0xd0d0d0) : hex(0x9b866c), [g.ux * k, 0, -g.uy * k]); }   // ลูกตั้งสุดท้ายก่อนถึงชาน
    }
  };
  // ราวหรือกำแพงหนึ่งแนว: หน้าในถึงพื้นทาง หน้านอกเป็นกำแพงกันดินลงถึงดิน
  const wall = (B, run, hgt, th, c, topC, l) => {
    const [ax, ay, as] = run.a, [bx, by, bs] = run.b, len = hypot(bx - ax, by - ay), [dx, dy] = nrm(run.a, run.b), [ox, oy] = nrm([0, 0], run.out), n = max(1, ceil(len / 1.1)), Q = []; const Zs = s => run.k === 'yard' ? yardZ(run.me) : prof(run.me.r).at(s);
    for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, y = ay + (by - ay) * t, s = as + (bs - as) * t; Q.push([x, y, Zs(s), min(land.at(x + ox * (th + .1), y + oy * (th + .1)), Zs(s)) - .35]); }
    for (let i = 0; i < n; i++) {
      const p = Q[i], q = Q[i + 1], o = (r, d, z) => V(r[0] + ox * d, r[1] + oy * d, z), t0 = i * len / n, t1 = (i + 1) * len / n, N = [ox, 0, -oy], M = [-ox, 0, oy], in0 = -.01, on = th;
      K.face(B, o(p, in0, p[2] - .34), o(q, in0, q[2] - .34), o(q, in0, q[2] + hgt), o(p, in0, p[2] + hgt), [t0 / 2, 0, t1 / 2, hgt / 2], l, c, M);
      const lo = max(p[2] - p[3], q[2] - q[3]); K.face(B, o(p, on, p[2] - .06), o(q, on, q[2] - .06), o(q, on, q[2] + hgt), o(p, on, p[2] + hgt), [t0 / 2, 0, t1 / 2, hgt / 2], l, c, N); K.face(B, o(p, on + .05, p[3]), o(q, on + .05, q[3]), o(q, on + .05, q[2] - .06), o(p, on + .05, p[2] - .06), [t0 / 2, 0, t1 / 2, lo / 2], l, SKIRT, N); K.face(B, o(p, on, p[2] - .06), o(q, on, q[2] - .06), o(q, on + .05, q[2] - .06), o(p, on + .05, p[2] - .06), [0, 0, 1, .1], P, SKIRT, [0, 1, 0]);
      const c0 = -.05, c1 = th + .04, h0 = hgt - .01, h1 = hgt + .07; K.face(B, o(p, c0, p[2] + h1), o(q, c0, q[2] + h1), o(q, c1, q[2] + h1), o(p, c1, p[2] + h1), [t0 / 2, 0, t1 / 2, .2], cem, topC, [0, 1, 0]); for (const [e, f] of [[c0, M], [c1, N]]) K.face(B, o(p, e, p[2] + h0), o(q, e, q[2] + h0), o(q, e, q[2] + h1), o(p, e, p[2] + h1), [t0 / 2, 0, t1 / 2, .05], cem, topC, f);
    }
    const mid = th / 2, post = (t, w, h, ball) => { const i = min(n - 1, floor(t * n)), f = t * n - i, z = Q[i][2] + (Q[i + 1][2] - Q[i][2]) * f, g = at(ax + (bx - ax) * t + ox * mid, ay + (by - ay) * t + oy * mid, atan2(oy, ox) * 180 / PI), lo = min(Q[i][3], Q[i + 1][3]); g.box(B, 0, 0, lo, w, z + h - lo, w, P, c, 2, 15); g.box(B, 0, 0, z + h, w + .07, .07, w + .07, P, topC, 2, 31); if (ball) K.turnup(B, g, 0, 0, z + h + .07, ORB(ball), 9, P, c); }; return { len, post, dx, dy, ox, oy, Q, n };
  };
  const rail = (B, run) => {
    if (run.k === 'yard') { const w = wall(B, run, .46, .34, PLASTER, CAP, cem); for (const t of [0, 1]) if (run.ends[t]) w.post(t, .42, .82, .17); return; }
    const st = styleOf(run.me.r, (run.a[2] + run.b[2]) / 2);
    if (st === 'old') { const w = wall(B, run, .52, .30, OLD, hex(0xb5b096), cem), k = max(1, round(w.len / 7)); for (let i = 0; i <= k; i++) if (i % k || run.ends[i / k]) w.post(i / k, .40, .74, 0); return; }
    if (st === 'plain') { const w = wall(B, run, .66, .20, PLASTER, CAP, P), k = max(1, round(w.len / 5)); for (let i = 0; i <= k; i++) if (i % k || run.ends[i / k]) w.post(i / k, .34, .92, .15); return; }
    const w = wall(B, run, .36, .30, PLASTER, CAP, P); for (const t of [0, 1]) w.post(t, .5, .5, 0); if (w.len > 3) body(B, run, w);
  };
  // ลำตัวพญานาคทอดบนกำแพงเตี้ย คอชูที่เชิงบันได ครีบหลังลู่ไปทางหาง หางม้วนขึ้นที่ปลายบน
  const GREEN = hex(0x4f9a68), BELLY = hex(0xe9cd8b), RIB = hex(0xc58f3a), FIN = hex(0xdba63a), scale = L('k_naga');
  const v3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], dif = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], uni = a => { const d = hypot(...a) || 1; return a.map(v => v / d); }, crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** เส้นโค้งผ่านทุกจุด [x, y, z, รัศมี] */
  const curve = (P, n) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n; o.push(b.map((_, j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } } o.push(P.at(-1)); return o; };
  /** ท่อเกล็ดตามจุด side = ทิศขวาคงที่ (ลำตัวอยู่ในระนาบตั้ง) */
  const snake = (B, Q, side, n, l, c, per = 2.6) => { let s = 0, pi = 0; const m = Q.length; for (let j = 0; j < m; j++) { const d = uni(dif(Q[min(m - 1, j + 1)], Q[max(0, j - 1)])), y = uni(crs(side, d)), r = Q[j][3], i0 = B.n; if (j) s += hypot(...dif(Q[j], Q[j - 1]).slice(0, 3)); B.need(n + 1, n * 6); for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI, a = cos(t), b = sin(t), N = [side[0] * a + y[0] * b, side[1] * a + y[1] * b, side[2] * a + y[2] * b]; B.v(Q[j][0] + N[0] * r, Q[j][1] + N[1] * r, Q[j][2] + N[2] * r, ...N, i / n, s / per, l, c); } if (j) for (let i = 0; i < n; i++) { B.tri(pi + i, i0 + i + 1, pi + i + 1); B.tri(pi + i, i0 + i, i0 + i + 1); } pi = i0; } };
  const FLAME = [[-.17, -.03], [.17, -.03], [.14, .06], [.17, .15], [.27, .27], [.08, .22], [-.05, .13]], body = (B, run, w) => {
    const Q = w.Q, up = Q.at(-1)[2] >= Q[0][2] ? Q : [...Q].reverse(), n = up.length, m = .15, H = .36 + .07 + .19, e = nrm(up[0], up.at(-1)), E = [e[0], 0, -e[1]], side = [-E[2], 0, E[0]], base = up.map(([x, y, z]) => V(x + w.ox * m, y + w.oy * m, z + H)), o = base[0], at3 = (f, z, r) => [o[0] - E[0] * f, o[1] + z, o[2] - E[2] * f, r];
    // คอ: จากปลายราวก้มลงแล้วชูขึ้นรับเศียร
    const neck = curve([[1.02, 1.62, .165], [.93, 1.34, .180], [.95, .96, .200], [1.06, .55, .225], [1.07, .15, .245], [.84, -.15, .25], [.42, -.17, .235], [0, 0, .218]].map(q => at3(q[0], q[1], q[2])), 5);
    const top = base.at(-1), tz = (f, z, r) => [top[0] + E[0] * f, top[1] + z, top[2] + E[2] * f, r], tail = curve([[...top, .19], tz(.34, .16, .17), tz(.62, .50, .145), tz(.62, .92, .115), tz(.36, 1.18, .085), tz(.18, 1.42, .060), tz(.30, 1.70, .030)], 4);
    snake(B, [...neck, ...base.slice(1, -1).map(p => [...p, .215]), ...tail], side, 10, scale, GREEN);
    // ท้องเป็นปล้องทองซ้อนกันจากคอลงมาถึงพื้น
    const J = 27, K5 = 6, plate = (a, b, ra, rb, c) => { const d = uni(dif(b, a).slice(0, 3)), f0 = crs(side, d), sg = f0[0] * -E[0] + f0[1] * -.3 + f0[2] * -E[2] > 0 ? 1 : -1, k = B.n; B.need(K5 * 2 + 2, K5 * 12); for (const [q, r] of [[a, ra], [b, rb]]) for (let i = 0; i <= K5; i++) { const t = (i / K5 - .5) * 2.05, N = [0, 1, 2].map(x => f0[x] * sg * cos(t) + side[x] * sin(t)); B.v(q[0] + N[0] * r, q[1] + N[1] * r, q[2] + N[2] * r, ...N, .5, .5, P, c); } for (let i = 0; i < K5; i++) for (const [x, y, z] of [[k + i, k + i + 1, k + K5 + 2 + i], [k + i, k + K5 + 2 + i, k + K5 + 1 + i]]) { B.tri(x, y, z); B.tri(x, z, y); } };
    for (let j = 1; j < J; j++) { const a = neck[j], b = neck[j + 1], m1 = a.map((v, i) => v + (b[i] - v) * .74); plate(a, m1, a[3] + .008, m1[3] + .026, BELLY); plate(m1, b, m1[3] + .026, b[3] + .034, RIB); }
    // ครีบหลัง: บนลำตัวทุกครึ่งเมตร และไล่ขึ้นหลังคอ
    for (let i = 0; i + 1 < n - 1; i++) for (let k = 0; k < 2; k++) { const t = (k + .5) / 2, p = v3(base[i], dif(base[i + 1], base[i]), t), s = (base[i + 1][1] - base[i][1]) / hypot(base[i + 1][0] - base[i][0], base[i + 1][2] - base[i][2]); K.T.blade(B, [p[0], p[1] + .20, p[2]], E, FLAME.map(([a, h]) => [a, h + a * s]), .05, P, FIN); }
    for (let j = 6; j < neck.length - 6; j += 4) { const q = neck[j], d = uni(dif(neck[j + 1], neck[j - 1]).slice(0, 3)), bk = crs(side, d), sg = bk[0] * E[0] + bk[1] * .3 + bk[2] * E[2] > 0 ? 1 : -1, g = bk.map(x => x * sg), dh = d[0] * E[0] + d[2] * E[2], gh = g[0] * E[0] + g[2] * E[2]; K.T.blade(B, [q[0] + g[0] * q[3] * .9, q[1] + g[1] * q[3] * .9, q[2] + g[2] * q[3] * .9], E, FLAME.map(([a, h]) => [a * .8 * dh + h * .8 * gh, a * .8 * d[1] + h * .8 * g[1]]), .045, P, FIN); }
    const tip = tail.at(-1); K.T.blade(B, [tip[0], tip[1] - .10, tip[2]], E, [[-.06, 0], [.06, -.02], [.17, .10], [.16, .24], [.05, .40], [.10, .60], [-.05, .44], [-.13, .24], [-.13, .10]], .05, P, FIN);
    K.place(B, 'naga', up[0][0] + w.ox * m, up[0][1] + w.oy * m, up[0][2] + H, atan2(-e[1], -e[0]) * 180 / PI, 1);
  };
  /** ใบไม้แห้งร่วง */
  const litter = (B, q, n, seed, sx, sy, z) => { let s = seed; const r = () => (s = s * 16807 % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { const [u, v] = [sx(r()), sy(r())], h = z(u, v); if (h === null) continue; const [x, y] = P2(q, u, v), a = r() * 6.28, l = .05 + r() * .06, c = cos(a) * l, d = sin(a) * l, k = l * .45; K.face(B, V(x - c, y - d, h + .012), V(x + d * .45, y - c * .45, h + .016), V(x + c, y + d, h + .012), V(x - d * .45, y + c * .45, h + .03), [0, 0, .1, .1], P, hex(LEAF[floor(r() * 5)]), [0, 1, 0]); void k; } };

  // ลานพัก
  const yard = q => B => {
    const z = yardZ(q); flat(B, q, q.u[0], q.u[1], q.v[0], q.v[1], z, ...floorOf(q), 1.2); edge(B, q, q.u[0], q.u[1], q.v[0], q.v[1], z); if (q.bare) return;
    const rim = .26; flat(B, q, q.u[0], q.u[1], q.v[0], q.v[0] + .5, z + .006, cem, hex(0xb8ab93)); flat(B, q, q.u[0], q.u[1], q.v[1] - .5, q.v[1], z + .006, cem, hex(0xb8ab93));
    for (const p of POOL) if (YARD[p.q] === q) {                    // สระปูนขอบเตี้ย น้ำขังไม่เต็ม ตะไคร่จับ มีใบบัว
      const [u0, u1] = p.u, [v0, v1] = p.v, C = spot(q, (u0 + u1) / 2, (v0 + v1) / 2, 0, z), W = u1 - u0, D = v1 - v0, H = .46, side = (a, b, w, d) => C.box(B, a, b, 0, w, H, d, cem, OLD, 2, 15); side(0, D / 2 - rim / 2, W, rim); side(0, -D / 2 + rim / 2, W, rim); side(W / 2 - rim / 2, 0, rim, D - rim * 2); side(-W / 2 + rim / 2, 0, rim, D - rim * 2);
      for (const [a, b, w, d] of [[0, D / 2 - rim / 2, W + .06, rim + .06], [0, -D / 2 + rim / 2, W + .06, rim + .06], [W / 2 - rim / 2, 0, rim + .06, D - rim * 2], [-W / 2 + rim / 2, 0, rim + .06, D - rim * 2]]) C.box(B, a, b, H, w, .06, d, cem, hex(0xbdb79d), 2, 31);
      const w = H * p.w, i = rim; { const c = [[u0 + i, v0 + i], [u1 - i, v0 + i], [u1 - i, v1 - i], [u0 + i, v1 - i]].map(([a, b]) => V(...P2(q, a, b), z + w)); K.face(B, ...c, [.40, .34, .60, .66], L('u_glass'), WATER, [0, 1, 0]); } let s = q.i * 91 + 7 + round(v0 * 3); const r = () => (s = s * 16807 % 2147483647) / 2147483647;
      for (let k = 0; k < 16; k++) { const a = u0 + i + .25 + r() * (W - i * 2 - .5), b = v0 + i + .22 + r() * (D - i * 2 - .44), R = .11 + r() * .12, [x, y] = P2(q, a, b), g = at(x, y, r() * 360, z + w); K.turnup(B, g, 0, 0, .008, [[R, 0], [R * .5, .012], [0, .004]], 9, P, hex([0x5d8a3c, 0x6f9a48, 0x4c7734][k % 3])); if (k % 5 === 0) K.turnup(B, g, .1, .1, .02, [[0, 0], [.05, .06], [.07, .13], [0, .10]], 7, P, hex(0xe59ab4)); }
    }
    for (const h of HUT) if (YARD[h.q] === q) hut(B, spot(q, h.u, h.v, h.turn, z), h);
    for (const [k, u, v, t] of BENCH) if (YARD[k] === q) { const C = spot(q, u, v, t ? (v > 0 ? 2 : 0) : u > 0 ? 1 : 3, z); C.box(B, 0, 0, .40, 1.6, .08, .44, L('k_wood'), hex(0x9b6b43), 1, 63); for (const e of [-.6, .6]) C.box(B, e, 0, 0, .14, .40, .36, P, PLASTER, 2, 15); }
    for (const [k, u, v] of BIN) if (YARD[k] === q) { const C = spot(q, u, v, 0, z); K.turnup(B, C, 0, 0, 0, [[.20, 0], [.22, .02], [.25, .66], [.26, .68]], 12, P, hex(0x2f6f4a)); K.turnup(B, C, 0, 0, .68, [[.27, 0], [.27, .05], [.14, .16], [0, .18]], 12, P, hex(0x245a3b)); }
    litter(B, q, 130, 31 + q.i * 17, a => q.u[0] + .3 + a * (q.u[1] - q.u[0] - .6), a => q.v[0] + .3 + a * (q.v[1] - q.v[0] - .6), (u, v) => POOL.some(p => YARD[p.q] === q && u > p.u[0] - .1 && u < p.u[1] + .1 && v > p.v[0] - .1 && v < p.v[1] + .1) ? null : z + .004);
  };
  // ศาลาพักสี่เสา หลังคาปั้นหยากระเบื้อง ม้านั่งสองข้าง
  const hut = (B, C, { w, d }) => {
    const a = w / 2 - .16, b = d / 2 - .16, h = 2.35, T = L('r_tile'), rc = hex(0xa5523a), e = .55, r = .95; for (const i of [-1, 1]) for (const j of [-1, 1]) { C.box(B, i * a, j * b, 0, .20, h, .20, P, WHITE, 2, 15); C.box(B, i * a, j * b, 0, .28, .22, .28, P, hex(0x9c4a38), 2, 31); }
    for (const j of [-1, 1]) C.box(B, 0, j * b, h - .16, w, .18, .14, L('k_wood'), hex(0x7b5236), 2, 63); for (const i of [-1, 1]) C.box(B, i * a, 0, h - .16, .14, .18, d, L('k_wood'), hex(0x7b5236), 2, 63);
    const X = w / 2 + e, Y = d / 2 + e, R = max(.2, X - Y), z0 = h - .10, z1 = h + r, N = (...n) => { const o = C.P(0, 0, 0), q = C.P(n[0], n[1], 0); return [q[0] - o[0], n[2], q[2] - o[2]]; }, f = (p, q, s, t, n, W, H) => { K.face(B, C.P(...p), C.P(...q), C.P(...s), C.P(...t), [0, 0, W / 2, H / 2], T, rc, n); const u = v => [v[0], v[1], v[2] - .07]; K.face(B, C.P(...u(p)), C.P(...u(q)), C.P(...u(s)), C.P(...u(t)), [0, 0, W / 2, H / 2], L('k_wood'), hex(0x8f6a48), n.map(v => -v)); K.face(B, C.P(...u(p)), C.P(...u(q)), C.P(...q), C.P(...p), [0, 0, 1, .1], P, WHITE, [n[0], 0, n[2]]); };
    for (const s of [1, -1]) { f([-X, s * Y, z0], [X, s * Y, z0], [R, 0, z1], [-R, 0, z1], N(0, s, .8), X * 2, Y); f([s * X, -Y, z0], [s * X, Y, z0], [s * R, .001, z1], [s * R, -.001, z1], N(s, 0, .8), Y * 2, X - R); } C.box(B, 0, 0, z1 - .06, R * 2 + .2, .14, .2, P, hex(0x8e4430), 2, 31);
    for (const i of [-1, 1]) { C.box(B, i * (a - .02), 0, .38, .42, .07, d - .5, L('k_wood'), hex(0x9b6b43), 1, 63); C.box(B, i * (a - .02), 0, 0, .3, .38, d - .8, P, PLASTER, 2, 15); }
  };

  // แบ่งเป็นท่อนตามระยะทาง ให้เปิดปิดตามระยะมองเห็น
  for (const r of [0, 1]) for (const p of prof(r).K) { const m = (p.a + p.b) / 2, g = segAt(r, m), [x, y] = P2(g, m - g.s, 0); const cut = OPEN.find(o => o[0] === r); out.push({ x, y, mid: B => cut && p.b > cut[1] && p.a < cut[2] ? (treads(B, r, p, -1, cut[1] + 1.6), treads(B, r, p, cut[2] - 2.2)) : treads(B, r, p) }); }
  for (const run of RUNS) out.push({ x: (run.a[0] + run.b[0]) / 2, y: (run.a[1] + run.b[1]) / 2, mid: B => rail(B, run) });
  for (const q of YARD) out.push({ x: q.x, y: q.y, mid: yard(q) });
  for (const r of [0, 1]) for (let s = 8; s < LEN[r] - 4; s += 11) { const g = segAt(r, s), t = s - g.s; out.push({ x: P2(g, t, 0)[0], y: P2(g, t, 0)[1], near: B => litter(B, g, 26, round(s * 13 + r * 7) + 3, a => clamp(t + (a - .5) * 11, 0, g.L), a => { const k = a * 2 - 1; return Math.sign(k) * (HW - .15 - (1 - abs(k)) ** 2 * 1.6); }, u => prof(r).at(g.s + u) + .05) }); }
  return out;
}
/** ที่นั่งบนราว กำแพง ขอบสระ และหลังคาศาลาพัก สำหรับฝูงลิง: { x, y, z ระดับจริง, yaw ทิศหน้า } */
export function perches() {
  const L = [], add = (x, y, z, dx, dy, o) => L.push({ x, y, z, yaw: atan2(dx, -dy), ...o });
  for (const run of RUNS) { const len = hypot(run.b[0] - run.a[0], run.b[1] - run.a[1]), [ox, oy] = (d => [run.out[0] / d, run.out[1] / d])(hypot(...run.out)), yardly = run.k === 'yard', st = yardly ? 'yard' : styleOf(run.me.r, (run.a[2] + run.b[2]) / 2); if (st === 'naga' || len < 3) continue; const top = { yard: .53, old: .59, plain: .73 }[st], m = { yard: .15, old: .12, plain: .08 }[st], n = max(1, floor(len / 6)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, x = run.a[0] + (run.b[0] - run.a[0]) * t + ox * m, y = run.a[1] + (run.b[1] - run.a[1]) * t + oy * m, z = (yardly ? yardZ(run.me) : prof(run.me.r).at(run.a[2] + (run.b[2] - run.a[2]) * t)) + top; add(x, y, z, -ox, -oy, { yard: yardly, r: yardly ? YARD[run.me.i].k : run.me.r, s: yardly ? YARD[run.me.i].s : run.a[2] + (run.b[2] - run.a[2]) * t }); } }
  for (const p of POOL) { const q = YARD[p.q], v = abs(p.v[0]) < abs(p.v[1]) ? p.v[0] + .13 : p.v[1] - .13, [x, y] = P2(q, (p.u[0] + p.u[1]) / 2 + 1.2, v), s = v > 0 ? -1 : 1; add(x, y, yardZ(q) + .52, q.uy * s, -q.ux * s, { r: q.k, s: q.s, pool: 1 }); }
  return L;
}
