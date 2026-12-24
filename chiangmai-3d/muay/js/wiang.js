// เมืองของเกมมวย: ต่อยอดจากเมืองในเกมเดิน (ไม่แก้ไฟล์เดิม) ให้บ้านทุกหลังมีผนัง ใต้ชายคา และหลังคาครบทุกด้าน
import { City } from '../../game/js/city.js';
import { hex, cross, rnd } from '../../game/js/buf.js';
import { MARKS } from './marks.js';

const WOOD = 2, OPEN = 7, FAR = 8, ROOFC = [0xb0694c, 0x95604a, 0x785948, 0x8f8a80, 0xb0aca2, 0xcfccc4, 0x62605d, 0x587360, 0x567191], GREY = hex(0x9b9c98), SOFFIT = hex(0xb5aea2);

export class Wiang extends City {
  prepare() {
    super.prepare();
    // ข้อมูลเมืองตัดผนังที่ชิดตึกข้าง ๆ ออก แต่ถ้าตึกข้าง ๆ เตี้ยกว่า สั้นกว่า หรือเว้นช่อง จะมองทะลุเหมือนบ้านมีแต่หน้า
    // ที่นี่จึงสร้างเต็มความสูงทุกด้าน (ด้านที่ชิดกันเกินครึ่งเมตรเป็นผนังทึบ)
    for (const b of this.info) if (b?.edge) b.edge = b.edge.map(e => e >> 2 > 5 ? 0 : e & 3);
    for (const k in MARKS) {                                                 // อาคารสำคัญ: ความสูง หลังคา ลายผนัง และสีเฉพาะหลัง
      const b = this.info[k], m = MARKS[k], l = m.skin && this.L(...m.skin); if (!b) continue;
      if (l) b.skin = { ...b.skin, front: l, side: l, blank: m.all ? this.L('w_plain_b') : b.skin.blank }; if (m.paint) b.skin.paint = hex(m.paint, b.seed & 255);
      for (const q of ['fl', 'wall', 'roof', 'rc', 'tan']) if (q in m) b[q] = m[q]; if (m.rects) b.rects = m.rects.map(([x, y, a, c, t]) => [x * 100, y * 100, a * 100, c * 100, t * 1000]);
      if (m.all) b.edge = b.edge.map((e, i) => this.reach(b, i) ? m.face && !m.face.includes(i) ? 1 : 2 : e); if (m.side) b.skin.side = this.L(...m.side);
    }
  }
  /** ด้านนี้ยาวพอและไม่ชิดตึกข้าง ๆ */
  reach(b, i) { let e = i; for (const r of b.rings) { const n = r.length / 2; if (e < n) { const m = r.length, a = e * 2; return b.edge[i] !== 0 || Math.hypot(r[(a + 2) % m] - r[a], r[(a + 3) % m] - r[a + 1]) > 5; } e -= n; } return false; }
  building(B, b) {
    if (b.st === OPEN && b.roof === 0) return this.canopy(B, b);
    if (b.st === OPEN || b.st === FAR) return super.building(B, b);
    const flat = b.roof === 0; this.walls(B, b, flat);
    if (flat) this.poly(B, b.rings, b.wall - .5, this.L('r_deck'), hex(ROOFC[b.rc], 0).map((v, i) => i < 3 ? Math.min(255, v * .55 + 95) : v), 0);
    else for (const q of b.rects) this.pitched(B, b, q[0] / 100, q[1] / 100, q[2] / 100, q[3] / 100, q[4] / 1000);
  }
  /** หน้าร้านตามประเภทกิจการจริง */
  front(b, kind, name, k) {
    const L = this.L, r = rnd(k, 11), is = q => q.test(name), wood = b.st === WOOD;
    switch (kind) {
      case 'stay': return wood ? L('g_wood_a') : L(is(/hostel|guest ?house|เกสต์|โฮสเทล|bed|home|บ้าน|เฮือน|place|lodge/i) || r < .25 ? 'g_hostel' : 'g_hotel');
      case 'food': return wood && r < .6 ? L('g_wood_b') : L(is(/ก๋วย|ข้าว|noodle|ขนมจีน|ส้มตำ|ก๋วยจั๊บ|บะหมี่|หมู|ไก่|ปลา|เนื้อ|ลาบ|ตามสั่ง|ครัว|kitchen|เจ๊|ป้า|ลุง|ยาย|โกปี๊|khao|som ?tam|rice/i) ? 'g_noodle' : is(/pizza|bistro|steak|burger|italian|trattoria|grill|sushi|ramen/i) ? 'g_cafe_b' : ['g_open_b', 'g_noodle', 'g_cafe_b'][Math.floor(r * 3)]);
      case 'cafe': return L('g_cafe_a', 2);
      case 'bar': return L('g_bar');
      case 'spa': return L('g_spa');
      case 'beauty': return L('g_salon');
      case 'clinic': case 'drug': return L('g_clinic');
      case 'bank': return L(is(/exchange|แลก|union|rich/i) ? 'g_tour' : 'g_bank');
      case 'tour': return L('g_tour');
      case 'moto': return L('g_moto');
      case 'wash': return L('g_wash');
      case 'mart': return L('g_mart');
      case 'art': case 'learn': return L('g_gallery');
      case 'gym': return L(is(/muay|มวย|boxing/i) ? 'g_ring' : 'g_glass_a');
      case 'pet': return L('g_open_a');
    }
    if (is(/แว่น|optic|vision|mobile|copy|print|phone|computer|post|ไปรษณีย์|ups|dhl/i)) return L('g_glass_a');
    if (is(/ผลไม้|ดอกไม้|ของสด|fruit|flower|ผักสด/i)) return L('g_market');
    return wood ? L('g_wood_b') : L(is(/tailor|ผ้า|wear|cloth|shirt|design|fashion|ตัดเสื้อ|boutique|เครื่องเงิน|silver|jewel|craft|หัตถ/i) || r < .4 ? 'g_glass_b' : r < .75 ? 'g_open_a' : 'g_gallery');
  }
  /** ผนังทุกด้าน (เหมือนเกมเดิม แต่หน้าร้านมาจากรายชื่อร้านจริงชุดใหม่ และอาคารสำคัญกำหนดลายเองได้) */
  walls(B, b, flat) {
    const S = b.skin, H = b.wall, fh = H / b.fl, paint = S.paint, blank = S.blank; let e = -1;
    for (const r of b.rings) for (let a = 0, m = r.length; a < m; a += 2) {
      e++;
      const x = r[a], y = r[a + 1], p = r[(a + 2) % m], q = r[(a + 3) % m], d = Math.hypot(p - x, q - y); if (d < .02) continue;
      const code = b.edge ? b.edge[e] & 3 : 2, nb = Math.max(1, Math.round(d / 4)), small = d < 2.1, n = [(q - y) / d, 0, (p - x) / d];
      const wall = (h0, h1, l, u0 = 0, u1 = nb) => { const k0 = u0 / nb, k1 = u1 / nb, ax = x + (p - x) * k0, ay = y + (q - y) * k0, bx = x + (p - x) * k1, by = y + (q - y) * k1; B.quad([ax, h0, -ay], [bx, h0, -by], [bx, h1, -by], [ax, h1, -ay], [u0, Math.max(0, h0) / fh, u1, Math.min(h1 / fh, b.fl - .0005)], l, paint, 0, n); };
      const l = small || code === 0 ? blank : code === 2 ? S.front : S.side, g = !small && code === 2 && this.named.get(b.k * 64 + e);
      if (g) {
        const top = Math.min(H, fh);
        for (let c = 0; c < nb; c++) { const s = g.find(v => v[0] === c); wall(-.12, top, s ? this.front(b, s[1], this.data.signs[s[2]][0], s[2]) : l, c, c + 1); }
        if (b.fl > 1) wall(top, H, l);
      } else if (small) B.quad([x, -.12, -y], [p, -.12, -q], [p, H, -q], [x, H, -y], [0, 0, d / 4, H / 3.3], blank, paint, 0, n);
      else wall(-.12, H, l);
      if (flat) B.quad([p, H - .5, -q], [x, H - .5, -y], [x, H, -y], [p, H, -q], [0, 0, d / 4, .15], blank, paint, 0, [-n[0], 0, -n[2]]);
    }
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
