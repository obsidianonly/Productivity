// ใช้กติกาเดินของเกมจริงหาจุดยืนหน้าสถานที่ (เดินถึงได้ ไม่เบียดกำแพง ไม่ยืนกลางถนน) และจุดตั้งรถเข็นขายของ
// เรียกจาก 12_game_places.py: node game_warp.mjs <โฟลเดอร์ game> < งาน.json > ผล.json
import fs from 'fs';
const G = process.argv[2] + '/', rd = n => JSON.parse(fs.readFileSync(G + `data/${n}.json`, 'utf8'));
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const { City } = await import(G + 'js/city.js'), { World } = await import(G + 'js/world.js');
const D = {}; for (const n of ['buildings', 'ground', 'signs', 'wats', 'props', 'net', 'temples', 'trees', 'area']) D[n] = rd(n);
const city = new City(D, JSON.parse(fs.readFileSync(G + 'tex/tiles.json')).names, null), W = new World({ info: city.info, ...D });
const q = .8, n = 2240, free = new Uint8Array(n * n), seen = new Uint8Array(n * n), X = i => -896 + (i + .5) * q, I = (x, y) => Math.floor((y + 896) / q) * n + Math.floor((x + 896) / q);
for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (W.inPlay(X(i), X(j)) && !W.blocked(X(i), X(j), .24)) free[j * n + i] = 1;
const st = [I(800, -76)]; seen[st[0]] = 1;
while (st.length) { const k = st.pop(), i = k % n, j = (k - i) / n; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = (j + b) * n + i + a; if (free[m] && !seen[m] && !W.crosses(X(i), X(j), X(i + a), X(j + b))) { seen[m] = 1; st.push(m); } } }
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
for (const [x, y] of job.warp) out.warp.push(snap(x, y, .9, 34) || snap(x, y, .45, 60));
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
process.stdout.write(JSON.stringify(out));
