// ความสูงพื้นดิน: เชียงใหม่ในคูเมืองราบทั้งเมือง (0) ส่วนสงขลาอ่านจาก land.bin (เขา หาด ทะเล) ตารางละ 4 ม. แบ่งช่องละสองสามเหลี่ยม
export const land = {
  on: false, sea: -1e9,
  load(f) {
    const { x0, y0, step, k, bx, by, sea, frame, a } = f; Object.assign(this, { on: true, x0, y0, step, sea, frame, nx: bx * k + 1, ny: by * k + 1 });
    const z = this.z = new Float32Array(this.nx * this.ny), n = k + 1; this.k = k; this.bx = bx; this.by = by; this.same = new Uint8Array(bx * by);
    for (let j = 0; j < by; j++) for (let i = 0; i < bx; i++) { const q = j * bx + i, b = a.index[q], v = a.flat[q] / 50; this.same[q] = b < 0 ? 1 : 0; for (let v2 = 0; v2 < n; v2++) for (let u = 0; u < n; u++) z[(j * k + v2) * this.nx + i * k + u] = b < 0 ? v : a.z[(b * n + v2) * n + u] / 50; }
    this.wide = [[f.far, a.far], [f.isle, a.isle]]; this.x1 = x0 + (this.nx - 1) * step; this.y1 = y0 + (this.ny - 1) * step; return this;
  },
  node(i, j) { return this.z[Math.min(this.ny - 1, Math.max(0, j)) * this.nx + Math.min(this.nx - 1, Math.max(0, i))]; },
  /** ความสูงที่ (x, y) เมตร */
  at(x, y) {
    if (!this.on) return 0; const u = (x - this.x0) / this.step, v = (y - this.y0) / this.step, i = Math.min(this.nx - 2, Math.max(0, Math.floor(u))), j = Math.min(this.ny - 2, Math.max(0, Math.floor(v))), a = Math.min(1, Math.max(0, u - i)), b = Math.min(1, Math.max(0, v - j)), k = j * this.nx + i, z = this.z, p = z[k], q = z[k + 1], r = z[k + this.nx], s = z[k + this.nx + 1];
    return a >= b ? p + a * (q - p) + b * (s - q) : p + b * (r - p) + a * (s - r);
  },
  /** ทิศตั้งฉากกับพื้น (แกนของฉาก: x, สูง, -y) */
  up(x, y, d = 3) { const a = (this.at(x - d, y) - this.at(x + d, y)) / (2 * d), b = (this.at(x, y - d) - this.at(x, y + d)) / (2 * d), m = 1 / Math.hypot(a, 1, b); return [a * m, m, -b * m]; },
  /** ต่ำสุดและสูงสุดของจุดตารางในกรอบ */
  span(x0, y0, x1, y1) { let a = 1e9, b = -1e9; const s = this.step, q = (v, o) => (v - o) / s; for (let j = Math.floor(q(y0, this.y0)); j <= Math.ceil(q(y1, this.y0)); j++) for (let i = Math.floor(q(x0, this.x0)); i <= Math.ceil(q(x1, this.x0)); i++) { const v = this.node(i, j); if (v < a) a = v; if (v > b) b = v; } return [a, b]; },
};
