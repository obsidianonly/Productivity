// ย่านเมืองเก่าสงขลา (นางงาม นครใน นครนอก): วางตึกแถวทีละคูหาตามผัง rows.js และต่อเข้ากับระบบเมือง
import { ROWS, SHOPS } from './rows.js';
import { House } from './house.js';
import { signs, near } from './front.js';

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
export function town(K) {
  const all = ROWS.map(r => new House(K, r, SHOPS[r[17]])); link(all);
  return all.map(h => ({ x: h.x, y: h.y, st: h.st, big: B => h.big(B), far: B => h.far(B), plates: signs(h), fine: B => near(h, B) }));
}
