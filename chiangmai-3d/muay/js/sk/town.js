// ย่านเมืองเก่าสงขลา (นางงาม นครใน นครนอก): วางตึกแถวทีละคูหาตามผัง rows.js และต่อเข้ากับระบบเมือง
import { ROWS, SHOPS } from './rows.js';
import { House } from './house.js';
import { Star, fences } from './star.js';
import { signs, near } from './front.js';
import { at, slab, local } from './kit.js';
import { ROADS, near as far } from './lane.js';
import { MURAL } from './street.js';
import { hex } from '../../../game/js/buf.js';

/** ลำดับอาคารในแผนที่ -> แถวในผัง: ตัวก่อเมืองทั่วไปต้องข้ามอาคารเหล่านี้ */
export const LOT = new Map(ROWS.map(r => [r[0], r]));

/** จับคู่คูหาที่ผนังชิดกัน (มุมหน้าอยู่จุดเดียวกัน) */
function link(all) {
  const at = new Map(), key = (x, y) => `${Math.round(x)},${Math.round(y)}`, put = (h, side, u) => { const [x, y] = h.F.o(u, 0), k = key(x, y); if (!at.has(k)) at.set(k, []); at.get(k).push([h, side, x, y]); };
  for (const h of all) { put(h, 0, h.a); put(h, 1, h.b); }
  for (const h of all) for (const [side, u] of [[0, h.a], [1, h.b]]) {
    const [x, y] = h.F.o(u, 0); let best = .9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const [n, s, p, q] of at.get(key(x + i, y + j)) || []) { const d = Math.hypot(p - x, q - y); if (n !== h && s !== side && d < best && Math.cos((n.deg - h.deg) * Math.PI / 180) > .9) { best = d; h.nb[side] = n; } }
  }
}
/** ลานหน้าบ้านนครใน (ฝั่งนครนอก): ไม่มีรถจอด */
const YARDS = ROWS.filter(r => r[6] === '2').map(r => [at(r[1], r[2], r[3]), r[4] / 2]);
/** ถนนเมืองเก่าแคบ ไม่มีต้นไม้ใหญ่บนทางเท้า */
export const keep = { prop: (x, y) => !YARDS.some(([F, w]) => { const [u, v] = local(F, x, y); return Math.abs(u) < w && v > -1 && v < 5; }), tree: (x, y) => !(x > -510 && x < -150 && y > -1770 && y < -1060) || ROADS.every(L => far(L, x, y)[0] > 7.2) };
/** อาคารสมาคมระหว่างศาลเจ้าสองแห่ง: ชื่อและตำแหน่งจากแผนที่ ไม่พบภาพถ่าย รูปทรงจึงออกแบบให้เข้ากับย่าน */
const OWN = [
  [['fund', -272.23, -1287.2, -170, 7.8, 12, 'B', 2, 3.9, 7.9, 0xf0e8d6, 0xf6f2e8, 0x8c2a20, 'fold', 1, 4021, 0, -1], ['', 'สงขลามูลนิธิ', '', 'red', 'นางงาม']],
  [['hok', -270.95, -1294.4, -170, 6.4, 12, 'A', 2, 3.6, 7.0, 0xe9dcc0, 0xf3ecda, 0x7d2a20, 'fold', 1, 4077, 0, -1], ['', 'สมาคมฮกเกี้ยนสงขลา', '', 'gold', 'นางงาม']]
];
export const solid = [...OWN.flatMap(([r]) => slab(at(r[1], r[2], r[3]), -r[4] / 2, -r[5], r[4] / 2, 0, r[9])), ...fences(ROWS)];
export function town(K) {
  const all = [...ROWS.map(r => new (/[0-9A-Z]/.test(r[6]) && !'ABWDE'.includes(r[6]) ? Star : House)(K, r, SHOPS[r[17]])), ...OWN.map(([r, s]) => new House(K, r, s))]; link(all); const mural = all.find(h => h.k === MURAL); if (mural) mural.sc = hex(0xfffdf4);   // ผนังข้างสีขาวสำหรับภาพวาด
  return all.map(h => ({ x: h.x, y: h.y, st: h.st, big: B => h.big(B), far: B => h.far(B), plates: signs(h), fine: B => near(h, B) }));
}
