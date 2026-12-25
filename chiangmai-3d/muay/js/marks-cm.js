// อาคารสำคัญและสถานที่ราชการ: รูปทรงเฉพาะหลัง มุขหน้า เสา ซุ้มโค้ง และป้ายชื่อ
// ขนาดและตำแหน่งมาจากแผนที่จริง ส่วนรูปทรงปั้นตามคำบรรยายของแต่ละแห่ง ไม่ได้วัดหรือคัดลอกจากภาพถ่าย
import { hex } from '../../game/js/buf.js';

const [SHOP, , , , , SCHOOL, , , , KUTI] = Array(10).keys(), WHITE = 0xf7f3ea, CREAM = 0xf3e9cf;
const OLD = ['u_louver', 1, 'u_louver', 1], ARCADE = ['g_arcade', 1, 'u_louver', 1], GOV = ['u_gov', 1, 'u_gov', 1];

/** แบบอาคารที่ต้องเปลี่ยนก่อนก่อตึก (โรงเรียน/วิทยาลัยที่แผนที่บอกว่าเป็นตึกแถว) */
export const STYLE = Object.fromEntries([2782, 2755, 2756, 2761, 2763, 2760, 2776, 10080, 2183, 2184, 2185, 2188, 2186, 2192, 2191, 2285, 2286, 2175, 1210, 3255, 3257, 2059, 3479, 1061].map(k => [k, SCHOOL]).concat([[3507, KUTI], [7688, SHOP]]));

/** รูปทรงเฉพาะหลัง: รายการใน rects เป็น [กลาง x, กลาง y, ยาว, กว้าง, มุม] ของหลังคาแต่ละผืน */
export const MARKS = {
  3560: { fl: 2, wall: 7.6, roof: 2, rc: 1, tan: .62, paint: WHITE, skin: OLD, all: 1, rects: [[141.3, 196.8, 45, 10.4, 1.5708], [117.6, 213.7, 57, 11.6, .008], [119.3, 179.2, 54.4, 10.4, .008], [124.4, 196.4, 40, 11.6, 1.5708], [99.9, 197, 45, 16, 1.5708], [133, 197.2, 14, 12, 0]] },
  3567: { fl: 2, wall: 7.2, roof: 2, rc: 1, tan: .60, paint: WHITE, skin: ARCADE, all: 1, rects: [[66, 199.7, 45, 13.2, 1.5535], [55.7, 182.7, 14, 10.7, 0]] },
  3544: { fl: 2, wall: 8.6, roof: 2, rc: 1, tan: .58, paint: WHITE, skin: OLD, all: 1, rects: [[280.9, 197.3, 34.6, 20.1, 1.5855], [271, 197.4, 23.1, 10.4, 1.5881]] },
  3507: { fl: 2, wall: 6.9, roof: 1, rc: 1, tan: .82, paint: WHITE, skin: ['g_arcade', 1, 'u_veranda', 1], all: 1 },
  3543: { paint: WHITE, skin: ARCADE, all: 1 }, 2996: { fl: 1, wall: 3.6, paint: WHITE, skin: ARCADE, all: 1 },
  5248: { fl: 2, wall: 7.6, paint: CREAM, skin: ['g_market', 1, 'u_vent', 1], all: 1 }, 7688: { fl: 2, paint: CREAM, skin: ['g_market', 1, 'u_vent', 1], all: 1 }, 7676: { fl: 2, paint: CREAM, skin: ['g_market', 1, 'u_vent', 1], all: 1 },
  6999: { fl: 2, wall: 7.4, paint: 0xd9d2c4, skin: ['g_ring', 1, 'u_vent', 1], side: ['g_shut_b', 1, 'u_vent', 1], face: [0, 3], all: 1 },
  3644: { skin: GOV, paint: CREAM, all: 1 }, 3643: { skin: GOV, paint: CREAM, all: 1 }, 3612: { skin: GOV, paint: 0xe9e2d0, all: 1 }, 3809: { skin: GOV, paint: 0xe9e2d0, all: 1 }, 3596: { skin: GOV, paint: 0xe9e2d0, all: 1 }, 3856: { skin: GOV, paint: WHITE, all: 1 }, 4267: { skin: ['g_clinic', 1, 'u_gov', 1], paint: WHITE }, 2114: { skin: GOV, paint: WHITE, all: 1 },
  4289: { skin: ['g_garage', 1, 'u_gov', 1], paint: 0xd8584a, all: 1 }, 2753: { skin: ['g_bank', 1, 'u_gov', 1], paint: WHITE, all: 1 }, 3047: { skin: OLD, paint: CREAM, all: 1, roof: 2, tan: .6, rc: 1, rects: [[309.4, 17.3, 18.9, 17.6, -1.675]] }, 8007: { skin: GOV, paint: WHITE, all: 1 }, 8008: { skin: GOV, paint: WHITE, all: 1 }, 3842: { skin: OLD, paint: WHITE }, 6750: { skin: ['u_glass', 1, 'u_glass', 1], paint: WHITE, all: 1 },
};

/** ป้ายชื่อ: [อาคาร, ด้าน, ไทย, อังกฤษ, แบบป้าย, กว้าง (ม.), ความสูงขอบล่าง (ม.)] */
export const NAMES = [
  [5248, 5, 'ตลาดประตูเชียงใหม่', 'CHIANG MAI GATE MARKET', 'gate', 13, 7.8], [7688, 2, 'ตลาดสมเพชร', 'SOMPHET MARKET', 'gate', 8, 3.4], [6999, 3, 'สนามมวยท่าแพ', 'THAPAE BOXING STADIUM', 'ring', 11, 3.5], [6999, 0, 'สนามมวยท่าแพ', 'THAPAE BOXING STADIUM', 'ring', 11, 3.5],
  [3644, 0, 'ที่ว่าการอำเภอเมืองเชียงใหม่', 'MUEANG CHIANG MAI DISTRICT OFFICE', 'gov', 9, 2.6], [3612, 7, 'สถานีตำรวจภูธรเมืองเชียงใหม่', 'MUEANG CHIANG MAI POLICE STATION', 'police', 10, 3.2], [3612, 3, 'สถานีตำรวจภูธรเมืองเชียงใหม่', 'MUEANG CHIANG MAI POLICE STATION', 'police', 10, 3.2],
  [3856, 8, 'ไปรษณีย์พระสิงห์', 'PHRA SINGH POST OFFICE', 'post', 7, 3.4], [4289, 0, 'สถานีดับเพลิงประตูเชียงใหม่', 'CHIANG MAI GATE FIRE STATION', 'fire', 8, 3.5], [4267, 1, 'ศูนย์แพทย์แผนไทย', 'THAI TRADITIONAL MEDICAL CENTER', 'gov', 7, 2.85], [2753, 1, 'ธ.ก.ส.', 'BANK FOR AGRICULTURE', 'baac', 8, 3.7],
  [3047, 1, 'ศาลาธนารักษ์', 'TREASURY PAVILION', 'gov', 5, 3.1], [8007, 0, 'สภากาชาดไทย เชียงใหม่', 'THAI RED CROSS', 'cross', 7, 2.4], [2114, 2, 'ศูนย์ส่งเสริมการส่งออกภาคเหนือ', 'REGIONAL EXPORT PROMOTION CENTER', 'gov', 8, 3.4], [4225, 1, 'พิฆเนศวรเทวาลัย', 'PIKANESUAN DEWALAI', 'wat', 6, 4.35], [3842, 0, 'ศาสนจักรของพระเยซูคริสต์', 'แห่งวิสุทธิชนยุคสุดท้าย', 'gov', 7, 2.9], [6750, 3, 'โตโยต้าเชียงใหม่', 'CHIANG MAI TOYOTA', 'toyota', 9, 5.4],
  [2984, 1, 'โรงเรียนยุพราชวิทยาลัย', 'YUPPARAJ WITTAYALAI SCHOOL', 'school', 9, 3.35], [2783, 0, 'โรงเรียนยุพราชวิทยาลัย', 'YUPPARAJ WITTAYALAI SCHOOL', 'school', 9, 3.1], [2782, 1, 'วิทยาลัยอาชีวศึกษาเชียงใหม่', 'CHIANG MAI VOCATIONAL COLLEGE', 'school', 9, 2.9], [2175, 0, 'วิทยาลัยเทคนิคเชียงใหม่', 'CHIANG MAI TECHNICAL COLLEGE', 'school', 9, 3.4], [1061, 0, 'โรงเรียนนครพิงค์อภิบาลกิจ', 'NAKORNPING APHIBALKIT SCHOOL', 'school', 8, 3.2],
  [1210, 13, 'โรงเรียนสอนคนตาบอดภาคเหนือ', 'NORTHERN SCHOOL FOR THE BLIND', 'school', 9, 3.1], [3257, 5, 'โรงเรียนพุทธิโศภน', 'PHUTTHISOPHON SCHOOL', 'school', 8, 2.8], [4136, 4, 'โรงเรียนอนุบาลเชียงใหม่', 'ANUBAN CHIANG MAI SCHOOL', 'school', 8, 2.9], [2057, 9, 'โรงเรียนหอพระ', 'HORPHRA SCHOOL', 'school', 8, 2.9], [3479, 2, 'อนุบาลพรรณี', 'PHANNI KINDERGARTEN', 'school', 7, 3.1], [3323, 2, 'โรงเรียนเมตตาศึกษา', 'METTASUKSA SCHOOL', 'school', 7, 2.4],
  [2996, 3, 'หอภาพถ่ายล้านนา', 'CHIANG MAI HOUSE OF PHOTOGRAPHY', 'gov', 4.2, 2.65], [3567, 2, 'หอประวัติศาสตร์เมืองเชียงใหม่', 'CHIANG MAI HISTORICAL CENTRE', 'gov', 8, 3.55],
];
/** ป้ายแบบที่มีมุขทางเข้าเล็ก ๆ ใต้ป้าย */
export const ENTRY = new Set(['gov', 'police', 'post', 'cross', 'school']);
/** ชื่อเต็มของวัดบนซุ้มประตู (ลำดับตาม wats.json) */
export const WATS = { 0: 'วัดพระสิงห์วรมหาวิหาร', 24: 'วัดพันเตา', 25: 'วัดเจดีย์หลวงวรวิหาร' };

/** กรอบอ้างอิงของอาคาร: u = ตามแนวหน้าอาคาร, v = ออกจากอาคาร, z = สูง */
export function Frame(x, y, ux, uy) {
  const P = (u, v, z) => [x + ux * u + uy * v, z, -(y + uy * u - ux * v)];
  return { P, ux, uy, box: (B, u, v, z, w, h, d, l, c, k = 2, f = 63) => { const q = P(u, v, 0); B.box(q[0], z, q[2], w, h, d, ux, -uy, l, c, k, f); },
    wall: (B, a, b, z0, z1, l, c, nb, fl = 1) => { const A = P(a[0], a[1], z0), D = P(b[0], b[1], z0), E = P(b[0], b[1], z1), F = P(a[0], a[1], z1); B.quad(A, D, E, F, [0, 0, nb, fl - .0005], l, c); } };
}

const GOLD = hex(0xd9a441, 1), G = [251, 1, 251, 1];
/** ตราครุฑแบบย่อบนหน้าจั่ว: ลำตัว ปีกกาง หาง และยอดมงกุฎ */
export function garuda(B, F, v, z, s, l) {
  const c = hex(0x8f5f22), tri = (...p) => { const q = p.map(([a, b]) => F.P(a * s, v, z + b * s)); B.quad(q[0], q[1], q[2], q[3] || q[2], [0, 0, .1, .1], l, c); };
  tri([-.16, -.05], [.16, -.05], [.22, .42], [-.22, .42]); tri([-.11, .42], [.11, .42], [.10, .62], [-.10, .62]); tri([-.07, .62], [.07, .62], [0, .92]); tri([-.18, -.42], [.18, -.42], [.12, -.05], [-.12, -.05]); tri([-.30, -.62], [-.12, -.62], [-.04, -.40], [-.16, -.40]); tri([.12, -.62], [.30, -.62], [.16, -.40], [.04, -.40]);
  for (const e of [1, -1]) for (let i = 0; i < 5; i++) { const a = .16 + i * .20, t = [[e * (a - .02), .34 - i * .02], [e * (a + .22), .50 + .05 * i], [e * (a + .16), -.18 - .04 * (4 - i) + i * .09], [e * a, -.10 + i * .06]]; e > 0 ? tri(t[3], t[2], t[1], t[0]) : tri(t[0], t[1], t[2], t[3]); }
}
/** มุขหน้าอาคาร: ผนังสามด้าน หลังคาจั่วยื่น บันได */
export function porch(B, S, F, o) {
  const C = S.city, L = S.L, w = o.w, D = o.d, H = o.h, paint = hex(o.paint || WHITE), l = L(...o.skin), nb = o.nb;
  F.wall(B, [-w, 0], [-w, D], -.1, H, l, paint, Math.max(1, Math.round(D / 4)), 2); F.wall(B, [-w, D], [w, D], -.1, H, l, paint, nb, 2); F.wall(B, [w, D], [w, 0], -.1, H, l, paint, Math.max(1, Math.round(D / 4)), 2);
  roof(B, C, L, F, o, paint);
  if (o.steps) for (let i = 0; i < 3; i++) F.box(B, 0, D + .55 - i * .18, i * .13, o.steps + .7 - i * .35, .13, 1.1 - i * .36, L('f_stone'), hex(0xd8d0c2), 2, 31);
}
export function roof(B, C, L, F, o, paint) {
  const len = o.d + o.back, q = F.P(0, (o.d - o.back) / 2, 0);
  C.pitched(B, { st: SHOP, roof: 1, rc: 1, wall: o.h, tan: o.tan, seed: 3, skin: { blank: L('plain'), paint } }, q[0], -q[2], len, o.w * 2, Math.atan2(-F.ux, F.uy));
  const top = o.h + o.tan * o.w; for (const e of [-1, 1]) { const a = F.P(e * o.w, o.d + .06, o.h), b = F.P(0, o.d + .06, top), t = .22, A = [a[0], a[1] + t, a[2]], E = [b[0], b[1] + t, b[2]]; e < 0 ? B.quad(a, b, E, A, [0, 0, 1, .1], L('plain'), hex(0xffffff)) : B.quad(b, a, A, E, [0, 0, 1, .1], L('plain'), hex(0xffffff)); }
  F.box(B, 0, o.d + .05, o.h - .12, o.w * 2 + .3, .24, .22, L('plain'), hex(0xffffff));
}

/** ส่วนเสริมที่ปั้นเพิ่มจากตัวตึก: [x, y, ฟังก์ชันวาด(B, S)] */
export function extras(S) {
  const L = S.L, P0 = L('plain'), white = hex(WHITE), out = [];
  {                                                         // หอศิลปวัฒนธรรมเมืองเชียงใหม่ (ศาลากลางหลังเก่า): มุขกลางซุ้มโค้งสามช่อง ตราครุฑบนหน้าจั่ว มุขปีกสองข้าง
    const F = Frame(146.35, 196.9, -.0067, 1);
    out.push([146, 197, B => {
      porch(B, S, F, { w: 6.2, d: 4.2, h: 7.6, back: 6, tan: .56, nb: 3, skin: ARCADE, steps: 7 }); garuda(B, F, 4.33, 8.55, 1.15, P0);
      for (const u of [-17.6, 17.6]) { const Q = Frame(146.35 - .0067 * u, 196.9 + u, -.0067, 1); porch(B, S, Q, { w: 4.2, d: 1.3, h: 7.6, back: 6, tan: .56, nb: 2, skin: OLD }); Q.box(B, 0, 1.34, 8.5, .9, .9, .05, P0, hex(0xe7dfcf)); }
      F.box(B, 0, 4.24, 3.62, 12.8, .22, .28, P0, white);
    }]);
  }
  {                                                         // พิพิธภัณฑ์พื้นถิ่นล้านนา (ศาลหลังเก่า): มุขเสาสูงสองชั้น ระเบียงบน บันไดหน้า
    const F = Frame(265.95, 197.35, .0173, -1), o = { w: 4.7, d: 3.8, h: 8.6, back: 6, tan: .54 };
    out.push([266, 197, B => {
      roof(B, S.city, L, F, o, white); F.box(B, 0, 1.9, -.05, 9.8, .50, 4.2, L('f_stone'), hex(0xddd6c8), 2, 31); F.box(B, 0, 1.9, 4.0, 9.6, .26, 3.9, P0, white); F.box(B, 0, 1.9, 8.1, 9.6, .5, 3.9, P0, white);
      for (const u of [-4.3, -1.55, 1.55, 4.3]) { const q = F.P(u, 3.5, 0); S.lathe(B, q[0], .45, q[2], [[.44, 0], [.44, .18], [.34, .26], [.31, 3.55], [.42, 3.55], [.42, 3.8], [.32, 3.8], [.29, 7.3], [.44, 7.5], [.44, 7.66]], 14, P0, white); }
      for (let i = 0; i < 24; i++) { const u = -4.1 + i * .357; if ([-4.3, -1.55, 1.55, 4.3].some(c => Math.abs(c - u) < .3)) continue; F.box(B, u, 3.6, 4.26, .10, .72, .10, P0, white, 2, 15); } F.box(B, 0, 3.6, 4.98, 8.8, .12, .22, P0, white);
      for (let i = 0; i < 3; i++) F.box(B, 0, 4.7 - i * .30, i * .15, 6.6 - i * .3, .15, 1.2 - i * .3, L('f_stone'), hex(0xd8d0c2), 2, 31); F.box(B, 0, 3.86, 9.35, 1.1, 1.1, .05, P0, hex(0xe7dfcf));
    }]);
  }
  {                                                         // คุ้มเจ้าบุรีรัตน์: ชายคาคั่นชั้นและบันไดไม้ขึ้นชั้นบน
    const F = Frame(279.6, -65.6, .021, 1), wood = L('w_wood'), wc = hex(0x8a5f42);
    out.push([279, -66, B => {
      for (let i = 0; i < 13; i++) F.box(B, 1.6 + i * .30, 1.25, i * .265, .34, .10, 1.5, wood, wc); F.box(B, 6.6, 1.0, 3.42, 2.6, .12, 2.0, wood, wc); for (const u of [5.5, 7.7]) F.box(B, u, 1.9, 0, .16, 4.4, .16, wood, wc, 2, 15);
      F.box(B, 6.6, 1.95, 4.35, 2.5, .10, .10, wood, wc); for (let i = 0; i < 9; i++) F.box(B, 5.6 + i * .25, 1.95, 3.5, .06, .9, .06, wood, wc, 2, 15);
    }]);
  }
  {                                                         // ตลาดประตูเชียงใหม่: โครงรับป้ายใหญ่เหนือกันสาด
    out.push([283, -769, B => { const F = Frame(283.4, -769.75, .9998, -.0207); F.box(B, 0, -.10, 7.5, 13.4, 3.1, .22, P0, hex(0x7a1f18)); for (const u of [-5.5, 0, 5.5]) F.box(B, u, -.5, 7.1, .14, 3.2, .14, L('r_metal'), hex(0x8d9294), 2, 15);
      F.wall(B, [-30, 2.6], [30, 2.6], 3.05, 3.30, P0, hex(0xb0352a), 15); const a = F.P(-30, 2.6, 3.30), b = F.P(30, 2.6, 3.30), c = F.P(30, .02, 3.95), d = F.P(-30, .02, 3.95), m = L('r_metal'); B.quad(a, b, c, d, [0, 0, 30, 1.3], m, hex(0xb9bdb8)); B.quad(b, a, d, c, [0, 0, 30, 1.3], m, hex(0x9aa09c)); for (let u = -28; u <= 28; u += 7) F.box(B, u, 2.5, 0, .09, 3.1, .09, P0, hex(0x8d9294), 2, 15); }]);
  }
  return out;
}
/** ลานหน้าอาคารสำคัญที่เปิดโล่งให้เห็นตัวอาคาร: [x น้อย, x มาก, y น้อย, y มาก] ต้นไม้ในนี้ย่อเป็นพุ่มเตี้ย */
export const CLEAR = [[144, 164, 184, 209], [226, 267, 182, 213], [272, 295, -806, -772], [277, 292, -76, -52], [255, 263, -76, -54]];
/** สิ่งกีดขวางของส่วนที่ปั้นเพิ่ม: [กลาง x, กลาง y, ครึ่งกว้าง x, ครึ่งกว้าง y, สูง] */
export const SOLIDS = [[148.4, 196.9, 2.1, 6.2, 7], [147, 179.3, .65, 4.2, 7], [147, 214.5, .65, 4.2, 7], [264, 197.35, 1.95, 4.8, .5], ...[-4.3, -1.55, 1.55, 4.3].map(u => [262.4 + .02 * u, 197.35 - u, .4, .4, 7]), [280.95, -62, .8, 2.2, 3], [281.5, -57.9, .15, .15, 3]];
