// สถานที่สำคัญของสงขลา: รวมจากไฟล์ย่อยแต่ละแห่ง
import { Kit } from './kit.js';
import * as court from './court.js';
import * as stadium from './stadium.js';
import * as hill from './hill.js';
import * as beach from './beach.js';
import * as old from './old.js';
import * as sala from './sala.js';
import * as climb from './climb.js';
import * as foot from './foot.js';
import * as park from './park.js';
import * as town from './town.js';
import * as shrine from './shrine.js';
import * as street from './street.js';
import * as gate from './gate.js';
import * as mill from './mill.js';
import * as red from './red.js';
const ALL = [court, stadium, hill, beach, old, sala, climb, foot, park, town, shrine, street, gate, mill, red];

export const STYLE = {}, NAMES = [], ENTRY = new Set(), WATS = {}, CLEAR = [], MARKS = Object.assign({}, ...ALL.map(m => m.marks || {}));
export const extras = () => [];
/** ของปั้นทุกแห่ง: { x, y, big(B) ก่อพร้อมเมือง, mid(B) เห็นในระยะกลาง, far(B) เห็นในระยะ 300 ม., near(B, S), plates[] ป้ายใหญ่ } */
export const sites = S => { const K = new Kit(S); return [...court.court(K), ...stadium.stadium(K), ...hill.hill(K), ...beach.beach(K), ...old.old(K), ...sala.sala(K), ...climb.climb(K), ...foot.foot(K), ...park.park(K), ...town.town(K), ...shrine.shrine(K), ...street.street(K), ...gate.gate(K), ...mill.mill(K), ...red.red(K)]; };
export const SOLIDS = ALL.flatMap(m => m.solid || []);
/** พื้นยกระดับที่เดินขึ้นได้: { x0, y0, x1, y1, at(x, y) -> ระดับจริง หรือ null } */
export const DECKS = ALL.flatMap(m => m.decks || []);
/** ตัดของที่ระบบวางเองออกจากบริเวณที่ปั้นเอง */
export function prune(d) {
  for (const m of ALL) m.tidy?.(d);
  const K = ALL.map(m => m.keep).filter(Boolean), ok = (k, ...a) => K.every(m => !m[k] || m[k](...a));
  const mid = b => { let x = 0, y = 0, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const p = b[7][0]; for (let i = 0; i < p.length; i += 2) { x += p[i]; y += p[i + 1]; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return [(x0 + x1) / 200, (y0 + y1) / 200]; }, spots = ALL.flatMap(m => m.away || []);
  for (const k of ALL.flatMap(m => m.gone || [])) d.buildings[k] = 0;                      // อาคารที่ปั้นเองแทนทั้งหลัง: gone = ลำดับในไฟล์ away = พิกัดกลางอาคาร
  d.buildings.forEach((b, k) => { if (!b) return; const [x, y] = mid(b); if (spots.some(q => Math.hypot(q[0] - x, q[1] - y) < (q[2] || 3))) d.buildings[k] = 0; });
  const run = p => { const o = []; let x = 0, y = 0; for (let i = 0; i < p.length; i += 2) { const a = x, b = y; x += p[i] / 100; y += p[i + 1] / 100; if (i) for (let t = .25; t < 1; t += .25) o.push([a + (x - a) * t, b + (y - b) * t]); o.push([x, y]); } return o; };
  d.props = d.props.filter(r => r[0] === 'fence' ? !r[2] || run(r[2]).every(q => ok('prop', ...q, 'fence')) : r[0] === 'car' || r[0] === 'bike' ? ok('prop', r[1], r[2], r[0]) : true).concat(ALL.flatMap(m => m.props || []));
  d.trees = d.trees.filter(t => ok('tree', t[0] / 10, t[1] / 10, t)).concat(K.flatMap(m => m.palms || []));
}
