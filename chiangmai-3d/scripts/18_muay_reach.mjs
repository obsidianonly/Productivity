// หาจุดที่เดินถึงได้จริงจากประตูท่าแพ (ช่องละ 1 เมตร) แล้วเก็บเป็นบิตลง muay/data/reach.bin
// ใช้กันไม่ให้เหตุ บอส หรือครูไปโผล่ในลานที่มีกำแพงล้อมรอบ  วิธีใช้: node scripts/18_muay_reach.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), G = ROOT + 'game/', rd = n => JSON.parse(fs.readFileSync(`${G}data/${n}.json`)); globalThis.document ||= { createElement: () => ({ getContext: () => ({}) }) };
const [{ World }, { City }, { KINGS, SHRINE }] = await Promise.all(['world', 'city', 'life'].map(m => import(`${G}js/${m}.js`)));
const D = Object.fromEntries(['buildings', 'ground', 'signs', 'wats', 'props', 'net', 'temples', 'trees', 'area', 'carts', 'places'].map(n => [n, rd(n)])), { cos, sin, floor } = Math;
const city = new City(D, JSON.parse(fs.readFileSync(G + 'tex/tiles.json')).names, null), box = (x, y, w, l, h) => [[x - w, y - l, x + w, y - l], [x + w, y - l, x + w, y + l], [x + w, y + l, x - w, y + l], [x - w, y + l, x - w, y - l]].map(s => [...s, .06, h]);
const W = new World({ info: city.info, ...D, solids: [...box(KINGS.x, KINGS.y, 3.8, 5.2, .5), ...box(KINGS.x, KINGS.y, 1.2, 2.9, 3.4), ...box(SHRINE.x, SHRINE.y, 1.7, 1.7, 3.4), ...D.carts.map(([x, y, a]) => [x - cos(a) * .55, y - sin(a) * .55, x + cos(a) * .55, y + sin(a) * .55, .42, 1.2])] });
const N = 1800, at = i => i - 900 + .5, seen = new Uint8Array(N * N), q = new Int32Array(N * N), id = (i, j) => j * N + i; let a = 0, b = 0;
{ const k = id(floor(800 + 900), floor(-90 + 900)); seen[k] = 1; q[b++] = k; }
while (a < b) { const k = q[a++], i = k % N, j = (k - i) / N, x = at(i), y = at(j); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + u, n = j + v; if (m < 0 || n < 0 || m >= N || n >= N) continue; const p = id(m, n); if (seen[p]) continue; const X = at(m), Y = at(n); if (!W.inPlay(X, Y) || W.kind(X, Y) === 4 || W.blocked(X, Y, .34) || W.crosses(x, y, X, Y)) continue; seen[p] = 1; q[b++] = p; } }
const bits = new Uint8Array(N * N / 8); for (let k = 0; k < seen.length; k++) if (seen[k]) bits[k >> 3] |= 1 << (k & 7);
let head = JSON.stringify({ n: N, x0: -900, y0: -900, arrays: { bits: ['u1', 0, bits.length] } }); while ((8 + Buffer.byteLength(head)) % 4) head += ' '; const h = Buffer.from(head), len = Buffer.alloc(4); len.writeUInt32LE(h.length);
const out = zlib.gzipSync(Buffer.concat([Buffer.from('MUY1'), len, h, Buffer.from(bits)]), { level: 9 }); fs.writeFileSync(ROOT + 'muay/data/reach.bin', out); console.log(`เดินถึงได้ ${b.toLocaleString()} ตร.ม. ไฟล์ ${(out.length / 1024).toFixed(0)} KB`);
