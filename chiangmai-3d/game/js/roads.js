// เครือข่ายถนนและทางเดิน: ใช้เลือกเส้นทางให้คนและรถ และบอกชื่อถนนตรงที่ผู้เล่นยืน
export class Roads {
  constructor(net) {
    this.P = []; this.E = []; this.names = [];
    for (const r of net) if (r[0] === 'n') this.P.push([r[1] / 10, r[2] / 10]); else if (r[0] === 's') this.names.push(r[1]);
    this.at = this.P.map(() => []); this.cell = new Map();
    for (const r of net) if (r[0] === 'e') {
      const [, a, b, w, f, one, l, rr, mid, nm] = r, p = [this.P[a]];
      for (let i = 0; i < mid.length; i += 2) p.push([mid[i] / 10, mid[i + 1] / 10]);
      p.push(this.P[b]);
      const e = { id: this.E.length, a, b, w: w / 10, veh: !!(f & 1), main: !!(f & 2), foot: !!(f & 4), major: !!(f & 8), one, l: l / 10, r: rr / 10, name: nm ?? -1, p };
      e.len = 0; for (let i = 1; i < p.length; i++) e.len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
      if (e.len < .5) continue;
      this.E.push(e); this.at[a].push(e); if (a !== b) this.at[b].push(e);
      for (let i = 1; i < p.length; i++) { const n = Math.max(1, Math.ceil(Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]) / 20)); for (let k = 0; k <= n; k++) { const c = this.key(p[i - 1][0] + (p[i][0] - p[i - 1][0]) * k / n, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * k / n); if (!this.cell.has(c)) this.cell.set(c, new Set()); this.cell.get(c).add(e); } }
    }
  }
  key(x, y) { return Math.floor(x / 48) + ',' + Math.floor(y / 48); }
  /** เส้นทางรอบจุด (x,y) */
  around(x, y, n = 1) { const s = new Set(), i = Math.floor(x / 48), j = Math.floor(y / 48); for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (const e of this.cell.get((i + a) + ',' + (j + b)) || []) s.add(e); return s; }
  /** ชื่อถนนที่ใกล้ที่สุดภายใน 28 ม. */
  street(x, y) {
    let best = 28, name = '';
    for (const e of this.around(x, y)) {
      if (e.name < 0) continue;
      for (let i = 1; i < e.p.length; i++) { const [a, b] = e.p[i - 1], dx = e.p[i][0] - a, dy = e.p[i][1] - b, m = dx * dx + dy * dy, t = m ? Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / m)) : 0, d = Math.max(0, Math.hypot(a + dx * t - x, b + dy * t - y) - e.w / 2); if (d < best) { best = d; name = this.names[e.name]; } }
    }
    return name;
  }
  /** เส้นขนานของถนน: ระยะ off ไปทางขวาของทิศเดินทาง (dir = 1 จาก a ไป b) */
  offset(e, dir, off) {
    const p = dir > 0 ? e.p : [...e.p].reverse(), n = p.length, o = [];
    for (let i = 0; i < n; i++) {
      const a = p[Math.max(0, i - 1)], b = p[i], c = p[Math.min(n - 1, i + 1)];
      let ux = 0, uy = 0; for (const [s, t] of [[a, b], [b, c]]) { const d = Math.hypot(t[0] - s[0], t[1] - s[1]); if (d > 1e-6) { ux += (t[0] - s[0]) / d; uy += (t[1] - s[1]) / d; } }
      const k = Math.hypot(ux, uy) || 1; ux /= k; uy /= k;
      const q = Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-6 && Math.hypot(c[0] - b[0], c[1] - b[1]) > 1e-6 ? Math.min(1.6, 2 / k) : 1;
      o.push([b[0] + uy * off * q, b[1] - ux * off * q]);
    }
    return o;
  }
}
/** เส้นทางที่เดินตามได้ด้วยระยะทาง */
export class Path {
  constructor() { this.p = []; this.s = []; this.len = 0; }
  push(x, y) { const n = this.p.length; if (n) { const d = Math.hypot(x - this.p[n - 1][0], y - this.p[n - 1][1]); if (d < .02) return; this.len += d; } this.p.push([x, y]); this.s.push(this.len); }
  /** ตัดส่วนที่ผ่านไปแล้วทิ้ง คืนระยะที่ตัด */
  trim(s) { let k = 0; while (k + 2 < this.p.length && this.s[k + 1] < s) k++; if (k) { this.p.splice(0, k); this.s.splice(0, k); } }
  at(s) {
    const { p, s: S } = this; let k = 1; while (k < p.length - 1 && S[k] < s) k++;
    const a = p[k - 1], b = p[k] || a, d = (S[k] ?? 0) - S[k - 1] || 1, t = Math.min(1, Math.max(0, (s - S[k - 1]) / d));
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
}
