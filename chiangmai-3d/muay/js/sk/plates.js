// ป้ายขนาดใหญ่ของสถานที่สำคัญ: ตัวหนังสือคมชัดและเห็นได้แต่ไกล (ป้ายร้านทั่วไปใช้ระบบเดิมใน signs.js)
import { Board } from '../signs.js';

const PX = 1024, TAIL = ', "Prompt", "Noto Sans Thai", "Leelawadee UI", "Thonburi", sans-serif', { min, max, ceil, round } = Math;
/** แต่ละป้าย: { F, u, v, z, w, h, t: [[ข้อความ, สัดส่วนสูง, ระดับกลาง 0-1 จากบน, สี?, น้ำหนัก?]…], bg ('none' = ตัวอักษรลอย ไม่มีพื้นป้าย), fg, edge?, draw?(g, w, h), glow?, more?: [[กรอบ, u, v, z?]…] ใช้ภาพเดิมซ้ำที่อื่น } */
export class Plates extends Board {
  constructor(list) {
    super(0); this.uvs = []; const size = list.map(p => { const W = p.px || min(PX, max(192, round(p.w * 90))); return [W, max(48, round(W * p.h / p.w))]; });
    let x = 0, y = 0, row = 0; const at = size.map(([w, h]) => { if (x + w > PX) { x = 0; y += row + 2; row = 0; } const r = [x, y]; x += w + 2; row = max(row, h); return r; });
    const c = this.c = document.createElement('canvas'); c.width = PX; c.height = min(4096, ceil((y + row) / 64) * 64); const g = c.getContext('2d');
    list.forEach((p, i) => {
      const [w, h] = size[i], [X, Y] = at[i]; g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); if (p.bg !== 'none') { g.fillStyle = p.bg || '#f4f1ea'; g.fillRect(-1, -1, w + 2, h + 2); }
      if (p.edge) { g.strokeStyle = p.edge; g.lineWidth = max(2, h * .02); g.strokeRect(h * .05, h * .05, w - h * .1, h * .9); } p.draw?.(g, w, h); g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const [t, k, m, col, wt = 600, cx = .5, mw = .92] of p.t || []) { let s = h * k; const f = () => { g.font = `${wt} ${s}px "Prompt"${TAIL}`; }; f(); const n = g.measureText(t).width; if (n > w * mw) { s *= w * mw / n; f(); } g.fillStyle = col || p.fg || '#222'; g.fillText(t, w * cx, h * m + s * .05); }
      g.restore(); const e = .5, uv = [(X + e) / c.width, 1 - (Y + h - e) / c.height, (X + w - e) / c.width, 1 - (Y + e) / c.height]; uv.glow = p.bg === 'none' ? -1 : p.glow || 0; const F = p.F, v = p.v || 0, u = p.u || 0, a = u - p.w / 2, b = u + p.w / 2;
      this.quad(F.P(a, v, p.z), F.P(b, v, p.z), F.P(b, v, p.z + p.h), F.P(a, v, p.z + p.h), uv);
      for (const [G, gu, gv, z = p.z] of p.more || []) this.quad(G.P(gu - p.w / 2, gv, z), G.P(gu + p.w / 2, gv, z), G.P(gu + p.w / 2, gv, z + p.h), G.P(gu - p.w / 2, gv, z + p.h), uv);   // ป้ายสองหน้า ใช้ภาพเดียวกัน
    });
  }
}
