// ตัวช่วยต่อจุด/สามเหลี่ยมจำนวนมากให้เป็นผิวเดียว (เร็วกว่าการสร้างวัตถุทีละชิ้น)
import * as T from '../lib/three.min.js';

export class Buf {
  constructor(cap = 4096) { this.n = 0; this.m = 0; this.cap = cap; this.icap = cap * 2; this.alloc(); }
  alloc() {
    const c = this.cap;
    this.p = new Float32Array(c * 3); this.a = new Int8Array(c * 4); this.t = new Float32Array(c * 2);
    this.l = new Uint8Array(c * 4); this.c = new Uint8Array(c * 4); this.i = new Uint32Array(this.icap);
  }
  need(v, i) {
    if (this.n + v > this.cap) {
      this.cap = Math.max(this.cap * 2, this.n + v);
      const g = (A, k) => { const b = new A.constructor(this.cap * k); b.set(A.subarray(0, this.n * k)); return b; };
      this.p = g(this.p, 3); this.a = g(this.a, 4); this.t = g(this.t, 2); this.l = g(this.l, 4); this.c = g(this.c, 4);
    }
    if (this.m + i > this.icap) { this.icap = Math.max(this.icap * 2, this.m + i); const b = new Uint32Array(this.icap); b.set(this.i.subarray(0, this.m)); this.i = b; }
  }
  /** จุดเดียว: ตำแหน่ง, ทิศผิว, พิกัดลาย, แผ่นลาย [ฐานชั้นล่าง,จำนวน,ฐานชั้นบน,จำนวน], สี [r,g,b,เมล็ดสุ่ม], ลำดับทับซ้อน */
  v(x, y, z, nx, ny, nz, u, w, l, c, bias = 0) {
    const n = this.n++, a = n * 3, b = n * 4, d = n * 2;
    this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z;
    this.a[b] = nx * 127; this.a[b + 1] = ny * 127; this.a[b + 2] = nz * 127; this.a[b + 3] = bias;
    this.t[d] = u; this.t[d + 1] = w;
    this.l[b] = l[0]; this.l[b + 1] = l[1]; this.l[b + 2] = l[2]; this.l[b + 3] = l[3];
    this.c[b] = c[0]; this.c[b + 1] = c[1]; this.c[b + 2] = c[2]; this.c[b + 3] = c[3];
    return n;
  }
  tri(a, b, c) { this.i[this.m++] = a; this.i[this.m++] = b; this.i[this.m++] = c; }
  /** สี่เหลี่ยม a b c d วนทวนเข็มเมื่อมองจากด้านหน้า; ถ้าไม่ให้ทิศผิวจะคำนวณเอง */
  quad(a, b, c, d, uv, l, col, bias = 0, nn = null) {
    this.need(4, 6);
    let [x, y, z] = nn || cross(a, b, d);
    const k = this.n;
    this.v(a[0], a[1], a[2], x, y, z, uv[0], uv[1], l, col, bias);
    this.v(b[0], b[1], b[2], x, y, z, uv[2], uv[1], l, col, bias);
    this.v(c[0], c[1], c[2], x, y, z, uv[2], uv[3], l, col, bias);
    this.v(d[0], d[1], d[2], x, y, z, uv[0], uv[3], l, col, bias);
    this.tri(k, k + 1, k + 2); this.tri(k, k + 2, k + 3);
  }
  /** กล่องหมุนรอบแกนตั้ง: ศูนย์กลาง (x,z) ฐาน y0 ยอด y1 กว้าง w ตามทิศ (cx,cz) ลึก d; k = ขนาดลายกี่เมตรต่อแผ่น */
  box(x, y0, z, w, h, d, cx, cz, l, col, k = 2, faces = 63, bias = 0) {
    const hx = cx * w / 2, hz = cz * w / 2, ex = -cz * d / 2, ez = cx * d / 2, y1 = y0 + h;
    // แกนกว้าง = (cx,cz), แกนลึก = (-cz,cx); หน้า = ด้าน +ลึก
    const A = [x - hx + ex, z - hz + ez], B = [x + hx + ex, z + hz + ez], C = [x + hx - ex, z + hz - ez], D = [x - hx - ex, z - hz - ez];
    const side = (P, Q, len) => this.quad([P[0], y0, P[1]], [Q[0], y0, Q[1]], [Q[0], y1, Q[1]], [P[0], y1, P[1]], [0, 0, len / k, h / k], l, col, bias);
    if (faces & 1) side(A, B, w);
    if (faces & 2) side(B, C, d);
    if (faces & 4) side(C, D, w);
    if (faces & 8) side(D, A, d);
    if (faces & 16) this.quad([A[0], y1, A[1]], [B[0], y1, B[1]], [C[0], y1, C[1]], [D[0], y1, D[1]], [0, 0, w / k, d / k], l, col, bias);
    if (faces & 32) this.quad([D[0], y0, D[1]], [C[0], y0, C[1]], [B[0], y0, B[1]], [A[0], y0, A[1]], [0, 0, w / k, d / k], l, col, bias);
  }
  geometry() {
    const g = new T.BufferGeometry(), n = this.n;
    g.setAttribute('position', new T.BufferAttribute(this.p.slice(0, n * 3), 3));
    g.setAttribute('aN', new T.BufferAttribute(this.a.slice(0, n * 4), 4, true));
    g.setAttribute('aUV', new T.BufferAttribute(this.t.slice(0, n * 2), 2));
    g.setAttribute('aL', new T.BufferAttribute(this.l.slice(0, n * 4), 4));
    g.setAttribute('aC', new T.BufferAttribute(this.c.slice(0, n * 4), 4, true));
    g.setIndex(new T.BufferAttribute(n < 65536 ? new Uint16Array(this.i.subarray(0, this.m)) : this.i.slice(0, this.m), 1));
    g.computeBoundingSphere();
    return g;
  }
}
export function cross(a, b, d) {
  const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = d[0] - a[0], y2 = d[1] - a[1], z2 = d[2] - a[2];
  const x = y1 * z2 - z1 * y2, y = z1 * x2 - x1 * z2, z = x1 * y2 - y1 * x2, k = 1 / (Math.hypot(x, y, z) || 1);
  return [x * k, y * k, z * k];
}
/** สุ่มแบบคงที่จากตัวเลข (เปิดเกมกี่ครั้งก็ได้เมืองหน้าตาเดิม) */
export const rnd = (a, b = 0) => { let h = Math.imul(a * 73856093 ^ b * 19349663 ^ 0x9e3779b9, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
/** ถอดเส้นที่เก็บเป็นระยะต่างหน่วย ซม. -> [x,y,x,y,...] หน่วยเมตร */
export function undelta(d, k = 0.01, ox = 0, oy = 0) {
  const o = new Float64Array(d.length);
  let x = 0, y = 0;
  for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; o[i] = x * k + ox; o[i + 1] = y * k + oy; }
  return o;
}
export const hex = (h, seed = 0) => [h >> 16 & 255, h >> 8 & 255, h & 255, seed];
