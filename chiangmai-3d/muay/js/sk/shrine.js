// ศาลเจ้าจีนในเมืองเก่าสงขลา: ศาลเจ้าพ่อหลักเมือง ศาลเจ้าพ่อกวนอู ตั้งเซ่งอ๋อง ปุนเถ้ากง และไหหลำ พร้อมลาน ซุ้มประตู และเครื่องบูชา
// รูปทรงทำตามภาพถ่ายที่เปิดให้ดูใน Wikimedia Commons (ใช้ดูเป็นแบบเท่านั้น) ขนาดเป็นค่าประมาณ ศาลที่ไม่พบภาพทำตามคำบรรยาย
import { hex } from '../../../game/js/buf.js';
import { at, line, slab, local, ORB } from './kit.js';
import { PLOTS } from './rows.js';

const { abs, sin, cos, PI, max, min, round } = Math, ASIS = hex(0xcccccc), GL = [251, 1, 251, 1], GOLD = hex(0xe0a93e, 1);
const RED = hex(0xb3221a), DEEP = hex(0x84190f), TURQ = hex(0x4c9a94), PINK = hex(0xd99384), BLACK = hex(0x1d1b19), WH = hex(0xf2efe8), GREY = hex(0xa39f95), CREAM = hex(0xeadfc4), BRONZE = hex(0x5b4b3a), SLATE = hex(0x4d5552);
const FLOW = [.505, .012, .995, .245], Z0 = .16;
/** ทิศในฉากของเวกเตอร์ (u, v, z) ในกรอบ F */
const dir = (F, u, v, z) => { const p = F.P(u, v, z), q = F.P(0, 0, 0); return [p[0] - q[0], p[1] - q[1], p[2] - q[2]]; };

/** มุมหมุนของแท่งเหลี่ยมให้ขนานกับกรอบ F */
const ali = (F, r = 0) => Math.atan2(F.uy, F.ux) + r;
/** ลายปูนปั้นม้วนสีฟ้าคราม ปลายสันและมุมชายคา */
export const swirl = (K, B, F, u, v, z, s, e, c = TURQ, n = 12) => { const q = []; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2.7, r = s * (1 - .72 * i / n); q.push(F.P(u + e * (r * sin(a) + s * .15 * i / n), v, z + s - r * cos(a))); } K.tube(B, q, q.map((_, i) => s * (.17 - .10 * i / n)), 5, K.P, c); };
/** แผ่นลายฉลุสองหน้า (มังกร แถบดอกไม้) ตั้งในระนาบ u-z */
export const card = (K, B, F, u0, z0, u1, z1, uv, v, l = 'x_orn', c = ASIS, dz = 0, g = .02) => { const L = K.L(l); B.quad(F.P(u0, v + g, z0), F.P(u1, v + g, z0 + dz), F.P(u1, v + g, z1 + dz), F.P(u0, v + g, z1), uv, L, c, 3); B.quad(F.P(u1, v - g, z0 + dz), F.P(u0, v - g, z0), F.P(u0, v - g, z1), F.P(u1, v - g, z1 + dz), [uv[2], uv[1], uv[0], uv[3]], L, c, 3); };
/** มังกรหันหน้าไปทาง e (+1 = ทาง +u) ยาว s ฐานที่ z */
export const dragon = (K, B, F, u, v, z, s, e, c = ASIS) => card(K, B, F, u - s / 2, z, u + s / 2, z + s / 2, e > 0 ? [.01, .51, .99, .99] : [.99, .51, .01, .99], v, 'x_orn', c);
const flame = (K, B, F, u, v, z, s) => { K.turnup(B, F, u, v, z, [[s * .55, 0], [s * .45, s * .35], [s * .2, s * .5]], 8, K.P, TURQ); K.turnup(B, F, u, v, z + s * .45, ORB(s * .42), 9, K.P, hex(0x4fae9c)); for (const e of [-1, 1]) K.tube(B, [[.42, .5], [.62, 1.0], [.38, 1.55], [.12, 2.1]].map(([a, b]) => F.P(u + e * a * s, v, z + b * s)), [.10 * s, .13 * s, .09 * s, .02 * s], 5, GL, GOLD); };

/* หลังคาศาลเจ้าหนึ่งผืน: กระเบื้องแอ่น กำแพงจั่วขาวสองข้าง สันขาวเส้นแดง ปลายสันเชิดแหลม
   o = { L ครึ่งกว้างรวมผนัง, v0 แนวหน้า, v1 แนวหลัง, z หัวผนัง, rise, ov, ob, lift, tile, zb ฐานผนัง, hb ความสูงสัน, horn, wall } */
const N = 10, M = 4;
/** รูปหลังคา: ht(v, x) ความสูงผิวกระเบื้อง, zt(u) ขอบบนของสัน, R แนวสันรวมปลายเชิด */
export function shape({ L, v0, v1, z, rise, ov = .78, ob = .4, lift = .55, hb = .5, horn = 1 }) {
  const sv = (v0 + v1) / 2, h = (v0 - v1) / 2, zr = z + rise, H = s => h + (s > 0 ? ov : ob), ze = s => z - (s > 0 ? ov : ob) * .42, ht = (v, x = 0) => { const s = v > sv ? 1 : -1, t = max(0, 1 - abs(v - sv) / H(s)); return ze(s) + (zr - ze(s)) * (t - .13 * sin(PI * t)) + lift * abs(x) ** 2.6 * (.10 + .90 * t); };
  const R = [], z1 = ht(sv, 1) - .04, hp = (e, k) => { const g = k / 3, r = horn * (.38 * g + .72 * g * g); return [e * (L + horn * .92 * g), z1 + r + hb * g * .55, z1 + hb + r * 1.12]; }, X = i => -1 + 2 * i / N; for (let k = 3; k > 0; k--) R.push(hp(-1, k)); for (let i = 0; i <= N; i++) R.push([X(i) * L, ht(sv, X(i)) - .04, ht(sv, X(i)) - .04 + hb]); for (let k = 1; k <= 3; k++) R.push(hp(1, k));
  const zt = u => { for (let i = 0; i + 1 < R.length; i++) if (u >= R[i][0] && u <= R[i + 1][0]) { const k = (u - R[i][0]) / (R[i + 1][0] - R[i][0]); return R[i][2] + (R[i + 1][2] - R[i][2]) * k; } return z1 + hb; };
  return { ht, sv, zt, R, H, hb, L };
}
export function roof(K, B, F, o) {
  const { L, v0, v1, ov = .78, ob = .4, tile, zb = 0, hb = .5, wall = WH, under = DEEP, line: ln = RED, th = .42 } = o, P = K.P, G = shape(o), { ht, sv, R, H } = G, up = [0, 1, 0], dn = [0, -1, 0];
  const W = L - .12, X = i => -1 + 2 * i / N, V = (s, j) => sv + s * H(s) * (1 - j / M);
  for (const s of [1, -1]) for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = X(i), b = X(i + 1), p = V(s, j), q = V(s, j + 1), at = (x, v, d = 0) => F.P(x * W, v, ht(v, x) - d), k = H(s) * 1.2 / M / 2; K.face(B, at(a, p), at(b, p), at(b, q), at(a, q), [i * 2 * W / N / 2, j * k, (i + 1) * 2 * W / N / 2, (j + 1) * k], K.L('r_china'), tile, up);
    if (j === 0) { K.face(B, at(a, p, .15), at(b, p, .15), at(b, q, .15), at(a, q, .15), [0, 0, .5, .4], P, under, dn); const f = dir(F, 0, s, 0), e = (d0, d1, v, c) => K.face(B, F.P(a * W, v, ht(p, a) - d0), F.P(b * W, v, ht(p, b) - d0), F.P(b * W, v, ht(p, b) - d1), F.P(a * W, v, ht(p, a) - d1), [0, 0, .5, .05], P, c, f); e(.15, 0, p, CREAM); if (s > 0) e(.42, .13, p - .07, ln); }
  }
  for (let i = 0; i < N; i++) { const a = X(i), b = X(i + 1), p = V(1, 1), q = V(-1, 1), at = (x, v) => F.P(x * W, v, ht(v, x) - .15); K.face(B, at(a, p), at(b, p), at(b, q), at(a, q), [0, 0, .5, .4], P, under, dn); }
  const vs = []; for (let j = 0; j <= M; j++) vs.push(V(1, j)); for (let j = M - 1; j >= 0; j--) vs.push(V(-1, j));
  for (const e of [1, -1]) {                                                       // กำแพงจั่ว: ผนังนอก ครีบขาวบนขอบ เส้นแดงใต้ครีบ
    const uo = e * L, ui = e * (L - th), T = v => ht(v, 1) + .24, out = dir(F, e, 0, 0), inn = dir(F, -e, 0, 0);
    for (let i = 0; i + 1 < vs.length; i++) {
      const a = vs[i], b = vs[i + 1], cap = [0, 0, .4, .2]; K.face(B, F.P(uo, a, T(a)), F.P(uo, b, T(b)), F.P(ui, b, T(b)), F.P(ui, a, T(a)), cap, P, wall, up); K.face(B, F.P(uo + e * .05, a, T(a) - .34), F.P(uo + e * .05, b, T(b) - .34), F.P(uo + e * .05, b, T(b)), F.P(uo + e * .05, a, T(a)), cap, P, wall, out); K.face(B, F.P(ui, a, T(a) - .34), F.P(ui, b, T(b) - .34), F.P(ui, b, T(b)), F.P(ui, a, T(a)), cap, P, wall, inn);
      K.face(B, F.P(uo + e * .05, a, T(a) - .34), F.P(uo + e * .05, b, T(b) - .34), F.P(ui, b, T(b) - .34), F.P(ui, a, T(a) - .34), cap, P, wall, dn); const c = min(a, v0), d = max(b, v1); if (c - d < .02) continue; const y = (v, k) => T(v) - k;
      K.face(B, F.P(uo, c, zb), F.P(uo, d, zb), F.P(uo, d, y(d, .30)), F.P(uo, c, y(c, .30)), [c / 4 + 9, zb / 4, d / 4 + 9, y(c, 0) / 4], K.L('w_plain_a'), wall, out); K.face(B, F.P(uo + e * .012, c, y(c, .52)), F.P(uo + e * .012, d, y(d, .52)), F.P(uo + e * .012, d, y(d, .43)), F.P(uo + e * .012, c, y(c, .43)), cap, P, ln, out);
    }
    const ve = v0 + ov, g = min(1, th / .36); F.box(B, e * (L - th / 2), ve - .10 * g, T(ve) - .36, th + .12 * g, .26 + .26 * g, .34 * g, P, wall, 2, 63); if (g > .5) F.box(B, e * (L - th / 2), v0 + ov * .42, T(ve) - .74, th, .42, ov * .72, P, wall, 2, 63); F.box(B, e * (L - th / 2), v1 - ob + .08 * g, T(v1 - ob) - .34, th + .08 * g, .24 + .20 * g, .28 * g, P, wall, 2, 63);
  }
  for (let i = 0; i + 1 < R.length; i++) {
    const [a, p, q] = R[i], [b, r, t] = R[i + 1], w = .14, st = (v, l0, l1, m0, m1, c, s) => K.face(B, F.P(a, sv + v, l0), F.P(b, sv + v, m0), F.P(b, sv + v, m1), F.P(a, sv + v, l1), [0, 0, .5, .1], P, c, dir(F, 0, s, 0));
    for (const s of [1, -1]) { st(s * w, p, q, r, t, wall, s); st(s * (w + .014), q - .10, q + .02, t - .10, t + .02, ln, s); st(s * (w + .014), p + hb * .14, p + hb * .14 + .06, r + hb * .14, r + hb * .14 + .06, ln, s); } K.face(B, F.P(a, sv - w - .014, q + .02), F.P(b, sv - w - .014, t + .02), F.P(b, sv + w + .014, t + .02), F.P(a, sv + w + .014, q + .02), [0, 0, .5, .05], P, ln, up); if (i < 3 || i > R.length - 5) K.face(B, F.P(a, sv - w, p), F.P(b, sv - w, r), F.P(b, sv + w, r), F.P(a, sv + w, p), [0, 0, .5, .05], P, wall, dn);
  }
  return G;
}
/** เครื่องประดับสัน: แถบดอกไม้กระเบื้อง มังกรคู่ ลูกแก้ว และลายม้วนมุมชายคา */
export function crest(K, B, F, o, { ht, sv, zt, hb, L }, { len = 0, dx = .7, pearl = 1, bands = [-.74, -.40, 0, .40, .74], sw = .30 } = {}) {
  for (const x of bands) { const w = 1.15, u = x * L, z = zt(u - w / 2) - hb * .66, d = zt(u + w / 2) - hb * .66 - z; for (const s of [1, -1]) card(K, B, F, u - w / 2, z, u + w / 2, z + hb * .44, s > 0 ? FLOW : FLOW, sv + s * .165, 'x_orn', ASIS, d, .002); }
  if (pearl) { const z = zt(0); K.turnup(B, F, 0, sv, z, [[.16, 0], [.10, .10], [.14, .16]], 8, K.P, WH); K.turnup(B, F, 0, sv, z + .14, ORB(.19), 9, K.P, TURQ); } if (len) for (const e of [1, -1]) dragon(K, B, F, e * dx * L, sv, zt(e * dx * L) - .05, len, -e);
  if (sw) for (const e of [1, -1]) swirl(K, B, F, e * (L - .20), o.v0 + (o.ov ?? .78) - .08, ht(o.v0 + (o.ov ?? .78), 1) + .38, sw, e);
}

/** รั้วไม้แดงปลายหอกทอง */
export function pickets(K, B, F, u0, u1, v, z, h = 1.05) { const w = abs(u1 - u0), m = (u0 + u1) / 2, n = max(2, round(w / .17)); for (const y of [.10, h - .30]) F.box(B, m, v, z + y, w, .09, .05, K.P, DEEP, 2, 63); for (let i = 0; i < n; i++) { const u = min(u0, u1) + (i + .5) * w / n; F.box(B, u, v, z + .04, .085, h - .16, .035, K.P, RED, 2, 15); K.turnup(B, F, u, v, z + h - .12, [[.030, 0], [.055, .06], [.030, .13], [0, .22]], 4, GL, GOLD, ali(F, PI / 4), false); } }
/** โคมแดงแบบเบา ใช้ร้อยเป็นสาย */
const bulb = (K, B, F, u, v, z, r) => { K.turnup(B, F, u, v, z - r * .8, [[r * .4, 0], [r, r * .5], [r, r * 1.1], [r * .4, r * 1.6]], 7, K.P, hex(0xc4412c)); F.box(B, u, v, z - r * 1.75, .05, r * .95, .05, K.P, GOLD, 2, 15); };
/** สายโคมแดงขึงจากจุดหนึ่งไปอีกจุด (u, v, z) */
export function lanterns(K, B, F, a, b, sag = .45, step = .95, r = .20) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = max(2, round(d / step)), p = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)]; const q = []; for (let i = 0; i <= 10; i++) q.push(F.P(...p(i / 10))); K.tube(B, q, .012, 3, K.P, BLACK); for (let i = 1; i < n; i++) { const [u, v, z] = p(i / n); bulb(K, B, F, u, v, z - .24, r); } }
/** สิงโตหินนั่งแท่น หน้าหันไปทาง +v */
export function lion(K, B, F, u, v, z, s = 1, c = GREY, base = WH, layer = K.P, e = 1) {
  const o = (x, y, h, r, k = 7, sq = 1) => K.turnup(B, F, u + x * s, v + y * s, z + h * s, ORB(r * s).map(([a, b]) => [a, b * sq]), k, layer, c); F.box(B, u, v, z, .54 * s, .34 * s, .62 * s, K.P, base, 2, 31); const g = .34; o(0, -.10, g, .20, 8, 1.1); o(0, .02, g + .14, .175, 8, 1.15); o(0, .09, g + .40, .185, 9); K.turnup(B, F, u, v + .24 * s, z + (g + .45) * s, ORB(.10 * s).map(([a, b]) => [a, b * .8]), 7, layer, c);
  for (const q of [-1, 1]) { F.box(B, u + q * .10 * s, v + .16 * s, z + g * s, .085 * s, .30 * s, .09 * s, layer, c, 2, 15); F.box(B, u + q * .10 * s, v + .20 * s, z + g * s, .11 * s, .07 * s, .16 * s, layer, c, 2, 31); o(q * .15, .03, g + .46, .085, 6); o(q * .12, -.02, g + .60, .075, 6); } o(0, -.06, g + .52, .10, 6); K.turnup(B, F, u + e * .13 * s, v + .22 * s, z + g * s, ORB(.07 * s), 7, layer, c); K.tube(B, [F.P(u, v - .26 * s, z + (g + .10) * s), F.P(u, v - .33 * s, z + (g + .30) * s), F.P(u, v - .25 * s, z + (g + .46) * s)], [.05 * s, .06 * s, .02 * s], 5, layer, c);
}
/** เจดีย์จีนขาวสี่ชั้นขอบแดง */
export function pagoda(K, B, F, u, v, z, s = 1, n = 6) {
  const P = K.P, t = (p, h, c) => K.turnup(B, F, u, v, z + h * s, p.map(([a, b]) => [a * s, b * s]), n, P, c, ali(F, PI / 2 + PI / n), false); t([[1.05, 0], [1.05, .30], [.96, .36], [.96, .42], [.5, .42]], 0, WH); t([[1.07, .20], [1.07, .27]], 0, RED); let h = .42;
  for (const r of [.80, .69, .58, .47]) { t([[r, 0], [r * .95, .56]], h, WH); t([[r * 1.02, 0], [r * 1.02, .07]], h, RED); for (let k = 0; k < n; k++) { if (k % 2) continue; const G = K.turn(F, u, v, k * 2 * PI / n), d = r * cos(PI / n) * .975 * s; G.box(B, 0, d, z + (h + .13) * s, r * .34 * s, .30 * s, .05 * s, P, DEEP, 2, 27); } h += .56; t([[r * .9, .0], [r * 1.36, -.02], [r * 1.44, .06]], h, WH); t([[r * 1.45, .02], [r * 1.47, .10], [r * 1.42, .11]], h, RED); t([[r * 1.43, .08], [r * 1.05, .12], [r * .80, .24]], h, WH); h += .20; }
  K.turnup(B, F, u, v, z + h * s, [[.16 * s, 0], [.20 * s, .12 * s], [.10 * s, .26 * s], [.13 * s, .36 * s], [0, .72 * s]], 8, P, WH);
}
/** กระถางธูปสำริดมีเก๋งสามชั้น */
export function burner(K, B, F, u, v, z, s = 1, c = BRONZE, tl = SLATE) {
  const P = K.P, T = (p, n, k, r = ali(F), m = true) => K.turnup(B, F, u, v, z, p.map(([a, b]) => [a * s, b * s]), n, P, k, r, m); T([[.25, .62], [.58, .74], [.70, .95], [.66, 1.16], [.50, 1.26], [.56, 1.34], [.62, 1.40], [.62, 1.46], [.44, 1.46]], 14, c); T([[.46, 1.41], [0, 1.45]], 14, hex(0xcbbfa6)); for (let i = 0; i < 3; i++) { const a = PI / 2 + i * 2 * PI / 3, x = cos(a), y = sin(a); K.tube(B, [[.42, .78], [.60, .52], [.50, .22], [.62, .02]].map(([r, h]) => F.P(u + x * r * s, v + y * r * s, z + h * s)), [.11 * s, .10 * s, .08 * s, .11 * s], 6, P, c); }
  for (let i = 0; i < 6; i++) { const a = i * PI / 3; F.box(B, u + cos(a) * .42 * s, v + sin(a) * .42 * s, z + 1.44 * s, .06 * s, .62 * s, .06 * s, P, c, 2, 15); } let h = 2.02; for (const r of [.86, .66, .46]) { T([[r * .62, h - .02], [r, h - .10], [r * 1.10, h + .02], [r * .78, h + .12], [r * .42, h + .30], [r * .40, h + .46]], 6, tl, ali(F), false); for (let i = 0; i < 6; i++) { const a = i * PI / 3; K.turnup(B, F, u + cos(a) * r * 1.10 * s, v + sin(a) * r * 1.10 * s, z + (h - .02) * s, ORB(.055 * s), 5, P, RED); } h += .42; } K.turnup(B, F, u, v, z + h * s, [[.12 * s, 0], [.17 * s, .12 * s], [.05 * s, .30 * s], [0, .42 * s]], 7, P, RED);
}
/** โต๊ะบูชาสีแดงขาทอง มีหลังคากระเบื้องครีม */
function censer(K, B, F, u, v, z) {
  const P = K.P, G = K.turn(F, u, v, 0); K.turnup(B, G, 0, 0, z + .52, [[0, 0], [1.35, 0], [1.52, .16], [1.46, .40], [1.60, .52], [1.52, .56], [0, .56]].map(([r, h]) => [r * .72, h]), 4, P, RED, ali(G, PI / 4), false); for (const a of [-1, 1]) for (const b of [-1, 1]) { K.tube(B, [[.70, .58], [.80, .36], [.74, .16], [.84, .03]].map(([r, h]) => G.P(a * r, b * r * .92, z + h)), [.13, .11, .07, .09], 7, GL, GOLD); G.box(B, a * .88, b * .82, z + 1.06, .07, 1.12, .07, GL, GOLD, 2, 15); }
  G.box(B, 0, 0, z + 2.14, 2.0, .16, 1.86, P, RED, 2, 63); const r = roof(K, B, G, { L: 1.22, v0: .95, v1: -.95, z: z + 2.32, rise: .42, ov: .30, ob: .30, lift: .26, tile: hex(0xcdb988), zb: z + 2.26, hb: .14, horn: .30, th: .10, wall: CREAM, under: DEEP }); K.turnup(B, G, 0, 0, r.zt(0) - .02, [[.10, 0], [.16, .10], [.07, .22], [.10, .32], [0, .62]], 8, P, RED);
}
/** เก๋งหินเทาครอบกระถางธูปหิน (ศาลเจ้าพ่อกวนอู) */
function stoneShrine(K, B, F, u, v, z) {
  const P = K.P, G = K.turn(F, u, v, 0), g = hex(0xa9a8a2), d = hex(0x74736e); G.box(B, 0, 0, z, 2.3, .34, 1.3, K.L('f_stone'), g, 2, 31); for (const a of [-1, 1]) for (const b of [-.42, .42]) { K.turnup(B, G, a * .86, b, z + .34, [[.17, 0], [.13, .14], [.13, 1.32], [.18, 1.44]], 8, P, g); if (b > 0) { const q = []; for (let i = 0; i <= 10; i++) q.push(G.P(a * .86 + cos(i * 1.15) * .16, b + sin(i * 1.15) * .16, z + .45 + i * .115)); K.tube(B, q, .045, 5, P, d); } } G.box(B, 0, 0, z + 1.78, 2.2, .30, 1.1, P, g, 2, 63);
  roof(K, B, G, { L: 1.28, v0: .55, v1: -.55, z: z + 2.14, rise: .38, ov: .28, ob: .28, lift: .22, tile: hex(0xb4b2aa), zb: z + 2.08, hb: .16, horn: .30, th: .10, wall: g, under: d, line: d }); K.turnup(B, G, 0, 1.35, z, [[.30, 0], [.26, .30], [.52, .46], [.62, .78], [.52, 1.02], [.58, 1.10], [.40, 1.10]], 14, P, g); for (const a of [-1, 1]) { for (const b of [-1, 1]) G.box(B, a * .82, 1.35 + b * .75, z, .05, .86, .05, P, RED, 2, 15); for (const h of [.2, .5, .8]) { G.box(B, 0, 1.35 + a * .75, z + h, 1.64, .05, .05, P, RED, 2, 63); G.box(B, a * .82, 1.35, z + h, .05, .05, 1.5, P, RED, 2, 63); } } for (let i = 0; i < 9; i++) G.box(B, sin(i * 2.4) * .22, 1.35 + cos(i * 2.4) * .22, z + 1.05, .016, .62, .016, P, hex(0xd8a03a), 2, 15);
}
/** เต็นท์ผ้าใบลายทางหลังคาโค้ง ยาวตามแกน v */
function tent(K, B, F, u, v, w, len, z, c0, c1) { const n = 8, m = round(len / .8), h = 1.0, a = i => { const t = i / n * PI; return [u - cos(t) * w / 2, z + sin(t) * h]; }, up = [0, 1, 0]; for (let j = 0; j < m; j++) { const p = v - len / 2 + j * len / m, q = p + len / m, c = j % 2 ? c0 : c1; for (let i = 0; i < n; i++) { const [x, y] = a(i), [X, Y] = a(i + 1), o = dir(F, (x + X) / 2 - u, 0, (y + Y) / 2 - z + .2), f = [F.P(x, p, y), F.P(X, p, Y), F.P(X, q, Y), F.P(x, q, y)]; K.face(B, ...f, [0, 0, .5, .5], K.P, c, o); K.face(B, ...f, [0, 0, .5, .5], K.P, c, o.map(k => -k)); } for (const s of [1, -1]) for (const e of [1, -1]) K.face(B, F.P(u + s * w / 2, p, z), F.P(u + s * w / 2, q, z), F.P(u + s * w / 2, q - .15, z - .26), F.P(u + s * w / 2, p + .15, z - .26), [0, 0, .5, .2], K.P, c, dir(F, s * e, 0, 0)); }
  for (const s of [1, -1]) for (const e of [1, -1]) { const st = []; for (let i = 0; i < n; i++) { const [x, y] = a(i), [X, Y] = a(i + 1); K.face(B, F.P(x, v + s * len / 2, z), F.P(X, v + s * len / 2, z), F.P(X, v + s * len / 2, Y), F.P(x, v + s * len / 2, y), [0, 0, .3, .3], K.P, i % 2 ? c0 : c1, dir(F, 0, s * e, 0)); } void st; } for (const s of [1, -1]) for (let k = 0; k < 3; k++) F.box(B, u + s * (w / 2 - .04), v + (k - 1) * (len / 2 - .06), 0, .06, z, .06, K.P, hex(0x9a9c9a), 2, 15); void up; }
const bench = (K, B, F, u, v, ang) => { const G = K.turn(F, u, v, ang); for (const a of [-.55, .55]) G.box(B, a, 0, 0, .12, .42, .42, K.P, WH, 2, 15); G.box(B, 0, 0, .40, 1.5, .07, .46, K.P, WH, 2, 63); G.box(B, 0, -.21, .56, 1.5, .40, .07, K.P, WH, 2, 63); };

/** ศาลเจ้าหนึ่งหลัง หน้าศาลหันไปทาง +v
    o = { w, d, z ระดับชายคา, rise, dr ความลึกหลังคาหน้า, c ช่องกลาง, tile, posts } */
class Hall {
  constructor(K, F, o) { this.K = K; this.F = F; Object.assign(this, { z: 3.45, rise: 2.2, dr: 5.4, c: 4, th: .42, tile: hex(0xb07b45), rise2: 2.6, da: 4.4, orn: {}, open: 1 }, o); this.L = this.w / 2; this.wi = this.L - this.th; this.front = { L: this.L, v0: 0, v1: -this.dr, z: this.z, rise: this.rise, tile: this.tile, lift: this.lift, horn: this.horn, th: this.th }; if (this.d - this.dr > 1.6) this.rear = { ...this.front, L: this.L - .02, v0: -this.dr - .25, v1: -this.d, z: this.z + .25, rise: this.rise2, ov: .1, ob: .5 }; }
  big(B) {
    const { K, F, w, d, L, wi, z, da, th } = this, A = K.L('w_plain_a'); F.box(B, 0, -d / 2 + .30, 0, w + .5, Z0, d + 1.0, K.L('f_stone'), hex(0xb9b4a8), 2, 31); roof(K, B, F, this.front); if (this.rear) { roof(K, B, F, this.rear); for (const e of [1, -1]) F.box(B, e * (L - th / 2 - .01), -this.dr - .125, 0, th - .02, z + .30, .27, A, WH, 4, 26); }
    F.wall(B, [L, -d], [-L, -d], 0, z + .3, A, WH, round(w / 4)); for (const e of [1, -1]) { K.wall(B, F, e > 0 ? [wi, -da] : [-wi, 0], e > 0 ? [wi, 0] : [-wi, -da], Z0, z, A, hex(0xe9dfcd), 4); F.box(B, e * (L - th / 2), .01, Z0, th, z - Z0 - .1, .03, A, WH, 4, 1); }
    const n = max(1, round(2 * wi / (this.span || 4))); const uv = this.closed ? [0, .503, 1, .997] : [0, .003, n, .497]; B.quad(F.P(-wi, -da, Z0), F.P(wi, -da, Z0), F.P(wi, -da, z), F.P(-wi, -da, z), uv, K.L('o_shrine'), ASIS); K.face(B, F.P(-wi, .1, z - .02), F.P(wi, .1, z - .02), F.P(wi, -da, z - .02), F.P(-wi, -da, z - .02), [0, 0, w / 4, da / 4], K.L('k_wood'), hex(0x8c4a35), [0, -1, 0]);
  }
  cols() { const { wi, c, two } = this; return two ? [-wi + .12, wi - .12] : [-wi + .12, -c / 2, c / 2, wi - .12]; }
  far(B) {
    const { K, F, wi, z, c, L, th } = this, P = K.P, hd = z - .62; crest(K, B, F, this.front, shape(this.front), this.orn); if (this.rear) crest(K, B, F, this.rear, shape(this.rear), { ...this.orn, sw: 0, len: (this.orn.len || 0) * .8 });
    for (const u of this.cols()) { F.box(B, u, -.16, Z0, .24, z - Z0 - .05, .24, P, RED, 2, 15); F.box(B, u, -.16, Z0, .34, .22, .34, K.L('f_stone'), GREY, 2, 31); for (const e of [-1, 1]) if (abs(u + e * .4) < wi) card(K, B, F, u + (e > 0 ? .12 : -.62), hd - .26, u + (e > 0 ? .62 : -.12), hd, [.505, .012, .75, .245], -.10, 'x_orn', hex(0xe0b050)); }
    F.box(B, 0, -.16, hd, 2 * wi, .20, .20, P, RED, 2, 63); F.box(B, 0, -.16, z - .22, 2 * wi, .20, .24, P, DEEP, 2, 63); for (let i = 0, n = round(wi * 2 / .85); i < n; i++) F.box(B, -wi + (i + .5) * 2 * wi / n, -.14, hd + .21, .09, .18, .14, GL, GOLD, 2, 15);
    for (const e of [1, -1]) { F.box(B, e * (L - th / 2), .035, z - .82, th - .06, .50, .03, P, RED, 2, 27); F.box(B, e * (L - th / 2), .055, z - .77, th - .16, .40, .02, P, BLACK, 2, 27); card(K, B, F, e * (L - th / 2) - .10, z - .72, e * (L - th / 2) + .10, z - .42, [.505, .012, .63, .245], .07, 'x_orn'); }
    if (this.fence !== 0) { const g = this.cols(); for (const [a, b] of this.two ? [[-wi + .24, -this.c / 2], [this.c / 2, wi - .24]] : [[g[0] + .12, g[1] - .12], [g[2] + .12, g[3] - .12]]) pickets(K, B, F, a, b, -.16, Z0); for (const e of [1, -1]) { const G = K.turn(F, e * (c / 2 - .12), -.16, e > 0 ? -PI / 2 - .25 : -PI / 2 + .25); pickets(K, B, G, 0, 1.25, 0, Z0, 1.0); } }
  }
  /** ของใกล้ตา: โคมในช่องเสา แจกันหิน สิงโต */
  fine(B) { const { K, F, wi, c, z, L } = this, g = this.cols(), m = this.two ? [-wi * .55, wi * .55] : [(g[0] + g[1]) / 2, -c * .30, c * .30, (g[2] + g[3]) / 2]; for (const u of m) { const v = -.55, h = z - 1.15; K.turnup(B, F, u, v, h - .22, [[.10, 0], [.24, .12], [.27, .26], [.24, .38], [.10, .48]], 10, K.P, hex(0xc4301f)); F.box(B, u, v, h + .26, .02, z - h - .3, .02, K.P, BLACK, 2, 15); F.box(B, u, v, h - .55, .07, .32, .07, K.P, GOLD, 2, 15); } const lc = this.lion || GREY, gl = this.lion ? GL : K.P; for (const e of [1, -1]) { if (!this.two) lion(K, B, F, e * (c / 2 + .42), .42, Z0, .92, hex(0xd8d4c8), WH, K.P, e); lion(K, B, F, e * (L - .35), .85, 0, this.lion ? 1.45 : 1.15, lc, this.lion ? RED : GREY, gl, e); if (!this.lion) K.turnup(B, F, e * (L - .98), .40, Z0, [[.16, 0], [.24, .35], [.25, .75], [.15, 1.08], [.13, 1.16], [.18, 1.26]], 10, K.L('f_conc'), hex(0x8f8d88)); } if (this.table !== 0) { const t = this.da - 1.0; F.box(B, 0, -t, Z0, 2.6, .92, .75, K.L('k_wood'), RED, 2, 31); F.box(B, 0, -t + .39, Z0 + .10, 2.3, .62, .02, GL, GOLD, 2, 1); K.turnup(B, F, 0, -t, Z0 + .92, [[.20, 0], [.28, .10], [.26, .22], [.30, .26], [.2, .26]], 10, GL, GOLD); for (const e of [1, -1]) { K.turnup(B, F, e * .85, -t, Z0 + .92, [[.09, 0], [.035, .06], [.035, .40], [.07, .44]], 7, GL, GOLD); K.turnup(B, F, e * .85, -t, Z0 + 1.36, [[.035, 0], [.035, .26], [0, .30]], 6, K.P, RED); } } }
  solid() { const { F, L, wi, da, d, c } = this, g = this.cols(), o = [...[1, -1].flatMap(e => slab(F, e > 0 ? wi : -L, -d, e > 0 ? L : -wi, .05, 6)), ...line(F, [[-wi, -da], [wi, -da]], 6, .10), ...line(F, [[-L, -d], [L, -d]], 6, .10), ...g.flatMap(u => slab(F, u - .13, -.29, u + .13, -.03, 4))]; if (this.fence !== 0) o.push(...(this.two ? [[-wi, -c / 2], [c / 2, wi]] : [[g[0], g[1]], [g[2], g[3]]]).flatMap(([a, b]) => line(F, [[a, -.16], [b, -.16]], 1.1, .08))); if (this.table !== 0) o.push(...slab(F, -1.3, -da + .6, 1.3, -da + 1.4, 1.2)); return o; }
  deck() { const { F, L, d } = this, q = [[-L, -d], [L, -d], [L, .75], [-L, .75]].map(p => F.o(...p)), X = q.map(p => p[0]), Y = q.map(p => p[1]); return { x0: min(...X), y0: min(...Y), x1: max(...X), y1: max(...Y), at: (x, y) => { const [u, v] = local(F, x, y); return abs(u) < L + .25 && v < .80 && v > -d ? Z0 : null; } }; }
}

// ---------- ที่ตั้ง ----------
const plot = p => at(p[0], p[1], p[2]), CITY = at(-233.3, -1313.3, 189.8), GATE = at(-266.6, -1318.8, 190.2), KUAN = plot(PLOTS.kuan);
const back = (F, v) => { const [x, y] = F.o(0, v); return at(x, y, Math.atan2(-F.ux, F.uy) * 180 / PI); }, TANG = back(plot(PLOTS.tang), -3.6), HAI = back(plot(PLOTS.hailam), -2.6), PUN = back(plot(PLOTS.pun), -1.6);
const halls = K => ({
  city: new Hall(K, CITY, { w: 14.2, d: 12.6, z: 4.1, rise: 2.0, dr: 5.6, c: 4.3, tile: hex(0xb0713c), lift: .62, horn: 1.05, rise2: 2.9, da: 4.6, orn: { len: 1.1, dx: .80 } }),
  kuan: new Hall(K, KUAN, { w: 11.7, d: 11.9, z: 4.0, rise: 3.0, dr: 8.2, c: 4.2, tile: hex(0xb68c4c), lift: .75, horn: 1.15, rise2: 1.5, da: 4.8, orn: { len: .9, dx: .86, sw: 0 }, span: 3.6 }),
  tang: new Hall(K, TANG, { w: 11.4, d: 11.2, z: 3.95, rise: 2.3, dr: 5.4, c: 4.0, tile: hex(0xb8743a), lift: .60, horn: 1.0, rise2: 2.6, orn: { len: 1.9, dx: .30 }, lion: GOLD, span: 3.6 }),
  hai: new Hall(K, HAI, { w: 9.6, d: 12.2, z: 3.9, rise: 2.1, dr: 5.2, c: 3.6, tile: hex(0x5d8a66), lift: .5, horn: .9, rise2: 2.7, orn: { len: 1.5, dx: .34 }, span: 3.2 }),
  pun: new Hall(K, PUN, { w: 7.0, d: 7.3, z: 3.6, rise: 2.1, dr: 7.3, c: 2.7, tile: hex(0x9a6448), lift: .4, horn: .8, da: 1.9, two: 1, closed: 1, orn: { len: 0, bands: [-.6, 0, .6], sw: .22 }, table: 0, fence: 0 })
});

/** ซุ้มประตูศาลหลักเมือง: เสาชมพูพันมังกร ป้ายดำอักษรทอง หลังคาซ้อนสามตอน มังกรคู่กับลูกแก้วไฟ */
function gateway(K) {
  const F = GATE, P = K.P, L = K.L, tile = hex(0xc9803a), pil = (B, u, h) => { F.box(B, u, 0, 0, .74, .55, .74, L('f_stone'), hex(0x9aa0a6), 2, 31); F.box(B, u, 0, .55, .60, h - .55, .60, P, PINK, 2, 15); for (const z of [1.0, h - .75]) for (const s of [1, -1]) card(K, B, F, u - .26, z, u + .26, z + .30, FLOW, s * .31, 'x_orn', ASIS, 0, .004); };
  const o = { tile, wall: PINK, line: TURQ, under: DEEP, th: .22 }, top = { ...o, L: 2.95, v0: .75, v1: -.75, z: 6.35, rise: .72, ov: .55, ob: .55, lift: .42, zb: 6.06, hb: .46, horn: .55 }, side = { ...o, L: 1.62, v0: .55, v1: -.55, z: 4.44, rise: .46, ov: .45, ob: .45, lift: .26, zb: 4.24, hb: .30, horn: .34 };
  const big = B => { for (const u of [-5.15, -2.35, 2.35, 5.15]) pil(B, u, abs(u) > 3 ? 4.1 : 5.9); for (const e of [1, -1]) { F.box(B, e * 3.75, 0, 3.30, 3.4, .62, .46, P, PINK, 2, 63); F.box(B, e * 3.75, 0, 3.92, 3.3, .12, .62, P, TURQ, 2, 63); F.box(B, e * 3.75, 0, 4.04, 3.0, .20, .5, P, PINK, 2, 15); } F.box(B, 0, 0, 3.92, 4.3, 1.36, .34, P, BLACK, 2, 63); F.box(B, 0, 0, 5.32, 5.0, .64, .62, P, PINK, 2, 63); F.box(B, 0, 0, 5.92, 5.5, .14, .9, P, TURQ, 2, 63);
    roof(K, B, F, top); for (const e of [1, -1]) roof(K, B, K.sub(F, e * 3.95, 0), side); };
  const far = B => {
    const T = shape(top), r = shape(side); for (const e of [1, -1]) { dragon(K, B, F, e * 1.86, T.sv, T.zt(e * 1.86) - .22, 3.0, -e); for (const v of [1.18, -1.18]) swirl(K, B, F, e * 3.05, v, T.ht(1.2, 1) + .30, .34, e); for (const s of [1, -1]) card(K, B, F, e * 1.35 - .95, T.zt(e * 1.35) - .40, e * 1.35 + .95, T.zt(e * 1.35) - .12, FLOW, s * .165, 'x_orn', ASIS, 0, .004); } flame(K, B, F, 0, T.sv, T.zt(0) - .02, .52);
    for (const e of [1, -1]) { const G = K.sub(F, e * 3.95, 0); for (const v of [.92, -.92]) swirl(K, B, G, e * 1.66, v, r.ht(.9, 1) + .22, .32, e); swirl(K, B, G, e * 1.5, 0, r.zt(1.4) + .02, .30, e); for (const s of [1, -1]) card(K, B, G, -.9, r.zt(0) - .27, .9, r.zt(0) - .06, FLOW, s * .165, 'x_orn', ASIS, 0, .004); }
    for (const s of [1, -1]) { for (const u of [-1.6, 0, 1.6]) card(K, B, F, u - .78, 5.44, u + .78, 5.84, FLOW, s * .33, 'x_orn', ASIS, 0, .004); for (const e of [1, -1]) card(K, B, F, e * 3.75 - 1.1, 3.38, e * 3.75 + 1.1, 3.84, FLOW, s * .25, 'x_orn', ASIS, 0, .004); }
    for (const e of [1, -1]) {                                       // บานประตูลายฉลุแดงทอง กั้นช่องข้าง
      F.box(B, e * 3.75, 0, .10, 2.2, .10, .08, P, DEEP, 2, 63); F.box(B, e * 3.75, 0, 2.62, 2.2, .12, .10, P, DEEP, 2, 63); for (const a of [-1.06, 0, 1.06]) F.box(B, e * 3.75 + a, 0, .10, .08, 2.6, .08, P, DEEP, 2, 15); for (const [z0, z1] of [[.2, 1.4], [1.42, 2.62]]) card(K, B, F, e * 3.75 - 1.05, z0, e * 3.75 + 1.05, z1, [0, .02, 1, .478], 0, 'x_bal', hex(0xc02a1f)); for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) for (const s of [1, -1]) card(K, B, F, e * 3.75 - .85 + i * .70, .36 + j * .58, e * 3.75 - .55 + i * .70, .64 + j * .58, [.02, .02, .48, .48], s * .035, 'x_orn', hex(0xe6b24a), 0, .004); dragon(K, B, F, e * 3.72, 0, 2.72, 1.9, -e);
      const q = [], R = .43; for (let i = 0; i <= 26; i++) { const a = i * .46, z = .9 + i * .095; q.push(F.P(e * 2.35 + cos(a) * R, sin(a) * R, z)); } K.tube(B, q, q.map((_, i) => .04 + .085 * min(1, i / 9)), 6, GL, hex(0xb98a34, 1)); dragon(K, B, F, e * 1.62, 0, 2.95, 1.5, -e);
    }
    K.turnup(B, F, 0, 0, 2.78, [[.18, 0], [.42, .18], [.48, .42], [.42, .66], [.18, .84]], 14, P, hex(0xc4301f)); K.turnup(B, F, 0, 0, 3.60, [[.2, 0], [.2, .08]], 10, GL, GOLD, 0, false); F.box(B, 0, 0, 2.30, .10, .5, .10, P, GOLD, 2, 15); F.box(B, 0, 0, 3.66, .03, .3, .03, P, BLACK, 2, 15);
  };
  return { big, far };
}
/** กรอบตามแนวเส้น a -> b (พิกัดเมือง) จุดกำเนิดอยู่กึ่งกลาง คืน [กรอบ, ความยาว] */
const along = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1]; return [at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(-dx, dy) * 180 / PI), Math.hypot(dx, dy)]; };
/** กำแพงขาว คานแดง มีช่องลายฉลุ หรือรั้วเหล็กแดงต่อบน */
function yardWall(K, B, a, b, h = 1.9, hole = 1) { const [G, d] = along(a, b); G.box(B, 0, 0, 0, d, h, .22, K.L('w_plain_a'), WH, 4, 15); G.box(B, 0, 0, h, d + .06, .12, .34, K.P, RED, 2, 63); if (!hole) { pickets(K, B, G, -d / 2, d / 2, 0, h + .08, .75); return; } for (let i = 0, n = max(1, round(d / 2.8)); i < n; i++) { const u = -d / 2 + (i + .5) * d / n; for (const s of [1, -1]) { K.face(B, G.P(u - .55, s * .118, .55), G.P(u + .55, s * .118, .55), G.P(u + .55, s * .118, 1.55), G.P(u - .55, s * .118, 1.55), [0, 0, 1, 1], K.P, DEEP, dir(G, 0, s, 0)); card(K, B, G, u - .52, .58, u + .52, 1.52, [0, .02, .5, .478], s * .125, 'x_bal', hex(0xc9382c), 0, .003); } } }

const ringOf = (F, pts) => pts.flatMap(p => F.o(...p));
/** ลานหน้าศาล: ขอบชนผนังอาคารข้างเคียงตามแผนที่ */
const YC = [-269.4, -1303.0, -257.9, -1305.9, -257.7, -1309.9, -240.6, -1307.2, -234.4, -1306.4, -232.6, -1321.0, -232.2, -1327.8, -236.6, -1329.6, -248.7, -1332.2, -249.4, -1330.8, -264.6, -1333.2], YK = [-276.2, -1265.2, -262.2, -1262.9, -261.6, -1265.9, -254.1, -1265.0, -246.2, -1264.2, -244.0, -1276.2, -243.4, -1283.5, -260.2, -1286.0, -261.0, -1281.4, -272.9, -1283.5];
const WALLS = [[[-267.55, -1313.3], [-269.5, -1303.1]], [[-265.6, -1324.2], [-264.4, -1332.9]]], WALLK = [[[-276.0, -1265.4], [-274.75, -1272.9]], [[-273.85, -1278.2], [-273.0, -1283.3]]];

export function shrine(K) {
  const H = halls(K), G = gateway(K), P = K.P, L = K.L, C = CITY, U = KUAN, o = (F, u = 0, v = 0) => { const [x, y] = F.o(u, v); return { x, y }; };
  const pave = (ring, c = ASIS) => B => K.S.city.poly(B, [ring], .035, L('o_terra'), c, 6, 4);
  const hall = (h, more = {}) => ({ ...o(h.F, 0, -2), big: B => h.big(B), far: B => { h.far(B); more.far?.(B); }, fine: B => { h.fine(B); more.fine?.(B); }, plates: more.plates });
  const T = (F, u, v, z, w, h, t, s) => ({ F, u, v, z, w, h, t, bg: '#1b1713', fg: '#e9c15a', edge: '#c79a3c', ...s }), red = { bg: '#a81f18', fg: '#ffe29a', edge: '#e0b450' }, tall = (F, u, v, z, h, s, st) => ({ F, u, v, z, w: .27, h, px: 60, bg: '#171412', fg: '#e9c15a', edge: '#b98c36', ...st, t: [...s].map((ch, i) => [ch, .82 / s.length, (i + .5) / s.length, , 700, .5, .95]) });
  const boards = (h, name, sub) => { const { F, z, c } = h, zz = z - 1.52, out = []; if (name) out.push(T(F, 0, .08, zz, 3.3, .74, sub ? [[name, .40, .34, , 700], [sub, .30, .74, , 700]] : [[name, .52, .5, , 700]], red)); for (const [e, s] of [[-1, '風調雨順'], [1, '國泰民安']]) out.push(tall(F, e * c / 2, -.03, 1.35, 1.35, s)); return out; };
  const list = [
    hall(H.city, { plates: [T(C, 0, .08, 2.58, 1.95, .80, [['廟隍城', .74, .5, , 700]]), T(C, 0, .10, 2.02, 1.6, .53, [['安平境合', .64, .5, , 700]], red), tall(C, -2.15, -.03, 1.3, 1.7, '風調雨順'), tall(C, 2.15, -.03, 1.3, 1.7, '國泰民安'), T(C, 1.6, 7.92, .66, 1.36, .27, [['廟隍城卡宋', .74, .5, , 700]], { ...red, edge: '' })] }),
    { ...o(C, 0, 14), big: pave(YC, hex(0xe2d6c8)), far: B => { pagoda(K, B, C, -5.3, 5.4, 0, 1.12); }, fine: B => { burner(K, B, C, -1.7, 7.6, 0, 1.18); censer(K, B, C, 1.6, 7.1, 0); for (const [a, b] of [[4.6, 1.15], [6.2, 1.15]]) bench(K, B, C, a, b + .7, 0); } },
    { ...o(C, 0, 6), fine: B => { for (const [v, z] of [[3.2, 5.7], [6.2, 5.9], [9.4, 6.0]]) { lanterns(K, B, C, [-6.6, v, z], [13, v, z - .1]); K.turnup(B, C, 13, v, 0, [[.07, 0], [.05, z - .05]], 6, P, RED); } } }, { ...o(C, 0, 17), fine: B => { for (const [v, z] of [[13, 6.0], [17, 6.0], [21.5, 6.0]]) lanterns(K, B, C, [-6.2, v, z], [15.6, v, z - .1]); } },
    { ...o(GATE), big: G.big, far: G.far, plates: [GATE, K.sub(GATE, 0, 0, 2)].map(F => T(F, 0, .19, 3.98, 4.1, 1.24, [['ศาลเจ้าพ่อหลักเมือง', .40, .36, , 700], ['廟　隍　城', .30, .77, , 700]])) },
    { ...o(GATE, 0, -1), mid: B => WALLS.forEach(w => yardWall(K, B, ...w)) },
    { ...o(GATE, 9.4, -5.4), far: B => { tent(K, B, GATE, 9.4, -5.6, 4.2, 7.2, 2.5, hex(0xe9b22c), hex(0xb93226)); for (const [a, b] of [[13.2, -4.6], [13.2, -8]]) bench(K, B, GATE, a, b, PI / 2); } },
    { ...o(GATE, -9.6, -5.2), far: B => {                              // ยกพื้นแดงข้างประตู และหอเหล็กแดงแขวนสายโคม
      const F = GATE, u = -9.4, v = -4.8; F.box(B, u, v, .75, 5.0, .16, 4.4, P, DEEP, 2, 63); for (const a of [-2.35, 2.35]) for (const b of [-2.05, 2.05]) F.box(B, u + a, v + b, 0, .16, 3.7, .16, P, RED, 2, 15); for (const b of [-2.1, 2.1]) card(K, B, F, u - 2.3, .91, u + 2.3, 1.71, [0, .02, 2, .478], v + b, 'x_bal', hex(0xc02a1f)); const up = [0, 1, 0]; for (const s of [1, -1]) { K.face(B, F.P(u - 2.9, v + s * 2.7, 3.45), F.P(u + 2.9, v + s * 2.7, 3.45), F.P(u + 2.9, v, 4.5), F.P(u - 2.9, v, 4.5), [0, 0, 3, 1.5], L('r_metal'), hex(0xb23a2c), up); K.face(B, F.P(u - 2.9, v + s * 2.7, 3.38), F.P(u + 2.9, v + s * 2.7, 3.38), F.P(u + 2.9, v, 4.43), F.P(u - 2.9, v, 4.43), [0, 0, 1, 1], P, DEEP, [0, -1, 0]); for (const e of [1, -1]) { for (const k of [1, -1]) K.face(B, F.P(u + e * 2.6, v + s * 2.4, 3.5), F.P(u + e * 2.6, v, 3.5), F.P(u + e * 2.6, v, 4.4), F.P(u + e * 2.6, v + s * 2.4, 3.55), [0, 0, 1, 1], P, k > 0 ? RED : DEEP, dir(F, e * k, 0, 0)); K.face(B, F.P(u + e * 2.9, v + s * 2.7, 3.38), F.P(u + e * 2.9, v, 4.43), F.P(u + e * 2.9, v, 4.5), F.P(u + e * 2.9, v + s * 2.7, 3.45), [0, 0, 1, .05], P, RED, dir(F, e, 0, 0)); } K.face(B, F.P(u - 2.9, v + s * 2.7, 3.38), F.P(u + 2.9, v + s * 2.7, 3.38), F.P(u + 2.9, v + s * 2.7, 3.45), F.P(u - 2.9, v + s * 2.7, 3.45), [0, 0, 2, .05], P, RED, dir(F, 0, s, 0)); }
      const q = [[-.4, -.4], [.4, -.4], [.4, .4], [-.4, .4]], tu = 13.4, tv = -1.4; q.forEach(([a, b], i) => { const [c, d] = q[(i + 1) % 4]; F.box(B, tu + a, tv + b, 0, .07, 9.6, .07, P, RED, 2, 15); for (let k = 0; k < 8; k++) { const z = .4 + k * 1.15; K.tube(B, [F.P(tu + a, tv + b, z), F.P(tu + c, tv + d, z + 1.15)], .022, 3, P, RED); K.tube(B, [F.P(tu + a, tv + b, z), F.P(tu + c, tv + d, z)], .022, 3, P, RED); } }); } },
    hall(H.kuan, { plates: [T(U, 0, .08, 2.52, 2.2, .76, [['ศาลเจ้า ซำเล่งเตียน', .34, .33, , 700], ['กวนเตกุน', .34, .72, , 700]], red), T(U, 0, .04, 2.0, 1.5, .48, [['殿靈三', .74, .5, '#5a1610', 700]], { bg: '#d8a63c', edge: '#7a2016' }), T(U, 0, 5.28, 1.80, 1.5, .26, [['三靈殿', .74, .5, '#f2efe6', 700]], { bg: '#5a5a56', edge: '' })] }),
    { ...o(U, 0, 12), big: pave(YK, hex(0xd2c4b8)), far: B => pagoda(K, B, U, -5.1, 4.7, 0, 1.22), fine: B => { stoneShrine(K, B, U, 0, 4.7, 0); for (const e of [1, -1]) { K.turnup(B, U, e * 2.6, .95, 0, [[.17, 0], [.17, .3], [.07, .4], [.06, 2.0]], 8, P, hex(0xb9b4a8)); K.turnup(B, U, e * 2.6, .95, 2.0, [[.12, 0], [.26, .12], [.30, .30], [.26, .46], [.12, .58]], 10, P, hex(0xd46a4a)); K.turnup(B, U, e * 2.6, .95, 2.56, [[.14, 0], [.10, .10], [0, .14]], 8, GL, GOLD); } } },
    { ...o(U, 2, 28), mid: B => { WALLK.forEach(w => yardWall(K, B, ...w, 1.1, 0)); for (const [x, y] of [WALLK[0][1], WALLK[1][0]]) { const G = at(x, y, 190.8); G.box(B, 0, 0, 0, .5, 2.7, .5, P, RED, 2, 31); G.box(B, 0, 0, 2.7, .66, .14, .66, GL, GOLD, 2, 63); K.turnup(B, G, 0, 0, 2.84, ORB(.22), 9, P, hex(0xd46a4a)); } }, plates: [T(K.sub(along(...WALLK[0])[0], 0, 0, 2), 0, .125, .36, 2.6, .62, [['ศาลเจ้าพ่อกวนอู', .56, .5, , 700]], red)] },
    hall(H.tang, { far: B => { const F = H.tang.F; for (const e of [1, -1]) { pickets(K, B, F, e * 1.9, e * 5.6, 3.45, 0, 1.5); for (const u of [1.75, 5.7]) { F.box(B, e * u, 3.45, 0, .32, 1.9, .32, P, RED, 2, 31); F.box(B, e * u, 3.45, 1.9, .44, .10, .44, GL, GOLD, 2, 63); } } }, fine: B => burner(K, B, H.tang.F, 0, 2.3, 0, .72), plates: boards(H.tang, 'ศาลเจ้าตั้งเซ่งอ๋อง') }), { ...o(H.tang.F, 0, 2), big: pave(ringOf(H.tang.F, [[-6.2, 3.5], [-6.2, 0], [6.2, 0], [6.2, 3.5]])) },
    hall(H.hai, { fine: B => burner(K, B, H.hai.F, 0, 1.75, 0, .62), plates: boards(H.hai, 'ศาลเจ้าไหหลำสงขลา', 'เจ้าแม่ทับทิม') }), { ...o(H.hai.F, 0, 2), big: pave(ringOf(H.hai.F, [[-5.4, 2.55], [-5.4, 0], [5.4, 0], [5.4, 2.55]])) },
    hall(H.pun, { fine: B => { const F = H.pun.F; K.turnup(B, F, 0, .95, 0, [[.24, 0], [.2, .4], [.34, .55], [.36, .78], [.3, .82]], 12, GL, GOLD); }, plates: boards(H.pun, 'ศาลเจ้าปุนเถ้ากง').slice(0, 1) }), { ...o(H.pun.F, 0, 1), big: pave(ringOf(H.pun.F, [[-3.7, 1.55], [-3.7, 0], [3.7, 0], [3.7, 1.55]])) }
  ];
  return list;
}

const K1 = { turn() { return null; } }, HS = Object.values(halls(K1)), Q = (F, u, v, r, h) => slab(F, u - r, v - r, u + r, v + r, h);
export const decks = HS.map(h => h.deck());
export const solid = [...HS.flatMap(h => h.solid()), ...Q(CITY, -5.3, 5.4, 1.1, 4), ...Q(CITY, -1.7, 7.6, .75, 3), ...slab(CITY, .35, 6.0, 2.85, 8.2, 2.6), ...Q(KUAN, -5.1, 4.7, 1.2, 4), ...slab(KUAN, -1.2, 4.0, 1.2, 6.8, 2.4), ...[-5.15, -2.35, 2.35, 5.15].flatMap(u => Q(GATE, u, 0, .36, 6)), ...[1, -1].flatMap(e => line(GATE, [[e * 2.6, 0], [e * 4.9, 0]], 2.7, .1)), ...[...WALLS, ...WALLK].map(([a, b]) => [...a, ...b, .16, 2]), ...slab(GATE, -12.0, -7.1, -6.8, -2.5, 3), ...Q(GATE, 13.4, -1.4, .5, 9), ...[1, -1].flatMap(e => line(HS[2].F, [[e * 1.75, 3.45], [e * 5.8, 3.45]], 1.8, .14)), ...Q(HS[2].F, 0, 2.3, .5, 2), ...Q(HS[3].F, 0, 1.75, .45, 2)];
const poly = (r, x, y) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > y) !== (r[j + 1] > y) && x < (r[j] - r[i]) * (y - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
/** เขตศาลเจ้า: ห้ามวางของ ห้ามปลูกต้นไม้ และห้ามต่อสู้ */
export const YARDS = [YC, YK, ...HS.slice(2).map(h => ringOf(h.F, [[-h.L - .3, 3.2], [-h.L - .3, -h.d], [h.L + .3, -h.d], [h.L + .3, 3.2]]))];
const edge = (r, x, y) => { let d = 1e9; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) { const dx = r[i] - r[j], dy = r[i + 1] - r[j + 1], t = max(0, min(1, ((x - r[j]) * dx + (y - r[j + 1]) * dy) / (dx * dx + dy * dy || 1))); d = min(d, Math.hypot(x - r[j] - dx * t, y - r[j + 1] - dy * t)); } return d; };
export const keep = { prop: (x, y) => !YARDS.some(r => poly(r, x, y)), tree: (x, y) => !YARDS.some(r => poly(r, x, y) || edge(r, x, y) < 4.5) };
export const gone = [159, 910, 1412, 1908];
export const marks = { 1084: { skin: ['w_plain_a', 1, 'u_louver', 1], paint: 0xe9dcc0, all: 1 }, 4530: { paint: 0xe3d3a0, all: 1 } };
