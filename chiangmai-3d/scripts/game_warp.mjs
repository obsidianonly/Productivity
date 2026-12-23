// ใช้กติกาเดินของเกมจริงหาจุดยืนหน้าสถานที่ (เดินถึงได้ ไม่เบียดกำแพง ไม่ยืนกลางถนน) และจุดตั้งรถเข็นขายของ
// เรียกจาก 12_game_places.py: node game_warp.mjs <โฟลเดอร์ game> < งาน.json > ผล.json
import fs from 'fs';
const G = process.argv[2] + '/', rd = n => JSON.parse(fs.readFileSync(G + `data/${n}.json`, 'utf8'));
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const { City } = await import(G + 'js/city.js'), { World } = await import(G + 'js/world.js');
const D = {}; for (const n of ['buildings', 'ground', 'signs', 'wats', 'props', 'net', 'temples', 'trees', 'area']) D[n] = rd(n);
const city = new City(D, JSON.parse(fs.readFileSync(G + 'tex/tiles.json')).names, null), W = new World({ info: city.info, ...D });
const DIR = [[1, 0], [-1, 0], [0, 1], [0, -1]], q = .8, n = 2240, free = new Uint8Array(n * n), seen = new Uint8Array(n * n), X = i => -896 + (i + .5) * q, I = (x, y) => Math.floor((y + 896) / q) * n + Math.floor((x + 896) / q);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (W.inPlay(X(i), X(j)) && !W.blocked(X(i), X(j), .24)) free[j * n + i] = 1;
const st = [I(800, -76)], go = new Uint8Array(n * n); seen[st[0]] = 1;          // go = บิตทิศที่ก้าวไปช่องข้าง ๆ ได้
while (st.length) { const k = st.pop(), i = k % n, j = (k - i) / n; for (let z = 0; z < 4; z++) { const [a, b] = DIR[z], m = (j + b) * n + i + a; if (free[m] && !W.crosses(X(i), X(j), X(i + a), X(j + b))) { go[k] |= 1 << z; if (!seen[m]) { seen[m] = 1; st.push(m); } } } }
const job = JSON.parse(fs.readFileSync(0, 'utf8')), out = { warp: [], cart: [] };
/** จุดเดินถึงที่ใกล้ (x,y) ที่สุด โดยเว้นที่รอบตัว R และเลี่ยงผิวถนน; cost = คะแนนเพิ่ม */
function snap(x, y, R, reach, cost = () => 0) {
  let best = null, b = 1e9; const c = Math.ceil(reach / q), i0 = Math.floor((x + 896) / q), j0 = Math.floor((y + 896) / q);
  for (let j = j0 - c; j <= j0 + c; j++) for (let i = i0 - c; i <= i0 + c; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n || !seen[j * n + i]) continue;
    const px = X(i), py = X(j), d = Math.hypot(px - x, py - y) + (W.kind(px, py) === 1 ? 14 : 0) + cost(px, py);
    if (d < b && !W.blocked(px, py, R)) { b = d; best = [px, py]; }
  }
  return best && [+best[0].toFixed(1), +best[1].toFixed(1), +b.toFixed(1)];
}
/** จุดยืนวาร์ป: ใกล้จุดที่ตั้งใจ กล้องหลังไหล่ไม่ติดกำแพง และมองเห็นสถานที่โดยไม่มีตึกหรือพุ่มไม้บัง */
const TREES = D.trees.filter(t => t[2] > 40).map(t => [t[0] / 10, t[1] / 10, t[3] / 10]);
function stand(x, y, lx, ly, size, gap) {
  let best = null, b = 1e9; const c = Math.ceil(38 / q), i0 = Math.floor((x + 896) / q), j0 = Math.floor((y + 896) / q), near = TREES.filter(t => Math.hypot(t[0] - x, t[1] - y) < 75);
  for (let j = j0 - c; j <= j0 + c; j++) for (let i = i0 - c; i <= i0 + c; i++) {
    if (i < 0 || j < 0 || i >= n || j >= n || (i + j) % 2 || !seen[j * n + i]) continue;
    const px = X(i), py = X(j), d = Math.hypot(px - x, py - y), far = Math.hypot(lx - px, ly - py); let k = d * .55 + (W.kind(px, py) === 1 ? 14 : 0); if (k >= b || far < 6 || W.blocked(px, py, .6)) continue;
    const a = Math.atan2(lx - px, ly - py), s = Math.sin(a), o = Math.cos(a), tx = px + o * .36, ty = py - s * .36; k += (1 - W.sight(tx, ty, 1.52, tx - s * 4.3, ty - o * 4.3, 1.95)) * 34; if (W.crosses(px, py, tx, ty) || W.blocked(tx, ty, .16)) k += 8; for (const [m, R, z] of [[3.7, 1.7, 7], [3.7, .9, 5], [1.8, 1.3, 5]]) if (W.blocked(tx - s * m, ty - o * m, R)) k += z; if (k >= b) continue;
    const need = Math.max(4, far - size), v = Math.min(need, W.sight(px, py, 1.9, lx, ly, 3.2) * far); k += (1 - v / need) * 26 + Math.max(0, gap - v) * 1.7 + (W.sight(px, py, .9, lx, ly, 1.1) * far < need - 1 ? 9 : 0); if (k >= b) continue;
    for (const [u, w, r] of near) { const al = (u - px) * s + (w - py) * o, ac = Math.abs((u - px) * o - (w - py) * s); if (al > -4.5 && al < Math.min(need, 16) && ac < r * .75) k += 3.2; if (Math.hypot(u - tx + s * 3.7, w - ty + o * 3.7) < r * .85) k += 6; }
    if (k < b) { b = k; best = [+px.toFixed(1), +py.toFixed(1), +d.toFixed(1)]; }
  }
  return best;
}
for (const [x, y, lx, ly, size, gap, pin] of job.warp) out.warp.push((!pin && stand(x, y, lx, ly, size, gap)) || snap(x, y, .45, 60));
const put = [];
for (const [x, y, count, r] of job.cart) for (let k = 0; k < count; k++) {
  const s = snap(x, y, 1.45, r, (a, b) => put.some(p => Math.hypot(p[0] - a, p[1] - b) < 5.5) ? 1e6 : 0);
  if (s && s[2] < 1e5) put.push([s[0], s[1]]);
}
// หันรถเข็นขนานแนวถนนที่ใกล้ที่สุด ด้านคนขายอยู่ฝั่งตรงข้ามถนน
const P = [], E = []; for (const e of D.net) { if (e[0] === 'n') P.push([e[1] / 10, e[2] / 10]); }
for (const e of D.net) if (e[0] === 'e') { const L = [P[e[1]]]; for (let i = 0; i < e[8].length; i += 2) L.push([e[8][i] / 10, e[8][i + 1] / 10]); L.push(P[e[2]]); for (let i = 1; i < L.length; i++) E.push([L[i - 1], L[i]]); }
for (const [x, y] of put) {
  let b = 1e9, ang = 0, side = 1;
  for (const [a, c] of E) { const dx = c[0] - a[0], dy = c[1] - a[1], m = dx * dx + dy * dy; if (!m) continue; const t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / m)), ex = a[0] + dx * t - x, ey = a[1] + dy * t - y, d = Math.hypot(ex, ey); if (d < b) { b = d; ang = Math.atan2(dy, dx); side = Math.sign(-dy * ex + dx * ey) || 1; } }
  out.cart.push([x, y, +(side > 0 ? ang : ang + Math.PI).toFixed(3)]);
}
// ถนน/ทางเดินช่วงที่เดินทะลุจริงไม่ได้ (รั้วหรือตึกขวาง): เกมจะไม่ใช้นำทาง
const HW = 7, ends = new Int32Array(n * n).fill(-1); out.shut = [];
D.net.filter(e => e[0] === 'e').forEach((e, id) => {
  const L = [P[e[1]]]; for (let i = 0; i < e[8].length; i += 2) L.push([e[8][i] / 10, e[8][i + 1] / 10]); L.push(P[e[2]]);
  const pts = []; for (let i = 1; i < L.length; i++) { const d = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]), m = Math.max(1, Math.ceil(d / 2.5)); for (let k = i > 1 ? 1 : 0; k <= m; k++) pts.push([L[i - 1][0] + (L[i][0] - L[i - 1][0]) * k / m, L[i - 1][1] + (L[i][1] - L[i - 1][1]) * k / m]); }
  const near = (x, y, r) => pts.some(p => Math.hypot(p[0] - x, p[1] - y) < r), start = [], a = pts[0], b = pts.at(-1);
  for (let j = Math.floor((a[1] - 5 + 896) / q); j <= (a[1] + 5 + 896) / q; j++) for (let i = Math.floor((a[0] - 5 + 896) / q); i <= (a[0] + 5 + 896) / q; i++) { const k = j * n + i; if (i >= 0 && j >= 0 && i < n && j < n && seen[k] && Math.hypot(X(i) - a[0], X(j) - a[1]) < 5) { ends[k] = id; start.push(k); } }
  let ok = false; while (start.length && !ok) { const k = start.pop(), i = k % n, j = (k - i) / n; if (Math.hypot(X(i) - b[0], X(j) - b[1]) < 5) { ok = true; break; } for (let z = 0; z < 4; z++) if (go[k] >> z & 1) { const m = k + DIR[z][0] + DIR[z][1] * n; if (ends[m] !== id && near(X(m % n), X(Math.floor(m / n)), HW)) { ends[m] = id; start.push(m); } } }
  if (!ok) out.shut.push(id);
});
process.stdout.write(JSON.stringify(out));
