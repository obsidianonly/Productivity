// คลังท่า: อ่าน clips.bin แล้วหยิบมุมข้อต่อของเวลาใดก็ได้ (60 ภาพต่อวินาที)
const MM = 1 / 4000, NQ = 66;

class Clip {
  constructor(lib, name, m) {
    Object.assign(this, { lib, name, n: m.n, T: m.T, bodies: m.b, o: m.o, loop: !!m.loop, v: m.v || 0, end: m.end, at: m.at, st: m.st, ev: m.ev || [], th: m.th || '', ch: m.ch || null });
    this.main = this.ev.find(e => e.heavy) || this.ev.find(e => e.k !== 'parry' && e.k !== 'block' && e.k !== 'grab') || null;
  }
  /** เขียนมุมข้อต่อ 22 ชิ้นลง q และตำแหน่งสะโพกลง root (หน่วยเมตรของคนสูง 1.72) */
  sample(t, b, q, root) {
    const { lib, n, o } = this, f = this.loop && n > 1 ? ((t / this.T) % 1 + 1) % 1 * (n - 1) : Math.max(0, Math.min(n - 1, t * 60)), i = Math.min(Math.floor(f), Math.max(0, n - 2)), g = n > 1 ? f - i : 0, A = (o + b * n + i), B = n > 1 ? A + 1 : A, Q = lib.q, R = lib.r;
    for (let k = 0; k < 22; k++) {
      const a = A * NQ + k * 3, c = B * NQ + k * 3; let x0 = Q[a] / 32767, y0 = Q[a + 1] / 32767, z0 = Q[a + 2] / 32767, s = x0 * x0 + y0 * y0 + z0 * z0, d = 2 / (1 + s); x0 *= d; y0 *= d; z0 *= d; const w0 = (1 - s) / (1 + s);
      let x1 = Q[c] / 32767, y1 = Q[c + 1] / 32767, z1 = Q[c + 2] / 32767; s = x1 * x1 + y1 * y1 + z1 * z1; d = 2 / (1 + s); x1 *= d; y1 *= d; z1 *= d; const w1 = (1 - s) / (1 + s), u = 1 - g, v = x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0 ? -g : g;
      const x = x0 * u + x1 * v, y = y0 * u + y1 * v, z = z0 * u + z1 * v, w = w0 * u + w1 * v, m = 1 / Math.sqrt(x * x + y * y + z * z + w * w), j = k * 4; q[j] = x * m; q[j + 1] = y * m; q[j + 2] = z * m; q[j + 3] = w * m;
    }
    for (let k = 0; k < 3; k++) root[k] = (R[A * 3 + k] * (1 - g) + R[B * 3 + k] * g) * MM; return this;
  }
  /** จุดยืนของตัวละครระหว่างท่า: x, z, มุมหัน (เรเดียน) ในพิกัดของท่า */
  anchor(t, b, r) {
    const f = Math.max(0, Math.min(this.n - 1, t * 60)), i = Math.min(Math.floor(f), Math.max(0, this.n - 2)), g = this.n > 1 ? f - i : 0, A = (this.o + b * this.n + i) * 3, B = this.n > 1 ? A + 3 : A, D = this.lib.a;
    r[0] = (D[A] * (1 - g) + D[B] * g) * MM; r[1] = (D[A + 1] * (1 - g) + D[B + 1] * g) * MM; r[2] = (D[A + 2] * (1 - g) + D[B + 2] * g) / 50 * Math.PI / 180; return r;
  }
  /** เท้าแตะพื้น: บิต 1 = ซ้าย, บิต 2 = ขวา */
  plant(t, b) { const n = this.n, f = this.loop && n > 1 ? ((t / this.T) % 1 + 1) % 1 * (n - 1) : t * 60; return this.lib.f[this.o + b * n + Math.max(0, Math.min(n - 1, Math.round(f)))]; }
}

export class Clips {
  constructor(h) {
    this.size = h.size; this.leg = h.leg; this.stand = h.stand; this.sole = h.sole; this.ball = h.ball; this.pts = h.pts; const N = h.a.f.length;
    // ผลต่างอันดับสอง -> ค่าจริง
    const open = (z, w) => { const x = new Int16Array(z.length), y = new Int16Array(w); for (const m of Object.values(h.clips)) for (let b = 0; b < m.b; b++) { const s = (m.o + b * m.n) * w; for (let k = 0; k < w; k++) { x[s + k] = z[s + k]; y[k] = 0; } for (let t = 1; t < m.n; t++) for (let k = 0; k < w; k++) { const i = s + t * w + k; y[k] = t === 1 ? z[i] : y[k] + z[i]; x[i] = x[i - w] + y[k]; } } return x; };
    this.q = open(h.a.q, NQ); this.r = open(h.a.r, 3); this.a = open(h.a.a, 3); this.f = h.a.f; this.c = {}; for (const k in h.clips) this.c[k] = new Clip(this, k, h.clips[k]); this.frames = N;
  }
  get(k) { const c = this.c[k]; if (!c) throw Error('ไม่มีท่า ' + k); return c; }
  has(k) { return k in this.c; }
}
