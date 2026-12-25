// เมืองสงขลา: หาจุดที่เดินถึงได้จริงจากลานนางเงือก (ช่องละ 1 เมตร) เก็บเป็นบิตลง muay/sk/data/reach.bin
// วิธีใช้: node scripts/27_songkhla_reach.mjs
import fs from 'node:fs'; import zlib from 'node:zlib'; import { fileURLToPath } from 'node:url';
const ROOT = fileURLToPath(new URL('../', import.meta.url)), M = ROOT + 'muay/', rd = n => JSON.parse(fs.readFileSync(`${M}sk/data/${n}.json`)); globalThis.document ||= { createElement: () => ({ getContext: () => ({}) }) };
const { City } = await import(ROOT + 'game/js/city.js'), { unpack } = await import(M + 'js/load.js'), { land } = await import(M + 'js/land.js'), { Shore } = await import(M + 'js/sk/shore.js'), { solids } = await import(M + 'js/solids.js'), { SOLIDS, prune } = await import(M + 'js/sk/marks.js'), { CAMP } = await import(M + 'js/sk/zones.js');
land.load(await unpack(new Blob([fs.readFileSync(M + 'sk/data/land.bin')])));
const D = Object.fromEntries(['buildings', 'ground', 'wats', 'props', 'net', 'temples', 'trees', 'area', 'carts'].map(n => [n, rd(n)])); prune(D); const city = new City({ ...D, signs: [] }, JSON.parse(fs.readFileSync(ROOT + 'game/tex/tiles.json')).names, null);
export const W = new Shore({ info: city.info, ...D, solids: solids({ SOLIDS, CAMP, carts: D.carts, props: D.props }) });
const X0 = -1300, Y0 = -2190, N = 2460, H = 3352, seen = new Uint8Array(N * H), q = new Int32Array(N * H), id = (i, j) => j * N + i; let a = 0, b = 0;
{ const k = id(250 - X0, 690 - Y0); seen[k] = 1; q[b++] = k; }
while (a < b) { const k = q[a++], i = k % N, j = (k - i) / N, x = X0 + i + .5, y = Y0 + j + .5; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = i + u, n = j + v; if (m < 0 || n < 0 || m >= N || n >= H) continue; const p = id(m, n); if (seen[p]) continue; const X = X0 + m + .5, Y = Y0 + n + .5; if (!W.inPlay(X, Y) || W.kind(X, Y) === 4 || W.blocked(X, Y, .34) || W.crosses(x, y, X, Y)) continue; seen[p] = 1; q[b++] = p; } }
const bits = new Uint8Array(N * H / 8); for (let k = 0; k < seen.length; k++) if (seen[k]) bits[k >> 3] |= 1 << (k & 7);
let head = JSON.stringify({ n: N, m: H, x0: X0, y0: Y0, arrays: { bits: ['u1', 0, bits.length] } }); while ((8 + Buffer.byteLength(head)) % 4) head += ' '; const h = Buffer.from(head), len = Buffer.alloc(4); len.writeUInt32LE(h.length);
const out = zlib.gzipSync(Buffer.concat([Buffer.from('MUY1'), len, h, Buffer.from(bits)]), { level: 9 }); fs.writeFileSync(M + 'sk/data/reach.bin', out); console.log(`เดินถึงได้ ${b.toLocaleString()} ตร.ม. ไฟล์ ${(out.length / 1024).toFixed(0)} KB`);
