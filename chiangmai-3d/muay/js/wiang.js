// เมืองของเกมมวย: ต่อยอดจากเมืองในเกมเดิน (ไม่แก้ไฟล์เดิม) ให้บ้านทุกหลังมีผนัง ใต้ชายคา และหลังคาครบทุกด้าน
import { City } from '../../game/js/city.js';
import { hex, cross } from '../../game/js/buf.js';

const OPEN = 7, FAR = 8, GREY = hex(0x9b9c98), SOFFIT = hex(0xb5aea2);

export class Wiang extends City {
  prepare() {
    super.prepare();
    // ข้อมูลเมืองตัดผนังที่ชิดตึกข้าง ๆ ออก แต่ถ้าตึกข้าง ๆ เตี้ยกว่า สั้นกว่า หรือเว้นช่อง จะมองทะลุเหมือนบ้านมีแต่หน้า
    // ที่นี่จึงสร้างเต็มความสูงทุกด้าน (ด้านที่ชิดกันเกินครึ่งเมตรเป็นผนังทึบ)
    for (const b of this.info) if (b?.edge) b.edge = b.edge.map(e => e >> 2 > 5 ? 0 : e & 3);
  }
  building(B, b) {
    if (b.st === OPEN && b.roof === 0) this.canopy(B, b); else super.building(B, b);
  }
  /** คว่ำหน้าลง: แผ่นปิดใต้หลังคา */
  under(B, a, b, c, d, uv, l, col) {
    const n = cross(a, b, d);
    if (n[1] <= 0) B.quad(a, b, c, d, uv, l, col, 0, n); else B.quad(b, a, d, c, uv, l, col, 0, [-n[0], -n[1], -n[2]]);
  }
  /** หลังคาเดิม + ใต้ชายคาด้านที่ยังโล่ง (หัวท้ายของปั้นหยา หลังแผ่นปิดจั่ว และบ้านนอกคูเมือง) */
  pitched(B, b, cx, cy, Ln, W, ang) {
    super.pitched(B, b, cx, cy, Ln, W, ang);
    const near = b.st !== FAR, hip = b.roof === 2 && Ln > 1.02 * W * .7, ca = Math.cos(ang), sa = Math.sin(ang), P = (u, v, y) => [cx + ca * u - sa * v, y, -(cy + sa * u + ca * v)];
    const over = near ? Math.min(.95, .35 + W * .045) : .25, hw = W / 2 + over, hl = Ln / 2 + over * (hip ? 1 : .8), H = b.wall + .04, ye = H - b.tan * over, yr = H + b.tan * W / 2, t = near ? .14 : 0, l = this.L('w_plain_b');
    for (const s of [1, -1]) {
      if (hip && near) { const z = P(s * Math.max(0, hl - hw), 0, yr - t); this.under(B, P(s * hl, -hw, ye - t), P(s * hl, hw, ye - t), z, z, [0, 0, hw / 2, hw / 4], l, SOFFIT); }
      else if (!hip && !near) this.under(B, P(-hl, s * hw, ye), P(hl, s * hw, ye), P(hl, 0, yr), P(-hl, 0, yr), [0, 0, hl / 2, hw / 4], l, SOFFIT);
      else if (!hip) for (const g of [1, -1]) { const a = P(g * hl, s * hw, ye - t * 1.7), c = P(g * hl, 0, yr - t * 1.7), up = q => [q[0], q[1] + t * .7, q[2]], q = s * g > 0 ? [c, a] : [a, c]; B.quad(q[1], q[0], up(q[0]), up(q[1]), [0, 0, hw / 4, .03], l, SOFFIT); }
    }
    if (near || !hip) this.under(B, P(-Ln / 2, -W / 2, H - .14), P(Ln / 2, -W / 2, H - .14), P(Ln / 2, W / 2, H - .14), P(-Ln / 2, W / 2, H - .14), [0, 0, Ln / 4, W / 4], l, SOFFIT);      // ฝ้า: หลังคาเป็นสี่เหลี่ยม แต่ตัวบ้านจริงเว้ามุมได้
    else this.under(B, P(-hl, -hw, ye), P(hl, -hw, ye), P(hl, hw, ye), P(-hl, hw, ye), [0, 0, hl / 2, hw / 2], l, SOFFIT);
  }
  /** หลังคาโล่งแบบแผ่นเรียบ (ที่จอดรถ ลานร้าน): แผ่นบน แผ่นล่าง ขอบ และเสา */
  canopy(B, b) {
    const P = this.L('plain'), d = this.L('r_metal'), H = Math.max(2.7, b.wall), t = .22;
    this.poly(B, b.rings, H, d, hex(0xb0aca2), 0);
    const n1 = B.n, m1 = B.m; this.poly(B, b.rings, H - t, P, SOFFIT, 0);
    for (let i = n1; i < B.n; i++) B.a[i * 4 + 1] = -127;                    // กลับด้านแผ่นล่าง
    for (let i = m1; i < B.m; i += 3) { const k = B.i[i]; B.i[i] = B.i[i + 1]; B.i[i + 1] = k; }
    for (const r of b.rings) {
      const m = r.length; let since = 1e9;
      for (let a = 0; a < m; a += 2) {
        const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], w = Math.hypot(p - x, q - y); if (w < .02) continue;
        B.quad([x, H - t, -y], [p, H - t, -q], [p, H, -q], [x, H, -y], [0, 0, w / 4, .1], P, GREY);
        if (r !== b.rings[0]) continue;
        const ux = (p - x) / w, uy = (q - y) / w;                              // เสาทุกราว 5 ม. ขยับเข้าใน 25 ซม.
        for (let s = .3; s < w; s += 5) { since += s === .3 ? 0 : 5; if (s === .3 && since < 3) continue; since = 0; const X = x + ux * s - uy * .25, Y = y + uy * s + ux * .25; B.box(X, -.1, -Y, .14, H - t + .1, .14, ux, -uy, P, GREY, 2, 15); }
        since += w % 5;
      }
    }
  }
}
