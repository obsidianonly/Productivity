// ของละเอียดหน้าบ้านในเมืองเก่า: แบ่งเป็นช่องเล็ก 32 ม. สร้างทีละช่องเมื่อเดินเข้าใกล้ และทิ้งเมื่อเดินห่าง ถนนแคบที่มีบ้านแน่นจึงไม่กระตุก
import * as T from '../../../game/lib/three.min.js';
import { Buf } from '../../../game/js/buf.js';
import { Stream } from '../../../game/js/stream.js';

const S = 32, { hypot, max, abs, min } = Math;
export class Flow extends Stream {
  constructor(city, props, group) { super(city, props, group); this.cells = [...(props.fine || new Map()).values()].map(c => ({ ...c, mesh: null })); }
  update(x, y, budget = 4) {
    const t0 = performance.now(); let more = super.update(x, y, budget); const R = this.range.near * .52 + 14, todo = [];
    for (const c of this.cells) {
      const d = hypot(max(0, abs(c.x - x) - S / 2), max(0, abs(c.y - y) - S / 2));
      if (d < R) { if (!c.mesh) todo.push([d, c]); } else if (c.mesh && d > R + 18) { c.mesh.geometry.dispose(); c.mesh.removeFromParent(); c.mesh = null; }
    }
    todo.sort((a, b) => a[0] - b[0]); let n = 0;
    for (const [, c] of todo) { if (n && performance.now() - t0 > budget) return true; const B = new Buf(4096); for (const fn of c.fn) fn(B); const m = c.mesh = new T.Mesh(B.geometry(), this.city.mat); m.matrixAutoUpdate = false; this.group.add(m); this.made++; n++; }
    return more;
  }
}
/** ใส่ของละเอียดลงช่องตามตำแหน่ง */
export function putFine(map, x, y, fn) { const i = Math.floor(x / S), j = Math.floor(y / S), k = i + ',' + j; let c = map.get(k); if (!c) map.set(k, c = { x: (i + .5) * S, y: (j + .5) * S, fn: [] }); c.fn.push(fn); }
