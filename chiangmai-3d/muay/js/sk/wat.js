// อุโบสถแบบภาคใต้: ผนังและเสาขาวรายรอบ หลังคากระเบื้องซ้อนสองตับ ช่อฟ้าใบระกาทอง หน้าบันแดงลายทอง ซุ้มหน้าต่างปิดทอง
// ผังและทิศของแต่ละวัดมาจากแผนที่ ส่วนรายละเอียดเป็นแบบกลาง ไม่ใช่ลายเฉพาะของแต่ละวัด
import { Temples } from '../../../game/js/temples.js';
import { hex } from '../../../game/js/buf.js';
import { Kit, WHITE, GOLD, G } from './kit.js';

const { max, min, round, PI } = Math, ROOF = [0xb5622f, 0x3f7a55, 0xa84a30, 0xb87434], RED = hex(0x8e2a22), IVORY = hex(0xefe9dc);

export class Wat extends Temples {
  viharn(B, r) {
    if (r.t !== 'ubosot') return super.viharn(B, r); const K = this.kit ||= new Kit(this.p), P = K.P, L = K.L, F = K.at(r.x, r.y, r.a * 180 / PI - 90), H = r.l / 2, V = r.w / 2, big = min(1.4, max(.7, r.w / 14)), ph = min(1.35, .55 + .05 * r.w), hw = 2.7 + .13 * r.w, zt = ph + hw, porch = r.l < 9 ? .6 : min(r.l * .2, 5), u0 = -H + .75, u1 = H - porch - .35, wv = V - 1.15, wat = r.wat || 0;
    F.box(B, 0, 0, -.1, H * 2, .45, V * 2, L('f_conc'), hex(0xd6cfc0), 2, 31); F.box(B, 0, 0, .35, H * 2 - .5, ph - .47, V * 2 - .5, P, IVORY, 2, 15); F.box(B, 0, 0, ph - .12, H * 2 - .3, .12, V * 2 - .3, L('f_stone'), hex(0xe2dccf), 2, 63);
    K.room(B, F, u0, -wv, u1, wv, ph, zt, L('w_plain_a'), WHITE, 4, 1); F.box(B, (u0 + u1) / 2, 0, zt - .5, u1 - u0 + .16, .16, wv * 2 + .16, P, GOLD, 2, 15);
    const pane = (g, w, h, z) => { g.box(B, 0, .05, z, w + .36, h + .2, .12, P, IVORY, 2, 31); g.box(B, 0, .12, z + .1, w, h, .06, P, RED); for (const s of [1, -1]) { g.box(B, s * w * .25, .16, z + .22, w * .34, h - .3, .03, G, GOLD, 2, 1); g.box(B, s * (w / 2 + .09), .13, z, .13, h + .25, .1, G, GOLD, 2, 31); } K.face(B, g.P(-w * .72, .15, z + h + .22), g.P(w * .72, .15, z + h + .22), g.P(.02, .15, z + h + .22 + w * .95), g.P(-.02, .15, z + h + .22 + w * .95), [0, 0, .3, .3], G, GOLD, (() => { const a = g.P(0, 1, 0), b = g.P(0, 0, 0); return [a[0] - b[0], 0, a[2] - b[2]]; })()); };
    const n = max(3, round((u1 - u0) / 3.7)), st = (u1 - u0) / n; for (let i = 0; i < n; i++) for (const s of [0, 2]) pane(K.sub(F, u0 + st * (i + .5), s ? -wv : wv, s), 1.0, 2.0, ph + .75);
    const ends = r.w > 12 ? [-r.w * .22, r.w * .22] : [0]; for (const v of ends) { pane(K.sub(F, u1, v, 3), 1.35, 2.7, ph); pane(K.sub(F, u0, v, 1), 1.35, 2.7, ph); }
    const col = (u, v) => { const zt = ph + hw - .45; F.box(B, u, v, ph, .62 * big, hw - .45, .62 * big, P, WHITE, 2, 15); F.box(B, u, v, ph, .8 * big, .3, .8 * big, P, IVORY, 2, 31); F.box(B, u, v, zt - .75, .74 * big, .16, .74 * big, G, GOLD, 2, 63); F.box(B, u, v, zt - .59, .86 * big, .3, .86 * big, P, IVORY, 2, 63); };
    const m = max(4, round((H * 2 - 1) / 3.9)); for (let i = 0; i <= m; i++) for (const s of [1, -1]) col(-H + .5 + i * (H * 2 - 1) / m, s * (V - .45)); for (const v of ends.length > 1 ? [-r.w * .16, r.w * .16] : []) col(H - .5, v);
    K.thai(B, F, { len: H * 2 + .4, half: V - .45, z: zt, tan: .82, over: 1.15, tiers: 1, step: max(1.8, r.l * .1), drop: .85, col: hex(ROOF[wat % 4]), trim: WHITE, orn: GOLD, ol: G, gl: L('t_gable'), gc: hex(0xffffff) });
    for (const [e, q] of [[H, 3], [-H, 1]]) for (const v of ends) K.steps(B, K.sub(F, e, v, q), 0, 0, 2.2, ph, 5, .34, L('f_stone'), hex(0xd8d0c0));
    for (let i = 0; i < 8; i++) { const a = [[1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1], [0, 1]][i], u = a[0] * (H + 2.6), v = a[1] * (V + 2.4); F.box(B, u, v, 0, 1.0, .8, 1.0, P, WHITE, 2, 31); K.turnup(B, F, u, v, .8, [[.42, 0], [.42, .12], [.3, .2], [.34, .75], [.2, 1.05], [.05, 1.6]], 8, P, i % 2 ? WHITE : IVORY); }           // ใบเสมาแปดทิศ
  }
}
