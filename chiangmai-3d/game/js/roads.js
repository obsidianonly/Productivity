// เครือข่ายถนนและทางเดิน: ใช้เลือกเส้นทางให้คนและรถ และบอกชื่อถนนตรงที่ผู้เล่นยืน
export class Roads {
  constructor(net) {
    this.P = []; this.E = []; this.names = []; const shut = new Set((net.find(r => r[0] === 'x') || [0, []])[1]); let row = -1;
    for (const r of net) if (r[0] === 'n') this.P.push([r[1] / 10, r[2] / 10]); else if (r[0] === 's') this.names.push(r[1]);
    this.at = this.P.map(() => []); this.cell = new Map();
    for (const r of net) if (r[0] === 'e') {
      row++;
      const [, a, b, w, f, one, l, rr, mid, nm] = r, p = [this.P[a]];
      for (let i = 0; i < mid.length; i += 2) p.push([mid[i] / 10, mid[i + 1] / 10]);
      p.push(this.P[b]);
      const e = { id: this.E.length, a, b, w: w / 10, veh: !!(f & 1), main: !!(f & 2), foot: !!(f & 4), major: !!(f & 8), one, l: l / 10, r: rr / 10, name: nm ?? -1, p, shut: shut.has(row) };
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
  /** จุดบนถนน/ทางเดินที่ใกล้ (x,y) ที่สุด */
  snap(x, y) {
    let best = null, bd = 1e9;
    for (const n of [1, 3]) {
      for (const e of this.around(x, y, n)) if ((e.l || e.r) && !e.shut) for (let i = 1, s = 0; i < e.p.length; i++) { const [a, b] = e.p[i - 1], dx = e.p[i][0] - a, dy = e.p[i][1] - b, m = hypot(dx, dy), t = m ? Math.min(1, Math.max(0, ((x - a) * dx + (y - b) * dy) / m / m)) : 0, q = [a + dx * t, b + dy * t], d = hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; best = { e, i, q, s: s + m * t, d }; } s += m; }
      if (best) break;
    }
    return best;
  }
  /** ทางเดินสั้นที่สุดจาก a ไป b: {pts จุดกลางถนน, legs [[ถนน, ทิศ]…], len} */
  route(a, b) {
    const S = this.snap(...a), G = this.snap(...b); if (!S || !G) return null;
    if (S.e === G.e) { const k = Math.sign(G.s - S.s) || 1, mid = S.i === G.i ? [] : k > 0 ? S.e.p.slice(S.i, G.i) : S.e.p.slice(G.i, S.i).reverse(); return { pts: [S.q, ...mid, G.q, b], legs: [[S.e, k]], len: Math.abs(G.s - S.s) + G.d }; }
    const n = this.P.length, D = new Float64Array(n).fill(1e9), from = new Array(n).fill(null), done = new Uint8Array(n), H = [];
    const push = (d, k) => { let i = H.push([d, k]) - 1; while (i > 0) { const p = (i - 1) >> 1; if (H[p][0] <= H[i][0]) break; [H[p], H[i]] = [H[i], H[p]]; i = p; } };
    const pop = () => { const t = H[0], z = H.pop(); if (H.length) { H[0] = z; let i = 0; for (;;) { let c = i * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[i][0] <= H[c][0]) break; [H[i], H[c]] = [H[c], H[i]]; i = c; } } return t; };
    D[S.e.a] = S.s; from[S.e.a] = [S.e, -1]; push(S.s, S.e.a); if (S.e.len - S.s < D[S.e.b]) { D[S.e.b] = S.e.len - S.s; from[S.e.b] = [S.e, 1]; push(D[S.e.b], S.e.b); }
    let end = -1, best = 1e9;
    while (H.length) {
      const [d, k] = pop(); if (done[k]) continue; done[k] = 1; if (d >= best) break;
      if (k === G.e.a && d + G.s < best) { best = d + G.s; end = k; } if (k === G.e.b && d + G.e.len - G.s < best) { best = d + G.e.len - G.s; end = k; }
      for (const e of this.at[k]) { if (!(e.l || e.r) || e.shut) continue; const o = e.a === k ? e.b : e.a, w = d + e.len; if (w < D[o]) { D[o] = w; from[o] = [e, e.a === k ? 1 : -1]; push(w, o); } }
    }
    if (end < 0) return null;
    const legs = []; for (let k = end; ;) { const [e, dir] = from[k]; legs.push([e, dir]); if (e === S.e && legs.length && (dir > 0 ? S.e.b : S.e.a) === k && D[k] <= (dir > 0 ? S.e.len - S.s : S.s) + 1e-6) break; k = dir > 0 ? e.a : e.b; if (legs.length > n) return null; }
    legs.reverse(); const pts = [S.q], add = (p, i0, i1) => { for (let i = i0; i !== i1; i += Math.sign(i1 - i0)) pts.push(p[i]); };
    legs.forEach(([e, dir], j) => { const L = e.p.length; if (j === 0) dir > 0 ? add(e.p, S.i, L) : add(e.p, S.i - 1, -1); else dir > 0 ? add(e.p, 1, L) : add(e.p, L - 2, -1); });
    const gd = end === G.e.a ? 1 : -1; gd > 0 ? add(G.e.p, 1, G.i) : add(G.e.p, G.e.p.length - 2, G.i - 1); pts.push(G.q, b); legs.push([G.e, gd]);
    return { pts, legs, len: best + G.d };
  }
  /** เส้นที่คนเดินจริง (บนทางเท้า/ริมถนน) ของเส้นทาง r จากจุด a ไปจุด b */
  walkway(r, a, b) {
    const out = new Path(); out.push(...a); let end = a;
    r.legs.forEach(([e, dir], j) => {
      let best = null, bs = 1e9; for (const s of [1, -1]) { const off = s * dir > 0 ? e.r : e.l; if (!off) continue; const q = this.offset(e, dir, s * off), at = j === 0 ? near(q, a) : q[0], sc = hypot(at[0] - end[0], at[1] - end[1]); if (sc < bs) { bs = sc; best = q; } }
      if (!best) return; let P = new Path(); for (const q of best) P.push(...q);
      let s0 = j === 0 ? along(P, a) + 1 : 0, s1 = j === r.legs.length - 1 ? along(P, r.pts.at(-2)) : P.len; if (s1 < s0) return;
      out.push(...P.at(s0)); P.p.forEach((q, i) => { if (P.s[i] > s0 && P.s[i] < s1) out.push(...q); }); end = P.at(s1); out.push(...end);
    });
    out.push(...b); return out;
  }
}
const hypot = Math.hypot;
const along = (P, a) => { let b = 1e9, o = 0; for (let i = 1; i < P.p.length; i++) { const [x, y] = P.p[i - 1], dx = P.p[i][0] - x, dy = P.p[i][1] - y, m = dx * dx + dy * dy || 1, t = Math.min(1, Math.max(0, ((a[0] - x) * dx + (a[1] - y) * dy) / m)), d = hypot(x + dx * t - a[0], y + dy * t - a[1]); if (d < b) { b = d; o = P.s[i - 1] + Math.sqrt(m) * t; } } return o; };
const near = (q, a) => { const P = new Path(); for (const p of q) P.push(...p); return P.at(along(P, a)); };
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

/** เดินเองตามเส้นทาง: วางแผนอ้อมสิ่งกีดขวางทีละราว 40 ม. */
export class Guide {
  constructor(world, path) { this.w = world; this.P = path; this.s = 0; this.L = null; this.t = 0; this.fail = false; }
  replan(x, y) {
    const { P, w } = this, a = [x, y];
    for (const [ahead, wide] of [[40, 11], [40, 24], [62, 34], [26, 34], [40, 90]]) {
      let t = Math.min(P.len, this.s + ahead), q = P.at(t); const last = t >= P.len - .5;
      if (!last) for (let k = 0; w.blocked(q[0], q[1], .34) && k < 24; k++) { t = Math.min(P.len, t + .7); q = P.at(t); }
      const mid = [a, q]; for (let s = this.s; s < t; s += 2.5) mid.push(P.at(s));
      const L = w.plan(a, q, (X, Y) => { for (const m of mid) if (hypot(m[0] - X, m[1] - Y) < wide) return true; return false; }, wide > 60 ? 45000 : wide > 20 ? 16000 : 9000);
      if (L) { this.L = new Path(); for (const p of L) this.L.push(...p); this.i = 0; this.to = t; this.last = last; return true; }
    }
    return false;
  }
  /** คืนทิศที่ต้องเดินในเฟรมนี้; null = ถึงแล้ว หรือไปต่อไม่ได้ (ดู fail) */
  step(x, y, dt, v) {
    const { P } = this, end = P.p.at(-1); if (hypot(end[0] - x, end[1] - y) < 1.4) return null;
    if (this.L && this.last && this.i >= this.L.len - .3 && hypot(this.L.p.at(-1)[0] - x, this.L.p.at(-1)[1] - y) < 1) return null;
    if (this.L) this.s = Math.max(this.s, Math.min(this.to, along(P, [x, y])));
    if (!this.L || (!this.last && this.L.len - this.i < 9)) if (!this.replan(x, y)) { this.fail = true; return null; }
    const q = this.L.at(this.i + 1), d = hypot(q[0] - x, q[1] - y) || 1; if (d < 1.9) this.i = Math.min(this.L.len, this.i + v * dt);
    this.t += dt; if (this.t > .8) { const m = hypot(x - (this.lx ?? x + 9), y - (this.ly ?? y)); this.lx = x; this.ly = y; this.t = 0; if (m < v * .2 && d > .3) { this.jam = (this.jam || 0) + 1; if (this.jam > 6) { this.fail = true; return null; } this.L = null; if (!this.replan(x, y)) { this.fail = true; return null; } } else this.jam = 0; }
    return [(q[0] - x) / d, (q[1] - y) / d];
  }
}
