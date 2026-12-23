// โหลดไฟล์ทั้งหมดพร้อมรายงานความคืบหน้าจริงเป็นไบต์ และแปลงภาพเป็นลายที่การ์ดจอใช้ได้
import * as T from '../lib/three.min.js';

/** โหลดหลายไฟล์พร้อมกัน; files = [{path, bytes, kind}] คืน {path: ข้อมูล} */
export async function loadAll(files, progress) {
  const total = files.reduce((s, f) => s + f.bytes, 0), out = {};
  let done = 0;
  const get = async f => {
    const r = await fetch(f.path);
    if (!r.ok) throw new Error(`${f.path}: ${r.status}`);
    let got = 0;
    const parts = [], rd = r.body.getReader();
    for (;;) {
      const { done: end, value } = await rd.read();
      if (end) break;
      parts.push(value); got += value.length; done += value.length;
      progress(Math.min(1, done / total), done, total);
    }
    const blob = new Blob(parts, { type: r.headers.get('content-type') || '' });
    done += f.bytes - got;
    out[f.path] = f.path.endsWith('.json') ? JSON.parse(await blob.text()) : await createImageBitmap(blob, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  };
  const queue = [...files].sort((a, b) => b.bytes - a.bytes);
  await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await get(queue.shift()); }));
  return out;
}

const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

/** รวมแผ่นผิวเป็นลายหลายชั้น (texture array): RGB = สี, A = ช่องย้อมสี/กระจก */
export function tileArray(info, sheets, masks, size, aniso) {
  const n = info.names.length, data = new Uint8Array(size * size * 4 * n), per = info.cols * info.cols;
  const c = canvas(size * info.cols, size * info.cols), g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  for (let s = 0; s < sheets.length; s++) {
    const read = im => { g.drawImage(im, 0, 0, c.width, c.height); im.close?.(); return g.getImageData(0, 0, c.width, c.height).data; };
    const col = read(sheets[s]).slice(), msk = read(masks[s]);
    for (let k = 0; k < per && s * per + k < n; k++) {
      const x0 = (k % info.cols) * size, y0 = Math.floor(k / info.cols) * size, base = (s * per + k) * size * size * 4;
      for (let y = 0; y < size; y++) {
        let a = ((y0 + y) * c.width + x0) * 4, b = base + (size - 1 - y) * size * 4;       // กลับแถว: ล่างของภาพ = พื้น
        for (let x = 0; x < size; x++, a += 4, b += 4) { data[b] = col[a]; data[b + 1] = col[a + 1]; data[b + 2] = col[a + 2]; data[b + 3] = msk[a]; }
      }
    }
  }
  const t = new T.DataArrayTexture(data, size, size, n);
  t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace;
  t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso;
  t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.needsUpdate = true;
  t.onUpdate = () => { t.image.data = null; };                                               // คืนหน่วยความจำหลังส่งเข้าการ์ดจอแล้ว
  return t;
}

export function mapTexture(im, mip = false) {
  const t = new T.Texture(im);
  t.flipY = false; t.colorSpace = T.NoColorSpace; t.wrapS = t.wrapT = T.ClampToEdgeWrapping;
  t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = mip; t.needsUpdate = true;
  return t;
}

/** ลายเมฆต่อขอบสนิท 4 ช่องสี ใช้ทำความไม่สม่ำเสมอของสี ผิวน้ำ และใบไม้ไหว */
export function noiseTexture(N = 256) {
  let s = 1234567;
  const r = () => ((s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0) >>> 0) / 4294967296;
  const d = new Uint8Array(N * N * 4);
  for (let ch = 0; ch < 4; ch++) {
    const f = new Float32Array(N * N);
    for (let g = 4, amp = 1; g <= 64; g *= 2, amp *= .55) {
      const v = Float32Array.from({ length: g * g }, r), k = g / N;
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const fx = x * k, fy = y * k, i = Math.floor(fx), j = Math.floor(fy);
        let a = fx - i, b = fy - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
        const i1 = (i + 1) % g, j1 = (j + 1) % g;
        f[y * N + x] += amp * ((v[j * g + i] * (1 - a) + v[j * g + i1] * a) * (1 - b) + (v[j1 * g + i] * (1 - a) + v[j1 * g + i1] * a) * b);
      }
    }
    let lo = 1e9, hi = -1e9; for (const q of f) { if (q < lo) lo = q; if (q > hi) hi = q; }
    for (let i = 0; i < f.length; i++) d[i * 4 + ch] = Math.max(0, Math.min(255, ((f[i] - lo) / (hi - lo) - .5) * 1.25 * 255 + 128));
  }
  const t = new T.DataTexture(d, N, N, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}
