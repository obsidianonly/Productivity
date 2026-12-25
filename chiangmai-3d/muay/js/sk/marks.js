// สถานที่สำคัญของสงขลา: รวมจากไฟล์ย่อยแต่ละแห่ง
import { Kit } from './kit.js';
import * as court from './court.js';
import * as stadium from './stadium.js';
import * as hill from './hill.js';
const ALL = [court, stadium, hill];

export const STYLE = {}, NAMES = [], ENTRY = new Set(), WATS = {}, CLEAR = [], MARKS = Object.assign({}, ...ALL.map(m => m.marks || {}));
export const extras = () => [];
/** ของปั้นทุกแห่ง: { x, y, big(B) ก่อพร้อมเมือง, mid(B) เห็นในระยะกลาง, near(B, S), plates[] ป้ายใหญ่ } */
export const sites = S => { const K = new Kit(S); return [...court.court(K), ...stadium.stadium(K), ...hill.hill(K)]; };
export const SOLIDS = ALL.flatMap(m => m.solid || []);
/** ตัดของที่ระบบวางเองออกจากบริเวณที่ปั้นเอง */
export function prune(d) {
  const K = ALL.map(m => m.keep).filter(Boolean), ok = (k, ...a) => K.every(m => !m[k] || m[k](...a));
  const gone = d.props.map(r => r[0] === 'pole' && !ok('prop', r[1], r[2], 'pole'));                    // เสาไฟมีสายโยงด้วยลำดับ จึงย้ายไปนอกแผนที่แทนการลบ
  void gone; for (const k of ALL.flatMap(m => m.gone || [])) d.buildings[k] = 0;                      // อาคารที่ปั้นเองแทนทั้งหลัง
  d.props = d.props.filter(r => r[0] === 'fence' ? !r[2] || ok('prop', r[2][0] / 100, r[2][1] / 100, 'fence') : r[0] === 'car' || r[0] === 'bike' ? ok('prop', r[1], r[2], r[0]) : true);
  d.trees = d.trees.filter(t => ok('tree', t[0] / 10, t[1] / 10, t)).concat(K.flatMap(m => m.palms || []));
}
