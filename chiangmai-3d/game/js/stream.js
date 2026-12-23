// จัดการสิ่งที่ต้องวาดตามระยะจากผู้เล่น: ตึกไกลสุด > วัด > กำแพง/รั้ว/เสา > ป้ายและของละเอียด
import { TILE, X0, Y0 } from './city.js';
import { dropDetail } from './props.js';

export class Stream {
  constructor(city, props, group) {
    this.city = city; this.props = props; this.group = group;
    this.range = { base: 1600, temple: 620, far: 300, near: 105 }; this.made = 0;
    this.t = [...city.tiles.values()].map(t => ({ t, k: t.k, cx: X0 + (t.i + .5) * TILE, cy: Y0 + (t.j + .5) * TILE, far: undefined, temple: undefined, near: undefined, d: 0 }));
  }
  /** ปรับว่าอะไรมองเห็น; budget = มิลลิวินาทีที่ยอมให้สร้างของใหม่ในเฟรมนี้ (คืน true ถ้ายังมีค้าง) */
  update(x, y, budget = 4) {
    const { base, temple, far, near } = this.range, end = performance.now() + budget;
    const todo = [];
    for (const o of this.t) {
      const d = o.d = Math.hypot(Math.max(0, Math.abs(o.cx - x) - TILE / 2), Math.max(0, Math.abs(o.cy - y) - TILE / 2));
      if (o.t.mesh) o.t.mesh.visible = d < base;
      for (const [k, r] of [['temple', temple], ['far', far]]) {
        if (d < r) { if (o[k] === undefined) todo.push([d, o, k]); else if (o[k]) o[k].visible = true; } else if (o[k]) o[k].visible = false;
      }
      if (d < near) { if (!o.near) todo.push([d + 40, o, 'near']); } else if (o.near && d > near + 40) { dropDetail(o.near); o.near = undefined; }
    }
    todo.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [, o, k] of todo) {
      if (n && performance.now() > end) return true;
      const g = k === 'near' ? this.props.detail(o.k) : this.props.mesh(o.k, k);
      o[k] = g; this.made++; if (g) this.group.add(g);
      n++;
    }
    return false;
  }
}
